# MailMingle test report

Version 1.1.0, tested 2026-12-08. This version is built on the owner's remediated copy (August 2026, `/home/user/gsheet/MailMingle`) with the findings of our own review of the January 1.0.0 original merged in.

## How it was tested

| Layer | Command | What it does | Result |
|---|---|---|---|
| Static checks | `npm run check` (also part of `npm test`) | Parses all server and client code, checks every `google.script.run` target, menu handler and HTML file reference, typechecks Apps Script API calls against the official typings, checks the manifest scopes against the code, inline handlers and unescaped `innerHTML`. | 0 errors, 0 warnings |
| Runtime smoke tests | `npm test` (`test/smoke.test.mjs`) | Loads the code in the Apps Script mock, builds the menu in `AuthMode.NONE` and `FULL`, runs `onInstall`, runs every menu item on a sample spreadsheet, alone and one after another. | pass |
| Unit tests | `npm test` (`test/mailmingle.test.mjs`) | 18 tests of the add-on's behaviour through the mock runtime (list below). | 18/18 pass |
| Browser test | `npm run test:ui` (`test-ui/ui.test.mjs`) | Renders the sidebar in headless Chromium with `google.script.run` wired to the real server code, fills the forms and clicks every button on every tab. | pass |
| Browser flow test | `npm run test:ui` (`test-ui/mailmingle-flows.test.mjs`) | Drives the real flows in a 300 px sidebar: sets up from the banner, imports contacts from pasted CSV (one invalid address, one name with HTML), adds and edits a contact, searches and changes a stage, sets the sender name, previews and sends a follow-up from an edited template, previews and sends a mail merge to a stage, saves a template, adds and completes a reminder, turns on the daily reminder email, reads the pipeline figures, and imports contacts from labelled Gmail threads (a fake mailbox; one known sender skipped, markup in a name shown as text) twice. | pass, no page errors |

Screenshots of every tab with data were reviewed at the real sidebar width (300 px).

### What the unit tests cover

1. The menu lists Import Gmail Threads next to Import Contacts; Open MailMingle, Import Contacts and Send Follow-up open the sidebar on their tab; Help describes CSV import and the Gmail label; Update Pipeline Board explains when MailMingle is not set up; menus create no sheets.
2. Setup creates the sheets with headers, three templates that only use known merge fields and no sample contacts; after adding contacts, a reminder and a template, running setup again changes nothing.
3. Contacts reach the sidebar as plain values (no `null`) for a version 1.0 sheet with date cells, old IDs (`CON001`, `CON123456`), a Thread ID column and a row typed without an ID (which gets `CON123457`, one above the highest, keeping its unknown stage); before setup the call reports `needsSetup` without creating sheets; the board loses the fake "Bob Johnson" card.
4. `saveContact`: sequential IDs, 31 contacts with 31 different IDs, phone `+1 555 0100` and a formula-like note stored as text, a date for Created Date, five kinds of invalid input refused (no name, bad email, negative value, unknown stage, duplicate email in another case), partial edits keep other fields.
5. Pipeline figures: open value excludes won and lost deals; per-stage counts and values; moving a contact updates the board (summary row and cards); unknown stages and contacts are refused; with 14 cards in a stage everything is shown and nothing stale remains after a move.
6. CSV import with Google Contacts headers: byte-order mark, quoted commas and quotes, an empty row, an existing contact (other case) and a duplicate within the file skipped, an invalid address and a missing name reported with their row numbers in the file, a preview that writes nothing, the import, and a second import that adds nothing.
7. CSV import with semicolons, unknown headers left unmatched, a chosen mapping, European number formats, unknown stages falling back to Lead; import from another sheet (phone number kept as text, lead source); MailMingle's own sheets, header-only data, empty text and a mapping without name or email are refused.
8. Merge fields: every field filled in (case-insensitive), deal value in the chosen currency, fallbacks for empty values, unknown fields (`{{PRODUCT_SERVICE}}`, `{{PROJECT_NAME}}`, `{{NICKNAME}}`) refused, and `{{YOUR_NAME}}` refused until the sender name is set.
9. One follow-up: sent with `MailApp` under the sender name, with the edited text (not the stored template), merge fields filled in; the contact's last contact date and subject are updated and the Email Log gets a row; a contact without a valid address, an empty subject and a used-up quota are refused.
10. Mail merge to a stage: the preview counts recipients, lists the contact without an address and shows the first personalized email; with a quota of 2, two are sent and one remains; the next run sends only the remaining contact; a third run is refused; a duplicate address typed into the sheet gets one email; unknown stages and merge fields are refused.
11. Mail merge sends at most 100 emails per run and the next run sends the other 5 (to everyone, skipping the 100) without sending anyone the email twice.
12. Reminders: created with the contact's name, invalid dates, empty actions and unknown contacts refused, listed soonest first with overdue and due-today flags; the daily email trigger is created once, in the spreadsheet's time zone at 7 a.m., the email lists only due reminders, nothing is sent when nothing is due, and turning it off removes the trigger.
13. Settings: name, company and currency are stored and used (contact values and the board in pounds, `{{YOUR_NAME}}` and `{{YOUR_COMPANY}}`); an unknown currency is refused; a different sheet named CRM Contacts gives a friendly error and is left untouched.
14. Gmail import: people who wrote to you are added once each (display name, address, company from the domain and none for free mail hosts), the latest message's day (in the spreadsheet's time zone), subject and thread ID are kept, the user's own address and aliases, a sender already in the CRM (counted once, however many messages) and an unparsable sender are skipped, the existing contact is untouched, the result reaches the sidebar as plain data, and a second import adds nothing.
15. Gmail import errors and the menu item: a missing label gives a friendly message and creates nothing; answering No reads nothing; Yes imports (setting MailMingle up if needed) and shows the real counts; a failure shows an Import Error dialog.
16. Gmail import and formulas: sender names and subjects such as `=HYPERLINK(...)`, `=IMPORTXML(...)`, `+cmd|...` and `@SUM(...)`, including a quoted display name with escaped quotes, are stored as text; no cell becomes a formula.
17. Gmail import paging: 250 labelled threads are read in three pages of 100; with 620 only the 500 most recent are read and the result says so.
18. Record IDs: after the last contact and the only reminder are deleted from the sheets, the next contact and reminder get new IDs (`CON000004`, `REM000002`), never the deleted ones.

