# Legal, risk and launch guide

Research from 22 December 2026, for a US launch. **This is not legal advice.** I'm an AI, not a lawyer. Use it to walk into a lawyer's office with the right questions.

Each rule is marked by how well it was checked:
**●** I read the law, rule or official page. **○** I only read a law firm's or news site's summary. **△** General knowledge, not looked up.

## The short version

1. **Nothing here stops the business.** Three things need a lawyer before a real child uses Tui: parental consent, whether the speech check makes Tui a medical device, and the AI conversations.
2. **Don't call it a screening test.** In US medical device rules and California licensing law, "screening" is a loaded word. We call it a speech check.
3. **Tui will launch with the AI conversation option** (decided 22 December 2026). It starts switched off, and a parent turns it on. I had recommended written conversations only, because laws on AI chatbots for minors start in several states on 1 January 2027. Keeping the option means [the AI list](#before-ai-talks-with-a-real-child) has to be finished first.
4. **Keep children's voices on the device.** It is our best legal protection. Every feature that moves voices to a server brings the full weight of children's privacy law.
5. **Get a licensed speech-language pathologist (SLP) on the team.** That helps with licensing, safety, credibility and YC.

## Biggest risks, in order

| # | Risk | Why it matters | What lowers it |
|---|---|---|---|
| 1 | Children's data mishandled, or no real parental consent | The FTC announced a proposed **$1 billion** settlement with Google over Gemini and children on 16 December 2026 ([Hunton](https://www.hunton.com/privacy-and-cybersecurity-law-blog/ftc-announces-record-childrens-privacy-settlement-over-googles-gemini-ai-chatbot) ○, awaiting court approval) | Voices stay on the device. AI is off until a parent turns it on. Real consent before launch |
| 2 | The AI says something harmful, or a child reveals abuse or self-harm and nobody acts | Character.AI and Google agreed to settle lawsuits over teenagers harmed by chatbots ([Fortune](https://fortune.com/2026/01/08/google-character-ai-settle-lawsuits-teenage-child-suicides-chatbots/) ○) | AI starts off, every reply is checked before a child hears it, and written lines take over when one fails. Still needed: a crisis plan written with a child-safety expert |
| 3 | The FDA treats Tui as a medical device | Fixing this late can mean stopping sales | Careful wording, and a regulatory lawyer's written opinion |
| 4 | The check misses a real problem, so a family delays getting help | Real harm to a child, and a possible lawsuit | "Not sure" answers, sending families to an SLP, testing with real children, insurance |
| 5 | Unlicensed practice of speech-language pathology | State licensing boards | An SLP decides. Tui never diagnoses |
| 6 | Claims we can't prove | The FTC can act against health claims | Say only what our own data shows |

## 1. Children's privacy (COPPA)

COPPA is the US law on collecting personal information online from children under 13. The new version has applied in full since **22 April 2026**.

| Rule | What it means for Tui |
|---|---|
| A child's voice recording and a voiceprint are both personal information ([16 CFR 312.2](https://www.law.cornell.edu/cfr/text/16/312.2) ●) | Any recording that reaches our server is covered |
| A parent must give **verifiable** consent. Accepted ways include a payment that sends the parent a notice, a signed form, a video call, or an ID check ([312.5](https://www.law.cornell.edu/cfr/text/16/312.5) ●) | Our checkbox isn't enough. **The family's card payment could double as consent**, if set up correctly. Free families need another way |
| Sharing with another company needs separate consent, unless it's needed for the service. Using the data to train AI always counts as separate ([312.5](https://www.law.cornell.edu/cfr/text/16/312.5), [rule notes](https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm) ●) | AI talking with the child and AI writing for grown-ups are now separate choices, both off at first. If we ever want recordings to improve scoring, ask separately, and never make it a condition |
| A posted notice names the companies that receive data ([312.4](https://www.law.cornell.edu/cfr/text/16/312.4) ●) | The app now has a privacy page. It needs the company's details and a lawyer's review |
| A written retention policy with deletion times, and nothing kept forever ([312.10](https://www.law.cornell.edu/cfr/text/16/312.10) ●) | Recordings go after 30 days, results after 365 |
| A written security program, reviewed yearly, and written promises from suppliers ([312.8](https://www.law.cornell.edu/cfr/text/16/312.8) ●) | Not written yet |

**There is an exception for voice, but don't count on it.** It covers audio used only to answer a child's request and then deleted at once, with nothing else collected ([312.5(c)(9)](https://www.law.cornell.edu/cfr/text/16/312.5) ●). Scoring speech over time probably goes further than that.

**Open question for the lawyer:** does COPPA apply to data that never leaves the device? I found nothing in the rule that answers this. My reading is that we collect far less this way, but it isn't settled.

**State laws add to this:**

| Law | Main point |
|---|---|
| Washington My Health My Data Act | Covers health data, including some voice data. Needs its own consent and a separate policy link, and people can sue ([DLA Piper](https://www.dlapiper.com/en/insights/publications/2023/04/washington-state-passes-my-health-my-data-act) ○) |
| Illinois biometric law (BIPA) | Covers voiceprints. Needs written permission, and people can sue ([2024 amendment](https://ilga.gov/Legislation/publicacts/view/103-0769) ○). Tui stores two averages used for scoring, not to identify anyone. Confirm that is outside the law |
| New York Child Data Protection Act | Covers everyone **under 18**. Up to $5,000 per violation ([Attorney General](https://ag.ny.gov/child-data-protection-act-guidance) ○) |
| California design code | Partly in force and still in court ([Cooley](https://www.cooley.com/news/insight/2026/2026-03-30-netchoice-v-bonta-ninth-circuit-narrows-injunction-against-californias-ageappropriate-design-code-act) ○) |

Congress is still debating new children's online safety laws. None had passed as of the latest report I found, from November ([Crowell](https://www.crowell.com/en/insights/client-alerts/house-advances-bipartisan-kids-online-safety-bill-but-senate-showdown-looms) ○).

## Canada

Added because Canada is an obvious first or second market. Check it with a Canadian privacy lawyer.

| Rule | What it means for Tui |
|---|---|
| **PIPEDA**, the federal privacy law for businesses △ | Meaningful consent, only what is needed, and safeguards that fit sensitive data. Quebec, Alberta and BC have their own laws |
| **Children's Privacy Code** ([Privacy Commissioner](https://www.priv.gc.ca/en/privacy-topics/privacy-for-businesses/protection-of-children-for-businesses/childrens-privacy-code/children-code-final-report-2026/) ●), 20 October 2026. Guidance on PIPEDA, not a separate law. Comments close 20 January 2027 | Under 13, a parent consents in all but exceptional cases. Privacy settings start at their highest, data is kept no longer than needed, and health or biometric data needs a parent involved. Rewards such as points and streaks must not be used to collect more data |
| **Medical device rules for software** ([Health Canada](https://www.canada.ca/en/health-canada/services/drugs-health-products/medical-devices/application-information/guidance-documents/software-medical-device-guidance-document.html) ●), 2019 guidance | Software is left out only if it meets all four conditions. One is that it doesn't acquire or analyze a signal. **Tui analyzes sound, so it may not qualify.** Wellness apps are outside the rules. Ask a lawyer which one Tui is |
| **Health privacy laws** in each province △ | May apply once a clinic or school uses Tui for its patients |

How Tui compares: recordings and AI start off, results stay on the device, and rewards collect nothing extra. Verified consent is still missing here too.

## Links between therapists and families

Homework and reports travel inside a link. The part after `#` is never sent to our server. That removes a database, not the duty of care:
- **Anyone with the link can read it.** Reports hold numbers and a random code, never a name, age or recording. A therapist's message can hold anything they type, so the app asks them to leave out names.
- **It can sit in a text or email account.** A clinic covered by HIPAA should send it the way it sends other patient information.
- **The therapist's browser now holds initials, ages and results.** It has no password of its own. Clinics need a locked device, and real logins come before real patients.

## 2. AI that talks with children

These laws were written for "AI companions", and Talk Time could be caught by some of them.

| Law | Starts | Key points |
|---|---|---|
| [Washington HB 2225](https://lawfilesext.leg.wa.gov/biennium/2025-26/Htm/Bills/Session%20Laws/House/2225-S.SL.htm) ● | 1 Jan 2027 | Say it isn't human at the start and every hour. No tricks that build emotional dependence, such as heavy praise or asking a child to come back. A published self-harm plan, with last year's count of crisis referrals. Exempts narrow, curriculum-based school tools, **with no exemption for health or practice apps** |
| [California SB 243](https://fpf.org/blog/understanding-the-new-wave-of-chatbot-legislation-california-sb-243-and-beyond/) ○ | In force | Say it is AI, remind minors to take breaks every 3 hours, self-harm plan. People can sue |
| [New York S9051B](https://www.hklaw.com/en/insights/publications/2026/11/new-york-enacts-ai-chatbot-safeguards-for-minors) ○ | 1 Jan 2027 | **The hardest one for us.** For minors, no presenting as human, no claiming a personal or professional relationship, no opinions or flattery, no secrets, and no using health details from an earlier session. Requires ways to check age. Up to $25,000 per violation, enforced by the Attorney General |
| [Oregon SB 1546](https://www.oregonlegislature.gov/bills_laws/lawsstatutes/2026orLaw0085.pdf) ● | 1 Jan 2027 | Say it is AI, break reminders every 3 hours, a 988 link, a published plan built on clinical expertise, and a yearly count of referrals. People can sue for $1,000 per violation. **Probably doesn't reach Tui:** it covers tools that remember past chats, raise emotional topics unprompted *and* keep up personal talk. It also exempts software used only for education |
| [Colorado HB 26-1263](https://regulayer.com/laws/colorado-hb-26-1263-conversational-ai-services) ○ | 1 Jan 2027 | Say it is AI, self-harm plan, extra protection for minors |

One tracker counts 12 states with dedicated laws, several starting in 2027 ([Recording Law](https://www.recordinglaw.com/us-laws/ai-laws/ai-companion-chatbot-laws/) ○).

**Does Talk Time count?** Washington's test includes being "able to sustain a relationship across multiple interactions". Tui plays short scenes and remembers nothing between them, which helps us. But it is a friendly character a child returns to every day, so don't rely on that alone.

**New York needs its own answer.** Its law covers AI that gives "ongoing, adaptive responses", which describes Talk Time with AI on. Tui also plays a teacher and a kid, and the law bars presenting as human or claiming a professional relationship. Saying "I am a computer, let's pretend" first may not be enough. **Until a lawyer clears it, offer New York families the written conversations only.** The app can't do that yet, because it doesn't ask which state a family is in.

**How Talk Time with AI on compares today:**

| What the laws ask for | Tui now |
|---|---|
| Say it isn't human | Done, before every scene. A scene ends after five answers, so the reminder comes round well within an hour |
| Break reminders | Done, after three finished scenes in a day |
| No claiming to be human, clinging, secrets, flattery or "come back soon" | In the AI's instructions, plus a check on every reply. The check matches phrases, so it can miss some |
| Spot self-harm and point to help | Partly. A phrase list, then the AI. It gives 988 and a link. No expert has reviewed it, and no research backs our phrase list |
| Publish the plan | Partly. The privacy page says what happens today |
| Publish a yearly count of referrals | **Missing.** Flags stay on the family's device, so we can't count them. A bare count with no words or names would work |
| Check age (New York) | **Missing.** We take the parent's word |

**Our AI supplier has rules too.** For products used by minors, Anthropic expects age checks, content filtering, monitoring, a clear statement that it's AI, and public confirmation that we follow COPPA. It audits ([guidelines](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors) ●). It doesn't train on business customers' data ([terms](https://www.anthropic.com/legal/commercial-terms) ●). It normally deletes text within 30 days, but can keep text its safety systems flag for up to 2 years ([retention](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data) ●).

**Illinois** bars AI from providing *mental health* therapy without a licensed professional, with fines up to $10,000 ([state notice](https://idfpr.illinois.gov/news/2025/gov-pritzker-signs-state-leg-prohibiting-ai-therapy-in-il.html) ○). Avoid the words "AI therapist" everywhere. **California** also bars AI from implying it holds a health license ([Medical Board analysis](https://mbc.ca.gov/About/Meetings/Material/31508/brd-AgendaItem8B-20251204.pdf) ○).

## 3. Is Tui a medical device?

**Unclear, and the speech check is the reason.** What a product claims to do decides much of this.

- The FDA's January 2026 [wellness guidance](https://www.fda.gov/media/90652/download) ● leaves low-risk wellness products alone. But a product falls outside it if its wording, screens or features name specific conditions or target "diagnosis, screening, monitoring, or management" of one. It uses a game that claims to "diagnose or treat autism" as an example of what doesn't qualify. Speech isn't mentioned.
- The guidance does allow a notice that seeing a professional may help, if it names no condition and doesn't call the result abnormal. Our plan page is close to that.
- The FDA also chooses not to regulate some low-risk software, including games that "motivate patients to do their physical therapy exercises at home" ([list](https://www.fda.gov/medical-devices/device-software-functions-including-mobile-medical-applications/examples-software-functions-which-fda-will-exercise-enforcement-discretion) ●). **Home practice chosen by a therapist looks a lot like that**, which is another reason to sell through therapists.
- One speech product is already classified: anti-stammering devices are Class I and don't need premarket notification ([21 CFR 874.5840](https://www.law.cornell.edu/cfr/text/21/874.5840) ●). Those are sound-making devices, so this isn't a match for Tui.

| Say | Don't say |
|---|---|
| Speech practice, speech check | Screening test, assessment, diagnosis |
| Sounds to practice | Disorder, impairment, defect, severity |
| Practice between visits | Treats, cures, fixes, replaces therapy |
| "An SLP can tell you more" | "Your child has…" |

**Do first:** pay a medical device lawyer for a short written opinion covering the speech check, every difficulty listed in setup, and every marketing sentence. Tui now mentions conditions such as apraxia, dysarthria and selective mutism, which brings it closer to medical claims than R and S practice did. Say what the app offers, never that it treats them.

## 4. Therapists and licensing

- California's legal definition of speech-language pathology includes "testing, screening, evaluation, identification" of speech disorders ([B&P 2530.2](https://california.public.law/codes/business_and_professions_code_section_2530.2) ●). Software isn't a person, so how this applies is unclear. The safe design is the current one: Tui suggests, an adult decides, and a licensed SLP confirms.
- **Never pay therapists for sending families.** ASHA's ethics code tells them to avoid financial conflicts, or disclose and manage them ([ASHA](https://www.asha.org/practice/ethics/conflicts-of-professional-interest/) ○). Where Medicaid is involved, payments can also break anti-kickback law △. A free tool for their own work is easier to defend than cash, gifts or shares.
- **HIPAA depends on who we work for.** If a family picks the app, we're probably outside it. If a clinic hires us to handle its patient records, we're a "business associate" and must sign a contract and meet its security rules ([HHS scenarios](https://hhs.gov/sites/default/files/ocr-health-app-developer-scenarios-2-2016.pdf) ○). The therapist page is where this changes.
- Outside HIPAA, the FTC's breach rule may apply. It means telling families within 60 days, with fines up to $53,088 per violation ([FTC](https://www.ftc.gov/business-guidance/resources/complying-ftcs-health-breach-notification-rule-0) ●).
- **Reporting abuse:** many states require SLPs to report suspected abuse, and some require every adult to ([ASHA Leader](https://leader.pubs.asha.org/doi/10.1044/leader.IN2.18022013.3) ○). Decide who at the company would see a flag, and what they must do.

**If you later book private sessions,** the therapist generally needs a license where the *child* is. A multi-state agreement exists, but few states were issuing privileges under it in the report I found ([Academy of Audiology](https://www.audiology.org/news-and-publications/audiology-today/articles/audiology-advocate-the-audiology-speech-language-pathology-interstate-licensure-compact-is-operational-now-what/) ○). You'd also need license and background checks, malpractice cover, HIPAA compliance, and advice on whether therapists are contractors or employees △. It is close to a second company, so prove the practice app first.

## 5. Schools

| Topic | What to know |
|---|---|
| Student records (FERPA) | The school keeps control and we may use data only for its purposes ([overview](https://cdt.org/insights/commercial-companies-and-ferpas-school-official-exception-a-survey-of-privacy-policies/) ○) |
| Consent through schools | The FTC decided not to settle this in the new rule, so older guidance applies ([rule notes](https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm) ●) |
| Contracts | Expect a data agreement per district. Many use a shared national template ([Orrick](https://www.reachcapital.com/wp-content/uploads/2025/12/Orrick-Contracting-Trends-for-EdTech.pdf) ○) |
| Accessibility | Public schools must meet the WCAG 2.1 AA standard by April 2027 or April 2028, depending on size ([summary](https://accessible.org/news/doj-extends-ada-title-ii-web-compliance-deadline/) ○). They will ask us for proof. Tui passes automated WCAG 2.2 AA checks (axe) on 12 screens, which isn't an audit |
| Therapy minutes | Never suggest Tui replaces services in a child's legal education plan △ |
| Free tier paid by grants | A federal program funds technology for students with disabilities. The last round I found closed in July 2025, and I couldn't confirm a 2027 round ([notice](https://www.govinfo.gov/content/pkg/FR-2025-06-25/pdf/2025-11614.pdf) ○). Don't build the budget on it |

## 6. App stores

Launching on the web first avoids most of this. For an iPad app later:

| Apple rule ([guidelines](https://developer.apple.com/app-store/review/guidelines/) ●) | Effect |
|---|---|
| Kids Category (1.3) | Links and purchases go behind a parent check. No ads or outside trackers. No sending identifying data to other companies |
| Sharing with AI companies (5.1.2) | Must be explained, with clear permission first |
| Medical apps (1.4.1) | Must explain how accuracy was measured. Claims that can't be proven are rejected |
| Health research in apps (5.1.3) | Needs guardian consent and an independent ethics board |
| Selling subscriptions (3.1) | Usually through Apple's own payments. The US store allows links to other ways to pay |

Google Play has a matching [Families policy](https://support.google.com/googleplay/android-developer/answer/9893335) ●. Texas's app store age law is in effect, and Utah, Louisiana and Alabama have laws with their own dates ([Wiley](https://www.wiley.law/alert-Key-Developments-With-State-App-Store-Accountability-Acts-as-Texas-Act-Takes-Effect) ○).

## 7. Selling it

- **Subscriptions:** show the price and renewal before asking for a card, get a clear yes, and make cancelling as easy as joining. The FTC's "click to cancel" rule was struck down, but older federal law still applies ([Crowell](https://www.crowell.com/en/insights/client-alerts/clicking-all-the-right-boxes-ftc-moves-to-revive-click-to-cancel-rule-following-eighth-circuit-vacatur) ○). California also requires clear consent and yearly reminders ([Fenwick](https://fenwick.com/insights/publications/california-tightens-requirements-for-automatically-renewing-subscriptions) ○). Build for California and use it everywhere.
- **Health claims** generally need human trials behind them, and testimonials don't replace evidence ([FTC guidance](https://www.ftc.gov/business-guidance/resources/health-products-compliance-guidance) ●). Lumosity paid $2 million over brain-training claims ([FTC](https://www.ftc.gov/news-events/news/press-releases/2016/01/lumosity-pay-2-million-settle-ftc-deceptive-advertising-charges-its-brain-training-program) ○). The "2.4 times faster" study tested the *method*, with clinicians. Never use it as a Tui result.
- **Paid creators** must disclose that they were paid. Get written permission before showing any child △.

## 8. Company basics

| Item | What to do |
|---|---|
| Company | Investors usually expect a Delaware C corporation, but you don't need one on day one ([Rho](https://www.rho.co/blog/do-i-need-a-delaware-c-corp-to-raise-venture-capital) ○) |
| YC terms | $500,000: $125,000 for 7%, plus $375,000 that converts later ([YC](https://ycombinator.com/deal) ○) |
| Ownership | Everyone who helps, including friends and contractors, signs over their work to the company. Founder shares vest over time. The tax form for those shares has a strict 30-day deadline △ |
| Founders under 18 | Contracts signed by minors can often be cancelled. If this applies, tell the lawyer first △ |
| Name | Now **Tui** (say "too-ee"), after New Zealand's tūī, a songbird known for mimicking sounds. I found no children's speech app with this name. **But TUI, the travel company, holds a US registration for the word that covers education and training as well as travel** ([record](https://trademarks.justia.com/763/37/tui-76337074.html) ○), and it has several apps. It could object or block our registration, so ask a trademark lawyer **before launch**, not after. A longer name such as "Tui Speech" may help, but it isn't a sure fix. tuispeech.com and tuikids.com were unregistered on 22 December 2026. The bird also matters in Māori culture, so ask for Māori advice before using it as a brand △ |
| Insurance | Ask about technology errors, cyber and general liability. Many policies now **exclude generative AI**, so ask in writing ([Insurance Business](https://www.insurancebusinessmag.com/us/news/professional-liability/isos-generative-ai-exclusion-is-already-on-thousands-of-cgl-policies-589971.aspx) ○) |
| Open-source parts | Include the license notices for the fonts, the listening model and the libraries △ |
| Other countries | Canada has its own section below. Don't open others at launch. Europe treats health and children's data strictly △, and its rules for high-risk education AI start December 2027 ([Gibson Dunn](https://www.gibsondunn.com/eu-ai-act-omnibus-agreement) ○) |

## 9. What changed in the app because of this

| Found | Fixed |
|---|---|
| The ice cream scene asked the child who to call when it was ready, which invites a name | Asks "spoon or napkin?" |
| Tui played a grandparent who "was hoping you would call", with "Love you" as an answer | It's a neighbor, with no relationship claimed |
| Nothing told the child Tui is a computer | Said and shown before every scene |
| AI replies reached a child without a final check | Replies that ask for personal details, claim to be human, keep secrets or cling to the child are swapped for a written line |
| When a child said something worrying, their words were sent to our server to be checked | Checked on the device first, and not sent when Tui recognizes them. The reply now gives 988 as well as 911, and more self-harm phrases are caught |
| A child could say their own name to the AI | Nicknames, names, numbers, addresses and schools are taken out when recognized. It can miss some |
| The child's browser contacted two outside companies for the listening model, and Chrome could send spoken text to Google | Everything comes from our own server, the live server blocks other addresses, and only voices stored on the device are used |
| Practice results were kept forever | Deleted after 365 days, except the latest speech check |
| No privacy page | Added, in plain English |
| Unlimited Talk Time | After three scenes in a day, Tui suggests a break |
| A child who said something worrying was told about 988 but had nothing to tap | The screen now links to the 988 lifeline |
| One scene ended with "Come back any time", and AI replies could flatter | Line changed, and flattery and invitations to return are blocked |
| One switch covered AI talking with the child and AI writing summaries, so a parent couldn't choose one alone | Two switches, both off at first |
| Parents weren't told what happens when a child says something worrying, beyond a line at setup | Explained on the privacy page |

**Still missing, and needed before real use:** verified parental consent, separate logins for parents and therapists, a written security program, supplier contracts, and a crisis plan. Today **a parent can open the therapist page and read a safety flag**, and nobody is alerted when one appears.

## 10. What to do, in order

**Now, before the YC deadline on 22 February 2027**
- [ ] Book a children's privacy lawyer and a medical device lawyer. Bring this guide
- [ ] Find an SLP as co-founder or paid advisor
- [ ] Ask a trademark lawyer whether TUI, the travel company, could stop us using Tui. Have a second name ready
- [ ] Set up the company, with ownership of all work signed over

**Before any real child tries it**
- [ ] Keep "Let AI talk with my child" off in the pilot until the AI list below is finished
- [ ] Run it in the therapist's own sessions. Recordings stay on the device unless someone saves them as a locked file for the [scoring study](PILOT.md). **That file is a child's voice.** The consent form has to cover who listens, where the file is kept and when it is deleted
- [ ] Get written parent permission, and the child's own yes
- [ ] Ask an independent ethics board whether it needs to review the pilot. If results will be published or shared as research, assume yes
- [ ] Write down who acts, and how fast, if a child says something worrying

**Before taking money**
- [ ] Working parental consent, and a lawyer-approved privacy policy and terms
- [ ] Separate logins, security program, breach plan
- [ ] Easy cancellation
- [ ] Insurance that covers AI and children
- [ ] A lawyer's written view on medical device status

**Before schools:** a district data agreement, an accessibility audit, and state student-privacy checks.

### Before AI talks with a real child

This is now part of launch, because the AI option stays.
- [ ] A lawyer's answer on Washington, New York, California, Colorado and Oregon, and which states to hold back
- [ ] A self-harm and abuse plan written with a child-safety expert, then published
- [ ] Someone responsible for flags, and a way to count them without collecting words or names
- [ ] Testing by experts who try to make it say something harmful. **Nobody has tested live AI replies yet, including me**
- [ ] Anthropic's requirements for products used by minors met
- [ ] Verified parental consent, which the setup checkbox isn't
- [ ] Insurance that covers generative AI, confirmed in writing

## Questions for the lawyers

1. If voices and scores never leave the device, what does COPPA still require of us?
2. Can the subscription payment serve as parental consent? What about families who pay nothing?
3. Does the speech check make Tui a medical device? Would a therapist running it change that?
4. Do the Washington, New York, California, Colorado and Oregon chatbot laws reach Talk Time with AI on? Does playing a teacher or a kid break New York's rule, even after saying it's a computer? Which states should we hold back?
5. When a therapist invites a family, are we the therapist's business associate under HIPAA?
6. If a child tells Tui about abuse, what must the company do, and what may it tell the parent?

## What I couldn't confirm

- California's chatbot law, New York's S9051B and California's AI license law were checked through summaries only.
- Which exemptions Colorado's law contains.
- Whether we can use or register Tui. I couldn't search the official US trademark database.
- Whether a grant round for 2027 exists.
- Laws in states not listed here. Many have their own children's privacy or student data rules.
