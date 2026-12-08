import { dlopen, FFIType, ptr } from "bun:ffi";

/**
 * A Windows job object around one member's computer process (D310, design option 5).
 *
 * What it gives: the computer, the browser it starts and every process below them die together, either
 * when `terminate` is called (the idle stop, a stop, a reset) or when this process ends for any reason,
 * because the job is made with "kill on job close" and this process holds the only handle. What it does
 * not give: any limit on files or the network. It is a cleanup tool, not a boundary.
 *
 * The calls are Windows API functions reached through Bun's FFI, so no native helper is shipped. The
 * interface is what the rest of the supervisor uses; a test gives it a stand-in.
 */
export type TreeJob = {
  /** Puts a running process, and from then on whatever it starts, in the job. False when Windows refused. */
  assign(pid: number): boolean;
  /** Ends every process in the job at once. */
  terminate(): void;
  /** Releases the handle. With kill-on-close, anything still in the job ends. */
  close(): void;
};

export type JobFactory = () => TreeJob;

const JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x2000;
const JOB_OBJECT_EXTENDED_LIMIT_INFORMATION_CLASS = 9;
/** JOBOBJECT_EXTENDED_LIMIT_INFORMATION on 64-bit Windows: 144 bytes, LimitFlags at offset 16. */
const EXTENDED_LIMIT_SIZE = 144;
const LIMIT_FLAGS_OFFSET = 16;
const PROCESS_SET_QUOTA = 0x0100;
const PROCESS_TERMINATE = 0x0001;

type Kernel = {
  symbols: {
    CreateJobObjectW: (attributes: null, name: null) => bigint | number;
    SetInformationJobObject: (
      job: bigint | number,
      infoClass: number,
      info: ReturnType<typeof ptr>,
      size: number,
    ) => number;
    OpenProcess: (
      access: number,
      inherit: number,
      pid: number,
    ) => bigint | number;
    AssignProcessToJobObject: (
      job: bigint | number,
      process: bigint | number,
    ) => number;
    TerminateJobObject: (job: bigint | number, code: number) => number;
    CloseHandle: (handle: bigint | number) => number;
  };
};

let kernel: Kernel | undefined;

function loadKernel(): Kernel {
  if (kernel) return kernel;
  kernel = dlopen("kernel32.dll", {
    CreateJobObjectW: {
      args: [FFIType.ptr, FFIType.ptr],
      returns: FFIType.u64,
    },
    SetInformationJobObject: {
      args: [FFIType.u64, FFIType.i32, FFIType.ptr, FFIType.u32],
      returns: FFIType.i32,
    },
    OpenProcess: {
      args: [FFIType.u32, FFIType.i32, FFIType.u32],
      returns: FFIType.u64,
    },
    AssignProcessToJobObject: {
      args: [FFIType.u64, FFIType.u64],
      returns: FFIType.i32,
    },
    TerminateJobObject: {
      args: [FFIType.u64, FFIType.u32],
      returns: FFIType.i32,
    },
    CloseHandle: { args: [FFIType.u64], returns: FFIType.i32 },
  }) as unknown as Kernel;
  return kernel;
}

/** A new job with kill-on-close. Throws when Windows will not make one, so a computer never starts unjobbed. */
export function createWindowsJob(): TreeJob {
  const { symbols } = loadKernel();
  const job = symbols.CreateJobObjectW(null, null);
  if (!job) throw new Error("Windows would not create a job object.");
  const info = new Uint8Array(EXTENDED_LIMIT_SIZE);
  new DataView(info.buffer).setUint32(
    LIMIT_FLAGS_OFFSET,
    JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
    true,
  );
  if (
    !symbols.SetInformationJobObject(
      job,
      JOB_OBJECT_EXTENDED_LIMIT_INFORMATION_CLASS,
      ptr(info),
      EXTENDED_LIMIT_SIZE,
    )
  ) {
    symbols.CloseHandle(job);
    throw new Error("Windows would not set kill-on-close on the job object.");
  }
  let open = true;
  return {
    assign(pid) {
      if (!open) return false;
      const process = symbols.OpenProcess(
        PROCESS_SET_QUOTA | PROCESS_TERMINATE,
        0,
        pid,
      );
      if (!process) return false;
      try {
        return symbols.AssignProcessToJobObject(job, process) !== 0;
      } finally {
        symbols.CloseHandle(process);
      }
    },
    terminate() {
      if (open) symbols.TerminateJobObject(job, 1);
    },
    close() {
      if (!open) return;
      open = false;
      symbols.CloseHandle(job);
    },
  };
}
