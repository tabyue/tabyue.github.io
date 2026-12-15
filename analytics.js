/* 匿名访问埋点 · 只写不读
 * - 采集：路由变化（applyRoute 调用 __eaiTrack），按规范化路径记 1 条 PV
 * - 不采集：IP、UA、屏幕、语言、完整 referrer、任何 PII
 * - 权限：anon 仅可 INSERT，读取由数据库 RLS 拦截（见 tools/stats_schema.sql）
 * - 失败静默：任何异常都不允许影响主站
 */
(function () {
  'use strict';
  var CFG = window.EAI_STATS || {};
  var BASE = String(CFG.url || '').replace(/\/+$/, '');
  var KEY = String(CFG.anonKey || '');
  if (!BASE || !KEY) return;
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;

  var SECTIONS = ['home', 'learn', 'papers', 'opensource', 'models', 'datasets',
                  'hardware', 'news', 'jobs', 'glossary', 'daily-english'];
  var K_VID = 'eai_stats_vid', K_SID = 'eai_stats_sid',
      K_ACT = 'eai_stats_last', K_EX = 'eai_stats_exclude';
  var SESSION_MS = 30 * 60 * 1000, DEBOUNCE_MS = 3000, MAX_DUR = 600000;

  function get(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function set(store, k, v) { try { store.setItem(k, v); } catch (e) {} }
  function uuid() {
    try { return crypto.randomUUID(); } catch (e) {}
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }
  // 上海自然日，供按日聚合；ts 仍用 UTC ISO，两者不冲突
  function shDay(d) {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(d || new Date());
  }
  function excluded() { return get(localStorage, K_EX) === '1'; }

  var vid = get(localStorage, K_VID);
  if (!vid) { vid = uuid(); set(localStorage, K_VID, vid); }

  function session() {
    var now = Date.now(), sid = get(sessionStorage, K_SID),
        act = Number(get(sessionStorage, K_ACT) || 0);
    if (!sid || !act || now - act > SESSION_MS) { sid = uuid(); set(sessionStorage, K_SID, sid); }
    set(sessionStorage, K_ACT, String(now));
    return sid;
  }

  function routeMeta() {
    var p = location.pathname.replace(/\/+$/, '') || '/';
    var parts = p.split('/').filter(Boolean);
    var sec = parts.length ? parts[0] : 'home';
    if (SECTIONS.indexOf(sec) < 0) sec = 'home';
    var mod = null, chapter = null;
    if (sec === 'learn' && parts.length >= 2) {
      try { mod = decodeURIComponent(parts[1]); } catch (e) { mod = parts[1]; }
      if (parts.length >= 3 && /^\d+$/.test(parts[2])) chapter = Number(parts[2]);
    }
    return { path: p.slice(0, 200), sec: sec, module: mod, chapter: chapter };
  }

  function refHost() {
    try {
      var r = new URL(document.referrer);
      return r.hostname !== location.hostname ? r.hostname.slice(0, 120) : '';
    } catch (e) { return ''; }
  }

  function post(path, body, prefer, token) {
    return fetch(BASE + path, {
      method: 'POST', keepalive: true,
      headers: {
        'apikey': KEY, 'Authorization': 'Bearer ' + (token || KEY),
        'Content-Type': 'application/json', 'Prefer': prefer || 'return=minimal'
      },
      body: JSON.stringify(body)
    });
  }
  function swallow(p) { if (p && p.catch) p.catch(function () {}); }

  var cur = null;      // 当前页面的 {id, t, vid}
  var lastPath = '', lastAt = 0;

  // 离开上一页时补报停留时长，不新增 PV
  function leave() {
    if (!cur) return;
    var dur = Math.min(Date.now() - cur.t, MAX_DUR);
    var c = cur; cur = null;
    if (dur < 100) return;
    swallow(post('/rest/v1/rpc/stats_leave', { p_id: c.id, p_vid: c.vid, p_dur: dur }));
  }

  function track() {
    try {
      if (excluded()) { cur = null; return; }
      var now = Date.now(), m = routeMeta();
      if (m.path === lastPath && now - lastAt < DEBOUNCE_MS) return;
      lastPath = m.path; lastAt = now;
      leave();
      var payload = {
        ts: new Date(now).toISOString(), d: shDay(new Date(now)),
        path: m.path, sec: m.sec, module: m.module, chapter: m.chapter,
        vid: vid, sid: session(), ref: refHost()
      };
      swallow(post('/rest/v1/pageviews', payload, 'return=representation')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (rows) {
          if (rows && rows[0] && rows[0].id != null) cur = { id: rows[0].id, t: Date.now(), vid: vid };
        }));
    } catch (e) {}
  }

  window.__eaiTrack = track;
  addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') leave();
  });
})();
