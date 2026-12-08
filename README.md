# MailMingle

**Author:** [Isreal Oyarinde](https://github.com/Primus-Izzy)

## 1. Summary

This Google Sheets add-on provides a simple, yet effective, Customer Relationship Management (CRM) solution for small businesses and individuals who manage their client interactions primarily through Gmail. The add-on allows users to easily import contacts and conversations from Gmail into a Google Sheet, track the status of each interaction, and manage their sales pipeline without leaving the Google Workspace ecosystem.

## 1a. Current implementation status

Sections 2 onward describe the intended product. This is what the code in this folder actually does today.

**Working**

*   **Gmail import is real.** `importGmailThreads` looks up the Gmail label named `CRM`, reads up to 100 labelled threads, extracts each sender's display name and address from the real `From` headers, skips your own address and anyone already in the sheet, and appends the new contacts in a single write. Nothing is invented: if the label does not exist, or no threads carry it, the add-on says so and adds nothing. Company is inferred from the sender's domain (blank for free mail hosts); phone, deal value and notes are left empty rather than filled with placeholder data.
*   Contact list, pipeline stage updates, email templates, and follow-up sending via `GmailApp`.

**Not implemented**

*   Drag-and-drop Kanban pipeline — the `Sales Pipeline` sheet is a static snapshot, and stages are changed from the contact list.
*   Reminder email notifications: reminders are stored in the `Follow-up Reminders` sheet but nothing sends them.

**Scopes** (`appsscript.json`): `spreadsheets.currentonly`, `script.container.ui`, `gmail.send` (follow-ups), `gmail.readonly` (thread import), `userinfo.email` (so the import can skip your own messages).

## 2. Core Features

*   **Gmail Import:**
    *   Import email threads from Gmail into a Google Sheet based on a specific Gmail label (e.g., "CRM").
    *   Automatically extract key information from each thread, such as the contact's name, email address, and the subject of the conversation.
*   **Pipeline Board:**
    *   Visualize the sales pipeline in a Kanban-style board within the Google Sheet.
    *   Easily drag and drop contacts from one stage of the pipeline to the next (e.g., "Lead" -> "Contacted" -> "Proposal Sent" -> "Closed").
*   **Reply Templates:**
    *   Create and save email templates for common replies.
    *   Quickly send personalized emails to contacts directly from the Google Sheet.
*   **Reminders:**
    *   Set reminders for follow-up emails or tasks.
    *   Receive email notifications for upcoming reminders.

## 3. Technical Stack

*   **Backend:** Google Apps Script, using the `Gmail` Advanced Service and time-driven triggers.
*   **Frontend:** A sidebar built with HTML Service for managing settings, importing threads, and sending emails. The pipeline board will be created using a combination of Google Sheets features (e.g., data validation, conditional formatting) and Apps Script.
*   **Data Storage:** All data will be stored in the user's Google Sheet. Attachments can be stored in a designated Google Drive folder.

## 4. Implementation Roadmap

### Phase 1: Basic Pipeline (MVP)
*   Implement the core functionality of importing Gmail threads based on a label.
*   Create a simple pipeline board in the Google Sheet.
*   Allow users to manually update the status of each contact.

### Phase 2: Multi-Inbox
*   Add support for importing threads from multiple Gmail inboxes.
*   This is useful for users who manage multiple email accounts.

### Phase 3: Team Sharing
*   Allow multiple team members to collaborate on the same CRM sheet.
*   Implement role-based permissions (e.g., some users can only view data, while others can edit it).

### Phase 4: SLA Alerts
*   Add the ability to set Service Level Agreement (SLA) alerts.
*   For example, the user could be notified if a lead has been in the "Contacted" stage for more than 3 days without a follow-up.

## 5. Market and Competition

*   **Target Audience:** Small businesses, freelancers, and sales professionals who want a simple, low-cost CRM solution.
*   **Key Competitors:** There are many CRM tools available, from large enterprise solutions like Salesforce to smaller, more focused tools like Streak (which also integrates with Gmail).
*   **Competitive Advantage:**
    *   **No External Servers:** All data is stored in the user's Google account, which is a major advantage for privacy-conscious users.
    *   **Deep Integration with Google Workspace:** The workflow is seamless and feels like a natural extension of Gmail and Google Sheets.
    *   **Customizable:** Because it's built on top of Google Sheets, the CRM is highly customizable.

## 6. Go-To-Market Strategy

*   **Positioning:** "The CRM that lives in your inbox."
*   **Distribution:** Publish on the Google Workspace Marketplace.
*   **Content:** Create content for small businesses on how to set up a simple and effective sales pipeline.

## 7. Technical Feasibility and Quotas

*   The application is technically feasible using Google Apps Script.
*   **Quotas to consider:**
    *   **Gmail API usage:** The number of emails that can be read and sent per day is limited.
    *   **Triggers:** The number of time-driven triggers is limited.
    *   **Script runtime:** The initial import of a large number of emails could be slow.