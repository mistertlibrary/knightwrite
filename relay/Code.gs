const FALLBACK = {
  alpha: { teacher: 'sthompson@westex.org', cc: '', folder: '', label: 'KnightWrite alpha', teacherCode: '', spellcheck: false, active: true }
};
const HEADERS = ['Code', 'Teacher email', 'CC', 'Drive folder', 'Label', 'Teacher code', 'Spellcheck', 'Active'];
const MAX_TIMER_MS = 6 * 3600000;
const MAX_FAILS = 10;
const CHECKS = ['Spellcheck', 'Active'];
const MAX_CHARS = 15000000;
const PER_MINUTE = 90;
const TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  rtf: 'application/rtf'
};

function setup() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  let ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('KnightWrite settings');
    const sh = ss.getSheets()[0];
    sh.setName('Classes');
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    const rows = Object.keys(FALLBACK).map(k => HEADERS.map(h => ({ 'Code': k, 'Teacher email': FALLBACK[k].teacher, 'CC': FALLBACK[k].cc, 'Drive folder': FALLBACK[k].folder, 'Label': FALLBACK[k].label, 'Teacher code': FALLBACK[k].teacherCode, 'Spellcheck': FALLBACK[k].spellcheck, 'Active': FALLBACK[k].active })[h]));
    sh.getRange(2, 1, rows.length, HEADERS.length).setValues(rows);
    sh.setFrozenRows(1);
    props.setProperty('SHEET_ID', ss.getId());
  }
  const sh = ss.getSheets()[0];
  const have = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(h => String(h).trim());
  HEADERS.forEach(h => {
    if (have.indexOf(h) < 0) { have.push(h); sh.getRange(1, have.length).setValue(h).setFontWeight('bold'); }
  });
  CHECKS.forEach(h => sh.getRange(2, have.indexOf(h) + 1, 200, 1).insertCheckboxes());
  sh.autoResizeColumns(1, have.length);
  CacheService.getScriptCache().remove('settings');
  console.log('Settings sheet: ' + ss.getUrl());
  return ss.getUrl();
}

function classes() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('settings');
  if (hit) return JSON.parse(hit);
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) return FALLBACK;
  const range = SpreadsheetApp.openById(id).getSheets()[0].getDataRange();
  const values = range.getValues();
  let rich = null;
  try { rich = range.getRichTextValues(); } catch (e) { rich = null; }
  const head = values[0].map(h => String(h).trim());
  const col = h => head.indexOf(h);
  const cell = (r, h) => col(h) < 0 ? '' : r[col(h)];
  const out = {};
  values.slice(1).forEach((r, i) => {
    const code = String(cell(r, 'Code') || '').trim().toLowerCase();
    if (!code) return;
    out[code] = {
      teacher: String(cell(r, 'Teacher email') || '').trim(),
      cc: String(cell(r, 'CC') || '').trim(),
      folder: folderCell(r, rich ? rich[i + 1] : null, col('Drive folder')),
      label: String(cell(r, 'Label') || '').trim() || code,
      teacherCode: String(cell(r, 'Teacher code') || '').trim(),
      spellcheck: cell(r, 'Spellcheck') === true,
      active: col('Active') < 0 ? true : cell(r, 'Active') === true
    };
  });
  cache.put('settings', JSON.stringify(out), 60);
  return out;
}

function findClass(code) {
  const c = classes()[String(code || '').trim().toLowerCase()];
  return c && c.active ? c : null;
}

function timerEnd(code) {
  const v = Number(PropertiesService.getScriptProperties().getProperty('timer:' + code) || 0);
  return v > Date.now() - 3600000 ? v : 0;
}

function doGet(e) {
  try {
    const code = e && e.parameter && e.parameter.instance;
    if (!code) return out({ ok: true, service: 'KnightWrite relay' });
    const key = String(code).trim().toLowerCase();
    const c = findClass(key);
    if (!c) return out({ ok: false, error: 'unknown_instance' });
    return out({ ok: true, settings: { spellcheck: c.spellcheck, label: c.label, timerEnd: timerEnd(key) }, now: Date.now() });
  } catch (err) {
    console.error(err);
    return out({ ok: false, error: 'server' });
  }
}

