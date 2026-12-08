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
    .createAddonMenu('MailMingle')
    .addItem('Open MailMingle', 'openSidebar')
    .addSeparator()
    .addItem('Import Gmail Threads', 'importGmailThreads')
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
 * Imports Gmail threads with CRM label
 */
function importGmailThreads() {
  try {
    // Note: In a real implementation, you would use Gmail.Users.Threads.list
    // For this demo, we'll simulate the import process

    const ui = SpreadsheetApp.getUi();
    const result = ui.alert('Import Gmail Threads',
      'This will import email threads labeled with "CRM" from Gmail.\n\n' +
      'Note: This is a demo version. In the full implementation, it would:\n' +
      '• Connect to Gmail API\n' +
      '• Find threads with "CRM" label\n' +
      '• Extract contact information\n' +
      '• Add new contacts to the CRM\n\n' +
      'Continue with demo import?',
      ui.ButtonSet.YES_NO);

    if (result === ui.Button.YES) {
      // Simulate adding new contacts from Gmail
      const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
      const contactsSheet = spreadsheet.getSheetByName(CONFIG.CONTACTS_SHEET);

      const newContacts = [
        [generateContactId(), 'Mike Wilson', 'mike@example.com', 'Wilson Consulting', '555-0789', 'Lead',
         new Date(), 'Inquiry about consultation services', 'thread123', 'Imported from Gmail',
         'Gmail', 30000, 'Initial contact', new Date()]
      ];

      contactsSheet.getRange(contactsSheet.getLastRow() + 1, 1, newContacts.length, 14).setValues(newContacts);

      ui.alert('Import Complete', '1 new contact imported from Gmail threads.', ui.ButtonSet.OK);
      return { success: true, imported: newContacts.length };
    }

    return { success: false, message: 'Import cancelled' };

  } catch (error) {
    SpreadsheetApp.getUi().alert('Import Error', error.toString(), SpreadsheetApp.getUi().ButtonSet.OK);
    return { success: false, error: error.toString() };
  }
}

/**
 * Generates a unique contact ID
 */
function generateContactId() {
  const timestamp = new Date().getTime().toString().slice(-6);
  return `CON${timestamp}`;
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
 * Helper function to include HTML files
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}