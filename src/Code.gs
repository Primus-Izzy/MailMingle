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
  EMAIL_LOG_SHEET: 'Email Log',
  CRM_LABEL: 'CRM',
  PIPELINE_STAGES: ['Lead', 'Contacted', 'Proposal Sent', 'Negotiating', 'Closed Won', 'Closed Lost'],
  SETTINGS_KEY: 'MM_settings',
  DIGEST_HANDLER: 'sendReminderDigest',
  MAX_IMPORT_ROWS: 5000,
  MAX_IMPORT_CHARS: 2000000,
  MAX_BULK_PER_RUN: 100,
  BULK_TIME_LIMIT_MS: 270000,
  GMAIL_PAGE_SIZE: 100,
  MAX_GMAIL_THREADS: 500,
  GMAIL_TIME_LIMIT_MS: 240000,
};

const VERSION = '1.1.0';
const SIDEBAR_TABS = ['pipeline', 'contacts', 'email', 'reminders', 'settings'];
const EMAIL_PATTERN = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

/** Contacts sheet columns (the same names and order as version 1.0; Thread ID is filled by the Gmail import). */
const CONTACT_COLUMNS = [
  { key: 'id', header: 'Contact ID', width: 95 },
  { key: 'name', header: 'Name', width: 150 },
  { key: 'email', header: 'Email', width: 200 },
  { key: 'company', header: 'Company', width: 150 },
  { key: 'phone', header: 'Phone', width: 120 },
  { key: 'stage', header: 'Pipeline Stage', width: 115 },
  { key: 'lastContact', header: 'Last Contact Date', format: 'yyyy-mm-dd', width: 120 },
  { key: 'lastSubject', header: 'Last Email Subject', width: 220 },
  { key: 'threadId', header: 'Thread ID', width: 130 },
  { key: 'notes', header: 'Notes', width: 220 },
  { key: 'source', header: 'Lead Source', width: 110 },
  { key: 'value', header: 'Deal Value', money: true, width: 100 },
  { key: 'nextAction', header: 'Next Action', width: 160 },
  { key: 'created', header: 'Created Date', format: 'yyyy-mm-dd', width: 110 },
];

const TEMPLATE_COLUMNS = [
  { key: 'name', header: 'Template Name', width: 160 },
  { key: 'subject', header: 'Subject', width: 260 },
  { key: 'body', header: 'Body', width: 420 },
  { key: 'category', header: 'Category', width: 100 },
  { key: 'created', header: 'Created Date', format: 'yyyy-mm-dd', width: 110 },
];

const REMINDER_COLUMNS = [
  { key: 'id', header: 'Reminder ID', width: 100 },
  { key: 'contactId', header: 'Contact ID', width: 95 },
  { key: 'contactName', header: 'Contact Name', width: 150 },
  { key: 'date', header: 'Reminder Date', format: 'yyyy-mm-dd', width: 110 },
  { key: 'action', header: 'Action', width: 200 },
  { key: 'notes', header: 'Notes', width: 220 },
  { key: 'status', header: 'Status', width: 90 },
  { key: 'created', header: 'Created Date', format: 'yyyy-mm-dd', width: 110 },
];

const EMAIL_LOG_COLUMNS = [
  { key: 'sentAt', header: 'Sent At', format: 'yyyy-mm-dd hh:mm', width: 130 },
  { key: 'contactId', header: 'Contact ID', width: 95 },
  { key: 'name', header: 'Name', width: 150 },
  { key: 'to', header: 'To', width: 200 },
  { key: 'subject', header: 'Subject', width: 260 },
  { key: 'status', header: 'Status', width: 80 },
  { key: 'note', header: 'Note', width: 260 },
];

/** Merge fields for templates, e.g. {{FIRST_NAME}} or {{FIRST_NAME|there}}. */
const MERGE_FIELDS = {
  CONTACT_NAME: contact => contact.name,
  NAME: contact => contact.name,
  FIRST_NAME: contact => String(contact.name || '').trim().split(/\s+/)[0] || '',
  LAST_NAME: contact => String(contact.name || '').trim().split(/\s+/).slice(1).join(' '),
  COMPANY_NAME: contact => contact.company,
  EMAIL: contact => contact.email,
  PHONE: contact => contact.phone,
  STAGE: contact => contact.stage,
  DEAL_VALUE: (contact, settings) => (contact.value ? formatMoney_(contact.value, currencyInfo_(settings.currency)) : ''),
  NEXT_ACTION: contact => contact.nextAction,
  LEAD_SOURCE: contact => contact.source,
  YOUR_NAME: (contact, settings) => settings.senderName,
  YOUR_COMPANY: (contact, settings) => settings.senderCompany,
};
const SENDER_FIELDS = ['YOUR_NAME', 'YOUR_COMPANY'];

const CURRENCIES = {
  USD: { symbol: '$', decimals: 2 },
  EUR: { symbol: '€', decimals: 2 },
  GBP: { symbol: '£', decimals: 2 },
  CAD: { symbol: 'CA$', decimals: 2 },
  AUD: { symbol: 'A$', decimals: 2 },
  INR: { symbol: '₹', decimals: 2 },
  NGN: { symbol: '₦', decimals: 2 },
  ZAR: { symbol: 'R', decimals: 2 },
  JPY: { symbol: '¥', decimals: 0 },
  BRL: { symbol: 'R$', decimals: 2 },
};

/** Column names recognised when importing contacts (compared without spaces, dashes or case). */
const IMPORT_HEADER_NAMES = {
  name: ['name', 'fullname', 'contactname', 'displayname', 'contact'],
  firstName: ['firstname', 'givenname', 'first'],
  lastName: ['lastname', 'familyname', 'surname', 'last'],
  email: ['email', 'emailaddress', 'email1value', 'mail', 'emailaddress1', 'workemail', 'primaryemail'],
  company: ['company', 'companyname', 'organization', 'organisation', 'organizationname', 'organization1name', 'business', 'account'],
  phone: ['phone', 'phonenumber', 'phone1value', 'mobile', 'mobilephone', 'businessphone', 'telephone', 'tel', 'cell'],
  stage: ['pipelinestage', 'stage', 'status'],
  value: ['dealvalue', 'value', 'amount', 'dealsize'],
  source: ['leadsource', 'source'],
  notes: ['notes', 'note', 'comments', 'comment'],
  nextAction: ['nextaction'],
};
const IMPORT_FIELDS = ['name', 'firstName', 'lastName', 'email', 'company', 'phone', 'stage', 'value', 'source', 'notes', 'nextAction'];

/**
 * Creates menu when add-on is installed
 */
function onInstall(e) {
  onOpen(e);
}

/**
 * Creates the add-on menu. Runs in AuthMode.NONE too, so it only builds the menu.
 */
function onOpen(e) {
  SpreadsheetApp.getUi()
    .createAddonMenu()
    .addItem('Open MailMingle', 'openSidebar')
    .addSeparator()
    .addItem('Import Contacts', 'showImportContacts')
    .addItem('Import Gmail Threads', 'importGmailThreadsFromMenu')
    .addItem('Update Pipeline Board', 'updatePipeline')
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
  openSidebarOn_('pipeline', false);
}

/** Opens the sidebar on the Contacts tab with the import panel. */
function showImportContacts() {
  openSidebarOn_('contacts', true);
}

/**
 * Send follow-up (menu action): opens the sidebar on the Email tab.
 */
function sendFollowUp() {
  openSidebarOn_('email', false);
}

function openSidebarOn_(tab, showImport) {
  const template = HtmlService.createTemplateFromFile('sidebar');
  template.initialTab = SIDEBAR_TABS.indexOf(tab) >= 0 ? tab : 'pipeline';
  template.showImport = showImport ? 'yes' : 'no';
  SpreadsheetApp.getUi().showSidebar(template.evaluate().setTitle('MailMingle CRM'));
}

/**
 * Shows help dialog
 */
function showHelp() {
  const ui = SpreadsheetApp.getUi();
  ui.alert(
    'MailMingle Help',
    [
      'MailMingle ' + VERSION + ' keeps your contacts, sales pipeline, email templates and reminders in this spreadsheet.',
      '',
      '1. Setup CRM System creates the CRM Contacts, Sales Pipeline, Email Templates and Follow-up Reminders sheets (existing sheets are kept as they are).',
      '2. Import Contacts reads a CSV file (for example exported from Google Contacts or another CRM) or another sheet, matches its columns and skips contacts you already have.',
      '   Import Gmail Threads adds the people who wrote to you in Gmail threads you labelled "' + CONFIG.CRM_LABEL + '" as new contacts (existing contacts are never overwritten).',
      '3. In the sidebar, add and edit contacts and move them through the stages: Lead, Contacted, Proposal Sent, Negotiating, Closed Won, Closed Lost.',
      '4. Send Follow-up: write an email or start from a template, to one contact or to every contact in a stage (mail merge). Merge fields such as {{FIRST_NAME}} are filled in for each contact; write {{FIRST_NAME|there}} for a fallback.',
      '5. Reminders: plan follow-ups and optionally get a daily email of the ones that are due.',
      '',
      'Emails are sent from your Google account and count against its daily email quota. Only the Gmail import reads your mailbox, and only when you run it.',
    ].join('\n'),
    ui.ButtonSet.OK
  );
}

