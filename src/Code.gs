/**
 * MailMingle - A Google Sheets CRM add-on for Gmail integration
 * Author: Isreal Oyarinde
 */

// Configuration
const CONFIG = {
  CONTACTS_SHEET: 'CRM Contacts',
  PIPELINE_SHEET: 'Sales Pipeline',
  TEMPLATES_SHEET: 'Email Templates',
  REMINDERS_SHEET: 'Follow-up Reminders',
  CRM_LABEL: 'CRM',
  PIPELINE_STAGES: ['Lead', 'Contacted', 'Proposal Sent', 'Negotiating', 'Closed Won', 'Closed Lost']
};

/**
 * Creates menu when add-on is installed
 */
function onInstall(e) {
  onOpen(e);
}

/**
 * Creates custom menu in the spreadsheet
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createAddonMenu()
    .addItem('Open MailMingle', 'openSidebar')
    .addSeparator()
    .addItem('Import Gmail Threads', 'importGmailThreadsFromMenu')
    .addItem('Update Pipeline', 'updatePipeline')
    .addItem('Send Follow-up', 'sendFollowUp')
    .addSeparator()
    .addItem('Setup CRM System', 'setupCRMSystem')
    .addItem('Help', 'showHelp')
    .addToUi();
}

/**
 * Opens the MailMingle sidebar
 */
function openSidebar() {
  const html = HtmlService.createTemplateFromFile('sidebar')
    .evaluate()
    .setTitle('MailMingle CRM')
    .setWidth(400);

  SpreadsheetApp.getUi().showSidebar(html);
}

/**
 * Shows help dialog
 */
function showHelp() {
  const ui = SpreadsheetApp.getUi();
  ui.alert('MailMingle Help',
    'MailMingle is a CRM system integrated with Gmail:\n\n' +
    '• Import email conversations from Gmail\n' +
    '• Track contacts through sales pipeline stages\n' +
    '• Send personalized follow-up emails\n' +
    '• Set reminders for important tasks\n' +
    '• Manage email templates\n\n' +
    'Use "Setup CRM System" to initialize the system.\n' +
    'Add a "CRM" label to emails in Gmail to track them.',
    ui.ButtonSet.OK);
}

/**
 * Sets up the CRM system
 */
function setupCRMSystem() {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();

    // The Sales Pipeline sheet is rebuilt from CRM Contacts by
    // updatePipelineVisualization(), so it is not listed here.
    const confirmation = confirmDestructiveSetup_(spreadsheet, [
      CONFIG.CONTACTS_SHEET, CONFIG.TEMPLATES_SHEET, CONFIG.REMINDERS_SHEET
    ]);
    if (!confirmation.proceed) {
      return { success: false, cancelled: true, error: confirmation.message, message: confirmation.message };
    }

    // Setup all required sheets
    setupContactsSheet(spreadsheet);
    setupPipelineSheet(spreadsheet);
    setupTemplatesSheet(spreadsheet);
    setupRemindersSheet(spreadsheet);

    SpreadsheetApp.getUi().alert('Setup Complete',
      'MailMingle CRM system has been set up successfully!\n\n' +
      'Next steps:\n' +
      '1. Add a "CRM" label to emails in Gmail\n' +
      '2. Use "Import Gmail Threads" to sync conversations\n' +
      '3. Start managing your sales pipeline!',
      SpreadsheetApp.getUi().ButtonSet.OK);

    return { success: true, message: 'CRM system setup completed' };

  } catch (error) {
    SpreadsheetApp.getUi().alert('Setup Error', error.toString(), SpreadsheetApp.getUi().ButtonSet.OK);
    return { success: false, error: error.toString() };
  }
}

/**
 * Sets up the Contacts sheet
 */
