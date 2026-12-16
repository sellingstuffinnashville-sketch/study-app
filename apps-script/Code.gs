// Study App sync backend (Google Apps Script). NOT DEPLOYED YET.
// This is a separate script from Pull List. It stores each study sheet as one JSON file in its own Drive folder
// named "Study App Sheets" and never touches Pull List files.
// To turn on sync: open script.google.com with the Google account that should own the data, New project, paste this
// file, Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone. Copy the /exec URL into config.js.
const FOLDER_NAME = 'Study App Sheets';
function folder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', f.getId());
  return f;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function safeId_(id) { const s = String(id || ''); if (!/^[a-z0-9-]{4,64}$/i.test(s)) throw new Error('bad id'); return s; }
function fileFor_(id) { const it = folder_().getFilesByName(safeId_(id) + '.json'); return it.hasNext() ? it.next() : null; }
const FNS = {
  listSheets() {
    const res = []; const it = folder_().getFiles();
    while (it.hasNext()) { const f = it.next(); const n = f.getName(); if (!/\.json$/.test(n)) continue;
      try { const s = JSON.parse(f.getBlob().getDataAsString()); res.push({ id: s.id, updated: s.updated || 0, deleted: !!s.deleted }); } catch (e) {} }
    return { sheets: res };
  },
  getSheet(id) { const f = fileFor_(id); return { sheet: f ? JSON.parse(f.getBlob().getDataAsString()) : null }; },
  putSheet(sheet) {
    if (!sheet || typeof sheet !== 'object') throw new Error('no sheet');
    const id = safeId_(sheet.id), body = JSON.stringify(sheet);
    if (body.length > 5e6) throw new Error('sheet too big');
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const f = fileFor_(id);
      if (f) { const old = JSON.parse(f.getBlob().getDataAsString()); if ((old.updated || 0) > (sheet.updated || 0)) return { sheet: old, kept: 'server' }; f.setContent(body); }
      else folder_().createFile(id + '.json', body, MimeType.PLAIN_TEXT);
    } finally { lock.releaseLock(); }
    return { ok: true };
  },
  deleteSheet(id) { const f = fileFor_(id); if (f) { const s = JSON.parse(f.getBlob().getDataAsString()); f.setContent(JSON.stringify({ id: s.id, updated: Date.now(), deleted: true })); } return { ok: true }; }
};
function doPost(e) {
  try { const req = JSON.parse(e.postData.contents); const fn = FNS[req.fn]; if (!fn) return out_({ error: 'unknown fn' });
    return out_(fn.apply(null, req.args || [])); } catch (err) { return out_({ error: String(err && err.message || err) }); }
}
function doGet() { return out_({ ok: true, app: 'study-app' }); }
