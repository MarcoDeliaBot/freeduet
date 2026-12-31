/**
 * D482. The built-in tools a person can take away from an outside agent: a Bot at an address other than
 * FreeDuet's own agent service. The server enforces the list and the Bot profile draws one checkbox per group,
 * so both read it from here.
 *
 * These are the server's own tools that no grant covers. A connected app's tool is not here (its grant decides),
 * and neither is a computer tool. A tool added to the server and not listed here is one a Bot with a list does
 * not get.
 */
export const OUTSIDE_TOOL_GROUPS = {
  memoryRead: ["recall_personal_memory"],
  memoryWrite: [
    "remember_personal_fact",
    "save_observed_memory",
    "forget_personal_memory",
  ],
  followUps: ["schedule_follow_up", "list_follow_ups", "cancel_follow_up"],
  askPerson: ["ask_person"],
  handOff: ["message_bot"],
  hostFiles: [
    "host_list_folders",
    "host_list_files",
    "host_read_file",
    "host_write_file",
    "host_run_command",
  ],
  other: [
    "morning_brief",
    "suggest_replies",
    "add_tasks",
    "start_task",
    "offer_task",
    "make_page",
    "read_page",
    "show_app_access",
    "offer_file",
  ],
} as const;

export type OutsideToolGroup = keyof typeof OUTSIDE_TOOL_GROUPS;

/** Every name a list may hold. */
export const OUTSIDE_TOOL_NAMES: readonly string[] =
  Object.values(OUTSIDE_TOOL_GROUPS).flat();
