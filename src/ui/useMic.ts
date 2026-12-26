import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicError, type Recording } from "../audio/recorder";
import { RATE } from "../engine/synth";

const HELP: Record<MicError["reason"], string> = {
  denied: "Tui can't use the microphone. Ask a grown-up to allow it in the browser's site settings, then try again.",
  missing: "No microphone was found. Plug one in, then try again.",
  stopped: "The microphone switched off. Tap to try again.",
  unsupported: "This browser can't record sound. Try a recent Safari, Chrome or Edge.",
};

/** `demo` swaps the microphone for the demo's computer voice. Everything after it is the same code. */
export function useMic(demo = false) {
  const mic = useRef<Mic | null>(null);
  const [ready, setReady] = useState<Mic | null>(null);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const shut = () => {
      abort.current?.abort();
      mic.current?.close();
      mic.current = null;
    };
    // The microphone never stays on behind another app. It opens again on the next try.
    const hide = () => document.hidden && shut();
    document.addEventListener("visibilitychange", hide);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", hide);
      shut();
    };
  }, []);

  /** Records one try, or resolves null if nothing was said or the microphone is unavailable. */
  const record = useCallback(async ({ onStart, ...options }: { maxSeconds: number; pause: number; onStart?: (mic: Mic) => void }): Promise<Recording | null> => {
    setError(null);
    abort.current?.abort();
    const control = (abort.current = new AbortController());
    try {
      if (!mic.current) {
        const opened = demo ? Mic.pretend(RATE) : await Mic.open();
        // The page went away, or into the background, while the microphone was opening.
        if (!alive.current || control.signal.aborted) {
          opened.close();
          return null;
        }
        mic.current = opened;
        setReady(opened);
      }
      const recording = mic.current.record({ ...options, onLevel: setLevel, signal: control.signal });
      onStart?.(mic.current);
      return await recording;
    } catch (e) {
      if (e instanceof MicError) {
        setError(HELP[e.reason]);
        if (e.reason === "stopped") {
          mic.current?.close();
          mic.current = null;
        }
      }
      else if (!(e instanceof DOMException && e.name === "AbortError")) setError("Recording stopped unexpectedly. Try again.");
      return null;
    } finally {
      setLevel(0);
    }
  }, [demo]);

  /** Ends the recording and keeps it, or drops it if nothing was said yet. */
  return { record, stop: useCallback(() => mic.current?.finish(), []), mic: ready, level, error };
}