function setupContactsSheet(spreadsheet) {
  let sheet;
  try {
    sheet = spreadsheet.getSheetByName(CONFIG.CONTACTS_SHEET);
    sheet.clear();
  } catch (e) {
    sheet = spreadsheet.insertSheet(CONFIG.CONTACTS_SHEET);
  }

  const headers = [
    'Contact ID', 'Name', 'Email', 'Company', 'Phone', 'Pipeline Stage',
    'Last Contact Date', 'Last Email Subject', 'Thread ID', 'Notes',
    'Lead Source', 'Deal Value', 'Next Action', 'Created Date'
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');

  // Add sample data
  const sampleData = [
    ['CON001', 'John Smith', 'john@acme.com', 'Acme Corp', '555-0123', 'Lead',
     new Date(), 'Initial inquiry about services', '', 'Potential client for enterprise solution',
     'Website', 50000, 'Send proposal', new Date()],
    ['CON002', 'Jane Doe', 'jane@techstart.com', 'TechStart Inc', '555-0456', 'Contacted',
     new Date(), 'Follow-up on demo request', '', 'Interested in premium package',
     'Referral', 25000, 'Schedule demo', new Date()]
  ];

  sheet.getRange(2, 1, sampleData.length, headers.length).setValues(sampleData);
  sheet.autoResizeColumns(1, headers.length);
}

/**
 * Sets up the Pipeline sheet
 */
function setupPipelineSheet(spreadsheet) {
  let sheet;
  try {
    sheet = spreadsheet.getSheetByName(CONFIG.PIPELINE_SHEET);
    sheet.clear();
  } catch (e) {
    sheet = spreadsheet.insertSheet(CONFIG.PIPELINE_SHEET);
  }

  // Create pipeline columns
  const stages = CONFIG.PIPELINE_STAGES;
  sheet.getRange(1, 1, 1, stages.length).setValues([stages]);
  sheet.getRange(1, 1, 1, stages.length).setFontWeight('bold').setBackground('#4285f4').setFontColor('white');

  // Add sample pipeline items
  const pipelineData = [
    ['John Smith\n(Acme Corp)\n$50,000', 'Jane Doe\n(TechStart)\n$25,000', '', '', '', ''],
    ['Bob Johnson\n(StartupXYZ)\n$15,000', '', '', '', '', '']
  ];

  sheet.getRange(2, 1, pipelineData.length, stages.length).setValues(pipelineData);
  sheet.getRange(2, 1, 10, stages.length).setWrap(true);

  // Set column widths
  for (let i = 1; i <= stages.length; i++) {
    sheet.setColumnWidth(i, 150);
  }

  // Add borders
  sheet.getRange(1, 1, 10, stages.length).setBorder(true, true, true, true, true, true);
}

/**
 * Sets up the Email Templates sheet
 */
function setupTemplatesSheet(spreadsheet) {
  let sheet;
  try {
    sheet = spreadsheet.getSheetByName(CONFIG.TEMPLATES_SHEET);
    sheet.clear();
  } catch (e) {
    sheet = spreadsheet.insertSheet(CONFIG.TEMPLATES_SHEET);
  }

  const headers = ['Template Name', 'Subject', 'Body', 'Category', 'Created Date'];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');

  // Add sample templates
  const sampleTemplates = [
    [
      'Initial Contact',
      'Thank you for your interest in {{COMPANY_NAME}}',
      'Hi {{CONTACT_NAME}},\n\nThank you for reaching out to us. I wanted to personally follow up on your inquiry about {{PRODUCT_SERVICE}}.\n\nWould you be available for a quick 15-minute call this week to discuss your needs?\n\nBest regards,\n{{YOUR_NAME}}',
      'Follow-up',
      new Date()
    ],
    [
      'Proposal Follow-up',
      'Following up on our proposal',
      'Hi {{CONTACT_NAME}},\n\nI hope this email finds you well. I wanted to follow up on the proposal we sent last week for {{PROJECT_NAME}}.\n\nDo you have any questions or would you like to schedule a call to discuss the next steps?\n\nLooking forward to hearing from you.\n\nBest regards,\n{{YOUR_NAME}}',
      'Sales',
      new Date()
    ]
  ];

  sheet.getRange(2, 1, sampleTemplates.length, headers.length).setValues(sampleTemplates);
  sheet.autoResizeColumns(1, headers.length);
}

/**
 * Sets up the Reminders sheet
 */
function setupRemindersSheet(spreadsheet) {
  let sheet;
  try {
    sheet = spreadsheet.getSheetByName(CONFIG.REMINDERS_SHEET);
    sheet.clear();
  } catch (e) {
    sheet = spreadsheet.insertSheet(CONFIG.REMINDERS_SHEET);
  }

  const headers = [
    'Reminder ID', 'Contact ID', 'Contact Name', 'Reminder Date',
    'Action', 'Notes', 'Status', 'Created Date'
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.autoResizeColumns(1, headers.length);
}

/**
 * Menu entry: confirms, then runs the Gmail import and reports the real result
 */
function importGmailThreadsFromMenu() {
  const ui = SpreadsheetApp.getUi();

  const answer = ui.alert('Import Gmail Threads',
    `This searches Gmail for threads labelled "${CONFIG.CRM_LABEL}" and adds the ` +
    'people who wrote to you as new contacts.\n\n' +
    'Existing contacts are never overwritten. Continue?',
    ui.ButtonSet.YES_NO);

  if (answer !== ui.Button.YES) {
    return { success: false, message: 'Import cancelled' };
  }

  const result = importGmailThreads();

  if (result.success) {
    ui.alert('Import Complete',
      `${result.imported} new contact(s) imported from ${result.threadsScanned} labelled thread(s).` +
      (result.skipped ? `\n${result.skipped} sender(s) were already in the CRM.` : ''),
      ui.ButtonSet.OK);
  } else {
    ui.alert('Import Error', result.error || 'Import failed.', ui.ButtonSet.OK);
  }

  return result;
}

/**
 * Imports contacts from Gmail threads carrying the CRM label.
 * Reads Gmail for real; only senders not already in the sheet are added.
 */
function importGmailThreads() {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const contactsSheet = spreadsheet.getSheetByName(CONFIG.CONTACTS_SHEET);

    if (!contactsSheet) {
      return { success: false, error: 'Contacts sheet not found. Run "Setup CRM System" first.' };
    }

    const label = GmailApp.getUserLabelByName(CONFIG.CRM_LABEL);
    if (!label) {
      return {
        success: false,
        error: `No Gmail label named "${CONFIG.CRM_LABEL}" was found. ` +
               'Create it in Gmail and apply it to the conversations you want to import.'
      };
    }

    const threads = label.getThreads(0, 100);
    if (threads.length === 0) {
      return { success: true, imported: 0, skipped: 0, threadsScanned: 0 };
    }

    // Existing addresses, read once.
    const data = contactsSheet.getDataRange().getValues();
    const headers = data[0];
    const emailCol = headers.indexOf('Email');
    const known = {};
    for (let i = 1; i < data.length; i++) {
      const existing = String(data[i][emailCol] || '').trim().toLowerCase();
      if (existing) known[existing] = true;
    }

    let ownAddress = '';
    try {
      ownAddress = String(Session.getActiveUser().getEmail() || '').toLowerCase();
    } catch (e) {
      ownAddress = '';
    }

    const now = new Date();
    const rows = [];
    let skipped = 0;

    threads.forEach(thread => {
      const messages = thread.getMessages();
      for (let m = 0; m < messages.length; m++) {
        const sender = parseSender_(messages[m].getFrom());
        if (!sender.email || sender.email === ownAddress) continue;

        if (known[sender.email]) {
          skipped++;
          continue;
        }
        known[sender.email] = true;

        rows.push(buildContactRow_(headers, {
          'Contact ID': generateContactId(),
          'Name': sender.name || sender.email,
          'Email': sender.email,
          'Company': companyFromEmail_(sender.email),
          'Phone': '',
          'Pipeline Stage': CONFIG.PIPELINE_STAGES[0],
          'Last Contact Date': messages[m].getDate(),
          'Last Email Subject': thread.getFirstMessageSubject(),
          'Thread ID': thread.getId(),
          'Notes': '',
          'Lead Source': 'Gmail',
          'Deal Value': '',
          'Next Action': '',
          'Created Date': now
        }));
      }
    });

    if (rows.length > 0) {
      contactsSheet
        .getRange(contactsSheet.getLastRow() + 1, 1, rows.length, headers.length)
        .setValues(rows);
    }

    return {
      success: true,
      imported: rows.length,
      skipped: skipped,
      threadsScanned: threads.length
    };

  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Splits a Gmail "From" header into display name and address
 */
function parseSender_(from) {
  const text = String(from || '').trim();
  const match = /^\s*(?:"?([^"<]*?)"?\s*)?<([^>]+)>\s*$/.exec(text);

  if (match) {
    return { name: (match[1] || '').trim(), email: match[2].trim().toLowerCase() };
  }
  return { name: '', email: text.toLowerCase() };
}

/**
 * Best-effort company guess from an address domain (blank for free mail hosts)
 */
function companyFromEmail_(email) {
  const domain = String(email).split('@')[1] || '';
  const generic = ['gmail.com', 'googlemail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'aol.com', 'proton.me', 'protonmail.com'];
  if (!domain || generic.indexOf(domain) !== -1) return '';
  return domain;
}

/**
 * Maps a value object onto the contacts sheet's header order
 */
function buildContactRow_(headers, values) {
  return headers.map(header => (header in values ? values[header] : ''));
}

/**
 * Generates a unique contact ID
 */
function generateContactId() {
  return nextRecordId_('CON', CONFIG.CONTACTS_SHEET, 6);
}

/**
 * Gets all contacts
 */
function getContacts() {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = spreadsheet.getSheetByName(CONFIG.CONTACTS_SHEET);

    if (!sheet) {
      return { success: false, error: 'Contacts sheet not found' };
    }

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      return { success: true, contacts: [] };
    }

    const headers = data[0];
    const contacts = data.slice(1).map(row => {
      const contact = {};
      headers.forEach((header, index) => {
        contact[header] = row[index];
      });
      return contact;
    });

    return { success: true, contacts: contacts };

  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Updates contact pipeline stage
 */
function updateContactStage(contactId, newStage) {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const contactsSheet = spreadsheet.getSheetByName(CONFIG.CONTACTS_SHEET);

    const data = contactsSheet.getDataRange().getValues();
    const headers = data[0];
    const stageColIndex = headers.indexOf('Pipeline Stage') + 1;

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === contactId) {
        contactsSheet.getRange(i + 1, stageColIndex).setValue(newStage);
        break;
      }
    }

    // Update pipeline visualization
    updatePipelineVisualization();

    return {
      success: true,
      message: `Contact moved to ${newStage} stage`
    };

  } catch (error) {
    return {
      success: false,
      error: error.toString()
    };
  }
}

