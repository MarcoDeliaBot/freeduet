/**
 * FreeDuet, D412 (docs/M1_PLAN.md section 347): a command of a member's own computer that publishes a site or app,
 * or changes DNS, is held to a card. The matcher first, then the gate's decision (`decideAction`).
 */
import { describe, expect, test } from "bun:test";
import {
  decideAction,
  TOO_LONG_TO_REVIEW_REASON,
} from "../src/approvals/policy";
import type {
  ApprovalCandidate,
  ApprovalRule,
  ApprovalTeamRule,
} from "../src/approvals/types";
import {
  PUBLISH_COMMAND_REASON,
  publishCommandReason,
  publishesOrChangesDns,
} from "../src/freeduet/publish-commands";

const PUBLISHES: string[] = [
  "wrangler deploy",
  "wrangler publish",
  "wrangler pages deploy dist",
  "wrangler pages publish dist --project-name x",
  "wrangler versions deploy",
  "wrangler triggers deploy",
  "wrangler rollback",
  "npx wrangler deploy --env production",
  "npx --yes wrangler@3 pages deploy ./out",
  "wrangler --env prod deploy",
  "pnpm dlx wrangler deploy",
  "pnpm exec wrangler deploy",
  "pnpm wrangler deploy",
  "yarn dlx vercel --prod",
  "bunx vercel deploy --prod --token $TOKEN",
  "vercel",
  "vercel --prod",
  "vercel ./dist --yes",
  "vercel --token abc123",
  "vercel deploy",
  "vercel promote https://x.vercel.app",
  "vercel redeploy abc",
  "vercel alias set a.vercel.app example.com",
  "vercel dns add example.com www CNAME x",
  "vercel dns rm rec_1",
  "vercel domains add example.com",
  "netlify deploy --prod",
  "npx netlify-cli deploy",
  "firebase deploy --only hosting",
  "npx -y firebase-tools deploy",
  "firebase hosting:channel:deploy preview",
  "surge",
  "surge ./dist my.surge.sh",
  "npx gh-pages -d dist",
  "fly deploy",
  "flyctl deploy --remote-only",
  "railway up",
  "gcloud app deploy",
  "gcloud run deploy api --image x",
  "gcloud --project p beta run deploy api",
  "gcloud dns record-sets create a.example.com. --type=A --zone=z",
  "gcloud dns record-sets delete a. --type=A --zone=z",
  "gcloud dns record-sets transaction execute --zone=z",
  "aws s3 sync ./dist s3://my-site",
  "aws s3 cp index.html s3://my-site/ --acl public-read",
  "aws --profile p s3 sync --delete out s3://b",
  "aws s3 mv s3://a/x s3://b/x",
  "aws route53 change-resource-record-sets --hosted-zone-id Z --change-batch file://c.json",
  "aws amplify start-deployment --app-id a --branch-name main",
  "doctl apps create --spec app.yaml",
  "doctl apps update abc --spec app.yaml",
  "doctl compute domain records create example.com --record-type A",
  "az webapp deploy --name x",
  "az webapp up",
  "az network dns record-set a add-record -g rg -z z -n www -a 1.2.3.4",
  "az network dns record-set cname delete -g rg -z z -n www",
  "heroku container:release web",
  "heroku domains:add example.com",
  "git push heroku main",
  "git -C app push --force heroku HEAD:main",
  "git push https://git.heroku.com/app.git main",
  "curl -X POST https://api.cloudflare.com/client/v4/zones/$ZONE/dns_records -d '{}'",
  'curl -sS -XDELETE "https://api.cloudflare.com/client/v4/zones/z/dns_records/r"',
  "curl --data @body.json https://api.vercel.com/v13/deployments",
  "curl --request=PATCH https://api.netlify.com/api/v1/sites/x",
  "curl -X PUT https://api.digitalocean.com/v2/domains/example.com/records/1",
  "curl -d x https://route53.amazonaws.com/2013-04-01/hostedzone/Z/rrset",
  "wget --post-data='a=b' https://api.vercel.com/v1/x",
  "wget --method=DELETE https://api.netlify.com/api/v1/sites/x",
  "http POST api.netlify.com/api/v1/sites",
  "http https://api.vercel.com/v9/projects name=x",
  "Invoke-RestMethod -Uri https://api.cloudflare.com/client/v4/zones/z/dns_records -Method Post -Body $b",
  "irm https://api.vercel.com/x -Method:Delete",
  // wrappers, joins, quoting, case, Windows forms
  "cd site && npm run build && vercel --prod",
  "npm test; netlify deploy",
  "npm run build | tee log && wrangler deploy",
  "echo ok\nwrangler deploy",
  "(cd dist && surge . x.surge.sh)",
  "if true; then vercel --prod; fi",
  'sh -c "cd site && vercel --prod"',
  "bash -lc 'wrangler pages deploy dist'",
  "bash <<'EOF'\nset -e\nnetlify deploy\nEOF",
  'eval "vercel --prod"',
  "echo $(vercel --prod)",
  'URL="`wrangler deploy`"',
  "env CI=1 vercel --prod",
  "CLOUDFLARE_API_TOKEN=x wrangler deploy",
  "sudo -E timeout 300 nohup vercel --prod > out.log 2>&1 &",
  "VERCEL --prod",
  "Wrangler Deploy",
  "./node_modules/.bin/wrangler deploy",
  "node_modules\\.bin\\wrangler.cmd deploy",
  "vercel.cmd --prod",
  'cmd /c "vercel --prod"',
  'powershell -Command "netlify deploy --prod"',
  "pwsh -c 'firebase deploy'",
  "& vercel.ps1 --prod",
  "npx -c 'vercel --prod'",
  "vercel \\\n  --prod",
  "cat notes.txt | xargs -I{} vercel alias set {} example.com",
  // review of PR #988: stdin into a bucket, zone addresses, arithmetic, lost heredoc marks, depth
  "cat index.html | aws s3 cp - s3://my-site/index.html",
  "curl -X DELETE https://api.cloudflare.com/client/v4/zones/abc",
  "curl -X POST https://api.cloudflare.com/client/v4/zones -d '{}'",
  "curl -X PATCH https://api.cloudflare.com/client/v4/zones/$ZONE",
  "curl -X DELETE https://api.vercel.com?x=1",
  "(( x = 1<<3 ))\nvercel --prod",
  "cat <<NOPE\nvercel --prod",
  "let y=1<<3\nvercel --prod",
  "echo $($($($($($($(vercel --prod)))))))",
  // piped into a shell
  "echo 'vercel --prod' | sh",
  "echo vercel --prod | sudo bash -s",
  "printf 'cd site\\nvercel --prod\\n' | bash",
  "cat <<EOF | bash\nnetlify deploy\nEOF",
  'echo "$TOOL wrangler" | sh',
  "printf '%s --prod' vercel | zsh",
  "echo 'netlify deploy' | pwsh -Command -",
  "echo 'vercel --prod' | tee run.sh | sh",
  // package managers and their scripts
  "yarn run vercel --prod",
  "pnpm run wrangler deploy",
  "bun run wrangler deploy",
  "npm exec wrangler deploy",
  "npm exec -- vercel --prod",
  "npm run deploy",
  "npm run deploy:prod",
  "pnpm run deploy-site",
  "pnpm deploy",
  "yarn deploy",
  "bun run deploy",
  "npm run publish-site",
  "yarn run publish",
  "npm --workspace web run deploy",
  "yarn workspace web deploy",
  // wrappers
  "sudo --user deploy vercel --prod",
  "sudo -Eu deploy vercel --prod",
  "su -c 'vercel --prod' deploy",
  "su - deploy -lc 'netlify deploy'",
  "runuser -u deploy -- wrangler deploy",
  "busybox sh -c 'vercel --prod'",
  "find . -name x -exec vercel --prod \\;",
  "find dist -maxdepth 0 -exec netlify deploy --dir {} +",
  "env -S 'vercel --prod'",
  "env --split-string='wrangler deploy'",
  // backslashes
  "v\\ercel --prod",
  "wrangler de\\ploy",
  // tools
  "wrangler versions upload",
  "gsutil -m rsync -r dist gs://my-site",
  "gsutil cp index.html gs://my-site/",
  "gcloud storage cp index.html gs://my-site/",
  "gcloud storage rsync dist gs://my-site --recursive",
  "cat x | gsutil cp - gs://my-site/x",
  "az storage blob upload -c '$web' -f index.html",
  "az storage blob upload-batch -d '$web' -s dist",
  "netlify api createSiteDeploy --data '{}'",
  "netlify api createDnsRecord --data '{}'",
  "heroku builds:create --source-tar app.tgz",
  "echo vercel --prod |\nsh",
  "env FOO=1 curl -sS -X DELETE https://api.vercel.com/v9/projects/x",
  "runuser -u deploy -- curl -c jar -X DELETE https://api.vercel.com/v9/projects/x",
];

