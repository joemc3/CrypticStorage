# Concept sketches: keyholders, "2 of 3" and the timer

**Update, 2026-12-15.** The owner chose "keyholder" over "witness", kept "handoff", and asked that the examples suit any use, not only estate papers. The frames below were regenerated with "keyholder" and the sample item "Recovery codes". The newcomers' and the owner's quotes keep the words those readers were shown ("witness", "Estate papers"), because they are records of what was said.

These are proposals for the owner to react to. Apart from the word "keyholder", nothing has been decided, and the product's real screens, words, server and crypto are unchanged. The sketches run in the client on made-up data with no server: a separate Vite entry under `client/sketches/`, which the production build leaves out.

They answer the owner's first-run verdict of 2026-10-19 (`docs/notes/2026-10-19-usability-and-test-hosting.md`):

1. "It's too texty. People aren't going to read it."
2. It needs motion. The ideas have to be shown, not described.
3. "People aren't even going to realize what a witness is," and "2 of 3" as text means nothing to someone new.

Each sketch puts one sentence on a stand-in for the screen where the idea first appears. The picture does the rest, and the details sit behind "How it works". Keyholder, "2 of 3" and timer each come in two versions, **a** and **b**, so there is something to choose between. With reduced motion turned on, each sketch shows its end state still, and that still frame makes the same point.

**To see them move:** run `make sketches`. It opens `http://127.0.0.1:3200/` on a page that lists every sketch; set `SKETCHES_NO_OPEN=1` if you don't want a browser to open. `make tidy` stops it. On any sketch, `?only=a` (or `b`) shows one version, and `?phase=<name>` freezes it on one moment. `make sketch-frames` regenerates the images on this page.

## How they were tested

Each version was shown to a newcomer: a fresh agent with no access to the repository, the notes or the design reasoning. It got only the frames below, in order, and four questions to answer in its own words:

1. What is a witness?
2. What does "2 of 3" mean?
3. What happens if the owner stops signing in?
4. Who can open the item, and when?

A sketch that left it wrong was reworked and shown to a new agent, at most three rounds per sketch. Every sketch now passes: keyholder in round 2, "2 of 3" in round 1, the timer in round 2 and the walk-through in round 2. The answers below are copied word for word from the round that passed. Rounds that failed are quoted wherever they changed the sketch.

**The truth they are measured against.**

- **A keyholder** is a person the owner chose who holds one piece of a key. Alone, a keyholder can neither open nor read anything. Enough keyholders together can release the owner's item early to the person the owner chose.
- **"2 of 3"** means any 2 of the 3 keyholders together are enough to release the item. One alone is not, and the third is not needed.
- **If the owner stops signing in,** the item goes to the recipient (Sam) once 90 days pass without a sign-in, after reminders. Signing in at any time resets the clock.
- **The owner** can always open the item. The recipient can open it only after a release: when the timer runs out, or sooner when 2 of the 3 keyholders agree. Keyholders cannot open it.

## Words on screen

"Today" counts the explanatory copy on the real screen where the idea first appears, leaving out names, data and navigation. "Sketch" counts the sketch's one sentence in full, names included, so the comparison flatters today's screens rather than the sketches. Picture labels add one to three words at any moment ("Still locked", "Not needed", "Reminder sent").

| Idea | Today | Sketch a | Sketch b |
|---|---|---|---|
| Keyholder (Settings > Keyholders) | 52 | 19 | 20 |
| "2 of 3" (keyholders confirm) | 29 | 14 | 11 |
| Timer (handoff rule sheet) | 70 | 18 | 17 |
| Walk-through (none today) | n/a | 9 to 20 per scene, 7 scenes | n/a |

## Keyholder

Answers verdict point 3, "People aren't even going to realize what a witness is," and points 1 and 2 for that screen. A stand-in for Settings > Keyholders.

**a, the key splits.** The whole key breaks into three pieces, one for each keyholder. Ana's piece alone rises to the lock and the lock stays shut ("Still locked"). Then two pieces open it, and the recovery codes go to Sam.

<img src="frames/witness-a-2-split.png" width="320" alt="Keyholder a: the key has split into three pieces, one beside each keyholder"> <img src="frames/witness-a-3-alone.png" width="320" alt="Keyholder a: Ana's piece alone at the lock; still locked"> <img src="frames/witness-a-4-together.png" width="320" alt="Keyholder a: two pieces open the lock and the recovery codes go to Sam">

**b, pieces in the list.** The keyholders appear as rows. A piece lands in each row, marked with a crossed-out eye ("can't read"). Then two pieces leave for Sam and the item below changes from Locked to Open.

<img src="frames/witness-b-3-all.png" width="320" alt="Keyholder b: each keyholder row holds a piece; the item is locked"> <img src="frames/witness-b-4-together.png" width="320" alt="Keyholder b: Ana and Ben sent their pieces to Sam; the item is open">

**What the newcomers said (round 2), question 1, beside the truth above.**

