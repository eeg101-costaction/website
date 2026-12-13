/**
 * EEG101 conflicts of interest register.
 *
 * One Google Apps Script web app, owned by the EEG101 admin account, behind
 * www.eeg101.eu/conflicts-of-interest/:
 *
 *   POST  the website's form sends a declaration (standing, or about a specific
 *         decision) or a report of a possible conflict involving someone else.
 *         It is saved as a row in the private "EEG101 Conflicts of Interest
 *         Register" spreadsheet, the sender gets a confirmation email and the
 *         people in the COI_NOTIFY script property are told.
 *   GET   returns the public register as JSON: for each person, their latest
 *         standing declaration, only if they asked for it to be published AND
 *         the Chair or Vice Chair has ticked "On public register" in the sheet.
 *         Email addresses, declarations about a specific decision, reports and
 *         the reviewers' notes are never sent.
 *
 * It follows the COST rules on conflicts of interests: Rules and Principles for
 * COST Activities (level A, COST 088/21 v2.0, Article 5) and the Annotated Rules
 * for COST Actions (level C, COST 094/21 v4.0, part II), which the Action Grant
 * Agreement (Article 14) applies. In short: everyone involved in an Action's
 * activities must declare a conflict; anyone aware of an undeclared one must
 * disclose it; the Action MC decides whether a conflict exists (its decision is
 * final); a person with a confirmed conflict takes no part in that decision or
 * activity; and failing to declare is a gross breach of the rules.
 *
 * Script properties (Project Settings → Script properties). None of them go in
 * the website repository:
 *   COI_SHEET_ID      set by setUpCoiRegister(); the private spreadsheet.
 *   COI_NEXT          set automatically; the next reference number.
 *   COI_NOTIFY        comma-separated addresses told about each new declaration.
 *   TURNSTILE_SECRET  the Cloudflare Turnstile secret key (the same one as the
 *                     grants script). While empty, there is no robot check.
 *
 * Deploy as a web app: Execute as Me, Who has access Anyone. Paste the /exec
 * URL into coi_register_endpoint in _data/site.yml. See docs/coi-register.md.
 */

const COI_PAGE = 'https://www.eeg101.eu/conflicts-of-interest/';
const COI_PRIVACY = 'https://www.eeg101.eu/privacy/';
const COI_CONTACT = 'eeg101costaction@gmail.com';
const COI_TAB = 'Declarations';

const COI_HEADERS = [
  'Submitted', 'Reference', 'Status', 'On public register', 'Handling agreed', 'Reviewed by',
  'First name', 'Last name', 'Email', 'Institution', 'EEG101 roles', 'Kind of declaration',
  'Nothing to declare', 'Interests', 'Person concerned', 'Decision or activity', 'Type of conflict',
  'What the conflict is', 'Proposed handling', 'Publish on register', 'MC decision and minutes',
  'Reported to COST Administration', 'Interests (data)'
];
const COI_STATUSES = ['New', 'Under review', 'Referred to the MC', 'Resolved', 'No conflict found'];

