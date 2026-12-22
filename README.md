# Tui

Say "too-ee", like the New Zealand songbird.

Speech practice for children, guided by their therapist. A first speech check turns 24 repeated sentences into a personal plan. A child then practices any English consonant, blends, word endings or long words, sees their own R or S as a moving picture, and rehearses real conversations. There is also support for stuttering, jumbled talking, apraxia, slurred speech, voice, nasal speech, being too nervous to speak, and trouble finding words. For several of these, the main help is pointing the family to the right professional.

This is a prototype. It has not been tested with children and is not a medical device.

- [Business plan](docs/BUSINESS.md)
- [Why every feature is here, and what was tested](docs/FEATURES.md)

## Run it

Needs Node 22 or later.

```bash
npm install
```
```bash
npm run dev
```

Open http://localhost:5173 and choose **Look around with sample data**, or set up a child. Use headphones or a built-in microphone. Bluetooth headsets often cut off the high part of S.

Everything except AI word packs works without an AI account. For live AI, sign in once, then turn on **Let AI talk with my child** or **Let AI write for grown-ups** in the Family page:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

The server uses Claude Opus 5.6, which requires 30-day data retention.

## Other commands

| Command | What it does |
|---|---|
| `npm test` | Automated tests |
| `npm run bench` | Scores computer voices (macOS only, a minute or two the first time) |
| `npm run bench:check` | Tests the first speech check on computer voices (macOS only, about four minutes the first time, under a minute after) |
| `npm run build`, then `npm start` | Production version on port 8787, or `PORT`. Set `HOST=0.0.0.0` on a server, behind HTTPS (browsers block the microphone without it) |

## Where things are

| Folder | Contents |
|---|---|
| `src/engine` | Sound measurement and scoring for R and S |
| `src/logic` | Practice rules, words, age norms, storage, summaries |
| `src/audio` | Microphone, spoken prompts, on-device speech-to-text |
| `src/screens`, `src/ui` | What people see |
| `server` | The small API that calls Claude |
| `tests`, `scripts` | Tests and the voice benchmark |

## Privacy

Recordings are scored in memory and dropped. If a parent opts in, they are kept in this browser for 30 days. Results are deleted after 365 days, except the latest speech check. AI has two separate switches, both off at first. If AI may talk with the child, the server receives the child's typed-out words and age. If AI may write for grown-ups, it receives age, interests, what the parent notices about their speech, and speech check and practice results. It never receives audio. The nickname and other personal details are taken out when recognized, but some can be missed. The live server stops the browser from contacting other companies. What needs a lawyer is in [docs/LEGAL.md](docs/LEGAL.md). The server doesn't store or log what a child says.
