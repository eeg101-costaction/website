/*
 * Tests for the COI register Apps Script, with in-memory fakes of the Google
 * services it uses:  node scripts/google-apps-script/coi-test/run.cjs
 */
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const code = fs.readFileSync(path.join(__dirname, '..', 'coi-register.gs'), 'utf8');

function load(clockStart) {
  let now = new Date(clockStart || '2026-12-13T10:00:00Z').getTime();
  const props = {}, mail = [], cache = {}, books = {};
  class Range {
    constructor(s, r, c, nr, nc) { Object.assign(this, { s, r, c, nr: nr || 1, nc: nc || 1 }); }
    getValues() { return Array.from({ length: this.nr }, (_, i) => Array.from({ length: this.nc }, (_, j) => { const row = this.s.rows[this.r - 1 + i] || []; const v = row[this.c - 1 + j]; return v === undefined ? '' : v; })); }
    setValues(v) { v.forEach((row, i) => { const t = this.s.rows[this.r - 1 + i] = this.s.rows[this.r - 1 + i] || []; row.forEach((x, j) => { t[this.c - 1 + j] = x; }); }); return this; }
    setFontWeight() { return this; } setDataValidation() { return this; }
    insertCheckboxes() { this.s.checkboxes.push([this.r, this.c]); return this; }
  }
  class Sheet {
    constructor(n) { this.name = n; this.rows = []; this.checkboxes = []; }
    getLastRow() { return this.rows.length; } getMaxRows() { return 1000; }
    getRange(r, c, nr, nc) { return new Range(this, r, c, nr, nc); }
    appendRow(v) { this.rows.push(v.slice()); } setFrozenRows() {} hideColumns() {}
  }
  class Book {
    constructor() { this.id = 'book' + Object.keys(books).length; this.tabs = [new Sheet('Sheet1')]; books[this.id] = this; }
    getId() { return this.id; } getUrl() { return 'https://docs.google.com/spreadsheets/d/' + this.id; }
    getSheetByName(n) { return this.tabs.find(t => t.name === n) || null; }
    insertSheet(n) { const s = new Sheet(n); this.tabs.push(s); return s; }
    deleteSheet(s) { this.tabs = this.tabs.filter(t => t !== s); }
  }
  const RealDate = Date;
  class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  const ctx = {
    Date: FakeDate, JSON, Math, String, Number, Object, Array, console: { warn() {}, log() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    SpreadsheetApp: {
      create: () => new Book(), openById: id => { if (!books[id]) throw new Error('no'); return books[id]; },
      newDataValidation: () => ({ requireValueInList() { return this; }, build() { return {}; } })
    },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { formatDate: (d, tz, f) => f === 'yyyy-MM-dd' ? new RealDate(d).toISOString().slice(0, 10) : new RealDate(d).toISOString().slice(0, 13) },
    MailApp: { sendEmail: m => mail.push(m) },
    UrlFetchApp: { fetch: () => ({ getContentText: () => JSON.stringify({ success: ctx.captchaOk }) }) },
    ContentService: { createTextOutput: t => ({ text: t, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    Logger: { log() {} }, captchaOk: true
  };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  ctx.setUpCoiRegister();
  const sheet = () => books[props.COI_SHEET_ID].getSheetByName('Declarations');
  return { ctx, props, mail, cache, sheet, tick: s => { now += s * 1000; } };
}

const base = (over) => Object.assign({
  started: new Date('2026-12-13T09:00:00Z').getTime(), first_name: 'Ada', last_name: 'Byron', email: 'ada@example.org',
  institution: 'Uni', roles: ['Core Group member'], kind: 'standing', nothing: false, publish: true,
  interests: [{ type: 'Consultancy, advisory board or paid speaking', organisation: 'EEGCo', description: 'Advisory board', relevance: 'Makes EEG caps', paid: 'yes', period: '2024 to present' }],
  accurate: true, privacy: true
}, over || {});
const post = (g, p) => JSON.parse(g.ctx.doPost({ postData: { contents: JSON.stringify(p) } }).text);
const feed = g => JSON.parse(g.ctx.doGet().text);
const col = (g, h) => g.sheet().rows[0].indexOf(h);
const tickRow = (g, n) => { g.sheet().rows[n][col(g, 'On public register')] = true; delete g.cache['coi-register']; };

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n     ', e.stack.split('\n').slice(0, 3).join('\n      ')); process.exitCode = 1; } };

test('a standing declaration is saved, emailed, and numbered', () => {
  const g = load(); g.props.COI_NOTIFY = 'chair@example.org, bad';
  const r = post(g, base());
  assert.strictEqual(r.ok, true, r.error); assert.strictEqual(r.reference, 'EEG101-COI-0001');
  const row = g.sheet().rows[1];
  assert.strictEqual(row[col(g, 'Status')], 'New'); assert.strictEqual(row[col(g, 'On public register')], false);
  assert.match(row[col(g, 'Interests')], /EEGCo \| Advisory board \| Relevance: Makes EEG caps \| Paid/);
  assert.strictEqual(g.mail.length, 2); assert.strictEqual(g.mail[0].to, 'ada@example.org'); assert.strictEqual(g.mail[1].to, 'chair@example.org');
  assert.deepStrictEqual(g.sheet().checkboxes.slice(-1)[0], [2, col(g, 'On public register') + 1]);
  assert.strictEqual(post(g, base({ email: 'b@example.org' })).reference, 'EEG101-COI-0002');
});

test('nothing is published until ticked, and email/relevance are never sent', () => {
  const g = load();
  post(g, base());
  assert.deepStrictEqual(feed(g).entries, []);
  tickRow(g, 1);
  const e = feed(g).entries;
  assert.strictEqual(e.length, 1); assert.strictEqual(e[0].name, 'Ada Byron');
  const text = JSON.stringify(e);
  assert.ok(!/ada@example|Makes EEG caps/.test(text), text);
});

test('a newer declaration replaces the old once ticked; old shows meanwhile', () => {
  const g = load();
  post(g, base()); tickRow(g, 1); g.tick(3600);
  post(g, base({ interests: [{ type: 'Patents, licences or royalties', organisation: 'Uni', description: 'Patent on dry electrodes' }] }));
  delete g.cache['coi-register'];
  assert.strictEqual(feed(g).entries[0].interests[0].organisation, 'EEGCo');
  tickRow(g, 2);
  assert.strictEqual(feed(g).entries[0].interests[0].type, 'Patents, licences or royalties');
});

test('a newer declaration without publish removes the person at once', () => {
  const g = load();
  post(g, base()); tickRow(g, 1); g.tick(3600);
  post(g, base({ publish: false }));
  assert.deepStrictEqual(feed(g).entries, []);
});

test('relationships with other people are published by type only', () => {
  const g = load();
  const kinds = [
    'Close family or personal relationship (relative, spouse, partner, close friend)',
    'Professional dependence, now, recently or soon (for example supervisor, student or line manager)',
    'Working in the same research unit as another EEG101 participant, now or soon',
    'Close cooperation, for example joint publications or grants',
    'Professional competition'];
  post(g, base({ interests: kinds.map((t, i) => ({ type: t, organisation: 'Jo Bloggs ' + i, description: 'Secret detail ' + i })).concat([{ type: 'Patents, licences or royalties', organisation: 'Uni', description: 'Dry electrode patent' }]) }));
  tickRow(g, 1);
  const e = feed(g).entries[0];
  const text = JSON.stringify(e);
  assert.ok(!/Jo Bloggs|Secret detail/.test(text), text);
  assert.strictEqual(e.interests.length, 6); assert.match(text, /Dry electrode patent/);
});

test('a report about someone else is saved, never published, and needs who and what', () => {
  const g = load(); g.props.COI_NOTIFY = 'chair@example.org';
  const r = post(g, base({ kind: 'report', interests: [], person: 'Sam Smith', decision: 'Grant call 2027', conflict: 'Sam reviewed their partner', conflict_types: [] }));
  assert.strictEqual(r.ok, true, r.error); assert.match(r.message, /in confidence/);
  const row = g.sheet().rows[1];
  assert.strictEqual(row[col(g, 'Kind of declaration')], 'Report about someone else');
  assert.strictEqual(row[col(g, 'Person concerned')], 'Sam Smith');
  assert.strictEqual(row[col(g, 'Proposed handling')], '');
  tickRow(g, 1); assert.deepStrictEqual(feed(g).entries, []);
  assert.match(g.mail[0].subject, /report of a possible conflict/); assert.match(g.mail[1].htmlBody, /Management Committee/);
  assert.match(post(g, base({ kind: 'report', interests: [], decision: 'x', conflict: 'y' })).error, /who the possible conflict involves/);
  assert.match(post(g, base({ kind: 'report', interests: [], person: 'Sam', decision: 'x', conflict: 'y', accurate: false })).error, /good faith/);
});

test('specific declarations are never published', () => {
  const g = load();
  const r = post(g, base({ kind: 'specific', interests: [], decision: 'STSM call 2027', conflict: 'My student applied', handling: 'I will not take part in this decision or activity',
    conflict_types: ['Professional dependence on someone involved, now, recently or soon (for example supervisor, student or line manager)', 'Not a real type'] }));
  assert.strictEqual(r.ok, true, r.error);
  tickRow(g, 1);
  assert.deepStrictEqual(feed(g).entries, []);
  assert.match(g.sheet().rows[1][col(g, 'Publish on register')], /never published/);
  assert.strictEqual(g.sheet().rows[1][col(g, 'Type of conflict')], 'Professional dependence on someone involved, now, recently or soon (for example supervisor, student or line manager)');
  assert.match(g.mail[0].htmlBody, /do not take part/);
});

test('nothing to declare', () => {
  const g = load();
  assert.strictEqual(post(g, base({ nothing: true, interests: [] })).ok, true);
  tickRow(g, 1);
  assert.strictEqual(feed(g).entries[0].nothing_to_declare, true);
});

test('validation', () => {
  const g = load();
  const bad = (over, re) => { const r = post(g, base(over)); assert.strictEqual(r.ok, false); assert.match(r.error, re); };
  bad({ email: 'nope' }, /valid email/);
  bad({ roles: ['Emperor'] }, /role/);
  bad({ roles: ['Other'] }, /other role/);
  bad({ nothing: true }, /one or the other/);
  bad({ interests: [] }, /at least one interest/);
  bad({ interests: [{ type: 'Bribes', organisation: 'x', description: 'y' }] }, /type of interest/);
  const types = ['Professional competition with someone involved'];
  bad({ kind: 'specific', decision: 'x', conflict: 'y', handling: 'whatever', conflict_types: types }, /propose/);
  bad({ kind: 'specific', decision: 'x', conflict: 'y', handling: 'I will not take part in this decision or activity' }, /describes the conflict/);
  bad({ kind: 'nonsense' }, /what kind/);
  bad({ accurate: false }, /complete and accurate/);
  bad({ privacy: false }, /privacy/);
  bad({ started: Date.now() }, /check your answers/);
  assert.strictEqual(g.sheet().rows.length, 1);
});

test('robot check and trap field', () => {
  const g = load(); g.props.TURNSTILE_SECRET = 's';
  assert.match(post(g, base()).error, /not a robot/);
  g.ctx.captchaOk = false; assert.match(post(g, base({ captcha: 't' })).error, /did not work/);
  g.ctx.captchaOk = true; assert.strictEqual(post(g, base({ captcha: 't' })).ok, true);
  assert.strictEqual(post(g, base({ website: 'spam' })).ok, true);
  assert.strictEqual(g.sheet().rows.length, 2);
});

test('rate limit per email', () => {
  const g = load();
  for (let i = 0; i < 5; i++) assert.strictEqual(post(g, base()).ok, true);
  assert.match(post(g, base()).error, /Too many/);
});

console.log(`\n${passed} passed`);