/**
 * Updates the pipeline visualization
 */
function updatePipelineVisualization() {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const contactsSheet = spreadsheet.getSheetByName(CONFIG.CONTACTS_SHEET);
    const pipelineSheet = spreadsheet.getSheetByName(CONFIG.PIPELINE_SHEET);

    // Clear existing pipeline data (keep headers)
    pipelineSheet.getRange(2, 1, 10, CONFIG.PIPELINE_STAGES.length).clearContent();

    // Get contacts data
    const contactsData = contactsSheet.getDataRange().getValues();
    if (contactsData.length <= 1) return;

    const headers = contactsData[0];
    const nameIndex = headers.indexOf('Name');
    const companyIndex = headers.indexOf('Company');
    const stageIndex = headers.indexOf('Pipeline Stage');
    const valueIndex = headers.indexOf('Deal Value');

    // Group contacts by stage
    const stageGroups = {};
    CONFIG.PIPELINE_STAGES.forEach(stage => {
      stageGroups[stage] = [];
    });

    contactsData.slice(1).forEach(row => {
      const stage = row[stageIndex];
      if (stageGroups[stage]) {
        const displayText = `${row[nameIndex]}\n(${row[companyIndex]})\n$${row[valueIndex] ? row[valueIndex].toLocaleString() : '0'}`;
        stageGroups[stage].push(displayText);
      }
    });

    // Update pipeline sheet
    CONFIG.PIPELINE_STAGES.forEach((stage, colIndex) => {
      const contacts = stageGroups[stage];
      contacts.forEach((contact, rowIndex) => {
        pipelineSheet.getRange(rowIndex + 2, colIndex + 1).setValue(contact);
      });
    });

  } catch (error) {
    console.error('Error updating pipeline visualization:', error);
  }
}