## The owner's remediated version (August 2026)

The owner's copy (`/home/user/gsheet/MailMingle`) is the base of this version. What it had already fixed or added:

- A real **Import Gmail Threads** (`Code.gs:241-363`): reads the Gmail label `CRM` with `GmailApp` and adds the people who wrote to you as contacts (the original inserted one made-up contact). Kept, corrected (see below) and reachable from the menu and the sidebar.
- `createAddonMenu()` without an argument (`Code.gs:26-38`), an `escapeHtml` helper and data attributes in the sidebar (`sidebar.html:288-366`), a manifest, a guard that asks before setup erases data (`Code.gs:72-105`, `816-859`), and sequential contact IDs that are never reused (`Code.gs:766-801`).
- Nothing about currency, mail merge or reminders was added there, and none of it was tested live in Google Sheets (`WAVES.md` lists the Gmail import among the integrations that had never run).

Line numbers below refer to the owner's files (`Code.gs`, `sidebar.html`, `appsscript.json`) unless a row says otherwise.

## Our 23 findings against the owner's version

Result: **4 already fixed** by the owner and kept, **2 partly fixed** (finished here), **17 still present** and fixed here.

| # | Our finding | Owner's version | What this version does |
|---|---|---|---|
| 1 | Setup cleared all four CRM sheets (`sheet.clear()`) without asking | Partly fixed: `setupCRMSystem` (`Code.gs:72-105`) asks first when sheets hold data (`confirmDestructiveSetup_`, `822-859`), but answering Yes still erases everything and refills the sheets with sample rows (`110-236`) | Setup only creates missing sheets and never clears data, so nothing needs confirming; the guard and its helper were removed. Test 2 runs setup again with data present |
| 2 | Gmail import was simulated (one made-up contact) | Fixed: real import (`241-363`) | Kept and extended (rows below); our removal of the feature was not ported because the owner asked for it |
| 3 | Setup wrote sample contacts and a "Bob Johnson" card as if real | Still present: `Code.gs:128-136` (John Smith, Jane Doe with real-looking addresses that a mail merge to a stage would e-mail) and `159-165` | No sample contacts; the board is built from real contacts |
| 4 | `getContacts` returned date cells, so `google.script.run` delivered `null` | Still present: `Code.gs:405-433` (verified in the mock: result `null` after setup) | Plain values only |
| 5 | `getEmailTemplates` returned the Created Date cells (`null`) | Still present: `Code.gs:522-550` (verified) | Plain values |
| 6 | Choosing a template sent the stored template body, discarding the user's edits; the subject could not be changed | Still present: `Code.gs:572-581` (verified: "MY EDITED TEXT" was not sent) | Subject and message from the form are sent |
| 7 | `{{YOUR_NAME}}` sent as "Your Name", `{{PRODUCT_SERVICE}}` as "our services", `{{PROJECT_NAME}}` as "your project"; unknown fields sent as typed | Still present: `Code.gs:616-634` (verified) | Name and company from Settings, more merge fields with fallbacks, unknown fields refused. Templates created by the owner's setup that contain `{{PRODUCT_SERVICE}}` or `{{PROJECT_NAME}}` must be edited before sending (the message says which field) |
| 8 | Mail sent with `GmailApp` under the name "CRM Follow-up", no address or quota check, no log | Still present: `Code.gs:588-595` | `MailApp` under your name, address and quota checks, Email Log |
| 9 | Contact and reminder IDs repeated | Partly fixed: contact IDs now come from `nextRecordId_` (`766-801`, a counter that is never reused); reminder IDs are still `REM` plus the last six digits of the clock (`Code.gs:678`, verified: `REM163799`, `REM163800`) | Both kinds use the owner's never-reused counter (`CON000001`, `REM000001`), read from the sheet's ID column and one batch per import |
| 10 | Pipeline value added up every stage and concatenated text values | Still present: `Code.gs:710-743`, `sidebar.html:413-423` | Open deals only; won value separate; values parsed |
| 11 | The board cleared only ten rows and wrote cell by cell, swallowing errors | Still present: `Code.gs:473-517` | One write, summary row, no stale cards |
| 12 | "Pipeline Updated" shown even when nothing was updated | Still present: `Code.gs:748-753` | Real result or "set up first" |
| 13 | The Send Follow-up menu item only showed a dialog | Still present: `Code.gs:758-764` | Opens the Email tab |
| 14 | Reminders not reachable from the sidebar, dates read as UTC, never notified | Still present: `Code.gs:663-705` | Reminders tab, dates in the spreadsheet time zone, optional daily email |
| 15 | `updateContactStage` accepted any text (and reported success for unknown contacts) | Still present: `Code.gs:438-468` (verified: "Banana" accepted for an unknown contact) | Only the six stages; unknown contacts refused |
| 16 | `createAddonMenu('MailMingle')` | Fixed (`Code.gs:26-38`) | Kept |
| 17 | Sidebar laid out for 400 px (`setWidth(400)` is ignored; Sheets sidebars are 300 px) | Still present: `Code.gs:43-50`, `sidebar.html:5-191` | 300 px layout, no `setWidth` |
| 18 | Help and the setup message told users to add a "CRM" label in Gmail | Not a bug any more: the import is real | Help, setup message and README describe the import as it works now |
| 19 | Errors shown with blocking `alert()`; opening the sidebar before setup popped "Contacts sheet not found" | Still present: `sidebar.html:291-295`, `516-520` | Setup banner and message bar |
| 20 | Contact data inserted with `innerHTML` unescaped; contact ID pasted into inline JavaScript | Fixed: `sidebar.html:288`, `346-353` | Kept (the sidebar was rebuilt; every value is escaped, list events use data attributes) |
| 21 | `showTab` read the global `event` | Still present: `sidebar.html:298-308` | Tabs pass their name |
| 22 | Amounts always showed `$` | Still present: `sidebar.html:222`, `351`, `418`; `Code.gs:501` | Currency setting |
| 23 | Template and statistics failures only logged to the console | Still present: `sidebar.html:388`, `421` | Every call shows its error |

