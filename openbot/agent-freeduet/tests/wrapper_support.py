"""D293: a `claude` stand-in that is a program on every platform.

On Linux and macOS a stand-in CLI is a `#!/bin/sh` wrapper that sets `FAKE_CLAUDE_DIR` and runs the fake with
Python, exactly as before (`write_wrapper` writes the same bytes). Windows cannot run a shell script by its path, and
a `.cmd` file would pass the CLI's arguments through the command interpreter (a prompt with a quote or a line
break would be changed on the way). So on Windows the wrapper is a placeholder file, and `shim_for_windows`
(an autouse fixture in conftest) makes `asyncio.create_subprocess_exec` start `python fake_claude.py ...` with the
same variable instead, whenever the program asked for is a registered placeholder. Nothing of the service changes.
"""

import os
import sys
from pathlib import Path

WINDOWS = sys.platform == "win32"

# placeholder path -> (the Python script it stands for, the variables it sets)
REGISTERED: dict[str, tuple[str, dict[str, str]]] = {}


def write_wrapper(path: Path, script: Path, env: dict[str, str] | None = None) -> Path:
    """`path` becomes a program that runs `script` with this Python and `env` set, passing its own arguments on."""
    env = env or {}
    if WINDOWS:
        path.write_text("placeholder: see tests/wrapper_support.py\n", encoding="utf-8")
        REGISTERED[str(path)] = (str(script), dict(env))
        return path
    assignments = "".join(f'{name}="{value}" ' for name, value in env.items())
    path.write_text(f'#!/bin/sh\n{assignments}exec "{sys.executable}" "{script}" "$@"\n')
    path.chmod(0o755)
    return path


def rewrite(args: tuple, kwargs: dict) -> tuple[tuple, dict]:
    """The call to make instead, when `args[0]` is a registered placeholder; the same call otherwise."""
    entry = REGISTERED.get(str(args[0])) if args else None
    if entry is None:
        return args, kwargs
    script, extra = entry
    env = dict(kwargs.get("env") if kwargs.get("env") is not None else os.environ)
    env.update(extra)
    return (sys.executable, script, *args[1:]), {**kwargs, "env": env}


def alive(pid: int) -> bool:
    """Whether a process with this id is running. `os.kill(pid, 0)` on Linux (what the tests always used); on Windows
    signal 0 is not a thing (WinError 87), so the process is opened and its exit code asked."""
    if WINDOWS:
        import ctypes
        from ctypes import wintypes

        kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
        kernel32.OpenProcess.restype = wintypes.HANDLE
        kernel32.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
        kernel32.GetExitCodeProcess.argtypes = [wintypes.HANDLE, ctypes.POINTER(wintypes.DWORD)]
        kernel32.CloseHandle.argtypes = [wintypes.HANDLE]
        handle = kernel32.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
        if not handle:
            return False
        try:
            code = wintypes.DWORD()
            kernel32.GetExitCodeProcess(handle, ctypes.byref(code))
            return code.value == 259  # STILL_ACTIVE
        finally:
            kernel32.CloseHandle(handle)
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    return True