/**
 * Gets email templates
 */
function getEmailTemplates() {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = spreadsheet.getSheetByName(CONFIG.TEMPLATES_SHEET);

    if (!sheet) {
      return { success: false, error: 'Templates sheet not found' };
    }

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      return { success: true, templates: [] };
    }

    const headers = data[0];
    const templates = data.slice(1).map(row => {
      const template = {};
      headers.forEach((header, index) => {
        template[header] = row[index];
      });
      return template;
    });

    return { success: true, templates: templates };

  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

/**
 * Sends a follow-up email
 */
function sendFollowUpEmail(contactId, templateName, customMessage) {
  try {
    // Get contact information
    const contactsResult = getContacts();
    if (!contactsResult.success) {
      throw new Error(contactsResult.error);
    }

    const contact = contactsResult.contacts.find(c => c['Contact ID'] === contactId);
    if (!contact) {
      throw new Error('Contact not found');
    }

    // Get template if specified
    let subject = 'Follow-up';
    let body = customMessage;

    if (templateName) {
      const templatesResult = getEmailTemplates();
      if (templatesResult.success) {
        const template = templatesResult.templates.find(t => t['Template Name'] === templateName);
        if (template) {
          subject = template.Subject;
          body = template.Body;
        }
      }
    }

    // Personalize the email
    subject = personalizeContent(subject, contact);
    body = personalizeContent(body, contact);

    // Send email using Gmail
    GmailApp.sendEmail(
      contact.Email,
      subject,
      body,
      {
        name: 'CRM Follow-up'
      }
    );

    // Update last contact date
    updateLastContactDate(contactId);

    return {
      success: true,
      message: `Follow-up email sent to ${contact.Name}`
    };

  } catch (error) {
    return {
      success: false,
      error: error.toString()
    };
  }
}