/**
 * Helper function to include HTML files
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Everything the sidebar needs when it opens.
 * @return {Object}
 */
function getSidebarData() {
  const settings = readSettings_();
  return {
    setupDone: !!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET),
    settings: clientSettings_(settings),
    stages: CONFIG.PIPELINE_STAGES,
    today: Utilities.formatDate(new Date(), getTimeZone_(), 'yyyy-MM-dd'),
  };
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

/**
 * Sets up the CRM system (menu). Creates the sheets that are missing; existing sheets and their
 * data are kept.
 */
function setupCRMSystem() {
  const ui = SpreadsheetApp.getUi();
  try {
    const result = withDocumentLock_(setupSheets_);
    ui.alert(
      'Setup Complete',
      (result.created.length ? 'Created: ' + result.created.join(', ') + '.' : 'All MailMingle sheets were already there; nothing was changed.') +
        '\n\nNext steps:\n1. Add contacts in the sidebar, use Import Contacts, or label Gmail threads "' + CONFIG.CRM_LABEL + '" and use Import Gmail Threads.\n2. Set your name in the sidebar\'s Settings tab (used for {{YOUR_NAME}} in emails).\n3. Open MailMingle to manage your pipeline and send follow-ups.',
      ui.ButtonSet.OK
    );
    return result;
  } catch (error) {
    ui.alert('Setup Error', error.message || String(error), ui.ButtonSet.OK);
    return { success: false, error: error.message || String(error) };
  }
}

/**
 * Sets up the CRM sheets from the sidebar (no dialog).
 * @return {{success: boolean, created: Array<string>, message: string}}
 */
function runSetup() {
  const result = withDocumentLock_(setupSheets_);
  result.message = result.created.length ? 'Created ' + result.created.join(', ') + '.' : 'Everything was already set up.';
  return result;
}

function setupSheets_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const created = [];
  const had = name => !!spreadsheet.getSheetByName(name);
  if (!had(CONFIG.CONTACTS_SHEET)) created.push(CONFIG.CONTACTS_SHEET);
  const contacts = getContactsTable_();
  const stageRule = SpreadsheetApp.newDataValidation().requireValueInList(CONFIG.PIPELINE_STAGES, true).setAllowInvalid(true).build();
  contacts.sheet.getRange(2, contacts.cols.stage + 1, contacts.sheet.getMaxRows() - 1, 1).setDataValidation(stageRule);

  if (!had(CONFIG.TEMPLATES_SHEET)) {
    created.push(CONFIG.TEMPLATES_SHEET);
    const templates = getTemplatesTable_();
    const now = new Date();
    appendRows_(templates, sampleTemplates_().map(template => mapRow_(templates.cols, Object.assign({ created: now }, template))), TEMPLATE_COLUMNS, null);
  }
  if (!had(CONFIG.REMINDERS_SHEET)) created.push(CONFIG.REMINDERS_SHEET);
  getRemindersTable_();
  if (!had(CONFIG.PIPELINE_SHEET)) created.push(CONFIG.PIPELINE_SHEET);
  rebuildPipelineBoard_();
  return { success: true, created };
}

function sampleTemplates_() {
  return [
    {
      name: 'Initial Contact',
      subject: 'Thank you for your interest in {{YOUR_COMPANY|our services}}',
      body: 'Hi {{FIRST_NAME|there}},\n\nThank you for reaching out. I wanted to personally follow up on your inquiry.\n\nWould you be available for a quick 15-minute call this week to talk about what {{COMPANY_NAME|your team}} needs?\n\nBest regards,\n{{YOUR_NAME}}',
      category: 'Follow-up',
    },
    {
      name: 'Proposal Follow-up',
      subject: 'Following up on our proposal',
      body: 'Hi {{FIRST_NAME|there}},\n\nI hope you are well. I wanted to follow up on the proposal we sent for {{COMPANY_NAME|your team}}.\n\nDo you have any questions, or would you like to schedule a call to discuss the next steps?\n\nBest regards,\n{{YOUR_NAME}}',
      category: 'Sales',
    },
    {
      name: 'Check-in',
      subject: 'Checking in',
      body: 'Hi {{FIRST_NAME|there}},\n\nJust checking in to see how things are going. Is there anything I can help with?\n\nBest regards,\n{{YOUR_NAME}}',
      category: 'Follow-up',
    },
  ];
}

// ---------------------------------------------------------------------------
// Contacts and pipeline
// ---------------------------------------------------------------------------

/**
 * Gets all contacts (plain values for the sidebar).
 * @return {{success: boolean, needsSetup: boolean, contacts: Array<Object>}}
 */
function getContacts() {
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET)) {
    return { success: true, needsSetup: true, contacts: [] };
  }
  const settings = readSettings_();
  const table = withDocumentLock_(() => assignMissingIds_(readContacts_()));
  return { success: true, needsSetup: false, contacts: table.contacts.map(contact => toClientContact_(contact, settings)) };
}

/**
 * Adds a contact, or updates the contact with the given id.
 * @param {Object} data {id, name, email, company, phone, stage, value, source, nextAction, notes}
 * @return {{success: boolean, contact: Object, message: string}}
 */
function saveContact(data) {
  const input = data || {};
  const settings = readSettings_();
  return withDocumentLock_(() => {
    if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET)) setupSheets_();
    const table = readContacts_();
    const current = input.id ? findContact_(table, input.id) : null;
    const contact = normalizeContactInput_(input, current);
    const duplicate = contact.email ? table.contacts.filter(other => (!current || other.id !== current.id) && other.email.toLowerCase() === contact.email.toLowerCase())[0] : null;
    if (duplicate) {
      throw new Error('A contact with the email ' + contact.email + ' already exists: ' + duplicate.name + ' (' + duplicate.id + ').');
    }
    let row;
    if (current) {
      row = current.row;
      writeCells_(table.sheet, table.cols, row, contact, CONTACT_COLUMNS, settings);
    } else {
      contact.id = generateContactId_();
      contact.created = dayDate_(todayDay_());
      row = appendRows_(table, [mapRow_(table.cols, contact)], CONTACT_COLUMNS, settings)[0];
    }
    rebuildPipelineBoard_();
    const saved = readContacts_().contacts.filter(candidate => candidate.row === row)[0];
    return { success: true, contact: toClientContact_(saved, settings), message: (current ? 'Contact updated: ' : 'Contact added: ') + saved.name + '.' };
  });
}

/**
 * Updates contact pipeline stage
 * @param {string} contactId
 * @param {string} newStage
 */
function updateContactStage(contactId, newStage) {
  const stage = canonicalStage_(newStage);
  if (!stage) {
    throw new Error('Unknown stage "' + newStage + '". Use one of: ' + CONFIG.PIPELINE_STAGES.join(', ') + '.');
  }
  return withDocumentLock_(() => {
    const table = readContacts_();
    const contact = findContact_(table, contactId);
    writeCells_(table.sheet, table.cols, contact.row, { stage }, CONTACT_COLUMNS, null);
    rebuildPipelineBoard_();
    return { success: true, message: contact.name + ' moved to ' + stage + '.' };
  });
}

/**
 * Gets pipeline statistics. The pipeline value counts open deals (not won or lost).
 */
function getPipelineStats() {
  const settings = readSettings_();
  const currency = currencyInfo_(settings.currency);
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET)) {
    return { success: true, needsSetup: true, totalContacts: 0, openValue: 0, wonValue: 0, stages: [], currency };
  }
  const contacts = readContacts_().contacts;
  const stages = CONFIG.PIPELINE_STAGES.map(name => {
    const inStage = contacts.filter(contact => contact.stage === name);
    return { name, count: inStage.length, value: roundTo_(inStage.reduce((sum, contact) => sum + contact.value, 0), currency.decimals) };
  });
  const open = stages.filter(stage => stage.name !== 'Closed Won' && stage.name !== 'Closed Lost');
  return {
    success: true,
    needsSetup: false,
    totalContacts: contacts.length,
    openContacts: open.reduce((sum, stage) => sum + stage.count, 0),
    openValue: roundTo_(open.reduce((sum, stage) => sum + stage.value, 0), currency.decimals),
    wonValue: stages[4].value,
    stages,
    currency,
  };
}

/**
 * Updates pipeline (menu action)
 */
function updatePipeline() {
  const ui = SpreadsheetApp.getUi();
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET)) {
    ui.alert('Update Pipeline Board', 'MailMingle is not set up in this spreadsheet yet. Use "Setup CRM System" first.', ui.ButtonSet.OK);
    return;
  }
  const count = withDocumentLock_(rebuildPipelineBoard_);
  ui.alert('Pipeline Updated', 'The Sales Pipeline sheet now shows your ' + count + ' contact' + (count === 1 ? '' : 's') + ' by stage.', ui.ButtonSet.OK);
}

/**
 * Rebuilds the Sales Pipeline sheet from the sidebar.
 * @return {{success: boolean, message: string}}
 */