const COI_ROLES = [
  'Action Chair', 'Vice Chair', 'Grant Holder Scientific Representative', 'Grant Awarding Coordinator',
  'Science Communication Coordinator', 'Working Group leader or co-leader', 'Core Group member',
  'Management Committee member, substitute or observer',
  'Other leadership role (for example Training School, Industry Engagement, EDIA or Community Engagement Lead)',
  'Grant evaluation committee member or grant reviewer', 'Event or Training School organiser',
  'Grant Holder institution staff', 'Working Group member', 'Other'
];
const COI_INTEREST_TYPES = [
  'Employment or appointment',
  'Consultancy, advisory board or paid speaking',
  'Shares, equity or other financial interest in a company',
  'Research funding, equipment or in-kind support from a company',
  'Patents, licences or royalties',
  'Leadership or editorial role in another organisation, journal or project',
  'Close family or personal relationship (relative, spouse, partner, close friend)',
  'Professional dependence, now, recently or soon (for example supervisor, student or line manager)',
  'Working in the same research unit as another EEG101 participant, now or soon',
  'Close cooperation, for example joint publications or grants',
  'Professional competition',
  'Other, including any other reason my judgement could be biased'
];
// These name someone who has not agreed to be published, so the register shows
// only their type.
const COI_PRIVATE_TYPES = COI_INTEREST_TYPES.slice(6, 11);
// The situations COST lists (level A, Article 5.1), for a specific decision.
const COI_CONFLICT_TYPES = [
  'I am an applicant or participant in the same procedure (for example, I applied to the same grant call)',
  'I work, or will work, in the same research unit as someone involved',
  'Close family or personal relationship with someone involved (relative, spouse, partner, close friend)',
  'Professional dependence on someone involved, now, recently or soon (for example supervisor, student or line manager)',
  'Professional competition with someone involved',
  'Close cooperation with someone involved, for example joint publications',
  'I could benefit directly or indirectly',
  'A financial or commercial interest',
  'Another reason I may not be impartial'
];
const COI_KINDS = { standing: 'Standing declaration', specific: 'Specific decision or activity', report: 'Report about someone else' };
const COI_HANDLING = [
  'I will not take part in this decision or activity',
  'I would like to take part: please decide whether this is a conflict',
  'I am not sure: please advise me'
];

const COI_LIMITS = { perHour: 40, perEmailPerHour: 5, minSeconds: 20, interests: 12, text: 1500, short: 200 };
const COI_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

// ---------------------------------------------------------------- setup

// Run once from the editor: creates the private spreadsheet (or tidies the
// existing one) and remembers it.
function setUpCoiRegister() {
  const props = PropertiesService.getScriptProperties();
  let book = null;
  const id = props.getProperty('COI_SHEET_ID');
  if (id) { try { book = SpreadsheetApp.openById(id); } catch (e) { book = null; } }
  if (!book) {
    book = SpreadsheetApp.create('EEG101 Conflicts of Interest Register');
    props.setProperty('COI_SHEET_ID', book.getId());
  }
  let sheet = book.getSheetByName(COI_TAB);
  if (!sheet) {
    sheet = book.insertSheet(COI_TAB);
    const blank = book.getSheetByName('Sheet1');
    if (blank && blank.getLastRow() === 0) book.deleteSheet(blank);
  }
  sheet.getRange(1, 1, 1, COI_HEADERS.length).setValues([COI_HEADERS]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  const rows = Math.max(sheet.getMaxRows() - 1, 1);
  const col = h => COI_HEADERS.indexOf(h) + 1;
  sheet.getRange(2, col('Status'), rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(COI_STATUSES, true).build());
  sheet.hideColumns(col('Interests (data)'));
  Logger.log('Register spreadsheet: ' + book.getUrl());
  return book.getUrl();
}

// Run from the editor to check the register feed without deploying.
function testRegisterFeed() {
  Logger.log(JSON.stringify(publicRegister(), null, 2));
}

// ---------------------------------------------------------------- web app

function doGet() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('coi-register');
  if (cached) return coiJson(JSON.parse(cached));
  const body = { ok: true, entries: publicRegister() };
  try { cache.put('coi-register', JSON.stringify(body), 300); } catch (e) { /* too large to cache */ }
  return coiJson(body);
}

function doPost(e) {
  let payload;
  try { payload = JSON.parse(e && e.postData && e.postData.contents || '{}'); }
  catch (err) { return coiJson({ ok: false, error: 'The declaration could not be read. Please try again.' }); }
  try {
    return coiJson(submitDeclaration(payload));
  } catch (err) {
    return coiJson({ ok: false, error: String(err && err.message || err) });
  }
}

