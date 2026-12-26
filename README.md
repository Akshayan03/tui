# Tui

Say "too-ee", like the New Zealand songbird.

Speech practice for children, guided by their therapist. A first speech check turns 24 repeated sentences into a personal plan. A child then practices any English consonant, blends, word endings or long words, sees their own R or S as a moving picture, and rehearses real conversations. There is also support for stuttering, jumbled talking, apraxia, slurred speech, voice, nasal speech, being too nervous to speak, and trouble finding words. For several of these, the main help is pointing the family to the right professional.

The therapist sets the homework, the child plays it, and the therapist sees how it went. No accounts: homework and reports travel inside a link or a QR code.

This is a prototype. It has not been tested with children and is not a medical device.

**Two-minute demo:** open `/#demo`. It uses an invented child and a computer voice, needs no microphone, and won't start on a device where a real child is set up.

- [Business plan](docs/BUSINESS.md)
- [Running the pilot](docs/PILOT.md)
- [Why every feature is here, and what was tested](docs/FEATURES.md)

## Run it

Needs Node 22 or later.

```bash
npm install
```
```bash
npm run dev
```

Open http://localhost:5173 and choose **See the demo**, set up a child, or tap **I'm a therapist**. Use headphones or a built-in microphone. Bluetooth headsets often cut off the high part of S.

## AI is off

Tui is complete without AI. The server uses none unless `TUI_AI` names a writer, so a key left on a machine can't start a bill. Even then, a parent has to turn it on in the Family page.

| `TUI_AI` | What it does |
|---|---|
| `off` (default) | Built-in words only |
| `claude-cli` | Your own signed-in `claude` command, for trying prompts on your machine. Refuses to run with `NODE_ENV=production` |
| `anthropic` | The Claude API with Claude Opus 5.6. **Billed**, and requires 30-day data retention. Read [the AI checklist](docs/LEGAL.md#before-ai-talks-with-a-real-child) first |

To add another provider, write one file in `server/writers`.

## Other commands

| Command | What it does |
|---|---|
| `npm test` | Automated tests |
| `npm run bench` | Scores computer voices (macOS only, a minute or two the first time) |
| `npm run bench:check` | Tests the first speech check on computer voices (macOS only, about four minutes the first time, under a minute after) |
| `npm run check:browser` | Whole journeys in Chrome and in Safari's engine, with a computer voice as the microphone. Run `npm run build` first (macOS, with Chrome and Xcode) |
| `npm run build`, then `npm start` | Production version on port 8787, or `PORT`. Set `HOST=0.0.0.0` on a server, behind HTTPS (browsers block the microphone without it) |

## Where things are

| Folder | Contents |
|---|---|
| `src/engine` | Sound measurement and scoring for R and S |
| `src/logic` | Practice rules, words, age norms, storage, summaries |
| `src/audio` | Microphone, spoken prompts, on-device speech-to-text |
| `src/screens`, `src/ui` | What people see |
| `server` | Serves the app. `server/writers` holds the optional AI adapters |
| `tests`, `scripts` | Tests and the voice benchmark |

## Privacy

A report link holds numbers only, never a nickname, age or recording, and the server never sees it. Recordings are scored in memory and dropped. If a parent opts in, they are kept in this browser for 30 days. Results are deleted after 365 days, except the latest speech check. A family or therapist can save a backup, locked with their own password before it leaves the page. AI has two separate switches, both off at first. If AI may talk with the child, the server receives the child's typed-out words and age. If AI may write for grown-ups, it receives age, interests, what the parent notices about their speech, and speech check and practice results. It never receives audio. The nickname and other personal details are taken out when recognized, but some can be missed. The live server stops the browser from contacting other companies. What needs a lawyer is in [docs/LEGAL.md](docs/LEGAL.md). The server doesn't store or log what a child says.