function refreshPipelineBoard() {
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET)) {
    throw new Error('Set up MailMingle first.');
  }
  const count = withDocumentLock_(rebuildPipelineBoard_);
  return { success: true, message: 'The Sales Pipeline sheet shows your ' + count + ' contact' + (count === 1 ? '' : 's') + ' by stage.' };
}

/** Rebuilds the Sales Pipeline board from the contacts: one column per stage. Returns the contact count. */
function rebuildPipelineBoard_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const settings = readSettings_();
  const currency = currencyInfo_(settings.currency);
  const contacts = spreadsheet.getSheetByName(CONFIG.CONTACTS_SHEET) ? readContacts_().contacts : [];
  let sheet = spreadsheet.getSheetByName(CONFIG.PIPELINE_SHEET);
  if (!sheet) sheet = spreadsheet.insertSheet(CONFIG.PIPELINE_SHEET);
  const stages = CONFIG.PIPELINE_STAGES;
  const columns = stages.map(stage => contacts.filter(contact => contact.stage === stage));
  const height = Math.max(1, ...columns.map(column => column.length));
  const grid = [stages.slice(), columns.map(column => column.length + ' contact' + (column.length === 1 ? '' : 's') + ' · ' + formatMoney_(column.reduce((sum, contact) => sum + contact.value, 0), currency))];
  for (let i = 0; i < height; i++) {
    grid.push(columns.map(column => (column[i] ? sheetText_(column[i].name + (column[i].company ? '\n(' + column[i].company + ')' : '') + '\n' + formatMoney_(column[i].value, currency)) : '')));
  }
  const lastRow = Math.max(sheet.getLastRow(), grid.length);
  if (lastRow > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), lastRow - sheet.getMaxRows());
  if (stages.length > sheet.getMaxColumns()) sheet.insertColumnsAfter(sheet.getMaxColumns(), stages.length - sheet.getMaxColumns());
  sheet.getRange(1, 1, lastRow, stages.length).clearContent();
  sheet.getRange(1, 1, grid.length, stages.length).setValues(grid);
  sheet.getRange(1, 1, 1, stages.length).setFontWeight('bold').setBackground('#4285f4').setFontColor('#ffffff');
  sheet.getRange(2, 1, 1, stages.length).setFontStyle('italic').setFontColor('#5f6368');
  sheet.getRange(3, 1, Math.max(height, 1), stages.length).setWrap(true).setVerticalAlignment('top');
  for (let i = 1; i <= stages.length; i++) sheet.setColumnWidth(i, 170);
  sheet.setFrozenRows(2);
  return contacts.length;
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------

/**
 * Sheets of this spreadsheet that contacts can be imported from (MailMingle's own sheets excluded).
 * @return {{sheets: Array<string>}}
 */
function getImportSources() {
  const own = [CONFIG.CONTACTS_SHEET, CONFIG.PIPELINE_SHEET, CONFIG.TEMPLATES_SHEET, CONFIG.REMINDERS_SHEET, CONFIG.EMAIL_LOG_SHEET];
  return {
    sheets: SpreadsheetApp.getActiveSpreadsheet()
      .getSheets()
      .map(sheet => sheet.getName())
      .filter(name => own.indexOf(name) < 0),
  };
}

/**
 * Reads an import source and suggests how its columns map to contact fields.
 * @param {{type: string, text: string, sheetName: string}} source CSV text, or a sheet of this spreadsheet
 * @param {Object} mapping optional field -> column index; suggested from the headers when left out
 * @return {Object} headers, mapping, the first rows as they would be imported, and counts
 */
function previewContactImport(source, mapping) {
  const parsed = readImportSource_(source);
  const map = mapping ? normalizeMapping_(mapping, parsed.headers.length) : suggestMapping_(parsed.headers);
  const existing = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET) ? readContacts_().contacts : [];
  const plan = planImport_(parsed, map, existing);
  return {
    headers: parsed.headers,
    mapping: map,
    fields: IMPORT_FIELDS,
    rows: parsed.rows.length,
    preview: plan.contacts.slice(0, 5).map(contact => ({ name: contact.name, email: contact.email, company: contact.company, phone: contact.phone, stage: contact.stage, value: contact.value })),
    toImport: plan.contacts.length,
    duplicates: plan.duplicates,
    invalid: plan.problems.length,
    problems: plan.problems.slice(0, 10),
  };
}

/**
 * Imports contacts from CSV text or another sheet. Contacts whose email is already in the CRM (or
 * appears twice in the file) are skipped; rows without a name or with an invalid email are
 * reported and skipped.
 * @param {Object} source see previewContactImport
 * @param {Object} mapping field -> column index (from the preview)
 * @return {{success: boolean, imported: number, duplicates: number, invalid: number, problems: Array<string>, message: string}}
 */
function importContacts(source, mapping) {
  const parsed = readImportSource_(source);
  const map = normalizeMapping_(mapping || suggestMapping_(parsed.headers), parsed.headers.length);
  if (map.email === undefined && map.name === undefined && map.firstName === undefined) {
    throw new Error('Choose at least the column with the email address or the name.');
  }
  const settings = readSettings_();
  return withDocumentLock_(() => {
    if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET)) setupSheets_();
    const table = readContacts_();
    const plan = planImport_(parsed, map, table.contacts);
    const ids = reserveRecordIds_('CON', CONFIG.CONTACTS_SHEET, 'Contact ID', 6, plan.contacts.length);
    const today = dayDate_(todayDay_());
    const defaultSource = source && source.type === 'sheet' ? 'Import: ' + source.sheetName : 'CSV import';
    const rows = plan.contacts.map((contact, index) => {
      contact.id = ids[index];
      contact.created = today;
      if (!contact.source) contact.source = defaultSource;
      return mapRow_(table.cols, contact);
    });
    if (rows.length) {
      appendRows_(table, rows, CONTACT_COLUMNS, settings);
      rebuildPipelineBoard_();
    }
    return {
      success: true,
      imported: rows.length,
      duplicates: plan.duplicates,
      invalid: plan.problems.length,
      problems: plan.problems.slice(0, 20),
      message: 'Imported ' + rows.length + ' contact' + (rows.length === 1 ? '' : 's') + (plan.duplicates ? ', skipped ' + plan.duplicates + ' already in your contacts' : '') + (plan.problems.length ? ', skipped ' + plan.problems.length + ' with problems' : '') + '.',
    };
  });
}

function readImportSource_(source) {
  const data = source || {};
  let rows;
  if (data.type === 'sheet') {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(String(data.sheetName || ''));
    if (!sheet) throw new Error('Choose the sheet to import from.');
    if (getImportSources().sheets.indexOf(sheet.getName()) < 0) throw new Error('Choose a sheet other than MailMingle\'s own sheets.');
    rows = sheet.getDataRange().getDisplayValues();
  } else {
    const text = String(data.text || '');
    if (!text.trim()) throw new Error('Choose a CSV file or paste the CSV text.');
    if (text.length > CONFIG.MAX_IMPORT_CHARS) throw new Error('The CSV is too large (over 2 MB). Split it into smaller files.');
    const clean = text.replace(/^﻿/, '');
    rows = Utilities.parseCsv(clean, detectDelimiter_(clean));
  }
  // Keep each row's number in the source (header = row 1) for messages, then drop empty rows.
  const numbered = rows
    .map((row, index) => ({ cells: row.map(cell => String(cell === null || cell === undefined ? '' : cell).trim()), number: index + 1 }))
    .filter(row => row.cells.some(cell => cell !== ''));
  if (numbered.length < 2) throw new Error('The data needs a header row and at least one contact row.');
  if (numbered.length - 1 > CONFIG.MAX_IMPORT_ROWS) throw new Error('Import at most ' + CONFIG.MAX_IMPORT_ROWS + ' contacts at a time.');
  const width = Math.max.apply(
    null,
    numbered.map(row => row.cells.length)
  );
  const pad = row => row.concat(new Array(Math.max(0, width - row.length)).fill(''));
  return {
    headers: pad(numbered[0].cells).map((header, index) => header || 'Column ' + (index + 1)),
    rows: numbered.slice(1).map(row => pad(row.cells)),
    numbers: numbered.slice(1).map(row => row.number),
  };
}

function detectDelimiter_(text) {
  const firstLine = text.split(/\r?\n/)[0];
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let quoted = false;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine.charAt(i);
    if (ch === '"') quoted = !quoted;
    else if (!quoted && counts[ch] !== undefined) counts[ch]++;
  }
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
}

function suggestMapping_(headers) {
  const normalized = headers.map(header => String(header).toLowerCase().replace(/[^a-z0-9]/g, ''));
  const mapping = {};
  IMPORT_FIELDS.forEach(field => {
    const names = IMPORT_HEADER_NAMES[field];
    for (let i = 0; i < normalized.length; i++) {
      if (names.indexOf(normalized[i]) >= 0 && Object.keys(mapping).every(key => mapping[key] !== i)) {
        mapping[field] = i;
        break;
      }
    }
  });
  return mapping;
}

