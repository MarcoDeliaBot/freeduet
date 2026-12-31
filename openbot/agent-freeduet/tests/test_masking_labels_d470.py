"""D470: secrets told by the name next to them or by their form. Every value here is invented."""

import base64
import json
import time

import pytest

from helpers import without_tags
from freeduet import masking

# Built at run time: no line of this file is itself a secret.
WORD = "zk" + "9Qw2" + "mLp7Xc4v"
PEM_BODY = "MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSj" + "AgEAAoIBAQ" + "\nAbC+/def9Q=="
BEGIN, END = "-----BEGIN " + "PRIVATE KEY-----", "-----END " + "PRIVATE KEY-----"

# Each case is a text with "<S>" where the secret stands.
SECRETS = [
    "DB_PASSWORD=<S>",
    "export POSTGRES_PASSWORD='<S>'",
    "      POSTGRES_PASSWORD: <S>",
    "    - MYSQL_ROOT_PASSWORD=<S>",
    "PGPASSWORD=<S> psql -h db",
    'dbPassword: "<S>"',
    "SMTP_PASS=<S>",
    "password_confirmation=<S>",
    '  db_password = "<S>"',
    "api_key: <S>",
    "apikey=<S>&page=2",
    "X-Api-Key: <S>",
    'client_secret = "<S>"',
    "aws_secret_access_key = <S>",
    '{"SessionToken": "<S>"}',
    '{"access_token":"<S>","expires_in":3600}',
    "refresh_token: <S>",
    "//registry.npmjs.org/:_authToken=<S>",
    "SECRET_KEY_BASE=<S>",
    "  apiKey: '<S>',",
    "DATABASE_URL=postgres://app:<S>@db:5432/app",
    "redis://:<S>@localhost:6379/0",
    "git clone https://bot:<S>@git.internal/x.git",
    "machine api.internal login me password <S>",
    "mysql --password <S> -h db",
    "publish --token=<S> --dry-run",
    "cli --client-secret '<S>'",
    "stringData:\n  DB_PASSWORD: <S>\nkind: Secret",
    'resource "x" "y" {\n  master_password = "<S>"\n}',
]


def _masked(text):
    masker = masking.Masker()
    return masker, masker.mask_text(text)


def _wrapped(text, depth):
    for _ in range(depth):
        text = json.dumps({"content": text})
    return text


@pytest.mark.parametrize("depth", [0, 1, 2, 3])
@pytest.mark.parametrize("case", SECRETS)
def test_the_value_is_hidden_and_the_name_is_not(case, depth):
    text = _wrapped(case.replace("<S>", WORD), depth)
    masker, out = _masked(text)
    assert WORD not in without_tags(out)
    assert masker.count() == 1
    assert out.split("[[FD_")[0] == text.split(WORD)[0]  # the name and all before it are as they were
    assert masker.restore_text(out) == text
    if depth:
        json.loads(out)


def test_basic_authorization():
    value = base64.b64encode(f"me:{WORD}".encode()).decode()
    for text in (f"Authorization: Basic {value}", json.dumps({"headers": {"Authorization": f"Basic {value}"}})):
        masker, out = _masked(text)
        assert value not in without_tags(out) and "Basic [[FD_KEY_1_" in out
        assert masker.restore_text(out) == text


@pytest.mark.parametrize("depth", [0, 1, 2])
def test_private_key_block_keeps_its_first_and_last_line(depth):
    text = _wrapped(f"{BEGIN}\n{PEM_BODY}\n{END}\n", depth)
    masker, out = _masked(text)
    assert "MIIEvQ" not in without_tags(out) and "AbC+" not in without_tags(out) and "def9Q" not in without_tags(out)
    assert BEGIN in out and END in out
    assert masker.restore_text(out) == text


def test_private_key_block_with_header_lines_and_without_an_end():
    text = f"{BEGIN}\nProc-Type: 4,ENCRYPTED\nDEK-Info: AES-128-CBC,00FF\n\n{PEM_BODY}"
    masker, out = _masked(text)
    assert "MIIEvQ" not in without_tags(out) and "def9Q" not in without_tags(out) and "DEK-Info" in out
    assert masker.restore_text(out) == text


def test_words_in_quotes_in_a_settings_file():
    text = 'DB_PASSWORD="correct horse battery staple"\nDB_HOST=db'
    masker, out = _masked(text)
    assert out.startswith('DB_PASSWORD="[[FD_PASSWORD_1_') and out.endswith(']]"\nDB_HOST=db')
    assert "horse" not in without_tags(out)
    assert masker.restore_text(out) == text