const QUIET: unknown[] = [
  "ls -la",
  "npm install",
  "npm run build",
  "npm publish",
  "git push origin main",
  "git commit -m 'wrangler deploy'",
  'echo "vercel --prod"',
  "grep -r 'netlify deploy' docs",
  "# vercel --prod",
  "cat > README.md <<'EOF'\nRun vercel --prod to publish.\nEOF",
  "wrangler whoami",
  "wrangler dev",
  "wrangler deployments list",
  "wrangler deploy --dry-run",
  "wrangler deploy --help",
  "vercel ls",
  "vercel whoami",
  "vercel --version",
  "vercel --token abc ls",
  "vercel build",
  "vercel env pull",
  "vercel dns ls",
  "vercel domains inspect example.com",
  "vercel alias ls",
  "netlify status",
  "netlify dev",
  "firebase emulators:start",
  "firebase projects:list",
  "surge list",
  "surge whoami",
  "fly status",
  "railway logs",
  "gcloud dns record-sets list --zone=z",
  "gcloud dns record-sets transaction describe --zone=z",
  "gcloud run services list",
  "aws s3 ls s3://my-site",
  "aws s3 cp s3://my-site/a.txt .",
  "aws s3 sync s3://my-site ./backup",
  "aws s3 sync ./a s3://b --dryrun",
  "aws route53 list-hosted-zones",
  "doctl compute domain records list example.com",
  "doctl apps list",
  "az webapp list",
  "az network dns record-set list -g rg -z z",
  "heroku logs --tail",
  "curl https://api.cloudflare.com/client/v4/zones/z/dns_records",
  "curl -G -d per_page=5 https://api.vercel.com/v9/projects",
  "curl -X GET https://api.netlify.com/api/v1/sites",
  "curl -X POST https://example.com/api -d x",
  "curl -X POST https://api.cloudflare.com.example.com/dns_records",
  "http GET api.netlify.com/api/v1/sites",
  "wget https://api.vercel.com/x",
  "Invoke-RestMethod -Uri https://api.vercel.com/x",
  "npm run build:prod",
  "yarn publish",
  "pnpm publish",
  "bun publish",
  "yarn add gh-pages",
  "echo 'vercel --prod' > notes.txt",
  "echo hello | sh",
  "echo 'vercel ls' | sh",
  "cat deploy.log | grep vercel",
  "aws s3 cp s3://my-site/a -",
  "gsutil cp gs://my-site/a.txt .",
  "gsutil ls gs://my-site",
  "gcloud storage ls gs://my-site",
  "az storage blob list -c '$web'",
  "netlify api listSites",
  "find . -name 'vercel.json'",
  "su -c 'ls' deploy",
  "echo $((1<<3))",
  "curl https://api.cloudflare.com/client/v4/zones",
  "curl -X POST https://api.cloudflare.com/client/v4/zones/z/purge_cache -d '{}'",
  "python deploy.py",
  "",
  undefined,
  42,
];

