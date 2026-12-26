# Tui: business plan

Written 22 December 2026. Sources are linked where a fact is used. Anything marked **assumption** is our own number and needs testing.

## In one minute

Children who can't say R or S clearly see a speech therapist for perhaps 30 minutes a week. Change comes from saying the sound correctly many times, and most of that has to happen at home, where nobody can tell the child whether they got it right.

Tui gives the child a live picture of their own R or S, on an ordinary tablet or laptop. It shows the therapist what happened between visits. Therapists use it free and recommend it. Families pay about $19 a month.

It covers every English consonant, not only R and S, though an adult judges the others. It also has activities or a clear referral for stuttering, jumbled talking, apraxia, slurred speech, voice, nasal speech, being too nervous to speak, and trouble finding words. It never scores how smoothly a child talks.

**Where we are:** a working prototype. No child, therapist or paying customer has used it yet. Closing that gap is the whole job before applying.

## The problem

| Fact | Source |
|---|---|
| About 5% of US children aged 3 to 17 had a speech disorder in the past year | [NIDCD](https://www.nidcd.nih.gov/health/statistics/quick-statistics-voice-speech-language) |
| About a third of children with a speech problem (32.4%) got no services for it | [NIDCD](https://www.nidcd.nih.gov/health/statistics/quick-statistics-voice-speech-language) |
| Typical school therapist caseload is 50 children. Therapists say 40 is manageable | [ASHA 2026 Schools Survey](https://www.asha.org/siteassets/surveys/2026-schools-survey-slp-caseload.pdf) |
| Sessions with more repetitions get better results. One review suggests 75 to 100 tries a session, twice a week, though the evidence is limited | [Thao and Lee, 2022](https://www.pearsonassessments.com/content/dam/school/global/clinical/us/assets/ebp-briefs/ebp-v15a3.pdf) |

Three people have three different problems:

- **The child** can't hear the difference between their "wabbit" and "rabbit", so practice alone can repeat the mistake.
- **The parent** wants to help, is told to "practice at home", and doesn't know what a correct R sounds like either.
- **The therapist** has no idea whether practice happened, and writes notes in the evening.

## Why now

1. **The core idea has fresh evidence.** A randomized trial with 108 children aged 9 to 15 found that visual biofeedback for R sped up early progress 2.4 times compared with standard motor-based treatment ([NYU](https://steinhardt.nyu.edu/news/children-receiving-biofeedback-speech-therapy-improved-faster-traditional-methods), [study](https://pubs.asha.org/doi/10.1044/2025_JSLHR-25-00700)). Every group improved, and clinicians delivered the treatment. The equipment has mostly lived in clinics.
2. **AI feedback has early support.** Five participants aged 10 to 19 all improved on R after AI-assisted practice that began with clinician teaching ([Benway and Preston, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC12379609)). Five people is a signal, not proof.
3. **A browser can now do this on the device.** Tui measures sound and turns speech into text without uploading a recording, which matters for children's privacy.
4. **The rules just changed.** The amended children's privacy rule treats voiceprints as personal information, and its compliance date passed on 22 April 2026 ([Federal Register](https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm)). On-device processing is an advantage over products that upload voices.

## Who pays, and how it grows

**Start with private-practice therapists who treat school-age children with R and S errors.** They choose their own tools, talk to parents weekly, and lose clients when progress stalls.

1. A therapist signs up free and tries it in a session.
2. They invite the families they think will benefit.
3. The family pays. The therapist sees practice before each visit.
4. New clients replace old ones, so each therapist keeps bringing families.

That last step matters because **a child who succeeds leaves**. A family-only app would have to buy every customer again. The therapist is the lasting relationship.

| Who | Price | What they get |
|---|---|---|
| Therapist | Free | Caseload view, review, notes, word packs |
| Family | $19 a month or $168 a year (**assumption**) | Unlimited practice, Talk Time, weekly summary |
| Family that can't pay | Free, on the therapist's word | The same thing |
| School district, year 2 onward | $1,200 per therapist per year, about $24 per child at 50 children (**assumption**) | Admin controls, a district agreement, reporting |

Why $19: consumer speech apps sit around $9 to $15 a month, and AI-feedback products run from $15 to $59 (competitor table below). A private session is often quoted at $100 to $250 an hour, although that range comes from pricing blogs. $19 has to be tested against $12 and $29.

We don't pay therapists for referrals. That could breach professional ethics rules and, where public insurance is involved, anti-kickback law.

**Insurance is a later option, not the plan.** Remote therapeutic monitoring codes exist, but the 2026 device-supply codes cover breathing, muscle and cognitive behavioral therapy, with none specific to speech ([ASHA](https://inte.asha.org/siteassets/reimbursement/2026-medicare-fee-schedule-for-speech-language-pathologists.pdf)). Speech therapy billing codes also change on 1 January 2027 ([ASHA](https://www.asha.org/new-codes-for-92507)). Revisit once those settle.

## Market size, bottom up

| Step | Number |
|---|---|
| US children aged 3 to 17 (estimated from 72.0 million under 18) | about 60 million |
| With a speech disorder in the past year, 5% | about 3.0 million |
| Average revenue per paying family per year (**assumption**) | $192 |
| **US family market** | **about $576 million a year** |
| Of those, the 67.6% already receiving services, reachable through therapists | about $389 million a year |

This is a moderate market, and an investor will notice. $100 million a year would need about 520,000 families, or 17% of all US children with a speech disorder. The route to something larger is:

- **Language disorders**, which are common, use the same buyer and suit conversational AI.
- **Adults** who want help with their own speech.
- **Other languages and countries.** This needs new acoustic work for each language.
- **Payers**, if billing codes open up.

Don't claim these are easy. Say R and S are the wedge because they can be measured, and that the rest of the app serves the other children on the same therapist's caseload.

## Unit economics

All **assumptions** until real families pay.

| Per family, per month | |
|---|---|
| Average revenue, mixing monthly and annual plans | $16.00 |
| Card fees (2.9% plus 30 cents, web billing) | $0.76 |
| AI (both switches on) | up to $1.00 |
| Hosting and support | $0.70 |
| **Left over** | **$13.54, or 85%** |

- **AI cost:** about half a cent for each conversation turn. Three six-turn talks a week comes to about 39 cents a month. Summaries, notes and word packs fit inside the rest of the dollar.
- **Scoring costs nothing to run**, because it happens on the family's device.
- **Lifetime value:** at 8 months, about $108 a family. One therapist who brings four families is worth about $430, so we could afford to spend around $140 to win a therapist.
- **What would break this:** families leaving after 3 months cuts value to about $41. Selling through an app store at a 15% to 30% fee also hurts, which is one more reason to start on the web.

### Three-year scenario

This shows what would have to be true. It is not a forecast.

| | Year 1 | Year 2 | Year 3 |
|---|---|---|---|
| Active therapists | 100 | 600 | 2,500 |
| Paying families per therapist | 3 | 4 | 5 |
| Paying families | 300 | 2,400 | 12,500 |
| School therapist licenses | 0 | 20 | 200 |
| **Yearly revenue run rate** | **about $58,000** | **about $485,000** | **about $2.6 million** |

## Competition

The field is crowded. Prices are as found in December 2026.

| Product | Price | Gap we can use |
|---|---|---|
| Speech Blubs | $14.49 a month, $59.99 a year | No sound-by-sound feedback |
| Articulation Station Hive | $9.99 to $14.99 a month | Trusted by therapists, no AI |
| Speech Therapy Magic | $9.99 a month | Scores 0 to 100, and says itself that it misses most distortions |
| Little Words | $8.99 a month | Mainly a play companion |
| SpeechLP | $15 a month or $99 a year; Pro $59 a month or $349 a year ([App Store](https://apps.apple.com/us/app/id6752866135)) | **Closest rival.** Canadian, 4.4 stars from 123 ratings. Has live AI feedback, and therapists can already assign sounds and manage clients. Says voices are not uploaded. Its store label lists linked identifiers and advertising uses |
| Better Speech, Expressable | Live therapy | They sell therapists' time. Expressable [raised $26 million in 2024](https://www.prnewswire.com/news-releases/expressable-raises-26m-series-b-to-expand-access-to-its-technology-enabled-speech-therapy-solution-302151537.html). Possible partners |

Prices for several of these come from [one comparison article](https://goldpenguin.org/blog/best-ai-speech-therapy-apps-for-kids/), so recheck them before quoting.

**How Tui differs:**

Therapist assignment is **not** a difference: SpeechLP has it. These are:

1. It shows the physics of the sound as it happens, instead of a score afterward. That is the part with trial evidence.
2. It says "I'm not sure" and asks a grown-up, rather than guessing.
3. It has a stuttering side that doesn't treat stuttering as an error to remove.
4. Recordings are analyzed on the device, with no account, no trackers and no ads. SpeechLP also says it doesn't upload voices, so the honest claim is "no account and no tracking", not "the only private one".
5. A family starts by scanning a code. Nobody signs up for anything.
6. For sounds software can't judge, the Guess Game uses a listener who doesn't know the word.

**What could become a moat:** therapist-checked recordings, collected with separate consent. Each "Clear" or "Not yet" tap is an expert label on a real child's voice, which is scarce. Today we have none, so this is a plan and not an advantage yet.

## Risks, plainly

Laws, app store rules and a launch checklist are in the [legal and launch guide](LEGAL.md).

| Risk | What we do about it |
|---|---|
| **Scoring is wrong on real children.** It has only been tested on computer voices | Run the pilot below before charging. Keep "not sure". Never let the app overrule a therapist |
| No clinician on the team | Find a speech-language pathologist as co-founder or paid advisor before applying |
| Children succeed and leave | Sell through therapists, who always have new children |
| Children's privacy law (COPPA), health privacy (HIPAA), school records (FERPA) | Get a privacy lawyer before the pilot. The checkbox in the prototype is **not** legally sufficient parental consent |
| **The speech check sounds like a diagnosis** | It names patterns, a parent decides, and it points to a clinician. Never call it a screening test or a diagnosis. This feature moves Tui closest to medical device rules, so ask a regulatory lawyer about it first, and have the clinical advisor approve its sentences and rules |
| Medical device rules | An anti-stammering device is Class I and exempt from premarket notification ([21 CFR 874.5840](https://www.law.cornell.edu/cfr/text/21/874.5840)). We found no guidance specific to speech apps. Say "practice", never "screen", "treat" or "cure", and ask a regulatory lawyer |
| Advertising claims | Quote the R trial as evidence for the *method*. It isn't evidence for Tui |
| New state laws on AI chatbots and minors, several starting 1 January 2027 | AI replies stay as an option a parent turns on. Legal and child-safety review come before any real child uses them, and some states may get the written conversations only ([legal guide](LEGAL.md#before-ai-talks-with-a-real-child)) |
| A child says something worrying in Talk Time | The app stops the scene and flags it. Before launch this needs separate therapist logins, a written policy and expert review |
| Speech recognition is worse for children and for people who stutter ([study](https://arxiv.org/html/2405.06150v1)) | Never judge a child by what the recognizer heard. Always offer tap answers |
| A large company copies it | Speed, clinical trust and labeled data |

## The next eight weeks

The Spring 2027 deadline is **22 February 2027, 8pm Pacific**, with decisions by 12 March ([YC](https://www.ycombinator.com/apply), read 22 December 2026). Check the page before relying on that.

**Weeks 1 and 2: talk to people.** Interview 20 therapists and 10 parents. Ask what they did last week, not whether they like the idea. Sign up a clinical advisor and book a privacy lawyer.

**Weeks 3 to 5: find out if it works.** Ask 3 to 5 therapists to use it with 15 to 20 children in their sessions, with proper consent. Have two therapists judge each recording without seeing the app's answer or each other's. Ask your advisor whether an ethics board must approve this first. Tui has a blind listening study built in, and [the pilot guide](PILOT.md) walks through it.

| Question | Continue if | Otherwise |
|---|---|---|
| Does scoring agree with therapists about as well as they agree with each other? | Within 5 points | Keep the picture, drop automatic scoring, let adults judge |
| Do children come back? | Half practice on 2 or more days a week in week 3 | Fix the child's experience before anything else |
| Will families pay? | 5 of 20 invited families pay | Try selling to practices instead |

These thresholds are our own.

**Weeks 6 and 7: charge money.** Even five paying families change the application.

**Week 8: apply.** Record a one-minute founder video and a demo of the cloud coming down on a real R.

## Draft application answers

Replace anything in brackets, and don't submit a number you can't back up.

**Describe your company in 50 characters or less**
> Speech practice for kids that shows their R and S

**What is your company going to make?**
> Kids who say "wabbit" for "rabbit" get about 30 minutes of therapy a week and then practice at home, where nobody can tell them if they got it right. Tui shows a child their own R or S as a moving picture while they talk, on any tablet. Their therapist sees what happened between visits. Therapists use it free and families pay $19 a month.

**Why this idea? How do you know people need it?**
> [Your real connection to this problem.] We interviewed [N] therapists. [N] said [the exact thing you heard most often].

**What's new about what you're making?**
> In a randomized trial with 108 children, visual biofeedback sped up early progress on R by 2.4 times. Clinicians ran it, mostly with clinic equipment. We put that kind of picture in a browser. We haven't shown it works at home yet; that is what our pilot tests. When the app isn't sure, it asks an adult instead of guessing.

**Who are your competitors, and what do you understand that they don't?**
> SpeechLP is the closest: AI feedback, and therapists can assign sounds. Speech Blubs and Articulation Station are bigger. We think a score isn't enough. A child needs to see what to change, and a therapist needs to trust the app when it says it isn't sure. Families also leave when the child succeeds, so the therapist is our customer relationship.

**How far along are you?**
> Working prototype: a therapist sets homework, a child practices, and the results come back, all without accounts. [N] therapists and [N] children in a pilot. Agreement with therapists: [N]%. [N] paying families.

**How will you make money?**
> $19 a month from families, with about 85% gross margin by our estimate. US market about $576M a year for speech alone, then language disorders and adults.

### Questions to expect

- **"Why won't parents just use ChatGPT?"** It can't show a child where their tongue shape is putting the sound, and it isn't connected to their therapist.
- **"Is this big enough?"** Speech alone is moderate. Have a clear view of what comes second, with evidence from your interviews.
- **"What did you learn from users?"** This is the question that decides it. The code won't answer it.
