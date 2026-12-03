"""Starting a child in a group of its own, and stopping the whole group (D293, native Windows).

On Linux this is what `claude_cli` always did: `start_new_session=True` at the start, `os.killpg(pid,
SIGKILL)` at the stop, and nothing here changes it. Windows has neither call. There the child is created
with `CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW` and put in a Job Object that kills what is in it when
the job closes. Stopping terminates the job, so the bridge that the CLI launched dies with it, even when
the CLI itself has already gone (a process tree walk by parent id would lose it then). If the job cannot be
made or joined, the stop falls back to `taskkill /PID <pid> /T /F`.

Two limits, accepted for now. (1) The child is created first and put in the job afterwards, because asyncio
offers no `CREATE_SUSPENDED` start: a grandchild made in that short window is outside the job. The window is
short (the CLI starts its helpers after it has begun reading its arguments) but it was not measured, so this is
an expectation, not a proof.
(2) The `taskkill /T` fallback walks the tree by parent id, so it cannot reach a bridge whose CLI already
exited; it is used only when the job could not be made, which did not happen in any CI run of this phase.

The Windows half cannot run on Linux; the pure helpers (`new_group_kwargs`, `taskkill_command`) can, and are
tested there. The Windows half is exercised by the agent-freeduet job of
`.github/workflows/windows-native-suite.yml`.
"""

from __future__ import annotations

import asyncio
import os
import signal
import subprocess
import sys
from contextlib import suppress

CREATE_NEW_PROCESS_GROUP = 0x00000200
CREATE_NO_WINDOW = 0x08000000

_JOBS: dict[int, int] = {}


def is_windows(platform: str | None = None) -> bool:
    return (sys.platform if platform is None else platform) == "win32"


def new_group_kwargs(platform: str | None = None) -> dict:
    """The keyword arguments that give a child a process group of its own."""
    if is_windows(platform):
        return {"creationflags": CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW}
    return {"start_new_session": True}


def taskkill_command(pid: int, system_root: str | None = None) -> list[str]:
    """`taskkill` for the tree of `pid`, from the system folder when the environment names it."""
    root = system_root if system_root is not None else os.environ.get("SystemRoot")
    program = os.path.join(root, "System32", "taskkill.exe") if root else "taskkill"
    return [program, "/PID", str(int(pid)), "/T", "/F"]


# ---- the Windows half (ctypes) ----

_PROCESS_SET_QUOTA = 0x0100
_PROCESS_TERMINATE = 0x0001
_JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x2000
_JOB_OBJECT_EXTENDED_LIMIT_INFORMATION = 9


def _kernel32():
    import ctypes
    from ctypes import wintypes

    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel32.CreateJobObjectW.restype = wintypes.HANDLE
    kernel32.CreateJobObjectW.argtypes = [wintypes.LPVOID, wintypes.LPCWSTR]
    kernel32.SetInformationJobObject.restype = wintypes.BOOL
    kernel32.SetInformationJobObject.argtypes = [wintypes.HANDLE, ctypes.c_int, wintypes.LPVOID, wintypes.DWORD]
    kernel32.OpenProcess.restype = wintypes.HANDLE
    kernel32.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
    kernel32.AssignProcessToJobObject.restype = wintypes.BOOL
    kernel32.AssignProcessToJobObject.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
    kernel32.TerminateJobObject.restype = wintypes.BOOL
    kernel32.TerminateJobObject.argtypes = [wintypes.HANDLE, wintypes.UINT]
    kernel32.CloseHandle.restype = wintypes.BOOL
    kernel32.CloseHandle.argtypes = [wintypes.HANDLE]
    return ctypes, wintypes, kernel32


def _make_job_and_join(pid: int) -> int | None:  # pragma: no cover - Windows only
    """A kill-on-close Job Object holding `pid`, or None when any step fails."""
    ctypes, wintypes, kernel32 = _kernel32()

    class IO_COUNTERS(ctypes.Structure):
        _fields_ = [(name, ctypes.c_ulonglong) for name in (
            "ReadOperationCount", "WriteOperationCount", "OtherOperationCount",
            "ReadTransferCount", "WriteTransferCount", "OtherTransferCount")]

    class BASIC(ctypes.Structure):
        _fields_ = [
            ("PerProcessUserTimeLimit", ctypes.c_int64), ("PerJobUserTimeLimit", ctypes.c_int64),
            ("LimitFlags", wintypes.DWORD), ("MinimumWorkingSetSize", ctypes.c_size_t),
            ("MaximumWorkingSetSize", ctypes.c_size_t), ("ActiveProcessLimit", wintypes.DWORD),
            ("Affinity", ctypes.c_size_t), ("PriorityClass", wintypes.DWORD), ("SchedulingClass", wintypes.DWORD),
        ]

    class EXTENDED(ctypes.Structure):
        _fields_ = [
            ("BasicLimitInformation", BASIC), ("IoInfo", IO_COUNTERS),
            ("ProcessMemoryLimit", ctypes.c_size_t), ("JobMemoryLimit", ctypes.c_size_t),
            ("PeakProcessMemoryUsed", ctypes.c_size_t), ("PeakJobMemoryUsed", ctypes.c_size_t),
        ]

    job = kernel32.CreateJobObjectW(None, None)
    if not job:
        return None
    info = EXTENDED()
    info.BasicLimitInformation.LimitFlags = _JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    if not kernel32.SetInformationJobObject(job, _JOB_OBJECT_EXTENDED_LIMIT_INFORMATION, ctypes.byref(info), ctypes.sizeof(info)):
        kernel32.CloseHandle(job)
        return None
    handle = kernel32.OpenProcess(_PROCESS_SET_QUOTA | _PROCESS_TERMINATE, False, pid)
    if not handle:
        kernel32.CloseHandle(job)
        return None
    try:
        joined = kernel32.AssignProcessToJobObject(job, handle)
    finally:
        kernel32.CloseHandle(handle)
    if not joined:
        kernel32.CloseHandle(job)
        return None
    return int(job)


def _terminate_and_close_job(job: int) -> None:  # pragma: no cover - Windows only
    _ctypes, _wintypes, kernel32 = _kernel32()
    kernel32.TerminateJobObject(job, 1)
    kernel32.CloseHandle(job)


def adopt(process: asyncio.subprocess.Process, platform: str | None = None) -> None:
    """After the start: on Windows put the child in a Job Object. Nothing on any other platform."""
    if not is_windows(platform):
        return
    with suppress(Exception):
        job = _make_job_and_join(process.pid)
        if job is not None:
            _JOBS[process.pid] = job


async def kill_tree(process: asyncio.subprocess.Process, platform: str | None = None) -> None:
    """Kill the child and everything it started. Linux: the process group, exactly as before."""
    if not is_windows(platform):
        with suppress(ProcessLookupError, PermissionError):
            os.killpg(process.pid, signal.SIGKILL)
        return
    job = _JOBS.pop(process.pid, None)
    if job is not None:
        with suppress(Exception):
            _terminate_and_close_job(job)
        return
    with suppress(Exception):
        await asyncio.to_thread(
            subprocess.run, taskkill_command(process.pid), capture_output=True, timeout=10,
            creationflags=CREATE_NO_WINDOW,
        )