- a: "A witness is a person (Ana, Ben or Cy) who holds one piece of a key. On its own that piece opens nothing, but enough pieces together pass the owner's "Estate papers" to Sam." *Right.*
- b: "A witness is a person you invite (Ana, Ben, Cy) who holds one piece of your key. A single witness can't read your papers, but together they can pass them to Sam. "Keyholder" isn't used on screen." *Right.*
- Round 1 had no "together" moment, and both newcomers missed what the pieces are for. The sketches now act that part out.
- Both round 2 newcomers added, unprompted, that "the pictures don't say what makes the witnesses act". Answering that is the walk-through's job.

**Recommendation: a.** It acts out "alone opens nothing" where b only says it, and it uses the same pieces-to-a-lock picture as "2 of 3" version a and the walk-through, so a visitor learns the picture once. Both versions passed the test, so this is judgment, not evidence. Two things are worth taking from b. One is the crossed-out eye, which led b's newcomer to say "can't read" without being asked. The other is b's rows, which suit the screen the owner returns to later to manage keyholders, since each row shows that person's status.

## "2 of 3"

Answers verdict point 3: "2 of 3" as text means nothing to someone new. A stand-in for the keyholders panel. The 2 of 3 stepper works: it goes to 3 of 3 and back.

**a, slots in the lock.** The lock has one empty slot per piece it needs. One piece fills one slot, and the lock stays shut. A second piece opens it. A different pair opens it just as well.

<img src="frames/kofn-a-2-one.png" width="320" alt="2 of 3, a: one piece in one of two slots; still locked"> <img src="frames/kofn-a-3-open.png" width="320" alt="2 of 3, a: both slots filled by Ana and Ben; open, for Sam"> <img src="frames/kofn-a-4-other-pair.png" width="320" alt="2 of 3, a: Ben and Cy fill the slots instead; open">

**b, agreement meter.** Each keyholder who agrees fills a segment of a bar. At the mark, the lock opens, and the keyholder left over is shown as "Not needed".

<img src="frames/kofn-b-3-two.png" width="320" alt="2 of 3, b: Ana and Ben agree, the bar reaches the lock, Cy not needed"> <img src="frames/kofn-b-4-other-pair.png" width="320" alt="2 of 3, b: Ben and Cy agree instead, Ana not needed">

**What the newcomers said (round 1), question 2.**

- a: ""2 of 3" means there are 3 witnesses, and any 2 of them together can release the item early. One alone can't, as the headline says and as screen 2 shows (one key in, still locked)." *Right.*
- b: ""2 of 3" means any two of the three witnesses must agree for early release. Which two doesn't matter: Ana and Ben work, and so do Ben and Cy. The third is then marked "Not needed"." *Right.*

**Recommendation: a, with b's "Not needed".** In a, the number of empty slots is the 2, and moving the stepper changes how many slots there are, so the number becomes something you can see. It also continues the keyholder sketch's pieces, where b brings in a second picture (votes on a bar) for the same idea. b's newcomer gave the clearest "which two doesn't matter", and the "Not needed" label did that. a should carry it on the keyholder left over.

## The timer

Answers points 1 and 2 for the rule sheet, along the line the notes suggested: the timer as "a clock you reset by checking in". A stand-in for an item's handoff rule.

**a, clock ring.** A ring of 90 days runs down. Signing in fills it again ("Clock reset"). When the sign-ins stop, reminders arrive, the ring empties, and the recovery codes go to Sam.

<img src="frames/timer-a-2-signed-in.png" width="320" alt="Timer a: 50 days left, you signed in"> <img src="frames/timer-a-5-reminder.png" width="320" alt="Timer a: 12 days left, reminder sent, you have gone quiet"> <img src="frames/timer-a-8-released.png" width="320" alt="Timer a: 0 days left, sent to Sam">

**b, visits push the date.** A line of days. Each sign-in drops a dot and moves the flag to 90 days after it. When the sign-ins stop, Today walks toward the flag past the reminders, and the recovery codes go to Sam when it gets there.

<img src="frames/timer-b-3-signed-in.png" width="320" alt="Timer b: you signed in; the flag moves 90 days later"> <img src="frames/timer-b-6-reminder.png" width="320" alt="Timer b: no sign-ins; today nears the flag, reminder sent"> <img src="frames/timer-b-8-released.png" width="320" alt="Timer b: today reaches the flag; sent to Sam">

**What the newcomers said (round 2), questions 3 and 4.**

