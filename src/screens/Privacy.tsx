import { useAiReady } from "../logic/client";
import { CLIP_DAYS } from "../logic/clips";
import { KEEP_DAYS, useApp } from "../logic/store";
import { go } from "../ui/bits";
import { Icon } from "../ui/Icon";

/** Plain-language notice. Accurate for this prototype; a lawyer must finish it before launch (docs/LEGAL.md). */
export function Privacy({ back = () => go("home") }: { back?: () => void }) {
  const app = useApp();
  const ready = useAiReady();
  const now = (use: "aiTalk" | "aiWriting") => (app.permissions ? ` (${app.permissions[use] ? "on" : "off"} now)` : "");
  return (
    <main className="adult narrow">
      <button className="back" onClick={back}><Icon name="back" /> Back</button>
      <h1>What Tui keeps</h1>
      <p>Tui is a prototype. This page says what it does today. The company's name, address and contact details go here before launch.</p>

      <section>
        <h2>On this device only</h2>
        <ul>
          <li><strong>Nickname, animal, age, interests, chosen sounds</strong> and what you told us you notice about their speech, to set up practice.</li>
          <li><strong>Practice and speech check results</strong>, for {KEEP_DAYS} days. The latest speech check stays as long as you use Tui, because the plan is built on it.</li>
          <li><strong>Two measurements of your child's voice</strong> from the warm-up, so scoring fits their voice. They are averages used for scoring and are never used to recognize who is speaking.</li>
          <li><strong>Recordings</strong>, only if you turn them on, for {CLIP_DAYS} days, so you can hear the change and your therapist can check Tui's scoring. Otherwise sound is scored in memory and thrown away.</li>
          <li><strong>A note of worrying words</strong> from Talk Time, on the Therapist page, until someone marks it followed up or {KEEP_DAYS} days pass.</li>
        </ul>
        <p>Old items are removed the next time Tui is opened after their time is up. Anyone who can use this device can open Tui. Some browsers clear sites that haven't been opened for a while.</p>
      </section>

      <section>
        <h2>Links you hand over yourself</h2>
        <p>Tui has no accounts. A therapist's homework and your weekly report travel inside a link or a code to scan, and nobody gets one unless a person sends it.</p>
        <ul>
          <li><strong>Homework</strong> holds sounds, levels, practice words, how often, and a short message.</li>
          <li><strong>A report</strong> holds numbers: practice days, minutes, tries and how many were on target for each sound. It has no nickname, age, recordings, or anything your child said.</li>
          <li>Our server never sees what is inside. The app you send it with does, and anyone who gets the link can open it, so send it only to your therapist.</li>
        </ul>
        <p>A therapist's device keeps the initials and age they typed, plus the reports families sent, until they remove the child.</p>
      </section>

      <section>
        <h2>Files you save yourself</h2>
        <ul>
          <li><strong>A backup</strong> holds everything above except recordings. It is locked with a password you choose, on this device, before it is saved. We don't get a copy and can't open it if you forget the password.</li>
          <li><strong>Recordings for a scoring study</strong> can be saved from the Therapist page as a locked file, and only by a person. They hold your child's voice, age and a random code, not a name. That needs your written agreement first, and you can say no and keep using Tui.</li>
        </ul>
        <p>Wherever you put a file, it stays until you delete it there.</p>
      </section>

      <section>
        <h2>Sent away, only if you turn on AI</h2>
        {!ready && <p><strong>This copy of Tui has no AI, so nothing in this part happens.</strong></p>}
        <p>There are two separate choices, and both start off. Whatever you turn on goes through our server to <strong>Anthropic</strong>, the company that makes the AI:</p>
        <ul>
          <li><strong>AI talks with my child</strong>{now("aiTalk")}: what your child says in Talk Time, as typed-out text, and their age</li>
          <li><strong>AI writes for grown-ups</strong>{now("aiWriting")}: age, interests, what you told us you notice about their speech, and practice and speech check results</li>
        </ul>
        <p>Recordings are never sent. Tui takes out the nickname and any names, numbers, addresses and schools it recognizes. It can miss some. Our server does not save the text. Anthropic normally deletes it within 30 days, but can keep text that its safety systems flag for up to 2 years.</p>
      </section>

      <section>
        <h2>If your child says something worrying</h2>
        <p>In Talk Time, Tui checks each thing your child says against a list of phrases about being hurt, unsafe or hurting themselves. If you let AI talk with your child, it looks for the same things. If either notices something:</p>
        <ul>
          <li>The scene stops. Tui asks your child to tell a grown-up they trust, and says how to reach 911 and 988. The screen links to the 988 lifeline.</li>
          <li>The words are saved on this device, on the Therapist page.</li>
        </ul>
        <p><strong>Nobody is alerted, and Tui will miss some things.</strong> It is not a safety service. The AI's replies are also checked before your child hears them, and a written line is used if one breaks our rules.</p>
      </section>

      <section>
        <h2>What we don't do</h2>
        <p>No ads, no trackers, no selling data, and no using your child's words or voice to train AI. Your browser gets the app, its fonts and its listening model from us, not from other companies. Like any website, our server sees your internet address when the page loads. It is held in memory to limit misuse and is not saved.</p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>On the Family page you can turn recordings or either use of AI off at any time, or delete everything. Tui works without them. Your child never has to give more information to keep practicing.</p>
      </section>
    </main>
  );
}