function teacherAction(p) {
  const key = String(p.instance || '').trim().toLowerCase();
  const c = findClass(key);
  if (!c) return out({ ok: false, error: 'unknown_instance' });
  if (!c.teacherCode) return out({ ok: false, error: 'no_teacher_code' });
  const cache = CacheService.getScriptCache();
  const failKey = 'f:' + key;
  const fails = Number(cache.get(failKey) || 0);
  if (fails >= MAX_FAILS) return out({ ok: false, error: 'locked' });
  if (String(p.code || '').trim() !== c.teacherCode) {
    cache.put(failKey, String(fails + 1), 600);
    return out({ ok: false, error: 'bad_code' });
  }
  const props = PropertiesService.getScriptProperties();
  if (p.action === 'timer') {
    const end = Number(p.endAt) || 0;
    if (end && (end < Date.now() || end > Date.now() + MAX_TIMER_MS)) return out({ ok: false, error: 'bad_time' });
    if (end) props.setProperty('timer:' + key, String(end)); else props.deleteProperty('timer:' + key);
  }
  return out({ ok: true, label: c.label, timerEnd: timerEnd(key), now: Date.now() });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '';
    if (!raw || raw.length > MAX_CHARS) return out({ ok: false, error: 'too_large' });
    const p = JSON.parse(raw);
    if (p.action === 'teacher' || p.action === 'timer') return teacherAction(p);
    const inst = findClass(p.instance);
    if (!inst) return out({ ok: false, error: 'unknown_instance' });
    const to = emails(inst.teacher), cc = emails(inst.cc), folderId = folderOf(inst.folder);
    const folderBad = inst.folder && !folderId;
    if (!to.length && !folderId) return out({ ok: false, error: 'no_destination' });
    const receipt = String(p.receipt || '');
    if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(receipt)) return out({ ok: false, error: 'bad_receipt' });
    const st = p.student || {};
    const first = clip(st.first, 60), last = clip(st.last, 60);
    if (!first || !last) return out({ ok: false, error: 'missing_name' });

    const cache = CacheService.getScriptCache();
    if (cache.get('r:' + receipt)) return out({ ok: true, receipt: receipt, duplicate: true });

    const lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      const key = 'n:' + String(p.instance).trim().toLowerCase() + ':' + Math.floor(Date.now() / 60000);
      const n = Number(cache.get(key) || 0);
      if (n >= PER_MINUTE) return out({ ok: false, error: 'busy' });
      cache.put(key, String(n + 1), 120);
    } finally {
      lock.releaseLock();
    }
    if (MailApp.getRemainingDailyQuota() < 1) return out({ ok: false, error: 'quota' });

    const title = cleanName(p.title, 60) || 'Untitled';
    const person = cleanName(last + ', ' + first, 80);
    const files = (p.files || []).slice(0, 3).filter(f => TYPES[f.type]).map(f =>
      Utilities.newBlob(Utilities.base64Decode(String(f.data || '')), TYPES[f.type], person + ' - ' + title + '.' + f.type));
    if (!files.length) return out({ ok: false, error: 'no_files' });

    const name = first + ' ' + last;
    let saved = '';
    if (folderId) {
      try {
        const classFolder = DriveApp.getFolderById(folderId);
        const folder = studentFolder(classFolder, person);
        const stamp = Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd HH.mm');
        const base = stamp + (p.flag ? ' FLAG ' : ' ') + title + ' (' + receipt + ')';
        files.forEach(f => folder.createFile(f.copyBlob().setName(base + '.' + f.getName().split('.').pop())));
        if (p.report) folder.createFile(base + ' process.txt', String(p.report).slice(0, 20000), 'text/plain');
        saved = 'Saved to Drive: ' + classFolder.getName() + ' / ' + person;
      } catch (err) {
        console.error(err);
        if (!to.length) return out({ ok: false, error: 'drive' });
        saved = 'Not saved to Drive. Check the folder in the settings Sheet.';
      }
    }
    if (!to.length) {
      cache.put('r:' + receipt, '1', 21600);
      return out({ ok: true, receipt: receipt });
    }
    const when = Utilities.formatDate(new Date(), 'America/New_York', 'MMM d, yyyy h:mm a');
    const env = p.env && p.env.label ? clip(p.env.label, 60) + ' (display mode ' + clip(p.env.mode, 20) + ', window ' + clip(p.env.window, 20) + ', screen ' + clip(p.env.screen, 20) + ')' : 'unknown';
    const flagLines = p.flag ? [
      'FLAG: ' + name + ' left the KnightWrite page for more than 10 seconds.',
      'Left at: ' + Utilities.formatDate(new Date(p.flag.leftAt || Date.now()), 'America/New_York', 'MMM d, yyyy h:mm:ss a'),
      'The page locked. The attached files show the work as it stood.',
      ''
    ] : [];
    const lines = flagLines.concat([
      (p.flag ? 'Flag' : p.resubmission ? 'Resubmission' : 'Submission') + ' from ' + name,
      'Teacher: ' + clip(st.teacher, 80),
      'Period: ' + clip(st.cls, 80),
      'Title: ' + clip(p.title, 200),
      'Words: ' + (Number(p.words) || 0),
      'Received: ' + when,
      'Receipt: ' + receipt,
      'Running as: ' + env,
      'KnightWrite ' + clip(p.version, 20) + ' (' + inst.label + ')'
    ]);
    if (folderBad) saved = 'Not saved to Drive. The Drive folder cell in the settings Sheet has no folder link.';
    if (saved) lines.push(saved);
    if (p.report) lines.push('', String(p.report).slice(0, 20000));
    const mail = {
      to: to.join(','),
      subject: (p.flag ? 'KnightWrite flag: left the page | ' : 'KnightWrite: ') + name + (st.cls ? ' | ' + clip(st.cls, 80) : '') + (!p.flag && p.resubmission ? ' (resubmission)' : ''),
      body: lines.join('\n'),
      attachments: files,
      name: 'KnightWrite'
    };
    if (cc.length) mail.cc = cc.join(',');
    MailApp.sendEmail(mail);
    cache.put('r:' + receipt, '1', 21600);
    return out({ ok: true, receipt: receipt });
  } catch (err) {
    console.error(err);
    return out({ ok: false, error: 'server' });
  }
}

