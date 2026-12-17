// 交互图解静态回归：注册表/章节映射合法性 + 全组件 SVG 文字包围盒重叠扫描。
// 运行：node tools/test_learn_viz.cjs（复用 test_learn_ui.cjs 的 playwright-core + Edge）
// 目的：图例文字、轴标题、行列号互相压在一起属于静默视觉缺陷，渲染截图之外也要能自动拦住。
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = path.resolve(__dirname, '..');
const REG = path.join(ROOT, 'learn-viz.js');
const MAP = path.join(ROOT, 'learn-viz-map.js');

function loadPlaywright() {
  const candidates = [process.env.PLAYWRIGHT_MODULE, 'playwright-core', 'playwright',
    path.join(os.homedir(), '.workbuddy', 'binaries', 'node', 'workspace', 'node_modules', 'playwright-core')].filter(Boolean);
  const errors = [];
  for (const c of candidates) {
    try { return require(c); } catch (e) { errors.push(`${c}: ${e.message}`); }
  }
  throw new Error('未找到现有 Playwright；设置 PLAYWRIGHT_MODULE。\n' + errors.join('\n'));
}
function edgePath() {
  const candidates = [process.env.EDGE_PATH,
    process.env['ProgramFiles(x86)'] && path.join(process.env['ProgramFiles(x86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Edge', 'Application', 'msedge.exe')].filter(Boolean);
  const found = candidates.find(p => fs.existsSync(p));
  if (!found) throw new Error('未找到 Edge；请设置 EDGE_PATH。本脚本不会安装或启动 GUI 浏览器。');
  return found;
}

(async () => {
  const src = fs.readFileSync(REG, 'utf8');
  const mapSrc = fs.readFileSync(MAP, 'utf8');
  const map = JSON.parse(mapSrc.slice(mapSrc.indexOf('window.LEARN_VIZ_MAP = ') + 'window.LEARN_VIZ_MAP = '.length).trim().replace(/;\s*$/, ''));
  const pw = loadPlaywright();
  const browser = await pw.chromium.launch({ executablePath: edgePath(), headless: true });
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await page.setContent(`<html><head><style>
  :root{--p:#3aa3ff;--s:#32d96b;--a:#ff9f0a;--pk:#ff5470;--cy:#5ac8fa;--v:#bf83f8;
  --t1:#f5f5f7;--t2:rgba(245,245,247,.72);--t3:rgba(245,245,247,.42);--bd:rgba(255,255,255,.07);
  --bg3:#1f1f24;--card-bg:#16161a;--font:'Microsoft YaHei',sans-serif}
  body{background:#16161a;margin:0}.lv-svg{width:640px;height:200px;display:block}
  </style></head><body><div id="host"></div></body></html>`);
  await page.addScriptTag({ content: src });
  const result = await page.evaluate((map) => {
    const V = window.LEARN_VIZ, problems = [], cases = [];
    const ids = new Set(V.ids);
    for (const key of Object.keys(map)) {
      if (new Set(map[key]).size !== map[key].length) problems.push(`映射重复组件 ${key}`);
      for (const id of map[key]) if (!ids.has(id)) problems.push(`映射未注册 ${key} -> ${id}`);
    }
    const topics = ['引入', '数学基础', '推导过程', '数值实验', '误差分析', '工程实现', '前沿方向', '练习']
      .map(x => ({ label: x, hint: 'a' }));
    for (const id of V.ids) {
      const d = V.defs[id], base = {};
      (d.controls || []).forEach(c => { base[c.k] = c.val; });
      cases.push([id, 'default', base]);
      (d.controls || []).forEach(c => {
        for (const val of [c.min, c.max]) {
          const v = Object.assign({}, base); v[c.k] = val;
          cases.push([id, `${c.k}=${val}`, v]);
        }
      });
      if (d.anim) cases.push([id, 'anim-end', Object.assign({}, base)]);
    }
    const host = document.getElementById('host');
    for (const [id, tag, v] of cases) {
      const d = V.defs[id];
      let r;
      try { r = d.draw(Object.assign({ _t: tag === 'anim-end' ? 1 : 0 }, v), id === 'concept-map' ? { topics } : {}); }
      catch (e) { problems.push(`${id} ${tag}: draw 抛错 ${e.message}`); continue; }
      if (!r || typeof r.svg !== 'string' || !Array.isArray(r.vals) || typeof r.note !== 'string') {
        problems.push(`${id} ${tag}: draw 返回结构异常`); continue;
      }
      if (/NaN|Infinity|undefined/.test(r.svg + r.vals.join('') + r.note)) problems.push(`${id} ${tag}: 数值异常`);
      host.innerHTML = '<svg class="lv-svg" viewBox="0 0 640 200">' + r.svg + '</svg>';
      const ts = [...host.querySelectorAll('text')].map(t => ({ s: t.textContent, b: t.getBBox() }));
      for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
        const a = ts[i].b, b = ts[j].b;
        const ow = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const oh = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        if (ow > 1.5 && oh > 1.5 && ow * oh / Math.max(1, Math.min(a.width * a.height, b.width * b.height)) > .12) {
          problems.push(`${id} ${tag}: 文字重叠「${ts[i].s}」与「${ts[j].s}」`);
        }
      }
    }
    return { components: V.ids.length, chapters: Object.keys(map).length, cases: cases.length, problems };
  }, map);
  await browser.close();
  console.log(`交互图解回归：${result.components} 组件 / ${result.chapters} 映射章节 / ${result.cases} 用例`);
  if (result.problems.length) {
    console.log(`FAIL —— ${result.problems.length} 项问题`);
    result.problems.slice(0, 30).forEach(p => console.log('  ! ' + p));
    process.exit(1);
  }
  console.log('ALL OK（无数值异常、无文字重叠、映射合法）');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
