/* 学习中心 · 理解型交互图解
   正文里写一行 [viz:id]，renderMd 会展开成下面这张卡。
   组件只做「调一个参数、看一个量变化」，不依赖任何第三方库，不请求网络数据。
   颜色全部走站点主题变量，深浅色主题自动适配。 */
(function () {
  'use strict';

  var P = 'var(--p)', S = 'var(--s)', A = 'var(--a)', K = 'var(--pk)',
      C = 'var(--cy)', V = 'var(--v)', T2 = 'var(--t2)', T3 = 'var(--t3)',
      BD = 'var(--bd)', BG = 'var(--bg3)', CARD = 'var(--card-bg)';
  var X0 = 40, X1 = 620, Y0 = 16, Y1 = 184, CW = X1 - X0, CH = Y1 - Y0;

  function fmt(n, d) {
    if (!isFinite(n)) return '—';
    var s = (+n).toFixed(d === undefined ? 2 : d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mx(v, a, b) { return X0 + (v - a) / (b - a) * CW; }
  function my(v, a, b) { return Y1 - (v - a) / (b - a) * CH; }
  function path(pts, col, w, extra) {
    if (!pts.length) return '';
    return '<path d="' + pts.map(function (p, i) {
      return (i ? 'L' : 'M') + fmt(p[0], 1) + ' ' + fmt(p[1], 1);
    }).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="' + (w || 2) +
      '" stroke-linejoin="round" stroke-linecap="round"' + (extra || '') + '/>';
  }
  function line(x1, y1, x2, y2, col, w, dash) {
    return '<line x1="' + fmt(x1, 1) + '" y1="' + fmt(y1, 1) + '" x2="' + fmt(x2, 1) +
      '" y2="' + fmt(y2, 1) + '" stroke="' + col + '" stroke-width="' + (w || 1) + '"' +
      (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  }
  function circle(x, y, r, col, fill) {
    return '<circle cx="' + fmt(x, 1) + '" cy="' + fmt(y, 1) + '" r="' + fmt(r, 1) +
      '" stroke="' + col + '" stroke-width="1.6" fill="' + (fill || 'none') + '"/>';
  }
  function dot(x, y, col, r) {
    return '<circle cx="' + fmt(x, 1) + '" cy="' + fmt(y, 1) + '" r="' + (r || 3.6) +
      '" fill="' + col + '"/>';
  }
  function text(x, y, s, col, anchor, size) {
    return '<text x="' + fmt(x, 1) + '" y="' + fmt(y, 1) + '" fill="' + (col || T2) +
      '" font-size="' + (size || 11) + '" font-family="var(--font)"' +
      ' stroke="' + CARD + '" stroke-width="3" paint-order="stroke" stroke-linejoin="round"' +
      (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + s + '</text>';
  }
  function frame(xlab, ylab) {
    var s = '', i;
    for (i = 1; i < 8; i++) s += line(X0 + i * CW / 8, Y0, X0 + i * CW / 8, Y1, BD);
    for (i = 1; i < 4; i++) s += line(X0, Y0 + i * CH / 4, X1, Y0 + i * CH / 4, BD);
    // 左上角图例衬底候选：只在确实有图例文字时保留（见 stripUnusedLegendBg）
    s += '<rect class="lv-legend-bg" x="' + (X0 + 2) + '" y="' + (Y0 + 2) +
         '" width="216" height="46" rx="4" fill="' + CARD + '" opacity=".92"/>';
    s += line(X0, Y0, X0, Y1, T3) + line(X0, Y1, X1, Y1, T3);
    // 轴标题一律放到绘图区外的底边两端；左上角留给各组件的图例，避免文字互压
    if (xlab) s += text(X1, Y1 + 14, xlab, T3, 'end', 10);
    if (ylab) s += text(X0 + 4, Y1 + 14, ylab, T3, null, 10);
    return s;
  }
  function curve(fn, a, b, va, vb, col, w, n) {
    var pts = [], i, N = n || 160;
    for (i = 0; i <= N; i++) {
      var u = a + (b - a) * i / N;
      pts.push([mx(u, a, b), my(clamp(fn(u), va, vb), va, vb)]);
    }
    return path(pts, col, w);
  }
  function readout(k, v) {
    return '<div class="lv-metric"><span>' + k + '</span><b>' + v + '</b></div>';
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // 线代实验统一使用等比例坐标。绘图原点/尺度也供拖拽反算使用。
  const LAB_O = [180, 102], TAB = Math.PI / 180;
  function plane(scale) {
    const xy = ([x,y]) => [LAB_O[0]+scale*x, LAB_O[1]-scale*y];
    const seg = (a,b,col,w,dash) => line(...xy(a),...xy(b),col,w,dash);
    const point = (a,col,r) => dot(...xy(a),col,r);
    const trace = (pts,col,w,extra) => path(pts.map(xy),col,w,extra);
    function arrow(a,b,col) {
      const [x,y]=xy(b), [u,v]=xy(a), ang=Math.atan2(y-v,x-u), len=Math.hypot(x-u,y-v);
      if(len<2) return dot(x,y,col,2);
      const r=Math.min(8,len*.45), wing=t=>[x-r*Math.cos(ang+t),y-r*Math.sin(ang+t)];
      return seg(a,b,col,2.4)+path([wing(-.44),[x,y],wing(.44)],col,2.4);
    }
    function area(pts,col) {return '<polygon points="'+pts.map(p=>xy(p).join(',')).join(' ')+'" fill="'+col+'" fill-opacity=".14" stroke="'+col+'" stroke-width="1.4"/>';}
    function handle(p,col){return '<g class="la-handle" data-lab-handle="1">'+circle(...xy(p),10,col,CARD)+point(p,col,4.5)+'</g>';}
    let grid='';
    for(let x=LAB_O[0]%scale;x<=360;x+=scale)grid+=line(x,4,x,200,BD,.8);
    for(let y=LAB_O[1]%scale;y<=200;y+=scale)grid+=line(4,y,356,y,BD,.8);
    grid+=line(4,LAB_O[1],354,LAB_O[1],T3,1)+line(LAB_O[0],4,LAB_O[0],200,T3,1);
    grid+=text(348,LAB_O[1]-6,'x',T2,'middle',11)+text(LAB_O[0]+8,13,'y',T2,null,11)+text(LAB_O[0]-6,LAB_O[1]+13,'0',T2,'end',10)+text(LAB_O[0]+scale,LAB_O[1]+13,'1',T2,'middle',10);
    return {xy,seg,point,trace,arrow,area,handle,grid};
  }
  const deg=(a,r=1)=>[r*Math.cos(a*TAB),r*Math.sin(a*TAB)];
  const coord=p=>'('+p.map(x=>fmt(x,2)).join(', ')+')';
  const labCtrl=(k,label,min,max,step,val,unit='')=>({k,label,min,max,step,val,unit});
  const choice=(label,patch)=>({label,patch});

  // Teaching diagrams use data coordinates; label/legend strings are static author copy.
  const slab=(x,y,w,h,ink,opacity=.14,rx=4)=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" rx="${rx}" fill="${ink}" fill-opacity="${opacity}" stroke="${ink}" stroke-width="1"/>`;
  const topLabel=(s)=>text(15,21,s,T2,null,13);
  const dial=(k,min,max,frames=max-min)=>({k,from:min,to:max,frames,fps:5});
  function plotAxes(xmax,ymin,ymax,xlab,ylab,yStart=0){
    const X=x=>39+285*x/xmax,Y=y=>165-119*(y-ymin)/(ymax-ymin);let g='';
    for(let j=0;j<=4;j++){const y=ymin+(ymax-ymin)*j/4;g+=line(39,Y(y),324,Y(y),BD,.9);}
    g+=line(39,44,39,167,T3,1.2)+line(39,Y(yStart),326,Y(yStart),T3,1.2);
    g+=text(35,183,'0',T2,'end',10)+text(324,183,fmt(xmax),T2,'middle',10)+text(178,197,xlab,T2,'middle',11)+text(14,20,ylab,T2,null,12)+text(33,50,fmt(ymax),T2,'end',10)+text(33,169,fmt(ymin),T2,'end',10);
    return {X,Y,g,trace:(pts,col,w=2.2,dash='')=>path(pts.map(([x,y])=>[X(x),Y(y)]),col,w,dash?' stroke-dasharray="4 3"':'')};
  }
  const measure=(k,v)=>readout(k,String(v));
  const input=labCtrl, presetOf=choice;
  const tags=(...items)=>items.map((s,i)=>[s,[P,A,V,S][i]]);
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  function twoBars(title,rows,max,unit){let g=topLabel(title);rows.forEach(([name,num,col],i)=>{const y=50+65*i;g+=text(16,y,name,T2,null,13)+text(340,y,fmt(num,3)+' '+unit,col,'end',14)+slab(16,y+10,324,16,BD,.2,5)+slab(16,y+10,324*num/max,16,col,.7,5);});return g;}
  function tissue(x,y,label,val,col,w=96){return slab(x,y,w,53,col,.09,7)+text(x+w/2,y+19,label,T2,'middle',12)+text(x+w/2,y+40,String(val),col,'middle',15);}
  var DEFS = {
    'bench-secant': {
      lab:'割线与导数',match:/导数|数列极限|极限|微分/,title:'两点越靠越近，斜率会到哪里？',hint:'固定 P=(1,1)，在 y=x² 上向 P 移动第二个点。橙色是割线，蓝色虚线是 P 处的切线。',formula:'割线斜率 = [(1+h)²−1]/h = 2+h（h≠0）',legend:tags('抛物线 / 切线','割线'),quiz:['把 h 设为 0，可以直接算差商吗？','不能。差商在 h=0 时是 0/0；导数 2 是 h 趋向 0 的极限。'],controls:[input('h','水平间距 h',0,1,.05,.8)],buttons:[choice('隔一格',{h:1}),choice('靠得很近',{h:.05}),choice('重合',{h:0})],anim:dial('h',1,0,20),
      draw(v){const a=plotAxes(2,0,4,'横坐标 x','纵坐标 y'),h=v.h,t=1+h;let g=a.g+a.trace(seq(51,i=>[i/25,(i/25)**2]),P)+a.trace([[.5,0],[2,3]],P,1.4,'dash');if(h){const m=2+h,x0=1-1/m,x1=Math.min(2,1+3/m);g+=a.trace([[x0,0],[x1,1+m*(x1-1)]],A,1.6)+a.trace([[1,1],[t,t*t]],A,3)+dot(a.X(t),a.Y(t*t),A,5);}g+=dot(a.X(1),a.Y(1),V,4);return {svg:g,vals:[measure('横向差',fmt(h)),measure('割线斜率',h?fmt(2+h):'未定义'),measure('切线斜率','2')],note:h?'水平差缩小到 '+fmt(h)+' 时，割线斜率比切线大 '+fmt(h)+'。':'两点已重合；割线消失，但切线仍在。'};}
    },
    'bench-base-rate': {
      lab:'条件概率',match:/贝叶斯|条件概率|样本空间|先验/,title:'检测报出阳性，有多少是真的？',hint:'共 1000 件，灵敏度固定 80%，正常件误报率固定 10%。只改变缺陷件的占比，比较真阳性与误报的数量。',formula:'P(缺陷 | 阳性) = 真阳性 /（真阳性 + 假阳性）',legend:tags('真阳性','假阳性'),quiz:['缺陷占 1% 时，80% 的灵敏度等于阳性可信度吗？','不等于。10 件缺陷中报出 8 件，990 件正常件中误报 99 件，所以阳性中约 7.5% 是真缺陷。'],controls:[input('p','缺陷件占比',1,50,1,1,'%')],buttons:[choice('稀少缺陷',{p:1}),choice('一半有缺陷',{p:50})],draw(v){const a=v.p*8,b=100-v.p;return {svg:twoBars('从 1000 件中数出阳性件',[['缺陷件中检出',a,P],['正常件中误报',b,A]],400,'件'),vals:[measure('阳性数',a+b),measure('其中真阳性',a),measure('阳性可信度',fmt(100*a/(a+b),1)+'%')],note:'同一检测器，灵敏度始终是 80%；变化的是报出阳性之后，这一件真的有缺陷的条件概率。'};}
    },
    'bench-sharing': {
      lab:'引用与副本',match:/拷贝|复制|引用|可变|对象/,title:'改了 b 的第一项，a 为什么也会变？',hint:'先看 a=[2,4]，再逐步执行建立 b、改写 b[0]。切换「共享」和「复制」，比较两个名字指向的数据。',formula:'Python：b=a 或 b=a.copy()；C++ std::array：auto& b=a 或 auto b=a',legend:tags('原数组','写入目标'),quiz:['如果元素还是列表，浅拷贝会复制内层列表吗？','不会。本图只用整数元素；浅拷贝新建外层容器，内层可变对象仍可能共享。'],controls:[input('copy','复制（0 共享，1 复制）',0,1,1,0),input('n','执行到第几步',0,2,1,2)],buttons:[choice('共享后写入',{copy:0,n:2}),choice('复制后写入',{copy:1,n:2}),choice('从头看',{copy:0,n:0})],anim:dial('n',0,2),
      draw(v){const a=v.n===2&&!v.copy?9:2,b=v.n===2?9:2;let g=topLabel(['初始：只有 a','建立变量 b','写入 b[0] = 9'][v.n])+tissue(12,44,'名字 a','a',P,65)+tissue(215,44,'容器 ①','['+a+', 4]',P,123)+line(78,70,215,70,P,2);if(v.n){g+=tissue(12,125,'名字 b','b',A,65);if(v.copy)g+=tissue(215,125,'容器 ②','['+b+', 4]',A,123);g+=line(78,151,215,v.copy?151:70,A,2,'5 3');}return {svg:g,vals:[measure('a[0]',a),measure('b[0]',v.n?b:'尚未建立'),measure('容器数',1+(v.n&&v.copy?1:0))],note:v.n===2?(v.copy?'a 保持为 2：写入发生在第二个容器。':'a 也读到 9：写入的是同一个容器，不是给 a 重新赋值。'):'先猜写入后 a 的值，再进入下一步。'};}
    },
    'bench-evidence': {
      lab:'实验表述',match:/实验|评估|结果|写作|论文|证据/,title:'20 次试验，哪句话是数据支持的？',hint:'基线成功 12/20 次。增减新方法的成功次数，比较百分点、相对变化和论文里可以写的英文结论。',formula:'百分点差 = 新成功率 − 基线成功率；相对变化以基线为分母',legend:tags('基线','新方法'),quiz:['60% 到 75% 能写成显著提升 25 个百分点吗？','不能。绝对提升 15 个百分点，相对提升 25%。仅给总数还不能得出统计显著或跨任务泛化的结论。'],controls:[input('n','新方法成功次数',0,20,1,15)],buttons:[choice('持平',{n:12}),choice('多成功 3 次',{n:15}),choice('少成功 2 次',{n:10})],draw(v){const rate=5*v.n;return {svg:twoBars('相同测试设置，每组 20 次',[['Baseline',60,P],['New method',rate,A]],100,'%'),vals:[measure('新成功率',rate+'%'),measure('绝对差',(rate-60)+' 个百分点'),measure('相对变化',fmt((rate-60)/.6,1)+'%')],note:'可写：Under this test setting, the new method succeeded in '+v.n+' of 20 trials, compared with 12 of 20 for the baseline.'};}
    },
    'bench-datum': {
      lab:'尺寸与基准',match:/基准|安装板|公差|CAD|装配/,title:'孔距合格，两孔就一定钻对了吗？',hint:'虚线圆是设计孔位，实线圆是实际孔位。一起平移两个孔，再单独移动右孔。',formula:'设计孔心 x₁=10 mm，x₂=30 mm；孔距 = x₂−x₁',legend:tags('实测孔','设计孔'),quiz:['只检查两孔间距，会漏掉哪一种误差？','会漏掉两孔一起平移的共同偏差。再从同一基准边测到第一个孔心，就能把它和孔距误差区分开。'],controls:[input('b','两孔共同偏移',-3,3,.5,2,'mm'),input('d','右孔额外偏移',-3,3,.5,0,'mm')],buttons:[choice('图纸位置',{b:0,d:0}),choice('两孔一起偏',{b:2,d:0}),choice('只有右孔偏',{b:0,d:2})],draw(v){const a=10+v.b,b=30+v.b+v.d,X=x=>32+7*x;let g=topLabel('俯视 · 单位 mm')+slab(32,39,280,97,T2,.05)+line(32,39,32,150,V,3);for(const x of [10,30])g+='<g stroke-dasharray="3 3">'+circle(X(x),86,13,A)+'</g>';for(const x of [a,b])g+=circle(X(x),86,13,P)+dot(X(x),86,P,2);g+=line(X(a),151,X(b),151,P,2)+text((X(a)+X(b))/2,177,'孔距 '+fmt(b-a)+' mm',P,'middle',14);return {svg:g,vals:[measure('左孔距基准',fmt(a)+' mm'),measure('右孔距基准',fmt(b)+' mm'),measure('孔距偏差',fmt(v.d)+' mm')],note:v.b&&!v.d?'孔距仍是 20 mm；相对于基准边，两个孔都偏了 '+fmt(v.b)+' mm。':'共同偏移影响孔的位置，右孔的额外偏移才改变这里的孔距。'};}
    },
    'bench-arm': {
      lab:'两节连杆',match:/正运动学|连杆|臂展|逆运动学|机械臂数学|DH 参数/,title:'第二个关节转动，为什么手尖画出圆弧？',hint:'两根连杆长 10 和 8 cm。橙色关节角是相对第一根杆，而不是相对水平线；虚线圆只表示第二根杆能绕肘扫过的位置。',formula:'末端 = 10(cos q₁,sin q₁) + 8(cos(q₁+q₂),sin(q₁+q₂))',legend:tags('第一杆','第二杆','末端'),quiz:['第一关节固定，改变第二关节时，哪段距离不变？','肘到末端的距离总是 8 cm；基座到末端的距离一般会改变。'],controls:[input('a','基座角 q₁',-30,90,1,20,'°'),input('b','肘部相对角 q₂',-90,90,1,45,'°')],buttons:[choice('完全伸直',{a:0,b:0}),choice('肘弯 90°',{a:0,b:90}),choice('转动基座',{a:60,b:0})],anim:dial('b',-90,90,45),draw(v){const o=[136,108],z=5.1,u=deg(v.a,10),w=deg(v.a+v.b,8),at=([x,y])=>[o[0]+z*x,o[1]-z*y],e=at(u),p=[u[0]+w[0],u[1]+w[1]],t=at(p);const g=topLabel('平面模型 · 不考虑碰撞和关节限位')+line(20,108,325,108,BD)+'<g stroke-dasharray="4 3">'+circle(...e,8*z,T3)+'</g>'+line(...o,...e,P,6)+line(...e,...t,A,5)+circle(...o,6,P,CARD)+circle(...e,5,A,CARD)+dot(...t,V,5);return {svg:g,vals:[measure('肘部 (cm)',coord(u)),measure('末端 (cm)',coord(p)),measure('基座到末端',fmt(Math.hypot(...p))+' cm')],note:v.b===0?'两杆同向，末端距基座 18 cm。':'橙杆相对水平的方向是 '+fmt(v.a+v.b)+'°，不是单独的 '+fmt(v.b)+'°。'};}
    },
    'bench-step': {
      lab:'阶跃响应',match:/阶跃|时间常数|电机|一阶|控制论基础/,title:'发出 100 rad/s 的命令，电机立刻就到吗？',hint:'蓝线是从静止起步的一阶电机，虚线是最终转速。固定观察时刻，比较快慢两种时间常数。',formula:'ω(t)=100[1−exp(−t/τ)]，假设输入为单位阶跃，初值为零',legend:tags('转速','观测时刻'),quiz:['一个时间常数后达到了目标的百分之几？','约 63.2%，而不是 100%。再经过一个时间常数后约为 86.5%。'],controls:[input('tau','时间常数 τ',100,500,50,200,'ms'),input('t','观察时刻',0,1000,20,200,'ms')],buttons:[choice('一个时间常数',{tau:200,t:200}),choice('两个时间常数',{tau:200,t:400}),choice('慢电机',{tau:500,t:200})],anim:dial('t',0,1000,50),draw(v){const q=plotAxes(1000,0,100,'时间 (ms)','转速 (rad/s)'),f=t=>100*(-Math.expm1(-t/v.tau)),y=f(v.t);return {svg:q.g+line(39,q.Y(100),324,q.Y(100),T3,1.4,'4 3')+q.trace(seq(61,i=>[i*1000/60,f(i*1000/60)]),P)+line(q.X(v.t),q.Y(0),q.X(v.t),q.Y(y),A,1.6,'3 2')+dot(q.X(v.t),q.Y(y),A,5),vals:[measure('已过时间常数',fmt(v.t/v.tau)),measure('当前转速',fmt(y,1)+' rad/s'),measure('距目标',fmt(100-y,1)+' rad/s')],note:'改 τ 会改变接近目标的速度，不改变稳态转速。当前已达到目标的 '+fmt(y,1)+'%。'};}
    },
    'bench-inertia': {
      lab:'转动惯量',match:/转动惯量|单轴|惯量|动能|动力学建模/,title:'相同力矩作用半秒，哪个转子更快？',hint:'左侧转子惯量固定为 0.10 kg·m²。两者均从静止开始，承受同一恒定力矩 0.20 N·m；刻线标出各自转过的角度。',formula:'α=τ/I；ω=αt；θ=αt²/2（无摩擦）',legend:tags('参照转子','可调转子'),quiz:['惯量加倍但力矩和时间不变，角速度怎样变？','角加速度减半，从静止出发的角速度和转角也各减半。'],controls:[input('I','右转子惯量',.05,.30,.01,.2,'kg·m²'),input('t','时间',0,1,.05,.5,'s')],buttons:[choice('相同惯量',{I:.1,t:.5}),choice('惯量加倍',{I:.2,t:.5}),choice('从静止看',{I:.2,t:0})],anim:dial('t',0,1,20),draw(v){let g=topLabel('俯视转轴 · 灰色虚线是共同起点');for(const [x,I,col] of [[95,.1,P],[265,v.I,A]]){const a=.1*v.t*v.t/I;g+=circle(x,106,51,col)+line(x,106,x+50,106,T3,1.3,'4 3')+line(x,106,x+50*Math.cos(a),106-50*Math.sin(a),col,3.5)+dot(x,106,col,4)+text(x,180,'I = '+fmt(I),col,'middle',14);}return {svg:g,vals:[measure('参照角速度',fmt(2*v.t)+' rad/s'),measure('右侧角速度',fmt(.2*v.t/v.I)+' rad/s'),measure('右侧转角',fmt(.1*v.t*v.t/v.I,3)+' rad')],note:'当前右转子的角加速度是 '+fmt(.2/v.I)+' rad/s²。惯量是模型输入，不是由图中圆盘半径测出的。'};}
    },
    'bench-divider': {
      lab:'分压测量',match:/电压|分压|电子学|欧姆/,title:'中点为什么不是总有一半电压？',hint:'在纸上的串联电路中，上端固定 3.3 V，下端接地。只改变下面那个电阻，再用电流乘电阻核对中点电压。',formula:'I=3.3/(R上+R下)，V中=I·R下；假设电压表不加载',legend:tags('上方电阻','下方电阻','测量点'),quiz:['下方电阻从 10 kΩ 改成 20 kΩ，中点是多少？','上方仍为 10 kΩ 时，电流为 0.11 mA，中点为 2.20 V。'],controls:[input('r','下方电阻',5,30,1,20,'kΩ')],buttons:[choice('两个相等',{r:10}),choice('下方加倍',{r:20}),choice('下方减半',{r:5})],draw(v){const i=3.3/(10+v.r),u=i*v.r;let g=topLabel('理想电路 · 电压相对地测量')+line(80,36,80,175,T2,2)+slab(62,50,36,29,P,.5)+slab(62,115,36,29,A,.5)+dot(80,98,V,5)+line(80,98,190,98,V,2)+text(112,64,'10 kΩ',P,null,14)+text(112,134,v.r+' kΩ',A,null,14)+text(80,34,'3.3 V',T2,'middle',11)+text(80,192,'地 · 0 V',T2,'middle',12)+tissue(198,72,'中点读数',fmt(u,2)+' V',V,130);return {svg:g,vals:[measure('串联电流',fmt(i,3)+' mA'),measure('上方压降',fmt(3.3-u,2)+' V'),measure('下方压降',fmt(u,2)+' V')],note:'两段压降始终加回 3.3 V。中点电压等于下方压降，不是上方压降。'};}
    },
    'bench-depth': {
      lab:'像素与深度',match:/反投影|针孔|深度像素|同一个像素|RGBD|深度相机|RGB-D|相机选型/,title:'同一个像素，为什么能对应不同的空间点？',hint:'左边是相机光心，虚线是成像平面。移动深度 Z，保持像素不动；再换一个像素，看视线才真正转向。',formula:'X = (u−cₓ)Z/fₓ，fₓ=100 px，cₓ=50 px',legend:tags('同一视线','成像平面','空间点'),quiz:['像素 u=60 不变，光轴深度从 1 m 变为 2 m，横向坐标呢？','从 0.10 m 变为 0.20 m。像素只确定一条射线，Z 是沿光轴的深度，不是斜向距离。'],controls:[input('u','像素 u',20,80,1,60,'px'),input('z','光轴深度 Z',.5,3,.1,1,'m')],buttons:[choice('近点',{u:60,z:1}),choice('同像素远点',{u:60,z:2}),choice('主点',{u:50,z:2})],anim:dial('z',.5,3,25),draw(v){const k=(v.u-50)/100,X=k*v.z,pt=[33+96*v.z,109-96*X],g=topLabel('相机截面 · 水平向右是 +Z，竖直向上是 +X')+line(22,109,338,109,T3,1.2)+line(81,42,81,176,A,1.5,'4 3')+line(33,109,321,109-288*k,P,2)+dot(33,109,T2,4)+dot(81,109-48*k,A,4)+dot(...pt,V,6)+text(38,192,'光心',T2,'middle',12)+text(283,192,'空间点沿射线移动',V,'middle',12);return {svg:g,vals:[measure('像素偏移',v.u-50+' px'),measure('横向坐标 X',fmt(X,3)+' m'),measure('深度 Z',fmt(v.z)+' m')],note:v.u===50?'主点对应光轴，任何深度下横向坐标都是 0。':'当前 X/Z = '+fmt(k)+'。改变 Z，成像平面上的交点不动。'};}
    },
    'bench-kernel': {
      lab:'卷积窗口',match:/先算一个像素|卷积|CNN|图像滤波/,title:'一个 3×3 小窗怎样填出一张新图？',hint:'左图按行填入 0 到 24。橙框里的九个数分别乘中间的九个权重，再相加，填入右图的橙格。蓝格保留之前的结果。',formula:'5×5 输入，3×3 核，步长 1，不填充 → 3×3 输出（互相关）',legend:tags('已计算','当前窗口'),quiz:['为什么水平差分核每个位置都得到 6？','每行做右格减左格，差为 2。三行合计 6。这由输入的线性递增决定，不是所有图像都有相同输出。'],controls:[input('n','已到输出位置',1,9,1,1),input('m','核：0 差分，1 求和',0,1,1,0)],buttons:[choice('左上窗口',{n:1,m:0}),choice('换求和核',{n:1,m:1}),choice('扫到末格',{n:9,m:0})],anim:dial('n',1,9),draw(v){const y=Math.floor((v.n-1)/3),x=(v.n-1)%3,out=(i,j)=>v.m?9*(5*(i+1)+j+1):6;let g=text(25,22,'输入 5×5',T2,null,14)+text(248,22,'输出 3×3',T2,null,14);for(let i=0;i<5;i++)for(let j=0;j<5;j++){const on=i>=y&&i<y+3&&j>=x&&j<x+3;g+=slab(16+28*j,34+28*i,26,26,on?A:BD,on?.22:.15,2)+text(29+28*j,52+28*i,String(5*i+j),T2,'middle',12);}for(let i=0;i<3;i++)for(let j=0;j<3;j++){const n=i*3+j+1,col=n===v.n?A:n<v.n?P:T3;g+=slab(232+32*j,62+32*i,30,30,col,.13,3)+text(247+32*j,83+32*i,n<=v.n?String(out(i,j)):'·',col,'middle',13);}g+=text(192,44,'核权重',T2,'middle',13);for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x=165+18*j,y=65+20*i;g+=slab(x,y,17,19,A,.07,2)+text(x+8.5,y+13,v.m?'1':['−1','0','1'][j],T2,'middle',11);}g+=text(192,145,'→',T2,'middle',16);return {svg:g,vals:[measure('窗口左上（行,列）',coord([y,x])),measure('输出值',out(y,x)),measure('已扫位置',v.n+'/9')],note:(v.m?'求和核，每行三个数相加：':'水平差分核，每行用右格减左格：')+seq(3,i=>{const a=5*(y+i)+x;return v.m?'('+[a,a+1,a+2].join(' + ')+')':'('+(a+2)+' − '+a+')';}).join(' + ')+' = '+out(y,x)+'。'};}
    },
    'bench-return': {
      lab:'折扣回报',match:/回合算账|折扣|Bellman|MDP|奖励函数/,title:'现在拿 1 分，还是下一步拿 2 分？',hint:'两个选项都确定，不涉及学习算法。A 现在得 1 分并结束；B 现在得 0 分，下一步得 2 分。只改折扣因子。',formula:'Gₜ = rₜ₊₁ + γrₜ₊₂；A=1，B=2γ',legend:tags('A 的回报','B 的回报'),quiz:['两个选择在什么折扣因子下打平？','γ=0.5 时两个回报都是 1。若两条路径的终止时间或奖励改变，阈值也会改变。'],controls:[input('g','折扣因子 γ',0,1,.05,.8)],buttons:[choice('重眼前',{g:.2}),choice('刚好打平',{g:.5}),choice('看得更远',{g:.8})],draw(v){const b=2*v.g;return {svg:twoBars('在起点比较两种选择的折扣回报',[['A：现在拿 1',1,P],['B：下一步拿 2',b,A]],2,'分'),vals:[measure('立即收益 A','1'),measure('折算收益 B',fmt(b)),measure('首选',b===1?'相同':b>1?'B':'A')],note:'原始奖励未变。按照当前 γ，推迟一步的 2 分在起点值 '+fmt(b)+' 分。'};}
    },
    'bench-rollout': {
      lab:'滚动预测',match:/开环|回放|想象|世界模型|行为克隆|闭环|动作块|误差累积/,title:'每步只偏一点，十步之后会偏多远？',hint:'玩具环境中每步真实位移为 1，模型每步多预测 ε。比较一直沿预测滚动，与每隔 K 步用真实位置校准后的估计。',formula:'开环误差 = nε；每 K 步校准后，当下误差 = (n mod K)ε',legend:tags('从不校准','周期校准'),quiz:['校准当步误差为零，代表模型学准了吗？','不代表。这一步使用了真实位置，下一步仍会产生 ε 的偏差。这里比较状态估计，不是任务成功率。'],controls:[input('n','预测步',0,12,1,6),input('k','校准间隔 K',1,6,1,3),input('e','每步固定偏差 ε',.05,.25,.05,.1)],buttons:[choice('第一步',{n:1,k:3}),choice('校准瞬间',{n:6,k:3}),choice('校准后一步',{n:7,k:3})],anim:dial('n',0,12),draw(v){const q=plotAxes(12,0,3,'步数','当前位置误差');const a=i=>i*v.e,b=i=>(i%v.k)*v.e;let g=q.g+q.trace(seq(v.n+1,i=>[i,a(i)]),P)+q.trace(seq(v.n+1,i=>[i,b(i)]),A,2,'dash')+dot(q.X(v.n),q.Y(a(v.n)),P,4)+dot(q.X(v.n),q.Y(b(v.n)),A,4);return {svg:g,vals:[measure('真实位置',v.n),measure('开环预测',fmt(v.n+a(v.n))),measure('校准后估计',fmt(v.n+b(v.n)))],note:'第 '+v.n+' 步结束后，两种误差分别为 '+fmt(a(v.n))+' 和 '+fmt(b(v.n))+' 个位置单位。图中连线只为辨认离散读数。'};}
    },
    'bench-window': {
      lab:'回合切窗',match:/切窗|窗口|轨迹|回合|数据集格式|示教数据|数据格式/,title:'打包轨迹时，哪一个窗口是假的？',hint:'A 回合有三帧，B 有两帧。左右扫过候选窗口，检查一条训练样本是否错误跨过回合边界。',formula:'步长 1，不填充：每回合窗口数 = max(0,帧数−窗口长+1)',legend:tags('回合 A','回合 B','当前候选'),quiz:['窗口长为 2，五帧拼在一起能得到四个合法样本吗？','只能得到三个。A₃→B₁ 并不是同一次任务里的连续动作。'],controls:[input('n','窗口起点（从 1 起）',1,4,1,3),input('w','窗口帧数',2,3,1,2)],buttons:[choice('合法窗口',{n:1,w:2}),choice('错误跨回合',{n:3,w:2}),choice('末端不足帧',{n:4,w:3})],anim:dial('n',1,4),draw(v){const k=v.n-1,n=v.w,over=k+n>5,cross=k<3&&k+n>3,state=over?'帧数不足':cross?'跨回合':'合法';let g=topLabel('先保留回合号，再滑动窗口');['A₁','A₂','A₃','B₁','B₂'].forEach((s,i)=>{const x=14+66*i,col=i<3?P:A;g+=slab(x,72,54,55,col,.16,6)+text(x+27,106,s,col,'middle',18);if(i>=k&&i<k+n)g+=line(x,136,x+54,136,V,4);});g+=line(206,51,206,153,T3,1.5,'4 3')+text(180,184,'当前窗口：'+state,T2,'middle',14);return {svg:g,vals:[measure('合法窗口总数',Math.max(0,4-n)+Math.max(0,3-n)),measure('当前候选',state)],note:over?'回合结束前已没有足够的帧；不填充的规则下必须丢弃。':cross?'A 的结束不是 B 的前一时刻。不要将这条样本交给策略训练。':'窗口内帧号连续，且都属于同一回合。'};}
    },
    'bench-sync': {
      lab:'时间配对',match:/时间戳|同步|对齐|两串有相同长度|误差|数据采集系统/,title:'同样是第二帧，就一定属于同一时刻吗？',hint:'相机在 0、40、80 ms 采样，命令晚 5 ms 发出。丢掉中间图像，比较按下标配对和按时间配对。',formula:'本任务标签＝采样之后的第一条命令；尚未发生的命令不能算观测输入',legend:tags('相机帧','命令','选中配对'),quiz:['第二张保留下来的图像在 80 ms，按下标会配到哪条命令？','会配到 45 ms；按题设应配到 85 ms。负间隔提示这不是图像之后发出的命令。'],controls:[input('drop','丢弃中间图像',0,1,1,1),input('time','规则：0 下标，1 时间',0,1,1,0)],buttons:[choice('完整记录',{drop:0,time:0}),choice('丢帧按下标',{drop:1,time:0}),choice('丢帧按时间',{drop:1,time:1})],draw(v){const t=v.drop?80:40,c=v.time?t+5:45,X=t=>65+t*2.85;let g=topLabel('读取第二张仍存在的图像')+text(8,74,'相机',P,null,12)+text(8,141,'命令',A,null,12)+line(62,70,322,70,BD)+line(62,137,322,137,BD);for(const i of v.drop?[0,80]:[0,40,80])g+=dot(X(i),70,P,5)+text(X(i),54,String(i),T2,'middle',12);for(const i of [5,45,85])g+=dot(X(i),137,A,5)+text(X(i),158,String(i),T2,'middle',12);g+=line(X(t),74,X(c),133,V,2.2,'4 3');return {svg:g,vals:[measure('图像时刻',t+' ms'),measure('命令时刻',c+' ms'),measure('命令−图像',(c-t)+' ms')],note:c<t?'选中了更早的命令：数组位置相同，但违背了题设的配对方向。':'按当前数据，这次配对满足采样之后且最近的规则。'};}
    },
    'bench-budget': {
      lab:'时延预算',match:/时延|延迟|截止|端到端|关键路径|管线|云边|Infra 全景/,title:'计算没有变慢，为什么请求还是超时？',hint:'一条串行请求依次经历上传、排队、计算、回传。只延长排队时间，观察总时长何时越过 50 ms 截止线。',formula:'串行请求：T = 7 + 排队 + 18 + 6 ms；截止时间 50 ms',legend:tags('上传','排队','计算','回传'),quiz:['排队可以占多少毫秒，才不超过 50 ms？','最多 19 ms。其他三段共 31 ms。若流水线存在重叠，则应另算关键路径，不能直接相加。'],controls:[input('q','排队等待',0,35,1,9,'ms')],buttons:[choice('正常排队',{q:9}),choice('刚好压线',{q:19}),choice('长队列',{q:24})],draw(v){const X=t=>16+t*4.6,d=[7,v.q,18,6],T=31+v.q;let g=topLabel('同一条请求的时间线 · 从左到右')+line(X(50),48,X(50),137,T2,1.6,'4 3')+text(X(50),157,'截止 50 ms',T2,'middle',12),t=0;for(let i=0;i<4;i++){if(d[i])g+=slab(X(t),82,4.6*d[i],29,[P,A,V,S][i],.58,2);t+=d[i];}return {svg:g,vals:[measure('总时延',T+' ms'),measure('预算余量',(50-T)+' ms'),measure('是否超时',T>50?'超时':'未超时')],note:'上传、计算、回传始终花 31 ms。'+(T>50?'排队让它超出预算 '+(T-50)+' ms。':'还剩 '+(50-T)+' ms 余量。')+'这些数是设定的教学预算，不是硬件测量。'};}
    },
    'bench-integrate': {
      lab:'积分顺序',match:/手算一步|积分器|积分方法|数值积分|物理仿真基础/,title:'同一个重力模型，为什么两个仿真高度不同？',hint:'一个质点从 1 m 静止释放，观察到 0.4 s 为止。把同一时长切成更多小步，对照显式 Euler、半隐式 Euler 与解析解。',formula:'g=−10 m/s²；显式先用旧速度更新位置，半隐式先更新速度',legend:tags('显式 Euler','半隐式 Euler','解析解'),quiz:['只算 0.1 s 的第一步，两种算法各给出多高？','显式给出 1.00 m，半隐式给出 0.90 m，解析解是 0.95 m。改步序即可改变结果，不是引力变了。'],controls:[input('n','0.4 秒分成几步',1,16,1,4)],buttons:[choice('只走一步',{n:1}),choice('步长 0.1 s',{n:4}),choice('缩小步长',{n:16})],draw(v){const q=plotAxes(.4,-.8,1.2,'时间 (s)','高度 (m)'),dt=.4/v.n;let a=1,b=1,w=0,pa=[[0,1]],pb=[[0,1]];for(let i=1;i<=v.n;i++){a+=dt*w;w-=10*dt;b+=dt*w;pa.push([i*dt,a]);pb.push([i*dt,b]);}const g=q.g+q.trace(pa,P)+q.trace(pb,A)+q.trace(seq(41,i=>[i/100,1-5*(i/100)**2]),V,1.8,'dash')+dot(q.X(.4),q.Y(a),P,4)+dot(q.X(.4),q.Y(b),A,4);return {svg:g,vals:[measure('显式终点',fmt(a,3)+' m'),measure('半隐式终点',fmt(b,3)+' m'),measure('解析终点','0.2 m')],note:'步长 '+fmt(dt,3)+' s 时，两条数值轨迹分别比解析终点高、低 '+fmt(a-.2,3)+' m。模型不包含地面碰撞。'};}
    },
    'bench-tasklog': {
      lab:'任务回放',match:/申请、执行和完成|状态|验收|任务规划|Agent架构|执行/,title:'工具回复「已接收」，就能判任务成功吗？',hint:'回放桌面模拟器的三条记录：提出移块请求、模拟器接收、独立观测盒内状态。切换最后一条观测，再判断结果。',formula:'本例验收条件：任务结束时，盒内观测到指定方块',legend:tags('已出现的记录','尚未出现'),quiz:['只有前两条日志，应该记成功、失败还是待验证？','待验证。已接收说明接口收到了请求，却不能推出方块的位置发生了变化。'],controls:[input('n','读到第几条记录',1,3,1,2),input('ok','结束时方块在盒内',0,1,1,0)],buttons:[choice('仅有回执',{n:2,ok:0}),choice('结束仍在桌上',{n:3,ok:0}),choice('结束已在盒内',{n:3,ok:1})],anim:dial('n',1,3),draw(v){const state=v.n<3?'待验证':v.ok?'成功':'未达成';let g=topLabel('离线回放 · 证据按发生顺序出现');['提出请求','接收回执','独立观测'].forEach((s,i)=>{if(i<2)g+=line(108+i*113,101,130+i*113,101,T3,1.5);g+=tissue(8+i*113,74,s,i+1>v.n?'未读':['移块','已接收',v.ok?'盒内':'桌上'][i],i<v.n?P:A,98);});return {svg:g,vals:[measure('记录数',v.n+'/3'),measure('任务结果',state)],note:v.n<3?'请求和回执都不是完成的证据；需要独立的终态观测。':'终态记录显示方块在'+(v.ok?'盒内，满足':'桌上，不满足')+'本例的验收条件。'};}
    },
    'bench-drive': {
      lab:'左右轮行程',match:/两只轮子|差速|底盘搭建|里程计/,title:'哪只轮子走得远，车头就朝哪边转吗？',hint:'轮距 0.4 m；两轮在同一小段内各自匀速、无打滑。蓝色是起始车身，橙色是结束姿态，上方为初始前方。',formula:'中心弧长 = (s右+s左)/2；左转为正，Δθ=(s右−s左)/轮距',legend:tags('起始姿态','结束姿态'),quiz:['左轮不动、右轮走 0.1 m，会向哪边转？','向左转 0.25 rad；车身中心走过 0.05 m 弧长，不是横向平移 0.05 m。'],controls:[input('l','左轮行程',-.2,.2,.01,0,'m'),input('r','右轮行程',-.2,.2,.01,.1,'m')],buttons:[choice('直行',{l:.1,r:.1}),choice('左轮不动',{l:0,r:.1}),choice('原地转',{l:-.1,r:.1})],draw(v){const s=(v.r+v.l)/2,t=(v.r-v.l)/.4,z=255,o=[181,125];function pose(u){const w=t*u,F=Math.abs(t)<1e-8?s*u:s*Math.sin(w)/t,L=Math.abs(t)<1e-8?0:s*(1-Math.cos(w))/t;return [o[0]-L*z,o[1]-F*z,w];}function car(u,col){const [x,y,w]=pose(u),c=Math.cos(w),s=Math.sin(w);return line(x-51*c,y+51*s,x+51*c,y-51*s,col,4)+line(x,y,x-26*s,y-26*c,col,3)+dot(x-51*c,y+51*s,col,6)+dot(x+51*c,y-51*s,col,6)+dot(x-26*s,y-26*c,col,3);}let g=topLabel('俯视 · 横杆两端是车轮，短杆指向车头')+car(0,P)+path(seq(21,i=>pose(i/20).slice(0,2)),V,1.6)+car(1,A);return {svg:g,vals:[measure('中心有向弧长',fmt(s,3)+' m'),measure('航向变化',fmt(t,3)+' rad'),measure('方向',t===0?'不转向':t>0?'左转':'右转')],note:'中心位移由弧线决定；轮距和左右轮的符号约定都必须明确。'};}
    },
    'bench-sgd': {
      lab:'一次梯度更新',match:/一个参数|梯度下降|反向传播|训练基础|梯度与|梯度裁剪/,title:'算出了梯度，权重就已经更新了吗？',hint:'输入 x=2，目标 y=4。先从 w=1 计算损失，再改变学习率看一次更新后的损失。',formula:'L=(2w−4)²；起点梯度为 −8；w新 = 1 + 8η',legend:tags('原损失','更新后'),quiz:['学习率为 0.25，参数动了，损失一定降低了吗？','没有。w 从 1 跳到 3，跨过最优点 2，同起点的损失都是 4。'],controls:[input('eta','学习率 η',0,.375,.005,.1)],buttons:[choice('无更新',{eta:0}),choice('落在最优点',{eta:.125}),choice('跨过头',{eta:.375})],draw(v){const w=1+8*v.eta,L=(2*w-4)**2;return {svg:twoBars('同一个样本，只做一次梯度更新',[['更新前',4,P],['更新后',L,A]],16,''),vals:[measure('旧权重','1'),measure('新权重',fmt(w,3)),measure('新损失',fmt(L,4))],note:v.eta===0?'只算前向和梯度，没有更新语句或学习率为零时，参数不动。':L<4?'这一步让预测更接近 4。对这个二次函数，一步降损并不等于任意学习率都稳定。':'这里虽已更新参数，却没有降低损失；比较读数，而不是只看有没有训练循环。'};}
    },
    'bench-limit': {
      lab:'极限的误差带',match:/数列极限|极限|收敛|ε/,title:'从哪一项起，后面的点都进了误差带？',hint:'数列 aₙ=1/n 向 0 递减。先选误差带的上边界，再移动项号，检查严格小于和等于的区别。',formula:'ε=1/d；要使 1/n < ε，最小整数 n 是 d+1',legend:tags('数列','当前项','严格误差带'),quiz:['若 ε=1/4，第 4 项已经满足要求了吗？','没有。第 4 项等于边界；从第 5 项起，每项都严格小于 1/4。有限示意图之外的项由单调性保证。'],controls:[input('d','误差分母 d',2,10,1,4),input('n','观察第 n 项',1,12,1,4)],buttons:[choice('恰在边界',{d:4,n:4}),choice('进入误差带',{d:4,n:5}),choice('收窄误差带',{d:8,n:5})],anim:dial('n',1,12),draw(v){const q=plotAxes(12,0,1,'项号 n','aₙ = 1/n'),eps=1/v.d;let g=q.g+slab(q.X(0),q.Y(eps),285,q.Y(0)-q.Y(eps),V,.12,0)+line(39,q.Y(eps),324,q.Y(eps),V,1.2,'4 3');for(let n=1;n<=12;n++)g+=dot(q.X(n),q.Y(1/n),n===v.n?A:P,n===v.n?5.5:3);return {svg:g,vals:[measure('误差上界','1/'+v.d),measure('当前误差','1/'+v.n),measure('最早满足','第 '+(v.d+1)+' 项')],note:v.n===v.d?'当前项恰好在边界上，不满足严格小于。':v.n>v.d?'已进入误差带。由于数列递减且始终为正，之后所有项也在带内。':'当前项还在误差带外。'};}
    },
    'bench-loop': {
      lab:'循环与累计值',match:/循环|控制流|迭代|列表|数组/,title:'循环跑到这一行，累计值包含哪几项？',hint:'逐步执行对 [2,4,1,3] 的求和。格子变蓝表示该项已加进 total；未处理的项不计入。',formula:'total 初值为 0；每轮只执行一次 total += x',legend:tags('已处理','尚未处理'),quiz:['处理了 3 项，total 是 3，还是 7？','是 7。3 是已处理的项数，7 是 2+4+1 的和；两者不是同一个状态。'],controls:[input('n','已执行循环体',0,4,1,0,'次')],buttons:[choice('进入循环前',{n:0}),choice('刚处理第三项',{n:3}),choice('循环结束',{n:4})],anim:dial('n',0,4),draw(v){const a=[2,4,1,3],s=a.slice(0,v.n).reduce((t,x)=>t+x,0);let g=topLabel('按从左到右的顺序处理');a.forEach((x,i)=>{const col=i<v.n?P:A;g+=tissue(12+86*i,72,'第 '+(i+1)+' 项',x,col,76);});return {svg:g,vals:[measure('已处理',v.n+'/4'),measure('total',s),measure('下一项',v.n===4?'无':a[v.n])],note:v.n===0?'此时还没有执行循环体。':a.slice(0,v.n).join(' + ')+' = '+s+'。再执行一次只会加入下一项，不会重算前缀。'};}
    },
    'bench-history': {
      lab:'订阅队列',match:/QoS|History|话题|发布.*订阅|队列/i,title:'订阅者晚来取一次，最早的消息还在吗？',hint:'发布端依次写入 1 到 5 号消息。订阅者暂未取走任何一条；改变队列深度，再逐条写入。',formula:'本例 Keep Last：队列满后，新样本替换最老的未读样本',legend:tags('仍可读取','已被替换'),quiz:['保持深度 2，写入 5 条以后能取到哪两条？','4 号和 5 号。这里考察单个实例的本地历史队列，不把队列覆盖解释为网络丢包。'],controls:[input('n','已经写入',0,5,1,3,'条'),input('k','历史深度',1,5,1,2,'条')],buttons:[choice('队列刚满',{n:2,k:2}),choice('覆盖最老消息',{n:3,k:2}),choice('全部保留',{n:5,k:5})],anim:dial('n',0,5),
      draw(v){const lost=Math.max(0,v.n-v.k),ids=seq(v.n-lost,i=>i+1+lost);let g=topLabel('按发布顺序，从左到右读取');for(let j=1;j<=5;j++){const col=j>v.n?BD:j<=lost?A:P,x=12+(j-1)*68;g+=slab(x,64,60,56,col,.18)+text(x+30,99,'#'+j,j>v.n?T3:col,'middle',18)+text(x+30,144,j>v.n?'未发':j<=lost?'已替换':'可读取',T2,'middle',12);}return {svg:g,vals:[measure('队列中',ids.join('、')||'空'),measure('已替换',lost+' 条')],note:'历史深度限制未读样本的保留数。本例不讨论传输可靠性或多个发布者。'};}
    },
    'bench-domain': {
      lab:'训练参数覆盖',match:/随机化|随机化范围|物理参数|Domain Randomization/i,title:'仿真里见过的摩擦范围，覆盖了测试点吗？',hint:'保持训练中心 μ=0.5 不动。拖动区间半宽和测试摩擦系数，对比训练分布与单个测试点。',formula:'均匀采样区间 [0.5−w, 0.5+w]；端点计入覆盖',legend:tags('训练区间','测试点'),quiz:['测试点落在区间内，能推断策略一定成功吗？','不能。覆盖只说明该系数位于训练分布的支持集，不保证有限采样充分，也不保证观测、动力学和任务都匹配。'],controls:[input('w','训练半宽 w',.05,.45,.05,.15),input('u','测试摩擦系数 μ',.05,.95,.05,.75)],buttons:[choice('区间之外',{w:.15,u:.75}),choice('刚好在边界',{w:.25,u:.75}),choice('扩大区间',{w:.35,u:.75})],draw(v){const x=n=>25+310*n,lo=.5-v.w,hi=.5+v.w,inside=v.u>=lo-1e-9&&v.u<=hi+1e-9;let g=topLabel('同一轴上比较训练区间与测试点')+line(x(0),111,x(1),111,T3,1.3)+slab(x(lo),96,x(hi)-x(lo),30,P,.35)+dot(x(v.u),111,A,7)+text(x(v.u),70,'测试 '+fmt(v.u),A,'middle',13)+text(180,179,'摩擦系数 μ（无量纲）',T2,'middle',13);return {svg:g,vals:[measure('训练区间','['+fmt(lo)+', '+fmt(hi)+']'),measure('测试点',fmt(v.u)),measure('覆盖判断',inside?'区间内':'区间外')],note:inside?'这一维参数已覆盖。下一步仍要测策略在此测试条件下的表现。':'测试点超出训练区间。扩大区间能改变覆盖判断，但不会自动提高成功率。'};}
    },
    'bench-chunk': {
      lab:'动作块与重规划',match:/动作块|动作分块|动作序列|闭环|chunk|推理延迟/i,title:'目标在第 3 步改变，旧动作还会执行几步？',hint:'动作按块生成，只在块首重新观察。第 3 步开始前，目标从向右改成向左。改变块长，数一数仍按旧目标执行的动作。',formula:'重规划在 1, 1+K, 1+2K, … 步开始前发生；本例忽略推理时延',legend:tags('指令与目标一致','仍沿旧方向'),quiz:['块长从 4 改成 2，会消除所有场景的滞后吗？','不会。本例变化恰好落在第 3 步的块首；如果目标在其他步改变，仍可能要等到下一个块首。'],controls:[input('k','每块动作数',1,6,1,4),input('n','执行到第几步',1,8,1,4)],buttons:[choice('第 3 步仍沿旧方向',{k:4,n:3}),choice('两步一块',{k:2,n:3}),choice('终于重新观察',{k:4,n:5})],anim:dial('n',1,8),draw(v){const first=i=>1+Math.floor((i-1)/v.k)*v.k,dir=i=>i<3?'→':'←';let g=topLabel('上排：目标方向　下排：实际执行的指令'),miss=0;for(let i=1;i<=8;i++){const x=10+(i-1)*43,bad=dir(i)!==dir(first(i)),done=i<=v.n,col=bad?A:P;if(done&&bad)miss++;g+=text(x+18,65,dir(i),T2,'middle',18)+slab(x,88,36,35,done?col:BD,.18)+text(x+18,111,done?dir(first(i)):'·',done?col:T3,'middle',18)+text(x+18,149,String(i),T2,'middle',12);}return {svg:g,vals:[measure('当前块起点','第 '+first(v.n)+' 步'),measure('累计旧方向动作',miss+' 步')],note:dir(v.n)===dir(first(v.n))?'当前动作与目标同向。图里比较重新观察的时机，不表示已经到达目标。':'已经换了目标，但当前动作仍来自上次观察生成的动作块。'};}
    },
    'la-combine': {
      title:'两个方向怎样拼成一个向量？', lab:'线性组合', scale:22, match:/先动手|线性组合|矩阵乘法/,
      hint:'蓝色是 u=(1,1)，橙色是 v=(1,−1)。拖动合向量的圆点，或分别调整两个系数。',
      legend:[['u 的分量',P],['v 的分量',A],['合向量',V]], formula:'au + bv = (a+b, a−b)',
      quiz:['若 a 和 b 同时加 1，终点往哪里走？','横坐标增加 2，纵坐标不变，因为 u+v=(2,0)。'],
      controls:[labCtrl('a','系数 a',-2,2,.1,2),labCtrl('b','系数 b',-2,2,.1,1)],
      buttons:[choice('只取 u',{a:1,b:0}),choice('纵向抵消',{a:1,b:1}),choice('反向叠加',{a:1,b:-1})],
      drag:(x,y)=>({a:(x+y)/2,b:(x-y)/2}),
      draw(v){const p=plane(this.scale), o=[0,0],u=[v.a,v.a],w=[v.b,-v.b],t=[v.a+v.b,v.a-v.b];
        return {svg:p.grid+p.area([o,u,t,w],V)+p.seg(w,t,P,1.4,'4 4')+p.arrow(o,u,P)+p.arrow(u,t,A)+p.arrow(o,t,V)+p.handle(t,V),vals:[readout('第一段',coord(u)),readout('第二段',coord(w)),readout('终点',coord(t))],note:fmt(v.a)+'u + ('+fmt(v.b)+')v = '+coord(t)+'。橙色箭头从蓝色箭头的末端出发。'};}
    },
    'la-project': {
      title:'哪一个点离目标最近？', lab:'正交投影', scale:38, match:/正交投影|三、投影|从方程组到最小二乘|子空间的正交/,
      hint:'目标 b=(2,1) 不动。旋转蓝色直线，看垂足怎样移动，以及虚线残差何时消失。',
      legend:[['允许方向',P],['目标 b',A],['垂足',V]], formula:'p = (b·u)u，‖u‖ = 1',
      quiz:['把蓝线调到水平，最短距离是多少？','垂足是 (2,0)，残差是 (0,1)。最短距离为 1，不是目标到原点的距离。'],
      controls:[labCtrl('angle','直线倾角',-90,90,1,0,'°')],buttons:[choice('水平',{angle:0}),choice('倾斜',{angle:45}),choice('竖直',{angle:90})],
      drag:(x,y)=>({angle:((Math.atan2(y,x)/TAB+270)%180)-90}),
      draw(v){const p=plane(this.scale),u=deg(v.angle),b=[2,1],k=2*u[0]+u[1],a=u.map(x=>x*k),r=[2-a[0],1-a[1]],len=Math.hypot(...r),seg=p.seg;
        let g=p.grid+seg(u.map(x=>-x*6),u.map(x=>x*6),P,1.6)+p.arrow([0,0],b,A)+seg(a,b,V,1.8,'4 3')+p.point(a,V,5);
        if(len>.3){const h=.19,e=u.map(x=>x*h),f=r.map(x=>x*h/len);g+=p.trace([[a[0]+e[0],a[1]+e[1]],[a[0]+e[0]+f[0],a[1]+e[1]+f[1]],[a[0]+f[0],a[1]+f[1]]],T2,1.2);}
        return {svg:g+p.handle(u.map(x=>x*2.15),P),vals:[readout('垂足 p',coord(a)),readout('最短距离',fmt(len,3)),readout('残差 · u',fmt(r[0]*u[0]+r[1]*u[1],4))],note:'投影坐标为 '+coord(a)+'，残差与允许方向垂直。这也是一列矩阵的最小二乘解在几何上的含义。'};}
    },
    'la-area': {
      title:'行列式变号时，方格发生了什么？', lab:'有向面积',scale:37, match:/行列式的几何|行列式.*公理|维数定理/,
      hint:'第一列固定为 (1,0)。改变第二列 (s,h) 的高度和横向偏移，看面积与方向分别由谁决定。',
      legend:[['第一列',P],['第二列',A],['单位方格的像',V]],formula:'A = [1, s; 0, h]，det A = h',
      quiz:['只改变 s，不改变 h，面积会改变吗？','不会。底边长度维持 1，高度绝对值不变；改变 s 只会剪切方格。'],
      controls:[labCtrl('h','有向高度 h',-2,2,.1,1.2),labCtrl('s','剪切偏移 s',-1.5,1.5,.1,.5)],buttons:[choice('翻转',{h:-1,s:.5}),choice('压成线',{h:0,s:.5}),choice('剪切',{h:1,s:1.3})],
      draw(v){const p=plane(this.scale),a=[1,0],b=[v.s,v.h],o=[0,0];return {svg:p.grid+p.trace([o,a,[1,1],[0,1],o],T3,1.5,' stroke-dasharray="4 4"')+p.area([o,a,[1+v.s,v.h],b],V)+p.arrow(o,a,P)+p.arrow(o,b,A),vals:[readout('det A',fmt(v.h)),readout('面积',fmt(Math.abs(v.h))),readout('秩',v.h===0?1:2)],note:v.h===0?'面积为零，两列落在同一直线上，二维空间被压成一条线。':v.h<0?'面积仍是正数；负号表示原来逆时针的两条基向量变成了顺时针。':'两列保持正向；把高度改成负数，对比几何面积与有向面积。'};}
    },
    'la-system': {
      title:'两条直线能有几个公共点？',lab:'方程组',scale:28,match:/三种解|相容性|方程组到最小二乘/,formula:'y = x；y = kx + b',
      hint:'蓝线固定。改变橙线的斜率和截距，区分相交、平行和重合三种情形。',legend:[['y = x',P],['y = kx+b',A],['公共点',V]],
      quiz:['行列式为零时一定无解吗？','不一定。两条平行但不同的直线无解，重合的两条线有无穷多个解。'],
      controls:[labCtrl('k','斜率 k',-1,2,.5,-.5),labCtrl('b','截距 b',-1,1,.5,1)],buttons:[choice('相交',{k:-1,b:1}),choice('平行',{k:1,b:1}),choice('重合',{k:1,b:0})],
      draw(v){const p=plane(this.scale),one=v.k!==1,x=one?v.b/(1-v.k):0,sol=one?coord([x,x]):v.b?'无解':'无穷多解';return {svg:p.grid+p.seg([-7,-7],[7,7],P,3.2)+p.seg([-7,-7*v.k+v.b],[7,7*v.k+v.b],A,2,'6 4')+(one?p.point([x,x],V,5):''),vals:[readout('斜率差 1−k',fmt(1-v.k)),readout('公共点',sol)],note:one?'两式相减得 (1−k)x=b，因此公共点唯一。':v.b?'斜率相同、截距不同，两式相减得到矛盾。':'两个方程描述同一条线，线上任一点都满足。'};}
    },
    'la-ellipse': {
      title:'单位圆怎样被矩阵拉成椭圆？',lab:'奇异值',scale:40,match:/SVD 的几何|条件数：|最优低秩|矩阵范数/,
      hint:'虚线是原来的单位圆。长半轴固定为 2，拖动短半轴，再旋转输出，比较方向和长度。',legend:[['原单位圆',T2],['长半轴',P],['短半轴',A]],formula:'A = R(θ) diag(2, σ₂)',
      quiz:['只旋转输出，条件数会改变吗？','不会。旋转保持长度；条件数只看两条半轴之比。短半轴为零时矩阵奇异。'],
      controls:[labCtrl('s','短半轴 σ₂',0,2,.1,.7),labCtrl('r','输出转角 θ',-90,90,1,25,'°')],buttons:[choice('等比放大',{s:2,r:0}),choice('压成线',{s:0,r:25}),choice('细长椭圆',{s:.3,r:55})],
      draw(v){const p=plane(this.scale),o=[0,0],u=deg(v.r,2),w=deg(v.r+90,v.s),pts=[];for(let i=0;i<=96;i++){const a=2*Math.PI*i/96;pts.push([u[0]*Math.cos(a)+w[0]*Math.sin(a),u[1]*Math.cos(a)+w[1]*Math.sin(a)]);}return {svg:p.grid+'<g stroke-dasharray="4 4">'+circle(...p.xy(o),this.scale,T2)+'</g>'+p.area(pts,V)+p.arrow(o,u,P)+p.arrow(o,w,A),vals:[readout('长半轴 σ₁','2'),readout('短半轴 σ₂',fmt(v.s)),readout('条件数 κ₂',v.s?fmt(2/v.s,2):'∞')],note:v.s?'最强方向拉伸 2 倍，最弱方向拉伸 '+fmt(v.s)+' 倍；短半轴越短，沿它做逆变换时越容易放大误差。':'短半轴消失，单位圆的像是线段。矩阵的秩为 1，不存在普通逆矩阵。'};}
    },
    'la-quadratic': {
      title:'沿不同方向，同一个二次型能否变号？',lab:'二次型',scale:59,match:/二次型的几何|二次型的五种分类|Rayleigh 商/,
      hint:'沿单位圆选择方向。右侧的值是该方向上的二次型，不是向量长度。',legend:[['单位圆',T2],['选定方向',P]],formula:'q(x,y) = x² + λy²；x²+y² = 1',
      quiz:['只测到一个方向的 q 大于零，能断定正定吗？','不能。令 λ=−1，水平方向取值为 1，竖直方向取值为 −1。正定要求每个非零向量上都为正。'],
      controls:[labCtrl('l','纵向系数 λ',-2,2,.1,-1),labCtrl('r','方向角',0,180,1,60,'°')],buttons:[choice('正定',{l:2,r:90}),choice('半正定',{l:0,r:90}),choice('不定',{l:-1,r:90})],
      draw(v){const p=plane(this.scale),u=deg(v.r),q=u[0]**2+v.l*u[1]**2,type=v.l>0?'正定':v.l<0?'不定':'半正定（非正定）';let g=p.grid;for(let i=0;i<120;i++){const a=deg(i*3),b=deg((i+1)*3),mid=deg(i*3+1.5);g+=p.seg(a,b,mid[0]**2+v.l*mid[1]**2<0?A:V,3);}return {svg:g+p.arrow([0,0],u,P)+p.point(u,P,4),vals:[readout('q(u)',fmt(q,3)),readout('单位圆最小值',fmt(Math.min(1,v.l))),readout('分类',type)],note:'紫色弧段取非负值，橙色弧段取负值。单位圆上的取值介于 '+fmt(Math.min(1,v.l))+' 与 '+fmt(Math.max(1,v.l))+' 之间。'};}
    },

    /* 1 ─ 采样与混叠：ai-infra 采样率分层 */
    'aliasing': {
      title: '采样与混叠',
      hint: '拖动信号频率与采样率，看高频接触振动如何被折返成一段虚假的慢变趋势。',
      controls: [
        { k: 'f', label: '信号频率', min: 10, max: 120, step: 1, val: 60, unit: ' Hz' },
        { k: 's', label: '采样率', min: 15, max: 200, step: 1, val: 30, unit: ' Hz' }
      ],
      draw: function (v) {
        var f = v.f, s = v.s, T = 0.1, mid = 100, amp = 62, i, t, x, y, k;
        var al = Math.abs(f - s * Math.round(f / s));
        var g = frame('时间窗 0.1 秒', '幅值');
        var pts = [], px = [], py = [], marks = '';
        for (i = 0; i <= 600; i++) {
          t = i / 600 * T;
          pts.push([X0 + i / 600 * CW, mid - amp * Math.sin(2 * Math.PI * f * t)]);
        }
        for (k = 0; k / s <= T; k++) {
          t = k / s; x = X0 + t / T * CW; y = mid - amp * Math.sin(2 * Math.PI * f * t);
          px.push(x); py.push(y); marks += dot(x, y, K, 3.8);
        }
        g += path(pts, P, 1.6) + path(px.map(function (q, j) { return [q, py[j]]; }), K, 1.8) + marks;
        g += text(X0 + 8, Y0 + 12, '原始连续信号', P, null, 11) +
             text(X0 + 8, Y0 + 26, '采样后能看到的信号', K, null, 11);
        return {
          svg: g,
          vals: [readout('Nyquist 上限', fmt(s / 2, 1) + ' Hz'), readout('表观频率', fmt(al, 1) + ' Hz')],
          note: f <= s / 2 + 1e-9
            ? '采样率高于信号带宽的两倍，采样点能还原原始振动，不会混叠。'
            : '发生混叠：' + f + ' Hz 的振动被 ' + s + ' Hz 采样折返成 ' + fmt(al, 1) +
              ' Hz 的慢变趋势。策略会把它误当成物体在滑动而做错误补偿，抗混叠滤波必须放在传感器侧。'
        };
      }
    },

    /* 2 ─ 排队时延与组批：ai-infra 排队论 */
    'queue-delay': {
      title: '排队时延与组批等待',
      hint: '加大到达率或批量大小，看两条时延曲线为什么方向相反。',
      controls: [
        { k: 'l', label: '到达率 λ', min: 20, max: 196, step: 1, val: 80, unit: ' /s' },
        { k: 'b', label: '组批大小 b', min: 1, max: 16, step: 1, val: 8, unit: '' }
      ],
      draw: function (v) {
        var mu = 200, l = v.l, b = v.b;
        var W = function (x) { return 1000 / (mu - x); };
        var B = function (x) { return 1000 * (b - 1) / (2 * x); };
        var g = frame('到达率 λ（请求/秒）', '时延 ms');
        g += curve(function (x) { return B(x); }, 20, 196, 0, 300, S, 2);
        g += curve(function (x) { return W(x); }, 20, 196, 0, 300, P, 2);
        g += line(mx(l, 20, 196), Y0, mx(l, 20, 196), Y1, T3, 1, '4 3');
        g += dot(mx(l, 20, 196), my(clamp(W(l), 0, 300), 0, 300), P, 4.5);
        g += dot(mx(l, 20, 196), my(clamp(B(l), 0, 300), 0, 300), S, 4.5);
        g += text(X0 + 8, Y0 + 12, '系统停留时间 W', P, null, 11) +
             text(X0 + 8, Y0 + 26, '组批等待', S, null, 11) +
             line(X0, my(20, 0, 300), X1, my(20, 0, 300), A, 1, '5 3') +
             text(X1 - 4, my(20, 0, 300) - 5, '50 Hz 控制预算 20 ms', A, 'end', 10);
        var tot = W(l) + B(l);
        return {
          svg: g,
          vals: [readout('利用率 ρ', fmt(l / mu, 2)), readout('W', fmt(W(l), 1) + ' ms'),
                 readout('组批等待', fmt(B(l), 1) + ' ms')],
          note: 'ρ 接近 1 时 W 按 1/(1−ρ) 发散，而组批等待随 λ 增大反而下降，两者方向相反。当前两项合计 ' +
            fmt(tot, 1) + ' ms' + (tot > 20 ? '，已超过 50 Hz 的 20 ms 预算：该缩短组批窗口或改连续批处理，而不是加卡。' : '，仍在预算内。')
        };
      }
    },

    /* 3 ─ 向量化吞吐拐点：humanoid 仿真环境 */
    'vec-env': {
      title: '向量化环境的吞吐拐点',
      hint: '拖动并行环境数，看固定开销被摊薄后为什么会出现峰值。',
      controls: [{ k: 'p', label: '并行环境数（对数）', min: 0, max: 100, step: 1, val: 78, unit: '' }],
      draw: function (v) {
        var N = Math.round(Math.pow(2, v.p / 100 * 13));
        var step = function (n) {
          return 0.0012 + 8e-6 * Math.pow(n, 0.85) + 1e-5 * Math.max(0, n - 2048) +
                 3e-5 * Math.pow(n, 0.8) + 6e-10 * n;
        };
        var rate = function (n) { return n / step(n); };
        var best = 1, br = 0, i, n;
        for (i = 0; i <= 100; i++) {
          n = Math.round(Math.pow(2, i / 100 * 13));
          if (rate(n) > br) { br = rate(n); best = n; }
        }
        var g = frame('并行环境数 N（对数）', '采样率 /s');
        var pts = [];
        for (i = 0; i <= 180; i++) {
          n = Math.pow(2, i / 180 * 13);
          pts.push([mx(i / 180 * 13, 0, 13), my(rate(n), 0, 150000)]);
        }
        g += path(pts, P, 2);
        g += line(mx(Math.log2(best), 0, 13), Y0, mx(Math.log2(best), 0, 13), Y1, S, 1, '4 3');
        g += dot(mx(Math.log2(N), 0, 13), my(rate(N), 0, 150000), K, 4.6);
        g += text(mx(Math.log2(best), 0, 13) + 5, Y0 + 12, '峰值 N ≈ ' + best, S, null, 11);
        return {
          svg: g,
          vals: [readout('当前 N', String(N)), readout('每步耗时', fmt(step(N) * 1000, 2) + ' ms'),
                 readout('采样率', fmt(rate(N), 0) + ' /s')],
          note: N > best
            ? '已越过拐点：GPU 饱和后仿真耗时转为线性增长，继续加环境只会抬高显存与样本相关性，吞吐反而下降。'
            : '固定调用开销正被摊薄，吞吐随 N 上升；先扫到拐点再动网络结构，比在单环境上调奖励省时间。'
        };
      }
    },

    /* 4 ─ 观测历史与可辨识性：humanoid POMDP */
    'obs-history': {
      title: '观测历史与特权信息可辨识度',
      hint: '加长观测历史、调高观测噪声，看学生策略能推断出多少地形信息。',
      controls: [
        { k: 'h', label: '历史步数 H', min: 1, max: 40, step: 1, val: 3, unit: ' 步' },
        { k: 'n', label: '观测噪声 σ', min: 5, max: 60, step: 1, val: 15, unit: '' }
      ],
      draw: function (v) {
        var sig = v.n / 100;
        var D = function (h) { return clamp(0.99 - 0.42 * Math.exp(-(h - 1) / 3) - 1.2 * Math.max(0, sig - 0.15), 0.02, 0.995); };
        var g = frame('历史步数 H（50 Hz 下每步 0.02 秒）', '可辨识度');
        g += curve(function (h) { return D(h); }, 1, 40, 0, 1, P, 2);
        g += line(mx(25, 1, 40), Y0, mx(25, 1, 40), Y1, S, 1, '4 3');
        g += text(mx(25, 1, 40) + 5, Y0 + 12, '0.5 秒', S, null, 11);
        g += dot(mx(v.h, 1, 40), my(D(v.h), 0, 1), K, 4.6);
        return {
          svg: g,
          vals: [readout('历史时长', fmt(v.h * 0.02, 2) + ' s'), readout('可辨识度', fmt(D(v.h), 3)),
                 readout('继续加长的增益', fmt(D(Math.min(40, v.h + 10)) - D(v.h), 3))],
          note: v.h >= 25
            ? '曲线已饱和，再加长历史几乎没有信息增益，反而会把过时的地形信息带进当前决策。'
            : sig > 0.3
              ? '噪声压低了整条曲线：此时该先改传感器与滤波，而不是加长历史或加大网络。'
              : '短历史推不出地形这类特权量；先算信息够不够，再决定 teacher-student 用多大容量。'
        };
      }
    },

    /* 5 ─ 奖励项尺度：humanoid 奖励不是目标函数 */
    'reward-scale': {
      title: '奖励项的梯度尺度',
      hint: '调各项权重，再切换归一化，看究竟是哪一项在真正主导训练。',
      controls: [
        { k: 'a', label: '速度跟踪权重', min: 0, max: 30, step: 1, val: 10, unit: '' },
        { k: 'b', label: '能耗项权重', min: 0, max: 30, step: 1, val: 10, unit: '' },
        { k: 'c', label: '滑动惩罚权重', min: 0, max: 30, step: 1, val: 10, unit: '' },
        { k: 'n', label: '归一化（1 开）', min: 0, max: 1, step: 1, val: 0, unit: '' }
      ],
      draw: function (v) {
        var rms = [1.0, 0.428, 2.222, 0.213];
        var w = [1, v.a / 10, v.b / 10, v.c / 10];
        var names = ['存活', '速度跟踪', '能耗', '滑动惩罚'];
        var eff = rms.map(function (r, i) { return (v.n ? 1 : r) * w[i]; });
        var sum = eff.reduce(function (a, b) { return a + b; }, 0) || 1;
        var share = eff.map(function (e) { return e / sum; });
        var top = share.indexOf(Math.max.apply(null, share));
        var cols = [T3, P, A, K];
        var g = frame(null, '相对梯度占比');
        var y = Y0 + 18;
        eff.forEach(function (e, i) {
          var bw = share[i] * CW * 0.92;
          g += '<rect x="' + fmt(X0 + 4, 1) + '" y="' + fmt(y, 1) + '" width="' + fmt(bw, 1) +
               '" height="20" rx="3" fill="' + cols[i] + '" opacity="' + (i === top ? 0.95 : 0.55) + '"/>';
          g += text(X0 + 10, y + 14, names[i] + ' ' + fmt(share[i] * 100, 1) + '%', 'var(--t1)', null, 11);
          y += 38;
        });
        return {
          svg: g,
          vals: [readout('主导项', names[top]), readout('主导占比', fmt(share[top] * 100, 1) + '%'),
                 readout('归一化', v.n ? '开' : '关')],
          note: v.n
            ? '各项已除典型量级，权重大小才具有可比含义；改权重前必须先做这一步。'
            : '能耗项 RMS 约 2.222、滑动惩罚仅 0.213，未归一化时力矩量级天然压过其他项，调权重得到的是假结论。'
        };
      }
    },

    /* 6 ─ 欧拉角与万向锁：robot-kinematics 旋转表示 */
    'quaternion': {
      title: '欧拉角与万向锁',
      hint: '把俯仰角推向 ±90°，看三个旋转环为什么会退化成两个。',
      controls: [
        { k: 'p', label: '俯仰角 pitch', min: -90, max: 90, step: 1, val: 20, unit: '°' },
        { k: 'y', label: '偏航角 yaw', min: 0, max: 180, step: 1, val: 30, unit: '°' }
      ],
      draw: function (v) {
        var cx = 320, cy = 100, a = v.p * Math.PI / 180, yaw = v.y * Math.PI / 180;
        var deg = Math.abs(90 - Math.abs(v.p));
        var cond = 1 / Math.max(0.02, Math.cos(a));
        var g = frame(null, '三个旋转环（俯视投影）');
        g += circle(cx, cy, 74, BD, 'none');
        var rings = [
          { r: 70, ry: 26, rot: 0, col: P },
          { r: 58, ry: 22, rot: yaw * 180 / Math.PI, col: S },
          { r: 46, ry: 18, rot: v.p * 0.9, col: K }
        ];
        rings.forEach(function (q) {
          g += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + q.r + '" ry="' + q.ry +
               '" transform="rotate(' + fmt(q.rot, 1) + ' ' + cx + ' ' + cy + ')" fill="none" stroke="' +
               q.col + '" stroke-width="2"/>';
        });
        var ex = cx + 62 * Math.cos(a), ey = cy - 62 * Math.sin(a);
        g += line(cx, cy, ex, ey, A, 2.4) + dot(ex, ey, A, 4.5);
        g += text(X0 + 8, Y0 + 12, 'pitch', P, null, 11) + text(X0 + 8, Y0 + 26, 'yaw', S, null, 11) +
             text(X0 + 8, Y0 + 40, 'roll', K, null, 11);
        return {
          svg: g,
          vals: [readout('距万向锁', fmt(deg, 0) + '°'), readout('雅可比条件数', fmt(cond, 2)),
                 readout('有效自由度', deg < 6 ? '2（退化）' : '3')],
          note: deg < 6
            ? 'pitch 接近 ±90° 时两个旋转轴重合，欧拉角参数化出现奇点：同一个姿态有无穷多组角，微小转动需要巨大角速度。四元数或旋转矩阵没有这个奇点。'
            : '三轴仍可区分，欧拉角参数化可用；条件数随 pitch 增大而上升，插值与控制的数值稳定裕度在收窄。'
        };
      }
    },

    /* 7 ─ 卡尔曼增益：sensors-hardware 传感器融合 */
    'kalman': {
      title: '过程噪声、观测噪声与卡尔曼增益',
      hint: '调 Q 与 R，看滤波器在「信模型」和「信传感器」之间怎么取舍。',
      controls: [
        { k: 'q', label: '过程噪声 Q', min: 1, max: 100, step: 1, val: 10, unit: '' },
        { k: 'r', label: '观测噪声 R', min: 5, max: 200, step: 1, val: 50, unit: '' }
      ],
      draw: function (v) {
        var Q = v.q / 100, R = v.r / 100;
        var Pst = (Q + Math.sqrt(Q * Q + 4 * Q * R)) / 2;
        var Kg = Pst / (Pst + R);
        var truth = [], obs = [], filt = [], i, n = 120;
        var st = 0, xx = 0;
        for (i = 0; i < n; i++) {
          st = 0.8 * Math.sin(i / 12) + 0.2 * Math.sin(i / 4);
          xx = xx + Math.sqrt(Q) * (((i * 37) % 17) / 17 - 0.5) * 0.35;
          var z = st + Math.sqrt(R) * (((i * 53) % 23) / 23 - 0.5) * 1.6;
          xx = xx + Kg * (z - xx);
          truth.push(st); obs.push(z); filt.push(xx);
        }
        var va = -2, vb = 2;
        var mk = function (arr, col, w) {
          return path(arr.map(function (q, j) { return [mx(j, 0, n - 1), my(q, va, vb)]; }), col, w);
        };
        var g = frame('时间步', '状态值');
        g += mk(obs, T3, 1) + mk(truth, P, 2) + mk(filt, S, 2.2);
        g += text(X0 + 8, Y0 + 12, '真值', P, null, 11) + text(X0 + 60, Y0 + 12, '滤波', S, null, 11) +
             text(X0 + 112, Y0 + 12, '观测', T3, null, 11);
        var eObs = Math.sqrt(obs.reduce(function (a, q, j) { return a + (q - truth[j]) * (q - truth[j]); }, 0) / n);
        var eFil = Math.sqrt(filt.reduce(function (a, q, j) { return a + (q - truth[j]) * (q - truth[j]); }, 0) / n);
        return {
          svg: g,
          vals: [readout('稳态增益 K', fmt(Kg, 3)), readout('观测 RMSE', fmt(eObs, 3)),
                 readout('滤波 RMSE', fmt(eFil, 3))],
          note: Kg > 0.5
            ? 'K 偏大，滤波器更信观测：响应快，但传感器噪声会更多进入状态估计。'
            : 'K 偏小，滤波器更信过程模型：噪声被压住，代价是相位滞后与对模型误差的敏感。'
        };
      }
    },

    /* 8 ─ PID 响应：robot-dynamics / 控制 */
    'pid': {
      title: 'PID 增益与阶跃响应',
      hint: '调三个增益，看超调与调节时间怎么此消彼长。',
      controls: [
        { k: 'p', label: 'Kp', min: 0, max: 80, step: 1, val: 20, unit: '' },
        { k: 'i', label: 'Ki', min: 0, max: 30, step: 1, val: 2, unit: '' },
        { k: 'd', label: 'Kd', min: 0, max: 40, step: 1, val: 8, unit: '' }
      ],
      draw: function (v) {
        var Kp = v.p / 10, Ki = v.i / 100, Kd = v.d / 10;
        var x = 0, vx = 0, integ = 0, dt = 0.05, n = 160, arr = [], j, peak = 0, settle = -1;
        for (j = 0; j < n; j++) {
          var e = 1 - x;
          integ += e * dt;
          var u = Kp * e + Ki * integ - Kd * vx;
          vx += (u - 1.2 * vx - 1.0 * x) * dt;
          x += vx * dt;
          if (!isFinite(x)) x = 20;
          x = clamp(x, -3, 20);
          arr.push(x);
          if (j > 3) peak = Math.max(peak, x);
          if (settle < 0 && j > 10) {
            var ok = true;
            for (var q = j - 8; q <= j; q++) if (Math.abs(arr[q] - 1) > 0.05) ok = false;
            if (ok) settle = j;
          }
        }
        var va = -0.5, vb = 2.2;
        var g = frame('时间（秒）', '输出');
        g += line(X0, my(1, va, vb), X1, my(1, va, vb), T3, 1, '5 3');
        g += path(arr.map(function (q, k) { return [mx(k, 0, n - 1), my(q, va, vb)]; }), P, 2);
        if (settle > 0) g += line(mx(settle, 0, n - 1), Y0, mx(settle, 0, n - 1), Y1, S, 1, '4 3');
        return {
          svg: g,
          vals: [readout('超调量', fmt(Math.max(0, peak - 1) * 100, 1) + '%'),
                 readout('调节时间', settle > 0 ? fmt(settle * dt, 2) + ' s' : '未收敛'),
                 readout('终值误差', fmt(Math.abs(1 - arr[n - 1]), 3))],
          note: settle < 0
            ? '当前增益下响应没有进入 ±5% 带：积分增益过大或阻尼不足都会造成持续振荡，先降 Ki 或加 Kd。'
            : 'Kd 提供阻尼压住超调，Ki 消掉稳态误差但会引入滞后；三个增益是在同一条响应曲线上抢预算。'
        };
      }
    },

    /* 9 ─ 雅可比奇异与可操作度：robot-kinematics 逆运动学 */
    'jacobian': {
      title: '2R 机械臂的雅可比奇异',
      hint: '拖动第二关节角，看手臂伸直时可操作度椭圆为什么压成一条线。',
      controls: [{ k: 't', label: '第二关节角 θ₂', min: 0, max: 180, step: 1, val: 60, unit: '°' }],
      draw: function (v) {
        var a = v.t * Math.PI / 180, th1 = 0.5;
        var L = 78, cx = 300, cy = 120;
        var j1 = [cx, cy];
        var j2 = [cx + L * Math.cos(th1), cy - L * Math.sin(th1)];
        var ee = [j2[0] + L * Math.cos(th1 + a), j2[1] - L * Math.sin(th1 + a)];
        var smin = Math.abs(Math.sin(a)), smax = Math.sqrt(2 + 2 * Math.cos(a)) + 0.001;
        var cond = smax / Math.max(0.02, smin);
        var g = frame(null, '构型与可操作度椭圆');
        g += line(j1[0], j1[1], j2[0], j2[1], P, 5);
        g += line(j2[0], j2[1], ee[0], ee[1], S, 5);
        g += circle(j1[0], j1[1], 6, T2, BG) + circle(j2[0], j2[1], 6, T2, BG) + dot(ee[0], ee[1], A, 5);
        var ex = 510, ey = 100, rx = 12 + smax / 2 * 34, ry = 4 + smin * 34;
        g += '<ellipse cx="' + ex + '" cy="' + ey + '" rx="' + fmt(rx, 1) + '" ry="' + fmt(ry, 1) +
             '" fill="none" stroke="' + K + '" stroke-width="2"/>';
        g += dot(ex, ey, T3, 2.5) + text(ex, ey + 52, '末端速度可达方向', T3, 'middle', 10);
        g += text(X0 + 8, Y0 + 12, 'θ₂ = ' + v.t + '°', T2, null, 11);
        return {
          svg: g,
          vals: [readout('|sin θ₂|', fmt(smin, 3)), readout('条件数', fmt(cond, 1)),
                 readout('状态', smin < 0.1 ? '接近奇异' : '良态')],
          note: smin < 0.1
            ? '两杆共线，沿径向的速度方向丢失，雅可比最小奇异值趋零；逆解的 τ=JᵀF 仍有限，但逆映射会把误差放大约 1/σ_min。'
            : '椭圆越圆，各方向的速度能力越均衡；条件数是判断构型是否适合做力控与逆解的可核算指标。'
        };
      }
    },

    /* 10 ─ 域随机化分布契约：physics-simulation */
    'dr-bound': {
      title: '域随机化的分布契约',
      hint: '调训练分布宽度与真机偏差，看覆盖率与保守性能之间的取舍。',
      controls: [
        { k: 'w', label: '训练分布宽度', min: 5, max: 100, step: 1, val: 40, unit: '' },
        { k: 'd', label: '真机参数偏差', min: 0, max: 100, step: 1, val: 20, unit: '' }
      ],
      draw: function (v) {
        var w = v.w / 100, d = v.d / 100, sig = 0.25;
        var cov = clamp(0.5 + (w - d) / (2 * sig), 0, 1);
        var perf = cov * (1 - 0.35 * w);
        var g = frame('参数 ξ', '概率密度');
        var fn1 = function (x) { return Math.exp(-x * x / (2 * w * w)) / (w * 2.5066); };
        var fn2 = function (x) { return Math.exp(-(x - d) * (x - d) / (2 * sig * sig)) / (sig * 2.5066); };
        g += curve(fn2, -1, 1, 0, 2.2, S, 2);
        g += curve(fn1, -1, 1, 0, 2.2, P, 2);
        g += line(mx(-w, -1, 1), Y0, mx(-w, -1, 1), Y1, P, 1, '4 3');
        g += line(mx(w, -1, 1), Y0, mx(w, -1, 1), Y1, P, 1, '4 3');
        g += dot(mx(d, -1, 1), my(fn2(d), 0, 2.2), K, 4.5);
        g += text(X0 + 8, Y0 + 12, '训练分布', P, null, 11) + text(X0 + 90, Y0 + 12, '部署分布', S, null, 11);
        return {
          svg: g,
          vals: [readout('覆盖率', fmt(cov * 100, 1) + '%'), readout('平均性能（示意）', fmt(perf, 3)),
                 readout('宽度', fmt(w, 2))],
          note: cov < 0.6
            ? '真机偏差落在训练分布之外，策略遇到的是分布外参数；此时该按实测执行残差重新定宽度，而不是继续盲目加宽。'
            : w > 0.7
              ? '覆盖够了但分布过宽：容量被花在永远不会出现的极端参数上，平均性能被拉低。'
              : '覆盖与保守性能刚好平衡。分布契约要由执行残差导出，不是随手设均匀噪声。'
        };
      }
    },

    /* 11 ─ 学习率与条件数：calculus-optimization */
    'lr-converge': {
      title: '学习率、条件数与收敛轨迹',
      hint: '调学习率与二次型条件数，看梯度下降为什么会沿长轴来回振荡。',
      controls: [
        { k: 'l', label: '学习率 η', min: 1, max: 120, step: 1, val: 20, unit: '' },
        { k: 'k', label: '条件数 κ', min: 1, max: 20, step: 1, val: 8, unit: '' }
      ],
      draw: function (v) {
        var eta = v.l / 100, kap = v.k;
        var cx = 330, cy = 100, sc = 46;
        var g = frame(null, '参数空间');
        [1, 2, 3, 4].forEach(function (r) {
          g += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + fmt(r * sc / Math.sqrt(1), 1) +
               '" ry="' + fmt(r * sc / Math.sqrt(kap), 1) + '" fill="none" stroke="' + BD + '" stroke-width="1"/>';
        });
        var x = 1, y = 1, traj = [], i, diverged = false, steps = -1;
        for (i = 0; i < 60; i++) {
          traj.push([cx + x * sc, cy - y * sc / Math.sqrt(kap)]);
          if (Math.abs(x) < 0.01 && Math.abs(y) < 0.01) { steps = i; break; }
          x *= (1 - eta); y *= (1 - eta * kap);
          if (!isFinite(x) || Math.abs(x) > 6 || Math.abs(y) > 6) { diverged = true; break; }
        }
        g += path(traj, P, 1.8);
        traj.forEach(function (q) { g += dot(q[0], q[1], K, 2.6); });
        g += dot(cx, cy, S, 4.5);
        return {
          svg: g,
          vals: [readout('ηκ', fmt(eta * kap, 2)), readout('收敛步数', diverged ? '发散' : (steps < 0 ? '> 60' : String(steps))),
                 readout('稳定条件', eta * kap < 2 ? '满足' : '不满足')],
          note: diverged || eta * kap >= 2
            ? 'ηκ ≥ 2 时高曲率方向振荡放大并发散。条件数越大，可用的最大学习率越小，这正是预条件与二阶方法的立足点。'
            : 'ηκ < 2 保证稳定，但收敛速度由 (1−η) 的慢方向决定：η 沿长轴合适时，短轴方向仍会拖慢整体。'
        };
      }
    },

    /* 12 ─ 针孔相机与景深：sensors-hardware 相机章 */
    'pinhole': {
      title: '针孔成像、焦距与弥散圆',
      hint: '调焦距与物距，看像高、放大率和失焦弥散圆怎么变化。',
      controls: [
        { k: 'f', label: '焦距 f', min: 10, max: 80, step: 1, val: 35, unit: ' mm' },
        { k: 'z', label: '物距 Z', min: 5, max: 100, step: 1, val: 30, unit: '' }
      ],
      draw: function (v) {
        var f = v.f, Z = v.z / 10, Hobj = 0.5, Zf = 3, aperture = 0.004;
        var himg = f * Hobj / (Z * 1000) * 1000;
        var M = f / (Z * 1000);
        var coc = aperture * f * Math.abs(Z - Zf) / (Z * 1000) * 1000;
        var cx = 300, cy = 100, objX = 90, imgX = 500;
        var oh = 58, ih = clamp(himg * 240, -70, 70);
        var g = frame(null, '成像几何');
        g += line(objX, cy, objX, cy - oh, C, 3) + dot(objX, cy - oh, C, 3.5);
        g += line(cx, Y0 + 10, cx, Y1 - 10, T2, 2);
        g += line(imgX, Y0 + 10, imgX, Y1 - 10, BD, 2);
        g += line(objX, cy - oh, cx, cy, P, 1.4) + line(cx, cy, imgX, cy + ih, P, 1.4);
        g += line(objX, cy, cx, cy, T3, 1, '4 3') + line(cx, cy, imgX, cy, T3, 1, '4 3');
        g += text(objX - 6, cy + 16, '物体', C, 'start', 11) +
             text(cx, Y0 + 8, '镜头', T2, 'middle', 11) +
             text(imgX, Y0 + 8, '像面', T3, 'middle', 11);
        return {
          svg: g,
          vals: [readout('像高', fmt(himg, 3) + ' mm'), readout('放大率', fmt(M, 4)),
                 readout('弥散圆', fmt(coc, 3) + ' mm')],
          note: coc > 0.03
            ? '物距明显偏离对焦距离（3 m），弥散圆变大：这是几何失焦，不是噪声，靠图像去模糊或调策略都补不回来。'
            : '当前接近合焦，弥散圆小于常见像元尺度。焦距越长放大率越大，但视场角与景深同时收窄。'
        };
      }
    },

    /* 13 ─ 注意力掩码与信息流：vla-models / world-models */
    'attention-mask': {
      title: '注意力掩码决定信息往哪流',
      hint: '调窗口大小，看「训练期可读、部署期不依赖」的非对称掩码怎么写成结构。',
      controls: [{ k: 'w', label: '可见窗口 w', min: 1, max: 8, step: 1, val: 4, unit: '' }],
      draw: function (v) {
        var n = 8, w = v.w, cell = 20, ox = 150, oy = 30, g = frame(null, '行 → 列的可读性');
        var visible = 0;
        for (var r = 0; r < n; r++) {
          for (var c = 0; c < n; c++) {
            var ok = c <= r && c >= r - w + 1;
            var aux = (r < 2 && c >= 6);
            var col = aux ? V : (ok ? P : BD);
            if (ok) visible++;
            g += '<rect x="' + (ox + c * cell) + '" y="' + (oy + r * cell) + '" width="' + (cell - 2) +
                 '" height="' + (cell - 2) + '" rx="2" fill="' + col + '" opacity="' + (ok || aux ? 0.9 : 0.5) + '"/>';
          }
          g += text(ox - 8, oy + r * cell + 14, String(r + 1), T3, 'end', 10);
          g += text(ox + r * cell + 8, oy - 6, String(r + 1), T3, 'middle', 10);
        }
        // 图例放到矩阵右侧空白区，避开左上角的列号 / 行号标签
        g += text(340, Y0 + 12, '蓝：策略可读', P, null, 11) +
             text(340, Y0 + 26, '紫：辅助分支可读视觉', V, null, 11) +
             text(340, Y0 + 40, '策略全程读不到几何 token', T3, null, 11);
        return {
          svg: g,
          vals: [readout('可见连接', visible + ' / 64'), readout('可见比例', fmt(visible / 64 * 100, 1) + '%'),
                 readout('部署期辅助分支', '可移除')],
          note: '非对称注意力把因果方向写死：几何分支能读视觉特征、策略却读不到几何 token，于是几何梯度只反传监督骨干、不制造前向依赖，推理时整条分支可摘除。窗口大小决定策略的时间感受野。'
        };
      }
    },

    /* 14 ─ 折扣因子与有效视野：imitation-learning / RL */
    'discount-horizon': {
      title: '折扣因子与有效视野',
      hint: '调 γ 与控制频率，算清楚策略到底能「看」多远。',
      controls: [
        { k: 'g', label: 'γ × 1000', min: 800, max: 999, step: 1, val: 990, unit: '' },
        { k: 'f', label: '控制频率', min: 10, max: 100, step: 1, val: 50, unit: ' Hz' }
      ],
      draw: function (v) {
        var gamma = v.g / 1000, f = v.f;
        var horizon = 1 / (1 - gamma) / f;
        var n = 120;
        var g = frame('步数 k', '回报权重 γᵏ');
        g += curve(function (k) { return Math.pow(gamma, k); }, 0, n, 0, 1, P, 2);
        var kh = 1 / (1 - gamma);
        g += line(mx(kh, 0, n), Y0, mx(kh, 0, n), Y1, S, 1, '4 3');
        g += text(Math.min(X1 - 4, mx(kh, 0, n) + 5), Y0 + 12, '1/(1−γ) ≈ ' + fmt(kh, 0) + ' 步', S, 'end', 10);
        return {
          svg: g,
          vals: [readout('有效视野', fmt(horizon, 2) + ' s'), readout('特征步数', fmt(kh, 0)),
                 readout('γ', fmt(gamma, 3))],
          note: horizon < 5
            ? '有效视野只有 ' + fmt(horizon, 2) + ' 秒，覆盖不了长程任务。想教长程行为得改课程与终止条件，把 γ 调到 0.999 只会放大回报方差。'
            : '视野够长，但回报方差也随之上升；此时更该关注优势估计与信用分配，而不是继续加大 γ。'
        };
      }
    },

    /* ===== 第二批：动画 / 交互按钮 / 更多主题 ===== */

    /* 15 ─ 傅里叶：谐波叠加与 Gibbs 过冲（动画） */
    'fourier': {
      title: '谐波叠加与方波逼近',
      hint: '播放动画看奇次谐波逐项加入，方波的跳变处为什么会一直留着过冲。',
      controls: [{ k: 'n', label: '奇次谐波项数', min: 1, max: 21, step: 1, val: 1, unit: ' 项' }],
      anim: { k: 'n', from: 1, to: 21, frames: 40, fps: 12 },
      buttons: [{ label: '仅基频', patch: { n: 1 } }, { label: '5 项', patch: { n: 5 } },
                { label: '21 项', patch: { n: 21 } }],
      draw: function (v) {
        var n = Math.max(1, v.n), g = frame('一个周期', '幅值'), i, j, u, y;
        var sq = [];
        for (j = 0; j <= 160; j++) { u = j / 160; sq.push([mx(u, 0, 1), my(u < 0.5 ? 1 : -1, -1.4, 1.4)]); }
        g += path(sq, T3, 1.4, ' stroke-dasharray="4 4"');
        var pts = [], peak = 0;
        for (j = 0; j <= 320; j++) {
          u = j / 320; y = 0;
          for (i = 0; i < n; i++) y += 4 / Math.PI / (2 * i + 1) * Math.sin(2 * Math.PI * (2 * i + 1) * u);
          peak = Math.max(peak, Math.abs(y));
          pts.push([mx(u, 0, 1), my(clamp(y, -1.4, 1.4), -1.4, 1.4)]);
        }
        g += path(pts, P, 2);
        return { svg: g,
          vals: [readout('最高谐波', (2 * n - 1) + ' 次'), readout('跳变处峰值', fmt(peak, 3)),
                 readout('理论目标', '1.0')],
          note: '增加谐波只让过渡沿变陡，跳变附近的过冲稳定在约 9%（Gibbs 现象），不会随项数消失。频域截断等价于时域卷积上一个 sinc 核，这对接触/碰撞这类突变信号尤其要小心。'
        };
      }
    },

    /* 16 ─ 线性变换：行列式与条件数（按钮） */
    'matrix-transform': {
      title: '一张方格纸，怎样被拉宽、推斜和旋转？', lab:'方格变换', paired:true, match:/矩阵 = 线性映射|几何变换的完整分类|行列式的几何|线性映射：|齐次变换矩阵|定义与几何意义/,
      hint: '盯住右上角的圆点 P。先点「只剪切」：底边不动，顶边向右滑一格。再点「只旋转」，看整张纸怎样绕原点转动。',
      legend:[['变换前轮廓（虚线）',T2],['原来的底边',P],['原来的左边',A],['角点 P',V]],
      formula:'同一把尺 · 每个大格边长为 1', quiz:['只把顶边推斜，纸的面积会变吗？','不会。底边长度和上下两边间的垂直距离都没变；倾斜的边变长，不等于高度变大。'],
      controls: [
        labCtrl('s','① 横向拉宽',.2,2,.1,1,'倍'), labCtrl('h','② 顶边推移',-1,1,.1,1,'格'), labCtrl('r','③ 绕原点旋转',-90,180,1,0,'°')
      ],
      buttons:[choice('原样',{s:1,h:0,r:0}),choice('只拉宽',{s:2,h:0,r:0}),choice('只剪切',{s:1,h:1,r:0}),choice('只旋转',{s:1,h:0,r:45}),choice('拉宽再推斜',{s:1.9,h:.4,r:0})],
      draw(v){
        const a=v.r*TAB,c=Math.cos(a),s=Math.sin(a),square=[[0,0],[1,0],[1,1],[0,1]], phase=v._phase||0;
        const atStep=(step,[x,y])=>{if(step===0)return [x,y];const u=v.s*x+(step>=2?v.h*y:0);return step===3?[c*u-s*y,s*u+c*y]:[u,y];};
        const left=phase?phase-1:0,right=phase||3,before=square.map(p=>atStep(left,p)),after=square.map(p=>atStep(right,p)),final=atStep(3,[1,1]);
        const all=before.concat(after), xs=all.map(p=>p[0]),ys=all.map(p=>p[1]), lo=[Math.min(...xs),Math.min(...ys)], hi=[Math.max(...xs),Math.max(...ys)];
        const z=Math.min(68,137/Math.max(1,hi[0]-lo[0]),110/Math.max(1,hi[1]-lo[1]));
        const panel=(offset,pts,title,ghost)=>{
          const x0=offset+103-z*(lo[0]+hi[0])/2,y0=96+z*(lo[1]+hi[1])/2, at=([x,y])=>[x0+x*z,y0-y*z];
          const [xmin,xmax,top,bottom]=[offset+6,offset+200,27,165];let g=text(offset+11,18,title,T2,null,13);
          for(let i=-8;i<=8;i++){const x=x0+i*z,y=y0-i*z;if(x>=xmin&&x<=xmax)g+=line(x,top,x,bottom,i?BD:T3,i ? .8 : 1.2);if(y>=top&&y<=bottom)g+=line(xmin,y,xmax,y,i?BD:T3,i ? .8 : 1.2);}
          const poly=pts.map(at);g+='<polygon points="'+poly.map(p=>p.join(',')).join(' ')+'" fill="'+P+'" fill-opacity=".16" stroke="'+P+'" stroke-width="1.7"/>';
          for(const f of [.25,.5,.75]){const vert=[[f,0],[f,1]],horiz=[[0,f],[1,f]];for(const l of [vert,horiz]){let [u,w]=l.map(p=>atStep(ghost?right:left,p));g+=line(...at(u),...at(w),P,.8);}}
          if(ghost){g+=path(before.concat([before[0]]).map(at),T2,1.3,' stroke-dasharray="4 3"');const from=at(before[2]),to=poly[2],dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy);
            if(len>15){const ux=dx/len,uy=dy/len,tip=[to[0]-7*ux,to[1]-7*uy];g+=circle(...from,3,T2,CARD)+line(...from,...tip,V,1.8,'3 3')+path([[tip[0]-5*ux-3*uy,tip[1]-5*uy+3*ux],tip,[tip[0]-5*ux+3*uy,tip[1]-5*uy-3*ux]],V,1.6);}}

          g+=line(...poly[0],...poly[1],P,3)+line(...poly[0],...poly[3],A,3)+circle(...poly[2],5,V,CARD)+dot(...poly[2],V,2.4)+dot(...poly[0],T2,2.5);
          return g+text(offset+103,187,(ghost?'P′ = ':'P = ')+coord(pts[2]),V,'middle',14);
        };
        const p=after[2],k=v.h===0?'不推移':(v.h>0?'向右推 ':'向左推 ')+fmt(Math.abs(v.h))+' 格';
        const areas=[1,v.s,v.s,v.s],names=['单位方格','拉宽后','剪切后','旋转后'];
        return {svg:panel(0,before,phase?'上一步 · '+names[left]:'原来 · 单位方格',false)+line(208,16,208,184,BD,1)+panel(212,after,phase?'这一步 · '+names[right]:'现在 · 变换结果',true),
          steps:[['横向拉宽 '+fmt(v.s)+' 倍',coord([v.s,1])],[k,coord([v.s+v.h,1])],['绕原点转 '+fmt(v.r)+'°',coord(final)]],
          vals:[readout('左图面积',fmt(areas[left])+' 平方格'),readout('右图面积',fmt(areas[right])+' 平方格'),readout(phase?'这一步的面积倍率':'总面积倍率 |det A|',fmt(areas[right]/areas[left])+' 倍')],
          note: phase===1?'这一步只改横坐标：横向距离乘 '+fmt(v.s)+'，纵向不动。':phase===2?'这一步底边不动，高度为 1 的顶边'+k+'。对照左右两张图：形状可以变，面积不变。':phase===3?(v.r===0?'转角是 0°，所以左右完全相同：这一次没有旋转。':'所有角点绕原点以同一角度旋转；边长、夹角和面积保持不变。'):v.s===1&&v.r===0&&v.h!==0?'底边仍在原处；顶边'+(v.h>0?'右':'左')+'移 '+fmt(Math.abs(v.h))+' 格。底和高都没变，所以面积仍是 1。':v.h===0&&v.s===1&&v.r!==0?'旋转时四个角一起绕原点转，边长、直角和面积都不变。虚线是旋转前的位置。':'先拉宽，再沿水平方向推斜，最后整体旋转。只有第一步改变面积：1 × '+fmt(v.s)+' = '+fmt(v.s)+' 平方格。'};
      }
    },

    /* 17 ─ 特征值：幂迭代收敛（动画） */
    'eigen': {
      title: '谱间隙怎样影响幂迭代？',
      hint: '从向量 (1,1) 出发，反复乘 diag(1,q)。主方向水平，观察橙色向量逐步靠近它。',
      controls: [
        { k: 'q', label: 'λ₂/λ₁ ×100', min: 10, max: 95, step: 1, val: 60, unit: '' },
        { k: 'n', label: '迭代步数', min: 1, max: 40, step: 1, val: 1, unit: ' 步' }
      ],
      anim: { k: 'n', from: 1, to: 40, frames: 40, fps: 15 },
      buttons: [{ label: '谱间隙大', patch: { q: 20 } }, { label: '谱间隙小', patch: { q: 95 } }],
      draw: function (v) {
        var q = v.q / 100, n = Math.max(1, v.n), cx = 190, cy = 100, R = 62;
        var ang = Math.atan(Math.pow(q,n));
        var g = frame('迭代步数 k', '夹角正切 (λ₂/λ₁)ᵏ');
        g += curve(function (k) { return Math.pow(q, k); }, 0, 40, 0, 1, T3, 1.6);
        g += line(mx(n, 0, 40), Y0, mx(n, 0, 40), Y1, A, 1, '4 3');
        var bx = cx + R * Math.cos(ang), by = cy - R * Math.sin(ang);
        g += line(cx - 90, cy, cx + 90, cy, BD) + line(cx, cy - 80, cx, cy + 80, BD);
        g += line(cx, cy, cx + R, cy, P, 2.4) + text(cx + R + 4, cy - 6, '主方向', P);
        g += line(cx, cy, bx, by, A, 2.4) + dot(bx, by, A, 4) + text(X0 + 8, Y0 + 12, '橙：当前迭代向量', A);
        return { svg: g,
          vals: [readout('夹角正切', fmt(Math.pow(q, n), 4)), readout('谱间隙', fmt(1 - q, 2)),
                 readout('迭代步数', n)],
          note: '本例当前方向与水平主方向的夹角是 '+fmt(ang/TAB,2)+'°。两分量之比（夹角正切）是 q 的 k 次方；q 越接近 1，靠近得越慢。'
        };
      }
    },

    /* 18 ─ SVD 低秩近似（按钮） */
    'svd': {
      title: '低秩近似保住了多少能量',
      hint: '切到不同秩，对比保留的方向数与保留的平方奇异值总量。',
      controls: [{ k: 'r', label: '保留秩 r', min: 1, max: 8, step: 1, val: 3, unit: '' }],
      buttons: [{ label: '秩 1', patch: { r: 1 } }, { label: '秩 3', patch: { r: 3 } },
                { label: '全秩', patch: { r: 8 } }],
      draw: function (v) {
        var r = Math.max(1, v.r), s = [], i, tot = 0;
        for (i = 1; i <= 8; i++) { s.push(10 / Math.pow(i, 0.9)); tot += s[i - 1] * s[i - 1]; }
        var kept = 0;
        for (i = 0; i < r; i++) kept += s[i] * s[i];
        var g = frame('奇异值序号', 'σᵢ');
        for (i = 1; i <= 8; i++) {
          var x = X0 + (i - .5) * CW / 8, h = s[i - 1] / 11 * CH;
          g += '<rect x="' + fmt(x - 18, 1) + '" y="' + fmt(Y1 - h, 1) + '" width="36" height="' +
               fmt(h, 1) + '" rx="3" fill="' + (i <= r ? P : T3) + '" opacity="' + (i <= r ? .9 : .45) + '"/>';
        }
        g += text(X0 + 8, Y0 + 12, '蓝：保留', P) + text(X0 + 8, Y0 + 26, '灰：丢弃', T3);
        return { svg: g,
          vals: [readout('保留能量', fmt(kept / tot * 100, 1) + '%'),
                 readout('保留方向占比', fmt(r / 8 * 100, 1) + '%'), readout('秩', r)],
          note: '只保留前 r 个奇异方向时，保留能量是前 r 个奇异值平方和占总平方和的比例。这里的 r/8 是方向数占比，不是存储参数量或实测加速比。'
        };
      }
    },

    /* 19 ─ 卷积感受野（按钮） */
    'conv': {
      title: '堆叠小核 vs 一个大核',
      hint: '切换配置，看感受野、参数量和输出尺寸的联动。',
      controls: [
        { k: 'k', label: '卷积核大小', min: 1, max: 9, step: 2, val: 3, unit: '' },
        { k: 'l', label: '堆叠层数', min: 1, max: 6, step: 1, val: 1, unit: ' 层' }
      ],
      buttons: [{ label: '3×3 单层', patch: { k: 3, l: 1 } },
                { label: '3×3 三层', patch: { k: 3, l: 3 } },
                { label: '7×7 单层', patch: { k: 7, l: 1 } }],
      draw: function (v) {
        var k = Math.max(1, v.k), l = Math.max(1, v.l), rf = 1 + l * (k - 1);
        var g = frame('输入像素位置', '覆盖范围'), cell = 22, ox = 150, oy = 70, i, j;
        for (i = 0; i < 13; i++) for (j = 0; j < 2; j++) {
          var on = i >= 6 - Math.min(6, Math.floor(rf / 2)) && i <= 6 + Math.min(6, Math.floor(rf / 2));
          g += '<rect x="' + (ox + i * cell) + '" y="' + (oy + j * cell) + '" width="' + (cell - 3) +
               '" height="' + (cell - 3) + '" rx="3" fill="' + (on ? P : BD) + '" opacity="' + (on ? .9 : .6) + '"/>';
        }
        g += text(X0 + 8, Y0 + 12, '蓝：该输出能看到的输入', P);
        return { svg: g,
          vals: [readout('感受野', rf + ' px'), readout('参数量', (k * k * l) + ' / 49'),
                 readout('边界损失', Math.max(0, rf - 1) + ' px')],
          note: '3×3 堆三层与 7×7 单层感受野相同（都是 7），但参数 27 < 49 且多两次非线性。代价是层数变多、边界需要更多 padding，深层梯度也更难传。'
        };
      }
    },

    /* 20 ─ 量化位宽（按钮） */
    'quantization': {
      title: '量化位宽与信噪比',
      hint: '切换 int4 / int8 / fp16，看量化台阶与误差怎么变化。',
      controls: [{ k: 'b', label: '位宽', min: 2, max: 16, step: 1, val: 8, unit: ' bit' }],
      buttons: [{ label: 'int4', patch: { b: 4 } }, { label: 'int8', patch: { b: 8 } },
                { label: 'fp16 量级', patch: { b: 16 } }],
      draw: function (v) {
        var b = Math.max(2, v.b), levels = Math.pow(2, b), step = 2 / Math.max(1, levels - 1);
        var g = frame('输入 x', '量化输出 Q(x)'), i, pts = [];
        for (i = 0; i <= 160; i++) {
          var x = -1 + 2 * i / 160;
          pts.push([mx(x, -1, 1), my(clamp(Math.round(x / step) * step, -1.2, 1.2), -1.2, 1.2)]);
        }
        g += curve(function (x) { return x; }, -1, 1, -1.2, 1.2, T3, 1.4);
        g += path(pts, P, 1.8);
        return { svg: g,
          vals: [readout('量化级数', levels > 9999 ? (levels / 1024) + 'K' : levels),
                 readout('步长', fmt(step, 5)), readout('理想 SNR', fmt(6.02 * b + 1.76, 1) + ' dB')],
          note: '每多 1 bit，理想信噪比 +6 dB。但真实激活有异常值：若按最大值定标，少数离群点会吃掉大部分量化级数，实际有效位宽远低于标称值——这就是要做 per-channel 或 GPTQ 类校准的原因。'
        };
      }
    },

    /* 21 ─ KV Cache（按钮） */
    'kv-cache': {
      title: 'KV Cache 省掉的是二次重复计算',
      hint: '切换缓存与 chunk 长度，看累计计算量与显存如何互换。',
      controls: [
        { k: 'm', label: '缓存开关', min: 0, max: 1, step: 1, val: 1, unit: '' },
        { k: 'l', label: '已生成 token', min: 10, max: 400, step: 10, val: 100, unit: '' },
        { k: 'c', label: '动作 chunk', min: 1, max: 32, step: 1, val: 8, unit: '' }
      ],
      buttons: [{ label: '无缓存', patch: { m: 0 } }, { label: '有缓存', patch: { m: 1, c: 8 } },
                { label: '大 chunk', patch: { m: 1, c: 32 } }],
      draw: function (v) {
        var m = v.m, L = v.l, g = frame('生成步 t', '累计计算（相对）');
        g += curve(function (t) { return m ? t / 400 : (t * t) / (400 * 400) * 4; }, 0, 400, 0, 1, P, 2);
        if (!m) g += curve(function (t) { return t / 400; }, 0, 400, 0, 1, T3, 1.4);
        g += text(X0 + 8, Y0 + 12, m ? '蓝：带 KV Cache（线性）' : '蓝：每步重算前缀（二次）', P);
        g += text(X0 + 8, Y0 + 26, '灰：线性参考', T3);
        return { svg: g,
          vals: [readout('累计计算（缓存=1）', m ? '1.0×' : fmt(Math.max(1, L / 2), 1) + '×'),
                 readout('缓存显存（相对）', m ? fmt(L / 400, 2) : '0'), readout('chunk', v.c + ' 动作')],
          note: m ? 'KV Cache 把每步的 O(t²) 前缀重算换成 O(t) 的追加计算，代价是缓存随序列长度线性占显存；动作 chunk 把「每步一次推理」摊成「每 c 步一次」，但会引入开环漂移。'
                  : '关掉缓存后累计计算量按 L/2 倍于带缓存方案增长（L 为已生成 token 数）：省下的显存会以远更大的算力代价还回来。'
        };
      }
    },

    /* 22 ─ 端到端延迟预算（按钮） */
    'latency-budget': {
      title: '闭环延迟预算的六段账',
      hint: '切换部署形态，看哪一段把 20 Hz 控制预算吃穿。',
      controls: [
        { k: 'n', label: '网络往返', min: 1, max: 60, step: 1, val: 8, unit: ' ms' },
        { k: 'i', label: '推理耗时', min: 1, max: 60, step: 1, val: 12, unit: ' ms' }
      ],
      buttons: [{ label: '全本地', patch: { n: 1, i: 12 } },
                { label: '云边协同', patch: { n: 12, i: 20 } },
                { label: '纯云端', patch: { n: 45, i: 25 } }],
      draw: function (v) {
        var seg = [['传感', 4], ['上行', v.n / 2], ['排队', 3], ['推理', v.i],
                   ['下行', v.n / 2], ['执行', 4]];
        var budget = 50, g = frame(null, '耗时分解（ms）'), x = X0 + 4, i;
        var cols = [T3, C, A, P, C, S];
        for (i = 0; i < seg.length; i++) {
          var w = seg[i][1] / 100 * CW;
          g += '<rect x="' + fmt(x, 1) + '" y="' + (Y0 + 46) + '" width="' + fmt(Math.max(1, w), 1) +
               '" height="34" fill="' + cols[i] + '" opacity=".85"/>';
          // 段太窄时省略段名，避免相邻标签互压；具体数值仍在下方读数里
          if (w >= 26) g += text(x + w / 2, Y0 + 42, seg[i][0], T2, 'middle', 10);
          x += Math.max(1, w);
        }
        g += line(mx(budget, 0, 100), Y0 + 34, mx(budget, 0, 100), Y1, K, 2, '5 3');
        g += text(mx(budget, 0, 100) + 5, Y0 + 26, '20 Hz 预算 50 ms', K, null, 10);
        var tot = seg.reduce(function (a, b) { return a + b[1]; }, 0);
        return { svg: g,
          vals: [readout('端到端', fmt(tot, 1) + ' ms'), readout('控制频率上限', fmt(1000 / tot, 1) + ' Hz'),
                 readout('预算', tot <= budget ? '满足' : '超 ' + fmt(tot - budget, 1) + ' ms')],
          note: tot <= budget
            ? '六段相加仍在 50 ms 内。注意这是均值口径：尾延迟（P99）往往由排队段决定，验收要看分位数而不是平均值。'
            : '预算被吃穿。先找最大段：若网络往返主导，应把高频反射挪到本地、只把慢推理放云端，而不是整体降频。'
        };
      }
    },

    /* 23 ─ MPC 预测时域（动画） */
    'mpc-horizon': {
      title: 'MPC 预测时域与求解耗时',
      hint: '播放动画拉长预测时域，看「看得更远」和「算得完」的矛盾。',
      controls: [
        { k: 'h', label: '预测步数 H', min: 1, max: 40, step: 1, val: 10, unit: ' 步' },
        { k: 'c', label: '每步求解耗时', min: 1, max: 20, step: 1, val: 2, unit: ' ms' }
      ],
      anim: { k: 'h', from: 1, to: 40, frames: 40, fps: 15 },
      buttons: [{ label: '短时域', patch: { h: 6 } }, { label: '长时域', patch: { h: 32 } }],
      draw: function (v) {
        var H = Math.max(1, v.h), g = frame('预测步 k', '状态偏差'), i, pts = [];
        for (i = 0; i <= 60; i++) {
          var u = i / 60;
          pts.push([mx(u, 0, 1), my(clamp(Math.exp(-3 * u) * Math.sin(7 * u), -1, 1), -1, 1)]);
        }
        g += path(pts, T3, 1.4);
        g += line(mx(H / 40, 0, 1), Y0, mx(H / 40, 0, 1), Y1, P, 2);
        g += text(Math.min(X1 - 4, mx(H / 40, 0, 1) + 5), Y0 + 12, '预测窗末端', P, 'end', 10);
        var cost = H * v.c, span = H * 0.02;
        return { svg: g,
          vals: [readout('预测跨度', fmt(span, 2) + ' s'), readout('求解耗时', cost + ' ms'),
                 readout('50 Hz 周期', cost <= 20 ? '可实时' : '超时 ' + (cost - 20) + ' ms')],
          note: cost <= 20
            ? '时域拉长能提前看到障碍与接触切换，但求解耗时随 H 线性增长；现在还装得进 20 ms 控制周期。'
            : '已经超过 20 ms 控制周期。工程上用热启动（warm start）、缩减约束或把慢层 MPC 与快层 PD 分层，而不是直接降频。'
        };
      }
    },

    /* 24 ─ 数值积分稳定性（按钮 + 动画） */
    'integrator': {
      title: '积分器会偷偷往系统里注入能量',
      hint: '切换积分器与步长，看弹簧振子的能量为什么会漂。',
      controls: [
        { k: 'd', label: '步长 ×100', min: 1, max: 30, step: 1, val: 12, unit: '' },
        { k: 'm', label: '方法 0显式/1半隐/2RK4', min: 0, max: 2, step: 1, val: 0, unit: '' }
      ],
      anim: { k: 'd', from: 1, to: 30, frames: 40, fps: 15 },
      buttons: [{ label: '显式欧拉', patch: { m: 0 } }, { label: '半隐式', patch: { m: 1 } },
                { label: 'RK4', patch: { m: 2 } }],
      draw: function (v) {
        var dt = v.d / 100, m = v.m, g = frame('仿真步 k', '归一化能量 E/E₀'), i;
        var fn = function (k) {
          var t = k / 40 * 4 / Math.max(.01, dt);
          if (m === 0) return Math.min(3, Math.pow(1 + dt * dt, t));
          if (m === 1) return 1 + 0.02 * dt * Math.sin(t * dt);
          return 1 + Math.min(2, Math.pow(dt, 4) * t / 200);
        };
        g += curve(fn, 0, 40, 0, 3, m === 0 ? K : (m === 1 ? S : P), 2);
        g += line(X0, my(1, 0, 3), X1, my(1, 0, 3), T3, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, ['显式欧拉（能量发散）', '半隐式（保辛、能量有界）', 'RK4（高精度、代价 4 次求值）'][m], T2);
        return { svg: g,
          vals: [readout('末能量', fmt(fn(40), 3) + ' E₀'), readout('步长', fmt(dt, 2)),
                 readout('稳定', m === 0 ? '否' : '是')],
          note: m === 0
            ? '显式欧拉在保守系统里每步注入能量，步长越大漂得越快；仿真里「越跑越抖」常常不是模型错而是积分器选错。'
            : '半隐式欧拉保辛，能量只在真值附近振荡而不单调发散；RK4 精度更高但每步要 4 次动力学求值，实时仿真里未必划算。'
        };
      }
    },

    /* 25 ─ 摩擦锥与抓取（按钮） */
    'contact': {
      title: '摩擦锥与接触力方向',
      hint: '调摩擦系数与力方向，看什么时候会打滑。',
      controls: [
        { k: 'u', label: '摩擦系数 ×10', min: 1, max: 12, step: 1, val: 6, unit: '' },
        { k: 'a', label: '力方向角', min: -80, max: 80, step: 1, val: 20, unit: '°' }
      ],
      buttons: [{ label: '冰面', patch: { u: 1 } }, { label: '橡胶', patch: { u: 10 } },
                { label: '临界', patch: { a: 45, u: 10 } }],
      draw: function (v) {
        var mu = v.u / 10, ang = v.a, half = Math.atan(mu) * 180 / Math.PI;
        var cx = 320, cy = 170, L = 110, rad = Math.PI / 180;
        var g = frame(null, '接触点受力分解');
        g += line(X0, cy, X1, cy, T3, 1.6);
        var th = Math.PI / 2 - half * rad, th2 = Math.PI / 2 + half * rad;
        g += line(cx, cy, cx + Math.cos(th) * L, cy - Math.sin(th) * L, S, 2);
        g += line(cx, cy, cx + Math.cos(th2) * L, cy - Math.sin(th2) * L, S, 2);
        g += '<path d="M' + (cx + Math.cos(th2) * 100) + ' ' + (cy - Math.sin(th2) * 100) +
             ' A100 100 0 0 0 ' + (cx + Math.cos(th) * 100) + ' ' + (cy - Math.sin(th) * 100) +
             ' L' + cx + ' ' + cy + ' Z" fill="' + S + '" opacity=".14"/>';
        var fa = Math.PI / 2 - ang * rad;
        g += line(cx, cy, cx + Math.cos(fa) * 95, cy - Math.sin(fa) * 95, K, 2.6);
        g += dot(cx + Math.cos(fa) * 95, cy - Math.sin(fa) * 95, K, 4.5);
        g += text(X0 + 8, Y0 + 12, '绿：摩擦锥边界', S) + text(X0 + 8, Y0 + 26, '红：施加的接触力', K);
        var slip = Math.abs(ang) > half;
        return { svg: g,
          vals: [readout('半锥角', fmt(half, 1) + '°'), readout('切向/法向', fmt(Math.tan(Math.abs(ang) * rad), 2)),
                 readout('判定', slip ? '打滑' : '稳定接触')],
          note: slip
            ? '接触力落在摩擦锥外：法向分量不足以支撑这么大的切向力，接触点必然滑移。抓取规划要把力方向约束进锥内并留安全裕度。'
            : '接触力在锥内。注意这只是单点库仑模型：真实接触是面接触、还受摩擦系数不确定与法向力估计误差影响，通常需要 15° 以上裕度。'
        };
      }
    },

    /* 26 ─ 点云下采样（按钮） */
    'pointcloud': {
      title: '点云下采样与配准误差',
      hint: '切换采样方式，看点数、字节和配准精度怎么换。',
      controls: [
        { k: 'r', label: '保留比例', min: 5, max: 100, step: 1, val: 40, unit: '%' },
        { k: 'm', label: '0体素/1随机/2原始', min: 0, max: 2, step: 1, val: 0, unit: '' }
      ],
      buttons: [{ label: '体素 20%', patch: { r: 20, m: 0 } },
                { label: '随机 40%', patch: { r: 40, m: 1 } },
                { label: '原始', patch: { r: 100, m: 2 } }],
      draw: function (v) {
        var r = v.r / 100, g = frame(null, '点云俯视投影'), i, seed = 7;
        var rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        var keep = function (idx, x, y) {
          if (v.m === 2) return true;
          if (v.m === 0) return (Math.floor(x / 60) + Math.floor(y / 46)) % Math.max(1, Math.round(1 / Math.max(.05, r))) === 0;
          return rnd() < r;
        };
        var n = 0;
        for (i = 0; i < 260; i++) {
          var x = X0 + rnd() * CW, y = Y0 + 20 + rnd() * (CH - 30);
          if (!keep(i, x - X0, y - Y0)) continue;
          n++;
          g += dot(x, y, C, 2.1);
        }
        g += circle(320, 105, 62, T3);
        var err = 0.02 + 0.14 * Math.pow(Math.max(n, 1) / 260, -0.7);
        return { svg: g,
          vals: [readout('保留点数', n + ' / 260'), readout('配准误差（示意）', fmt(err, 4)),
                 readout('每帧字节', Math.round(n * 12) + ' B')],
          note: '下采样把传输与配准计算降下来，但点数少到一定程度后，法向估计和 ICP 对应搜索会迅速失稳。体素采样保持空间均匀性，通常比纯随机采样更利于配准。'
        };
      }
    },

    /* 27 ─ 双目视差与深度 */
    'disparity': {
      title: '视差为什么让远处深度不可靠',
      hint: '调基线与视差，看深度误差怎样随距离平方放大。',
      controls: [
        { k: 'b', label: '基线', min: 5, max: 100, step: 1, val: 30, unit: ' cm' },
        { k: 'd', label: '视差', min: 1, max: 60, step: 1, val: 12, unit: ' px' }
      ],
      buttons: [{ label: '近处目标', patch: { d: 40 } }, { label: '中距', patch: { d: 12 } },
                { label: '远处目标', patch: { d: 3 } }],
      draw: function (v) {
        var f = 500, B = v.b / 100, d = Math.max(1, v.d), Z = f * B / d;
        var dZ = f * B / (d * d);
        var g = frame(null, '双目几何（示意）'), cy = 160;
        var l = 230, rr = 410, tx = 320;
        g += line(l, cy, rr, cy, T3, 1.4) + circle(l, cy, 8, P) + circle(rr, cy, 8, S);
        g += line(l, cy, tx, cy - 100, P, 1.8) + line(rr, cy, tx, cy - 100, S, 1.8);
        g += dot(tx, cy - 100, K, 5);
        g += text(l - 10, cy + 18, '左相机', P) + text(rr - 20, cy + 18, '右相机', S);
        g += text(tx + 8, cy - 100, 'Z = ' + fmt(Z, 2) + ' m', K);
        return { svg: g,
          vals: [readout('深度 Z', fmt(Z, 2) + ' m'), readout('1 px 视差误差 → ΔZ', fmt(dZ, 3) + ' m'),
                 readout('相对误差', fmt(dZ / Z * 100, 1) + '%')],
          note: 'Z = fB/d，对 d 求导得 ΔZ ≈ Z²/(fB)·Δd：深度误差随距离平方增长。加长基线能缓解，但会带来遮挡不一致与外参标定难度，所以远距通常换激光或 ToF。'
        };
      }
    },

    /* 28 ─ 互补滤波（动画 + 按钮） */
    'imu-fusion': {
      title: '互补滤波：信陀螺还是信加速度计',
      hint: '播放动画扫过权重，看漂移与高频噪声怎么此消彼长。',
      controls: [{ k: 'a', label: '陀螺权重', min: 0, max: 100, step: 1, val: 85, unit: '%' }],
      anim: { k: 'a', from: 0, to: 100, frames: 50, fps: 15 },
      buttons: [{ label: '重陀螺', patch: { a: 98 } }, { label: '均衡', patch: { a: 85 } },
                { label: '重加速度计', patch: { a: 20 } }],
      draw: function (v) {
        var a = v.a / 100, g = frame('时间', '姿态估计（rad）'), i, pts = [], e = 0, drift = 0, noise = 0;
        var fn = function (k) {
          var t = k / 60;
          return 0.45 * Math.sin(2 * Math.PI * t) + (1 - a) * (0.22 * Math.sin(2 * Math.PI * 7 * t + .6)) +
                 a * 0.35 * t;
        };
        g += curve(function (t) { return 0.45 * Math.sin(2 * Math.PI * t / 60); }, 0, 60, -1, 1, T3, 1.4);
        g += curve(fn, 0, 60, -1, 1, P, 1.8);
        for (i = 0; i <= 60; i++) { var dv = fn(i) - 0.45 * Math.sin(2 * Math.PI * i / 60); e += dv * dv; }
        return { svg: g,
          vals: [readout('融合 RMSE', fmt(Math.sqrt(e / 61), 4)), readout('漂移分量', fmt(a * .35, 3)),
                 readout('噪声分量', fmt((1 - a) * .22, 3))],
          note: a > .95
            ? '陀螺权重过高：高频噪声被压住了，但积分漂移会单调累积，几十秒后姿态就不可信。加速度计提供的是低频绝对参考。'
            : a < .4
              ? '加速度计权重过高：漂移没了，但机体振动与线加速度被当成重力方向，估计剧烈抖动。'
              : '两端误差平衡得较好。互补滤波的本质是两个互补频带的加权，比「调个顺眼的系数」更有依据的做法是按噪声谱推卡尔曼增益。'
        };
      }
    },

    /* 29 ─ 贝叶斯更新（按钮） */
    'bayes-update': {
      title: '先验、似然与后验',
      hint: '切换证据强度，看后验怎样在先验与观测之间取折中。',
      controls: [
        { k: 'p', label: '先验均值 ×100', min: 5, max: 95, step: 1, val: 30, unit: '' },
        { k: 'q', label: '观测精度 ×10', min: 1, max: 60, step: 1, val: 15, unit: '' }
      ],
      buttons: [{ label: '弱先验', patch: { p: 30, q: 50 } },
                { label: '强先验', patch: { p: 30, q: 2 } },
                { label: '强证据', patch: { p: 80, q: 55 } }],
      draw: function (v) {
        var p = v.p / 100, q = v.q / 10, obs = .68, wp = 1, wl = q;
        var post = (wp * p + wl * obs) / (wp + wl);
        var g = frame('参数 θ', '密度（示意）');
        g += curve(function (x) { return Math.exp(-Math.pow(x - p, 2) / .012); }, 0, 1, 0, 1, T3, 1.8);
        g += curve(function (x) { return Math.exp(-Math.pow(x - obs, 2) / (.004 + .002 * wl)); }, 0, 1, 0, 1, A, 1.8);
        g += curve(function (x) { return Math.exp(-Math.pow(x - post, 2) / .006); }, 0, 1, 0, 1, P, 2.2);
        g += text(X0 + 8, Y0 + 12, '蓝：后验', P) + text(X0 + 8, Y0 + 26, '橙：似然', A) +
             text(X0 + 8, Y0 + 40, '灰：先验', T3);
        return { svg: g,
          vals: [readout('后验均值', fmt(post, 3)), readout('先验权重', fmt(wp / (wp + wl) * 100, 1) + '%'),
                 readout('观测均值', fmt(obs, 2))],
          note: '后验均值是先验与观测按精度加权：观测精度越高，后验越靠向观测。把「先验」设得太强等于拒绝数据；设得太弱则一次噪声观测就能把估计拽走——这正是 POMDP 里信念状态更新的原型。'
        };
      }
    },

    /* 30 ─ 熵（动画） */
    'entropy': {
      title: '熵、基尼与信息增益',
      hint: '播放动画扫过概率，看不确定性在什么时候最大。',
      controls: [{ k: 'p', label: 'P(正类)', min: 1, max: 99, step: 1, val: 20, unit: '%' }],
      anim: { k: 'p', from: 1, to: 99, frames: 50, fps: 15 },
      buttons: [{ label: '几乎确定', patch: { p: 2 } }, { label: '最不确定', patch: { p: 50 } }],
      draw: function (v) {
        var p = v.p / 100, H = -(p * Math.log(Math.max(1e-6, p)) + (1 - p) * Math.log(Math.max(1e-6, 1 - p))) / Math.LN2;
        var g = frame('P(正类)', '熵 H(p) / bit');
        g += curve(function (x) {
          var q = clamp(x, .001, .999);
          return -(q * Math.log(q) + (1 - q) * Math.log(1 - q)) / Math.LN2;
        }, 0, 1, 0, 1, P, 2);
        g += dot(mx(p, 0, 1), my(H, 0, 1), K, 4.5);
        return { svg: g,
          vals: [readout('熵 H', fmt(H, 3) + ' bit'), readout('基尼', fmt(2 * p * (1 - p), 3)),
                 readout('分裂最大增益', fmt(1 - H, 3) + ' bit')],
          note: Math.abs(p - .5) < .15
            ? '接近均匀分布，熵最大、单次观测的信息量也最大。主动感知与主动学习会优先采集这类样本。'
            : '分布已经偏斜，继续采样同类样本的边际信息很小；该把采集预算挪到决策边界附近。'
        };
      }
    },

    /* 31 ─ 扩散去噪步数（动画 + 按钮） */
    'diffusion-steps': {
      title: '扩散策略的去噪步数',
      hint: '播放动画看动作轨迹怎样从噪声逐步收敛到一个连贯动作。',
      controls: [{ k: 's', label: '去噪步数', min: 1, max: 100, step: 1, val: 10, unit: ' 步' }],
      anim: { k: 's', from: 1, to: 100, frames: 40, fps: 15 },
      buttons: [{ label: '1 步', patch: { s: 1 } }, { label: '10 步', patch: { s: 10 } },
                { label: '100 步', patch: { s: 100 } }],
      draw: function (v) {
        var s = Math.max(1, v.s), amp = .5 / Math.sqrt(s), g = frame('动作时间步', '关节位置'), i, pts = [];
        var seed = 11;
        var rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        for (i = 0; i <= 120; i++) {
          var u = i / 120;
          pts.push([mx(u, 0, 1), my(clamp(Math.sin(4 * u) + (rnd() - .5) * amp * 6, -1.6, 1.6), -1.6, 1.6)]);
        }
        g += curve(function (u) { return Math.sin(4 * u); }, 0, 1, -1.6, 1.6, T3, 1.4);
        g += path(pts, P, 1.8);
        return { svg: g,
          vals: [readout('噪声幅度（示意）', fmt(amp, 3)), readout('轨迹误差（示意）', fmt(.35 / Math.sqrt(s), 4)),
                 readout('推理耗时（相对）', s + '×')],
          note: s <= 3
            ? '步数太少：动作轨迹还带着明显抖动，关节指令不连贯，真机上会表现为顿挫。'
            : '步数增加能让动作更平滑，但推理耗时线性增长，装不进实时控制周期。工程上靠一致性蒸馏或流匹配把 100 步压到 1—4 步，而不是直接跳步。'
        };
      }
    },

    /* 32 ─ GAE（按钮） */
    'gae': {
      title: 'GAE 的 λ 在偏差与方差之间取折中',
      hint: '切换 λ，看有效视野、偏差与方差三者的联动。',
      controls: [
        { k: 'l', label: 'λ ×100', min: 0, max: 99, step: 1, val: 95, unit: '' },
        { k: 'h', label: 'rollout 长度', min: 5, max: 200, step: 1, val: 64, unit: '' }
      ],
      buttons: [{ label: '单步 TD', patch: { l: 0 } }, { label: 'λ=0.95', patch: { l: 95 } },
                { label: '近蒙特卡洛', patch: { l: 99 } }],
      draw: function (v) {
        var lam = v.l / 100, g = frame('λ', '相对量（示意）');
        g += curve(function (x) { return Math.pow(1 - x, 1.3); }, 0, .99, 0, 1, K, 2);
        g += curve(function (x) { return Math.min(1, .12 + .9 * Math.pow(x, 2.2)); }, 0, .99, 0, 1, A, 2);
        g += line(mx(lam, 0, .99), Y0, mx(lam, 0, .99), Y1, P, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, '红：偏差（λ 小偏高）', K) + text(X0 + 8, Y0 + 26, '橙：方差（λ 大偏高）', A);
        return { svg: g,
          vals: [readout('有效视野', fmt(1 / (1 - lam), 1) + ' 步'), readout('rollout', v.h + ' 步'),
                 readout('λ', fmt(lam, 2))],
          note: 1 / (1 - lam) > v.h
            ? '有效视野已超过 rollout 长度：再加大 λ 只会放大方差，因为轨迹本身没那么长， bootstrap 项会兜住尾部。'
            : 'λ 小 → 偏差大方差小；λ 大 → 接近蒙特卡洛回报、方差大。取值应和 rollout 长度、奖励稠密度一起定，而不是固定 0.95。'
        };
      }
    },

    /* 33 ─ 世界模型 rollout 误差（动画 + 按钮） */
    'world-model': {
      title: '潜空间想象能走多远',
      hint: '播放动画拉长 rollout，看单步误差怎样被复合放大。',
      controls: [
        { k: 'h', label: '想象步数', min: 1, max: 60, step: 1, val: 10, unit: ' 步' },
        { k: 'e', label: '单步误差 ×1000', min: 1, max: 20, step: 1, val: 6, unit: '' }
      ],
      anim: { k: 'h', from: 1, to: 60, frames: 40, fps: 15 },
      buttons: [{ label: '短程', patch: { h: 8 } }, { label: '长程', patch: { h: 48 } }],
      draw: function (v) {
        var e = v.e / 1000, g = frame('想象步数 k', '累积误差'), i;
        var fn = function (k) { return Math.min(1, e * (Math.pow(1.055, k) - 1) / .055 * .02); };
        g += curve(fn, 0, 60, 0, 1, P, 2);
        g += line(X0, my(.3, 0, 1), X1, my(.3, 0, 1), K, 1, '4 3');
        var safe = 1;
        for (i = 1; i <= 60; i++) if (fn(i) < .3) safe = i;
        g += line(mx(v.h, 0, 60), Y0, mx(v.h, 0, 60), Y1, A, 1, '4 3');
        return { svg: g,
          vals: [readout('当前累积误差', fmt(fn(v.h), 3)), readout('可信步数', safe + ' 步'),
                 readout('单步误差', fmt(e, 3))],
          note: fn(v.h) > .3
            ? '已经越过可用阈值。潜空间模型每步把上一步的预测当输入，误差会复合放大；长程规划需要定期用真实观测重新锚定。'
            : '仍在可用范围内。注意单步误差降低一半，可信步数只按对数增长——靠把模型做准来换长程规划，收益递减很快。'
        };
      }
    },

    /* 34 ─ ROS 话题频率与队列（按钮） */
    'ros-topic': {
      title: '发布频率、订阅频率与队列深度',
      hint: '切换三种工况，看队列什么时候被挤爆。',
      controls: [
        { k: 'p', label: '发布频率', min: 1, max: 100, step: 1, val: 30, unit: ' Hz' },
        { k: 's', label: '订阅频率', min: 1, max: 100, step: 1, val: 30, unit: ' Hz' },
        { k: 'q', label: '队列深度', min: 1, max: 20, step: 1, val: 5, unit: '' }
      ],
      buttons: [{ label: '匹配', patch: { p: 30, s: 30 } },
                { label: '发布过快', patch: { p: 90, s: 30 } },
                { label: '订阅过慢', patch: { p: 30, s: 12 } }],
      draw: function (v) {
        var ratio = v.p / Math.max(1, v.s), g = frame('时间（示意）', '队列长度'), i, q = 0, peak = 0, drop = 0;
        var pts = [];
        for (i = 0; i <= 100; i++) {
          q = Math.max(0, q + (ratio - 1));
          if (q > v.q) { drop += q - v.q; q = v.q; }
          peak = Math.max(peak, q);
          pts.push([mx(i, 0, 100), my(q, 0, Math.max(2, v.q))]);
        }
        g += path(pts, P, 2);
        g += line(X0, my(v.q, 0, Math.max(2, v.q)), X1, my(v.q, 0, Math.max(2, v.q)), K, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, '蓝：队列长度', P) + text(X0 + 8, Y0 + 26, '红：队列上限（溢出即丢包）', K);
        return { svg: g,
          vals: [readout('生产/消费比', fmt(ratio, 2)), readout('队列峰值', fmt(peak, 1)),
                 readout('累计丢弃（示意）', fmt(drop, 0))],
          note: ratio > 1
            ? '生产快于消费，队列必然单调增长直到溢出；加大队列深度只是把「丢包」换成「延迟」，控制环路拿到的是过期状态。'
            : '消费跟得上生产。真实系统还要看抖动：瞬时突发仍会短暂堆队，所以传感器回调里只做拷贝、把重活丢给工作线程。'
        };
      }
    },

    /* 35 ─ 轨迹插值（动画 + 按钮） */
    'trajectory': {
      title: '梯形速度剖面 vs S 曲线',
      hint: '播放动画沿轨迹走一遍，看峰值冲击怎么变化。',
      controls: [
        { k: 't', label: '归一化时间', min: 0, max: 100, step: 1, val: 30, unit: '%' },
        { k: 'm', label: '0梯形/1S曲线', min: 0, max: 1, step: 1, val: 0, unit: '' }
      ],
      anim: { k: 't', from: 0, to: 100, frames: 50, fps: 20 },
      buttons: [{ label: '梯形', patch: { m: 0 } }, { label: 'S 曲线', patch: { m: 1 } }],
      draw: function (v) {
        var u = v.t / 100, m = v.m, g = frame('归一化时间', '位置 / 速度');
        var pos = function (x) { return m ? 3 * x * x - 2 * x * x * x : clamp((x - .15) / .7, 0, 1); };
        var vel = function (x) { return m ? 6 * x * (1 - x) / 1.5 : (x > .15 && x < .85 ? 1 : 0); };
        g += curve(pos, 0, 1, 0, 1, P, 2);
        g += curve(vel, 0, 1, 0, 1, A, 1.8);
        g += line(mx(u, 0, 1), Y0, mx(u, 0, 1), Y1, T3, 1, '4 3');
        g += dot(mx(u, 0, 1), my(pos(u), 0, 1), K, 4.5);
        g += text(X0 + 8, Y0 + 12, '蓝：位置', P) + text(X0 + 8, Y0 + 26, '橙：速度', A);
        return { svg: g,
          vals: [readout('当前位置', fmt(pos(u), 3)), readout('当前速度', fmt(vel(u), 3)),
                 readout('加速度突变', m ? '连续（无冲击）' : '两次跳变')],
          note: m
            ? 'S 曲线让速度平滑起落，加速度连续，机械冲击与跟踪误差都更小；代价是同样的行程里峰值速度要求更高。'
            : '梯形剖面速度恒定段利用率高，但起停瞬间加速度跳变，会激发结构共振、让力矩指令出现尖峰。'
        };
      }
    },

    /* 36 ─ 数据覆盖度（按钮） */
    'data-coverage': {
      title: '示教数据的维度灾难',
      hint: '切换采集策略、调状态维度，看覆盖率为什么塌得这么快。',
      controls: [
        { k: 'n', label: '轨迹数', min: 5, max: 200, step: 1, val: 60, unit: '' },
        { k: 'd', label: '状态维度', min: 2, max: 12, step: 1, val: 4, unit: '' },
        { k: 'm', label: '0集中/1分散', min: 0, max: 1, step: 1, val: 0, unit: '' }
      ],
      buttons: [{ label: '集中采集', patch: { m: 0 } }, { label: '分散采集', patch: { m: 1 } },
                { label: '高维', patch: { d: 10 } }],
      draw: function (v) {
        var cells = Math.pow(2, Math.min(10, v.d)), eff = v.m ? 1 : .35;
        var cov = 1 - Math.pow(1 - eff / cells, v.n);
        var g = frame('状态维度 d', '覆盖率'), i;
        g += curve(function (x) {
          var c = Math.pow(2, Math.min(10, x));
          return 1 - Math.pow(1 - eff / c, v.n);
        }, 2, 12, 0, 1, P, 2);
        g += dot(mx(v.d, 2, 12), my(cov, 0, 1), K, 4.5);
        var seed = 23;
        var rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        for (i = 0; i < 40; i++) {
          var a = rnd(), b = rnd();
          if (!v.m) { a = .5 + (a - .5) * .4; b = .5 + (b - .5) * .4; }
          g += dot(X0 + 20 + a * 90, Y0 + 70 + b * 70, C, 2);
        }
        g += text(X0 + 8, Y0 + 12, '蓝：覆盖率随维度衰减', P);
        return { svg: g,
          vals: [readout('状态格数', cells > 999 ? (cells / 1024) + 'K' : cells),
                 readout('覆盖率', fmt(cov * 100, 2) + '%'), readout('样本', v.n + ' 轨迹')],
          note: cov < .1
            ? '覆盖率极低：维度每加 1，格数翻倍，固定样本量下覆盖率近似指数衰减。靠多堆同质轨迹很难补上，需要主动采样与任务分解。'
            : '当前覆盖尚可。分散采集（提高有效分散度）比单纯堆轨迹数更划算，这也是数据采集平台强调场景配比而非总量的原因。'
        };
      }
    },

    /* 37 ─ 通用章节脉络：按钮 + 动画，任意章节可挂 */
    'concept-map': {
      title: '本章概念脉络',
      hint: '点小节点选概念，或播放动画按顺序过一遍本节的知识结构。',
      controls: [],
      anim: { frames: 48, fps: 6 },
      draw: function (v, opts) {
        var topics = opts.topics || [];
        var n = topics.length;
        if (!n) return { svg: frame(null, '概念脉络') + text(X0 + 8, Y0 + 12, '本章没有小节标题', T3),
          vals: [readout('小节数', 0), readout('当前', '—')],
          note: '本章正文是连续讲解，可以直接按顺序读；需要定位时用右侧本章目录。' };
        var idx = clamp(v._t ? Math.floor(v._t * n) : (v._topic || 0), 0, n - 1);
        var g = frame(null, '小节推进顺序'), i, x0 = 60, span = 520 / Math.max(1, n - 1);
        for (i = 0; i < n; i++) {
          var x = x0 + (n === 1 ? 260 : i * span), y = 100;
          if (i < n - 1) g += line(x, y, x + (n === 1 ? 0 : span), y, BD, 2);
          g += circle(x, y, i === idx ? 15 : 10, i === idx ? K : (i < idx ? S : P), i === idx ? K : CARD);
          g += text(x, y + 4, String(i + 1), i === idx ? CARD : T3, 'middle', 10);
          if (i === idx) g += text(clamp(x, X0 + 30, X1 - 30), y - 26, (topics[i].label || '').slice(0, 14), K, 'middle', 11);
        }
        return { svg: g,
          vals: [readout('当前概念', (idx + 1) + ' / ' + n), readout('已完成', idx + ' 个'),
                 readout('剩余', (n - idx - 1) + ' 个')],
          note: '当前概念：' + (topics[idx].label || '') + '。' +
                (topics[idx].hint ? '本节开头：' + topics[idx].hint.slice(0, 90) : '按顺序推进，先看这一节的结论再看推导。') +
                ' 用上方按钮可来回对照相邻概念，播放动画会自动走完整个脉络。'
        };
      }
    },

    /* ===== 第三批：补齐工程 / 语言 / 机械 / 系统类主题 ===== */

    /* 38 ─ 训练曲线与过拟合间隙（动画） */
    'learning-curve': {
      title: '训练曲线与过拟合间隙',
      hint: '播放动画推进训练轮数，看模型容量变大后训练误差与验证误差何时分道扬镳。',
      controls: [
        { k: 'e', label: '训练轮数', min: 1, max: 100, step: 1, val: 30, unit: '' },
        { k: 'c', label: '模型容量', min: 1, max: 20, step: 1, val: 5, unit: '' },
        { k: 'n', label: '数据量 ×100', min: 1, max: 20, step: 1, val: 5, unit: '' }
      ],
      anim: { k: 'e', from: 1, to: 100, frames: 50, fps: 18 },
      buttons: [{ label: '小模型', patch: { c: 2 } }, { label: '容量过大', patch: { c: 18 } },
                { label: '加倍数据', patch: { n: 18 } }],
      draw: function (v) {
        var gap = Math.max(0, v.c / v.n - .3) * .55, e = Math.max(1, v.e);
        var tr = function (k) { return Math.exp(-k / 18) * .7 + .08; };
        var va = function (k) { return tr(k) + gap * (1 - Math.exp(-k / 30)); };
        var g = frame('训练轮数', '误差');
        g += curve(tr, 0, 100, 0, 1, P, 2);
        g += curve(va, 0, 100, 0, 1, K, 2);
        g += line(mx(e, 0, 100), Y0, mx(e, 0, 100), Y1, T3, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, '蓝：训练集', P) + text(X0 + 8, Y0 + 26, '红：验证集', K);
        return { svg: g,
          vals: [readout('当前泛化间隙', fmt(va(e) - tr(e), 3)), readout('容量/数据比', fmt(v.c / v.n, 2)),
                 readout('验证误差', fmt(va(e), 3))],
          note: va(e) - tr(e) > .18
            ? '验证误差被拉开：容量相对数据量过剩。加数据或加正则比继续调学习率更有效，早停只是截住继续恶化的部分。'
            : '两条曲线还贴得较近。此时增加容量才可能继续降误差；盲目正则会把欠拟合锁死。'
        };
      }
    },

    /* 39 ─ Roofline（按钮） */
    'roofline': {
      title: 'Roofline：算力墙还是带宽墙',
      hint: '切换算子类型，看它是被峰值算力还是被内存带宽卡住。',
      controls: [{ k: 'i', label: '算术强度', min: 1, max: 200, step: 1, val: 20, unit: ' FLOP/B' }],
      buttons: [{ label: '逐元素算子', patch: { i: 2 } }, { label: '矩阵乘', patch: { i: 80 } },
                { label: '大核卷积', patch: { i: 180 } }],
      draw: function (v) {
        var peak = 100, bw = 1, knee = peak / bw;
        var g = frame('算术强度（对数刻度）', '可达算力');
        var pts = [], j;
        for (j = 0; j <= 160; j++) {
          var x = Math.pow(200, j / 160);
          pts.push([mx(j / 160, 0, 1), my(Math.min(peak, bw * x), 0, peak)]);
        }
        g += path(pts, P, 2);
        // 横轴是对数刻度，标记线必须用同一个 log 映射才能落在曲线上
        var lx = mx(Math.log(Math.max(1, v.i)) / Math.log(200), 0, 1);
        g += line(lx, Y0, lx, Y1, A, 2);
        g += text(X0 + 8, Y0 + 12, '蓝：Roofline 上限', P) + text(X0 + 8, Y0 + 26, '拐点≈' + fmt(knee, 0) + ' FLOP/B', T3);
        var ach = Math.min(peak, bw * v.i);
        return { svg: g,
          vals: [readout('可达算力', fmt(ach, 1) + ' TFLOP/s'), readout('上限占比', fmt(ach / peak * 100, 1) + '%'),
                 readout('瓶颈', ach >= peak ? '算力墙' : '带宽墙')],
          note: ach >= peak
            ? '已进入算力受限区：再优化访存收益很小，该看算子融合、Tensor Core 利用率与精度。'
            : '仍在带宽受限区：提高算术强度（算子融合、复用片上缓存、组批）比堆算力有用。VLA 推理里逐元素的归一化/激活常落在这段。'
        };
      }
    },

    /* 40 ─ Amdahl 加速比（动画） */
    'amdahl': {
      title: 'Amdahl 定律：并行化的天花板',
      hint: '播放动画加处理器，看那一小段串行代码怎样把加速比钉死。',
      controls: [
        { k: 'p', label: '处理器数', min: 1, max: 128, step: 1, val: 8, unit: '' },
        { k: 's', label: '串行占比', min: 1, max: 50, step: 1, val: 10, unit: '%' }
      ],
      anim: { k: 'p', from: 1, to: 128, frames: 50, fps: 18 },
      buttons: [{ label: '串行 1%', patch: { s: 1 } }, { label: '串行 10%', patch: { s: 10 } },
                { label: '串行 50%', patch: { s: 50 } }],
      draw: function (v) {
        var s = v.s / 100;
        var g = frame('处理器数 P', '加速比');
        g += curve(function (p) { return 1 / (s + (1 - s) / Math.max(1, p)); }, 1, 128, 0, 20, P, 2);
        g += line(X0, my(1 / s, 0, 20), X1, my(1 / s, 0, 20), K, 1, '4 3');
        g += dot(mx(v.p, 1, 128), my(1 / (s + (1 - s) / v.p), 0, 20), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '红虚线：1/s 理论上限', K);
        return { svg: g,
          vals: [readout('当前加速比', fmt(1 / (s + (1 - s) / v.p), 2) + '×'),
                 readout('理论上限', fmt(1 / s, 1) + '×'), readout('并行效率', fmt(1 / (s + (1 - s) / v.p) / v.p * 100, 1) + '%')],
          note: '串行占比 ' + v.s + '% 时，无论加多少处理器都超不过 ' + fmt(1 / s, 1) +
                '×。分布式训练里这个「串行段」通常是参数同步、数据加载与优化器状态更新，不是前向反向本身。'
        };
      }
    },

    /* 41 ─ 重试退避（按钮） */
    'retry-backoff': {
      title: '重试退避与请求雪崩',
      hint: '切换退避策略，看故障恢复期的瞬时请求量为什么会翻几倍。',
      controls: [
        { k: 'r', label: '最大重试次数', min: 0, max: 6, step: 1, val: 3, unit: '' },
        { k: 'b', label: '退避基数 ×10', min: 1, max: 30, step: 1, val: 15, unit: '' },
        { k: 'f', label: '故障率', min: 1, max: 90, step: 1, val: 30, unit: '%' }
      ],
      buttons: [{ label: '不退避', patch: { b: 1, r: 5 } }, { label: '指数退避', patch: { b: 20, r: 3 } },
                { label: '不重试', patch: { r: 0 } }],
      draw: function (v) {
        var f = v.f / 100, g = frame('恢复期时间', '相对请求量'), i, pts = [];
        for (i = 0; i <= 80; i++) {
          var u = i / 80, load = 1;
          for (var j = 1; j <= v.r; j++) {
            var t = j * v.b / 10;
            load += f * Math.exp(-Math.pow((u * 40 - t) / 3, 2));
          }
          pts.push([mx(u, 0, 1), my(clamp(load, 0, 4), 0, 4)]);
        }
        g += path(pts, P, 2);
        g += line(X0, my(1, 0, 4), X1, my(1, 0, 4), T3, 1, '4 3');
        var amp = 1 + f * v.r;
        return { svg: g,
          vals: [readout('放大倍数', fmt(amp, 2) + '×'), readout('重试次数', v.r),
                 readout('退避基数', fmt(v.b / 10, 1))],
          note: amp > 2
            ? '故障率 ' + v.f + '% 叠加 ' + v.r + ' 次重试，请求放大到 ' + fmt(amp, 2) +
              '×，容易把刚恢复的服务再打垮。要配合抖动（jitter）与熔断，而不是只加退避。'
            : '放大可控。注意退避把负载摊到时间轴上，会让尾延迟变长，控制类请求应直接快速失败并走本地降级。'
        };
      }
    },

    /* 42 ─ 缓存命中率与平均延迟（动画） */
    'cache-latency': {
      title: '缓存命中率决定平均延迟',
      hint: '播放动画扫命中率，看 90% 到 99% 之间延迟为何还会掉一大截。',
      controls: [
        { k: 'h', label: '命中率', min: 50, max: 100, step: 1, val: 90, unit: '%' },
        { k: 'm', label: '未命中代价', min: 2, max: 50, step: 1, val: 10, unit: '×' }
      ],
      anim: { k: 'h', from: 50, to: 100, frames: 50, fps: 18 },
      buttons: [{ label: '全命中', patch: { h: 100 } }, { label: '九成', patch: { h: 90 } },
                { label: '冷缓存', patch: { h: 55 } }],
      draw: function (v) {
        var h = Math.min(.999, v.h / 100);
        var g = frame('命中率', '平均延迟（相对）');
        g += curve(function (x) { return 1 + (1 - x) * v.m; }, .5, 1, 1, 1 + v.m * .5, P, 2);
        g += dot(mx(h, .5, 1), my(1 + (1 - h) * v.m, 1, 1 + v.m * .5), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '蓝：平均延迟 = 1 + (1−h)·代价', P);
        return { svg: g,
          vals: [readout('平均延迟', fmt(1 + (1 - h) * v.m, 2) + '×'),
                 readout('P99 近似', fmt(1 + v.m, 1) + '×'), readout('未命中占比', fmt((1 - h) * 100, 1) + '%')],
          note: '命中率从 90% 提到 99%，未命中占比降 10 倍，平均延迟随之大幅下降。但 P99 仍等于一次未命中的代价——所以实时链路不能只看均值命中率。'
        };
      }
    },

    /* 43 ─ 副本数与一致性（按钮） */
    'consistency-cap': {
      title: '副本数、写入可用性与一致性',
      hint: '切换读写法定人数，看可用性、延迟与陈旧读之间怎么换。',
      controls: [
        { k: 'n', label: '副本数 N', min: 1, max: 9, step: 2, val: 3, unit: '' },
        { k: 'w', label: '写法定人数 W', min: 1, max: 9, step: 1, val: 2, unit: '' }
      ],
      buttons: [{ label: '强一致', patch: { w: 3 } }, { label: '写多数', patch: { w: 2 } },
                { label: '写一份', patch: { w: 1 } }],
      draw: function (v) {
        var N = Math.max(1, v.n), W = Math.min(N, Math.max(1, v.w)), R = N - W + 1;
        var g = frame('副本序号', '一次读需要覆盖的副本'), i;
        for (i = 1; i <= 9; i++) {
          var on = i <= N, w = i <= W;
          g += '<rect x="' + (X0 + 20 + (i - 1) * 60) + '" y="' + (Y0 + 60) + '" width="44" height="40" rx="5" fill="' +
               (on ? (w ? P : C) : BD) + '" opacity="' + (on ? .85 : .3) + '"/>';
          if (on) g += text(X0 + 42 + (i - 1) * 60, Y0 + 86, String(i), 'var(--t1)', 'middle', 12);
        }
        g += text(X0 + 8, Y0 + 12, '蓝：写副本 W', P) + text(X0 + 8, Y0 + 26, '青：其余副本', C);
        return { svg: g,
          vals: [readout('读法定人数 R', R + ' / ' + N), readout('W+R>N', W + R > N ? '是（强一致）' : '否'),
                 readout('写延迟（相对）', fmt(W / N, 2))],
          note: W + R > N
            ? '读写法定人数有交集，保证读到最新写入。代价是写要等 W 个副本，网络分区时可用性下降。'
            : '允许更低的写延迟和更高的可用性，但会出现陈旧读。机器人的共享记忆/地图服务要按「读旧状态是否能安全执行」来选，而不是一律强一致。'
        };
      }
    },

    /* 44 ─ Zipf 词频与术语覆盖（动画） */
    'zipf-vocab': {
      title: 'Zipf 定律与术语覆盖',
      hint: '播放动画扩大词汇量，看为什么背高频词能快速读懂论文，长尾却永远背不完。',
      controls: [
        { k: 'n', label: '掌握词数', min: 10, max: 1000, step: 10, val: 100, unit: '' },
        { k: 'a', label: 'Zipf 指数', min: 5, max: 15, step: 1, val: 10, unit: '×0.1' }
      ],
      anim: { k: 'n', from: 10, to: 1000, frames: 50, fps: 18 },
      buttons: [{ label: '核心 100 词', patch: { n: 100 } }, { label: '500 词', patch: { n: 500 } },
                { label: '长尾 1000 词', patch: { n: 1000 } }],
      draw: function (v) {
        var a = v.a / 10, g = frame('词频排名（对数）', '累计覆盖率'), i, tot = 0, acc = 0, pts = [];
        var H = 0;
        for (i = 1; i <= 1000; i++) H += 1 / Math.pow(i, a);
        for (i = 0; i <= 160; i++) {
          var k = Math.max(1, Math.round(Math.pow(1000, i / 160))), s = 0;
          for (var j = 1; j <= k; j++) s += 1 / Math.pow(j, a);
          pts.push([mx(i / 160, 0, 1), my(s / H, 0, 1)]);
        }
        for (i = 1; i <= v.n; i++) acc += 1 / Math.pow(i, a);
        g += path(pts, P, 2);
        g += line(mx(Math.log(Math.max(1, v.n)) / Math.log(1000), 0, 1), Y0,
                  mx(Math.log(Math.max(1, v.n)) / Math.log(1000), 0, 1), Y1, A, 1, '4 3');
        return { svg: g,
          vals: [readout('覆盖率', fmt(acc / H * 100, 1) + '%'), readout('掌握词数', v.n),
                 readout('边际收益', fmt(1 / Math.pow(v.n, a) / H * 100, 3) + '%/词')],
          note: '词频服从幂律，覆盖率随词汇量对数增长：前 100 个高频术语吃掉大半篇幅，再背 900 个长尾词收益递减。学术英语应按频度分层，而不是按字母表背。'
        };
      }
    },

    /* 45 ─ 论文阅读时间分配（按钮） */
    'paper-reading': {
      title: '10 分钟读一篇论文的时间分配',
      hint: '切换阅读策略，看有限时间里信息收益怎么最大化。',
      controls: [
        { k: 't', label: '总时间', min: 5, max: 60, step: 1, val: 10, unit: ' min' },
        { k: 'd', label: '精读 Method 占比', min: 0, max: 80, step: 1, val: 30, unit: '%' }
      ],
      buttons: [{ label: '速筛', patch: { d: 5, t: 10 } }, { label: '均衡', patch: { d: 30, t: 10 } },
                { label: '复现式精读', patch: { d: 70, t: 45 } }],
      draw: function (v) {
        var parts = [['摘要/结论', .2], ['图表', .2], ['Method', v.d / 100], ['实验/消融', .3]];
        var g = frame(null, '时间分配（min）'), x = X0 + 4, i, cols = [T3, C, P, S];
        var scale = Math.min(1, .7 / parts.reduce(function (a, b) { return a + b[1]; }, 0));
        for (i = 0; i < parts.length; i++) {
          var w = parts[i][1] * scale / 1.3 * CW;
          g += '<rect x="' + fmt(x, 1) + '" y="' + (Y0 + 60) + '" width="' + fmt(Math.max(2, w), 1) +
               '" height="36" fill="' + cols[i] + '" opacity=".85"/>';
          g += text(x + Math.max(2, w) / 2, Y0 + 54, parts[i][0], T2, 'middle', 10);
          x += Math.max(2, w) + 4;
        }
        g += text(X0 + 8, Y0 + 12, '柱宽 = 该部分投入的时间比重', P);
        return { svg: g,
          vals: [readout('总时间', v.t + ' min'), readout('Method 时间', fmt(v.t * v.d / 100, 1) + ' min'),
                 readout('图表/结论', fmt(v.t * .4, 1) + ' min')],
          note: v.d > 55
            ? ' Method 占比过高：适合复现或审稿，不适合筛选。速筛阶段先看图表与结论决定值不值得投入，再回头读 Method。'
            : '先图表与结论、再 Method 的分配在有限时间里信息收益最高；把摘要当正文读是最常见的低效习惯。'
        };
      }
    },

    /* 46 ─ 演讲时长与语速（按钮） */
    'talk-timing': {
      title: '演讲时长分配与语速',
      hint: '切换报告类型，看内容密度与语速怎么超出听众可吸收的速率。',
      controls: [
        { k: 't', label: '报告时长', min: 3, max: 60, step: 1, val: 15, unit: ' min' },
        { k: 's', label: '幻灯片数', min: 3, max: 60, step: 1, val: 15, unit: '' }
      ],
      buttons: [{ label: 'Elevator Pitch', patch: { t: 3, s: 3 } },
                { label: 'Poster', patch: { t: 8, s: 6 } }, { label: '30 分钟 Keynote', patch: { t: 30, s: 30 } }],
      draw: function (v) {
        var per = v.t / Math.max(1, v.s), g = frame('报告进度', '累计内容量'), i, pts = [];
        for (i = 0; i <= 100; i++) pts.push([mx(i / 100, 0, 1), my(i / 100, 0, 1)]);
        g += path(pts, T3, 1.4) + curve(function (u) { return Math.min(1, u * (1 + Math.max(0, .6 - per) * .8)); }, 0, 1, 0, 1, P, 2);
        g += text(X0 + 8, Y0 + 12, '蓝：实际推进速度', P) + text(X0 + 8, Y0 + 26, '灰：匀速参考', T3);
        return { svg: g,
          vals: [readout('每页时长', fmt(per, 2) + ' min'), readout('语速压力', per < .6 ? '偏高' : '适中'),
                 readout('幻灯片', v.s + ' 页 / ' + v.t + ' min')],
          note: per < .6
            ? '每页不到 36 秒，内容推进快于听众吸收速率；应该砍页而不是加快讲。'
            : '节奏尚可。留出提问与过渡时间，把核心贡献放在前 1/3，别把结论留到最后一页。'
        };
      }
    },

    /* 47 ─ 编译优化级别（按钮） */
    'compile-opt': {
      title: '编译优化级别的两本账',
      hint: '切换优化级别，看编译耗时与运行耗时的乘积最优在哪。',
      controls: [
        { k: 'o', label: '优化级别', min: 0, max: 3, step: 1, val: 2, unit: '' },
        { k: 'r', label: '重复运行次数', min: 1, max: 100, step: 1, val: 20, unit: '' }
      ],
      buttons: [{ label: '-O0', patch: { o: 0 } }, { label: '-O2', patch: { o: 2 } },
                { label: '-O3', patch: { o: 3 } }],
      draw: function (v) {
        var g = frame('优化级别', '总耗时（相对）'), i;
        var pts = [];
        for (i = 0; i <= 3; i++) pts.push([mx(i, 0, 3), my(clamp((1 + i * .8) + v.r * 10 / (1 + i * .9), 0, 220), 0, 220)]);
        g += path(pts, P, 2);
        g += dot(mx(v.o, 0, 3), my(clamp((1 + v.o * .8) + v.r * 10 / (1 + v.o * .9), 0, 220), 0, 220), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '蓝：编译 + 运行 ' + v.r + ' 次的总耗时', P);
        var cc = 1 + v.o * .8, run = v.r * 10 / (1 + v.o * .9);
        return { svg: g,
          vals: [readout('编译耗时', fmt(cc, 1)), readout('运行总耗时', fmt(run, 1)),
                 readout('总耗时', fmt(cc + run, 1))],
          note: '只跑一两次（调试）时 -O0/-O1 总耗时更低；批量跑仿真或训练时 -O2/-O3 的编译开销会被摊薄。机器人实时代码还要额外看优化后最坏执行时间的可预测性。'
        };
      }
    },

    /* 48 ─ 内存布局与缓存行（按钮） */
    'memory-layout': {
      title: '内存布局、对齐与缓存行',
      hint: '切换遍历方式，看同样的数据量为什么会差几倍访存次数。',
      controls: [
        { k: 'n', label: '元素数 ×100', min: 1, max: 50, step: 1, val: 16, unit: '' },
        { k: 's', label: '步长', min: 1, max: 16, step: 1, val: 1, unit: '' }
      ],
      buttons: [{ label: '连续遍历', patch: { s: 1 } }, { label: '跨步 8', patch: { s: 8 } },
                { label: '跨步 16', patch: { s: 16 } }],
      draw: function (v) {
        var g = frame(null, '缓存行命中示意'), i, cols = 16;
        for (i = 0; i < cols * 4; i++) {
          var x = X0 + 20 + (i % cols) * 35, y = Y0 + 55 + Math.floor(i / cols) * 24;
          var on = (i % v.s) === 0;
          g += '<rect x="' + x + '" y="' + y + '" width="30" height="18" rx="3" fill="' +
               (on ? P : BD) + '" opacity="' + (on ? .9 : .5) + '"/>';
        }
        g += text(X0 + 8, Y0 + 12, '蓝：本次访问的元素（步长 ' + v.s + '）', P);
        var lines = Math.ceil(v.n * 100 * v.s / 8);
        return { svg: g,
          vals: [readout('触及缓存行', lines), readout('有效利用率', fmt(1 / v.s * 100, 1) + '%'),
                 readout('相对访存放大', v.s + '×')],
          note: v.s > 1
            ? '跨步访问让每个缓存行只用 1/' + v.s + '，访存放大 ' + v.s +
              '×。结构体数组（SoA）与按行主序遍历就是为了恢复空间局部性。'
            : '连续访问的空间局部性最好。剩下要看预取距离与对齐，避免跨缓存行的边界拆成两次读写。'
        };
      }
    },

    /* 49 ─ 线程数与锁竞争（动画） */
    'thread-contention': {
      title: '线程数与锁竞争的拐点',
      hint: '播放动画加线程，看吞吐为什么先升后降。',
      controls: [
        { k: 'p', label: '线程数', min: 1, max: 32, step: 1, val: 4, unit: '' },
        { k: 'c', label: '临界区占比', min: 1, max: 60, step: 1, val: 15, unit: '%' }
      ],
      anim: { k: 'p', from: 1, to: 32, frames: 40, fps: 16 },
      buttons: [{ label: '细粒度锁', patch: { c: 3 } }, { label: '普通', patch: { c: 15 } },
                { label: '大临界区', patch: { c: 55 } }],
      draw: function (v) {
        var c = v.c / 100, g = frame('线程数', '相对吞吐');
        g += curve(function (p) { return p / (1 + c * p * p / 4); }, 1, 32, 0, 10, P, 2);
        var peak = clamp(2 / Math.sqrt(c), 1, 32);
        g += line(mx(peak, 1, 32), Y0, mx(peak, 1, 32), Y1, K, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, '红虚线：吞吐峰值位置', K);
        return { svg: g,
          vals: [readout('当前吞吐', fmt(v.p / (1 + c * v.p * v.p / 4), 2)),
                 readout('峰值线程数', fmt(peak, 1)), readout('临界区占比', v.c + '%')],
          note: v.p > peak
            ? '线程已越过峰值：再加重冲突只会把时间花在等待和上下文切换上。缩小临界区、分片锁或无锁结构才有用。'
            : '还没到拐点。注意这个拐点由临界区占比决定，不是由核数决定；用满 CPU 往往不是吞吐最优解。'
        };
      }
    },

    /* 50 ─ SIMD 向量宽度（动画） */
    'simd-width': {
      title: 'SIMD 向量宽度与真实加速',
      hint: '播放动画加宽向量寄存器，看理论加速为什么打折。',
      controls: [
        { k: 'w', label: '向量通道数', min: 1, max: 32, step: 1, val: 8, unit: '' },
        { k: 'v', label: '可向量化比例', min: 10, max: 100, step: 1, val: 80, unit: '%' }
      ],
      anim: { k: 'w', from: 1, to: 32, frames: 40, fps: 16 },
      buttons: [{ label: '标量', patch: { w: 1 } }, { label: 'AVX2 8 路', patch: { w: 8 } },
                { label: 'AVX-512 16 路', patch: { w: 16 } }],
      draw: function (v) {
        var p = v.v / 100, s = 1 / (1 - p + p / v.w), g = frame('向量通道数', '加速比');
        g += curve(function (w) { return 1 / (1 - p + p / Math.max(1, w)); }, 1, 32, 0, 10, P, 2);
        g += line(X0, my(1 / (1 - p), 0, 10), X1, my(1 / (1 - p), 0, 10), K, 1, '4 3');
        g += dot(mx(v.w, 1, 32), my(s, 0, 10), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '红虚线：Amdahl 上限', K);
        return { svg: g,
          vals: [readout('实际加速', fmt(s, 2) + '×'), readout('理论上限', fmt(1 / (1 - p), 1) + '×'),
                 readout('向量通道', v.w)],
          note: '可向量化比例 ' + v.v + '% 时，把宽度翻倍也逼近不了 2×：上限由不可向量化的串行段决定。分支、非对齐访存与尾部掩码还会再打折。'
        };
      }
    },

    /* 51 ─ 减速比与力矩（动画） */
    'gear-ratio': {
      title: '减速比：力矩、转速与惯量匹配',
      hint: '播放动画调减速比，看输出力矩升高的同时反射惯量和转速怎么变。',
      controls: [
        { k: 'r', label: '减速比 i', min: 1, max: 150, step: 1, val: 50, unit: '' },
        { k: 't', label: '电机额定力矩', min: 1, max: 30, step: 1, val: 5, unit: ' N·m' }
      ],
      anim: { k: 'r', from: 1, to: 150, frames: 50, fps: 18 },
      buttons: [{ label: '直驱', patch: { r: 1 } }, { label: '中等', patch: { r: 50 } },
                { label: '大减速比', patch: { r: 140 } }],
      draw: function (v) {
        var g = frame('减速比 i', '输出力矩 / 转速'), eff = .85;
        g += curve(function (i) { return v.t * Math.max(1, i) * eff; }, 1, 150, 0, 600, P, 2);
        g += curve(function (i) { return 3000 / Math.max(1, i); }, 1, 150, 0, 600, S, 1.8);
        g += dot(mx(v.r, 1, 150), my(v.t * v.r * eff, 0, 600), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '蓝：输出力矩', P) + text(X0 + 8, Y0 + 26, '绿：输出转速（缩放）', S);
        return { svg: g,
          vals: [readout('输出力矩', fmt(v.t * v.r * eff, 1) + ' N·m'),
                 readout('输出转速', fmt(3000 / v.r, 1) + ' rpm'),
                 readout('反射惯量比', fmt(v.r * v.r / 1000, 1) + 'k×')],
          note: '输出力矩随 i 线性增长，但电机端看到的负载惯量按 i² 折算、转速按 1/i 下降。关节要的是「力矩够 + 惯量匹配 + 带宽够」三者同时成立，不是一味加大减速比。'
        };
      }
    },

    /* 52 ─ 热阻网络与温升（按钮） */
    'thermal-rise': {
      title: '热阻网络与稳态温升',
      hint: '切换散热条件，看占空比与热时间常数怎么决定峰值温度。',
      controls: [
        { k: 'p', label: '平均功率', min: 1, max: 100, step: 1, val: 30, unit: ' W' },
        { k: 'r', label: '总热阻', min: 1, max: 20, step: 1, val: 5, unit: ' K/W' },
        { k: 'c', label: '占空比', min: 10, max: 100, step: 1, val: 60, unit: '%' }
      ],
      buttons: [{ label: '自然散热', patch: { r: 15 } }, { label: '加散热片', patch: { r: 6 } },
                { label: '液冷', patch: { r: 2 } }],
      draw: function (v) {
        var T = v.p * v.r, g = frame('时间（热时间常数倍数）', '温升 ΔT');
        g += curve(function (t) { return T * (1 - Math.exp(-t / 4)); }, 0, 20, 0, Math.max(50, T * 1.2), P, 2);
        g += line(X0, my(T, 0, Math.max(50, T * 1.2)), X1, my(T, 0, Math.max(50, T * 1.2)), K, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, '红虚线：稳态温升', K);
        var peak = T * (v.c >= 100 ? 1 : Math.min(1.35, 1 + (1 - v.c / 100) * .5));
        return { svg: g,
          vals: [readout('稳态温升', fmt(T, 1) + ' K'), readout('短时峰值', fmt(peak, 1) + ' K'),
                 readout('热阻', v.r + ' K/W')],
          note: T > 100
            ? '稳态温升已超过 100 K，靠占空比躲不过热积累；必须降热阻（散热片/风道/液冷）或降功率。'
            : '温升可控。注意热时间常数远大于控制周期：短时过载不会立刻到稳态，但连续任务一定要按稳态而非峰值校核。'
        };
      }
    },

    /* 53 ─ 公差链（动画） */
    'tolerance-chain': {
      title: '公差链累积与装配合格率',
      hint: '播放动画增加零件数，看单件公差怎样被累积放大。',
      controls: [
        { k: 'n', label: '串联零件数', min: 1, max: 20, step: 1, val: 5, unit: '' },
        { k: 't', label: '单件公差 ×10', min: 1, max: 30, step: 1, val: 10, unit: '' },
        { k: 'l', label: '允许总偏差 ×10', min: 5, max: 60, step: 1, val: 30, unit: '' }
      ],
      anim: { k: 'n', from: 1, to: 20, frames: 40, fps: 16 },
      buttons: [{ label: '粗公差', patch: { t: 25 } }, { label: '精加工', patch: { t: 4 } },
                { label: '长链', patch: { n: 18 } }],
      draw: function (v) {
        var worst = v.n * v.t / 10, stat = Math.sqrt(v.n) * v.t / 10 / 3, lim = v.l / 10;
        var g = frame('零件数', '累积偏差');
        g += curve(function (n) { return n * v.t / 10; }, 1, 20, 0, Math.max(4, worst * 1.3), P, 2);
        g += curve(function (n) { return Math.sqrt(n) * v.t / 10 / 3; }, 1, 20, 0, Math.max(4, worst * 1.3), S, 1.8);
        g += line(X0, my(lim, 0, Math.max(4, worst * 1.3)), X1, my(lim, 0, Math.max(4, worst * 1.3)), K, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, '蓝：极值法', P) + text(X0 + 8, Y0 + 26, '绿：统计法(3σ)', S) +
             text(X0 + 8, Y0 + 40, '红：允许偏差', K);
        return { svg: g,
          vals: [readout('极值累积', fmt(worst, 2)), readout('统计累积', fmt(stat, 2)),
                 readout('判定', worst <= lim ? '必然合格' : (stat <= lim ? '大概率合格' : '超差'))],
          note: '极值法按线性累加，统计法按 √n 增长：零件数越多，两种口径差得越远。安全关键装配用极值法，量产可用统计法但必须掌握实际分布与过程能力指数。'
        };
      }
    },

    /* 54 ─ 梁挠度（按钮） */
    'beam-deflection': {
      title: '截面惯性矩与悬臂梁挠度',
      hint: '切换截面尺寸，看厚度为什么比宽度更「值钱」。',
      controls: [
        { k: 'b', label: '截面宽度', min: 5, max: 60, step: 1, val: 20, unit: ' mm' },
        { k: 'h', label: '截面高度', min: 5, max: 60, step: 1, val: 20, unit: ' mm' },
        { k: 'f', label: '端部载荷', min: 1, max: 100, step: 1, val: 30, unit: ' N' }
      ],
      buttons: [{ label: '扁平板', patch: { b: 50, h: 8 } }, { label: '方形', patch: { b: 20, h: 20 } },
                { label: '高窄肋', patch: { b: 8, h: 50 } }],
      draw: function (v) {
        var I = v.b * Math.pow(v.h, 3) / 12, d = v.f * 1000 / (3 * 200000 * Math.max(1, I)) * 1e3;
        var g = frame('梁长度', '挠曲形状'), i, pts = [];
        for (i = 0; i <= 100; i++) {
          var u = i / 100;
          pts.push([mx(u, 0, 1), 100 + Math.min(70, d * 8) * u * u * (3 - u) / 2]);
        }
        g += path(pts, P, 2.4) + line(X0, 100, X1, 100, T3, 1.4);
        g += text(X0 + 8, Y0 + 12, '蓝：受力后中性轴（放大显示）', P);
        return { svg: g,
          vals: [readout('惯性矩 I', fmt(I / 1000, 1) + 'k mm⁴'), readout('端部挠度', fmt(d, 3) + ' mm'),
                 readout('刚度比', fmt(I / (20 * Math.pow(20, 3) / 12), 2) + '×')],
          note: 'I = b·h³/12：高度是三次方，宽度只有一次方。同样用料下把截面做高做窄（加肋/工字/方管）比加宽划算得多，这也是机械臂连杆轻量化 basic 思路。'
        };
      }
    },

    /* 55 ─ 云边算力切分（动画） */
    'cloud-split': {
      title: '云边切分点放在哪一层',
      hint: '播放动画把切分点从端侧推向云端，看算力与传输量怎么换。',
      controls: [
        { k: 'l', label: '切分层（0端 / 10云）', min: 0, max: 10, step: 1, val: 4, unit: '' },
        { k: 'b', label: '链路带宽', min: 1, max: 100, step: 1, val: 20, unit: ' MB/s' }
      ],
      anim: { k: 'l', from: 0, to: 10, frames: 40, fps: 16 },
      buttons: [{ label: '全端侧', patch: { l: 0 } }, { label: '中间切分', patch: { l: 5 } },
                { label: '全云端', patch: { l: 10 } }],
      draw: function (v) {
        var k = v.l / 10, feat = 50 * Math.pow(1 - k, 1.8) + 2;
        var local = 1 + k * .3, net = feat / v.b, total = local + net;
        var g = frame('切分层', '耗时（相对）');
        g += curve(function (x) { return (1 + x * .3) + (50 * Math.pow(1 - x, 1.8) + 2) / v.b; }, 0, 1, 0, 6, P, 2);
        g += curve(function (x) { return 1 + x * .3; }, 0, 1, 0, 6, S, 1.5);
        g += dot(mx(k, 0, 1), my(clamp(total, 0, 6), 0, 6), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '蓝：总耗时', P) + text(X0 + 8, Y0 + 26, '绿：端侧计算', S);
        return { svg: g,
          vals: [readout('需上传特征', fmt(feat, 1) + ' MB'), readout('传输耗时', fmt(net, 2)),
                 readout('总耗时', fmt(total, 2))],
          note: total > 3
            ? '切分点太靠端侧，中间特征还很大，链路成为瓶颈。往云端推几层、让瓶颈层先压缩特征，往往比升带宽有效。'
            : '总耗时较低。断网降级要求关键控制层必须留在端侧，切分点不能只看延迟最优。'
        };
      }
    },

    /* 56 ─ 压缩率与任务精度（按钮） */
    'compression-tradeoff': {
      title: '压缩率与任务精度的非线性',
      hint: '切换压缩强度，看图像质量下降多少才开始真正伤到策略。',
      controls: [
        { k: 'q', label: '压缩强度', min: 1, max: 100, step: 1, val: 40, unit: '%' },
        { k: 'm', label: '任务鲁棒性', min: 1, max: 10, step: 1, val: 5, unit: '' }
      ],
      buttons: [{ label: '无损', patch: { q: 1 } }, { label: '中等', patch: { q: 50 } },
                { label: '极限', patch: { q: 95 } }],
      draw: function (v) {
        var q = v.q / 100, psnr = 48 - 18 * q, perf = 1 - Math.pow(q, 2 + v.m / 5) * .6;
        var g = frame('压缩强度', '相对指标');
        g += curve(function (x) { return (48 - 18 * x) / 48; }, 0, 1, 0, 1, C, 1.8);
        g += curve(function (x) { return 1 - Math.pow(x, 2 + v.m / 5) * .6; }, 0, 1, 0, 1, P, 2);
        g += dot(mx(q, 0, 1), my(perf, 0, 1), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '青：图像质量(PSNR)', C) + text(X0 + 8, Y0 + 26, '蓝：任务成功率', P);
        return { svg: g,
          vals: [readout('PSNR', fmt(psnr, 1) + ' dB'), readout('任务成功率', fmt(perf * 100, 1) + '%'),
                 readout('压缩率', fmt(1 + q * 19, 1) + '×')],
          note: '图像质量近似线性下降，任务成功率却在压缩到一定程度后才陡降。指标要用任务成功率而不是 PSNR 验收；但陡降点会随场景纹理与光照变化，需按真实数据测。'
        };
      }
    },

    /* 57 ─ 数据配比（按钮） */
    'data-mix': {
      title: '数据配比与场景覆盖',
      hint: '切换配比策略，看单一场景堆量为什么换不来泛化。',
      controls: [
        { k: 'n', label: '总轨迹数 ×100', min: 1, max: 100, step: 1, val: 20, unit: '' },
        { k: 'k', label: '场景类别数', min: 1, max: 20, step: 1, val: 5, unit: '' },
        { k: 'c', label: '集中度', min: 1, max: 10, step: 1, val: 5, unit: '' }
      ],
      buttons: [{ label: '集中堆量', patch: { c: 10 } }, { label: '均衡', patch: { c: 1 } },
                { label: '多场景', patch: { k: 18, c: 3 } }],
      draw: function (v) {
        var w = [], i, tot = 0;
        for (i = 0; i < v.k; i++) { w.push(Math.exp(-v.c * i / v.k / 3)); tot += w[i]; }
        var g = frame('场景类别', '样本占比'), eff = 0;
        for (i = 0; i < v.k; i++) {
          var p = w[i] / tot; eff += Math.min(p, 1 / v.k);
          var x = X0 + 10 + i * (CW - 20) / v.k, h = p / Math.max(.05, w[0] / tot) * CH * .8;
          g += '<rect x="' + fmt(x, 1) + '" y="' + fmt(Y1 - h, 1) + '" width="' +
               fmt(Math.max(2, (CW - 20) / v.k - 3), 1) + '" height="' + fmt(h, 1) +
               '" rx="2" fill="' + (p < .5 / v.k ? K : P) + '" opacity=".85"/>';
        }
        g += text(X0 + 8, Y0 + 12, '红：该类样本明显不足', K);
        return { svg: g,
          vals: [readout('有效场景占比', fmt(eff * 100, 1) + '%'), readout('总轨迹', v.n * 100),
                 readout('最少类样本', Math.round(v.n * 100 * w[v.k - 1] / tot))],
          note: eff < .7
            ? '配比高度倾斜，少数场景吃掉了大部分预算。有效场景数远小于名义类别数，继续堆总量只是在重复同一分布。'
            : '配比接近均衡。扩场景类别比在已有场景里加轨迹更能提升覆盖，但每加一类都要重新验证采集与标注一致性。'
        };
      }
    },

    /* 58 ─ 标注噪声（动画） */
    'label-noise': {
      title: '标注噪声与可学习上限',
      hint: '播放动画提高标签噪声，看模型容量的收益何时被噪声吃掉。',
      controls: [
        { k: 'e', label: '标签错误率', min: 0, max: 50, step: 1, val: 10, unit: '%' },
        { k: 'c', label: '模型容量', min: 1, max: 20, step: 1, val: 8, unit: '' }
      ],
      anim: { k: 'e', from: 0, to: 50, frames: 50, fps: 18 },
      buttons: [{ label: '干净标注', patch: { e: 0 } }, { label: '10% 噪声', patch: { e: 10 } },
                { label: '强噪声', patch: { e: 40 } }],
      draw: function (v) {
        var e = v.e / 100, floor = e, g = frame('模型容量', '验证误差');
        g += curve(function (c) { return floor + (1 - floor) / (1 + c / 4); }, 1, 20, 0, 1, P, 2);
        g += line(X0, my(floor, 0, 1), X1, my(floor, 0, 1), K, 1, '4 3');
        g += dot(mx(v.c, 1, 20), my(floor + (1 - floor) / (1 + v.c / 4), 0, 1), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '红虚线：噪声决定的误差地板', K);
        return { svg: g,
          vals: [readout('当前验证误差', fmt(floor + (1 - floor) / (1 + v.c / 4), 3)),
                 readout('误差地板', fmt(floor, 2)), readout('容量收益', fmt((1 - floor) / (1 + v.c / 4), 3))],
          note: '标签错误率直接给出误差地板：容量再大也降不下去。示教数据里动作抖动、时间戳错位、失败轨迹误标都会形成这类地板，先做数据清洗与一致性校验比换模型划算。'
        };
      }
    },

    /* 59 ─ 上下文预算（按钮） */
    'context-budget': {
      title: '上下文窗口的 token 预算',
      hint: '切换预算分配，看历史、视觉与指令各自吃掉多少窗口。',
      controls: [
        { k: 'w', label: '窗口大小', min: 2, max: 128, step: 2, val: 32, unit: 'K' },
        { k: 'h', label: '历史占比', min: 0, max: 90, step: 1, val: 40, unit: '%' },
        { k: 'v', label: '视觉占比', min: 0, max: 90, step: 1, val: 40, unit: '%' }
      ],
      buttons: [{ label: '长历史', patch: { h: 80, v: 10 } }, { label: '均衡', patch: { h: 40, v: 40 } },
                { label: '视觉优先', patch: { h: 10, v: 80 } }],
      draw: function (v) {
        var rest = Math.max(0, 100 - v.h - v.v), g = frame(null, '窗口占用'), x = X0 + 4, i;
        var parts = [['历史', v.h, P], ['视觉', v.v, C], ['指令/输出', rest, S], ['溢出', Math.max(0, v.h + v.v - 100), K]];
        for (i = 0; i < parts.length; i++) {
          var w = parts[i][1] / 100 * CW;
          if (w <= 0) continue;
          g += '<rect x="' + fmt(x, 1) + '" y="' + (Y0 + 60) + '" width="' + fmt(w, 1) +
               '" height="40" fill="' + parts[i][2] + '" opacity=".85"/>';
          g += text(x + w / 2, Y0 + 54, parts[i][0], T2, 'middle', 10);
          x += w;
        }
        g += text(X0 + 8, Y0 + 12, '窗口 ' + v.w + 'K token 的分配', P);
        return { svg: g,
          vals: [readout('历史', Math.round(v.w * v.h / 100) + 'K'), readout('视觉', Math.round(v.w * v.v / 100) + 'K'),
                 readout('指令/输出', Math.round(v.w * rest / 100) + 'K')],
          note: rest < 10
            ? '留给指令与输出的空间不足，长历史会把动作生成挤到截断边界；应先做历史压缩/检索，而不是一味扩窗口。'
            : '预算分配有余量。注意视觉 token 数与图像分辨率、patch 数成正比，压缩视觉 token 往往比删历史更省。'
        };
      }
    },

    /* 60 ─ MoE 路由（动画） */
    'moe-routing': {
      title: 'MoE 专家路由与负载均衡',
      hint: '播放动画调容量因子，看被丢弃的 token 和算力怎么反向变化。',
      controls: [
        { k: 'e', label: '专家数', min: 2, max: 16, step: 1, val: 8, unit: '' },
        { k: 'c', label: '容量因子 ×10', min: 10, max: 30, step: 1, val: 12, unit: '' }
      ],
      anim: { k: 'e', from: 2, to: 16, frames: 40, fps: 16 },
      buttons: [{ label: '紧容量', patch: { c: 10 } }, { label: '常规', patch: { c: 12 } },
                { label: '宽松容量', patch: { c: 25 } }],
      draw: function (v) {
        var cap = v.c / 10, g = frame('专家序号', '负载 / 容量'), i, seed = 31;
        var rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        var load = [], tot = 0;
        for (i = 0; i < v.e; i++) { load.push(.5 + rnd()); tot += load[i]; }
        var avg = tot / v.e, dropped = 0;
        for (i = 0; i < v.e; i++) {
          var h = load[i] / (avg * cap * 1.6) * CH, x = X0 + 10 + i * (CW - 20) / v.e;
          var over = load[i] > avg * cap;
          if (over) dropped += load[i] - avg * cap;
          g += '<rect x="' + fmt(x, 1) + '" y="' + fmt(Y1 - h, 1) + '" width="' +
               fmt(Math.max(3, (CW - 20) / v.e - 4), 1) + '" height="' + fmt(h, 1) +
               '" rx="3" fill="' + (over ? K : P) + '" opacity=".85"/>';
        }
        g += line(X0, my(1 / 1.6, 0, 1), X1, my(1 / 1.6, 0, 1), T3, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, '红：超过容量被丢弃', K);
        return { svg: g,
          vals: [readout('容量因子', fmt(cap, 1)), readout('溢出占比', fmt(dropped / tot * 100, 1) + '%'),
                 readout('算力开销', fmt(v.e * cap, 1) + '×')],
          note: '容量因子小 → 省算力但热门专家溢出丢 token；放大容量 → 不丢但计算和通信都涨。路由倾斜会让某个专家成为落后者，需要辅助负载均衡损失。'
        };
      }
    },

    /* 61 ─ 动作 chunk 与开环漂移（动画） */
    'action-chunk': {
      title: '动作 chunk 长度与开环漂移',
      hint: '播放动画拉长 chunk，看推理次数下降的同时误差怎样累积。',
      controls: [
        { k: 'c', label: 'chunk 长度', min: 1, max: 64, step: 1, val: 8, unit: ' 步' },
        { k: 'r', label: '单步扰动 ×100', min: 1, max: 30, step: 1, val: 8, unit: '' }
      ],
      anim: { k: 'c', from: 1, to: 64, frames: 50, fps: 18 },
      buttons: [{ label: '单步闭环', patch: { c: 1 } }, { label: '常用 8 步', patch: { c: 8 } },
                { label: '长 chunk', patch: { c: 48 } }],
      draw: function (v) {
        var g = frame('chunk 内步数', '累计误差'), i, pts = [], err = v.r / 100;
        for (i = 0; i <= 64; i++) pts.push([mx(i, 0, 64), my(clamp(err * Math.pow(i, 1.35), 0, 1), 0, 1)]);
        g += path(pts, P, 2);
        g += line(mx(v.c, 0, 64), Y0, mx(v.c, 0, 64), Y1, A, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, '蓝：开环段内误差累积', P);
        return { svg: g,
          vals: [readout('末端误差', fmt(err * Math.pow(v.c, 1.35), 3)),
                 readout('推理次数比', fmt(1 / v.c, 3)), readout('重规划间隔', fmt(v.c / 50, 2) + ' s')],
          note: err * Math.pow(v.c, 1.35) > .3
            ? '开环段太长，扰动累积已超过可纠偏范围。用时间集成 / 动作分块重叠或提高重规划频率，而不是继续加 chunk。'
            : 'chunk 把推理次数降到 1/' + v.c + '，误差仍在可控范围。接触丰富任务要缩短 chunk，自由空间移动可以放宽。'
        };
      }
    },

    /* 62 ─ 代价地图与最短路（按钮） */
    'costmap': {
      title: '代价地图膨胀与路径代价',
      hint: '切换膨胀半径，看最短路为什么愿意绕远也不贴障碍物。',
      controls: [
        { k: 'r', label: '障碍膨胀半径', min: 0, max: 6, step: 1, val: 2, unit: ' 格' },
        { k: 'w', label: '距离权重', min: 1, max: 20, step: 1, val: 8, unit: '' }
      ],
      buttons: [{ label: '不膨胀', patch: { r: 0 } }, { label: '安全膨胀', patch: { r: 2 } },
                { label: '过度保守', patch: { r: 6 } }],
      draw: function (v) {
        var g = frame(null, '栅格代价（颜色越红越高）'), i, j, ox = 150, oy = 30, cell = 18;
        var ox0 = 4, oy0 = 3;
        for (i = 0; i < 10; i++) for (j = 0; j < 8; j++) {
          var d = Math.max(Math.abs(i - ox0), Math.abs(j - oy0));
          var c = d <= v.r ? Math.max(0, 1 - d / Math.max(1, v.r)) : 0;
          var col = c > .01 ? K : (d < v.r + 2 ? A : BD);
          g += '<rect x="' + (ox + i * cell) + '" y="' + (oy + j * cell) + '" width="' + (cell - 2) +
               '" height="' + (cell - 2) + '" rx="2" fill="' + col + '" opacity="' + (c > .01 ? .35 + c * .6 : .5) + '"/>';
        }
        var detour = v.r * 2;
        g += path([[ox, oy + 7 * cell], [ox + 3 * cell, oy + 7 * cell],
                   [ox + 3 * cell, oy + (7 - detour) * cell], [ox + 9 * cell, oy + (7 - detour) * cell],
                   [ox + 9 * cell, oy + 1 * cell]], P, 2);
        g += text(X0 + 8, Y0 + 12, '蓝：最小代价路径', P);
        return { svg: g,
          vals: [readout('膨胀半径', v.r + ' 格'), readout('绕行长度', (10 + detour) + ' 格'),
                 readout('安全代价权重', v.w)],
          note: v.r > 4
            ? '膨胀过大，可通行区域被压窄甚至堵死，规划器会绕极远或干脆报无解。膨胀半径应按机器人外接圆 + 定位误差定，不是越大越安全。'
            : '膨胀半径把「离障碍太近」折算进代价函数，最短几何距离不等于最小代价路径。全局规划与局部避障要用同一套代价口径。'
        };
      }
    },

    /* 63 ─ checkpoint 频率（动画） */
    'checkpoint-cost': {
      title: 'Checkpoint 频率与故障恢复代价',
      hint: '播放动画拉长保存间隔，看写盘开销与重算损失的最优交点。',
      controls: [
        { k: 'i', label: '保存间隔', min: 1, max: 100, step: 1, val: 20, unit: ' 步' },
        { k: 'f', label: '故障率 ×100', min: 1, max: 50, step: 1, val: 10, unit: '' },
        { k: 's', label: '单次写盘代价', min: 1, max: 50, step: 1, val: 10, unit: '' }
      ],
      anim: { k: 'i', from: 1, to: 100, frames: 50, fps: 18 },
      buttons: [{ label: '频繁保存', patch: { i: 3 } }, { label: '均衡', patch: { i: 20 } },
                { label: '极少保存', patch: { i: 95 } }],
      draw: function (v) {
        var g = frame('保存间隔', '总开销（相对）'), lam = v.f / 100;
        var fn = function (i) { return 100 * v.s / i + lam * 100 * i / 2; };
        g += curve(fn, 1, 100, 0, Math.max(50, fn(1)), P, 2);
        var opt = Math.sqrt(2 * v.s / Math.max(.001, lam));
        g += line(mx(clamp(opt, 1, 100), 1, 100), Y0, mx(clamp(opt, 1, 100), 1, 100), Y1, K, 1, '4 3');
        g += text(X0 + 8, Y0 + 12, '红虚线：理论最优间隔', K);
        return { svg: g,
          vals: [readout('当前总开销', fmt(fn(v.i), 1)), readout('最优间隔', fmt(opt, 1) + ' 步'),
                 readout('期望重算', fmt(v.i / 2, 1) + ' 步')],
          note: '写盘开销按 1/间隔 下降、故障重算按间隔线性上升，最优间隔约 √(2·写盘代价/故障率)。长训练任务要按集群实际故障率反推保存频率，而非照抄默认配置。'
        };
      }
    },

    /* 64 ─ 抓取力封闭（按钮） */
    'grasp-quality': {
      title: '接触点与抓取质量',
      hint: '切换接触点布置，看力封闭椭球怎么从细长变饱满。',
      controls: [
        { k: 'a', label: '两指夹角', min: 10, max: 180, step: 1, val: 120, unit: '°' },
        { k: 'm', label: '摩擦系数 ×10', min: 1, max: 12, step: 1, val: 6, unit: '' }
      ],
      buttons: [{ label: '对指抓取', patch: { a: 180 } }, { label: '斜夹', patch: { a: 90 } },
                { label: '同侧接触', patch: { a: 20 } }],
      draw: function (v) {
        var a = v.a * Math.PI / 180, mu = v.m / 10, cx = 320, cy = 100, R = 55;
        var g = frame(null, ' wrench 空间截面（示意）');
        g += circle(cx, cy, R, T3);
        var rx = R * (.35 + .55 * Math.sin(a / 2)), ry = R * (.3 + .5 * mu / 1.2);
        g += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + fmt(rx, 1) + '" ry="' + fmt(ry, 1) +
             '" fill="' + P + '" fill-opacity=".22" stroke="' + P + '" stroke-width="2"/>';
        for (var s = -1; s <= 1; s += 2) {
          var x = cx + s * R * Math.cos(a / 2), y = cy - s * R * Math.sin(a / 2);
          g += dot(x, y, K, 5);
        }
        g += text(X0 + 8, Y0 + 12, '蓝：可抵抗的力/力矩范围', P) + text(X0 + 8, Y0 + 26, '红：接触点', K);
        var q = Math.sqrt(rx * ry) / R;
        return { svg: g,
          vals: [readout('抓取质量 Q', fmt(q, 3)), readout('夹角', v.a + '°'),
                 readout('摩擦系数', fmt(mu, 1))],
          note: q < .3
            ? '接触点接近同侧，力封闭椭球很扁：只能抵抗少数方向的扰动，稍有外力矩就滑脱。'
            : '接触点分布较开，可抵抗的 wrench 方向更均衡。摩擦系数只放大某些方向，不能替代合理的接触几何。'
        };
      }
    },

    /* 65 ─ 视场角与覆盖盲区（动画） */
    'sensor-fov': {
      title: '视场角、分辨率与覆盖盲区',
      hint: '播放动画拉宽视场角，看覆盖变大时角分辨率为什么下降。',
      controls: [
        { k: 'f', label: '水平视场角', min: 20, max: 180, step: 1, val: 90, unit: '°' },
        { k: 'p', label: '像素宽度', min: 320, max: 3840, step: 320, val: 1280, unit: ' px' },
        { k: 'd', label: '探测距离', min: 1, max: 60, step: 1, val: 10, unit: ' m' }
      ],
      anim: { k: 'f', from: 20, to: 180, frames: 50, fps: 18 },
      buttons: [{ label: '窄视场', patch: { f: 35 } }, { label: '常用', patch: { f: 90 } },
                { label: '全景', patch: { f: 175 } }],
      draw: function (v) {
        var cx = 320, cy = 175, R = 120, a = v.f * Math.PI / 180;
        var g = frame(null, '俯视覆盖扇区');
        var p1 = [cx - R * Math.sin(a / 2), cy - R * Math.cos(a / 2)];
        var p2 = [cx + R * Math.sin(a / 2), cy - R * Math.cos(a / 2)];
        g += '<path d="M' + cx + ' ' + cy + ' L' + fmt(p1[0], 1) + ' ' + fmt(p1[1], 1) +
             ' A' + R + ' ' + R + ' 0 ' + (a > Math.PI ? 1 : 0) + ' 1 ' + fmt(p2[0], 1) + ' ' +
             fmt(p2[1], 1) + ' Z" fill="' + P + '" opacity=".22"/>';
        g += line(cx, cy, p1[0], p1[1], P, 1.6) + line(cx, cy, p2[0], p2[1], P, 1.6);
        g += dot(cx, cy, K, 5);
        g += text(X0 + 8, Y0 + 12, '蓝：单传感器覆盖扇区', P);
        var res = v.f / v.p * 1000, width = 2 * v.d * Math.tan(a / 2);
        return { svg: g,
          vals: [readout('角分辨率', fmt(res, 2) + ' mrad/px'), readout('远端覆盖宽', fmt(width, 1) + ' m'),
                 readout('单点精度', fmt(width / v.p * 1000, 1) + ' mm/px')],
          note: '视场角变宽，覆盖面积按 tan 增长，但每像素对应的角度和远端物理尺寸同步变大：小目标检测会先失效。多相机拼接要留重叠区做外参校准，而不是简单相加视场。'
        };
      }
    },

    /* 66 ─ 整机功率预算与续航（动画 + 按钮） */
    'power-budget': {
      title: '整机功率预算与续航',
      hint: '播放动画加平均功率，看待机占比为什么救不了续航。',
      controls: [
        { k: 'b', label: '电池能量', min: 50, max: 1000, step: 10, val: 300, unit: ' Wh' },
        { k: 'p', label: '峰值功率', min: 20, max: 500, step: 5, val: 120, unit: ' W' },
        { k: 'd', label: '待机占比', min: 0, max: 80, step: 1, val: 20, unit: '%' }
      ],
      anim: { k: 'p', from: 20, to: 500, frames: 50, fps: 18 },
      buttons: [{ label: '静置', patch: { p: 40, d: 70 } }, { label: '行走', patch: { p: 180, d: 20 } },
                { label: '搬运', patch: { p: 380, d: 5 } }],
      draw: function (v) {
        var avg = v.p * (1 - v.d / 100) + v.p * .15 * v.d / 100;
        var hours = v.b * .85 / Math.max(1, avg);
        var g = frame('平均功率（对数刻度）', '续航 h');
        g += curve(function (x) { return v.b * .85 / Math.max(1, x); }, 20, 500, 0, 12, P, 2);
        var lx = mx(Math.log(Math.max(20, avg)) / Math.log(500), 0, 1);
        g += line(lx, Y0, lx, Y1, A, 2, '4 3');
        g += text(X0 + 8, Y0 + 12, '蓝：续航随功率反比下降', P);
        return { svg: g,
          vals: [readout('续航', fmt(hours, 2) + ' h'), readout('平均功率', fmt(avg, 1) + ' W'),
                 readout('可用能量', fmt(v.b * .85, 0) + ' Wh')],
          note: '放电效率与电源转换先扣掉约 15%，剩下才是可用能量；待机只是把峰值功率乘一个小系数，无法把续航抬回同一个量级。续航目标要倒推电池能量，而不是事后加待机策略。'
        };
      }
    },

    /* 67 ─ Batch size 与梯度噪声 / 吞吐（动画 + 按钮） */
    'batch-size': {
      title: 'Batch Size：噪声与吞吐的交换',
      hint: '播放动画加大批量，看梯度噪声下降时每轮更新次数为什么也在下降。',
      controls: [
        { k: 'b', label: '批量', min: 1, max: 512, step: 1, val: 32, unit: '' },
        { k: 'w', label: '单样本耗时', min: 1, max: 20, step: 1, val: 4, unit: ' ms' }
      ],
      anim: { k: 'b', from: 1, to: 512, frames: 50, fps: 18 },
      buttons: [{ label: '小批量', patch: { b: 8 } }, { label: '常用', patch: { b: 64 } },
                { label: '大批量', patch: { b: 400 } }],
      draw: function (v) {
        var g = frame('批量（对数刻度）', '相对量');
        g += curve(function (x) { return 1 / Math.sqrt(Math.max(1, x)); }, 1, 512, 0, 1, P, 2);
        g += curve(function (x) { return Math.log(x) / Math.log(512); }, 1, 512, 0, 1, S, 1.8);
        g += text(X0 + 8, Y0 + 12, '蓝：梯度噪声 1/√b', P) + text(X0 + 8, Y0 + 26, '绿：单步吞吐饱和', S);
        var lx = mx(Math.log(Math.max(1, v.b)) / Math.log(512), 0, 1);
        g += line(lx, Y0, lx, Y1, A, 2, '4 3');
        return { svg: g,
          vals: [readout('梯度噪声（相对）', fmt(1 / Math.sqrt(v.b), 3)),
                 readout('单步耗时', fmt(v.w * v.b, 0) + ' ms'),
                 readout('每轮更新数', fmt(1024 / v.b, 1))],
          note: '批量翻 4 倍，噪声只降一半，但单步耗时线性上升、每轮更新次数反比下降。大批量要靠提高学习率或增加 epoch 补回更新次数，不能直接照搬小批量的优化器配置。'
        };
      }
    },

    /* 68 ─ 梯度裁剪与更新步长（动画 + 按钮） */
    'gradient-clip': {
      title: '梯度裁剪：把异常更新压回阈值',
      hint: '播放动画放大梯度范数，看裁剪后有效步长为什么不再跟着涨。',
      controls: [
        { k: 'g', label: '梯度范数', min: 1, max: 100, step: 1, val: 20, unit: '' },
        { k: 'c', label: '裁剪阈值', min: 1, max: 50, step: 1, val: 5, unit: '' }
      ],
      anim: { k: 'g', from: 1, to: 100, frames: 50, fps: 18 },
      buttons: [{ label: '不裁剪', patch: { c: 50 } }, { label: '适中', patch: { c: 10 } },
                { label: '紧裁剪', patch: { c: 2 } }],
      draw: function (v) {
        var eff = Math.min(v.g, v.c), scale = eff / Math.max(1, v.g);
        var g = frame('原始梯度范数', '有效梯度');
        g += curve(function (x) { return Math.min(x, v.c); }, 1, 100, 0, 50, P, 2);
        g += curve(function (x) { return x; }, 1, 100, 0, 50, T3, 1.4, 80);
        g += dot(mx(v.g, 1, 100), my(eff, 0, 50), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '蓝：裁剪后有效梯度', P) + text(X0 + 8, Y0 + 26, '灰：未裁剪参考', T3);
        return { svg: g,
          vals: [readout('有效梯度', fmt(eff, 1)), readout('缩放系数', fmt(scale, 3)),
                 readout('更新步长', fmt(eff * .01, 3))],
          note: '按范数裁剪只缩放方向不变，所以异常样本不会把参数推飞；但阈值定得太低会让所有样本都被缩成同一个长度，等价于悄悄降低学习率，训练曲线会变慢而非变稳。'
        };
      }
    },

    /* 69 ─ 控制周期抖动与截止期错失（动画 + 按钮） */
    'scheduling-jitter': {
      title: '控制周期抖动与 Deadline Miss',
      hint: '播放动画加抖动，看名义频率没变时实际闭环为什么先塌。',
      controls: [
        { k: 'p', label: '控制周期', min: 2, max: 50, step: 1, val: 10, unit: ' ms' },
        { k: 'j', label: '调度抖动', min: 0, max: 20, step: 1, val: 3, unit: ' ms' }
      ],
      anim: { k: 'j', from: 0, to: 20, frames: 40, fps: 16 },
      buttons: [{ label: '硬实时', patch: { j: 0 } }, { label: '通用系统', patch: { j: 6 } },
                { label: '负载拥塞', patch: { j: 18 } }],
      draw: function (v) {
        var miss = clamp((v.j - v.p * .2) / Math.max(1, v.p * .6), 0, 1);
        var g = frame('调度抖动 ms', '截止期错失率');
        g += curve(function (x) { return clamp((x - v.p * .2) / Math.max(1, v.p * .6), 0, 1); },
                   0, 20, 0, 1, P, 2);
        g += line(mx(v.j, 0, 20), Y0, mx(v.j, 0, 20), Y1, A, 2, '4 3');
        g += text(X0 + 8, Y0 + 12, '蓝：错失率随抖动抬升', P);
        return { svg: g,
          vals: [readout('错失率', fmt(miss * 100, 1) + '%'),
                 readout('有效频率', fmt(1000 / v.p * (1 - miss), 1) + ' Hz'),
                 readout('抖动/周期', fmt(v.j / v.p, 2))],
          note: '闭环控制看的是「每次都在截止期前算完」，不是平均频率。抖动超过周期的 20% 后错失率快速抬升，实际可用频率随之下降；把控制线程绑核、提优先级比降周期更划算。'
        };
      }
    },

    /* 70 ─ 仿真保真度与 Sim-to-Real 收益（动画 + 按钮） */
    'sim-fidelity': {
      title: '仿真保真度与迁移收益',
      hint: '播放动画提高保真度，看投入什么时候被域差距吃掉。',
      controls: [
        { k: 'f', label: '保真度', min: 0, max: 100, step: 1, val: 40, unit: '' },
        { k: 'd', label: '域差距', min: 10, max: 100, step: 1, val: 50, unit: '' }
      ],
      anim: { k: 'f', from: 0, to: 100, frames: 50, fps: 18 },
      buttons: [{ label: '低保真', patch: { f: 10 } }, { label: '中等', patch: { f: 50 } },
                { label: '数字孪生', patch: { f: 95 } }],
      draw: function (v) {
        var transfer = v.f / (v.f + v.d), cost = Math.pow(v.f / 100, 2) * 100;
        var g = frame('保真度投入', '相对量');
        g += curve(function (x) { return x / (x + v.d); }, 0, 100, 0, 1, P, 2);
        g += curve(function (x) { return Math.pow(x / 100, 2); }, 0, 100, 0, 1, S, 1.8);
        g += text(X0 + 8, Y0 + 12, '蓝：迁移成功率（相对）', P) + text(X0 + 8, Y0 + 26, '绿：建设成本（二次）', S);
        return { svg: g,
          vals: [readout('迁移收益', fmt(transfer * 100, 1) + '%'),
                 readout('建设成本', fmt(cost, 1)),
                 readout('建议随机化幅度', fmt(v.d * (1 - transfer), 1))],
          note: '迁移收益是饱和的，而高保真渲染与接触建模的成本接近二次增长。域差距大时优先做域随机化与系统辨识，比一味堆渲染保真度更快抬高真机成功率。'
        };
      }
    },

    /* 71 ─ 采样温度与动作多样性（按钮） */
    'temperature-sampling': {
      title: '采样温度：多样性与可执行性',
      hint: '切换温度，看动作分布变宽时重复率与越界风险怎么换。',
      controls: [
        { k: 't', label: '温度', min: 0.1, max: 3, step: 0.1, val: 1, unit: '' },
        { k: 'k', label: '候选动作数', min: 2, max: 32, step: 1, val: 8, unit: '' }
      ],
      buttons: [{ label: '近贪心', patch: { t: 0.3 } }, { label: '标准', patch: { t: 1 } },
                { label: '强探索', patch: { t: 2.6 } }],
      draw: function (v) {
        var spread = Math.min(1, Math.log(1 + v.t) / Math.log(4));
        var dev = v.t / (1 + v.t);
        var g = frame('候选动作序号', '相对概率');
        var pts = [], j, N = 28;
        for (j = 0; j <= N; j++) {
          var u = j / N;
          pts.push([mx(u, 0, 1), my(Math.exp(-Math.pow(u, 1.4) / Math.max(.08, v.t * .35)), 0, 1)]);
        }
        g += path(pts, P, 2);
        g += dot(mx(dev, 0, 1), my(Math.exp(-Math.pow(dev, 1.4) / Math.max(.08, v.t * .35)), 0, 1), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '蓝：候选概率随温度摊平', P);
        return { svg: g,
          vals: [readout('分布展宽', fmt(spread * 100, 1) + '%'),
                 readout('重复动作率', fmt(100 / (1 + v.t * v.k * .12), 1) + '%'),
                 readout('候选覆盖', fmt(Math.min(v.k, 2 + v.t * 6), 1))],
          note: '温度升高把概率质量摊给更多候选，探索变多但低质量动作也被采样到。机器人上还要叠加关节限位与碰撞检查，纯语言模型的温度旋钮不等于安全探索。'
        };
      }
    },

    /* 72 ─ 经验检索相似度阈值（按钮） */
    'memory-recall': {
      title: '经验检索：相似度阈值的两难',
      hint: '切换阈值，看召回变多时误检索为什么同步上升。',
      controls: [
        { k: 't', label: '相似度阈值', min: 0, max: 100, step: 1, val: 60, unit: '%' },
        { k: 'n', label: '经验库容量', min: 10, max: 1000, step: 10, val: 200, unit: ' 条' }
      ],
      buttons: [{ label: '严格', patch: { t: 85 } }, { label: '均衡', patch: { t: 60 } },
                { label: '宽松', patch: { t: 25 } }],
      draw: function (v) {
        var u = v.t / 100;
        var recall = Math.pow(1 - u, .7), wrong = Math.pow(u, .3) * .35;
        var g = frame('相似度阈值', '相对量');
        g += curve(function (x) { return Math.pow(1 - x, .7); }, 0, 1, 0, 1, P, 2);
        g += curve(function (x) { return Math.pow(x, .3) * .35; }, 0, 1, 0, 1, K, 1.8);
        g += text(X0 + 8, Y0 + 12, '蓝：召回率', P) + text(X0 + 8, Y0 + 26, '红：误检索率', K);
        return { svg: g,
          vals: [readout('召回率', fmt(recall * 100, 1) + '%'),
                 readout('误检索率', fmt(wrong * 100, 1) + '%'),
                 readout('命中条数', fmt(recall * v.n, 0))],
          note: '阈值调低召回更多经验，但语义相近、本体或场景不同的旧轨迹也会被取出来做参考，反而引入错误先验。经验库要按本体与任务分桶检索，不能只靠一个全局阈值。'
        };
      }
    },

    /* 73 ─ 上行带宽与 QoS 预留（动画 + 按钮） */
    'bandwidth-qos': {
      title: '上行带宽与 QoS 预留',
      hint: '播放动画加视频路数，看控制流预留为什么必须硬留。',
      controls: [
        { k: 'b', label: '上行带宽', min: 1, max: 100, step: 1, val: 20, unit: ' Mb/s' },
        { k: 'n', label: '视频路数', min: 1, max: 16, step: 1, val: 4, unit: '' },
        { k: 'q', label: '控制预留', min: 0, max: 50, step: 1, val: 10, unit: '%' }
      ],
      anim: { k: 'n', from: 1, to: 16, frames: 30, fps: 14 },
      buttons: [{ label: '单路', patch: { n: 1 } }, { label: '四路', patch: { n: 4 } },
                { label: '满载', patch: { n: 16 } }],
      draw: function (v) {
        var per = v.b * (1 - v.q / 100) / v.n, ctrl = v.b * v.q / 100;
        var g = frame('视频路数', '单路码率 Mb/s');
        g += curve(function (x) { return v.b * (1 - v.q / 100) / Math.max(1, x); }, 1, 16, 0, 20, P, 2);
        g += line(mx(v.n, 1, 16), Y0, mx(v.n, 1, 16), Y1, A, 2, '4 3');
        g += text(X0 + 8, Y0 + 12, '蓝：单路可用码率', P);
        return { svg: g,
          vals: [readout('单路码率', fmt(per, 2) + ' Mb/s'),
                 readout('控制预留', fmt(ctrl, 2) + ' Mb/s'),
                 readout('拥塞判定', per < 1.5 ? '已拥塞' : '可接受')],
          note: '视频流可以自适应降码率，控制指令与状态回传不能。QoS 必须把这部分带宽做成硬预留，否则路数一多，先被挤掉的就是闭环最关键的包。'
        };
      }
    },

    /* 74 ─ 标定残差与标定点数（按钮） */
    'calibration-residual': {
      title: '标定残差：点数与像素噪声',
      hint: '切换标定点数，看残差按 √n 下降时什么时候不再值得加姿态。',
      controls: [
        { k: 'n', label: '标定点数', min: 4, max: 100, step: 1, val: 20, unit: '' },
        { k: 'e', label: '像素噪声', min: 0.1, max: 5, step: 0.1, val: 1, unit: ' px' }
      ],
      buttons: [{ label: '少点', patch: { n: 6 } }, { label: '标准', patch: { n: 25 } },
                { label: '密集', patch: { n: 90 } }],
      draw: function (v) {
        var res = v.e / Math.sqrt(v.n);
        var g = frame('标定点数', '重投影残差 px');
        g += curve(function (x) { return v.e / Math.sqrt(Math.max(4, x)); }, 4, 100, 0, 2, P, 2);
        g += dot(mx(v.n, 4, 100), my(res, 0, 2), A, 4.5);
        g += text(X0 + 8, Y0 + 12, '蓝：残差 ∝ 1/√n', P);
        return { svg: g,
          vals: [readout('重投影残差', fmt(res, 3) + ' px'),
                 readout('内参不确定度', fmt(res * 3.2, 3)),
                 readout('边际收益', fmt(v.e / Math.sqrt(v.n) - v.e / Math.sqrt(v.n + 10), 4))],
          note: '独立同分布的像素噪声靠加姿态只能按 √n 摊薄，边际收益迅速趋零。若残差不降，问题往往是姿态分布缺倾角或镜头畸变模型不对，继续重复采样同一姿态没用。'
        };
      }
    },

    /* 75 ─ 曝光时间与运动模糊（动画 + 按钮） */
    'motion-blur': {
      title: '曝光时间与运动模糊',
      hint: '播放动画拉长曝光，看进光量增加时末端拖影怎样毁掉检测。',
      controls: [
        { k: 'e', label: '曝光时间', min: 1, max: 50, step: 1, val: 10, unit: ' ms' },
        { k: 'v', label: '末端速度', min: 0.1, max: 3, step: 0.1, val: 0.5, unit: ' m/s' }
      ],
      anim: { k: 'e', from: 1, to: 50, frames: 40, fps: 16 },
      buttons: [{ label: '短曝光', patch: { e: 2 } }, { label: '常规', patch: { e: 12 } },
                { label: '长曝光', patch: { e: 45 } }],
      draw: function (v) {
        var blur = v.e * v.v * 20, conf = 1 / (1 + Math.pow(blur / 12, 2));
        var g = frame('曝光时间 ms', '相对量');
        g += curve(function (x) { return Math.min(1, x / 50); }, 1, 50, 0, 1, P, 2);
        g += curve(function (x) { return 1 / (1 + Math.pow(x * v.v * 20 / 12, 2)); }, 1, 50, 0, 1, K, 1.8);
        g += text(X0 + 8, Y0 + 12, '蓝：进光量', P) + text(X0 + 8, Y0 + 26, '红：检测置信（相对）', K);
        return { svg: g,
          vals: [readout('拖影长度', fmt(blur, 1) + ' px'),
                 readout('有效帧率', fmt(1000 / Math.max(1, v.e), 1) + ' fps'),
                 readout('检测置信', fmt(conf * 100, 1) + '%')],
          note: '高速抓取时拖影长度约等于曝光时间乘像面速度，长曝光换来的信噪比会被目标边缘模糊抵消。与其加曝光，不如补光、缩短曝光并同步触发，事件相机也是从这个矛盾来的。'
        };
      }
    },

    /* 76 ─ 夹爪行程与物体尺寸覆盖（按钮） */
    'gripper-stroke': {
      title: '夹爪行程与物体尺寸覆盖',
      hint: '切换行程，看覆盖范围变大时夹持力与定位精度怎么被摊薄。',
      controls: [
        { k: 's', label: '开口行程', min: 10, max: 120, step: 1, val: 50, unit: ' mm' },
        { k: 'f', label: '额定指尖力', min: 1, max: 60, step: 1, val: 10, unit: ' N' }
      ],
      buttons: [{ label: '小夹爪', patch: { s: 20 } }, { label: '通用', patch: { s: 60 } },
                { label: '大行程', patch: { s: 110 } }],
      draw: function (v) {
        var cov = clamp(v.s / 120, 0, 1), prec = 10 / Math.sqrt(v.s);
        var g = frame('开口行程 mm', '相对量');
        g += curve(function (x) { return clamp(x / 120, 0, 1); }, 10, 120, 0, 1, P, 2);
        g += curve(function (x) { return 1 / (1 + Math.sqrt(x) / 3); }, 10, 120, 0, 1, S, 1.8);
        g += text(X0 + 8, Y0 + 12, '蓝：尺寸覆盖率', P) + text(X0 + 8, Y0 + 26, '绿：定位精度（相对）', S);
        return { svg: g,
          vals: [readout('最大可抓尺寸', fmt(v.s, 0) + ' mm'),
                 readout('物体覆盖率', fmt(cov * 100, 1) + '%'),
                 readout('重复定位精度', fmt(prec, 2) + ' mm')],
          note: '大行程常靠长丝杠或连杆换行程，刚度与重复定位精度随之下降；额定指尖力也要按力臂重算。选型应先统计目标物体尺寸分布，再定行程，而不是直接买最大开口。'
        };
      }
    },

    /* 77 ─ 论文符号密度与阅读负荷（按钮） */
    'notation-density': {
      title: '论文符号密度与阅读负荷',
      hint: '切换阅读范围，看有限时间里新符号数量怎样决定要不要分段回读。',
      controls: [
        { k: 'n', label: '新符号数', min: 5, max: 80, step: 1, val: 20, unit: ' 个' },
        { k: 't', label: '可用时间', min: 5, max: 60, step: 1, val: 10, unit: ' min' }
      ],
      buttons: [{ label: '只看摘要', patch: { n: 6, t: 5 } }, { label: '精读方法', patch: { n: 35, t: 20 } },
                { label: '通读全文', patch: { n: 70, t: 45 } }],
      draw: function (v) {
        var load = v.n / v.t, seg = Math.ceil(load / 1.2);
        var g = frame('可用时间 min', '负荷（符号/分钟）');
        g += curve(function (x) { return v.n / Math.max(5, x); }, 5, 60, 0, 8, P, 2);
        g += line(X0, my(1.2, 0, 8), X1, my(1.2, 0, 8), A, 1.6, '4 3');
        g += text(X0 + 8, Y0 + 12, '蓝：负荷随可用时间下降', P);
        return { svg: g,
          vals: [readout('每分钟新符号', fmt(load, 2)),
                 readout('建议分段数', fmt(seg, 0)),
                 readout('预计回读次数', fmt(Math.ceil(seg / 2), 0))],
          note: '读论文卡住往往不是英语句子看不懂，而是单位时间要同时记住的新符号太多。把 Method 拆成「符号表 → 目标函数 → 算法」三段并各回读一次，比从头顺读一遍有效。'
        };
      }
    },

    /* 78 ─ 推理流水线甘特（动画 + 按钮）—— 与曲线不同的「阶段条」范式 */
    'pipeline-flow': {
      title: '推理流水线的阶段重叠',
      hint: '播放动画加大阶段重叠，看端到端耗时与吞吐为什么不是一回事。',
      controls: [
        { k: 's', label: '阶段数', min: 2, max: 8, step: 1, val: 4, unit: ' 段' },
        { k: 'o', label: '重叠度', min: 0, max: 80, step: 1, val: 30, unit: '%' }
      ],
      anim: { k: 'o', from: 0, to: 80, frames: 40, fps: 16 },
      buttons: [{ label: '完全串行', patch: { o: 0 } }, { label: '部分流水', patch: { o: 40 } },
                { label: '深度重叠', patch: { o: 75 } }],
      draw: function (v) {
        var gap = (CH - 24) / v.s, unit = CW / (v.s * (1 - v.o / 100) + v.o / 100);
        var step = unit * (1 - v.o / 100), g = '', j;
        g += text(X0 + 8, Y0 + 12, '蓝：各阶段执行窗口', P);
        for (j = 0; j < v.s; j++) {
          var y = Y0 + 20 + j * gap;
          g += '<rect x="' + fmt(X0 + j * step, 1) + '" y="' + fmt(y, 1) + '" width="' +
               fmt(Math.min(unit, X1 - X0 - j * step), 1) + '" height="' + fmt(Math.min(14, gap - 4), 1) +
               '" rx="3" fill="' + P + '" opacity="' + fmt(.45 + .5 * j / v.s, 2) + '"/>';
          g += line(X0 + j * step, y, X0 + j * step, y + Math.min(14, gap - 4), A, 1.2);
        }
        var total = v.s * unit * (1 - v.o / 100) + unit * v.o / 100;
        return { svg: g,
          vals: [readout('单请求耗时', fmt(total / CW * 100, 1) + ' 相对'),
                 readout('稳态吞吐', fmt(CW / Math.max(1, step) * (1 - v.o / 200), 2) + ' 相对'),
                 readout('重叠节省', fmt(v.o, 0) + '%')],
          note: '流水重叠让多个请求的不同阶段同时占用不同硬件，吞吐上去了，但单个请求仍要穿过全部阶段，端到端延迟并不会同比例下降。实时控制要盯延迟，吞吐优化只针对批量服务。'
        };
      }
    },

    /* 79 ─ 任务状态机（按钮）—— 节点 + 转移线范式 */
    'state-machine': {
      title: '任务状态机与失败回退',
      hint: '切换重试上限，看成功率上升时期望转移次数怎样被放大。',
      controls: [
        { k: 'p', label: '单步失败率', min: 0, max: 60, step: 1, val: 20, unit: '%' },
        { k: 'r', label: '最大重试', min: 0, max: 5, step: 1, val: 2, unit: ' 次' }
      ],
      buttons: [{ label: '不重试', patch: { r: 0 } }, { label: '标准', patch: { r: 2 } },
                { label: '强恢复', patch: { r: 5 } }],
      draw: function (v) {
        var q = v.p / 100, succ = 1 - Math.pow(q, v.r + 1), steps = (1 - Math.pow(q, v.r + 1)) / Math.max(.05, 1 - q);
        var xs = [X0 + 60, X0 + 200, X0 + 340, X0 + 480, X1 - 50], y = Y0 + 78, g = '', j;
        for (j = 0; j < 4; j++) g += line(xs[j] + 22, y, xs[j + 1] - 22, y, BD, 2);
        g += path([[xs[2] + 22, y - 6], [xs[2] + 90, y - 58], [xs[1] + 40, y - 58], [xs[1], y - 22]], A, 1.8, ' stroke-dasharray="4 3"');
        for (j = 0; j < 5; j++) {
          g += circle(xs[j], y, 20, j === 4 ? S : (j === 1 ? A : P), BG);
          g += dot(xs[j], y, j === 4 ? S : (j === 1 ? A : P), 4);
        }
        var labels = ['规划', '执行', '校验', '回退', '完成'];
        for (j = 0; j < 5; j++) g += text(xs[j], y + 38, labels[j], T3, 'middle', 10);
        return { svg: g,
          vals: [readout('最终成功率', fmt(succ * 100, 1) + '%'),
                 readout('期望转移次数', fmt(steps * 3, 2)),
                 readout('回退开销', fmt(v.r * (1 - succ) * 3, 2))],
          note: '重试把成功率从 1-q 抬到 1-q^(r+1)，但每次回退都要重新规划与重新校验，期望转移次数同步上升。长程任务更该在校验节点前做可恢复检查，而不是靠末端无限重试。'
        };
      }
    },

    /* 80 ─ 双参数敏感度热力网格（动画 + 按钮）—— 网格色块范式 */
    'sensitivity-grid': {
      title: '双参数敏感度热力网格',
      hint: '播放动画横扫参数 A，看高分区里哪个方向一动就掉分。',
      controls: [
        { k: 'a', label: '参数 A', min: 0, max: 100, step: 1, val: 50, unit: '' },
        { k: 'b', label: '参数 B', min: 0, max: 100, step: 1, val: 50, unit: '' }
      ],
      anim: { k: 'a', from: 0, to: 100, frames: 50, fps: 18 },
      buttons: [{ label: '低敏区', patch: { a: 15, b: 20 } }, { label: '拐点', patch: { a: 55, b: 50 } },
                { label: '高敏区', patch: { a: 90, b: 85 } }],
      draw: function (v) {
        var cols = 10, rows = 5, cw = CW / cols, ch = CH / rows, g = '', i, j;
        var score = function (x, y) { return Math.exp(-Math.pow((x - 55) / 32, 2) - Math.pow((y - 48) / 30, 2)); };
        for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
          var s = score((i + .5) / cols * 100, (j + .5) / rows * 100);
          g += '<rect x="' + fmt(X0 + i * cw + 1, 1) + '" y="' + fmt(Y0 + j * ch + 1, 1) +
               '" width="' + fmt(cw - 2, 1) + '" height="' + fmt(ch - 2, 1) +
               '" rx="2" fill="' + (s > .6 ? S : P) + '" opacity="' + fmt(.12 + s * .72, 2) + '"/>';
        }
        var hx = X0 + v.a / 100 * CW, hy = Y0 + v.b / 100 * CH;
        g += circle(hx, hy, 9, A, 'none') + dot(hx, hy, A, 4);
        g += text(X0 + 8, Y0 + 12, '绿：高得分平台 / 蓝：低分', S);
        var cur = score(v.a, v.b), grad = Math.abs(score(v.a + 5, v.b) - cur) + Math.abs(score(v.a, v.b + 5) - cur);
        return { svg: g,
          vals: [readout('当前得分', fmt(cur, 3)), readout('局部敏感度', fmt(grad, 3)),
                 readout('建议步长', fmt(Math.max(1, 20 - grad * 200), 1))],
          note: '热力网格比单变量曲线更能暴露参数交互：同一处高分平台沿 A 很平、沿 B 却很陡。调参要按局部梯度给不同参数不同步长，域随机化范围也应沿低敏方向放宽。'
        };
      }
    },

    /* 81 ─ 方案决策矩阵（按钮）—— 加权打表范式 */
    'decision-matrix': {
      title: '方案决策矩阵：权重一变，首选就变',
      hint: '切换权重，看同一张打分表怎样选出完全不同的方案。',
      controls: [
        { k: 'w', label: '精度权重', min: 0, max: 100, step: 1, val: 50, unit: '%' },
        { k: 'n', label: '候选方案数', min: 2, max: 5, step: 1, val: 4, unit: '' }
      ],
      buttons: [{ label: '偏成本', patch: { w: 15 } }, { label: '均衡', patch: { w: 50 } },
                { label: '偏精度', patch: { w: 90 } }],
      draw: function (v) {
        var rows = Math.round(v.n), rh = (CH - 34) / rows, g = '', i, best = -1, bi = 0, scores = [];
        var dims = [[.9, .3, .8], [.55, .8, .5], [.75, .55, .9], [.35, .95, .6], [.65, .7, .7]];
        for (i = 0; i < rows; i++) {
          var sc = dims[i][0] * v.w / 100 + dims[i][1] * (1 - v.w / 100) + dims[i][2] * .2;
          scores.push(sc); if (sc > best) { best = sc; bi = i; }
          var y = Y0 + 28 + i * rh;
          g += text(X0 + 6, y + rh / 2 + 3, '方案 ' + (i + 1), T3, null, 10);
          for (var j = 0; j < 3; j++) {
            g += '<rect x="' + fmt(X0 + 72 + j * 170, 1) + '" y="' + fmt(y + 3, 1) +
                 '" width="150" height="' + fmt(Math.max(8, rh - 8), 1) + '" rx="3" fill="' +
                 (dims[i][j] > .7 ? S : P) + '" opacity="' + fmt(.18 + dims[i][j] * .6, 2) + '"/>';
          }
        }
        g += text(X0 + 90, Y0 + 14, '精度', T3, null, 10) + text(X0 + 260, Y0 + 14, '成本', T3, null, 10) +
             text(X0 + 430, Y0 + 14, '可维护性', T3, null, 10);
        var sorted = scores.slice().sort(function (a, b) { return b - a; });
        return { svg: g,
          vals: [readout('首选方案', '方案 ' + (bi + 1)), readout('加权总分', fmt(best, 3)),
                 readout('与次选差距', fmt(best - (sorted[1] || 0), 3))],
          note: '同一组打分在不同权重下会换首选；如果首选与次选差距很小，说明结论对权重设定敏感，该先去把难量化的维度（维护成本、部署风险）测准，而不是继续微调权重。'
        };
      }
    },

    /* 82 ─ 误差来源瀑布（按钮）—— 堆叠分解范式 */
    'error-waterfall': {
      title: '误差来源瀑布分解',
      hint: '切换校准强度，看各来源的贡献怎么被逐一压下去。',
      controls: [
        { k: 'n', label: '误差来源数', min: 2, max: 6, step: 1, val: 4, unit: '' },
        { k: 'c', label: '校准强度', min: 0, max: 100, step: 1, val: 40, unit: '%' }
      ],
      buttons: [{ label: '未校准', patch: { c: 0 } }, { label: '部分', patch: { c: 50 } },
                { label: '全链路', patch: { c: 95 } }],
      draw: function (v) {
        var k = Math.round(v.n), base = [.42, .26, .17, .11, .08, .06], g = '', i;
        var parts = [], sum = 0;
        for (i = 0; i < k; i++) { parts.push(base[i] * (1 - v.c / 100 * (i < 2 ? .9 : .5))); sum += parts[i]; }
        var y = Y0 + 16, avail = CH - 34;
        for (i = 0; i < k; i++) {
          var h = parts[i] / Math.max(.01, sum) * avail;
          g += '<rect x="' + (X0 + 90) + '" y="' + fmt(y, 1) + '" width="' + (CW - 180) +
               '" height="' + fmt(Math.max(8, h), 1) + '" rx="2" fill="' + (i < 2 ? P : C) +
               '" opacity="' + fmt(.35 + .5 * parts[i] / Math.max(.01, sum), 2) + '"/>';
          g += text(X0 + 8, y + Math.max(11, h / 2 + 3), '来源 ' + (i + 1), T3, null, 10);
          y += Math.max(8, h) + 2;
        }
        return { svg: g,
          vals: [readout('总误差', fmt(sum, 3)), readout('最大贡献', fmt(parts[0] / Math.max(.01, sum) * 100, 1) + '%'),
                 readout('校准后残余', fmt(sum * (1 - v.c / 200), 3))],
          note: '误差不是一团，是可分解的几段：标定、时延、执行、传感各有自己的量级。先压占比最大的一两块，比平均用力做「全链路优化」有效得多；压不动的那块往往就是模型选错了。'
        };
      }
    },

    /* 83 ─ 数据流带（动画 + 按钮）—— 带状流量范式 */
    'data-sankey': {
      title: '数据流：从采集到可训练资产',
      hint: '播放动画提高质检严格度，看可用轨迹与场景覆盖怎么一起缩水。',
      controls: [
        { k: 'q', label: '质检严格度', min: 0, max: 100, step: 1, val: 40, unit: '%' },
        { k: 'v', label: '原始采集量', min: 100, max: 10000, step: 100, val: 4000, unit: ' 条' }
      ],
      anim: { k: 'q', from: 0, to: 100, frames: 50, fps: 18 },
      buttons: [{ label: '全收', patch: { q: 5 } }, { label: '标准', patch: { q: 45 } },
                { label: '严选', patch: { q: 90 } }],
      draw: function (v) {
        var keep = 1 - v.q / 100 * .85, stages = ['采集', '同步', '质检', '可用'], g = '', i;
        var xs = [X0 + 30, X0 + 210, X0 + 390, X1 - 30], hs = [], j;
        hs.push(CH - 30);
        for (i = 1; i < 4; i++) hs.push((CH - 30) * Math.pow(keep, i / 3));
        for (i = 0; i < 3; i++) {
          var y1 = Y0 + 10, y2 = y1;
          g += '<path d="M' + fmt(xs[i], 1) + ' ' + fmt(y1, 1) +
               ' L' + fmt(xs[i + 1], 1) + ' ' + fmt(y2, 1) +
               ' L' + fmt(xs[i + 1], 1) + ' ' + fmt(y2 + hs[i + 1], 1) +
               ' L' + fmt(xs[i], 1) + ' ' + fmt(y1 + hs[i], 1) + ' Z" fill="' + P +
               '" opacity="' + fmt(.18 + .1 * i, 2) + '"/>';
        }
        for (j = 0; j < 4; j++) {
          g += '<rect x="' + fmt(xs[j] - 4, 1) + '" y="' + (Y0 + 10) + '" width="8" height="' +
               fmt(hs[j], 1) + '" rx="3" fill="' + (j === 3 ? S : P) + '" opacity=".8"/>';
          g += text(xs[j], Y1 + 4, stages[j], T3, 'middle', 10);
        }
        var usable = v.v * keep;
        return { svg: g,
          vals: [readout('可用轨迹', fmt(usable, 0) + ' 条'),
                 readout('过滤损耗', fmt(v.v - usable, 0) + ' 条'),
                 readout('场景覆盖（相对）', fmt(Math.min(100, 30 + usable / v.v * 70), 1) + '%')],
          note: '质检越严，单条轨迹质量越高但总量和场景覆盖同时缩水；数据配比要先看场景覆盖，再看单条质量。闭环里真正该回传的是失败场景，而不是把已有场景再刷一遍。'
        };
      }
    },

    /* 84 ─ 多指标雷达（按钮）—— 折线多边形范式 */
    'radar-metrics': {
      title: '多指标雷达：没有免费的全局最优',
      hint: '切换偏好，看提升一个维度时另两个维度怎样被让出去。',
      controls: [
        { k: 'k', label: '速度偏好', min: 0, max: 100, step: 1, val: 50, unit: '%' },
        { k: 'r', label: '鲁棒性基线', min: 0, max: 100, step: 1, val: 60, unit: '' }
      ],
      buttons: [{ label: '速度优先', patch: { k: 95 } }, { label: '均衡', patch: { k: 50 } },
                { label: '鲁棒优先', patch: { k: 10 } }],
      draw: function (v) {
        var cx = 320, cy = 100, R = 70, N = 5, g = '', i;
        var pt = function (j, f) { var a = -Math.PI / 2 + j * 2 * Math.PI / N;
          return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
        var ring = function (f, col) { var p = [], j; for (j = 0; j < N; j++) p.push(pt(j, f)); p.push(p[0]); return path(p, col, 1.2); };
        g += ring(.33, BD) + ring(.66, BD) + ring(1, BD);
        for (i = 0; i < N; i++) g += line(cx, cy, pt(i, 1)[0], pt(i, 1)[1], BD, 1);
        var vals = [.3 + v.k / 100 * .65, .85 - v.k / 100 * .5, .4 + v.r / 100 * .5,
                    .5 + (100 - v.k) / 100 * .35, .35 + v.r / 100 * .4];
        var poly = [], j;
        for (j = 0; j < N; j++) poly.push(pt(j, clamp(vals[j], .05, 1)));
        g += '<path d="' + poly.map(function (p, t) { return (t ? 'L' : 'M') + fmt(p[0], 1) + ' ' + fmt(p[1], 1); }).join(' ') +
             ' Z" fill="' + P + '" opacity=".24"/>';
        g += path(poly.concat([poly[0]]), P, 2);
        var names = ['速度', '精度', '鲁棒', '成本', '泛化'];
        for (j = 0; j < N; j++) {
          var p = pt(j, 1.24);
          g += text(p[0], p[1] + 3, names[j], T3, 'middle', 10);
        }
        var avg = vals.reduce(function (a, b) { return a + b; }, 0) / N;
        return { svg: g,
          vals: [readout('综合评分', fmt(avg, 3)), readout('最弱维度', names[vals.indexOf(Math.min.apply(null, vals))]),
                 readout('与均衡差', fmt(avg - .6, 3))],
          note: '雷达图适合看权衡而不是看总分：把速度推到极限通常要牺牲精度与鲁棒性。部署选型要按任务定「哪条边不能短」，而不是找面积最大的那个配置。'
        };
      }
    },

    /* 85 ─ 时延分布直方图与 P99（动画 + 按钮）—— 分布柱范式 */
    'queue-histogram': {
      title: '时延直方图：平均值骗得了 P99',
      hint: '播放动画逼近饱和，看长尾柱怎样先于平均值失控。',
      controls: [
        { k: 'u', label: '系统利用率', min: 10, max: 99, step: 1, val: 70, unit: '%' },
        { k: 'n', label: '样本量', min: 100, max: 5000, step: 100, val: 1000, unit: '' }
      ],
      anim: { k: 'u', from: 10, to: 99, frames: 45, fps: 16 },
      buttons: [{ label: '轻载', patch: { u: 30 } }, { label: '常规', patch: { u: 70 } },
                { label: '接近饱和', patch: { u: 96 } }],
      draw: function (v) {
        var bars = 12, bw = CW / bars, g = '', i, tail = v.u / 100;
        for (i = 0; i < bars; i++) {
          var h = Math.exp(-Math.pow((i - 2 - tail * 3) / (1.6 + tail * 4), 2)) +
                  tail * tail * Math.exp(-Math.pow((i - 10) / 1.8, 2)) * 1.3;
          h = clamp(h, 0, 1);
          g += '<rect x="' + fmt(X0 + i * bw + 2, 1) + '" y="' + fmt(Y1 - h * (CH - 20), 1) +
               '" width="' + fmt(bw - 4, 1) + '" height="' + fmt(h * (CH - 20), 1) +
               '" rx="2" fill="' + (i >= 9 ? K : P) + '" opacity="' + fmt(.45 + .5 * h, 2) + '"/>';
        }
        var p99 = mx(.72 + tail * .22, 0, 1);
        g += line(p99, Y0, p99, Y1, A, 2, '4 3');
        g += text(X0 + 8, Y0 + 12, '红：长尾柱 / 橙虚线：P99', K);
        var mean = 8 + tail * 26, p99v = mean * (1 + tail * tail * 3.4);
        return { svg: g,
          vals: [readout('平均时延', fmt(mean, 1) + ' ms'), readout('P99', fmt(p99v, 1) + ' ms'),
                 readout('尾延迟倍率', fmt(p99v / mean, 2) + '×')],
          note: '排队系统接近饱和时平均值几乎不动，长尾柱先长起来，P99 与平均值的倍率迅速拉大。控制回路按平均值设超时一定会在生产环境踩到尾延迟，要按 P99/P999 定期限。'
        };
      }
    },

    /* 86 ─ 评测双层（动画 + 按钮）—— 模型分数与系统分数的串联放大 */
    'eval-two-layer': {
      title: '评测双层：模型分数与系统分数',
      hint: '拖动恢复覆盖率，看同一个模型分数怎样对应两个完全不同的任务成功率。',
      controls: [
        { k: 'p', label: '模型单步成功率', min: 50, max: 99, step: 1, val: 95, unit: ' %' },
        { k: 'r', label: '恢复覆盖率', min: 0, max: 95, step: 1, val: 0, unit: ' %' },
        { k: 'n', label: '任务步数', min: 1, max: 20, step: 1, val: 10, unit: ' 步' }
      ],
      anim: { k: 'r', from: 0, to: 95, frames: 50, fps: 18 },
      buttons: [{ label: '无恢复', patch: { r: 0 } }, { label: '部分恢复', patch: { r: 30 } },
                { label: '强恢复', patch: { r: 80 } }],
      draw: function (v) {
        var p = v.p / 100, r = v.r / 100, n = Math.round(v.n);
        var pe = p + (1 - p) * r;
        var g = frame('任务步数', '成功率');
        g += curve(function (k) { return Math.pow(p, k); }, 1, 20, 0, 1, P, 2);
        g += curve(function (k) { return Math.pow(pe, k); }, 1, 20, 0, 1, S, 2);
        var x = mx(n, 1, 20);
        g += line(x, Y0, x, Y1, A, 1.5, '4 3');
        g += dot(x, my(Math.pow(p, n), 0, 1), P, 4) + dot(x, my(Math.pow(pe, n), 0, 1), S, 4);
        g += text(X0 + 8, Y0 + 12, '下线：无恢复（模型层口径）', P, null, 11) +
             text(X0 + 8, Y0 + 26, '上线：带恢复（系统层口径）', S, null, 11);
        var a = Math.pow(p, n), b = Math.pow(pe, n);
        return { svg: g,
          vals: [readout('模型单步成功率', fmt(p, 3)), readout('有效单步成功率', fmt(pe, 3)),
                 readout('无恢复系统成功率', fmt(a, 3)), readout('带恢复系统成功率', fmt(b, 3))],
          note: r < 0.05
            ? '没有恢复层时，系统成功率约等于模型单步成功率的步数次方：模型 0.95、十步任务只剩约 0.60。模型评测给的是 p，Agent 评测给的是整条长程任务的成功率，两者不是同一件事。'
            : '恢复覆盖率 ' + fmt(r * 100, 0) + '% 把有效单步成功率抬到 ' + fmt(pe, 3) +
              '，十步任务差距被放大到 ' + fmt(b - a, 3) + '。这部分来自记忆、工具与 Harness，模型榜单测不到；系统跑崩时也要先做失败归因，别急着给权重定罪。'
        };
      }
    }
  };

  var IDS = Object.keys(DEFS);

  var OPTS = {};   // uid -> 章节上下文（概念脉络等）
  var LOOPS = {};  // uid -> requestAnimationFrame 句柄
  var SNAP = {};   // uid -> 「设为对照」时记下的读数快照
  var UID = 0;

  function stepHTML(items){return items.map(([name,pos],i)=>'<li><button type="button" data-phase="'+(i+1)+'" aria-pressed="false" onclick="learnLabPhase(this)"><small>0'+(i+1)+'</small><span>'+esc(name)+'</span><b>'+esc(pos)+'</b></button></li>').join('');}
  window.learnLabPhase=function(el){const box=el.closest('.la-lab');box.dataset.phase=el.dataset.phase;redraw(box);};
  const geometry=[['matrix-transform','方格变换',1],['la-combine','向量拼合',1],['la-project','正交投影',7],['la-ellipse','奇异值',12]];
  function studio(modId='linear-algebra',course='线性代数',sections=[]){
    // 从章节的同一份映射派生大纲入口；按真实章序排列，同一个实验只推荐一次。
    const featured=modId==='linear-algebra'?geometry:[], seen=new Set();
    if(modId!=='linear-algebra')sections.forEach((_,i)=>{
      for(const id of (window.LEARN_VIZ_MAP||{})[modId+'/'+i]||[])if(id.startsWith('bench-')&&DEFS[id]&&!seen.has(id)&&featured.length<4){seen.add(id);featured.push([id,DEFS[id].lab,i+1]);}
    });
    if(!featured.length)return '';
    const tabs=featured.map(([id,label],i)=>'<button type="button" data-experiment="'+i+'" aria-pressed="'+(!i)+'" onclick="learnLabSelect(this)">'+esc(label)+'</button>').join('');
    const panels=featured.map(([id,label,n],i)=>'<div class="la-panel" data-panel="'+i+'" data-lab-id="'+id+'"'+(i?' hidden':'')+'>'+(i?'':card(id))+'<a class="la-open" data-spa="1" href="/learn/'+encodeURIComponent(modId)+'/'+n+'">读第 '+n+' 章：'+esc(sections[n-1]?.shortTitle||sections[n-1]?.title||label)+' →</a></div>').join('');
    return '<section class="la-studio" aria-label="'+esc(course)+'图解实验室"><div class="la-studio-head"><div><span class="la-kicker">'+esc(course)+' / 动手看</span><h2>图解实验室</h2></div><div class="la-tabs" role="group" aria-label="选择实验">'+tabs+'</div></div>'+panels+'</section>';
  }
  window.learnLabSelect=function(button){
    const root=button.closest('.la-studio'),i=Number(button.dataset.experiment);if(!root)return;
    root.querySelectorAll('[data-experiment]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    root.querySelectorAll('.la-panel').forEach(el=>{el.hidden=Number(el.dataset.panel)!==i;
      const live=el.querySelector('.learn-viz');if(el.hidden&&live)pauseBox(live);
      else if(!el.hidden&&!live)el.insertAdjacentHTML('afterbegin',card(el.dataset.labId));});
  };
  if(typeof document!=='undefined') document.addEventListener('pointerdown',function(e){
    const h=e.target.closest&&e.target.closest('[data-lab-handle]');if(!h||!e.isPrimary||e.button!==0)return;
    const svg=h.closest('svg'),box=h.closest('.la-lab'),d=DEFS[box.dataset.viz],id=e.pointerId;if(!d.drag)return;
    function move(ev){if(ev.pointerId!==id)return;const ctm=svg.getScreenCTM();if(!ctm)return;const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(ctm.inverse());const vals=d.drag((p.x-LAB_O[0])/d.scale,(LAB_O[1]-p.y)/d.scale);
      for(const [k,v] of Object.entries(vals)){const inp=box.querySelector('input[type="range"][data-k="'+k+'"]');inp.value=clamp(v,+inp.min,+inp.max);}redraw(box);}
    function end(ev){if(ev.pointerId!==id)return;svg.removeEventListener('pointermove',move);svg.removeEventListener('lostpointercapture',end);}
    e.preventDefault();svg.setPointerCapture(id);svg.addEventListener('pointermove',move);svg.addEventListener('lostpointercapture',end);
  });
  function card(id, opts) {
    var d = DEFS[id];
    if (!d) return '<div class="learn-viz lv-missing">交互图解「' + esc(id) + '」尚未注册</div>';
    var uid = 'lv' + (++UID);
    if (opts) OPTS[uid] = opts;
    var init = {}, ctrl = '', i;
    (d.controls || []).forEach(function (c) {
      init[c.k] = c.val;
      // 数值框可直接键入精确值，滑杆负责连续扫；两者共用 data-k，redraw 时互相同步
      ctrl += '<label class="lv-ctrl"><span>' + esc(c.label) +
        ' <span class="lv-num-wrap"><input type="number" class="lv-num" data-k="' + c.k +
        '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + c.val +
        '" onchange="learnVizNumber(this)" aria-label="' + esc(c.label) + '数值">' +
        (c.unit ? '<em>' + esc(c.unit) + '</em>' : '') + '</span></span>' +
        '<input type="range" data-k="' + c.k + '" min="' + c.min + '" max="' + c.max +
        '" step="' + c.step + '" value="' + c.val + '" oninput="learnVizUpdate(this)" aria-label="' +
        esc(c.label) + '"></label>';
    });
    var buttons = d.buttons || (opts && opts.topics ? opts.topics.map(function (t, j) {
      return { label: t.label, patch: { _topic: j } };
    }) : []);
    var acts = '';
    for (i = 0; i < buttons.length; i++) {
      acts += '<button type="button" class="lv-btn" data-i="' + i + '" onclick="learnVizPreset(this)">' +
        esc(buttons[i].label) + '</button>';
    }
    // 每张卡都能记一个「对照点」，再调参数时直接读出变化量；参数复位则回到组件默认值
    acts += '<button type="button" class="lv-btn" data-act="snapshot" onclick="learnVizAction(this)">📌 设为对照</button>' +
            '<button type="button" class="lv-btn" data-act="defaults" onclick="learnVizAction(this)">↺ 参数复位</button>';
    var anim = d.anim, animHtml = '';
    if (anim) {
      const initial=anim.k?frameFor(anim,init[anim.k]):0;
      animHtml = '<div class="lv-anim"><button type="button" class="lv-btn lv-play" data-act="play" ' +
        'onclick="learnVizAction(this)">▶ 播放</button>' +
        '<button type="button" class="lv-btn" data-act="pause" onclick="learnVizAction(this)">⏸ 暂停</button>' +
        '<button type="button" class="lv-btn" data-act="step" onclick="learnVizAction(this)">单步</button>' +
        '<button type="button" class="lv-btn" data-act="reset" onclick="learnVizAction(this)">↺ 重置</button>' +
        '<input type="range" class="lv-timeline" min="0" max="' + (anim.frames || 60) +
        '" step="1" value="'+initial+'" oninput="learnVizAction(this)" data-act="seek" aria-label="动画时间轴"></div>';
    }
    var r;
    try { r = d.draw(init, opts || {}); r.svg = stripUnusedLegendBg(r.svg); }
    catch (e) { r = { svg: '', vals: [], note: '组件初始化失败：' + e.message }; }
    if (d.lab) {
      const legends=d.legend.map(([name,color])=>'<span><i style="--ink:'+color+'"></i>'+esc(name)+'</span>').join('');
      const presets=d.buttons.map((b,j)=>{const on=Object.keys(b.patch).every(k=>init[k]===b.patch[k]);return '<button type="button" class="lv-btn'+(on?' on':'')+'" aria-pressed="'+on+'" data-i="'+j+'" onclick="learnVizPreset(this)">'+esc(b.label)+'</button>';}).join('');
      return '<article class="learn-viz la-lab" data-viz="'+id+'" data-uid="'+uid+'"><header class="la-head"><span class="la-kicker">'+(id.startsWith('bench-')?'交互实验':'几何实验')+' / '+esc(d.lab)+'</span><div class="lv-title">'+esc(d.title)+'</div><p class="lv-hint">'+esc(d.hint)+'</p></header><div class="la-work"><div class="la-board"><div class="la-formula">'+esc(d.formula)+'</div><svg class="lv-svg" viewBox="0 0 '+(d.paired?'418 198':'360 204')+'" role="img" aria-label="'+esc(d.title)+'">'+r.svg+'</svg><div class="la-legend">'+legends+'</div></div><div class="la-desk"><div class="la-subhead">调整参数</div><div class="lv-controls">'+ctrl+'</div><div class="la-subhead">试一组条件</div><div class="lv-actions">'+presets+'</div>'+animHtml+'<div class="la-tools"><button type="button" class="lv-btn" data-act="snapshot" onclick="learnVizAction(this)">记下对照值</button><button type="button" class="lv-btn" data-act="defaults" onclick="learnVizAction(this)">复位</button></div></div></div>'+(r.steps?'<div class="la-stepbar"><span>点一步，单独看 P 怎样移动</span><button class="lv-btn" type="button" aria-pressed="true" data-phase="0" onclick="learnLabPhase(this)">看全过程</button></div><ol class="la-steps" aria-label="跟踪右上角 P">'+stepHTML(r.steps)+'</ol>':'')+'<div class="lv-readouts">'+r.vals.join('')+'</div><div class="lv-diff" hidden></div><p class="lv-note">'+esc(r.note)+'</p><details class="la-quiz"><summary>先猜一猜：'+esc(d.quiz[0])+'</summary><p>'+esc(d.quiz[1])+'</p></details></article>';
    }
    return '<div class="learn-viz" data-viz="' + id + '" data-uid="' + uid + '"' +
      (anim ? ' data-anim="1"' : '') + '>' +
      '<div class="lv-head"><span class="lv-badge">交互图解</span><span class="lv-title">' + esc(d.title) +
      '</span>' + (anim ? '<span class="lv-tag">动画</span>' : '') +
      (buttons.length ? '<span class="lv-tag lv-tag-alt">可切换</span>' : '') + '</div>' +
      '<p class="lv-hint">' + esc(d.hint) + '</p>' +
      '<div class="lv-actions">' + acts + '</div>' +
      (ctrl ? '<div class="lv-controls">' + ctrl + '</div>' : '') +
      animHtml +
      '<svg class="lv-svg" viewBox="0 0 640 200" role="img" aria-label="' + esc(d.title) + '交互图">' + r.svg + '</svg>' +
      '<div class="lv-readouts">' + r.vals.join('') + '</div>' +
      '<div class="lv-diff" hidden></div>' +
      '<p class="lv-note">' + esc(r.note) + '</p>' +
      (opts && opts.section ? '<button type="button" class="lv-jump" onclick="learnVizJump(this)">↳ 对应正文：' +
        esc(String(opts.section).slice(0, 34)) + '</button>' : '') + '</div>';
  }

  function findBox(el) {
    return el && el.closest ? el.closest('.learn-viz') : null;
  }

  // 没有左上角图例的组件不该留一块遮住网格的空白矩形；
  // 有图例时把衬底移到图例文字之前，让曲线不再穿过文字区（frame 里衬底是最早画的）
  function stripUnusedLegendBg(svg) {
    var rect = svg.match(/<rect class="lv-legend-bg"[^>]*\/>/);
    if (!rect) return svg;
    var s = svg.replace(rect[0], '');
    // 只认「左上角、且是多字说明」的图例文字；一位数的行列号 / 两字段名不算
    var re = /<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g, m, legend = null;
    while ((m = re.exec(svg))) {
      if (+m[1] < 260 && +m[2] < 50 && m[3].trim().length >= 3) { legend = m[0]; break; }
    }
    if (!legend) return s;
    var at = s.indexOf(legend);
    return at < 0 ? s : s.slice(0, at) + rect[0] + s.slice(at);
  }

  // 把读数卡解析成 {名称, 原文, 数值}，供「设为对照」做前后差值
  function metrics(box) {
    return [].slice.call(box.querySelectorAll('.lv-metric')).map(function (m) {
      var b = m.querySelector('b'), raw = b ? b.textContent : '';
      return { k: (m.querySelector('span') || {}).textContent || '', raw: raw,
               n: parseFloat(raw.replace(/,/g, '')) };
    });
  }
  function showDiff(box) {
    var el = box.querySelector('.lv-diff');
    if (!el) return;
    var snap = SNAP[box.getAttribute('data-uid')];
    if (!snap) { el.hidden = true; el.textContent = ''; return; }
    var cur = metrics(box), parts = [], i;
    for (i = 0; i < Math.min(snap.length, cur.length); i++) {
      if (snap[i].raw === cur[i].raw) continue;
      var d = (isFinite(snap[i].n) && isFinite(cur[i].n)) ? cur[i].n - snap[i].n : null;
      parts.push(cur[i].k + ' ' + snap[i].raw + ' → ' + cur[i].raw +
                 (d !== null ? '（' + (d > 0 ? '+' : '') + fmt(d, 2) + '）' : ''));
    }
    el.hidden = false;
    el.textContent = parts.length ? '对照变化：' + parts.join('；') : '与对照点相同，再拖一个滑杆试试';
  }

  function redraw(box) {
    if (!box) return;
    var d = DEFS[box.getAttribute('data-viz')];
    if (!d) return;
    var uid = box.getAttribute('data-uid'), v = {}, i;
    var inputs = box.querySelectorAll('.lv-controls input[type="range"]');
    for (i = 0; i < inputs.length; i++) {
      var inp = inputs[i], k = inp.getAttribute('data-k');
      v[k] = +inp.value;
      var num = box.querySelector('.lv-num[data-k="' + k + '"]');
      if (num) num.value = inp.value;
    }
    var tl = box.querySelector('.lv-timeline');
    if (tl) v._t = (+tl.value) / Math.max(1, +tl.max);
    var opts = OPTS[uid] || {};
    if (opts.topics) v._topic = opts.activeTopic || 0;
    if(d.paired) v._phase=Number(box.dataset.phase)||0;
    var r;
    try { r = d.draw(v, opts); r.svg = stripUnusedLegendBg(r.svg); }
    catch (e) { r = { svg: '', vals: [], note: '计算失败：' + e.message }; }
    const steps=box.querySelector('.la-steps'); if(steps && r.steps){steps.querySelectorAll('button').forEach((b,i)=>{b.querySelector('span').textContent=r.steps[i][0];b.querySelector('b').textContent=r.steps[i][1];});box.querySelectorAll('[data-phase]:is(button)').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.phase===(+box.dataset.phase||0))));}
    if(d.lab) box.querySelectorAll('.lv-btn[data-i]').forEach(b=>{const patch=d.buttons[+b.dataset.i].patch, on=Object.keys(patch).every(k=>v[k]===patch[k]);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
    box.querySelector('.lv-svg').innerHTML = r.svg;
    box.querySelector('.lv-readouts').innerHTML = r.vals.join('');
    box.querySelector('.lv-note').textContent = r.note;
    showDiff(box);
  }

  // 卡片挂在哪一节，就能一键回到那一节：让通用图解变成「本章这一段的图解」
  function jump(el) {
    var box = findBox(el);
    if (!box) return;
    var opts = OPTS[box.getAttribute('data-uid')] || {}, sec = opts.section;
    if (!sec) return;
    var md = document.getElementById('secMdBody') || document;
    var heads = [].slice.call(md.querySelectorAll('h2,h3,h4,h5,h6'));
    var key = String(sec).replace(/\s+/g, '').slice(0, 12), t = null, i;
    for (i = 0; i < heads.length; i++) {
      if ((heads[i].textContent || '').replace(/\s+/g, '').indexOf(key) >= 0) { t = heads[i]; break; }
    }
    if (!t) return;
    t.scrollIntoView({ behavior: 'smooth', block: 'center' });
    t.classList.add('lv-sec-flash');
    setTimeout(function () { t.classList.remove('lv-sec-flash'); }, 1400);
  }

  function frameFor(anim,value){return Math.round((anim.frames||60)*clamp((value-anim.from)/(anim.to-anim.from)||0,0,1));}
  function pauseBox(box){
    stopLoop(box.dataset.uid);box.dataset.playing='0';const b=box.querySelector('.lv-play');if(b)b.textContent='▶ 播放';
  }
  function manualRedraw(box){
    if(!box)return;const anim=DEFS[box.dataset.viz]?.anim,tl=box.querySelector('.lv-timeline');
    if(tl&&anim){pauseBox(box);if(anim.k){const inp=box.querySelector('input[type="range"][data-k="'+anim.k+'"]');if(inp)tl.value=frameFor(anim,+inp.value);}}
    redraw(box);
  }
  function update(el) { manualRedraw(findBox(el)); }

  function preset(el) {
    var box = findBox(el);
    if (!box) return;
    var d = DEFS[box.getAttribute('data-viz')];
    if (!d) return;
    var uid = box.getAttribute('data-uid'), opts = OPTS[uid] || {};
    var list = d.buttons || (opts.topics || []).map(function (t, j) {
      return { label: t.label, patch: { _topic: j } };
    });
    var b = list[+el.getAttribute('data-i')];
    if (!b) return;
    if(d.paired)box.dataset.phase='0';
    box.querySelectorAll('.lv-btn[data-i]').forEach(function (x) { x.classList.remove('on'); });
    el.classList.add('on');
    if (b.patch && b.patch._topic !== undefined) opts.activeTopic = b.patch._topic;
    var patch = b.patch || {};
    box.querySelectorAll('.lv-controls input[type="range"]').forEach(function (inp) {
      var k = inp.getAttribute('data-k');
      if (patch[k] !== undefined) inp.value = patch[k];
    });
    manualRedraw(box);
  }

  function stopLoop(uid) {
    if (LOOPS[uid]) { cancelAnimationFrame(LOOPS[uid]); delete LOOPS[uid]; }
  }

  // 有 anim.k 时，时间轴驱动对应滑杆从 from 扫到 to；否则只把 _t 交给 draw 自由绘图
  function applyAnim(box, anim) {
    if (!anim.k) return;
    var tl = box.querySelector('.lv-timeline');
    if (!tl) return;
    var u = (+tl.value) / Math.max(1, +tl.max);
    var inp = box.querySelector('.lv-controls input[type="range"][data-k="' + anim.k + '"]');
    // range 根据自己的 min/step 对齐：小数帧不能被统一取整。
    if (inp) inp.value = Number((anim.from + (anim.to - anim.from) * u).toFixed(10));
  }

  // 数值框里直接键入精确值：夹到滑杆范围内，再走同一个 redraw
  function number(el) {
    var box = findBox(el);
    if (!box) return;
    var k = el.getAttribute('data-k');
    var inp = box.querySelector('.lv-controls input[type="range"][data-k="' + k + '"]');
    if (!inp) return;
    var n = parseFloat(el.value);
    if (!isFinite(n)) { el.value = inp.value; return; }
    inp.value = clamp(n, +inp.min, +inp.max);
    el.value = inp.value;
    manualRedraw(box);
  }

  function action(el) {
    var box = findBox(el);
    if (!box) return;
    var d = DEFS[box.getAttribute('data-viz')], anim = d && d.anim;
    var uid = box.getAttribute('data-uid'), tl = box.querySelector('.lv-timeline');
    var act = el.getAttribute('data-act');
    if (act === 'snapshot') {
      SNAP[uid] = metrics(box);
      box.querySelectorAll('[data-act="snapshot"]').forEach(function (x) { x.classList.add('on'); });
      showDiff(box); return;
    }
    if (act === 'defaults') {
      if(d.paired)box.dataset.phase='0';
      (d.controls || []).forEach(function (c) {
        var inp = box.querySelector('.lv-controls input[type="range"][data-k="' + c.k + '"]');
        if (inp) inp.value = c.val;
      });
      if (tl) tl.value = 0;
      manualRedraw(box); return;
    }
    if (!anim) return;
    if (!tl) return;
    var frames = +tl.max;
    if (act === 'seek') { pauseBox(box); applyAnim(box, anim); redraw(box); return; }
    if (act === 'reset') {
      stopLoop(uid); box.dataset.playing = '0'; tl.value = 0; applyAnim(box, anim);
      var pb = box.querySelector('.lv-play'); if (pb) pb.textContent = '▶ 播放';
      redraw(box); return;
    }
    if (act === 'step') {
      pauseBox(box);
      tl.value = Math.min(frames, (+tl.value) + 1);
      applyAnim(box, anim); redraw(box); return;
    }
    if (act === 'pause') {
      stopLoop(uid); box.dataset.playing = '0';
      var p2 = box.querySelector('.lv-play'); if (p2) p2.textContent = '▶ 播放';
      return;
    }
    if (act === 'play') {
      if (box.dataset.playing === '1') return;
      if (+tl.value >= frames) tl.value = 0;
      box.dataset.playing = '1';
      el.textContent = '⏸ 播放中';
      var last = 0, wait = 1000 / (anim.fps || 20);
      function tick(ts) {
        if (box.dataset.playing !== '1' || !box.isConnected) {
          stopLoop(uid); box.dataset.playing = '0';
          var p3 = box.querySelector('.lv-play'); if (p3) p3.textContent = '▶ 播放';
          return;
        }
        if (ts - last >= wait) {
          last = ts;
          tl.value = Math.min(frames, (+tl.value) + 1);
          applyAnim(box, anim);
          redraw(box);
        }
        if (+tl.value >= frames) {
          stopLoop(uid); box.dataset.playing = '0';
          var p4 = box.querySelector('.lv-play'); if (p4) p4.textContent = '▶ 播放';
          return;
        }
        LOOPS[uid] = requestAnimationFrame(tick);
      }
      LOOPS[uid] = requestAnimationFrame(tick);
    }
  }

  /* 按 learn-viz-map.js 的配置，把卡片插进本章正文的小节之间。
     已有内联 [viz:id] 的章节会自动跳过同 id，避免重复。 */
  function decorate(root, modId, secIdx) {
    if (!root || !window.LEARN_VIZ_MAP) return;
    var list = window.LEARN_VIZ_MAP[modId + '/' + secIdx];
    if (!list || !list.length) return;
    var md = root.querySelector('#secMdBody');
    if (!md) return;
    var heads = [].slice.call(md.querySelectorAll('h2,h3,h4,h5,h6'));
    var place = function (html, frac, target) {
      if(target){target.insertAdjacentHTML('afterend',html);return;}
      if (heads.length) {
        var i = Math.min(heads.length - 1, Math.max(0, Math.round((heads.length - 1) * frac)));
        heads[i].insertAdjacentHTML('afterend', html);
      } else md.insertAdjacentHTML('beforeend', html);
    };
    list.forEach(function (id, j) {
      if (!DEFS[id]) return;
      if (root.querySelector('.learn-viz[data-viz="' + id + '"]')) return;
      var topics = null;
      if (id === 'concept-map') {
        topics = heads.slice(0, 8).map(function (h) {
          var p = h.nextElementSibling, txt = '';
          while (p && !/^H[2-6]$/.test(p.tagName) && !txt) {
            if (p.tagName === 'P') txt = (p.textContent || '').trim().slice(0, 120);
            p = p.nextElementSibling;
          }
          return { label: (h.textContent || '').trim().slice(0, 16), hint: txt };
        });
        if (topics.length < 2) topics = null;
      }
      // 多张卡沿小节序列均匀铺开：1 张放前 1/3，多张按 (j+0.5)/N 分段，避免挤在同一小节
      var frac = list.length === 1 ? 0.35 : (j + 0.5) / list.length;
      var hi = Math.min(heads.length - 1, Math.max(0, Math.round((heads.length - 1) * frac)));
      var opts = {};
      if (topics) opts.topics = topics;
      const matched=DEFS[id].match && heads.find(h=>DEFS[id].match.test(h.textContent)&&!h.closest('.learn-viz, .md-answer'));
      if (heads.length) opts.section = ((matched||heads[hi]).textContent || '').trim().slice(0, 34);
      place(card(id, opts), frac, matched);
    });
    // 本章图解导航：把实际挂上的卡（含正文内联标记）按 DOM 顺序列成一条可跳转的目录
    var cards = [].slice.call(root.querySelectorAll('.learn-viz[data-viz]'));
    if (cards.length < 2) return;
    var animCards = cards.filter(function (b) { return b.querySelector('.lv-timeline'); });
    var bar = document.createElement('div');
    bar.className = 'lv-nav';
    bar.innerHTML = '<span class="lv-nav-label">本章图解 · ' + cards.length + '</span>' + cards.map(function (b, j) {
      var d = DEFS[b.getAttribute('data-viz')];
      return '<button type="button" class="lv-nav-btn" data-j="' + j + '">' +
             esc((d && d.title) || b.getAttribute('data-viz')) + '</button>';
    }).join('') + (animCards.length ? '<button type="button" class="lv-nav-btn lv-tour" data-act="tour">▶ 依次播放 ' +
             animCards.length + ' 段动画</button>' : '');
    bar.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.lv-nav-btn');
      if (!b) return;
      // 章节级导览：按顺序定位每张动画卡、播一小段、暂停，并记下已看过
      if (b.getAttribute('data-act') === 'tour') {
        if (bar.dataset.tour === '1') return;
        bar.dataset.tour = '1'; b.textContent = '⏸ 导览中…';
        (function run(q) {
          if (q >= animCards.length || !bar.isConnected) {
            bar.dataset.tour = '0'; b.textContent = '▶ 依次播放 ' + animCards.length + ' 段动画';
            return;
          }
          var c = animCards[q];
          c.scrollIntoView({ behavior: 'smooth', block: 'center' });
          c.classList.add('lv-flash');
          var play = c.querySelector('.lv-play'); if (play) play.click();
          setTimeout(function () {
            var pause = c.querySelector('[data-act="pause"]'); if (pause) pause.click();
            c.classList.remove('lv-flash');
            var nb = bar.querySelector('.lv-nav-btn[data-j="' + cards.indexOf(c) + '"]');
            if (nb) nb.classList.add('on');
            run(q + 1);
          }, 1400);
        })(0);
        return;
      }
      var t = cards[+b.getAttribute('data-j')];
      if (!t) return;
      b.classList.add('on');
      t.scrollIntoView({ behavior: 'smooth', block: 'center' });
      t.classList.add('lv-flash');
      setTimeout(function () { t.classList.remove('lv-flash'); }, 1400);
    });
    md.insertAdjacentElement('beforebegin', bar);
  }

  window.LEARN_VIZ = { defs: DEFS, ids: IDS, studio: studio, card: card, update: update, action: action,
                       preset: preset, number: number, jump: jump, decorate: decorate, redraw: redraw };
  window.learnVizUpdate = update;
  window.learnVizAction = action;
  window.learnVizPreset = preset;
  window.learnVizNumber = number;
  window.learnVizJump = jump;
})();