- a, Q3: "A countdown starts from 90 days. As it runs down, a "Reminder sent" email shows at about 12 days, a "Second reminder" at about 6 days, and a "Final warning" at 1 day. At 0 days the screen says "Sent to Sam", and the estate papers document moves to Sam's side. Signing in shows "You signed in" and then "Clock reset", which puts the counter back to 90." *Right.*
- a, Q4: "Sam receives the estate papers once the owner has gone 90 days without signing in. The headline also says "or sooner if your witnesses agree", but the pictures never show how that works or who the witnesses are. The pictures don't say whether anyone else can open the item." *No error, but incomplete:* it leaves out the owner's own access. The timer sketch is judged on Q3, and a wrong Q4 would still fail it.
- b, Q3: "A 90-day countdown restarts each time you sign in, shown as the flag moving further out. If you stop signing in, the countdown runs out and the status reads "No sign-in". It then moves to "Reminder sent", then "Final warning" with more envelope icons. When it reaches the flag, the status changes to "Sent to Sam" and the document appears on Sam's side." *Right on the reset and the release, muddled on the order.* "Runs out" before the reminders reads as "runs down": its own last sentence puts the release at the flag, after the reminders.
- b, Q4: "Sam receives the Estate papers, and the owner ("You") has them throughout. Sam gets them 90 days after the owner last signed in, or sooner if the witnesses agree. The pictures don't show the early-release case." *Right.*
- Round 1 failed for a. Its newcomer said Sam gets the papers "only when the 90-day no-sign-in countdown reaches 0", which is wrong because keyholders can release them sooner. Both sentences now end "or sooner if your keyholders agree". b passed round 1 and was run again with the same sentence.

**Recommendation: b.** It draws the rule itself. The flag sits 90 days after the last dot, and a sign-in visibly moves it. b's round 1 newcomer put it in its own words, without being prompted, as "Each sign-in restarts it, and the flag (the deadline) moves later". In a, the reset is a number jumping back up, which reads as a refill rather than as time measured from your last visit. a's ring is still the right shape where space is short, and the walk-through already uses it.

## The walk-through

Answers the notes' direction "a first-run walk-through that acts out a release: the owner goes quiet, the keyholders confirm, the recipient opens the item". Seven scenes, one sentence each, play on their own, with Back, Next and Replay.

<img src="frames/walk-a-2-pieces.png" width="320" alt="Walk-through scene 2: your key splits; Ana, Ben and Cy each keep a piece but can read nothing"> <img src="frames/walk-a-4-quiet.png" width="320" alt="Walk-through scene 4: you go quiet; the clock runs down, reminders unanswered"> <img src="frames/walk-a-5-confirm.png" width="320" alt="Walk-through scene 5: Ana asks, Ben agrees, their pieces go to Sam; Cy not needed"> <img src="frames/walk-a-6-open.png" width="320" alt="Walk-through scene 6: Sam puts the pieces together and opens the recovery codes; still yours too"> <img src="frames/walk-a-7-either.png" width="320" alt="Walk-through scene 7: either way Sam gets the recovery codes: clock runs out, or 2 of 3 keyholders agree">

**What the newcomer said (round 2), all four questions.**

1. "A witness is one of three people (Ana, Ben, Cy) who each hold a piece of your key. Alone, a piece lets them read nothing. They never see the papers, and they can ask to help Sam get the papers." *Right.*
2. ""2 of 3" means any two of the three witnesses are enough. In the pictures Ana asks, Ben agrees, and their two pieces go to Sam. Cy is marked "Not needed"." *Right.*
3. "If the owner stops signing in, the 90-day clock is no longer reset and counts down. Reminders go unanswered ("No reply"), and the picture shows 9 days left. When it reaches 0, Sam gets the Estate papers." *Right.*
4. "Sam, who was chosen to receive the papers, can open them. That happens either when the clock runs out, or sooner if 2 of the 3 witnesses agree. The owner keeps access too ("Still yours too")." *Right.*

Round 1 had six scenes and failed on question 4. That newcomer read the clock and the keyholders as both being needed: "Sam can open them only after you've gone quiet and the clock has nearly run out, and at least two keyholders (here Ana and Ben) send their pieces to him". It also couldn't tell that the owner keeps access. The seventh scene ("Either way") and "Still yours too" fixed both.

**Recommendation:** keep the seven scenes. The walk-through is the only sketch that shows all four ideas, and its newcomer got all four right. The single-idea sketches answered their own question and, fairly, said "the pictures don't say" to the rest. That suggests acting the whole release out once, on a first visit, before each screen shows its own part.

## Open questions, and what the sketches assume

The notes leave four questions open. The sketches had to assume an answer to each. **Each one below is an assumption, not a decision.**

1. **Plainer names for "witness" and "handoff".** *Settled, 2026-12-15:* the owner chose "keyholder" and kept "handoff". The product and these sketches use both. The newcomer test ran on "witness" and "handoff", so it says nothing about which name reads better; every newcomer worked out "witness" from the picture.
2. **The usability rework before a test deployment, or after.** *Assumption:* before. The sketches exist to settle what a first outside visitor sees. If the app goes out as it is first, they still serve as the brief for the rework afterwards.
3. **Where a test deployment would run.** *Assumption:* it doesn't matter for this step. The sketches need no server and no API. Nothing in them depends on where the app is hosted later.
4. **Who tries it first.** *Assumption:* someone with no background in key splitting or dead-man switches, who will not open "How it works". The test was built around that reader: the fresh agents saw only the frames, never the expanded text.

## Not covered

- No frames show 3 of 3, though the stepper reaches it in the running sketch.
- The timer's period chips follow today's rule sheet, not the spec's list of periods. The reminder days are drawn for clarity, not to the product's exact schedule.
- Only the key frames are embedded here. All the frames are in `frames/`, and `frames/words.json` counts every word rendered on each one, including names, chips and controls. That is a different measure from the table above.
