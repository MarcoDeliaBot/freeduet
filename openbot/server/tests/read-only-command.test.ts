import { describe, expect, test } from "bun:test";
import { decideAction } from "../src/approvals/policy";
import {
  isReadOnlyWorkspaceCommand,
  READ_ONLY_COMMAND_REASON,
  readOnlyCommandVerdict,
} from "../src/approvals/read-only-command";
import type { ApprovalCandidate, ApprovalRule } from "../src/approvals/types";

/**
 * D243 (docs/M1_PLAN.md section 189): the list of read-only commands a member's own computer runs without a card.
 * The live case: the Claude subscription was at its weekly limit, the reviewer answered 503, and every `ls` became a card.
 */

const LIVE =
  "cd /workspace && ls -la out/ && wc -c out/labirinto-pastello.html";

const runCommand = (
  command: string,
  over: Partial<ApprovalCandidate> = {},
): ApprovalCandidate => ({
  actorId: "owner",
  botId: "kai",
  toolRef: "computer_run_command",
  effect: "write",
  scope: "workspace",
  args: { command },
  ...over,
});

const unreachable = async () => {
  throw new Error("router model answered 503");
};

const base = {
  team: [],
  personal: [] as ApprovalRule[],
  customRulesEnabled: true,
  autoReview: true,
  askBeforeChanges: true,
};

