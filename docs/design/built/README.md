# The built screens

What the concept sketches (`docs/design/sketches/`) became in the app, 2026-12-15. These are screenshots of the real screens on made-up data. Each picture plays once when it comes into view and rests on its last frame; it can be paused and played again. With reduced motion on, it fades from state to state instead of moving.

To take them again: `FRAMES=<folder> npx playwright test -c e2e-browser/playwright.config.ts ideas.spec.ts` in `client/`. That saves every phase of every picture; this page shows the ones that matter.

## Words on screen

Counted as on the sketches' page: the explanatory copy only, without names of things, labels, warnings, or anything folded away.

| Screen | Before | Now |
|---|---|---|
| Landing, the introduction | 35 | 18 |
| Landing, the details of the five promises | 95 | 0, folded behind each title |
| Create account, step 3 | 40 | 11 |
| Keyholders, nobody yet | 52 | 20 |
| Keyholders, "2 of 3" | 52 | 15, or 14 to 18 while someone is still invited |
| Invitation | 39 | 8 for the question, 20 for the explanation |
| Handoff rule sheet | 70 | 17 |
| Walk-through, per scene | none | 9 to 19 |

## The walk-through: landing page, and the dashboard on a first visit

<img src="frames/landing-phone-light-00-top.png" width="260" alt="Landing page: a safe, not a drive; the walk-through begins below the buttons"> <img src="frames/landing-phone-light-02-pieces.png" width="260" alt="Scene 2: a key splits; Ana, Ben and Cy each keep a piece"> <img src="frames/landing-phone-light-03-checkin.png" width="260" alt="Scene 3: you sign in and the clock starts over"> <img src="frames/landing-phone-light-04-quiet.png" width="260" alt="Scene 4: you go quiet; 9 days left, two reminders unanswered"> <img src="frames/landing-phone-light-05-confirm.png" width="260" alt="Scene 5: Ana and Ben agree, their pieces go to Sam, Cy is not needed"> <img src="frames/landing-phone-light-06-open.png" width="260" alt="Scene 6: Sam opens the things; they are still yours too"> <img src="frames/landing-phone-light-07-either.png" width="260" alt="Scene 7: either way Sam gets them, by the clock or by two keyholders"> <img src="frames/dashboard-phone-light-01-safe.png" width="260" alt="Dashboard on a first visit, with Choose your keyholders and Got it">

<img src="frames/dashboard-desktop-light-05-confirm.png" width="800" alt="The dashboard's first visit on a desktop">

On the dashboard the card shows only while there are no rules and no keyholders. "Show how it works" brings it back.

## A keyholder: Settings, sign-up and the invitation

<img src="frames/keyholders-none-phone-light-02-split.png" width="260" alt="Keyholders page: the key has split, one piece each"> <img src="frames/keyholders-none-phone-light-03-alone.png" width="260" alt="One piece alone: still locked"> <img src="frames/keyholders-none-phone-light-04-together.png" width="260" alt="Two pieces open it for Sam; Cy is not needed"> <img src="frames/contract-phone-light-04-together.png" width="260" alt="Create account, step 3, with the same picture"> <img src="frames/invitation-phone-light-04-together.png" width="260" alt="The invitation: the same picture with You as one of the three">

## "2 of 3": the person's own keyholders and number

<img src="frames/keyholders-three-phone-light-02-one.png" width="260" alt="One piece in, one slot empty: still locked"> <img src="frames/keyholders-three-phone-light-03-all.png" width="260" alt="Ana and Ben fill both slots: released, Cy not needed"> <img src="frames/keyholders-three-phone-light-04-other.png" width="260" alt="Ben and Cy do it just as well, Ana not needed"> <img src="frames/keyholders-invited-phone-light-03-all.png" width="260" alt="While Cy is only invited the sentence says: the 2 keyholders who have accepted">

<img src="frames/keyholders-three-desktop-light-04-other.png" width="800" alt="The Keyholders page on a desktop">

Pressing + or − changes the sentence, the number of slots and who is "Not needed".

## The timer: the handoff rule sheet

<img src="frames/rule-sheet-phone-light-02-signed-in.png" width="260" alt="You signed in: the flag moves 90 days further"> <img src="frames/rule-sheet-phone-light-05-reminder.png" width="260" alt="No sign-in: today is past two reminders"> <img src="frames/rule-sheet-phone-light-07-released.png" width="260" alt="Today reaches the flag: sent to Sam, still yours">

<img src="frames/rule-sheet-desktop-light-07-released.png" width="800" alt="The rule sheet on a desktop">

## Where the app departs from the sketches, and why

- **Two keyholders agree; nobody "asks and is joined".** In the product, asking for a release is not a vote: any two votes release, with or without the one who asked. The sketch's "Ana asks, Ben agrees, their two pieces go" would have shown a release that doesn't happen.
- **The recipient's box is blank until they open it.** The product never tells them what a rule covers.
- **Reminders sit at 75, 90 and 95 % of the period,** the product's schedule.
- **Keyholders release everything that was marked,** so the safe holds three things of different kinds (a wallet seed, recovery codes, a passport scan), and all three go.
- **Only people who have accepted count.** The app's own lines used to count invited people as well.

## Newcomer test

Nine fresh readers in four rounds, phone screenshots only, five questions each, with the right answers written down first. One idea came back wrong once: after a rewording, round 3's reader thought keyholders open the things themselves. The pictures now say "Goes to the people you choose" and that keyholders can't read them, and round 4's reader had it right. Every other answer about the four ideas was right. In round 2:

- *A keyholder:* "a person (the examples show Ana, Ben and Cy) who holds one piece of a key to your safe. Each piece can't read anything on its own."
- *"2 of 3":* "if 2 of your 3 keyholders agree, their two pieces are enough to give your things to Sam. The third keyholder isn't needed".
- *The timer:* "A 90-day clock starts over each time the owner signs in. If the owner goes quiet, reminders go out and the clock counts down. When it reaches 0 days, Sam gets the things."
- *A release:* "One is when the clock runs out. The other is sooner, if 2 of the 3 keyholders agree not to wait and send their pieces to Sam."

Asked what people would use the app for, the landing page's reader said "the few things you can't afford to lose, such as a wallet seed, recovery codes or a passport scan", passed on "if you die or become unreachable". The reader who saw only the rule sheet said "a digital will or dead-man's-switch", though no word or sample on that screen says so.
