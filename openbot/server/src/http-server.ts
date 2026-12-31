import { DICTATION_HTTP_IDLE_SECONDS } from "@openbot/shared/dictation";
import { listenAddress } from "@openbot/shared/listen-host";
import { serve } from "bun";
import { computerAccessCheck } from "./agents/computer-access";
import type { AgentProfileStore } from "./agents/profile-store";
import { createHostGuard } from "./auth/host-guard";
import type { BrowserPairings } from "./auth/browser-pairings";
import { personRule, personVerdict, signInGate } from "./auth/install-secret";
import { isRemote, remoteRefusal } from "./auth/remote-limits";
import type { OpenBotRole } from "./auth/roles";
import { appOrigins, crossSiteRefusal } from "./auth/same-origin";
import { websocket as channelSocket } from "./channels/socket";
import {
  COMPUTER_ROUTE_IDLE_SECONDS,
  isComputerBrowserPath,
} from "./computer/browser-routes";
import {
  isOldNotesPath,
  OLD_NOTES_IDLE_SECONDS,
} from "./freeduet/old-notes-routes";
import type { ComputerGateway } from "./computer/gateway";
import { streamPathBotId } from "./computer/stream-path";
import type { DeploymentConfig } from "./config";
import type { DemonstrationRecorder } from "./demonstrations/recording";
import type { DemonstrationStore } from "./demonstrations/store";

/**
 * The server's front door: one Bun server that hands ordinary requests to the Hono app, proxies the
 * computer's live stream, and carries channel activity over websockets.
 *
 * Moved out of index.ts verbatim, with what it reads passed in.
 */

/** What each proxied socket carries: where to connect inward, and the socket once opened. */
type StreamData = {
  upstream: string;
  ownerUserId: string;
  botId: string;
  recordingId?: string;
  inward?: WebSocket;
};

/**
 * Bun takes exactly one WebSocket handler for the server, and two features need one: the app proxies
 * the computer stream, and it pushes channel activity through Hono's adapter. So this one
 * dispatches on what the upgrade attached, a proxy socket carries `upstream`, a Hono socket does
 * not, rather than either feature quietly taking the slot and breaking the other on connect.
 */
type ChannelSocket = Parameters<typeof channelSocket.open>[0];
type SocketData = StreamData | ChannelSocket["data"];

/**
 * Starts the server on each address in `config.listen`, and returns the addresses it is listening
 * on, so the boot log names them rather than assuming one, and a way to stop every listener.
 *
 * One listener per address, because loopback is two of them (127.0.0.1 and ::1) and Bun binds one
 * address per server. Only ::1 in the loopback default may be missing: a machine or container with
 * IPv6 switched off has none, and refusing to start over it would take 127.0.0.1 down with it. An
 * address somebody named in `OPENBOT_HOST` that cannot be bound stops the boot, as an unbindable
 * port always has.
 */
