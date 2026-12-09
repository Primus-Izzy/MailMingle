# Changelog

## 1.2.0 - 2026-12-09

### Removed

- **Import Gmail Threads** (the menu item, the "Gmail threads with a label" choice in the sidebar's Import panel and everything behind them). MailMingle no longer reads your Gmail, so it no longer asks for full access to your Gmail account (`https://mail.google.com/`). Contacts you already imported keep working and stay in your sheet.

### Changed

- To bring your Gmail contacts in, open Google Contacts (contacts.google.com), choose Export > Google CSV and use Import Contacts with that file. The Help dialog, the setup message, the Import panel, the README and the Marketplace listing say so.
- The add-on now asks only for permissions it needs to work with your spreadsheet and send your follow-up emails and reminders.
- Settings or properties the old Gmail import left behind (such as the label name) are ignored; nothing is deleted.
- The Thread ID column stays in the contacts sheet so existing data is kept, but nothing fills it any more.

## 1.1.0 - 2026-12-08

### Fixed

- **Setup CRM System** cleared the CRM Contacts, Sales Pipeline, Email Templates and Follow-up Reminders sheets every time it ran (also from the sidebar's "Setup CRM" button, without asking), deleting all contacts, templates and reminders. Setup now only creates missing sheets.
- The Contacts tab, the contact list of the follow-up form and the template list never loaded once a contact or template existed: their date cells made `google.script.run` deliver `null`.
- Emails sent from a template ignored the edited message (the stored template text was sent), and the subject could not be changed.
- `{{YOUR_NAME}}` was sent as the words "Your Name", `{{PRODUCT_SERVICE}}` as "our services" and `{{PROJECT_NAME}}` as "your project"; the sample subject "Thank you for your interest in {{COMPANY_NAME}}" named the client's own company. Unknown placeholders were sent as typed.
- Contact and reminder IDs were the last six digits of the time, so they repeated every 16.7 minutes (and contacts created together got the same ID). IDs (`CON000001`, `REM000001`) now come from a counter that is never reused, even after rows are deleted.
- Pipeline value included won and lost deals.
- The Sales Pipeline board only cleared ten rows: with more contacts in a stage, old cards stayed and mixed with new ones. "Pipeline Updated" was shown even when nothing was updated.
- Opening the sidebar before setup showed blocking "Error: Contacts sheet not found" pop-ups; template and statistics errors were only written to the console.
- The Send Follow-up menu item only showed a message pointing to the sidebar.
- `createAddonMenu('MailMingle')` passed an argument the method does not take.
- Contact names, companies and emails were inserted into the sidebar without escaping (and the contact ID was pasted into inline JavaScript).
- Tab switching relied on the global `event` object.
- Amounts always showed `$`.
- Reminder dates were read in UTC.
- **Import Gmail Threads** was simulated (a made-up contact "Mike Wilson"). It now reads the threads labelled `CRM` for real: each sender is added once with the latest message's date, subject and thread ID, your own addresses and aliases are skipped, existing contacts are never changed, names with quotes are read correctly, names and subjects that look like formulas are stored as text, up to 500 threads are read in pages and the result says when it stopped early, and the import runs under the document lock.

### Added

- Import contacts from labelled Gmail threads (menu **Import Gmail Threads** and the sidebar's Import panel) and from a CSV file, pasted CSV text or another sheet: automatic column matching (including Google Contacts and Outlook exports) that you can change, a preview with counts of new, existing and invalid contacts, duplicate and address checks with row numbers.
- Add and edit contacts in the sidebar, with search and a stage filter.
- Mail merge: send a personalized email to every contact in a stage (or all), with a preview of the recipients, skipped addresses and remaining quota; one email per address, at most 100 per run, resumable without sending anyone the same email twice in a day.
- Merge fields `{{FIRST_NAME}}`, `{{LAST_NAME}}`, `{{STAGE}}`, `{{DEAL_VALUE}}`, `{{NEXT_ACTION}}`, `{{LEAD_SOURCE}}`, `{{YOUR_COMPANY}}`, fallbacks such as `{{FIRST_NAME|there}}`, and a preview of the email as the contact will receive it.
- Save the email you are writing as a template.
- Email Log sheet recording every email sent or failed; contacts get their last contact date and subject.
- Reminders in the sidebar (add, list with overdue and due-today flags, done) and an optional daily email of due reminders.
- Settings: your name (sender name and `{{YOUR_NAME}}`), company and currency.
- A Thread ID column (filled by the Gmail import) in the contacts sheet, as in version 1.0.
- An `appsscript.json` manifest with exactly the scopes the code uses and the time zone `Etc/UTC`; every date is formatted in the spreadsheet's time zone.
- Unit tests (`test/mailmingle.test.mjs`), a browser test of the main flows (`test-ui/mailmingle-flows.test.mjs`), README, test report and Marketplace listing data.

### Changed

- Emails are sent with `MailApp` (scope `script.send_mail`) instead of `GmailApp`. The sender name is your name instead of "CRM Follow-up".
- The add-on now requests the restricted scope `https://mail.google.com/`, needed only by Import Gmail Threads (`GmailApp` reads labels and threads only with it). A public Marketplace listing therefore needs Google's verification and security assessment.
- The daily reminder trigger runs at 7 a.m. in the spreadsheet's time zone and is looked up with `getProjectTriggers()`, so there is only one per user and spreadsheet.
- New contact IDs are sequential (`CON000001`); existing IDs are kept, and contacts typed into the sheet without an ID get one.
- The Sales Pipeline board shows each stage's count and value and is rebuilt in one write whenever contacts change; the Pipeline Stage column offers the stages as a dropdown.
- Setup adds three starter templates that only use merge fields MailMingle fills in, and no sample contacts.
- The sidebar fits the 300 px sidebar width and shows messages in a bar instead of pop-ups.
- Changes are protected with a document lock; rows are written in batches.
- Internal helper functions are private (not callable from the browser).

### Removed

- The sample contacts (John Smith, Jane Doe) and the sample pipeline cards (including "Bob Johnson", who was not a contact) that setup wrote, and the "erase and refill" setup with its confirmation dialog.
- The `{{PRODUCT_SERVICE}}` and `{{PROJECT_NAME}}` placeholders, which were replaced by the fixed words "our services" and "your project" (templates that still use them must be edited before sending; the message says which field).

## 1.0.0

- Original release.
