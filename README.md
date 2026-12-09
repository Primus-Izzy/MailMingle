# MailMingle

**Author:** [Isreal Oyarinde](https://github.com/Primus-Izzy)

A simple CRM in Google Sheets: keep your contacts and sales pipeline in a spreadsheet, import contacts from a CSV file (such as a Google Contacts export), and send personalized follow-up emails and mail merges from your own account.

Repository: https://github.com/Primus-Izzy/MailMingle · Website: https://primus-izzy.github.io/MailMingle/

## Features

- **Contacts**: a **CRM Contacts** sheet with name, email, company, phone, pipeline stage, deal value, lead source, next action, notes, last contact date, last email subject (and a Thread ID column kept for sheets made by older versions). Add and edit contacts in the sidebar, search them, filter by stage and change a contact's stage from the list. Emails are checked, duplicates are refused, every contact gets a unique ID (`CON000001`, never reused, even after a contact is deleted), and text such as phone numbers (`+1 555 0100`) is stored exactly as typed.
- **Import contacts**: from a CSV file, pasted CSV text or another sheet of the spreadsheet. MailMingle recognises common column names (including Google Contacts' "Google CSV" export and Outlook exports), lets you change how columns are matched, shows the first contacts and how many are new, already in your CRM or have problems (with row numbers), and skips contacts whose email you already have. Comma, semicolon and tab separators and quoted fields are handled.
- **Pipeline**: stages Lead, Contacted, Proposal Sent, Negotiating, Closed Won and Closed Lost. The sidebar shows the number of contacts and value per stage, the open pipeline value (open deals only) and the won value; the **Sales Pipeline** sheet shows a board with one column per stage, rebuilt whenever contacts change.
- **Follow-up emails**: write an email or start from a template, preview it as the contact will receive it, and send it from your account. Merge fields `{{FIRST_NAME}}`, `{{LAST_NAME}}`, `{{CONTACT_NAME}}`, `{{COMPANY_NAME}}`, `{{EMAIL}}`, `{{PHONE}}`, `{{STAGE}}`, `{{DEAL_VALUE}}`, `{{NEXT_ACTION}}`, `{{LEAD_SOURCE}}`, `{{YOUR_NAME}}` and `{{YOUR_COMPANY}}` are filled in; add a fallback for empty values with a bar: `{{FIRST_NAME|there}}`. Unknown merge fields are refused instead of being sent as typed.
- **Mail merge**: send the same email, personalized for each contact, to everyone in a stage (or all contacts). The preview shows how many contacts will get it, which are skipped for a missing or invalid address, and how many emails your daily quota allows. Each address gets the email once; contacts who already received an email with that subject today are skipped, so you can run it again to continue after reaching the quota or the limit of 100 emails per run.
- **Templates**: an **Email Templates** sheet with three starter templates; edit them in the sheet or save the email you are writing as a template.
- **Email log**: every email sent (or failed, with the reason) is recorded in an **Email Log** sheet, and the contact's last contact date and subject are updated.
- **Reminders**: plan follow-ups for a contact and date in a **Follow-up Reminders** sheet; the sidebar lists them soonest first with overdue and due-today flags, and **Done** completes them. Optionally get a daily email listing the reminders that are due.
- **Settings**: your name (sender name and `{{YOUR_NAME}}`), your company (`{{YOUR_COMPANY}}`) and the currency.

MailMingle does not read your Gmail mailbox. To bring your Gmail contacts in, export them from Google Contacts (contacts.google.com: **Export > Google CSV**) and use **Import Contacts**. Version 1.2.0 removed the earlier "Import Gmail Threads" feature so that the add-on no longer needs full Gmail access.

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
3. Bring in contacts. To import your Gmail contacts, open Google Contacts (contacts.google.com), choose **Export > Google CSV**, and save the file.
   Then **Extensions > MailMingle > Import Contacts**: choose the CSV file, paste CSV text or pick another sheet, click **Preview**, check the column matching and the first contacts, then click **Import**. Or add contacts one by one with **+ Add contact**.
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
| `https://www.googleapis.com/auth/script.send_mail` | Send the follow-up emails you write to your contacts, and the daily reminder email to you, from your account (with `MailApp`). |
| `https://www.googleapis.com/auth/script.scriptapp` | Create and remove the daily trigger that sends the reminder email while you have it turned on. |
| `https://www.googleapis.com/auth/userinfo.email` | Send the daily reminder email to your own address. |

## Privacy

Your data stays in your Google account: contacts, templates, reminders and the email log are stored in your spreadsheet, and settings in the spreadsheet's document properties. CSV files you import are read in your browser and sent only to the add-on's own Apps Script code, which writes the contacts into your spreadsheet. Emails are sent through Google's Apps Script mail service from your account, only to the contacts you choose (and the daily reminder email only to you). MailMingle never reads your Gmail mailbox. It calls no external services, loads no third-party scripts, fonts or trackers, and collects no analytics.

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