## New bugs found in the owner's version

| # | Where | Symptom | Fix |
|---|---|---|---|
| N1 | `appsscript.json:2-10` | The manifest asked for `gmail.send` and `gmail.readonly`, but `GmailApp.getUserLabelByName`/`getThreads` need `https://mail.google.com/`, so the import failed with an authorization error in a real deployment (`npm run check`: `MANIFEST_SCOPE_MISSING`); two scopes were unused; `"timeZone": "Africa/Lagos"` was hard-coded | Scopes match the code (see Scopes below); `"timeZone": "Etc/UTC"` and all dates are formatted in the spreadsheet's time zone |
| N2 | `Code.gs:316-345` | `skipped++` counted messages, not senders: a new sender with three messages in a thread was reported as "2 sender(s) were already in the CRM" (verified) | Distinct addresses are counted once |
| N3 | `Code.gs:335-337` | The last contact date, subject and thread ID came from a sender's oldest message, not the latest (verified: 1 March instead of 3 March) | The latest message of each sender (day in the spreadsheet's time zone) |
| N4 | `Code.gs:368-376` | A quoted display name containing escaped quotes (`"Bo \"B\" Kim" <bo@kim.example>`, the form Gmail uses) was not parsed: the whole header, lowercased, became both name and email address (verified) | `parseSender_` takes the last `<address>` and unquotes the name |
| N5 | `Code.gs:328-343` | Sender names, addresses and subjects were written unguarded, so a crafted sender (`=HYPERLINK(...)`, `=IMPORTXML(...)`) became a live formula in the contact's row (verified in the mock: formulas in Name, Email and Last Email Subject). Anyone who can email you can do this | Every text cell goes through `sheetText_` (leading apostrophe); test 16 |
| N6 | `Code.gs:290` | Only the first 100 labelled threads were read, silently (verified: 100 of 123 imported, no hint) | Reads pages of 100 up to 500 threads and says when it stopped early |
| N7 | `Code.gs:305-310`, `320` | Messages from your own aliases were imported as contacts | Aliases from `GmailApp.getAliases()` are skipped with your own address |
| N8 | `Code.gs:329`, `773-801` | Each imported contact re-read the ID column and wrote a document property: 100 contacts meant 100 sheet reads and 100 property writes | IDs for an import are reserved in one batch |
| N9 | `Code.gs:272-363` | The import read and appended rows without the document lock, so two people importing at once could write the same rows | Runs under the document lock |
| N10 | Review of our own code | The daily reminder trigger ran at 7 a.m. in the script's time zone, and it was looked up with `getUserTriggers(spreadsheet)`, which may not list time-based triggers (risking duplicates) | `inTimezone(spreadsheet time zone)` and `getProjectTriggers()` filtered by handler, so there is one per user and spreadsheet |
| N11 | `sidebar.html` (ours) | Static text at 10 px and three unlabelled controls (file input, sheet menu, stage filter), found by the owner's `ux` checker | 11 px and `aria-label`s |
| N12 | `Code.gs` (ours) | `getSettings` was never called (dead code, found by `dead.js`) | Removed |