function normalizeMapping_(mapping, width) {
  const clean = {};
  IMPORT_FIELDS.forEach(field => {
    const value = mapping[field];
    if (value === undefined || value === null || value === '') return;
    const index = Number(value);
    if (Number.isInteger(index) && index >= 0 && index < width) clean[field] = index;
  });
  return clean;
}

function planImport_(parsed, map, existing) {
  const known = {};
  existing.forEach(contact => {
    if (contact.email) known[contact.email.toLowerCase()] = true;
  });
  const contacts = [];
  const problems = [];
  let duplicates = 0;
  parsed.rows.forEach((row, index) => {
    const line = parsed.numbers[index];
    const get = field => (map[field] === undefined ? '' : String(row[map[field]] || '').trim());
    const name = get('name') || [get('firstName'), get('lastName')].filter(Boolean).join(' ');
    const email = get('email').replace(/^mailto:/i, '');
    if (!name && !email) return;
    if (email && !EMAIL_PATTERN.test(email)) {
      problems.push('Row ' + line + ': "' + email + '" is not a valid email address.');
      return;
    }
    if (!name) {
      problems.push('Row ' + line + ': no name for ' + email + '.');
      return;
    }
    if (email && known[email.toLowerCase()]) {
      duplicates++;
      return;
    }
    if (email) known[email.toLowerCase()] = true;
    const value = parseImportNumber_(get('value'));
    contacts.push({
      name: name.slice(0, 150),
      email,
      company: get('company').slice(0, 150),
      phone: get('phone').slice(0, 50),
      stage: canonicalStage_(get('stage')) || CONFIG.PIPELINE_STAGES[0],
      value: isFinite(value) && value >= 0 ? value : 0,
      source: get('source').slice(0, 100),
      notes: get('notes').slice(0, 2000),
      nextAction: get('nextAction').slice(0, 200),
    });
  });
  return { contacts, duplicates, problems };
}

function parseImportNumber_(text) {
  const clean = String(text || '').replace(/[^\d.,-]/g, '');
  if (!clean) return 0;
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(clean)) return Number(clean.replace(/,/g, ''));
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(clean)) return Number(clean.replace(/\./g, '').replace(',', '.'));
  if (/^-?\d+,\d{1,2}$/.test(clean)) return Number(clean.replace(',', '.'));
  return /^-?\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
}

// ---------------------------------------------------------------------------
// Gmail import
// ---------------------------------------------------------------------------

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
    ui.alert('Import Complete', result.message, ui.ButtonSet.OK);
  } else {
    ui.alert('Import Error', result.error || 'Import failed.', ui.ButtonSet.OK);
  }

  return result;
}

/**
 * Imports contacts from Gmail threads carrying the CRM label.
 * Reads Gmail for real; only senders not already in the sheet are added, each once, with the date
 * and subject of their most recent labelled message.
 * @return {{success: boolean, imported: number, skipped: number, threadsScanned: number, truncated: boolean, message: string}|{success: boolean, error: string}}
 */
function importGmailThreads() {
  try {
    return withDocumentLock_(importGmailThreadsLocked_);
  } catch (error) {
    return { success: false, error: error && error.message ? error.message : String(error) };
  }
}

function importGmailThreadsLocked_() {
  const label = GmailApp.getUserLabelByName(CONFIG.CRM_LABEL);
  if (!label) {
    return {
      success: false,
      error: `No Gmail label named "${CONFIG.CRM_LABEL}" was found. ` +
             'Create it in Gmail and apply it to the conversations you want to import.'
    };
  }

  const own = ownAddresses_();
  const tz = getTimeZone_();
  const started = Date.now();
  const senders = {};
  const order = [];
  let scanned = 0;
  let truncated = false;

  for (let start = 0; start < CONFIG.MAX_GMAIL_THREADS; start += CONFIG.GMAIL_PAGE_SIZE) {
    const threads = label.getThreads(start, CONFIG.GMAIL_PAGE_SIZE);
    if (threads.length === 0) break;
    const conversations = GmailApp.getMessagesForThreads(threads);
    threads.forEach((thread, t) => {
      const subject = thread.getFirstMessageSubject();
      const threadId = thread.getId();
      conversations[t].forEach(message => {
        const sender = parseSender_(message.getFrom());
        if (!EMAIL_PATTERN.test(sender.email) || own[sender.email]) return;
        const date = message.getDate();
        const entry = senders[sender.email];
        if (!entry) {
          senders[sender.email] = { name: sender.name, email: sender.email, date, subject, threadId };
          order.push(sender.email);
        } else if (date.getTime() >= entry.date.getTime()) {
          entry.date = date;
          entry.subject = subject;
          entry.threadId = threadId;
          if (sender.name) entry.name = sender.name;
        }
      });
    });
    scanned += threads.length;
    if (threads.length < CONFIG.GMAIL_PAGE_SIZE) break;
    if (Date.now() - started > CONFIG.GMAIL_TIME_LIMIT_MS || start + CONFIG.GMAIL_PAGE_SIZE >= CONFIG.MAX_GMAIL_THREADS) {
      truncated = label.getThreads(start + CONFIG.GMAIL_PAGE_SIZE, 1).length > 0;
      break;
    }
  }

  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET)) setupSheets_();
  const table = readContacts_();
  const known = {};
  table.contacts.forEach(contact => {
    if (contact.email) known[contact.email.toLowerCase()] = true;
  });
  const fresh = order.filter(email => !known[email]);
  const skipped = order.length - fresh.length;

  if (fresh.length > 0) {
    const settings = readSettings_();
    const ids = reserveRecordIds_('CON', CONFIG.CONTACTS_SHEET, 'Contact ID', 6, fresh.length);
    const today = dayDate_(todayDay_());
    const rows = fresh.map((email, index) => {
      const entry = senders[email];
      return mapRow_(table.cols, {
        id: ids[index],
        name: cleanText_(entry.name || entry.email, 150),
        email: entry.email,
        company: companyFromEmail_(entry.email),
        stage: CONFIG.PIPELINE_STAGES[0],
        lastContact: dayDate_(Utilities.formatDate(entry.date, tz, 'yyyy-MM-dd')),
        lastSubject: cleanText_(entry.subject, 250),
        threadId: entry.threadId,
        source: 'Gmail',
        created: today,
      });
    });
    appendRows_(table, rows, CONTACT_COLUMNS, settings);
    rebuildPipelineBoard_();
  }

  return {
    success: true,
    imported: fresh.length,
    skipped: skipped,
    threadsScanned: scanned,
    truncated: truncated,
    message: `${fresh.length} new contact(s) imported from ${scanned} labelled thread(s).` +
      (skipped ? ` ${skipped} sender(s) were already in the CRM.` : '') +
      (truncated ? ` Only the ${CONFIG.MAX_GMAIL_THREADS} most recent labelled threads were read; remove the label from old threads you no longer need and import again.` : '')
  };
}

/** The address(es) of the person running the add-on, so their own messages are not imported as contacts. */
function ownAddresses_() {
  const own = {};
  const add = address => {
    const clean = String(address || '').trim().toLowerCase();
    if (clean) own[clean] = true;
  };
  add(currentUserEmail_());
  try {
    GmailApp.getAliases().forEach(add);
  } catch (error) {
    // Aliases are optional.
  }
  return own;
}

/**
 * Splits a Gmail "From" header into display name and address. The name may be quoted and may itself
 * contain escaped quotes (Ana \"The Boss\" Silva <ana@acme.example>).
 */
function parseSender_(from) {
  const text = String(from || '').trim();
  const match = /^(.*?)<([^<>]+)>\s*$/.exec(text);

  if (match) {
    const name = match[1].trim().replace(/^"([\s\S]*)"$/, '$1').replace(/\\(.)/g, '$1').trim();
    return { name: name, email: match[2].trim().toLowerCase() };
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

// ---------------------------------------------------------------------------
// Templates and email
// ---------------------------------------------------------------------------

/**
 * Gets email templates (plain values for the sidebar).
 * @return {{success: boolean, templates: Array<Object>, mergeFields: Array<string>}}
 */
function getEmailTemplates() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.TEMPLATES_SHEET);
  const templates = sheet ? readTemplates_() : [];
  return {
    success: true,
    templates: templates.map(template => ({ name: template.name, subject: template.subject, body: template.body, category: template.category })),
    mergeFields: Object.keys(MERGE_FIELDS).map(key => '{{' + key + '}}'),
  };
}

/**
 * Saves a template (a template with the same name is replaced).
 * @param {{name: string, subject: string, body: string, category: string}} template
 */
function saveEmailTemplate(template) {
  const data = template || {};
  const name = cleanText_(data.name, 100);
  const subject = cleanText_(data.subject, 250);
  const body = cleanText_(data.body, 20000, true);
  if (!name) throw new Error('Give the template a name.');
  if (!subject || !body) throw new Error('Enter a subject and a message.');
  const unknown = unknownMergeFields_(subject + '\n' + body);
  if (unknown.length) throw new Error('Unknown merge field' + (unknown.length > 1 ? 's ' : ' ') + unknown.join(', ') + '.');
  return withDocumentLock_(() => {
    const table = getTemplatesTable_();
    const existing = readTemplates_().filter(candidate => candidate.name.toLowerCase() === name.toLowerCase())[0];
    const values = { name, subject, body, category: cleanText_(data.category, 50) || 'Follow-up' };
    if (existing) writeCells_(table.sheet, table.cols, existing.row, values, TEMPLATE_COLUMNS, null);
    else appendRows_(table, [mapRow_(table.cols, Object.assign({ created: dayDate_(todayDay_()) }, values))], TEMPLATE_COLUMNS, null);
    return { success: true, message: 'Template "' + name + '" saved.' };
  });
}

