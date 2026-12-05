import { describe, expect, test } from "bun:test";
import { redactAuditPayload } from "../src/audit";
import { scrubCommand, scrubSecretShapes } from "../src/telemetry/scrub";

// Secret-shaped fixtures are built at run time, never written as one literal.
const tail = (n: number) => "a1B2c3D4e5".repeat(Math.ceil(n / 10)).slice(0, n);
const antKey = `${"sk-"}${"ant-"}${tail(40)}`;
const ghToken = `${"gh"}${"p_"}${tail(36)}`;
const awsKey = `${"AKI"}${"A"}${"ABCDEFGHIJKLMNOP"}`;
const jwt = [
  `${"ey"}${"J"}${tail(12)}`,
  `${"ey"}${"J"}${tail(12)}`,
  tail(16),
].join(".");
const pass = `pw-${tail(12)}`;

describe("audit payload values", () => {
  test("a key inside a command and inside plain text is removed, the shape stays", () => {
    const out = redactAuditPayload({
      action: "computer_run_command",
      command: `ANTHROPIC_API_KEY=${antKey} claude -p hi`,
      nested: [{ note: `token ${ghToken} and ${awsKey} and ${jwt}` }],
      url: `https://deploy:${pass}@git.example.test/repo.git`,
      header: `Authorization-ish Bearer ${tail(30)}`,
    }) as {
      action: string;
      command: string;
      nested: { note: string }[];
      url: string;
    };
    const text = JSON.stringify(out);
    for (const secret of [antKey, ghToken, awsKey, jwt, pass, tail(30)]) {
      expect(text).not.toContain(secret);
    }
    expect(out.action).toBe("computer_run_command");
    expect(out.command).toContain("claude -p hi");
    expect(out.nested[0].note).toContain("[REDACTED]");
    expect(out.url).toBe("https://deploy:[REDACTED]@git.example.test/repo.git");
  });

  test("a passphrase in a command is removed in every form", () => {
    const out = redactAuditPayload({
      command: `gpg --passphrase ${pass} -c f; BORG_PASSPHRASE=${pass} borg list`,
    }) as { command: string };
    expect(out.command).not.toContain(pass);
    expect(out.command).toContain("borg list");
  });

  test("text that is not secret-shaped is kept as written", () => {
    const payload = {
      title: "Send the Basic plan quote to Anna: password reset steps attached",
      reason: "Bearer of good news, see https://example.test/a@b and sk-short",
      count: 3,
      ok: true,
      none: null,
    };
    expect(redactAuditPayload(payload)).toEqual(payload);
  });

  test("a long string of one letter is handled in linear time", () => {
    const started = performance.now();
    scrubSecretShapes("a".repeat(400_000));
    scrubSecretShapes(`-----BEGIN PRIVATE KEY-----`.repeat(5000));
    expect(performance.now() - started).toBeLessThan(2000);
  });

  test("a field named for a passphrase is hidden whole", () => {
    expect(
      redactAuditPayload({ passphrase: pass, private_key: "x", kept: "y" }),
    ).toEqual({
      passphrase: "[REDACTED]",
      private_key: "[REDACTED]",
      kept: "y",
    });
  });
});

describe("passphrases in a command (Action Recording, OTel)", () => {
  const cases: [string, string][] = [
    [`gpg --batch --passphrase ${pass} -d f`, "-d f"],
    [`gpg --passphrase=${pass} -d f`, "-d f"],
    [`BORG_PASSPHRASE=${pass} borg create r::a .`, "borg create"],
    [`export BORG_NEWPASSPHRASE='${pass}'`, "export"],
    [`openssl enc -aes-256-cbc -in a -pass pass:${pass}`, "-in a"],
    [`openssl rsa -in k.pem -passin pass:${pass} -out o.pem`, "-out o.pem"],
    [`ssh-keygen -t ed25519 -f k -N ${pass}`, "-t ed25519"],
    [`ssh-keygen -p -P ${pass} -N "${pass}2" -f k`, "-f k"],
  ];
  for (const [command, kept] of cases) {
    test(command.slice(0, 40), () => {
      const out = scrubCommand(command);
      expect(out).not.toContain(pass);
      expect(out).toContain(kept);
    });
  }
  test("where the secret lives is kept, and an empty -N is not eaten", () => {
    expect(scrubCommand("openssl rsa -passin env:KEYPASS -in k")).toContain(
      "env:KEYPASS",
    );
    expect(scrubCommand("ssh-keygen -N '' -f k")).toContain("-f k");
    expect(scrubCommand("gpg --passphrase-file /run/p -d f")).toContain(
      "/run/p",
    );
  });
});

describe("scrubCommand takes bounded time (D301)", () => {
  const time = (fn: () => unknown) => {
    const start = performance.now();
    fn();
    return performance.now() - start;
  };
  test("a long run before a secret word is linear", () => {
    expect(time(() => scrubCommand(`${"A".repeat(40_000)}TOKEN`))).toBeLessThan(
      200,
    );
    expect(
      time(() => scrubCommand(`${"a_".repeat(50_000)}PASSWORD`)),
    ).toBeLessThan(200);
  });
  test("many mysql words and no password flag stay fast (upstream #819 made the flag case-sensitive)", () => {
    expect(
      time(() => scrubCommand(`${"mysql ".repeat(20_000)} -P1`)),
    ).toBeLessThan(1000);
    expect(
      time(() => scrubCommand(`mysql ${"-P3306 ".repeat(40_000)}`)),
    ).toBeLessThan(1000);
  });
  test("a mysql port and password in one command: the port is kept, the password goes", () => {
    expect(scrubCommand("mysql -h db -P3306 -phunter2 -e 'select 1'")).toBe(
      "mysql -h db -P3306 -p[REDACTED] -e 'select 1'",
    );
    // A real password after a long run of options is still found.
    const far = `mysql ${"--opt=x ".repeat(100)}-P3306 -phunter2 app`;
    expect(scrubCommand(far)).toContain("-P3306 -p[REDACTED] app");
    expect(scrubCommand(far)).not.toContain("hunter2");
  });
  test("a 50k command through the audit path is capped, marked and fast", () => {
    let out: { command: string } = { command: "" };
    const ms = time(() => {
      out = redactAuditPayload({
        command: `echo ${"x".repeat(50_000)} TOKEN=${pass}`,
      }) as { command: string };
    });
    expect(ms).toBeLessThan(200);
    expect(out.command).toContain("more characters not kept");
    expect(out.command.length).toBeLessThan(17_000);
  });
  test("a real name is still found near the 64-character bound", () => {
    expect(scrubCommand(`MY_SERVICE_API_TOKEN=${pass} run`)).not.toContain(
      pass,
    );
  });
  test("a scheme with a digit in front still has its password removed", () => {
    for (const url of [`1http://u:${pass}@h`, `xhttp://u:${pass}@h`]) {
      expect(scrubCommand(url)).not.toContain(pass);
      expect(scrubSecretShapes(url)).not.toContain(pass);
    }
  });
});
