# MailMingle

**Author:** [Isreal Oyarinde](https://github.com/Primus-Izzy)

A simple CRM in Google Sheets: keep your contacts and sales pipeline in a spreadsheet, import contacts from Gmail threads you label or from CSV, and send personalized follow-up emails and mail merges from your own account.

Repository: https://github.com/Primus-Izzy/MailMingle · Website: https://primus-izzy.github.io/MailMingle/

## Features

- **Contacts**: a **CRM Contacts** sheet with name, email, company, phone, pipeline stage, deal value, lead source, next action, notes, last contact date, last email subject and, for contacts imported from Gmail, the Gmail thread ID. Add and edit contacts in the sidebar, search them, filter by stage and change a contact's stage from the list. Emails are checked, duplicates are refused, every contact gets a unique ID (`CON000001`, never reused, even after a contact is deleted), and text such as phone numbers (`+1 555 0100`) is stored exactly as typed.
- **Import from Gmail**: label the conversations you care about "CRM" in Gmail, then choose **Extensions > MailMingle > Import Gmail Threads** (or **Import Contacts > Gmail threads with a label** in the sidebar). The people who wrote to you in those threads are added as new contacts in the Lead stage, with their name, address, a company guess from their domain (blank for Gmail, Outlook and other free mail hosts), the date and subject of their latest message and the thread ID. Each sender is added once, your own addresses and aliases are skipped, contacts already in the CRM are never changed, and the most recent 500 labelled threads are read. This is the only feature that reads your mailbox, and it runs only when you start it.
- **Import contacts**: from a CSV file, pasted CSV text or another sheet of the spreadsheet. MailMingle recognises common column names (including Google Contacts' "Google CSV" export and Outlook exports), lets you change how columns are matched, shows the first contacts and how many are new, already in your CRM or have problems (with row numbers), and skips contacts whose email you already have. Comma, semicolon and tab separators and quoted fields are handled.
- **Pipeline**: stages Lead, Contacted, Proposal Sent, Negotiating, Closed Won and Closed Lost. The sidebar shows the number of contacts and value per stage, the open pipeline value (open deals only) and the won value; the **Sales Pipeline** sheet shows a board with one column per stage, rebuilt whenever contacts change.
- **Follow-up emails**: write an email or start from a template, preview it as the contact will receive it, and send it from your account. Merge fields `{{FIRST_NAME}}`, `{{LAST_NAME}}`, `{{CONTACT_NAME}}`, `{{COMPANY_NAME}}`, `{{EMAIL}}`, `{{PHONE}}`, `{{STAGE}}`, `{{DEAL_VALUE}}`, `{{NEXT_ACTION}}`, `{{LEAD_SOURCE}}`, `{{YOUR_NAME}}` and `{{YOUR_COMPANY}}` are filled in; add a fallback for empty values with a bar: `{{FIRST_NAME|there}}`. Unknown merge fields are refused instead of being sent as typed.
- **Mail merge**: send the same email, personalized for each contact, to everyone in a stage (or all contacts). The preview shows how many contacts will get it, which are skipped for a missing or invalid address, and how many emails your daily quota allows. Each address gets the email once; contacts who already received an email with that subject today are skipped, so you can run it again to continue after reaching the quota or the limit of 100 emails per run.
- **Templates**: an **Email Templates** sheet with three starter templates; edit them in the sheet or save the email you are writing as a template.
- **Email log**: every email sent (or failed, with the reason) is recorded in an **Email Log** sheet, and the contact's last contact date and subject are updated.
- **Reminders**: plan follow-ups for a contact and date in a **Follow-up Reminders** sheet; the sidebar lists them soonest first with overdue and due-today flags, and **Done** completes them. Optionally get a daily email listing the reminders that are due.
- **Settings**: your name (sender name and `{{YOUR_NAME}}`), your company (`{{YOUR_COMPANY}}`) and the currency.

The Gmail import is the only feature that needs the restricted Gmail permission (see Permissions). Contacts can also be brought in without Gmail: export them from Google Contacts (Export > Google CSV) and use **Import Contacts**.

## Install

**Google Workspace Marketplace:** coming soon.

### Try it from source

**(a) Without any tools**

1. Create a new Google Sheets spreadsheet.
2. Open **Extensions > Apps Script**.
3. In **Project Settings** (gear icon), tick **Show "appsscript.json" manifest file in editor**.
4. For each file in [`src/`](src/), create a file with the same name in the editor (script files for `.gs`, HTML files for `.html`) and paste its contents. Replace the contents of `appsscript.json` with [`src/appsscript.json`](src/appsscript.json). The files are `Code.gs`, `sidebar.html` and `appsscript.json` (the HTML file name is lower case).
5. Name the project **MailMingle** (click "Untitled project" at the top), save, then reload the spreadsheet. The menu appears under **Extensions > MailMingle** (a script pasted into a spreadsheet shows its menu under the project's name).

**(b) With clasp**

1. Turn on the Apps Script API at https://script.google.com/home/usersettings (once).
2. In this folder run:
   ```bash
   npm install
   npm run deploy -- login
   npm run deploy -- setup
   npm run deploy -- push
   ```
3. In the Apps Script editor (`npm run deploy -- open`), choose **Deploy > Test deployments > Install**, then open any spreadsheet and use **Extensions > MailMingle**.

## Usage

1. **Extensions > MailMingle > Setup CRM System** creates the CRM Contacts, Email Templates, Follow-up Reminders and Sales Pipeline sheets. Sheets that already exist are kept as they are, so running it again is safe. (The sidebar offers the same button when MailMingle is not set up yet.)
2. Open **Extensions > MailMingle > Open MailMingle**, go to **Settings** and enter your name (and company). Templates sign with `{{YOUR_NAME}}`, and MailMingle will not send an email that needs it until it is set.
3. **Extensions > MailMingle > Import Gmail Threads**: in Gmail, create a label named `CRM` and put it on the conversations whose senders should become contacts; then run the menu item and confirm. MailMingle reports how many new contacts were added and how many senders were already in the CRM.
   Or **Extensions > MailMingle > Import Contacts**: choose a CSV file, paste CSV text or pick another sheet, click **Preview**, check the column matching and the first contacts, then click **Import**. Or add contacts one by one with **+ Add contact**.
4. In the **Contacts** tab, click a contact's name to edit it, or change its stage with the menu under it.
5. **Extensions > MailMingle > Send Follow-up** opens the **Email** tab. Choose one contact or **Every contact in a stage (mail merge)**, pick a template or write your own subject and message, click **Preview**, then **Send**. Results are listed in the Email Log sheet.
6. In the **Reminders** tab, add a reminder (optionally for a contact), mark reminders **Done**, and turn on **Email me due reminders each morning** if you want a daily email of the ones that are due.
7. The **Pipeline** tab shows the figures per stage; click a stage to see its contacts. **Extensions > MailMingle > Update Pipeline Board** rebuilds the Sales Pipeline sheet (it is also updated automatically when contacts change; do not type into it).

Emails count against your account's daily Apps Script email quota (about 100 recipients a day for consumer Gmail accounts, more for Google Workspace). The daily reminder email is sent by a trigger that belongs to the person who turned it on.

## Permissions

| Scope | Why |
|---|---|
| `https://www.googleapis.com/auth/spreadsheets.currentonly` | Read and write the CRM Contacts, Sales Pipeline, Email Templates, Follow-up Reminders and Email Log sheets of the spreadsheet where you use the add-on, and read another sheet of it when you import contacts from that sheet. No other spreadsheet is accessed. |
| `https://www.googleapis.com/auth/script.container.ui` | Show the MailMingle menu, sidebar and dialogs inside Google Sheets. |
| `https://mail.google.com/` | **Restricted scope.** Needed only by **Import Gmail Threads**, which finds the Gmail label `CRM` and reads the sender, date and subject of the messages in its threads (Apps Script's `GmailApp` can read labels and threads only with this full-Gmail scope). MailMingle never sends, deletes, labels or changes mail with it. A public Marketplace listing with this scope needs Google's verification and an annual third-party security assessment. |
| `https://www.googleapis.com/auth/script.send_mail` | Send the follow-up emails you write to your contacts, and the daily reminder email to you, from your account (with `MailApp`). |
| `https://www.googleapis.com/auth/script.scriptapp` | Create and remove the daily trigger that sends the reminder email while you have it turned on. |
| `https://www.googleapis.com/auth/userinfo.email` | Send the daily reminder email to your own address. |

## Privacy

Your data stays in your Google account: contacts, templates, reminders and the email log are stored in your spreadsheet, and settings in the spreadsheet's document properties. CSV files you import are read in your browser and sent only to the add-on's own Apps Script code, which writes the contacts into your spreadsheet. Emails are sent through Google's Apps Script mail service from your account, only to the contacts you choose (and the daily reminder email only to you). MailMingle reads your Gmail only when you run **Import Gmail Threads**, and then only the threads with your `CRM` label: it copies the sender's name and address, the date of the latest message, the thread subject and the thread ID into your spreadsheet and keeps nothing else. It calls no external services, loads no third-party scripts, fonts or trackers, and collects no analytics.

## Development

```bash
npm install
npm test          # static checks, runtime smoke tests and unit tests (node:test)
npm run test:ui   # renders the sidebar in headless Chromium (needs: npx playwright install chromium)
npm run check     # readable static-check report
```

Layout:

- `src/`: the add-on (Apps Script server code `Code.gs`, `sidebar.html`, `appsscript.json`)
- `test/`: unit tests (`mailmingle.test.mjs`) and the generic static and smoke tests
- `test-ui/`: browser tests: the generic page test and `mailmingle-flows.test.mjs`, which drives setup, import, contacts, follow-ups, mail merge, templates, reminders and the pipeline with realistic data
- `tools/`: the Apps Script mock runtime, static checker, browser harness and clasp deploy helper
- `specs/`: original design documents (some ideas there are not implemented; the features above describe what the add-on does)

See [TESTING.md](TESTING.md) for the test report and [CHANGELOG.md](CHANGELOG.md) for changes.

## Contributing

Issues and pull requests are welcome on GitHub: https://github.com/Primus-Izzy/MailMingle. Please run `npm test` and `npm run test:ui` before opening a pull request.

## License

MIT, see [LICENSE](LICENSE).