/**
 * Shows an email as one contact would receive it (merge fields filled in).
 * @param {string} contactId
 * @param {string} subject
 * @param {string} message
 * @return {{to: string, subject: string, body: string}}
 */
function previewFollowUpEmail(contactId, subject, message) {
  const settings = readSettings_();
  const contact = findContact_(readContacts_(), contactId);
  const email = personalizeEmail_(subject, message, contact, settings);
  return { to: contact.email, subject: email.subject, body: email.body };
}

/**
 * Sends a follow-up email to one contact.
 * @param {string} contactId
 * @param {string} subject may contain merge fields
 * @param {string} message may contain merge fields
 * @return {{success: boolean, message: string}}
 */
function sendFollowUpEmail(contactId, subject, message) {
  const settings = readSettings_();
  return withDocumentLock_(() => {
    const table = readContacts_();
    const contact = findContact_(table, contactId);
    if (!EMAIL_PATTERN.test(contact.email)) {
      throw new Error(contact.name + ' has no valid email address. Add one in the contact first.');
    }
    const email = personalizeEmail_(subject, message, contact, settings);
    if (MailApp.getRemainingDailyQuota() < 1) {
      throw new Error('Your daily email quota for Apps Script is used up. Try again tomorrow.');
    }
    MailApp.sendEmail(contact.email, email.subject, email.body, mailOptions_(settings));
    const now = new Date();
    writeCells_(table.sheet, table.cols, contact.row, { lastContact: dayDate_(todayDay_()), lastSubject: email.subject }, CONTACT_COLUMNS, null);
    logEmails_([{ sentAt: now, contactId: contact.id, name: contact.name, to: contact.email, subject: email.subject, status: 'Sent', note: '' }]);
    return { success: true, message: 'Follow-up email sent to ' + contact.name + ' (' + contact.email + ').' };
  });
}

/**
 * Who a mail merge to a stage would reach, and a preview of the first email.
 * @param {string} stage a pipeline stage, or "" for all contacts
 * @param {string} subject
 * @param {string} message
 * @return {Object}
 */
function previewBulkFollowUp(stage, subject, message) {
  const settings = readSettings_();
  const plan = planBulk_(stage, subject, readContacts_().contacts);
  const first = plan.recipients[0];
  const sample = first ? personalizeEmail_(subject, message, first, settings) : null;
  if (!first) personalizeEmail_(subject, message, { name: '', email: '', company: '', phone: '', stage: '', value: 0, nextAction: '', source: '' }, settings);
  return {
    recipients: plan.recipients.length,
    alreadySent: plan.alreadySent.length,
    invalid: plan.invalid.map(contact => contact.name + (contact.email ? ' (' + contact.email + ')' : ' (no email)')),
    quota: MailApp.getRemainingDailyQuota(),
    maxPerRun: CONFIG.MAX_BULK_PER_RUN,
    sample: sample ? { to: first.email, subject: sample.subject, body: sample.body } : null,
  };
}

/**
 * Mail merge: sends the email, personalized for each contact, to every contact in a stage that
 * has a valid address and has not received an email with this subject today. Stops at the daily
 * quota or after 100 emails; run it again to continue with the rest.
 * @param {string} stage a pipeline stage, or "" for all contacts
 * @param {string} subject
 * @param {string} message
 * @return {{success: boolean, sent: number, failed: number, invalid: number, alreadySent: number, remaining: number, message: string}}
 */
function sendBulkFollowUp(stage, subject, message) {
  const settings = readSettings_();
  const started = Date.now();
  return withDocumentLock_(() => {
    const table = readContacts_();
    const plan = planBulk_(stage, subject, table.contacts);
    if (!plan.recipients.length) {
      throw new Error(plan.alreadySent.length ? 'Every contact in this group already received an email with this subject today.' : 'No contact in this group has a valid email address.');
    }
    // Check the merge fields once before sending anything.
    personalizeEmail_(subject, message, plan.recipients[0], settings);
    let quota = MailApp.getRemainingDailyQuota();
    if (quota < 1) throw new Error('Your daily email quota for Apps Script is used up. Try again tomorrow.');
    const log = [];
    const today = dayDate_(todayDay_());
    let sent = 0;
    let failed = 0;
    let processed = 0;
    for (let i = 0; i < plan.recipients.length; i++) {
      if (quota < 1 || sent + failed >= CONFIG.MAX_BULK_PER_RUN || Date.now() - started > CONFIG.BULK_TIME_LIMIT_MS) break;
      const contact = plan.recipients[i];
      const email = personalizeEmail_(subject, message, contact, settings);
      processed++;
      try {
        MailApp.sendEmail(contact.email, email.subject, email.body, mailOptions_(settings));
        quota--;
        sent++;
        writeCells_(table.sheet, table.cols, contact.row, { lastContact: today, lastSubject: email.subject }, CONTACT_COLUMNS, null);
        log.push({ sentAt: new Date(), contactId: contact.id, name: contact.name, to: contact.email, subject: email.subject, status: 'Sent', note: '' });
      } catch (error) {
        failed++;
        log.push({ sentAt: new Date(), contactId: contact.id, name: contact.name, to: contact.email, subject: email.subject, status: 'Failed', note: String(error && error.message ? error.message : error).slice(0, 300) });
      }
    }
    logEmails_(log);
    const remaining = plan.recipients.length - processed;
    return {
      success: true,
      sent,
      failed,
      invalid: plan.invalid.length,
      alreadySent: plan.alreadySent.length,
      remaining,
      message: 'Sent ' + sent + ' email' + (sent === 1 ? '' : 's') + (failed ? ', ' + failed + ' failed (see the Email Log sheet)' : '') + (plan.invalid.length ? ', skipped ' + plan.invalid.length + ' without a valid address' : '') + (remaining ? '. ' + remaining + ' not sent yet (daily quota or 100 per run): send again to continue.' : '.'),
    };
  });
}

function planBulk_(stage, subject, contacts) {
  const wanted = String(stage || '').trim();
  if (wanted && !canonicalStage_(wanted)) {
    throw new Error('Unknown stage "' + wanted + '".');
  }
  const group = contacts.filter(contact => !wanted || contact.stage === canonicalStage_(wanted));
  const sentToday = sentTodayWithSubject_(subject);
  const seen = {};
  const recipients = [];
  const invalid = [];
  const alreadySent = [];
  group.forEach(contact => {
    if (!EMAIL_PATTERN.test(contact.email)) {
      invalid.push(contact);
      return;
    }
    const key = contact.email.toLowerCase();
    if (seen[key]) return;
    seen[key] = true;
    if (sentToday[key]) alreadySent.push(contact);
    else recipients.push(contact);
  });
  return { recipients, invalid, alreadySent };
}

