/**
 * Browsers may throw away a site's saved data. Safari does it after seven days of use without a visit, except for sites
 * on the home screen, which get their own separate storage that starts empty.
 */
export type Keep = "ios" | "mac-safari" | "prompt" | null;

export function keepKind(d: { ua: string; touch: number; standalone: boolean; prompt: boolean }): Keep {
  if (d.standalone) return null;
  // An iPad says it is a Mac, but no Mac has a touch screen.
  if (/iPhone|iPad|iPod/.test(d.ua) || (/Macintosh/.test(d.ua) && d.touch > 1)) return "ios";
  if (d.prompt) return "prompt";
  if (/Macintosh/.test(d.ua) && /Safari\//.test(d.ua) && !/Chrom|Edg|Firefox/.test(d.ua)) return "mac-safari";
  return null;
}

interface InstallPrompt extends Event { prompt(): Promise<unknown> }
let offer: InstallPrompt | null = null;

export function startKeep() {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e as InstallPrompt;
  });
}

export const isStandalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
export const howToKeep = (): Keep => keepKind({ ua: navigator.userAgent, touch: navigator.maxTouchPoints, standalone: isStandalone(), prompt: offer !== null });
export const install = () => offer?.prompt().finally(() => (offer = null));

/** Asks the browser not to clear Tui when space runs low. Called only once there is something to lose. */
export const askToKeep = () => void navigator.storage?.persist?.().catch(() => {});