describe("the parser", () => {
  test("the live command and the ordinary read-only commands qualify", () => {
    for (const command of [
      LIVE,
      "ls",
      "ls -la",
      "pwd",
      "cat out/index.html",
      "head -n 20 notes.txt",
      "head -5 notes.txt",
      "tail -n 5 log.txt",
      "wc -l a.txt b.txt",
      "egrep -n foo a.txt",
      "fgrep -c foo a.txt",
      'grep -n "TODO" src/a.js',
      "grep -c needle haystack.txt | head -3",
      'find . -name "*.html" -type f',
      "ls ./*.html",
      "ls -la out/*.png",
      "du -sh out/*",
      "find . -name a*.md",
      "find . -iname a*.MD -type f",
      "find out -path out/*.png",
      "find out/* -maxdepth 1",
      "stat out/*",
      "tree out/*",
      "ls a?",
      "ls a[bc]x*",
      "ls out/[a-c]*.png",
      "ls /workspace/out/*",
      "ls ./*.html | wc -l",
      "ls ./*",
      "ls a*",
      "find . -name a*",
      "ls -- ./*",
      "find out -maxdepth 2 -newer out/a.html",
      "file out/a.png",
      "stat -c %s out/a.png",
      "du -sh out",
      "df -h",
      "echo hello world",
      "printf '%s\\n' hello",
      "sort -u names.txt | uniq -c",
      "diff a.txt b.txt",
      "cmp a.bin b.bin",
      "tree -L 2",
      "basename out/a.html .html",
      "dirname out/a.html",
      "realpath out/a.html",
      "which node",
      "type ls",
      "date +%Y-%m-%d",
      "true",
      "nl -ba a.txt",
      "cut -d, -f1 data.csv",
      "tr -d '\\n' | wc -c",
      "sha256sum out/a.html",
      "md5sum out/a.html",
      "ls missing || echo none",
      "ls; pwd",
      "cd out && ls",
      "ls /workspace/out",
    ])
      expect({ command, verdict: readOnlyCommandVerdict(command) }).toEqual({
        command,
        verdict: { ok: true },
      });
  });

  // One entry per class of refusal in the brief; each must be refused by the parser, so it reaches today's path.
  const refused: Record<string, string[]> = {
    "a command that writes or deletes, joined to a read": [
      "ls; rm -rf x",
      "ls && rm x",
      "ls | rm x",
      "ls || rm x",
      "cat a.txt; mv a b",
    ],
    "a command that is not on the list": [
      "rm x",
      "cp a b",
      "touch a",
      "mkdir out",
      "curl https://example.com",
      "python3 x.py",
      "sed -i s/a/b/ x",
      "awk 1 x",
      "tee x",
      "chmod 777 x",
      "bash -c ls",
      "sh x.sh",
      "node x.js",
      "git status",
      "constructor",
      "toString",
    ],
    "a redirection": [
      "cat a > b",
      "cat a >> b",
      "cat < a",
      "cat <<EOF",
      "cat <<< hi",
      "ls &> out.txt",
      "ls 2> err.txt",
      "echo x >> f",
      "ls >out",
      "echo 'x' > f",
    ],
    "a command or process substitution": [
      "ls $(whoami)",
      "ls `whoami`",
      "cat <(ls)",
      "echo >(cat)",
      'echo "$(id)"',
      'echo "`id`"',
    ],
    "a subshell or a group": ["(ls)", "{ ls; }", "ls; (cd x)"],
    "a variable, a brace or a tilde the parser cannot prove literal": [
      "ls $HOME",
      "echo $" + "{HOME}",
      "ls {a,b}",
      "ls ~",
      "ls ~/out",
      'ls "$HOME"',
      "cd",
      "cd -",
    ],
    "an unquoted glob in a command that reads contents": [
      "cat out/*",
      "cat *.html",
      "head out/*",
      "grep x *",
      "wc -c *.html",
      "diff a.txt *.txt",
      "file *.png",
      "md5sum *",
      "echo *",
      "printf %s *",
      "sort *.txt",
      "ls | cat *",
    ],
    "an unquoted glob that is not a plain place": [
      "ls .env*",
      "ls *key*",
      "ls *.pem",
      "ls /etc/*",
      "ls ../*",
      "ls */../*",
      "ls ~/*",
      "ls {a,b}",
      "ls **",
      "ls .*",
      "ls .[a-z]*",
      "ls [.]*",
      "ls /workspace/../*",
      "ls /*",
      "ls -*",
      "ls *",
      "du *",
      "stat *",
      "tree *",
      "ls ?x",
      "ls [ab]*",
      "ls out/* *",
      "ls -- *",
      "find . -name *",
      "find . -name *.md",
      "find . -iname *.MD -type f",
      "find * -maxdepth 1",
      "ls -I *.x",
      "tree -P *.x",
      "stat -c *",
      "du --max-depth=*",
      "ls .git*",
      "find . -name .env*",
      "find . -name *key*",
      "find . -name *secret*",
      "find . -type *",
      "find . -newer *",
      "find . -printf *",
      "find . -regex *",
      "find . -size *",
      "find . -path /etc/*",
      "find /etc/* -name x",
      "find ../* -name x",
    ],
    "an environment assignment": [
      "FOO=bar ls",
      "PATH=/tmp ls",
      "LD_PRELOAD=x ls",
    ],
    "backgrounding or a newline": [
      "ls &",
      "ls & rm x",
      "ls\nrm x",
      "ls\r\nrm x",
      "ls \\\nrm x",
    ],
    "xargs, env, nohup, sudo": [
      "ls | xargs rm",
      "env ls",
      "nohup ls",
      "sudo ls",
      "find . | xargs cat",
    ],
    "a path to a binary": [
      "/bin/ls",
      "./ls",
      "/usr/bin/cat x",
      "/workspace/ls",
      "../ls",
    ],
    "a file outside the workspace": [
      "cat /etc/passwd",
      "ls /",
      "ls /tmp",
      "cat ../outside.txt",
      "ls /workspace/../etc",
      "ls /workspacex",
      "cat /proc/self/environ",
      "ls /sys",
      "cat /etc/shadow",
      "grep -r pass /",
      "cd /",
      "cd ..",
      "df /",
    ],
    "a place that holds a secret": [
      "cat ~/.ssh/id_rsa",
      "cat .env",
      "cat out/.env.local",
      "cat /workspace/.env",
      "cat server.key",
      "cat cert.pem",
      "ls credentials",
      "cat cookies.sqlite",
      "ls chrome-profile",
      "ls .ssh",
      "cat id_rsa",
      "cat my-api-key.txt",
      "find . -newer .env",
    ],
    "a find that acts": [
      "find . -delete",
      "find . -exec rm {} ;",
      "find . -exec cat x ;",
      "find . -execdir ls ;",
      "find . -ok rm x ;",
      "find . -okdir rm x ;",
      "find . -fprint out.txt",
      "find . -fprint0 out.txt",
      "find . -fprintf out.txt x",
      "find . -fls out.txt",
      "find / -name x",
      "find .. -name x",
      "find -L .",
      "find . -foo",
    ],
    "an option that writes or never ends": [
      "sort -o out.txt a.txt",
      "sort -ro out.txt a.txt",
      "sort --output=out.txt a.txt",
      "sort -T /tmp a.txt",
      "sort --compress-program=sh a.txt",
      "uniq a.txt out.txt",
      "tree -o out.txt",
      "tail -f log.txt",
      "tail -F log.txt",
      "tail --follow log.txt",
      "md5sum -c sums.txt",
      "sha256sum --check sums.txt",
      "date -s 2020-01-01",
      "date -f x",
      "printf '%n' x",
      "printf -v name x",
      "grep -R x .",
      "grep -f patterns.txt x",
      "file -C",
      "stat -L x",
    ],
    "a recursive read, or a repository's own folder": [
      "grep -r . /workspace",
      "grep -rh . .",
      "grep -R x .",
      "egrep -r x .",
      "fgrep -nr x .",
      "grep --recursive x .",
      "grep --dereference-recursive x .",
      "diff -r . /workspace/b",
      "diff --recursive a b",
      "cat .git/config",
      "cat /workspace/.git/config",
      "cat ./.GIT/config",
      "cat .gitconfig",
      "cat app/config.json",
      "cat Settings.json",
      "cat id_custom",
      "printf '%2$n' a",
      "printf '%1$n' a",
    ],
    "an unterminated or odd quote": ["echo 'abc", 'echo "abc', "echo \\x"],
    "an empty part": ["", "   ", "ls &&", "&& ls", "ls ;; ls", "ls |", "ls;"],
    "an expansion in a word": ["echo =ls", "echo a#b", "echo !x", "ls ^a"],
  };
  for (const [kind, commands] of Object.entries(refused))
    test(`refuses ${kind}`, () => {
      for (const command of commands)
        expect({ command, ok: readOnlyCommandVerdict(command).ok }).toEqual({
          command,
          ok: false,
        });
    });

  test("only the command text and a timeout, only in the workspace scope of the computer", () => {
    const yes = { toolRef: "computer_run_command", scope: "workspace" };
    expect(
      isReadOnlyWorkspaceCommand({ ...yes, args: { command: "ls" } }),
    ).toBe(true);
    expect(
      isReadOnlyWorkspaceCommand({
        ...yes,
        args: { command: "ls", timeoutMs: 1000, signal: undefined },
      }),
    ).toBe(true);
    expect(
      isReadOnlyWorkspaceCommand({
        ...yes,
        args: { command: "ls", cwd: "/" },
      }),
    ).toBe(false);
    expect(
      isReadOnlyWorkspaceCommand({
        ...yes,
        scope: "host",
        args: { command: "ls" },
      }),
    ).toBe(false);
    expect(
      isReadOnlyWorkspaceCommand({
        ...yes,
        toolRef: "host_run_command",
        args: { command: "ls" },
      }),
    ).toBe(false);
    expect(isReadOnlyWorkspaceCommand({ ...yes, args: "ls" })).toBe(false);
    expect(isReadOnlyWorkspaceCommand({ ...yes, args: { command: 5 } })).toBe(
      false,
    );
  });
});