/** Addresses that already received an email whose subject (before merge fields) matches, today. */
function sentTodayWithSubject_(subject) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.EMAIL_LOG_SHEET);
  const result = {};
  if (!sheet || sheet.getLastRow() < 2) return result;
  const table = getEmailLogTable_();
  const tz = getTimeZone_();
  const today = todayDay_();
  const pattern = new RegExp('^' + String(subject || '').trim().split(/\{\{[^{}]*\}\}/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
  table.sheet
    .getDataRange()
    .getValues()
    .slice(1)
    .forEach(row => {
      const sentAt = row[table.cols.sentAt];
      if (cellText_(row[table.cols.status]) !== 'Sent' || !isDateValue_(sentAt) || Utilities.formatDate(sentAt, tz, 'yyyy-MM-dd') !== today) return;
      if (pattern.test(cellText_(row[table.cols.subject]))) result[cellText_(row[table.cols.to]).toLowerCase()] = true;
    });
  return result;
}

/** Fills in the merge fields; throws a friendly error for unknown fields or a missing sender name. */
function personalizeEmail_(subject, message, contact, settings) {
  const cleanSubject = cleanText_(subject, 250);
  const cleanBody = cleanText_(message, 20000, true);
  if (!cleanSubject) throw new Error('Enter a subject.');
  if (!cleanBody) throw new Error('Enter a message.');
  const unknown = unknownMergeFields_(cleanSubject + '\n' + cleanBody);
  if (unknown.length) {
    throw new Error('Replace or remove ' + unknown.join(', ') + ': MailMingle does not know ' + (unknown.length > 1 ? 'these merge fields' : 'this merge field') + '. Available: ' + Object.keys(MERGE_FIELDS).map(key => '{{' + key + '}}').join(', ') + '.');
  }
  const missing = [];
  const fill = text =>
    text.replace(/\{\{\s*([A-Za-z0-9_]+)\s*(?:\|([^{}]*))?\}\}/g, (match, key, fallback) => {
      const field = key.toUpperCase();
      const raw = MERGE_FIELDS[field](contact, settings);
      const value = String(raw === undefined || raw === null ? '' : raw).trim();
      if (value) return value;
      if (fallback !== undefined) return fallback;
      if (SENDER_FIELDS.indexOf(field) >= 0 && missing.indexOf(field) < 0) missing.push(field);
      return '';
    });
  const result = { subject: fill(cleanSubject), body: fill(cleanBody) };
  if (missing.length) {
    throw new Error('Set ' + (missing.indexOf('YOUR_NAME') >= 0 ? 'your name' : 'your company') + ' in the Settings tab first (used by ' + missing.map(key => '{{' + key + '}}').join(' and ') + ').');
  }
  return result;
}

function unknownMergeFields_(text) {
  const unknown = [];
  String(text || '').replace(/\{\{\s*([A-Za-z0-9_]+)\s*(?:\|[^{}]*)?\}\}/g, (match, key) => {
    if (!MERGE_FIELDS[key.toUpperCase()] && unknown.indexOf('{{' + key + '}}') < 0) unknown.push('{{' + key + '}}');
    return match;
  });
  return unknown;
}

function mailOptions_(settings) {
  return settings.senderName ? { name: settings.senderName } : {};
}

function logEmails_(entries) {
  if (!entries.length) return;
  const table = getEmailLogTable_();
  appendRows_(table, entries.map(entry => mapRow_(table.cols, entry)), EMAIL_LOG_COLUMNS, null);
}

// ---------------------------------------------------------------------------
// Reminders
// ---------------------------------------------------------------------------

/**
 * Creates a follow-up reminder
 * @param {string} contactId optional
 * @param {string} reminderDate yyyy-MM-dd in the spreadsheet's time zone
 * @param {string} action
 * @param {string} notes
 */
function createReminder(contactId, reminderDate, action, notes) {
  const day = requireDay_(reminderDate, 'reminder date');
  const what = cleanText_(action, 200);
  if (!what) throw new Error('Describe what to do, for example "Call about the proposal".');
  return withDocumentLock_(() => {
    let contact = null;
    if (contactId) contact = findContact_(readContacts_(), contactId);
    const table = getRemindersTable_();
    const id = generateReminderId_();
    appendRows_(
      table,
      [mapRow_(table.cols, { id, contactId: contact ? contact.id : '', contactName: contact ? contact.name : '', date: dayDate_(day), action: what, notes: cleanText_(notes, 1000, true), status: 'Pending', created: dayDate_(todayDay_()) })],
      REMINDER_COLUMNS,
      null
    );
    return { success: true, message: 'Reminder created for ' + day + '.', reminderId: id };
  });
}

/**
 * Pending reminders, soonest first, flagged overdue or due today.
 * @return {{reminders: Array<Object>, digest: Object}}
 */
function getReminders() {
  const settings = readSettings_();
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.REMINDERS_SHEET);
  const today = todayDay_();
  const reminders = sheet
    ? readReminders_(getRemindersTable_())
        .filter(reminder => reminder.status !== 'Done')
        .sort((a, b) => (a.date || '9999') < (b.date || '9999') ? -1 : (a.date || '9999') > (b.date || '9999') ? 1 : a.row - b.row)
        .map(reminder => ({ id: reminder.id, contactId: reminder.contactId, contactName: reminder.contactName, date: reminder.date, action: reminder.action, notes: reminder.notes, overdue: !!reminder.date && reminder.date < today, dueToday: reminder.date === today }))
    : [];
  return { reminders, digest: { enabled: settings.digestEnabled, owner: settings.digestOwner } };
}

/**
 * Marks a reminder as done.
 * @param {string} reminderId
 */
function completeReminder(reminderId) {
  return withDocumentLock_(() => {
    const table = getRemindersTable_();
    const reminder = readReminders_(table).filter(candidate => candidate.id === String(reminderId || '').trim())[0];
    if (!reminder) throw new Error('That reminder was not found. Click Refresh.');
    writeCells_(table.sheet, table.cols, reminder.row, { status: 'Done' }, REMINDER_COLUMNS, null);
    return { success: true, message: 'Reminder done: ' + reminder.action + '.' };
  });
}

/**
 * Turns the daily reminder email on or off. While on, a daily trigger emails the person who
 * turned it on a list of the reminders that are due or overdue.
 * @param {boolean} enabled
 */
function setReminderDigest(enabled) {
  const settings = readSettings_();
  removeDigestTriggers_();
  if (enabled === true) {
    const trigger = ScriptApp.newTrigger(CONFIG.DIGEST_HANDLER).timeBased().everyDays(1).atHour(7).inTimezone(getTimeZone_()).create();
    PropertiesService.getUserProperties().setProperty(digestTriggerKey_(SpreadsheetApp.getActiveSpreadsheet()), trigger.getUniqueId());
    settings.digestEnabled = true;
    settings.digestOwner = currentUserEmail_();
  } else {
    settings.digestEnabled = false;
    settings.digestOwner = '';
  }
  writeSettings_(settings);
  return {
    success: true,
    digest: { enabled: settings.digestEnabled, owner: settings.digestOwner },
    message: settings.digestEnabled ? 'Each morning you will get an email listing the reminders that are due.' : 'Daily reminder email turned off.',
  };
}

/**
 * Daily trigger: emails the reminders that are due today or overdue.
 */
function sendReminderDigest() {
  const settings = readSettings_();
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!settings.digestEnabled) {
    removeDigestTriggers_();
    return { sent: false, due: 0 };
  }
  const due = getReminders().reminders.filter(reminder => reminder.overdue || reminder.dueToday);
  const to = currentUserEmail_() || settings.digestOwner;
  if (!due.length || !EMAIL_PATTERN.test(to)) return { sent: false, due: due.length };
  if (MailApp.getRemainingDailyQuota() < 1) return { sent: false, due: due.length };
  const lines = due.map(reminder => '• ' + reminder.date + (reminder.overdue ? ' (overdue)' : '') + ': ' + reminder.action + (reminder.contactName ? ' - ' + reminder.contactName : '') + (reminder.notes ? '\n  ' + reminder.notes : ''));
  MailApp.sendEmail(
    to,
    'MailMingle: ' + due.length + ' follow-up' + (due.length === 1 ? '' : 's') + ' due',
    'Follow-ups due in "' + spreadsheet.getName() + '":\n\n' + lines.join('\n') + '\n\nOpen the spreadsheet: ' + spreadsheet.getUrl() + '\nMark them done in MailMingle > Reminders. Turn this email off in the same tab.'
  );
  return { sent: true, due: due.length };
}

/** User-property key holding this user's reminder trigger ID for one spreadsheet. */
function digestTriggerKey_(spreadsheet) {
  return 'mailmingle.digestTrigger.' + spreadsheet.getId();
}

/**
 * Removes this user's daily reminder trigger for this spreadsheet only, so there is never more than one.
 * The user's reminder triggers in other spreadsheets are left alone: the trigger is found by the ID saved
 * when it was created, or, for one made by an older version, among this spreadsheet's own triggers.
 */
function removeDigestTriggers_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getUserProperties();
  const key = digestTriggerKey_(spreadsheet);
  const savedId = props.getProperty(key);
  const doomed = {};
  if (savedId) {
    ScriptApp.getProjectTriggers().forEach(trigger => {
      if (trigger.getUniqueId() === savedId) doomed[savedId] = trigger;
    });
  }
  ScriptApp.getUserTriggers(spreadsheet).forEach(trigger => {
    if (trigger.getHandlerFunction() === CONFIG.DIGEST_HANDLER) doomed[trigger.getUniqueId()] = trigger;
  });
  Object.keys(doomed).forEach(id => ScriptApp.deleteTrigger(doomed[id]));
  props.deleteProperty(key);
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/**
 * Saves your name, company and currency.
 * @param {{senderName: string, senderCompany: string, currency: string}} input
 */
function saveSettings(input) {
  const data = input || {};
  const settings = readSettings_();
  if (data.senderName !== undefined) settings.senderName = cleanText_(data.senderName, 100);
  if (data.senderCompany !== undefined) settings.senderCompany = cleanText_(data.senderCompany, 100);
  if (data.currency !== undefined) {
    const currency = String(data.currency).trim().toUpperCase();
    if (!CURRENCIES[currency]) throw new Error('Choose one of the listed currencies.');
    settings.currency = currency;
  }
  writeSettings_(settings);
  if (SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONTACTS_SHEET)) {
    withDocumentLock_(() => {
      const table = getContactsTable_();
      table.sheet.getRange(2, table.cols.value + 1, table.sheet.getMaxRows() - 1, 1).setNumberFormat(moneyFormat_(currencyInfo_(settings.currency)));
      rebuildPipelineBoard_();
    });
  }
  return { success: true, message: 'Settings saved.', settings: clientSettings_(settings) };
}