## Features ported from our review

Everything below is new relative to the owner's version and works together with the Gmail import: add and edit contacts with validation and duplicate checks; CSV, pasted-text and sheet import with column matching and preview; single follow-ups and mail merge with `MailApp`, quota checks, per-day de-duplication and the Email Log; merge fields with fallbacks, a preview and saving the email as a template; Settings (name, company, currency); reminders with a daily email; the board with stage counts and values; non-destructive setup; a setup banner in the sidebar; a 300 px sidebar. Details of each are in the unit test list above.

## What of the owner's was changed or removed

- The "Setup erases and refills the sheets" flow and its confirmation helpers (`confirmDestructiveSetup_`, `getUiSafe_`), replaced by a setup that never erases (finding 1).
- The sample contacts, sample pipeline cards and the `{{PRODUCT_SERVICE}}` / `{{PROJECT_NAME}}` placeholder text (findings 3 and 7).
- `GmailApp.sendEmail` as the sender (finding 8). The owner's `generateContactId`, `buildContactRow_`, `updateLastContactDate`, `personalizeContent` and `getPipelineStats`/`getEmailTemplates` shapes were replaced by equivalents that work with the rebuilt sheets; `parseSender_`, `companyFromEmail_`, `importGmailThreadsFromMenu`, `importGmailThreads` and the never-reused ID counter were kept (corrected where noted above).
- Nothing the owner built was removed because it was broken beyond repair.

## Scopes and the Gmail import

`GmailApp` can read labels and threads only with the full-Gmail scope `https://mail.google.com/`, which Google classes as restricted: a public Marketplace listing needs Google's verification and an annual third-party security assessment. The owner chose the Gmail import as a core feature of "a CRM in your inbox", so the scope is kept and documented (README, `marketplace.json`) instead of removing the feature. Sending stays on `MailApp` with `script.send_mail`. `npm run check` therefore reports 0 errors and one warning, `SCOPE_RESTRICTED`, on purpose; if the import is ever dropped, remove `https://mail.google.com/` and the warning disappears.

## Results of the checkers

- `npm run check` (ours): 0 errors, 1 warning (`SCOPE_RESTRICTED`, explained above). The warnings the owner's version had (`MANIFEST_SCOPE_MISSING`, two `MANIFEST_SCOPE_EXTRA`) are gone.
- The owner's checkers (`/home/user/gsheet/tools`, run on the final `src/` in a scratch layout): `wiring`, `smoke`, `xss`, `honesty`, `callgraph`, `apisig`, `run`, `idtest` (2 generators unique), `formula`, `injection`, `silent` (3 of 3 menu items give feedback), `stub`, `tz`, `locale`, `blast` and the checkers that found nothing to exercise (`crud`, `undo`, `finance`, `logic`, `preview`) report no findings. `ux` reported a 10 px label and three unlabelled controls (fixed, N11) and `dead` reported `getSettings` (removed, N12).
- **Disagreement:** their `scopes.js` reports `MISSING gmail.send (needed for GmailApp)` and `EXCESS https://mail.google.com/`. It is wrong on two counts: its rule for `GmailApp` accepts `gmail.send`, which cannot authorize `getUserLabelByName`/`getThreads` (the Apps Script reference lists `https://mail.google.com/` for `GmailApp`), and the accepted scope is built as `S + 'mail.google.com/'`, which produces `https://www.googleapis.com/auth/mail.google.com/`, a URL that is not a scope, so the real full-Gmail scope can never match. `script.send_mail` for `MailApp` is accepted by both checkers.