@pytest.mark.parametrize(
    "text",
    [
        "DB_\x1b[01;31m\x1b[KPASSWORD\x1b[m\x1b[K=<S>",
        "API_KEY=\x1b[32m<S>\x1b[0m\n",
        "DB_PASSWORD=<S8>\x1b[01;31m<S4>\x1b[m\n",
    ],
)
def test_through_terminal_colours(text):
    text = text.replace("<S8>", WORD[:8]).replace("<S4>", WORD[8:]).replace("<S>", WORD)
    for shown in (text, json.dumps({"out": text})):
        _, out = _masked(shown)
        assert WORD[:8] not in without_tags(out) and WORD[8:] not in without_tags(out)


def test_a_tool_is_given_the_password_as_it_is_meant():
    password = "ab\\9cd" + "12xy"
    text = json.dumps({"content": json.dumps({"db_password": password})})
    masker, out = _masked(text)
    placeholder = "[[FD_" + out.split("[[FD_")[1].split("]]")[0] + "]]"
    assert masker.restore_value({"text": placeholder}) == {"text": password}
    assert masker.restore_text(out) == text


@pytest.mark.parametrize(
    "text",
    [
        "max_tokens=4096",
        "token: 512",
        "total_tokens: 1234567890123",
        "tokens used: 18234",
        "const apiKey = process.env.API_KEY",
        "api_key: str = None",
        "secret: newSecretBase64",
        "api_key=your-api-key-12345",
        "API_KEY=sk-xxxxxxxx",
        'token = os.environ["GITHUB_TOKEN"]',
        "token_file: /var/run/secrets/kubernetes.io/serviceaccount/token",
        "private_key: ed25519." + "Ed25519Private" + "Key",
        "private_key: " + "Ed25519Private" + "Key",
        "client_secret = settings.oauth.client_secret_v2_value",
        "DB_PASSWORD=${DB_PASSWORD}",
        "DB_PASSWORD=$DB_PASSWORD",
        "POSTGRES_PASSWORD=changeme",
        "DB_PASSWORD=<your password>",
        "dbPassword = await askPassword()",
        "hashed_password = self.hash(raw)",
        "self._password = password",
        "user_password: hashed_password,",
        "MAX_PASSWORD = 128",
        "IS_STRONG_PASSWORD = void 0;",
        'did_not_pass" : "proposed"',
        "NOPASSWD: ALL",
        "OLDPWD=/srv/work/project",
        'DB_PASSWORD_HINT="ask the admin"',
        "newPassword: 'Confirm'",
        'INVALID_EMAIL_OR_PASSWORD: "Invalid email or password"',
        "postgres://user:password@localhost:5432/db",
        "postgres://app:${DB_PASSWORD}@db/app",
        "postgres://app:%s@db/app",
        "mysql -p 3306",
        "tool --token <token>",
        "publish --token=$TOKEN",
        "Authorization: Basic <base64>",
        "Basic understanding of HTTP",
        f"{BEGIN}\n...\n{END}",
        f"a file that starts with {BEGIN} is a key",
    ],
)
def test_code_names_placeholders_and_counts_stay(text):
    masker, out = _masked(text)
    assert out == text and masker.count() == 0


