/**
 * One saved thing that several open tabs may change. A report link from an email opens a new tab, so this happens
 * every week to a therapist. Reading again before each change means the last tab to save can't undo the others.
 */
export class Slot<T> {
  value: T;
  private seen: string | null | undefined;

  constructor(readonly key: string, private readonly parse: (raw: string | null) => T, private readonly pack: (value: T) => unknown = (v) => v) {
    this.value = parse(null);
    this.sync();
    slots.add(this as Slot<unknown>);
  }

  /** Picks up what another tab saved. Returns true if there was something new. */
  sync(): boolean {
    try {
      const raw = localStorage.getItem(this.key);
      if (raw === this.seen) return false;
      this.seen = raw;
      this.value = this.parse(raw);
      return true;
    } catch {
      // Blocked or unreadable storage. What is in memory is all there is.
      return false;
    }
  }

  /** Keeps the new value for this visit either way. Returns false if it couldn't be saved. */
  save(value: T): boolean {
    this.value = value;
    try {
      const raw = JSON.stringify(this.pack(value));
      localStorage.setItem(this.key, raw);
      this.seen = raw;
      return true;
    } catch {
      return false;
    }
  }

  clear(value: T) {
    this.value = value;
    try {
      localStorage.removeItem(this.key);
      this.seen = null;
    } catch {
      // Nothing was saved.
    }
  }
}

const slots = new Set<Slot<unknown>>();

/** Tells a screen when another tab changed something it shows. */
export function onOtherTab(changed: () => void) {
  if (typeof window === "undefined") return;
  const look = () => {
    let any = false;
    for (const s of slots) any = s.sync() || any;
    if (any) changed();
  };
  addEventListener("storage", look);
  // A tab that was asleep may have missed the news.
  addEventListener("pageshow", look);
  document.addEventListener("visibilitychange", () => !document.hidden && look());
}
