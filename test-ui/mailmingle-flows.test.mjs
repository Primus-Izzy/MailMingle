// Browser test of MailMingle's main flows with realistic data (the generic ui.test.mjs only sees an
// empty spreadsheet): set up, import contacts from pasted CSV, add and edit contacts, change
// stages, set the sender name, send a follow-up to one contact and a mail merge to a stage, save a
// template, add and complete reminders, turn on the daily reminder email, read the pipeline and
// import contacts from labelled Gmail threads (a fake mailbox stands in for GmailApp).
// google.script.run is wired to the real server code running in tools/gas-mock.
//
// Requires Playwright with Chromium: npx playwright install chromium
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createAddonRuntime } from '../tools/gas-mock/index.mjs';
import { loadPlaywright } from '../tools/ui-harness.mjs';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const pw = loadPlaywright();

function bridgeScript(serverFunctions) {
  return `(() => {
    const names = ${JSON.stringify(serverFunctions)};
    window.__pending = 0;
    const runner = (success, failure) => {
      const r = { withSuccessHandler: fn => runner(fn, failure), withFailureHandler: fn => runner(success, fn), withUserObject: () => r };
      for (const name of names) {
        r[name] = (...args) => {
          window.__pending++;
          window.__gasCall(name, JSON.stringify(args)).then(raw => {
            const res = JSON.parse(raw);
            setTimeout(() => {
              window.__pending--;
              if (res.ok) { if (success) success(res.value); }
              else if (failure) failure(new Error(res.error));
              else console.error('google.script.run.' + name + ' failed without a failure handler: ' + res.error);
            }, 0);
          });
        };
      }
      return r;
    };
    window.google = { script: { run: runner(null, null), host: { close() {}, setHeight() {}, setWidth() {} } } };
  })();`;
}

async function openUi(browser, rt, ui) {
  const page = await browser.newPage({ viewport: { width: 300, height: 1100 } });
  const errors = [];
  page.on('pageerror', error => errors.push(`${error.name}: ${error.message}`));
  page.on('console', message => message.type() === 'error' && errors.push(message.text()));
  page.on('dialog', dialog => dialog.accept());
  await page.route('**/*', route => (/^(data:|about:blank)/.test(route.request().url()) ? route.continue() : route.abort()));
  await page.exposeBinding('__gasCall', async (_source, name, json) => {
    try {
      const value = rt.callFromClient(name, ...JSON.parse(json));
      for (const problem of rt.state.clientProblems.splice(0)) errors.push(`unsendable return value from ${problem.fn}(): ${problem.problems.join('; ')}`);
      return JSON.stringify({ ok: true, value: value === undefined ? null : value });
    } catch (error) {
      return JSON.stringify({ ok: false, error: String(error.message) });
    }
  });
  const html = ui.html.replace(/<head[^>]*>/i, head => `${head}<script>${bridgeScript(rt.functionNames().filter(n => !n.endsWith('_')))}</script>`);
  await page.setContent(html, { waitUntil: 'load' });
  await settle(page);
  return { page, errors };
}

async function settle(page) {
  await page.waitForTimeout(50);
  for (let i = 0; i < 200 && (await page.evaluate(() => window.__pending)); i++) await page.waitForTimeout(25);
  await page.waitForTimeout(50);
}

const rowsOf = (rt, name) => {
  const [headers, ...rows] = rt.values(name);
  return rows.map(row => Object.fromEntries(headers.map((h, i) => [h, row[i]])));
};

