import { safeValidateUIMessages, type UIMessage } from "ai";

const KEY = "hydro-screen-agent-v1";

function readAll(): Record<string, unknown> {
  if (typeof window === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed));
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, unknown>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked: the analysis still shows, it just is not kept.
  }
}

/** Which chats (one per plant, plus the shortlist) have a saved analysis in this browser. */
export function savedChatKeys(): string[] {
  return Object.keys(readAll());
}

export async function loadChat(key: string): Promise<UIMessage[]> {
  const raw = readAll()[key];
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const result = await safeValidateUIMessages({ messages: raw });
  return result.success ? result.data : [];
}

export function saveChat(key: string, messages: UIMessage[]) {
  const all = readAll();
  if (messages.length === 0) delete all[key];
  else all[key] = messages;
  writeAll(all);
}
