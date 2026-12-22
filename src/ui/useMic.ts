import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicError, type Recording } from "../audio/recorder";

const HELP: Record<MicError["reason"], string> = {
  denied: "Humkite can't use the microphone. Ask a grown-up to allow it in the browser's site settings, then try again.",
  missing: "No microphone was found. Plug one in, then try again.",
  unsupported: "This browser can't record sound. Try a recent Safari, Chrome or Edge.",
};

export function useMic() {
  const mic = useRef<Mic | null>(null);
  const [ready, setReady] = useState<Mic | null>(null);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      abort.current?.abort();
      mic.current?.close();
      mic.current = null;
    };
  }, []);

  /** Records one try, or resolves null if it was stopped or the microphone is unavailable. */
  const record = useCallback(async (options: { maxSeconds: number; pause: number }): Promise<Recording | null> => {
    setError(null);
    abort.current?.abort();
    const control = (abort.current = new AbortController());
    try {
      if (!mic.current) {
        const opened = await Mic.open();
        if (!alive.current) {
          opened.close();
          return null;
        }
        mic.current = opened;
        setReady(opened);
      }
      return await mic.current.record({ ...options, onLevel: setLevel, signal: control.signal });
    } catch (e) {
      if (e instanceof MicError) setError(HELP[e.reason]);
      else if (!(e instanceof DOMException && e.name === "AbortError")) setError("Recording stopped unexpectedly. Try again.");
      return null;
    } finally {
      setLevel(0);
    }
  }, []);

  return { record, stop: useCallback(() => abort.current?.abort(), []), mic: ready, level, error };
}
