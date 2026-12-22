import { useState } from "react";
import { speak } from "../audio/voice";
import { neutralF3, shCentroid } from "../engine/score";
import { getState, update } from "../logic/store";
import { Back, go } from "../ui/bits";
import { Humkite } from "../ui/Humkite";
import { MicButton } from "../ui/MicButton";
import { useMic } from "../ui/useMic";

/** Learns the child's own voice so every score is relative to them, not to an average child. */
export function WarmUp({ onDone }: { onDone?: () => void }) {
  const { record, stop, level, error } = useMic();
  const [step, setStep] = useState<"uh" | "sh" | "done">("uh");
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState("");
  const [misses, setMisses] = useState(0);
  const needsSh = onDone !== undefined || (getState().child?.sounds.includes("s") ?? true);

  const listen = async () => {
    if (listening) return stop();
    setListening(true);
    setNote("");
    const rec = await record({ maxSeconds: 3, pause: 0.6 });
    setListening(false);
    if (!rec) return;
    if (step === "uh") {
      const refF3 = neutralF3(rec.samples, rec.rate);
      if (refF3 === null) {
        setMisses((n) => n + 1);
        return setNote("Humkite needs a longer one. Hold “uhhh” steady, like you are thinking.");
      }
      update(() => ({ voice: { refF3, shCentroid: null, sampleRate: rec.rate } }));
      setMisses(0);
      setStep(needsSh ? "sh" : "done");
    } else {
      const centroid = shCentroid(rec.samples, rec.rate);
      if (centroid === null && misses < 2) {
        setMisses((n) => n + 1);
        return setNote("Humkite could not hear that one. Try a long, loud “shhh”.");
      }
      update((s) => ({ voice: s.voice && { ...s.voice, shCentroid: centroid } }));
      setStep("done");
    }
  };

  if (step === "done")
    return (
      <main className="kid center">
        <Humkite mood="happy" size={200} />
        <h1>Now Humkite knows your voice.</h1>
        {needsSh && getState().voice?.shCentroid === null && (
          <p className="kid-note">This microphone does not catch S well, so a grown-up will listen for S with you.</p>
        )}
        <button className="btn big" onClick={onDone ?? (() => go("practice"))}>{onDone ? "Next" : "Start practice"}</button>
        {!onDone && <Back />}
      </main>
    );

  const say = step === "uh" ? "uhhh" : "shhh";
  return (
    <main className="kid center">
      {!onDone && <Back />}
      <Humkite mood={listening ? "listening" : "calm"} size={180} />
      <p className="kid-lead">{step === "uh" ? "Say it long, like you are thinking." : "Say it long, like the baby is asleep."}</p>
      <p className="kid-word">{say}</p>
      <MicButton on={listening} level={level} onClick={listen} label={listening ? "Listening" : "My turn"} />
      <button className="btn quiet" onClick={() => speak(step === "uh" ? "uhhhh" : "Say shh, like you are telling someone to be quiet.")}>Hear it</button>
      <p className="kid-note" role="status">{error ?? note}</p>
      {onDone && (error || misses > 1) && <button className="btn quiet" onClick={onDone}>Go on without this</button>}
    </main>
  );
}