## Known limitations

- The tests run against a mock of Apps Script; email delivery, the daily trigger and **the Gmail import were exercised through the mock only** (a fake mailbox replaces the mock's `GmailApp`, which has no mailbox: `getUserLabelByName` always returns `null` and `getThreads`/`getMessagesForThreads` do not exist). The Gmail import has never run against a real mailbox: use the checklist below.
- The Gmail import adds only people who wrote to you; threads in which only you wrote add nobody. It reads the 500 most recent labelled threads (or fewer if 4 minutes pass); to reach older ones, remove the label from threads already imported.
- The Gmail import needs the restricted scope `https://mail.google.com/` (see above).
- Emails are plain text. Mail merges send at most 100 emails per run and stop at the daily email quota of your account; run them again to continue. Contacts who already received an email with the same subject today are skipped.
- The pipeline stages are fixed (Lead, Contacted, Proposal Sent, Negotiating, Closed Won, Closed Lost). Stages typed into the sheet that MailMingle does not know are shown on the contact but not on the board.
- The Sales Pipeline sheet is rebuilt by MailMingle; anything typed into it is overwritten.
- The daily reminder email is sent around 7 a.m. in the spreadsheet's time zone (Apps Script picks the exact time within the hour) to the person who turned it on.

**Fixed during the final review:** removing the daily reminder trigger deleted this user's reminder triggers in every spreadsheet (`getProjectTriggers()` filtered only by handler name). The trigger ID is now saved per user and spreadsheet, and only that trigger (or a legacy one listed for this spreadsheet by `getUserTriggers`) is removed.

## Manual checklist in Google Sheets

1. Install the test deployment and open a spreadsheet: **Extensions > MailMingle** shows seven items including **Import Gmail Threads**. The first use asks for the Gmail permission (warning screen "Google hasn't verified this app" for an unverified test deployment is expected).
2. Run **Setup CRM System** twice: the second run reports that nothing changed and keeps your data. Type a note into a contact and a formula into a spare column of CRM Contacts first; both must survive, along with a stage change and a sent follow-up (`LIVE_TEST_FINDINGS.md`: formulas must not be flattened by an unrelated edit).
3. **Gmail import (never run live before):** in Gmail create the label `CRM` and apply it to 3 threads: one where someone wrote to you twice, one from a person whose display name contains a double quote, one from a free-mail address. Run **Import Gmail Threads**, answer Yes: the three senders appear in CRM Contacts as Lead with Lead Source "Gmail", the latest message's date, the subject and a Thread ID; the message reports the counts. Run it again: 0 new, 3 already in the CRM. Run it with no `CRM` label (rename it): a friendly error, no sheets changed. Confirm your own address and alias are not imported.
4. Formula injection (`LIVE_TEST_FINDINGS.md`, "Confirmed against the real Google runtime"): have a test account send you a mail whose display name is `=1+1` or `=HYPERLINK("https://example.com","x")`, label it, import: the Name cell shows the text, not `2` or a link.
5. Set the spreadsheet's time zone (File > Settings) to a zone other than UTC, import a thread whose latest message is near midnight in that zone, and check the Last Contact Date is the local day.
6. Import a Google Contacts CSV (Export > Google CSV) with the **Import Contacts** menu item: columns are matched, existing contacts are skipped.
7. Set your name in Settings, send a follow-up to yourself from a template after editing the text: the email arrives with your edits and your name as sender.
8. Put two test contacts (your own addresses) in a stage and send a mail merge: each gets a personalized email; send again and both are skipped.
9. Add a reminder for today and turn on the daily email: Extensions > Apps Script > Triggers shows one daily trigger (time zone = the spreadsheet's); the next morning's email lists the reminder. Turn it off: the trigger disappears.
10. Move a contact to another stage and check the Sales Pipeline sheet and the Pipeline tab figures. Click every menu item: each shows a message or opens the sidebar (`silent.js` finding).