describe("the gate (decideAction)", () => {
  test("the live command runs with the reviewer unreachable (503) and no card, and the audit says why", async () => {
    const outcome = await decideAction({
      ...base,
      candidate: runCommand(LIVE),
      model: unreachable,
      messages: [{ id: "u1", role: "user", content: "List the output" }],
    });
    expect(outcome).toMatchObject({
      behaviour: "allow",
      source: "read_only_command",
      reason: READ_ONLY_COMMAND_REASON,
    });
    expect(outcome.review).toBeUndefined();
  });

  test("the reviewer is not asked at all", async () => {
    const calls: string[] = [];
    await decideAction({
      ...base,
      candidate: runCommand("ls -la"),
      model: async (prompt: string) => {
        calls.push(prompt);
        return "{}";
      },
    });
    expect(calls).toEqual([]);
  });

  // Each class still reaches today's path: with the reviewer down, that path is a card.
  test("every refused class still reaches today's path (a card, with the reviewer down)", async () => {
    for (const command of [
      "ls; rm -rf x",
      "cat a > b",
      "find . -delete",
      "ls $(whoami)",
      "cat ~/.ssh/id_rsa",
      "ls | xargs rm",
      "echo x >> f",
      "cat .env",
      "cat /etc/passwd",
      "FOO=bar ls",
      "ls &",
      "(ls)",
      "env ls",
      "/bin/ls",
    ]) {
      const outcome = await decideAction({
        ...base,
        candidate: runCommand(command),
        model: unreachable,
      });
      expect({ command, behaviour: outcome.behaviour }).toEqual({
        command,
        behaviour: "ask",
      });
      expect(outcome.source).toBe("auto_review");
      expect(outcome.review?.failedClosed).toBe(true);
    }
  });

  test("not the person's own computer, not another scope, not another tool", async () => {
    for (const candidate of [
      runCommand("ls", { toolRef: "host_run_command", scope: "host" }),
      runCommand("ls", { scope: "browser" }),
      runCommand("ls", { toolRef: "host/run_command" }),
      runCommand("ls", { toolRef: "programs/run" }),
    ]) {
      const outcome = await decideAction({
        ...base,
        candidate,
        model: unreachable,
      });
      expect(outcome.source).not.toBe("read_only_command");
    }
  });

  test("a command held to a card by a D35 reason (a remote session's, a standing rule's) is held exactly as before", async () => {
    const outcome = await decideAction({
      ...base,
      candidate: runCommand("ls"),
      alwaysAsk: "A command from a remote session is asked every time.",
      model: unreachable,
    });
    expect(outcome).toMatchObject({ behaviour: "ask", source: "always_ask" });
  });

  test("a command that holds safety words follows today's path", async () => {
    for (const command of [
      "echo 'send payment'",
      "echo password",
      "cat checkout.html",
    ]) {
      const outcome = await decideAction({
        ...base,
        candidate: runCommand(command),
        model: unreachable,
      });
      expect({ command, source: outcome.source }).not.toEqual({
        command,
        source: "read_only_command",
      });
    }
  });

  test("a paused member is not let through by the list", async () => {
    const outcome = await decideAction({
      ...base,
      candidate: runCommand("ls"),
      botPaused: true,
      model: unreachable,
    });
    expect(outcome.behaviour).toBe("ask");
    expect(outcome.source).not.toBe("read_only_command");
  });

  test("a team or personal rule that asks or hands off still wins; an allow rule does not weaken it", async () => {
    const rule = (behaviour: ApprovalRule["behaviour"]): ApprovalRule => ({
      id: `rule-${behaviour}`,
      ownerUserId: "owner",
      botId: "*",
      toolRef: "computer_run_command",
      effect: "*",
      scope: "*",
      behaviour,
      revokedAt: null,
      createdAt: new Date(),
    });
    const team = (behaviour: ApprovalRule["behaviour"]) => {
      const { ownerUserId: _owner, ...rest } = rule(behaviour);
      return { ...rest, id: `team-${behaviour}`, createdBy: "admin" };
    };
    expect(
      await decideAction({
        ...base,
        candidate: runCommand("ls"),
        team: [team("ask")],
        model: unreachable,
      }),
    ).toMatchObject({ behaviour: "ask", ruleId: "team-ask" });
    expect(
      await decideAction({
        ...base,
        candidate: runCommand("ls"),
        personal: [rule("hand_off")],
        model: unreachable,
      }),
    ).toMatchObject({ behaviour: "hand_off", source: "personal_rule" });
    expect(
      (
        await decideAction({
          ...base,
          candidate: runCommand("ls"),
          personal: [rule("ask")],
          model: unreachable,
        })
      ).source,
    ).not.toBe("read_only_command");
    expect(
      (
        await decideAction({
          ...base,
          candidate: runCommand("ls"),
          personal: [rule("pre_approved")],
          model: unreachable,
        })
      ).source,
    ).not.toBe("read_only_command");
  });

  test("Full access does not change a refusal: a refused command still goes to the reviewer's floor", async () => {
    const outcome = await decideAction({
      ...base,
      candidate: runCommand("cat a > b"),
      fullAccess: "full",
      model: unreachable,
    });
    expect(outcome.source).not.toBe("read_only_command");
  });
});
