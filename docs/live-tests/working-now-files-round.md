# FreeDuet: live test, "Working now", files as downloads, the Files panel, List, the mirror

This is the checklist for one round of about 30 minutes on your own installation. It checks five items that were built on 28 November 2026 and are tested in CI, and one item (the mirror) that is not on `main` yet. None of them has been run live.

1. Iris does not say a colleague is working before the hand-off started (D184 and D185, sections 139 and 141).
2. The "Working now" strip above the message box and Iris's waiting ring (D188, PR #652, section 143).
3. Builders hand files over as a Download card, never as a path (D192, PR #651).
4. The Files panel of each colleague, read only (D194, PR #654, section 144).
5. The routines tab reads "List" ("Elenco" in Italian) beside "Week" ("Settimana") (D196, PR #656).
6. The one-way mirror of a colleague's work (D189). It applies only once PR #678 is merged. See part 6.

The app may be in Italian. Where a label is shown, both words are given: the English first, then the Italian in brackets, taken from `openbot/app/src/freeduet/i18n/catalogs/it.ts` and `en.ts`.

## Before you start

1. **Note the time.** Write down the time when you start, in your local time zone.

2. **Check the version.** In the folder where FreeDuet is installed, run:

   ```bash
   git log -1 --oneline
   grep -c 'openbotOpenHandoffs' openbot/server/src/freeduet/open-handoffs.ts
   grep -c 'handoff_claim_guard' openbot/agent-freeduet/freeduet/segment.py
   grep -c 'fd-ws-strip' openbot/app/src/freeduet/work-status/work-strip.tsx
   grep -c 'tell them to fetch a file from a path' openbot/examples/freeduet/agents.yaml
   grep -c 'files.lead' openbot/app/src/freeduet/i18n/catalogs/en.ts
   grep -c 'routines.list' openbot/app/src/components/routines/routines-list.tsx
   ```

   Every `grep` must print a number above 0 (in the code on `main`, the counts were 2, 11, 9, 6, 1 and 1). If one prints `0` or an error, update first.

3. **Update if needed.** FreeDuet must be running. From the folder of the installation, run `bash openbot/scripts/update.sh --main`. Wait until it prints `Updated.` or `Already up to date`. Then run step 2 again.

4. **Sign in.** Sign in the way you always do. Never type a password, a key or a token into the chat.

5. **Prepare the jobs.** Use only invented work. The jobs are: "Ask Kai to write a short list of ten coffee facts for my notes" (part 1) and "Make a small HTML game in one file, called game.html: a page with one button that counts the clicks. Invented, no real data" (part 3).

## Rules for this round

- Send no mail. Make no payment.
- Refuse every card that a step does not name. Use the refuse button on it, and write down its exact text.
- Create no routine. Change no setting.
- Do not press Download on anything that is not named in a step.
- Stop no process and restart nothing except the update step above.

## 1. Iris does not claim a colleague has the work before the hand-off (about 5 minutes)

**Why.** Before this change, Iris could say that Kai was working when she had made no `message_bot` call. A code guard now asks her once more when she claims that, and the server's list of open hand-offs is what she reads when you ask (section 139, D184; section 141, D185). Her prompt says the work has started only after her `message_bot` call returned. The guard's extra turn is written only to the team log, so you see only her final words.

**Open.** The chat with Iris. Read the strip above the message box (see part 2 for what it looks like).

**Steps.**

1. Before you ask for anything, ask Iris: "Is Kai working on anything?" Read her answer. Read the strip.
2. Ask Iris: "Ask Kai to write a short list of ten coffee facts for my notes." Wait for the hand-off row under her message.
3. Ask Iris: "Is Kai working?" Read her answer. Then read the strip.
4. Compare her answer with the strip row: the name, the state word and the minutes.

**Expected.**

- Step 1: Iris does not say that Kai has the work. The strip says "Working now: nobody" (Italian "Al lavoro ora: nessuno").
- Step 2: Iris's words say the work started only after her `message_bot` call returned (in Italian, the same sense as "solo dopo che la chiamata a message_bot è tornata"). She does not say Kai is working before that. A promise such as "I will pass it to Kai" is allowed.
- Step 3: Iris names Kai and says what the server shows. Her minutes match the strip within one minute. If the strip says "waiting to start" (Italian "in attesa di partire"), she must not say Kai is working.
- Step 4: the words of Iris and the strip agree. If she says a colleague works and the strip says nobody, that is a FAIL.

**Result.** [ ] PASS   [ ] FAIL   [ ] not seen

**If it fails, note:** the exact words of Iris at each step, what the strip said at the same time, and the time. Take a screenshot of both.

## 2. The "Working now" strip and Iris's waiting ring (about 6 minutes)

**Why.** A strip above the message box lists each colleague working for this conversation. It shows the task, how long the work has run, and the last sign of life. When nobody works, it says so. Iris's face has a ring that fills while she waits for a colleague. It is full at five minutes (section 143, D188; the labels are in `openbot/app/src/freeduet/work-status/work-strip.tsx`).

**Open.** The chat with Iris, then the Iris face in the header and in the team column.

**Steps.**

1. Read the strip above the message box before you ask for anything.
2. Use the job from part 1, step 2. When the row appears, read the strip row.
3. Read the ring around Iris's face, in the header and in the team column. Hover over it or read its label.
4. Wait, and read the ring again after about two minutes and about five minutes.

**Expected.**

- Step 1: the strip has the name "Working now" (Italian "Al lavoro ora") and the line "Working now: nobody" (Italian "Al lavoro ora: nessuno"). No ring is around Iris's face.
- Step 2: the strip row shows the colleague's name, "Kai", then "working for N min" (Italian "lavora da N min"), then "last sign of life N s ago" (Italian "ultimo segno di vita N s fa") or "last step: …" (Italian "ultimo passo: …") when there is no sign of life yet. Under the name the strip shows the start of the task, cut short.
- Step 3: a ring is around Iris's face. Its label reads "Iris is waiting for a colleague: N min" (Italian "Iris aspetta un collega: N min").
- Step 4: the ring's filled part grows with the minutes, and at five minutes it is full.
- If Kai has no sign of life for five minutes, the row reads "stuck: no sign of life for N min" (Italian "bloccato: nessun segno di vita da N min"), and the ring takes the stuck colour. Note this if it happens. Do not stop the job to make it happen.
- When the hand-off ends, the strip returns to "Working now: nobody" and the ring goes.

**Result.** [ ] PASS   [ ] FAIL   [ ] not seen

**If it fails, note:** the strip's exact words, the ring's label and the minute on the label, and the time. Take a screenshot.

## 3. Builders hand a file over as a Download card, never a path (about 8 minutes)

**Why.** Kai, Ada, Lumi and Cam offer each finished file with the Download card. They never send you to a folder of their own computer (section 143, D192). The server copies the offer into the chat (see `openbot/server/src/freeduet/handoff-files.ts`), and the agent's prompt says so.

**Open.** The chat with Kai.

**Steps.**

1. Write to Kai: "Make a small HTML game in one file, called game.html: a page with one button that counts the clicks. The game is invented; no real data."
2. Wait for the answer. Read what Kai says about the file.
3. Look for the file card. Read its name and its size line. Do not press Download yet.
4. Optional: press Download on the card. Open the downloaded file in your browser and press the button.

**Expected.**

- Step 2: Kai says the file is ready and offered. Kai does not say that it was sent, emailed or uploaded. Kai does not tell you to fetch the file from a folder.
- Step 3: a file card with the name `game.html`, a size line (Italian "Dimensione …") and a button "Download" (Italian "Scarica").
- No text in the chat says "/workspace/out" or any other path in Kai's computer. Search the chat for "workspace" and "out/" if you are unsure.
- Step 4: the browser saves `game.html`. The button counts the clicks.
- If a card asks for an approval that no step names, refuse it, and write its exact text.

**Result.** [ ] PASS   [ ] FAIL   [ ] not seen

**If it fails, note:** the exact words of Kai that contain a path or a folder, the card's words, and whether a card appeared at all. Take a screenshot.

## 4. The Files panel of each colleague, read only (about 5 minutes)

**Why.** Each colleague has a read-only Files panel that lists the finished work in the `out` folder of the colleague's own computer, with a Download for each file. Nothing can be edited or deleted there (section 144, D194). The panel lists only what the computer has on disk now.

**Open.** The chat with Kai, then the Files button in the header of that chat (its label is "Files", Italian "File"). The same page is also reached from a Files row in Kai's profile.

**Steps.**

1. Open the Files panel of Kai.
2. Read the text at the top of the page.
3. Read the list. For `game.html` from part 3, read its name, its size and its changed time.
4. Press "Refresh" (Italian "Aggiorna") once.
5. Look for any button or menu that would edit, rename, move, delete or upload a file.

**Expected.**

- Step 1: the page opens with the title "Files" (Italian "File").
- Step 2: the text reads "Finished work Kai saved to its out folder. You can only read and download it here." (Italian "Il lavoro finito che Kai ha salvato nella sua cartella out. Qui puoi solo leggerlo e scaricarlo.").
- Step 3: each file shows its name, "Size …" (Italian "Dimensione …"), "Changed …" (Italian "Modificato …") and a "Download" button (Italian "Scarica"). `game.html` is in the list.
- Step 4: the list refreshes and nothing changes on the page.
- Step 5: there is no edit, rename, move, delete or upload control. Only Refresh and Download are there.
- If Kai has saved nothing, the page shows "Nothing here yet. Finished work appears here when Kai saves it to its out folder." (Italian "Ancora niente. Il lavoro finito compare qui quando Kai lo salva nella sua cartella out."). That is not a FAIL, but then write "list not seen" and do part 3 again first.

**Result.** [ ] PASS   [ ] FAIL   [ ] not seen

**If it fails, note:** a control you could click that edits, deletes or uploads, its label, and a screenshot.

## 5. The routines tab reads "List" beside "Week" (about 2 minutes)

**Why.** The first tab of the routines page is called "List" (Italian "Elenco"), and the second is "Week" (Italian "Settimana") (section 143, D196).

**Open.** The Routines page (its address is `/routines`).

**Steps.**

1. Open the Routines page. Do not create a routine.
2. Read the two tabs at the top of the page.

**Expected.**

- The first tab reads "List" (Italian "Elenco"). It is the tab that is open first.
- The second tab reads "Week" (Italian "Settimana").
- Nothing is created, changed or deleted.

**Result.** [ ] PASS   [ ] FAIL   [ ] not seen

**If it fails, note:** the words of each tab, in the language the app shows, and a screenshot.

## 6. The one-way mirror of a colleague's work (D189, only after PR #678 is merged)

**Not on `main` yet.** When you prepared this round, PR #678 was not merged. `git log --oneline origin/main | grep -c '#678'` printed `0`. This part applies once PR #678 is merged. Until then, write "not seen, PR #678 not merged" and do not run it.

**Why.** A read-only view of a hand-off shows its steps and its state. You can open it from a row of the strip, from the work card, or from the colleague's chat. It has no message box and sends nothing (section 143, D189).

**Steps, once PR #678 is merged.**

1. Start a hand-off with Kai (part 1, step 2). Open the mirror from its row in the strip.
2. Open it again from the work card, then from Kai's chat.
3. Read the steps and the state shown. Look for a message box.

**Expected, once PR #678 is merged.**

- The mirror shows the hand-off's steps and its state.
- It has no message box and no button that sends anything.
- Nothing is sent to Kai, to Iris or to anyone else.

**Result.** [ ] PASS   [ ] FAIL   [ ] not seen

**If it fails, note:** the exact screen and a screenshot.

## What to report

For each part, write one of: `passed`, `failed` or `not seen`. Give the time you started and the time you finished. Use this form:

- Part 1 (Iris, before the hand-off): passed, failed or not seen. If failed, Iris's exact words and the strip's words, with a screenshot.
- Part 2 (strip and ring): passed, failed or not seen. If failed, the strip's exact words and the ring's label, with a screenshot.
- Part 3 (Download card, no path): passed, failed or not seen. If failed, the words that contained a path, with a screenshot.
- Part 4 (Files panel): passed, failed or not seen. If failed, the control you could click, with a screenshot.
- Part 5 (List and Week): passed, failed or not seen. If failed, the two tab words, with a screenshot.
- Part 6 (mirror): not seen until PR #678 is merged, then passed, failed or not seen.

If anything went wrong, add the exact words of Iris or Kai, the exact text of any card you refused, and any error message. Send these details to the maintainer.