function folderCell(row, richRow, c) {
  if (c < 0) return '';
  const text = String(row[c] || '').trim();
  if (folderOf(text)) return text;
  const rt = richRow && richRow[c];
  if (rt) {
    if (rt.getLinkUrl && rt.getLinkUrl()) return rt.getLinkUrl();
    const runs = rt.getRuns ? rt.getRuns() : [];
    for (let k = 0; k < runs.length; k++) { const u = runs[k].getLinkUrl && runs[k].getLinkUrl(); if (u) return u; }
  }
  return text;
}

function checkFolders() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  CacheService.getScriptCache().remove('settings');
  const all = classes();
  const lines = Object.keys(all).map(code => {
    const c = all[code];
    if (!c.folder) return code + ': no Drive folder set';
    const id = folderOf(c.folder);
    if (!id) return code + ': the Drive folder cell has no folder link (it reads "' + c.folder + '")';
    try { return code + ': OK, saving to "' + DriveApp.getFolderById(id).getName() + '"'; }
    catch (e) { return code + ': folder link found, but the script cannot open it (' + e.message + ')'; }
  });
  lines.forEach(l => console.log(l));
  return lines.join('\n');
}

function emails(v) {
  return String(v || '').split(/[,;\s]+/).map(x => x.trim()).filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)).slice(0, 10);
}
function folderOf(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  const m = s.match(/folders\/([A-Za-z0-9_-]+)/) || s.match(/[?&]id=([A-Za-z0-9_-]+)/) || s.match(/^([A-Za-z0-9_-]{10,})$/);
  return m ? m[1] : '';
}
function clip(v, n) {
  return String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, n);
}
function cleanName(v, n) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[.\s]+|[.\s]+$/g, '').slice(0, n).trim();
}
function studentFolder(parent, name) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const found = parent.getFoldersByName(name);
    return found.hasNext() ? found.next() : parent.createFolder(name);
  } finally {
    lock.releaseLock();
  }
}
function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