function coiJson(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------------- submissions

function submitDeclaration(payload) {
  payload = payload || {};
  if (payload.website) return { ok: true, reference: '' };   // the hidden trap field
  const started = Number(payload.started);
  if (started && Date.now() - started < COI_LIMITS.minSeconds * 1000) throw new Error('Please check your answers, then submit again.');
  const d = validateDeclaration(payload);
  if (!coiUnderLimit('all', COI_LIMITS.perHour) || !coiUnderLimit('e:' + d.email.toLowerCase(), COI_LIMITS.perEmailPerHour)) {
    throw new Error(`Too many declarations have been sent in the last hour. Please try again later, or email ${COI_CONTACT}.`);
  }
  verifyCoiCaptcha(payload.captcha);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let reference;
  try {
    const sheet = coiSheet();
    const props = PropertiesService.getScriptProperties();
    const number = Number(props.getProperty('COI_NEXT') || Math.max(sheet.getLastRow(), 1));
    props.setProperty('COI_NEXT', String(number + 1));
    reference = 'EEG101-COI-' + String(number).padStart(4, '0');
    const row = {
      'Submitted': new Date(), 'Reference': reference, 'Status': 'New', 'On public register': false,
      'Handling agreed': '', 'Reviewed by': '',
      'First name': d.first_name, 'Last name': d.last_name, 'Email': d.email, 'Institution': d.institution,
      'EEG101 roles': d.roles.join('; '), 'Kind of declaration': COI_KINDS[d.kind],
      'Nothing to declare': d.kind === 'standing' ? (d.nothing ? 'Yes' : 'No') : '',
      'Interests': d.interests.map(interestLine).join('\n'),
      'Person concerned': d.person, 'Decision or activity': d.decision, 'Type of conflict': d.conflict_types.join('\n'),
      'What the conflict is': d.conflict, 'Proposed handling': d.handling,
      'Publish on register': d.kind === 'standing' ? (d.publish ? 'Yes' : 'No') : 'No (never published)',
      'MC decision and minutes': '', 'Reported to COST Administration': '',
      'Interests (data)': JSON.stringify(d.interests)
    };
    sheet.appendRow(COI_HEADERS.map(h => row[h]));
    // Added row by row: pre-filled checkboxes would make appendRow skip to the bottom.
    sheet.getRange(sheet.getLastRow(), COI_HEADERS.indexOf('On public register') + 1).insertCheckboxes();
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('coi-register');
  coiTrySend(() => sendDeclarantEmail(d, reference));
  coiTrySend(() => sendNotifyEmail(d, reference));
  return {
    ok: true, reference: reference,
    message: d.kind === 'report'
      ? 'Thank you. Your report has been recorded and will be handled in confidence by the Chair or Vice Chair. The person concerned will be given the chance to respond, as the COST rules require.'
      : d.kind === 'standing' && d.publish
        ? 'Thank you. Your declaration has been recorded and will appear on the public register once the Chair or Vice Chair has checked it.'
        : d.kind === 'specific'
          ? 'Thank you. Your declaration has been recorded. Please do not take part in the decision or activity until you hear back.'
          : 'Thank you. Your declaration has been recorded, and the Chair or Vice Chair will be in touch if anything needs to be agreed.'
  };
}

function validateDeclaration(p) {
  const text = (v, max) => String(v == null ? '' : v).replace(/\s+$/g, '').replace(/^\s+/g, '').slice(0, max || COI_LIMITS.text);
  const need = (v, label) => { if (!v) throw new Error(`Please fill in ${label}.`); return v; };
  const d = {
    first_name: need(text(p.first_name, COI_LIMITS.short), 'your first name'),
    last_name: need(text(p.last_name, COI_LIMITS.short), 'your last name'),
    email: need(text(p.email, COI_LIMITS.short), 'your email address'),
    institution: need(text(p.institution, COI_LIMITS.short), 'your institution'),
    kind: COI_KINDS[p.kind] ? String(p.kind) : '',
    roles: [].concat(p.roles || []).map(r => text(r, COI_LIMITS.short)).filter(r => COI_ROLES.indexOf(r) >= 0),
    nothing: p.nothing === true || p.nothing === 'yes',
    publish: p.publish === true || p.publish === 'yes',
    interests: [], person: '', decision: '', conflict_types: [], conflict: '', handling: ''
  };
  if (!COI_EMAIL.test(d.email)) throw new Error('Please enter a valid email address.');
  if (!d.kind) throw new Error('Please choose what kind of declaration this is.');
  if (!d.roles.length) throw new Error('Please tick at least one EEG101 role.');
  const other = text(p.role_other, COI_LIMITS.short);
  if (d.roles.indexOf('Other') >= 0) d.roles[d.roles.indexOf('Other')] = 'Other: ' + need(other, 'your other role');

  const list = [].concat(p.interests || []).slice(0, COI_LIMITS.interests + 1);
  if (list.length > COI_LIMITS.interests) throw new Error(`Please declare at most ${COI_LIMITS.interests} interests here, and email the rest to ${COI_CONTACT}.`);
  d.interests = list.map((x, i) => {
    x = x || {};
    const n = list.length > 1 ? ` for interest ${i + 1}` : '';
    const type = text(x.type, COI_LIMITS.short);
    if (COI_INTEREST_TYPES.indexOf(type) < 0) throw new Error(`Please choose the type of interest${n}.`);
    return {
      type: type,
      organisation: need(text(x.organisation, COI_LIMITS.short), `the organisation or person${n}`),
      description: need(text(x.description), `a description${n}`),
      relevance: text(x.relevance),
      paid: x.paid === 'yes' ? 'Paid' : (x.paid === 'no' ? 'Unpaid' : ''),
      period: text(x.period, COI_LIMITS.short)
    };
  });

  if (d.kind === 'standing') {
    if (d.nothing && d.interests.length) throw new Error('You ticked "I have nothing to declare" but also listed interests. Please do one or the other.');
    if (!d.nothing && !d.interests.length) throw new Error('Please list at least one interest, or tick "I have nothing to declare".');
  } else {
    d.nothing = false; d.publish = false; d.interests = [];
    if (d.kind === 'report') d.person = need(text(p.person, COI_LIMITS.short), 'who the possible conflict involves');
    d.decision = need(text(p.decision), 'the decision or activity this is about');
    d.conflict_types = [].concat(p.conflict_types || []).map(t => text(t, COI_LIMITS.short)).filter(t => COI_CONFLICT_TYPES.indexOf(t) >= 0);
    if (d.kind === 'specific' && !d.conflict_types.length) throw new Error('Please tick what best describes the conflict.');
    d.conflict = need(text(p.conflict), d.kind === 'report' ? 'what you know' : 'what the conflict is');
    if (d.kind === 'specific') {
      d.handling = text(p.handling, COI_LIMITS.short);
      if (COI_HANDLING.indexOf(d.handling) < 0) throw new Error('Please choose what you propose to do.');
    }
  }
  if (p.accurate !== true && p.accurate !== 'yes') throw new Error(d.kind === 'report' ? 'Please confirm that you are making this report in good faith.' : 'Please confirm that the declaration is complete and accurate.');
  if (p.privacy !== true && p.privacy !== 'yes') throw new Error('Please tick the privacy consent box.');
  return d;
}

function interestLine(x) {
  return [x.type, x.organisation, x.description, x.relevance && ('Relevance: ' + x.relevance), x.paid, x.period]
    .filter(Boolean).join(' | ');
}

function coiUnderLimit(what, limit) {
  const cache = CacheService.getScriptCache();
  const key = `coi:${what}:${Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH')}`;
  const n = Number(cache.get(key) || 0);
  if (n >= limit) return false;
  cache.put(key, String(n + 1), 3700);
  return true;
}

function verifyCoiCaptcha(token) {
  const secret = PropertiesService.getScriptProperties().getProperty('TURNSTILE_SECRET');
  if (!secret) return;
  if (!token) throw new Error('Please confirm you are not a robot, then submit again.');
  let ok = false;
  try {
    const reply = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',
      { method: 'post', payload: { secret: secret, response: String(token) }, muteHttpExceptions: true });
    ok = JSON.parse(reply.getContentText()).success === true;
  } catch (e) { ok = false; }
  if (!ok) throw new Error('The check that you are not a robot did not work. Please submit again.');
}

// ---------------------------------------------------------------- the public register

function publicRegister() {
  const sheet = coiSheet();
  if (sheet.getLastRow() < 2) return [];
  const values = sheet.getRange(1, 1, sheet.getLastRow(), COI_HEADERS.length).getValues();
  const head = values[0];
  const at = h => head.indexOf(h);
  const byPerson = {};
  values.slice(1).forEach(r => {
    if (String(r[at('Kind of declaration')]) !== COI_KINDS.standing) return;
    const email = String(r[at('Email')]).trim().toLowerCase();
    if (!email) return;
    (byPerson[email] = byPerson[email] || []).push(r);
  });
  const entries = [];
  Object.keys(byPerson).forEach(email => {
    const rows = byPerson[email].sort((a, b) => new Date(a[at('Submitted')]) - new Date(b[at('Submitted')]));
    // Their latest declaration decides whether they are published at all; it
    // is shown once checked, and until then their last checked one is.
    if (String(rows[rows.length - 1][at('Publish on register')]) !== 'Yes') return;
    const shown = rows.filter(r => isTicked(r[at('On public register')]) && String(r[at('Publish on register')]) === 'Yes').pop();
    if (!shown) return;
    let interests = [];
    try { interests = JSON.parse(shown[at('Interests (data)')] || '[]'); } catch (e) { interests = []; }
    entries.push({
      name: `${shown[at('First name')]} ${shown[at('Last name')]}`.trim(),
      last_name: String(shown[at('Last name')]),
      institution: String(shown[at('Institution')]),
      roles: String(shown[at('EEG101 roles')]),
      declared: Utilities.formatDate(new Date(shown[at('Submitted')]), 'Europe/Brussels', 'yyyy-MM-dd'),
      nothing_to_declare: String(shown[at('Nothing to declare')]) === 'Yes',
      // A relationship names someone who has not agreed to be published, so
      // only its type is shown.
      interests: interests.map(x => COI_PRIVATE_TYPES.indexOf(x.type) >= 0
        ? { type: x.type, organisation: '', description: 'Details held privately by the Chair and Vice Chair.', paid: '', period: x.period }
        : { type: x.type, organisation: x.organisation, description: x.description, paid: x.paid, period: x.period })
    });
  });
  return entries.sort((a, b) => a.last_name.localeCompare(b.last_name) || a.name.localeCompare(b.name))
    .map(x => { delete x.last_name; return x; });
}

function isTicked(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }

function coiSheet() {
  const id = PropertiesService.getScriptProperties().getProperty('COI_SHEET_ID');
  if (!id) throw new Error('The register is not set up yet. Please email ' + COI_CONTACT + '.');
  const sheet = SpreadsheetApp.openById(id).getSheetByName(COI_TAB);
  if (!sheet) throw new Error('The register is not set up yet. Please email ' + COI_CONTACT + '.');
  return sheet;
}

// ---------------------------------------------------------------- email

function coiTrySend(send) {
  try { send(); } catch (e) { console.warn('Email not sent: ' + (e && e.message)); }
}

function coiEscape(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function declarationSummaryHtml(d, reference) {
  const rows = [['Reference', reference], ['Name', `${d.first_name} ${d.last_name}`], ['Institution', d.institution],
    ['EEG101 roles', d.roles.join('; ')], ['Kind', COI_KINDS[d.kind]]];
  if (d.kind === 'standing') {
    rows.push(['Nothing to declare', d.nothing ? 'Yes' : 'No']);
    rows.push(['Publish on the public register', d.publish ? 'Yes, once checked' : 'No']);
  } else {
    if (d.kind === 'report') rows.push(['Person concerned', d.person]);
    rows.push(['Decision or activity', d.decision]);
    if (d.conflict_types.length) rows.push(['Type of conflict', d.conflict_types.join('\n')]);
    rows.push([d.kind === 'report' ? 'What they know' : 'What the conflict is', d.conflict]);
    if (d.kind === 'specific') rows.push(['Proposed handling', d.handling]);
  }
  const table = '<table cellpadding="6" style="border-collapse:collapse;font-size:14px">' +
    rows.map(r => `<tr><td style="color:#5a5a7a;vertical-align:top">${coiEscape(r[0])}</td><td>${coiEscape(r[1]).replace(/\n/g, '<br>')}</td></tr>`).join('') + '</table>';
  const interests = d.interests.length
    ? '<p><strong>Interests declared</strong></p><ol>' + d.interests.map(x => `<li>${coiEscape(interestLine(x))}</li>`).join('') + '</ol>'
    : '';
  return table + interests;
}

function sendDeclarantEmail(d, reference) {
  const what = d.kind === 'report' ? 'report of a possible conflict of interests' : 'declaration of interests';
  const next = {
    standing: `The Chair or Vice Chair will look at it and contact you if anything needs to be agreed. Please send a new declaration from <a href="${COI_PAGE}">${COI_PAGE}</a> whenever your interests change, and at least once a year. A new standing declaration replaces your previous one on the register.`,
    specific: 'Please do not take part in this decision or activity until you hear back. The Chair or Vice Chair will look at it, and where needed the Management Committee will decide whether a conflict exists, without you taking part in that discussion. If a conflict is confirmed, you will be asked not to take part.',
    report: 'The Chair or Vice Chair will handle it in confidence. As the COST rules require, the person concerned will be given the chance to respond, and where needed the Management Committee will decide whether a conflict exists.'
  }[d.kind];
  const html = `<div style="font-family:Georgia,serif;color:#1a1a2e;max-width:640px">
<p>Dear ${coiEscape(d.first_name)},</p>
<p>Thank you for your ${what} to EEG101 (COST Action CA24148). This is a copy for your records.</p>
${declarationSummaryHtml(d, reference)}
<p>${next}</p>
<p>If you did not send this, or want it corrected or withdrawn, reply to ${COI_CONTACT}. How we handle your details: <a href="${COI_PRIVACY}">${COI_PRIVACY}</a>.</p>
<p>EEG101 Core Group</p></div>`;
  MailApp.sendEmail({ to: d.email, subject: `EEG101 ${what} received (${reference})`, htmlBody: html, name: 'EEG101 COST Action', replyTo: COI_CONTACT });
}

function sendNotifyEmail(d, reference) {
  const to = String(PropertiesService.getScriptProperties().getProperty('COI_NOTIFY') || '')
    .split(',').map(s => s.trim()).filter(s => COI_EMAIL.test(s));
  if (!to.length) return;
  const url = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('COI_SHEET_ID')).getUrl();
  const decide = 'If it is clear and the person steps aside, record that in "Handling agreed". If whether a conflict exists needs deciding, refer it to the Management Committee (the person concerned leaves that discussion; the MC decision is final), and record the decision and minutes reference. Report confirmed conflicts to the COST Administration (via the Scientific Officer) and note it in "Reported to COST Administration". If it concerns the Chair, the Vice Chair handles it, and the other way round.';
  const todo = {
    standing: (d.publish ? 'They asked to be on the public register: check it, then tick "On public register". ' : 'They did not ask to be on the public register. ') + 'Check whether any interest conflicts with a current EEG101 decision or role.',
    specific: 'It is about a specific decision or activity. ' + decide,
    report: 'It is a report about someone else, to be handled in confidence. Write to the person concerned and give them the chance to disclose the interest and any facts. ' + decide
  }[d.kind];
  const html = `<div style="font-family:Georgia,serif;color:#1a1a2e;max-width:640px">
<p>A new ${coiEscape(COI_KINDS[d.kind].toLowerCase())} has been submitted to the conflicts of interest register. ${coiEscape(todo)}</p>
${declarationSummaryHtml(d, reference)}
<p><a href="${url}">Open the register spreadsheet</a></p></div>`;
  MailApp.sendEmail({ to: to.join(','), subject: `New EEG101 COI register entry: ${reference} (${COI_KINDS[d.kind]})`, htmlBody: html, name: 'EEG101 COI register', replyTo: d.email });
}
