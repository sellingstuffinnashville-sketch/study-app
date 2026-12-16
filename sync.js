// Google Drive sync client, same request style as Pull List (JSON POST as text/plain to an Apps Script /exec URL, so
// there is no CORS preflight, with a timeout). It is OFF until config.js has the /exec URL of a SEPARATE deployment of
// apps-script/Code.gs. Sheets are always saved on the phone first; sync only copies them to and from Drive.
(function () {
  'use strict';
  const url = () => (window.STUDY_CONFIG && window.STUDY_CONFIG.EXEC_URL) || '';
  async function call(fn, args, ms) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), ms || 30000);
    try {
      const r = await fetch(url(), { method: 'POST', body: JSON.stringify({ fn, args: args || [] }), redirect: 'follow',
        credentials: 'omit', cache: 'no-store', signal: ac.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = JSON.parse(await r.text());
      if (j && j.error) throw new Error(j.error);
      return j;
    } catch (e) { if (e && e.name === 'AbortError') throw new Error('timeout'); throw e; }
    finally { clearTimeout(tm); }
  }
  window.Sync = {
    enabled: () => !!url(),
    // returns [{id, updated, deleted}] from Drive
    list: () => call('listSheets'),
    get: id => call('getSheet', [id]),
    put: sheet => call('putSheet', [sheet], 120000),
    remove: id => call('deleteSheet', [id])
  };
})();