function readSettings_() {
  const raw = parseJson_(PropertiesService.getDocumentProperties().getProperty(CONFIG.SETTINGS_KEY), {});
  const data = raw && typeof raw === 'object' ? raw : {};
  return {
    senderName: typeof data.senderName === 'string' ? data.senderName : '',
    senderCompany: typeof data.senderCompany === 'string' ? data.senderCompany : '',
    currency: CURRENCIES[data.currency] ? data.currency : 'USD',
    digestEnabled: data.digestEnabled === true,
    digestOwner: typeof data.digestOwner === 'string' ? data.digestOwner : '',
  };
}

function writeSettings_(settings) {
  PropertiesService.getDocumentProperties().setProperty(CONFIG.SETTINGS_KEY, JSON.stringify(settings));
}

function clientSettings_(settings) {
  const currency = currencyInfo_(settings.currency);
  return {
    senderName: settings.senderName,
    senderCompany: settings.senderCompany,
    currency: settings.currency,
    currencySymbol: currency.symbol,
    currencyDecimals: currency.decimals,
    currencies: Object.keys(CURRENCIES),
    digestEnabled: settings.digestEnabled,
    digestOwner: settings.digestOwner,
  };
}

// ---------------------------------------------------------------------------
// Reading and writing the sheets
// ---------------------------------------------------------------------------

function getContactsTable_() {
  return ensureTable_(CONFIG.CONTACTS_SHEET, CONTACT_COLUMNS, cols => cols.email !== undefined && (cols.name !== undefined || cols.id !== undefined), '#ff5722');
}

function getTemplatesTable_() {
  return ensureTable_(CONFIG.TEMPLATES_SHEET, TEMPLATE_COLUMNS, cols => cols.name !== undefined && cols.body !== undefined, '#188038');
}

function getRemindersTable_() {
  return ensureTable_(CONFIG.REMINDERS_SHEET, REMINDER_COLUMNS, cols => cols.date !== undefined && cols.action !== undefined, '#1a73e8');
}

function getEmailLogTable_() {
  return ensureTable_(CONFIG.EMAIL_LOG_SHEET, EMAIL_LOG_COLUMNS, cols => cols.to !== undefined && cols.status !== undefined, '#5f6368');
}

function readContacts_() {
  const table = getContactsTable_();
  const tz = getTimeZone_();
  const values = table.sheet.getDataRange().getValues();
  table.contacts = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const get = key => (table.cols[key] === undefined || table.cols[key] >= row.length ? '' : row[table.cols[key]]);
    const contact = {
      row: i + 1,
      id: cellText_(get('id')),
      name: cellText_(get('name')),
      email: cellText_(get('email')),
      company: cellText_(get('company')),
      phone: cellText_(get('phone')),
      stage: canonicalStage_(cellText_(get('stage'))) || cellText_(get('stage')) || CONFIG.PIPELINE_STAGES[0],
      lastContact: cellDay_(get('lastContact'), tz),
      lastSubject: cellText_(get('lastSubject')),
      notes: cellText_(get('notes')),
      source: cellText_(get('source')),
      value: Math.max(0, finiteOr_(cellNumber_(get('value')), 0)),
      nextAction: cellText_(get('nextAction')),
      created: cellDay_(get('created'), tz),
    };
    if (!contact.id && !contact.name && !contact.email) continue;
    if (!contact.name) contact.name = contact.email || contact.id;
    table.contacts.push(contact);
  }
  return table;
}

function assignMissingIds_(table) {
  const missing = table.contacts.filter(contact => !contact.id);
  if (!missing.length) return table;
  const ids = reserveRecordIds_('CON', CONFIG.CONTACTS_SHEET, 'Contact ID', 6, missing.length);
  missing.forEach((contact, index) => {
    contact.id = ids[index];
    table.sheet.getRange(contact.row, table.cols.id + 1).setValue(contact.id);
  });
  return table;
}

function findContact_(table, contactId) {
  const wanted = String(contactId || '').trim();
  const contact = wanted ? table.contacts.filter(candidate => candidate.id === wanted)[0] : null;
  if (!contact) throw new Error('That contact was not found. It may have been deleted from the CRM Contacts sheet; click Refresh.');
  return contact;
}

function normalizeContactInput_(data, current) {
  const pick = key => (data[key] !== undefined && data[key] !== null ? data[key] : current ? current[key] : '');
  const name = cleanText_(pick('name'), 150);
  if (!name) throw new Error('Enter the contact\'s name.');
  const email = cleanText_(pick('email'), 200);
  if (email && !EMAIL_PATTERN.test(email)) throw new Error('"' + email + '" is not a valid email address.');
  const stageInput = String(pick('stage') || CONFIG.PIPELINE_STAGES[0]).trim();
  // A stage typed in the sheet that MailMingle does not know may stay as it is.
  const stage = canonicalStage_(stageInput) || (current && stageInput === current.stage ? current.stage : '');
  if (!stage) throw new Error('Unknown stage "' + stageInput + '". Use one of: ' + CONFIG.PIPELINE_STAGES.join(', ') + '.');
  const valueText = String(isBlank_(pick('value')) ? 0 : pick('value')).trim().replace(/,/g, '');
  const value = /^\d*\.?\d+$/.test(valueText) ? Number(valueText) : NaN;
  if (!isFinite(value) || value < 0) throw new Error('Enter the deal value as a number of 0 or more.');
  return {
    name,
    email,
    company: cleanText_(pick('company'), 150),
    phone: cleanText_(pick('phone'), 50),
    stage,
    value,
    source: cleanText_(pick('source'), 100),
    nextAction: cleanText_(pick('nextAction'), 200),
    notes: cleanText_(pick('notes'), 2000, true),
  };
}

function toClientContact_(contact, settings) {
  return {
    id: contact.id,
    name: contact.name,
    email: contact.email,
    emailValid: EMAIL_PATTERN.test(contact.email),
    company: contact.company,
    phone: contact.phone,
    stage: contact.stage,
    value: contact.value,
    valueText: formatMoney_(contact.value, currencyInfo_(settings.currency)),
    source: contact.source,
    nextAction: contact.nextAction,
    notes: contact.notes,
    lastContact: contact.lastContact,
    lastSubject: contact.lastSubject,
    created: contact.created,
  };
}

function readTemplates_() {
  const table = getTemplatesTable_();
  const values = table.sheet.getDataRange().getValues();
  const templates = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const get = key => (table.cols[key] === undefined || table.cols[key] >= row.length ? '' : row[table.cols[key]]);
    const name = cellText_(get('name'));
    if (!name) continue;
    templates.push({ row: i + 1, name, subject: cellText_(get('subject')), body: isBlank_(get('body')) ? '' : String(get('body')), category: cellText_(get('category')) });
  }
  return templates;
}

function readReminders_(table) {
  const tz = getTimeZone_();
  const values = table.sheet.getDataRange().getValues();
  const reminders = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const get = key => (table.cols[key] === undefined || table.cols[key] >= row.length ? '' : row[table.cols[key]]);
    if (!cellText_(get('id')) && !cellText_(get('action'))) continue;
    reminders.push({
      row: i + 1,
      id: cellText_(get('id')),
      contactId: cellText_(get('contactId')),
      contactName: cellText_(get('contactName')),
      date: cellDay_(get('date'), tz),
      action: cellText_(get('action')),
      notes: cellText_(get('notes')),
      status: cellText_(get('status')) || 'Pending',
    });
  }
  return reminders;
}

/**
 * Returns {sheet, cols} for a sheet with the given columns. Creates the sheet with headers when it
 * is missing or empty; in an existing sheet adds missing columns after the last used column.
 * Never clears existing data.
 */
function ensureTable_(name, columns, isRecognised, headerColor) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    try {
      sheet = spreadsheet.insertSheet(name);
    } catch (error) {
      sheet = spreadsheet.getSheetByName(name);
      if (!sheet) throw error;
    }
  }
  if (sheet.getLastRow() === 0 && sheet.getLastColumn() === 0) {
    const headers = columns.map(column => column.header);
    if (headers.length > sheet.getMaxColumns()) sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground(headerColor).setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    const cols = mapColumns_(headers, columns);
    columns.forEach(column => sheet.setColumnWidth(cols[column.key] + 1, column.width));
    return { sheet, cols };
  }
  const lastColumn = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0];
  let cols = mapColumns_(headers, columns);
  if (!isRecognised(cols)) {
    throw new Error('A sheet named "' + name + '" already exists but does not look like a MailMingle sheet. Rename that sheet, then try again.');
  }
  const missing = columns.filter(column => cols[column.key] === undefined);
  if (missing.length) {
    if (lastColumn + missing.length > sheet.getMaxColumns()) sheet.insertColumnsAfter(sheet.getMaxColumns(), lastColumn + missing.length - sheet.getMaxColumns());
    sheet
      .getRange(1, lastColumn + 1, 1, missing.length)
      .setValues([missing.map(column => column.header)])
      .setFontWeight('bold');
    cols = mapColumns_(headers.concat(missing.map(column => column.header)), columns);
  }
  return { sheet, cols };
}

function mapColumns_(headers, columns) {
  const normalized = headers.map(header => String(header || '').trim().toLowerCase());
  const cols = {};
  columns.forEach(column => {
    const index = normalized.indexOf(column.header.toLowerCase());
    if (index >= 0) cols[column.key] = index;
  });
  return cols;
}