/**
 * Personalizes email content with contact data
 */
function personalizeContent(content, contact) {
  let personalized = content;

  const placeholders = {
    '{{CONTACT_NAME}}': contact.Name || '',
    '{{COMPANY_NAME}}': contact.Company || '',
    '{{EMAIL}}': contact.Email || '',
    '{{PHONE}}': contact.Phone || '',
    '{{YOUR_NAME}}': 'Your Name', // Could be configurable
    '{{PRODUCT_SERVICE}}': 'our services',
    '{{PROJECT_NAME}}': 'your project'
  };

  Object.keys(placeholders).forEach(placeholder => {
    personalized = personalized.replace(new RegExp(placeholder, 'g'), placeholders[placeholder]);
  });

  return personalized;
}

/**
 * Updates last contact date for a contact
 */
function updateLastContactDate(contactId) {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const contactsSheet = spreadsheet.getSheetByName(CONFIG.CONTACTS_SHEET);

    const data = contactsSheet.getDataRange().getValues();
    const headers = data[0];
    const lastContactColIndex = headers.indexOf('Last Contact Date') + 1;

    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === contactId) {
        contactsSheet.getRange(i + 1, lastContactColIndex).setValue(new Date());
        break;
      }
    }

  } catch (error) {
    console.error('Error updating last contact date:', error);
  }
}

/**
 * Creates a follow-up reminder
 */
function createReminder(contactId, reminderDate, action, notes) {
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const remindersSheet = spreadsheet.getSheetByName(CONFIG.REMINDERS_SHEET);

    // Get contact name
    const contactsResult = getContacts();
    let contactName = 'Unknown';
    if (contactsResult.success) {
      const contact = contactsResult.contacts.find(c => c['Contact ID'] === contactId);
      if (contact) {
        contactName = contact.Name;
      }
    }

    const reminderId = `REM${new Date().getTime().toString().slice(-6)}`;

    const reminderData = [
      reminderId,
      contactId,
      contactName,
      new Date(reminderDate),
      action,
      notes,
      'Pending',
      new Date()
    ];

    remindersSheet.appendRow(reminderData);

    return {
      success: true,
      message: 'Reminder created successfully',
      reminderId: reminderId
    };

  } catch (error) {
    return {
      success: false,
      error: error.toString()
    };
  }
}

/**
 * Gets pipeline statistics
 */