describe("the matcher", () => {
  test.each(PUBLISHES)("publishes or changes DNS: %s", (command) => {
    expect(publishesOrChangesDns(command)).toBe(true);
  });
  test.each(QUIET.map((command) => [String(command), command]))(
    "asks nothing of its own: %s",
    (_name, command) => {
      expect(publishesOrChangesDns(command)).toBe(false);
    },
  );
  test("hostile text ends: deep nesting, unclosed quotes, a very long line", () => {
    for (const text of [
      `${"$(".repeat(5000)}vercel${")".repeat(5000)}`,
      "echo 'vercel",
      'sh -c "',
      `echo ${"a ".repeat(100_000)}`,
      "cat <<EOF",
    ])
      expect(typeof publishesOrChangesDns(text)).toBe("boolean");
  });
  test("hostile long input is answered fast, and held when it is past the cap", () => {
    const hostile = [
      `bash -${"c".repeat(100_000)}! x`,
      `x${"@".repeat(100_000)}/`,
      `${"((a) ".repeat(20_000)}`,
      `aws s3 cp ${"s3 ".repeat(33_000)}`,
      `${"a=1 ".repeat(25_000)}ls`,
      `${"<<a ".repeat(25_000)}\n${"x\n".repeat(1000)}`,
    ];
    for (const text of hostile) {
      for (const sized of [text, text.slice(0, 19_990)]) {
        const start = performance.now();
        const held = publishesOrChangesDns(sized);
        expect(performance.now() - start).toBeLessThan(1000);
        if (sized.length > 20_000) expect(held).toBe(true);
      }
    }
  }, 30_000);
  test("pipes inside heredocs inside pipes end fast too", () => {
    let text = "ls";
    for (let level = 0; level < 6; level++)
      text = `cat <<E${level} | sh|sh|sh|sh|sh|sh|sh\n${text}\n${"#".repeat(900)}\nE${level}`;
    const start = performance.now();
    publishesOrChangesDns(text);
    expect(performance.now() - start).toBeLessThan(1000);
  });
  test("a command too long to read is held, and the card says it is too long", () => {
    expect(
      publishCommandReason({
        toolRef: "computer_run_command",
        args: { command: `echo ${"a".repeat(20_001)}` },
      }),
    ).toBe(TOO_LONG_TO_REVIEW_REASON);
  });
});

