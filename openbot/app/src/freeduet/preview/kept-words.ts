/*
 * What the person wrote on a preview page and has not yet been sent (D415, D418), so a failed send
 * loses nothing. In the tab's session storage too, because "Open preview" in the chat is a plain link
 * that loads the app again; the key names the signed-in person, so another one in the same tab is not
 * shown it. Signing out forgets them all. Storage that is off or full leaves the copy in memory.
 */
const held = new Map<string, string>();
const PREFIX = "freeduet-preview-words:";

export function readWords(key: string): string {
  const found = held.get(key);
  if (found !== undefined) return found;
  try {
    return window.sessionStorage.getItem(PREFIX + key) ?? "";
  } catch {
    return "";
  }
}

export function keepWords(key: string, text: string): void {
  held.set(key, text);
  try {
    window.sessionStorage.setItem(PREFIX + key, text);
  } catch {}
}

export function forgetWords(key: string): void {
  held.delete(key);
  try {
    window.sessionStorage.removeItem(PREFIX + key);
  } catch {}
}

export function forgetAllWords(): void {
  held.clear();
  try {
    for (const key of Object.keys(window.sessionStorage))
      if (key.startsWith(PREFIX)) window.sessionStorage.removeItem(key);
  } catch {}
}