function getPipelineStats() {
  try {
    const contactsResult = getContacts();
    if (!contactsResult.success) {
      return { success: false, error: contactsResult.error };
    }

    const contacts = contactsResult.contacts;
    const stats = {};

    CONFIG.PIPELINE_STAGES.forEach(stage => {
      const stageContacts = contacts.filter(c => c['Pipeline Stage'] === stage);
      const totalValue = stageContacts.reduce((sum, c) => sum + (c['Deal Value'] || 0), 0);

      stats[stage] = {
        count: stageContacts.length,
        totalValue: totalValue
      };
    });

    return {
      success: true,
      stats: stats,
      totalContacts: contacts.length,
      totalPipelineValue: Object.values(stats).reduce((sum, stage) => sum + stage.totalValue, 0)
    };

  } catch (error) {
    return {
      success: false,
      error: error.toString()
    };
  }
}

/**
 * Updates pipeline (menu action)
 */
function updatePipeline() {
  updatePipelineVisualization();
  SpreadsheetApp.getUi().alert('Pipeline Updated',
    'The sales pipeline visualization has been refreshed with current data.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/**
 * Send follow-up (menu action)
 */
function sendFollowUp() {
  const ui = SpreadsheetApp.getUi();
  ui.alert('Send Follow-up',
    'Use the MailMingle sidebar to send personalized follow-up emails to your contacts.\n\n' +
    'Click "Open MailMingle" to get started.',
    ui.ButtonSet.OK);
}

/**
 * Returns the next sequential record ID for a sheet.
 * Takes the highest suffix already present in the sheet's ID column and the
 * highest ever issued (persisted in document properties), then adds one — so
 * an ID is never reused, even after rows are deleted or when a Gmail import
 * creates several contacts in the same millisecond.
 */
function nextRecordId_(prefix, sheetName, padding) {
  let max = 0;

  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
    if (sheet && sheet.getLastRow() > 1) {
      const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
      for (let i = 0; i < values.length; i++) {
        const id = String(values[i][0] || '');
        if (id.indexOf(prefix) === 0) {
          const n = parseInt(id.substring(prefix.length), 10);
          if (!isNaN(n) && n > max) max = n;
        }
      }
    }
  } catch (e) {
    // Sheet unavailable (e.g. trigger context); the counter alone still holds.
  }

  const props = PropertiesService.getDocumentProperties();
  const key = 'MAILMINGLE_SEQ_' + prefix;
  const issued = parseInt(props.getProperty(key) || '0', 10);
  if (!isNaN(issued) && issued > max) max = issued;

  const next = max + 1;
  props.setProperty(key, String(next));

  return prefix + String(next).padStart(padding, '0');
}

/**
 * Returns the spreadsheet UI, or null when there is no UI context
 * (installable triggers, API executions). Callers must treat null as
 * "cannot ask the user".
 */
function getUiSafe_() {
  try {
    return SpreadsheetApp.getUi();
  } catch (e) {
    return null;
  }
}

/**
 * Guards setup routines that rebuild sheets from scratch.
 * Returns { proceed: boolean, message: string }. Setup is silent on first
 * run (nothing to lose). When sheets already hold data the user must
 * confirm; without a UI context we never destroy data.
 */
function confirmDestructiveSetup_(spreadsheet, sheetNames) {
  const populated = [];

  sheetNames.forEach(function(name) {
    const sheet = spreadsheet.getSheetByName(name);
    if (!sheet) return;
    const rows = sheet.getLastRow() - 1;
    if (rows > 0) {
      populated.push('• ' + name + ' — ' + rows + ' row' + (rows === 1 ? '' : 's'));
    }
  });

  if (populated.length === 0) {
    return { proceed: true, message: '' };
  }

  const ui = getUiSafe_();
  if (!ui) {
    return {
      proceed: false,
      message: 'Setup aborted: existing data was found and there is no UI ' +
        'available to confirm erasing it. Run Setup from the MailMingle menu.'
    };
  }

  const response = ui.alert('Existing data will be erased',
    'Setup rebuilds these sheets from scratch. The following data will be ' +
    'permanently erased and replaced with sample rows:\n\n' +
    populated.join('\n') +
    '\n\nThis cannot be undone. Continue?',
    ui.ButtonSet.YES_NO);

  if (response !== ui.Button.YES) {
    return { proceed: false, message: 'Setup cancelled. No data was changed.' };
  }

  return { proceed: true, message: '' };
}

/**
 * Helper function to include HTML files
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}