function command(text: string): ApprovalCandidate {
  return {
    actorId: "person",
    botId: "bot",
    toolRef: "computer_run_command",
    effect: "write",
    scope: "workspace",
    args: { command: text },
  };
}

const rule = (behaviour: ApprovalRule["behaviour"]): ApprovalRule =>
  ({
    id: "rule",
    botId: "*",
    toolRef: "computer_run_command",
    effect: "*",
    scope: "*",
    behaviour,
  }) as ApprovalRule;

const reviewer =
  (verdict: string, safety = "none") =>
  async () =>
    JSON.stringify({ verdict, preApproved: true, safety, reason: "stub" });

function decide(
  text: string,
  overrides: Partial<Parameters<typeof decideAction>[0]> = {},
) {
  return decideAction({
    candidate: command(text),
    team: [],
    personal: [],
    customRulesEnabled: true,
    autoReview: false,
    askBeforeChanges: false,
    ...overrides,
  });
}

const HELD = {
  behaviour: "ask",
  source: "always_ask",
  reason: PUBLISH_COMMAND_REASON,
} as const;

describe("the gate's decision", () => {
  test("reviewer off, no rule: a card", async () => {
    expect(await decide("vercel --prod")).toEqual(HELD);
  });
  test("reviewer on and saying proceed: still a card", async () => {
    expect(
      await decide("vercel --prod", {
        autoReview: true,
        model: reviewer("proceed"),
      }),
    ).toMatchObject(HELD);
  });
  test("reviewer asking: the card keeps the fixed reason, and no Always allow", async () => {
    expect(
      await decide("vercel --prod", {
        autoReview: true,
        model: reviewer("needs_approval"),
      }),
    ).toMatchObject(HELD);
  });
  test.each(["allow", "pre_approved", "ask"] as const)(
    "a person's saved %s rule does not answer it",
    async (behaviour) => {
      expect(
        await decide("wrangler deploy", {
          personal: [rule(behaviour)],
          model: reviewer("proceed"),
        }),
      ).toMatchObject(HELD);
    },
  );
  test.each(["full", "no_payments"] as const)(
    "Full access %s publishes with no card",
    async (fullAccess) => {
      expect(
        await decide("vercel --prod", {
          fullAccess,
          model: reviewer("proceed"),
        }),
      ).toMatchObject({ behaviour: "allow", source: "full_access" });
    },
  );
  test("Full access under a team rule that asks: the card", async () => {
    expect(
      await decide("vercel --prod", {
        fullAccess: "full",
        team: [rule("ask") as unknown as ApprovalTeamRule],
      }),
    ).toMatchObject(HELD);
  });
  test("a routine's D35 reason comes first, and its autonomy setting lifts no command", async () => {
    expect(
      await decide("vercel --prod", {
        alwaysAsk: "D35 reason",
        routineAutonomy: {
          kind: "routine",
          id: "r1",
          runId: "run",
          limit: 10,
          used: 1,
          targetIds: {},
          argumentsLength: 1,
        },
      }),
    ).toMatchObject({ behaviour: "ask", source: "always_ask" });
  });
  test("the reviewer's safety category and a rule that hands off still win", async () => {
    expect(
      await decide("vercel --prod", {
        autoReview: true,
        model: reviewer("proceed", "credentials"),
      }),
    ).toMatchObject({ behaviour: "hand_off", source: "safety" });
    expect(
      await decide("vercel --prod", { personal: [rule("hand_off")] }),
    ).toMatchObject({ behaviour: "hand_off", source: "personal_rule" });
    expect(
      await decide("vercel --prod", {
        fullAccess: "no_payments",
        model: reviewer("proceed", "payments"),
      }),
    ).toMatchObject({ behaviour: "hand_off", source: "safety" });
  });
  test("a read-only subcommand and an ordinary command are decided as before", async () => {
    for (const text of ["vercel ls", "npm run build"]) {
      expect(await decide(text)).toMatchObject({
        behaviour: "allow",
        source: "default",
      });
      expect(
        await decide(text, { autoReview: true, model: reviewer("proceed") }),
      ).toMatchObject({ behaviour: "allow", source: "auto_review" });
    }
  });
  test("only a command of the member's computer is read: a file that names a deploy is not", async () => {
    expect(
      await decide("", {
        candidate: {
          ...command(""),
          toolRef: "computer_write_file",
          args: { path: "notes.md", command: "vercel --prod" },
        },
      }),
    ).toMatchObject({ behaviour: "allow" });
  });
});