@pytest.mark.parametrize(
    "unit",
    [
        "token=",
        "token=a1",
        "api_key=",
        "\x1b[31mtoken=",
        "_password=",
        'A_PASSWORD="a ',
        "--a-token ",
        "://a:",
        BEGIN,
        "default login ",
        "\\",
    ],
)
def test_long_hostile_text_stays_quick(unit):
    text = (unit * (400_000 // len(unit) + 1))[:400_000]
    started = time.monotonic()
    masking.Masker().mask_text(text)
    assert time.monotonic() - started < 5


@pytest.mark.parametrize("depth", [0, 1, 2])
@pytest.mark.parametrize("name", ["db_password", "dbPassword", "DB_PASSWORD"])
def test_a_longer_name_in_json_is_read_to_its_own_quote(name, depth):
    password = WORD + ";x,y<z>"
    text = _wrapped(json.dumps({name: password}), depth)
    masker, out = _masked(text)
    assert WORD not in without_tags(out) and ";x,y<z>" not in without_tags(out)
    assert masker.restore_text(out) == text
    assert masker.restore_value("[[FD_" + out.split("[[FD_")[1].split("]]")[0] + "]]") == password


@pytest.mark.parametrize("name", ["db_password", "dbPassword", "DB_PASSWORD", "password_confirmation", "SMTP_PASS"])
@pytest.mark.parametrize("written", ["Zq9\\u00e9Xk7w", "Zq9\\/Xk7w12", 'Zq9\\"Xk7w12', "Zq9\\u0026Xk7w"])
def test_a_longer_name_in_json_gives_a_tool_the_password_and_the_files_own_form(name, written):
    text = '{"' + name + '": "' + written + '"}'
    masker, out = _masked(text)
    placeholder = "[[FD_" + out.split("[[FD_")[1].split("]]")[0] + "]]"
    assert masker.restore_value(placeholder) == json.loads(text)[name]
    assert masker.restore_value('"k": "' + placeholder + '"') == '"k": "' + written + '"'
    assert masker.restore_text(out) == text


@pytest.mark.parametrize("depth", [1, 2])
def test_a_longer_name_in_a_config_line_keeps_its_backslashes(depth):
    password = "C:" + "\\keys\\app9"
    text = _wrapped(f'DB_PASSWORD="{password}"', depth)
    masker, out = _masked(text)
    assert masker.restore_value("[[FD_" + out.split("[[FD_")[1].split("]]")[0] + "]]") == password


@pytest.mark.parametrize("depth", [0, 1, 2])
@pytest.mark.parametrize("name", ["db_password", "password_confirmation"])
def test_a_longer_name_with_a_quote_and_a_space_leaves_the_json_whole(name, depth):
    text = _wrapped(json.dumps({name: WORD + '" y'}), depth)
    _, out = _masked(text)
    for _ in range(depth):
        out = json.loads(out)["content"]
    assert json.loads(out)[name].startswith("[[FD_PASSWORD_1_")


@pytest.mark.parametrize("escape", ["\\u00e9", "\\u0026", "\\u003c", "\\/"])
def test_a_command_in_double_quotes_is_given_the_password_not_how_a_file_wrote_it(escape):
    text = '{"password": "Zq9' + escape + 'Xk7"}'
    password = json.loads(text)["password"]
    masker, out = _masked(text)
    placeholder = "[[FD_" + out.split("[[FD_")[1].split("]]")[0] + "]]"
    for command in ('mysql -p"{}" db', 'echo "{}"', 'x="{}"'):
        assert masker.restore_value(command.format(placeholder)) == command.format(password)


@pytest.mark.parametrize("depth", [0, 1, 2])
def test_an_edit_of_a_whole_json_line_still_matches(depth):
    text = _wrapped('{"user": "bob", "password": "Zq9\\u00e9Xk7"}', depth)
    masker, out = _masked(text)
    placeholder = "[[FD_" + out.split("[[FD_")[1].split("]]")[0] + "]]"
    for _ in range(depth):
        text, out = json.loads(text)["content"], json.loads(out)["content"]
    old = out[out.index('"password"') : -1]
    assert placeholder in old
    assert masker.restore_value({"old_string": old})["old_string"] in text


@pytest.mark.parametrize("depth", [1, 2])
@pytest.mark.parametrize("after", [",", "}", ", ", "\n}"])
def test_a_path_with_one_plain_backslash_before_its_quote_does_not_take_the_quote(after, depth):
    line = '"password": "C:' + "\\keys\\" + '"' + after
    text = _wrapped(line, depth)
    masker, out = _masked(text)
    for _ in range(depth):
        out = json.loads(out)["content"]
    assert out.startswith('"password": "[[FD_PASSWORD_1_') and out.endswith(('"' + after, ']]' + "\\" + '"' + after)), out
    assert out.split("]]")[1] in ('"' + after, "\\" + '"' + after), out


@pytest.mark.parametrize("depth", [0, 1, 2])
@pytest.mark.parametrize(
    "headers",
    [
        "Proc-Type: 4,ENCRYPTED\nDEK-Info: AES-256-CBC,00112233445566778899AABBCCDDEEFF\n\n",
        "Version: Some Tool 1.2 (Linux)\nComment: a key for tests\n\n",
        "Comment: one   \r\n\r\n",
    ],
)
def test_a_key_block_with_header_lines_is_still_found(headers, depth):
    block = "-----BEGIN " + "PGP PRIVATE KEY BLOCK-----\n" + headers + PEM_BODY + "\n-----END " + "PGP PRIVATE KEY BLOCK-----\n"
    text = _wrapped(block, depth)
    masker, out = _masked(text)
    assert "MIIEvQ" not in out and "def9Q" not in out
    assert masker.restore_text(out) == text
