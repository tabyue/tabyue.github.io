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
    let cards = 0;
    for (const key of Object.keys(map)) {
      if (new Set(map[key]).size !== map[key].length) problems.push(`映射重复组件 ${key}`);
      // 不是「有就行」：每章至少 3 张理解型图（主题图 + 本章概念脉络），最多 6 张避免刷屏
      if (map[key].length < 3) problems.push(`章节图解不足 ${key}（${map[key].length} 张）`);
      if (map[key].length > 6) problems.push(`章节图解过多 ${key}（${map[key].length} 张）`);
      cards += map[key].length;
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
      if(id.startsWith('bench-'))(d.buttons||[]).forEach(b=>cases.push([id,b.label,{...base,...b.patch}]));
      if (d.anim) cases.push([id, 'anim-end', Object.assign({}, base,d.anim.k?{[d.anim.k]:d.anim.to}:{})]);
    }
    // 预设按钮 / 动画必须真的改变读数，否则「可切换」「动画」只是装饰
    for (const id of V.ids) {
      const d = V.defs[id], base = {}, opts = id === 'concept-map' ? { topics } : {};
      (d.controls || []).forEach(c => { base[c.k] = c.val; });
      const out = v => {
        try {
          const r = d.draw(Object.assign({ _t: 0 }, v), opts);
          return r.vals.join('') + '|' + r.note;
        } catch (e) { return 'THREW ' + e.message; }
      };
      if (d.buttons && d.buttons.length) {
        const dflt = out(base), seen = new Set([dflt]);
        let changed = 0;
        d.buttons.forEach(b => {
          const v = Object.assign({}, base), patch = b.patch || {};
          (d.controls || []).forEach(c => { if (patch[c.k] !== undefined) v[c.k] = patch[c.k]; });
          if (patch._topic !== undefined) v._topic = patch._topic;
          const s = out(v);
          if (s !== dflt) changed++;
          seen.add(s);
        });
        // 允许「其中一个预设就是默认态」，但至少一半按钮要真的改动读数，防止整组按钮停在饱和区
        if (changed < Math.ceil(d.buttons.length / 2)) problems.push(`${id}: 预设按钮读数变化不足（${changed}/${d.buttons.length}）`);
        if ([...seen].some(s => /THREW|NaN|Infinity|undefined/.test(s))) problems.push(`${id}: 预设按钮产生数值异常`);
      }
      if (d.anim && d.anim.k) {
        // 对称量（如熵）起止可能相同，只要过程有明显变化就 OK
        const mid = new Set();
        for (let s = 0; s <= 4; s++) {
          const v = Object.assign({}, base);
          v[d.anim.k] = d.anim.from + (d.anim.to - d.anim.from) * s / 4;
          mid.add(out(v));
        }
        if (mid.size < 2) problems.push(`${id}: 动画全程读数不变`);
      }
    }
    // 数学回归：复现读者截图，以及投影、降秩和无解边界，不能只看图能否画出来。
    const check=(ok,msg)=>{if(!ok)problems.push('数学回归：'+msg);};
    const t=V.defs['matrix-transform'];
    const mix=t.draw({r:0,s:1.9,h:.4});check(JSON.stringify(mix.steps.map(i=>i[1]))===JSON.stringify(['(1.9, 1)','(2.3, 1)','(2.3, 1)']),'横向拉宽再剪切的三步坐标');
    check(t.draw({r:90,s:1,h:1}).steps[2][1]==='(-1, 2)','旋转在剪切之后，且方向为逆时针');
    check(V.defs['la-area'].draw({h:0,s:1}).vals[2].includes('<b>1</b>'),'共线秩为1');
    check(V.defs['la-project'].draw({angle:0}).vals[0].includes('(2, 0)'),'水平投影');
    check(V.defs['la-system'].draw({k:1,b:0}).vals[1].includes('无穷多解'),'重合直线');
    check(V.defs['la-system'].draw({k:1,b:1}).vals[1].includes('无解'),'平行直线');
    check(V.defs['la-ellipse'].draw({s:0,r:25}).vals[2].includes('∞'),'奇异矩阵条件数');
    check(V.defs['la-combine'].draw({a:2,b:1}).vals[2].includes('(3, 1)'),'首章线性组合例题');
    check(V.defs['la-quadratic'].draw({r:90,l:-1}).vals[0].includes('<b>-1</b>'),'竖直方向二次型变号');
    // 对照可独立验算的结果，不将“图能画”误当成教学数值正确。
    const value=(id,v,i)=>{const e=document.createElement('div');e.innerHTML=V.defs['bench-'+id].draw(v).vals[i];return e.querySelector('b').textContent;};
    for(const [id,v,i,expected] of [
      ['limit',{d:4,n:4},2,'第 5 项'],['secant',{h:.05},1,'2.05'],['secant',{h:0},1,'未定义'],['base-rate',{p:1},2,'7.5%'],['sharing',{n:2,copy:0},0,'9'],['sharing',{n:2,copy:1},0,'2'],['loop',{n:3},1,'7'],['evidence',{n:15},1,'15 个百分点'],['datum',{b:2,d:0},2,'0 mm'],['arm',{a:0,b:90},1,'(10, 8)'],['step',{tau:200,t:200},1,'63.2 rad/s'],['inertia',{I:.2,t:.5},2,'0.125 rad'],['divider',{r:20},2,'2.2 V'],['depth',{u:60,z:2},1,'0.2 m'],['kernel',{n:9,m:0},1,'6'],['kernel',{n:2,m:1},1,'63'],['return',{g:.5},2,'相同'],['rollout',{n:7,k:3,e:.1},2,'7.1'],['window',{n:3,w:2},1,'跨回合'],['sync',{drop:1,time:0},2,'-35 ms'],['sync',{drop:1,time:1},2,'5 ms'],['budget',{q:19},2,'未超时'],['budget',{q:20},2,'超时'],['integrate',{n:4},1,'0 m'],['tasklog',{n:2,ok:1},1,'待验证'],['drive',{l:0,r:.1},1,'0.25 rad'],['sgd',{eta:.125},2,'0'],['history',{n:5,k:2},0,'4、5'],['domain',{w:.25,u:.75},2,'区间内'],['chunk',{k:4,n:4},1,'2 步']])check(value(id,v,i)===expected,id+' 期望 '+expected);
    const attached=new Set(Object.values(map).flat());for(const id of V.ids.filter(k=>k.startsWith('bench-')))check(attached.has(id),id+' 没有实际章节');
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
      const view=d.lab?(d.paired?'418 198':'360 204'):'640 200';
      host.innerHTML = '<svg class="lv-svg" viewBox="0 0 '+view+'">' + r.svg + '</svg>';
      if(id.startsWith('bench-')){
        const xml=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+r.svg+'</svg>','image/svg+xml');if(xml.querySelector('parsererror'))problems.push(`${id} ${tag}: SVG XML 无效`);
        for(const t of host.querySelectorAll('text')){const b=t.getBBox();if(b.x<-.5||b.x+b.width>360.5||b.y<-.5||b.y+b.height>204.5)problems.push(`${id} ${tag}: 文字出界「${t.textContent}」`);}
      }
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
    return { components: V.ids.length, chapters: Object.keys(map).length,
             cards, cases: cases.length, problems };
  }, map);
  await browser.close();
  console.log(`交互图解回归：${result.components} 组件 / ${result.chapters} 映射章节 / ` +
              `${result.cards} 张卡 / ${result.cases} 用例`);
  if (result.problems.length) {
    console.log(`FAIL —— ${result.problems.length} 项问题`);
    result.problems.slice(0, 30).forEach(p => console.log('  ! ' + p));
    process.exit(1);
  }
  console.log('ALL OK（无数值异常、无文字重叠、映射合法）');
})().catch(e => { console.error('FATAL', e); process.exit(1); });