export function startHttpServer(deps: {
  port: number;
  config: DeploymentConfig;
  resolveRequestActor: (
    request: Request,
  ) => Promise<{ id: string; name: string; role: OpenBotRole }>;
  agentProfileStore: AgentProfileStore;
  computerGateway: ComputerGateway | undefined;
  demonstrationStore: DemonstrationStore;
  demonstrationRecorder: DemonstrationRecorder;
  app: {
    fetch: (
      request: Request,
      env: { server: unknown },
    ) => Response | Promise<Response>;
  };
  /** Where browsers' pairings are kept (D49), the same service the app asks. Absent: no browser is paired. */
  pairings?: BrowserPairings;
}): { addresses: string[]; stop: () => void } {
  const {
    port,
    config,
    resolveRequestActor,
    agentProfileStore,
    computerGateway,
    demonstrationStore,
    demonstrationRecorder,
    app,
    pairings,
  } = deps;

  /**
   * The live screen, proxied.
   *
   * Proxied rather than connected directly. `agent-computer` authenticates its callers with a
   * token, not with a person's session, and it must never be reachable from a browser. So the
   * socket terminates here, behind the same session guard as every other route, and this process opens
   * a second socket inward carrying the token.
   *
   * Not a Hono route because an upgrade is not a request/response: Bun hands it over before Hono sees a
   * body, so it is handled in `fetch` ahead of the app.
   */
  const toStreamUrl = (baseUrl: string, botId: string, token: string) =>
    // The Bot travels in the query, because a websocket upgrade carries no custom header for the
    // computer to read and every call it serves is per Bot. The secret travels the same way and for the
    // same reason, this socket is the one a person can type into, so it is the last thing that should
    // be reachable without it. It is THIS Bot's computer's own token (`computerGateway.tokenFor`),
    // never one that opens another computer.
    `${baseUrl.replace(/^http/, "ws").replace(/\/$/, "")}/stream?bot=${encodeURIComponent(botId)}&token=${encodeURIComponent(token)}`;

  const isProxiedStream = (data: SocketData): data is StreamData =>
    typeof (data as StreamData).upstream === "string";

  // Hono owns the socket's data once it has upgraded it; this hands its own back to it.
  const asChannelSocket = (ws: { data: SocketData }) =>
    ws as unknown as ChannelSocket;

  // The origins the app's own guard admits (app.ts), for the one upgrade that never reaches it.
  const own = appOrigins(config);
  // With no sign-in and nothing beyond this machine listening, only a loopback peer is the person
  // (auth/peer.ts), and where the installation has a secret, one that holds it (auth/install-secret.ts,
  // D28). The upgrade below resolves its actor outside the app, so it asks here as well.
  const person = personRule(config);
  // With sign-in and a secret, a session in a browser that is not paired with this computer is remote
  // (auth/remote-limits.ts), and the live screen is one of the things it may not open.
  const pairing = signInGate(config, pairings);
  // In that same case, a loopback request under a name that is not this machine's own is a page that
  // rebound its address (auth/host-guard.ts). Asked first, of every request and every upgrade, and
  // before the URL is read: a request with no usable `Host` has no URL to read.
  const misdirected = createHostGuard(config);

  const options: Parameters<typeof serve<SocketData>>[0] = {
    port,
    async fetch(request, server) {
      const refused = misdirected(request, server);
      if (refused) return refused;
      const url = new URL(request.url);
      if (url.pathname === "/api/audio/transcriptions") {
        server.timeout(request, DICTATION_HTTP_IDLE_SECONDS);
      }
      if (url.pathname === "/api/voice/calls") server.timeout(request, 30);
      if (url.pathname === "/api/voice/sessions") server.timeout(request, 30);
      /*
       * The Bot's browser routes, which may wait on the computer for up to the transport's 45 s. Bun's
       * default cuts a request with no body (a read, a snapshot) after ten silent seconds, and the
       * caller saw a closed connection. Only these routes: nothing else gets a longer leash.
       */
      if (isComputerBrowserPath(url.pathname)) {
        server.timeout(request, COMPUTER_ROUTE_IDLE_SECONDS);
      }
      // D480: a check of old notes waits on a member's computer, which may have to start.
      if (isOldNotesPath(url.pathname)) {
        server.timeout(request, OLD_NOTES_IDLE_SECONDS);
      }
      const streamBotId = streamPathBotId(url.pathname);
      if (
        streamBotId !== null &&
        request.headers.get("upgrade")?.toLowerCase() === "websocket"
      ) {
        /*
         * A page on another site may not open somebody's live screen, which shows what the Bot's
         * browser shows and takes input into it. A WebSocket has no CORS, so this is the only thing
         * that asks where the page is. Before sign-in, because the cookie rides along regardless.
         */
        const refusal = crossSiteRefusal(request, own);
        if (refusal) {
          return new Response(refusal.error, { status: refusal.status });
        }
        if (personVerdict(person, { server }, request) !== "person") {
          return new Response("Sign in first.", { status: 401 });
        }
        if (!config.computer) {
          return new Response("No computer is configured.", { status: 503 });
        }
        // The session guard, applied by hand because middleware does not run on an upgrade. An
        // unauthenticated socket here would be the whole point of the proxy defeated.
        const actor = await resolveRequestActor(request).catch(() => null);
        if (!actor) {
          return new Response("Sign in first.", { status: 401 });
        }
        if (await isRemote(pairing, request, actor.id)) {
          return new Response(remoteRefusal().error, { status: 403 });
        }
        // And which Bot, which the guard above does not answer. This socket carries that Bot's screen,
        // so signing in is not enough: without this, anybody signed in watches anybody's Bot work. And
        // seeing a Team Bot is not enough either: its screen is its owner's signed-in browser.
        if (
          !(await computerAccessCheck(agentProfileStore)(
            { id: actor.id, role: actor.role },
            streamBotId,
          ))
        ) {
          return new Response("There is no such Bot.", { status: 404 });
        }
        /*
         * Through the gateway, not the provider.
         *
         * `gateway.locate` runs checkComputerAddress; `provider.locate` does not, and the URL built
         * below carries the computer's token in its query string. A provider that answered with a
         * foreign host was handed that token, which is the case that check was written for. Every
         * acting path already went through the gateway; this one did not.
         */
        let upstream: string;
        try {
          const streamBase = computerGateway
            ? await computerGateway.locate(streamBotId)
            : undefined;
          if (!computerGateway || !streamBase) {
            return new Response("No computer address is configured.", {
              status: 503,
            });
          }
          // After `locate`, which is the `/ensure` that tells a supervisor's provider the token.
          upstream = toStreamUrl(
            streamBase,
            streamBotId,
            (await computerGateway.tokenFor(streamBotId)) ?? "",
          );
        } catch (error) {
          // Said out loud rather than falling back to another Bot's computer, which is the failure this
          // whole path exists to prevent.
          return new Response(
            error instanceof Error
              ? error.message
              : "That Bot's computer could not be reached.",
            { status: 502 },
          );
        }
        const recording = await demonstrationStore.active(
          actor.id,
          streamBotId,
        );
        if (recording)
          upstream += `&recording=${encodeURIComponent(recording.id)}`;
        if (
          server.upgrade(request, {
            data: {
              upstream,
              ownerUserId: actor.id,
              botId: streamBotId,
              ...(recording ? { recordingId: recording.id } : {}),
            },
          })
        ) {
          return undefined as unknown as Response;
        }
        return new Response("Expected a WebSocket upgrade.", { status: 400 });
      }
      return app.fetch(request, { server });
    },
    websocket: {
      open(ws) {
        if (!isProxiedStream(ws.data)) {
          channelSocket.open(asChannelSocket(ws));
          return;
        }
        const stream = ws.data;
        const inward = new WebSocket(stream.upstream);
        stream.inward = inward;
        // Frames outward, input inward. Buffered by neither side: a frame the browser is too slow for
        // should be dropped, not queued, because a stale frame is worse than a missing one.
        inward.onmessage = (event) => {
          if (stream.recordingId) {
            let recorded: unknown;
            try {
              recorded = JSON.parse(String(event.data));
            } catch {
              recorded = null;
            }
            if (
              recorded &&
              typeof recorded === "object" &&
              "type" in recorded &&
              recorded.type === "demonstration.action"
            ) {
              const data = stream;
              const message = recorded as {
                recordingId?: unknown;
                action?: unknown;
              };
              if (message.recordingId !== data.recordingId) {
                ws.send(
                  JSON.stringify({
                    type: "error",
                    error:
                      "The recording identity changed. Stop and restart recording.",
                  }),
                );
                return;
              }
              demonstrationRecorder
                .capture(
                  data.ownerUserId,
                  data.botId,
                  data.recordingId ?? "",
                  message.action,
                )
                .catch((error) => {
                  console.error(
                    JSON.stringify({
                      type: "demonstration-capture-error",
                      error:
                        error instanceof Error ? error.name : "UnknownError",
                      context: { recordingId: data.recordingId },
                      timestamp: new Date().toISOString(),
                    }),
                  );
                  try {
                    ws.send(
                      JSON.stringify({
                        type: "error",
                        error:
                          "A browser step could not be saved. Stop and review the demonstration before continuing.",
                      }),
                    );
                  } catch {
                    /* A closed viewer cannot receive the already logged failure. */
                  }
                });
              return;
            }
          }
          try {
            ws.send(String(event.data));
          } catch {
            inward.close();
          }
        };
        inward.onclose = () => ws.close();
        inward.onerror = () => ws.close();
      },
      message(ws, raw) {
        if (!isProxiedStream(ws.data)) {
          channelSocket.message(asChannelSocket(ws), raw);
          return;
        }
        if (ws.data.inward?.readyState === 1) ws.data.inward.send(String(raw));
      },
      close(ws, code, reason) {
        if (!isProxiedStream(ws.data)) {
          channelSocket.close(asChannelSocket(ws), code, reason);
          return;
        }
        ws.data.inward?.close();
      },
    },
  };

  const listening: string[] = [];
  const servers: ReturnType<typeof serve>[] = [];
  for (const { host, required } of config.listen) {
    try {
      servers.push(
        serve<SocketData>({
          ...options,
          ...(host === undefined ? {} : { hostname: host }),
        }),
      );
      listening.push(listenAddress(host, port));
    } catch (error) {
      if (required) throw error;
      console.warn(
        `Not listening on ${listenAddress(host, port)}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  return {
    addresses: listening,
    stop: () => {
      for (const server of servers) server.stop(true);
    },
  };
}
