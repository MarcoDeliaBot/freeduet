/**
 * D479: what "Delete for good" was asked for. Kept outside the roster row and the settings section, because
 * the row disappears the moment its conversation does, and the answer still has to be read.
 */
import { useSyncExternalStore } from "react";

export type DeleteForeverTarget =
  | { kind: "one"; channelId: string; name: string }
  | { kind: "hidden"; count: number };

let target: DeleteForeverTarget | null = null;
const listeners = new Set<() => void>();

export function askDeleteForever(next: DeleteForeverTarget | null): void {
  target = next;
  for (const listener of listeners) listener();
}

export function useDeleteForeverTarget(): DeleteForeverTarget | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => target,
    () => target,
  );
}
