# Publishing MailMingle on the Google Workspace Marketplace

This guide takes MailMingle from this repository to a public listing on the
[Google Workspace Marketplace](https://workspace.google.com/marketplace). Steps 1 to 3 are done once
per Google account; the rest once per add-on. Google's reference:
[Publish an add-on](https://developers.google.com/workspace/add-ons/how-tos/publish-add-on-overview),
[Configure the Marketplace SDK](https://developers.google.com/workspace/marketplace/enable-configure-sdk),
[Create a store listing](https://developers.google.com/workspace/marketplace/create-listing).

**OAuth verification needed:** yes, sensitive-scope verification (free; Google asks for a demo video and it typically takes up to about 10 days).
Check the classification Google shows for each scope on the consent screen's Data Access page; it is authoritative.

## 1. Prepare your computer (once)

1. Install [Node.js](https://nodejs.org) 22 or later and [Git](https://git-scm.com).
2. Turn on the Apps Script API for your Google account: <https://script.google.com/home/usersettings>.
3. In this folder: `npm install`, then `npm run deploy -- login` (opens a browser to sign in).

## 2. Website and domain (once for all add-ons)

The listing needs a homepage, privacy policy, terms of service and support URL. They are already
written for MailMingle and served by GitHub Pages:

| Page | URL |
|---|---|
| Homepage | https://primus-izzy.github.io/MailMingle/ |
| Privacy policy | https://primus-izzy.github.io/MailMingle/privacy.html |
| Terms of service | https://primus-izzy.github.io/MailMingle/terms.html |
| Support | https://github.com/Primus-Izzy/MailMingle/issues |

They are published from the `Primus-Izzy.github.io` repository (Settings > Pages > Deploy from
branch `main`, folder `/`). For the OAuth consent screen, Google must see that you own the domain:
in [Google Search Console](https://search.google.com/search-console) add the URL-prefix property
`https://primus-izzy.github.io/`, choose *HTML file* verification, and put the downloaded file in `publish/site-extra/` of
the GSheet-Addons repository (the website is rebuilt from that repository each time it is published,
so a file committed straight to `Primus-Izzy.github.io` would be removed). Once the website has been
published again with the file, press Verify. One verification covers all add-ons.

## 3. Create the Apps Script project

```bash
npm run deploy -- setup
npm run deploy -- push
```

`setup` creates a standalone Apps Script project called "MailMingle" and writes `.clasp.json`
(keep it; it is ignored by git). To try the add-on before publishing: `npm run deploy -- open`, then
in the Apps Script editor **Deploy > Test deployments > Install**, open any spreadsheet and use
**Extensions > MailMingle**.

## 4. Google Cloud project

1. In the [Google Cloud console](https://console.cloud.google.com/projectcreate) create a project
   named `mailmingle`. Note its **project number** (Dashboard).
   Publishing needs this *standard* project; the default one Apps Script creates cannot be used.
2. In the Apps Script editor: **Project Settings > Google Cloud Platform (GCP) Project > Change
   project**, paste the project number, and confirm.

## 5. OAuth consent screen (Google Auth Platform)

In the Cloud console open **Google Auth Platform** (formerly *OAuth consent screen*):

- **Branding**: App name `MailMingle` (50 characters max, must not contain "Google"); user support
  email; app logo `docs/assets/logo-120.png`; app homepage, privacy policy and terms links from the
  table above; authorized domain `primus-izzy.github.io`; developer contact email.
- **Audience**: User type **External**, then **Publish app** so the status is *In production* (an app
  left in *Testing* or set to *Internal* is a common rejection reason).
- **Data access**: add exactly these scopes (the same list as `src/appsscript.json`):

| Scope | What users see | Justification to paste |
|---|---|---|
| `https://www.googleapis.com/auth/spreadsheets.currentonly` | View and manage the spreadsheet you use the add-on in | Reads and writes the MailMingle sheets (contacts, pipeline board, templates, reminders, email log) of the spreadsheet where the add-on is used, and reads another sheet of it when the user imports contacts from that sheet. No other spreadsheet is accessed. |
| `https://www.googleapis.com/auth/script.container.ui` | Display and run third-party web content in prompts and sidebars inside Google applications | Shows the MailMingle menu, sidebar and dialogs inside Google Sheets. |
| `https://www.googleapis.com/auth/script.send_mail` | Send email as you | Sends the follow-up emails the user writes to the contacts the user chooses, and the daily reminder email to the user, from the user's account with MailApp. |
| `https://www.googleapis.com/auth/script.scriptapp` | Allow the add-on to run when you are not present (triggers) | Creates and removes the daily trigger that sends the reminder email while the user has it turned on. |
| `https://www.googleapis.com/auth/userinfo.email` | See your primary Google Account email address | Sends the daily reminder email to the user's own address. |

- **Verification**: submit the app for verification. Record a short screen video (unlisted YouTube
  link) that shows installing MailMingle, the consent screen with the scopes above, and each feature
  that uses them.
  You can configure the Marketplace listing while verification is pending, but cannot publish until
  it is approved.

## 6. Google Workspace Marketplace SDK

1. **APIs & Services > Library**: enable **Google Workspace Marketplace SDK**.
2. Create a version to publish:
   ```bash
   npm run deploy -- release "MailMingle 1.2.0"
   ```
   It prints the **Script ID** and **version number**.
3. Marketplace SDK > **App Configuration**:
   - App visibility: **Public**. This choice is permanent.
   - Installation settings: Individual + Admin install.
   - App integration: **Google Workspace add-on > Editor add-on > Sheets add-on**: enter the Script
     ID and the version number.
   - OAuth scopes: the same scopes as in step 5.
   - Developer information: name, website `https://primus-izzy.github.io/MailMingle/`, email.
4. Marketplace SDK > **Store Listing**:

| Field | Value |
|---|---|
| App name | MailMingle |
| Short description (200 characters max) | Keep contacts and a sales pipeline in a spreadsheet, import contacts from a CSV file (such as a Google Contacts export) or a sheet, and send personalized follow-ups with reminders. |
| Detailed description | the `description` text in `marketplace.json` (copy below) |
| Category | Sales & CRM |
| Application icon 128x128 | `docs/assets/icon-128.png` |
| Application icon 32x32 | `docs/assets/icon-32.png` |
| Card banner 220x140 | `docs/assets/banner-220x140.png` |
| Screenshots (1280x800) | `docs/assets/screenshot-1.png`; add real screenshots from your own spreadsheets too |
| Terms of service URL | https://primus-izzy.github.io/MailMingle/terms.html |
| Privacy policy URL | https://primus-izzy.github.io/MailMingle/privacy.html |
| Support URL | https://github.com/Primus-Izzy/MailMingle/issues |

Detailed description to paste:

```text
MailMingle is a simple CRM that lives in a Google Sheets spreadsheet. Setup creates sheets for your contacts, a sales pipeline board, email templates and follow-up reminders, and never touches sheets that already exist.

Bring in your contacts from a CSV file: in Google Contacts choose Export > Google CSV and import it, or import any other CSV file (for example an Outlook export), pasted text or another sheet. MailMingle matches the columns, shows a preview with the number of new contacts, and skips contacts you already have and rows with invalid addresses. Add and edit contacts in the sidebar and move them through the stages from Lead to Closed Won or Closed Lost; the pipeline board and figures update as you go.

Write follow-up emails or start from a template, with merge fields such as {{FIRST_NAME}} or {{COMPANY_NAME}} and fallbacks like {{FIRST_NAME|there}}. Preview the email as the contact will see it, then send it to one contact or as a mail merge to everyone in a stage. MailMingle skips missing or invalid addresses, respects your daily email quota and never sends the same email twice to one address in a day. Every email is recorded in an Email Log sheet.

Plan follow-ups with reminders, see what is due or overdue in the sidebar, and optionally get a daily email listing them.

Your data stays in your spreadsheet. MailMingle never reads your Gmail mailbox, sends email only to the contacts you choose, and calls no outside services.

Features:
- Contacts sheet with validation, duplicate detection and unique IDs that are never reused
- Import contacts from CSV files (including the Google Contacts export), pasted text or another sheet, with column matching and preview
- Sales pipeline with stage figures and a board sheet
- Follow-up emails with templates, merge fields, fallbacks and a preview
- Mail merge to every contact in a stage, with quota and address checks
- Email Log of every email sent or failed
- Reminders with overdue flags and an optional daily email
- Settings for your name, company and currency

How to use:
1. Open a spreadsheet and choose Extensions > MailMingle > Setup CRM System.
2. Open MailMingle, go to Settings and enter your name and company.
3. In Google Contacts choose Export > Google CSV, then in Sheets choose Extensions > MailMingle > Import Contacts to import that file (or another CSV file or sheet), or add contacts in the Contacts tab.
4. Use Send Follow-up to email one contact or every contact in a stage: pick a template, preview, then send.
5. Add reminders in the Reminders tab and check the pipeline figures in the Pipeline tab.

MailMingle is free and open source: https://github.com/Primus-Izzy/MailMingle
```

5. Press **Publish**. Google reviews the listing (and the OAuth verification if needed) and emails
   you the result.

## 7. Releasing updates

```bash
npm test && npm run test:ui
npm run deploy -- release "What changed"
```

Then change the version number on the Marketplace SDK **App Configuration** page and save. Do not
create a new *deployment* for updates; editor add-ons are published by version number.
