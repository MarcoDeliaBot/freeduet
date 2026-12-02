import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { App } from "./App";
import { FirstRun } from "./FirstRun";

type Status = {
  windows: boolean;
  installed: boolean;
  folder: string;
  update_available?: boolean;
};

/**
 * On Windows the app is FreeDuet's guided installer (D288): FirstRun is the whole window, before
 * and after the install. Everywhere else the upstream screens run exactly as they did.
 */
export function Root() {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    invoke<Status>("first_run_status")
      .then(setStatus)
      .catch(() => setStatus({ windows: false, installed: false, folder: "" }));
  }, []);
  if (!status) return null;
  if (status.windows)
    return (
      <FirstRun
        installed={status.installed}
        updateAvailable={status.update_available === true}
      />
    );
  return <App />;
}