test('setup, import, contacts, follow-ups, mail merge, templates, reminders and pipeline work in the browser', { skip: !pw && 'playwright is not installed', timeout: 180000 }, async () => {
  const rt = createAddonRuntime(SRC, {
    spreadsheet: { name: 'Clients 2027', sheets: { Notes: [['Clients']] } },
    timeZone: 'Europe/Berlin',
    user: { email: 'owner@studio.example' },
  });
  rt.call('showImportContacts');
  const browser = await pw.chromium.launch();
  try {
    const { page, errors } = await openUi(browser, rt, rt.lastUi());
    const click = async selector => {
      await page.click(selector);
      await settle(page);
    };

    // Not set up yet: a banner instead of an error.
    assert.ok(await page.isVisible('#setup-banner'));
    await click('#setup-btn');
    assert.ok(await page.isHidden('#setup-banner'));
    assert.ok(rt.sheetNames().includes('CRM Contacts'));

    // Import from pasted CSV (the menu item opened the import panel).
    assert.ok(await page.isVisible('#import-panel'));
    await page.selectOption('#import-source', 'paste');
    await page.fill('#import-text', 'Name,Email,Company,Stage,Deal Value\nAna Silva,ana@acme.example,"Acme, Inc.",Lead,"12,000"\nBo Kim,bo@kim.example,,Lead,\nCy Tan,cy(at)initech,Initech,Lead,800\n<img src=x onerror=alert(1)>,mallory@x.example,Evil,Contacted,');
    await click('#import-preview-btn');
    assert.match(await page.textContent('#import-summary'), /4 rows: 3 new, 0 already in your contacts, 1 with problems/);
    assert.equal(await page.textContent('#import-btn'), 'Import 3 contacts');
    await click('#import-btn');
    assert.equal(rowsOf(rt, 'CRM Contacts').length, 3);
    assert.equal(await page.locator('#contactsContainer .contact-item').count(), 3);
    assert.equal(await page.locator('#contactsContainer img').count(), 0, 'names are shown as text');

    // Add a contact, then edit it.
    await click('#add-contact-btn');
    await page.fill('#contact-name', 'Ben Ode');
    await page.fill('#contact-email', 'ben@globex.example');
    await page.fill('#contact-company', 'Globex');
    await page.selectOption('#contact-stage', 'Proposal Sent');
    await page.fill('#contact-value', '5000');
    await click('#contact-save-btn');
    assert.equal(rowsOf(rt, 'CRM Contacts').length, 4);
    await click('#contactsContainer .contact-name:has-text("Ben Ode")');
    assert.equal(await page.inputValue('#contact-value'), '5000');
    await page.fill('#contact-value', '6500');
    await click('#contact-save-btn');
    assert.equal(rowsOf(rt, 'CRM Contacts').find(r => r.Name === 'Ben Ode')['Deal Value'], 6500);

    // Search and change a stage from the list.
    await page.fill('#contact-search', 'mallory');
    assert.equal(await page.locator('#contactsContainer .contact-item').count(), 1);
    await page.fill('#contact-search', '');
    await page.dispatchEvent('#contact-search', 'input');
    await page.selectOption('#contactsContainer .contact-item:has-text("mallory") select', 'Closed Lost');
    await settle(page);
    assert.equal(rowsOf(rt, 'CRM Contacts').find(r => r.Email === 'mallory@x.example')['Pipeline Stage'], 'Closed Lost');

    // Settings: the sender name used by {{YOUR_NAME}}.
    await click('[data-tab="email"]');
    assert.ok(await page.isVisible('#sender-warning'));
    await click('[data-tab="settings"]');
    await page.fill('#settings-name', 'Sam Owner');
    await page.fill('#settings-company', 'Studio North');
    await click('#settings-save-btn');

    // Follow-up to one contact from a template, previewed then sent.
    await click('[data-tab="email"]');
    assert.ok(await page.isHidden('#sender-warning'));
    const ben = rowsOf(rt, 'CRM Contacts').find(r => r.Name === 'Ben Ode')['Contact ID'];
    await page.selectOption('#followUpContact', ben);
    await page.selectOption('#emailTemplate', { label: 'Proposal Follow-up' });
    assert.equal(await page.inputValue('#followUpSubject'), 'Following up on our proposal');
    await page.fill('#followUpMessage', (await page.inputValue('#followUpMessage')).replace('I hope you are well.', 'Thanks for the call today.'));
    await click('#preview-email-btn');
    assert.match(await page.textContent('#email-preview'), /To: ben@globex\.example[\s\S]*Hi Ben,\s+Thanks for the call today\.[\s\S]*for Globex\.[\s\S]*Sam Owner$/);
    await click('#send-email-btn');
    assert.deepEqual(rt.state.emails.map(m => [m.service, m.to, m.name]), [['MailApp', 'ben@globex.example', 'Sam Owner']]);
    assert.equal(rowsOf(rt, 'CRM Contacts').find(r => r.Name === 'Ben Ode')['Last Email Subject'], 'Following up on our proposal');

    // Mail merge to every Lead with a valid address.
    await page.selectOption('#send-mode', 'bulk');
    await page.selectOption('#bulk-stage', 'Lead');
    await page.selectOption('#emailTemplate', { label: 'Check-in' });
    await click('#preview-email-btn');
    const bulkPreview = await page.textContent('#email-preview');
    assert.match(bulkPreview, /2 contacts will get this email/);
    assert.match(bulkPreview, /To: ana@acme\.example\nSubject: Checking in\n\nHi Ana,/);
    await click('#send-email-btn');
    assert.deepEqual(rt.state.emails.slice(1).map(m => m.to), ['ana@acme.example', 'bo@kim.example']);
    assert.match(rt.state.emails[2].body, /^Hi Bo,/);
    assert.equal(rowsOf(rt, 'Email Log').length, 3);

    // Save the current text as a template.
    await page.fill('#followUpSubject', 'Welcome to {{YOUR_COMPANY}}');
    await page.fill('#followUpMessage', 'Hi {{FIRST_NAME|there}}, welcome aboard!');
    await page.fill('#template-name', 'Welcome');
    await click('#save-template-btn');
    assert.ok(rowsOf(rt, 'Email Templates').some(t => t['Template Name'] === 'Welcome' && t.Subject === 'Welcome to {{YOUR_COMPANY}}'));

    // Reminders.
    await click('[data-tab="reminders"]');
    const ana = rowsOf(rt, 'CRM Contacts').find(r => r.Name === 'Ana Silva')['Contact ID'];
    await page.selectOption('#reminder-contact', ana);
    await page.fill('#reminder-action', 'Call Ana about the contract');
    await click('#reminder-add-btn');
    assert.match(await page.textContent('#reminders-list'), /Today\s*\d{4}-\d{2}-\d{2} Call Ana about the contract\s*Ana Silva/);
    await click('#digest-btn');
    assert.match(await page.textContent('#digest-status'), /On: each morning owner@studio\.example gets an email/);
    assert.equal(rt.state.triggers.length, 1);
    await click('#reminders-list button[data-reminder]');
    assert.match(await page.textContent('#reminders-list'), /No reminders due/);

    // Pipeline figures.
    await click('[data-tab="pipeline"]');
    assert.equal(await page.textContent('#totalContacts'), '4');
    assert.equal(await page.textContent('#pipelineValue'), '$18,500.00');
    await click('#stage-list .line[data-stage="Proposal Sent"]');
    assert.equal(await page.locator('#contactsContainer .contact-item').count(), 1);

    // Gmail import from the import panel: a new sender is added, a known one skipped, markup stays text.
    rt.eval(`(function () {
      var threads = [
        { id: 'thr-1', subject: 'Quote request', messages: [{ from: 'Dana Wu <dana@wu-design.example>', date: '2026-03-04T09:00:00Z' }] },
        { id: 'thr-2', subject: 'Re: proposal', messages: [{ from: 'Ana Silva <ana@acme.example>', date: '2026-03-05T09:00:00Z' }] },
        { id: 'thr-3', subject: '<b>bold</b> subject', messages: [{ from: '"<img src=x onerror=alert(2)>" <eve@x.example>', date: '2026-03-06T09:00:00Z' }] },
      ];
      var label = { getThreads: function (start, max) { return threads.slice(start, start + max).map(function (t) { return { getId: function () { return t.id; }, getFirstMessageSubject: function () { return t.subject; }, getMessages: function () { return t.messages.map(function (m) { return { getFrom: function () { return m.from; }, getDate: function () { return new Date(m.date); } }; }); } }; }); } };
      globalThis.GmailApp = {
        getUserLabelByName: function (name) { return name === 'CRM' ? label : null; },
        getMessagesForThreads: function (list) { return list.map(function (t) { return t.getMessages(); }); },
        getAliases: function () { return []; },
      };
    })()`);
    await click('[data-tab="contacts"]');
    await click('#contacts-tab .btn-row button:has-text("Import")');
    await page.selectOption('#import-source', 'gmail');
    assert.ok(await page.isVisible('#import-gmail-btn'));
    assert.ok(await page.isHidden('#import-preview-btn'), 'Gmail needs no column preview');
    await click('#import-gmail-btn');
    const gmailRows = rowsOf(rt, 'CRM Contacts');
    assert.equal(gmailRows.length, 6);
    const dana = gmailRows.find(r => r.Email === 'dana@wu-design.example');
    assert.deepEqual([dana.Name, dana['Lead Source'], dana['Thread ID'], dana['Last Email Subject'], dana.Company], ['Dana Wu', 'Gmail', 'thr-1', 'Quote request', 'wu-design.example']);
    await page.selectOption('#contact-stage-filter', '');
    assert.equal(await page.locator('#contactsContainer .contact-item').count(), 6);
    assert.equal(await page.locator('#contactsContainer img, #contactsContainer b').count(), 0, 'names from Gmail are shown as text');
    assert.ok(await page.isHidden('#import-panel'));
    // Running it again finds nothing new and says so.
    await click('#contacts-tab .btn-row button:has-text("Import")');
    await page.selectOption('#import-source', 'gmail');
    await click('#import-gmail-btn');
    assert.match(await page.textContent('#status-message'), /0 new contact\(s\) imported from 3 labelled thread\(s\)\. 3 sender\(s\) were already in the CRM\./);
    assert.equal(rowsOf(rt, 'CRM Contacts').length, 6);

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