/** A row array for the sheet from {key: value}; text is protected from becoming formulas. */
function mapRow_(cols, values) {
  const width = Math.max.apply(
    null,
    Object.keys(cols).map(key => cols[key] + 1)
  );
  const row = [];
  for (let i = 0; i < width; i++) row.push('');
  Object.keys(values).forEach(key => {
    if (cols[key] !== undefined) row[cols[key]] = cellValue_(values[key]);
  });
  return row;
}

function cellValue_(value) {
  if (value === null || value === undefined) return '';
  return typeof value === 'string' ? sheetText_(value) : value;
}

/** Appends rows in one write, growing the sheet when needed. Returns the row numbers. */
function appendRows_(table, rows, columns, settings) {
  const sheet = table.sheet;
  const width = Math.max.apply(
    null,
    rows.map(row => row.length)
  );
  const first = Math.max(sheet.getLastRow(), 1) + 1;
  const maxRows = sheet.getMaxRows();
  if (first + rows.length - 1 > maxRows) sheet.insertRowsAfter(maxRows, first + rows.length - 1 - maxRows);
  sheet.getRange(first, 1, rows.length, width).setValues(rows.map(row => row.concat(new Array(width - row.length).fill(''))));
  formatRows_(sheet, table.cols, columns, first, rows.length, settings);
  return rows.map((row, index) => first + index);
}

/** Writes single cells of a row (other columns are left untouched). */
function writeCells_(sheet, cols, row, values, columns, settings) {
  Object.keys(values).forEach(key => {
    if (cols[key] !== undefined) sheet.getRange(row, cols[key] + 1).setValue(cellValue_(values[key]));
  });
  formatRows_(sheet, cols, columns.filter(column => values[column.key] !== undefined), row, 1, settings);
}

function formatRows_(sheet, cols, columns, firstRow, rowCount, settings) {
  const money = moneyFormat_(currencyInfo_((settings || readSettings_()).currency));
  columns.forEach(column => {
    const format = column.money ? money : column.format;
    if (format && cols[column.key] !== undefined) sheet.getRange(firstRow, cols[column.key] + 1, rowCount, 1).setNumberFormat(format);
  });
}

/** A new contact ID like CON000007. Callers hold the document lock. */
function generateContactId_() {
  return reserveRecordIds_('CON', CONFIG.CONTACTS_SHEET, 'Contact ID', 6, 1)[0];
}

/** A new reminder ID like REM000007. Callers hold the document lock. */
function generateReminderId_() {
  return reserveRecordIds_('REM', CONFIG.REMINDERS_SHEET, 'Reminder ID', 6, 1)[0];
}

/**
 * Reserves `count` record IDs such as CON000007. Each is one above the highest number found in the
 * sheet's ID column and the highest number ever issued (kept in the document properties), so an ID is
 * never reused, even after rows are deleted or when many records are created in the same moment.
 * @return {Array<string>}
 */
function reserveRecordIds_(prefix, sheetName, idHeader, padding, count) {
  let max = 0;
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (sheet && sheet.getLastRow() > 1) {
    const headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getDisplayValues()[0];
    const found = headers.map(header => String(header).trim().toLowerCase()).indexOf(idHeader.toLowerCase());
    const values = sheet.getRange(2, (found < 0 ? 0 : found) + 1, sheet.getLastRow() - 1, 1).getValues();
    values.forEach(row => {
      const id = String(row[0] === null || row[0] === undefined ? '' : row[0]).trim();
      if (id.indexOf(prefix) === 0) {
        const number = parseInt(id.substring(prefix.length), 10);
        if (!isNaN(number) && number > max) max = number;
      }
    });
  }
  const props = PropertiesService.getDocumentProperties();
  const key = 'MAILMINGLE_SEQ_' + prefix;
  const issued = parseInt(props.getProperty(key) || '0', 10);
  if (!isNaN(issued) && issued > max) max = issued;
  const ids = [];
  for (let i = 1; i <= count; i++) ids.push(prefix + String(max + i).padStart(padding, '0'));
  if (count > 0) props.setProperty(key, String(max + count));
  return ids;
}

/**
 * Text for a cell that stays text: values starting with = + - @ would become formulas (a phone
 * number such as +1 555 0100 breaks), and text that looks like a number or date (0123 456,
 * 06/15) would be converted, so they get a leading apostrophe.
 */
function sheetText_(value) {
  const text = String(value === undefined || value === null ? '' : value);
  if (/^[=+\-@']/.test(text) || /^\s*[\d.,\s()]+%?\s*$/.test(text) || /^\s*\d{1,4}[/.-]\d{1,2}([/.-]\d{1,4})?\b/.test(text) || /^\s*(true|false)\s*$/i.test(text)) {
    return "'" + text;
  }
  return text;
}

/** Runs fn while holding this spreadsheet's lock, so two people cannot change the sheets at once. */
function withDocumentLock_(fn) {
  const lock = LockService.getDocumentLock() || LockService.getUserLock();
  if (!lock.tryLock(30000)) {
    throw new Error('MailMingle is busy with another change in this spreadsheet. Please try again in a moment.');
  }
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------------------
// Values, dates and money
// ---------------------------------------------------------------------------

function getTimeZone_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || Session.getScriptTimeZone();
}

function todayDay_() {
  return Utilities.formatDate(new Date(), getTimeZone_(), 'yyyy-MM-dd');
}

/** Midnight of a yyyy-MM-dd day in the spreadsheet's time zone. */
function dayDate_(day) {
  return Utilities.parseDate(day, getTimeZone_(), 'yyyy-MM-dd');
}

function currentUserEmail_() {
  try {
    return Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || '';
  } catch (error) {
    return '';
  }
}

function canonicalStage_(stage) {
  const wanted = String(stage || '').trim().toLowerCase();
  return CONFIG.PIPELINE_STAGES.filter(name => name.toLowerCase() === wanted)[0] || '';
}

function isBlank_(value) {
  return value === '' || value === null || value === undefined;
}

function isDateValue_(value) {
  return Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value.getTime());
}

function finiteOr_(value, fallback) {
  return isFinite(value) ? value : fallback;
}

function cellText_(value) {
  if (isBlank_(value)) return '';
  if (isDateValue_(value)) return Utilities.formatDate(value, getTimeZone_(), 'yyyy-MM-dd');
  return String(value).trim();
}

/** A number from a cell: numbers, or text such as "5000", "5,000.50" or "$5,000". */
function cellNumber_(value) {
  if (typeof value === 'number') return isFinite(value) ? value : NaN;
  if (typeof value !== 'string') return NaN;
  let text = value.replace(/\s/g, '');
  const negative = /^-/.test(text);
  text = text.replace(/^-/, '').replace(/^[^\d.]+/, '');
  if (/^\d+(\.\d+)?$/.test(text)) return (negative ? -1 : 1) * Number(text);
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) return (negative ? -1 : 1) * Number(text.replace(/,/g, ''));
  return NaN;
}

function cellDay_(value, tz) {
  if (isDateValue_(value)) return Utilities.formatDate(value, tz, 'yyyy-MM-dd');
  const text = String(isBlank_(value) ? '' : value).trim();
  return isValidDayText_(text) ? text : '';
}

function isValidDayText_(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2999 || month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function requireDay_(value, label) {
  const text = String(isBlank_(value) ? '' : value).trim();
  if (!isValidDayText_(text)) throw new Error('Enter a valid ' + label + ' (YYYY-MM-DD).');
  return text;
}

/** Trimmed text with a length limit; line breaks are kept only when multiline is true. */
function cleanText_(value, maxLength, multiline) {
  let text = String(isBlank_(value) ? '' : value);
  text = multiline ? text.replace(/\r\n?/g, '\n') : text.replace(/[\r\n\t]+/g, ' ');
  return text.trim().slice(0, maxLength);
}

function parseJson_(text, fallback) {
  if (!text) return fallback;
  try {
    const parsed = JSON.parse(text);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (error) {
    return fallback;
  }
}

function currencyInfo_(code) {
  const known = CURRENCIES[code] || CURRENCIES.USD;
  return { code: CURRENCIES[code] ? code : 'USD', symbol: known.symbol, decimals: known.decimals };
}

/** Rounds half away from zero to `decimals` places, ignoring binary floating point noise. */
function roundTo_(value, decimals) {
  const number = Number(value);
  if (!isFinite(number)) return 0;
  const factor = Math.pow(10, decimals);
  const scaled = Number((Math.abs(number) * factor).toFixed(6));
  return (number < 0 ? -1 : 1) * (Math.round(scaled) / factor);
}

function formatMoney_(amount, currency) {
  const rounded = roundTo_(amount, currency.decimals);
  const parts = Math.abs(rounded).toFixed(currency.decimals).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (rounded < 0 ? '-' : '') + currency.symbol + parts.join('.');
}

function moneyFormat_(currency) {
  return '"' + currency.symbol.replace(/"/g, '') + '"#,##0' + (currency.decimals ? '.' + '0'.repeat(currency.decimals) : '');
}
