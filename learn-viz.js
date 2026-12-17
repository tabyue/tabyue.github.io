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

  var DEFS = {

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
      title: '2D 线性变换与行列式',
      hint: '切换旋转、缩放、剪切，看单位方格怎么变形、面积为什么只由 det 决定。',
      controls: [
        { k: 'r', label: '旋转', min: 0, max: 180, step: 1, val: 20, unit: '°' },
        { k: 's', label: '横向缩放 ×10', min: 2, max: 20, step: 1, val: 12, unit: '' },
        { k: 'h', label: '剪切 ×10', min: -10, max: 10, step: 1, val: 0, unit: '' }
      ],
      buttons: [{ label: '单位阵', patch: { r: 0, s: 10, h: 0 } },
                { label: '纯旋转', patch: { r: 45, s: 10, h: 0 } },
                { label: '强剪切', patch: { r: 0, s: 10, h: 8 } }],
      draw: function (v) {
        var a = v.r * Math.PI / 180, sx = v.s / 10, sh = v.h / 10;
        var c = Math.cos(a), sn = Math.sin(a), cx = 300, cy = 100, R = 52;
        var M = [sx * c + sh * sn, -sx * sn + sh * c, sn, c];
        var T = function (x, y) { return [cx + R * (M[0] * x + M[1] * y), cy - R * (M[2] * x + M[3] * y)]; };
        var g = frame(null, '变换后的基与单位方格');
        g += line(cx - 120, cy, cx + 160, cy, BD) + line(cx, cy - 90, cx, cy + 90, BD);
        var o = [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (p) { return T(p[0], p[1]); });
        g += path([[cx, cy], [cx + R, cy], [cx + R, cy - R], [cx, cy - R], [cx, cy]], T3, 1.2, ' stroke-dasharray="4 4"');
        g += '<polygon points="' + o.map(function (p) { return fmt(p[0], 1) + ',' + fmt(p[1], 1); }).join(' ') +
             '" fill="' + P + '" fill-opacity=".25" stroke="' + P + '" stroke-width="2"/>';
        var e1 = T(1, 0), e2 = T(0, 1);
        g += line(cx, cy, e1[0], e1[1], A, 2.4) + dot(e1[0], e1[1], A, 4);
        g += line(cx, cy, e2[0], e2[1], S, 2.4) + dot(e2[0], e2[1], S, 4);
        g += text(X0 + 8, Y0 + 12, '橙：变换后 e₁', A) + text(X0 + 8, Y0 + 26, '绿：变换后 e₂', S);
        var det = sx;
        return { svg: g,
          vals: [readout('det A', fmt(det, 2)), readout('面积倍率', fmt(Math.abs(det), 2)),
                 readout('近奇异', det < 0.35 ? '是' : '否')],
          note: det < 0.35
            ? '行列式接近 0：某个方向被压扁，逆变换会把该方向的误差放大约 ' + fmt(1 / Math.max(0.05, det), 1) + ' 倍，标定与求逆都会不稳。'
            : '剪切改变基向量夹角但不改变面积（det 只由缩放项给出）；旋转保持长度和角度，是刚体变换的原型。'
        };
      }
    },

    /* 17 ─ 特征值：幂迭代收敛（动画） */
    'eigen': {
      title: '谱间隙决定收敛速度',
      hint: '播放动画看幂迭代怎样把任意初始向量转向主特征方向。',
      controls: [
        { k: 'q', label: 'λ₂/λ₁ ×100', min: 10, max: 95, step: 1, val: 60, unit: '' },
        { k: 'n', label: '迭代步数', min: 1, max: 40, step: 1, val: 1, unit: ' 步' }
      ],
      anim: { k: 'n', from: 1, to: 40, frames: 40, fps: 15 },
      buttons: [{ label: '谱间隙大', patch: { q: 20 } }, { label: '谱间隙小', patch: { q: 95 } }],
      draw: function (v) {
        var q = v.q / 100, n = Math.max(1, v.n), cx = 190, cy = 100, R = 62;
        var ang = (Math.PI / 2) * (1 - Math.pow(q, n)) + 0.02;
        var g = frame('迭代步数 k', '方向误差 (λ₂/λ₁)ᵏ');
        g += curve(function (k) { return Math.pow(q, k); }, 0, 40, 0, 1, T3, 1.6);
        g += line(mx(n, 0, 40), Y0, mx(n, 0, 40), Y1, A, 1, '4 3');
        var bx = cx + R * Math.cos(ang), by = cy - R * Math.sin(ang);
        g += line(cx - 90, cy, cx + 90, cy, BD) + line(cx, cy - 80, cx, cy + 80, BD);
        g += line(cx, cy, cx + R, cy, P, 2.4) + text(cx + R + 4, cy - 6, '主方向', P);
        g += line(cx, cy, bx, by, A, 2.4) + dot(bx, by, A, 4) + text(X0 + 8, Y0 + 12, '橙：当前迭代向量', A);
        return { svg: g,
          vals: [readout('方向误差', fmt(Math.pow(q, n), 4)), readout('谱间隙', fmt(1 - q, 2)),
                 readout('迭代步数', n)],
          note: '收敛率只由 λ₂/λ₁ 决定：比值越接近 1，谱间隙越小，需要的迭代步数按 1/(1−λ₂/λ₁) 增长。这也是预训练表征里各向同性约束的意义。'
        };
      }
    },

    /* 18 ─ SVD 低秩近似（按钮） */
    'svd': {
      title: '低秩近似保住了多少能量',
      hint: '切到不同秩，看奇异值能量和参数量之间的取舍。',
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
                 readout('参数量比', fmt(r / 8 * 100, 1) + '%'), readout('秩', r)],
          note: '奇异值衰减快时，前几个秩就吃掉大部分 Frobenius 能量；这就是 LoRA / 低秩适配能省参数的原因。衰减慢（各向同性）时低秩近似会直接损失信息。'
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
          vals: [readout('相对计算量', m ? fmt(L / 400, 2) : fmt(L * L / 160000 * 4, 2)),
                 readout('缓存显存（相对）', fmt(L / 400, 2)), readout('chunk', v.c + ' 动作')],
          note: 'KV Cache 把每步的 O(t²) 前缀重算换成 O(t) 的追加计算，代价是缓存随序列长度线性占显存。动作 chunk 则把「每步一次推理」摊成「每 c 步一次」，但会引入开环执行的漂移。'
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
      controls: [{ k: 'p', label: 'P(正类)', min: 1, max: 99, step: 1, val: 50, unit: '%' }],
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
    }
  };

  var IDS = Object.keys(DEFS);

  var OPTS = {};   // uid -> 章节上下文（概念脉络等）
  var LOOPS = {};  // uid -> requestAnimationFrame 句柄
  var UID = 0;

  function card(id, opts) {
    var d = DEFS[id];
    if (!d) return '<div class="learn-viz lv-missing">交互图解「' + esc(id) + '」尚未注册</div>';
    var uid = 'lv' + (++UID);
    if (opts) OPTS[uid] = opts;
    var init = {}, ctrl = '', i;
    (d.controls || []).forEach(function (c) {
      init[c.k] = c.val;
      ctrl += '<label class="lv-ctrl"><span>' + esc(c.label) + ' <b data-k="' + c.k + '">' +
        fmt(c.val) + esc(c.unit || '') + '</b></span><input type="range" data-k="' + c.k +
        '" data-unit="' + esc(c.unit || '') + '" min="' + c.min + '" max="' + c.max +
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
    var anim = d.anim, animHtml = '';
    if (anim) {
      animHtml = '<div class="lv-anim"><button type="button" class="lv-btn lv-play" data-act="play" ' +
        'onclick="learnVizAction(this)">▶ 播放</button>' +
        '<button type="button" class="lv-btn" data-act="pause" onclick="learnVizAction(this)">⏸ 暂停</button>' +
        '<button type="button" class="lv-btn" data-act="step" onclick="learnVizAction(this)">单步</button>' +
        '<button type="button" class="lv-btn" data-act="reset" onclick="learnVizAction(this)">↺ 重置</button>' +
        '<input type="range" class="lv-timeline" min="0" max="' + (anim.frames || 60) +
        '" step="1" value="0" oninput="learnVizAction(this)" data-act="seek" aria-label="动画时间轴"></div>';
    }
    var r;
    try { r = d.draw(init, opts || {}); r.svg = stripUnusedLegendBg(r.svg); }
    catch (e) { r = { svg: '', vals: [], note: '组件初始化失败：' + e.message }; }
    return '<div class="learn-viz" data-viz="' + id + '" data-uid="' + uid + '"' +
      (anim ? ' data-anim="1"' : '') + '>' +
      '<div class="lv-head"><span class="lv-badge">交互图解</span><span class="lv-title">' + esc(d.title) +
      '</span>' + (anim ? '<span class="lv-tag">动画</span>' : '') +
      (buttons.length ? '<span class="lv-tag lv-tag-alt">可切换</span>' : '') + '</div>' +
      '<p class="lv-hint">' + esc(d.hint) + '</p>' +
      (acts ? '<div class="lv-actions">' + acts + '</div>' : '') +
      (ctrl ? '<div class="lv-controls">' + ctrl + '</div>' : '') +
      animHtml +
      '<svg class="lv-svg" viewBox="0 0 640 200" role="img" aria-label="' + esc(d.title) + '交互图">' + r.svg + '</svg>' +
      '<div class="lv-readouts">' + r.vals.join('') + '</div>' +
      '<p class="lv-note">' + esc(r.note) + '</p></div>';
  }

  function findBox(el) {
    return el && el.closest ? el.closest('.learn-viz') : null;
  }

  // 没有左上角图例的组件不该留一块遮住网格的空白矩形
  function stripUnusedLegendBg(svg) {
    if (svg.indexOf('lv-legend-bg') < 0) return svg;
    // 只认「左上角、且是多字说明」的图例文字；一位数的行列号 / 两字段名不算
    var re = /<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g, m, has = false;
    while ((m = re.exec(svg))) {
      if (+m[1] < 260 && +m[2] < 50 && m[3].trim().length >= 3) { has = true; break; }
    }
    return has ? svg : svg.replace(/<rect class="lv-legend-bg"[^>]*\/>/, '');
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
      var b = box.querySelector('b[data-k="' + k + '"]');
      if (b) b.textContent = fmt(v[k]) + (inp.getAttribute('data-unit') || '');
    }
    var tl = box.querySelector('.lv-timeline');
    if (tl) v._t = (+tl.value) / Math.max(1, +tl.max);
    var opts = OPTS[uid] || {};
    if (opts.topics) v._topic = opts.activeTopic || 0;
    var r;
    try { r = d.draw(v, opts); r.svg = stripUnusedLegendBg(r.svg); }
    catch (e) { r = { svg: '', vals: [], note: '计算失败：' + e.message }; }
    box.querySelector('.lv-svg').innerHTML = r.svg;
    box.querySelector('.lv-readouts').innerHTML = r.vals.join('');
    box.querySelector('.lv-note').textContent = r.note;
  }

  function update(el) { redraw(findBox(el)); }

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
    box.querySelectorAll('.lv-btn[data-i]').forEach(function (x) { x.classList.remove('on'); });
    el.classList.add('on');
    if (b.patch && b.patch._topic !== undefined) opts.activeTopic = b.patch._topic;
    var patch = b.patch || {};
    box.querySelectorAll('.lv-controls input[type="range"]').forEach(function (inp) {
      var k = inp.getAttribute('data-k');
      if (patch[k] !== undefined) inp.value = patch[k];
    });
    redraw(box);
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
    var inp = box.querySelector('.lv-controls input[data-k="' + anim.k + '"]');
    if (inp) inp.value = Math.round(anim.from + (anim.to - anim.from) * u);
  }

  function action(el) {
    var box = findBox(el);
    if (!box) return;
    var d = DEFS[box.getAttribute('data-viz')], anim = d && d.anim;
    if (!anim) return;
    var uid = box.getAttribute('data-uid'), tl = box.querySelector('.lv-timeline');
    if (!tl) return;
    var act = el.getAttribute('data-act'), frames = +tl.max;
    if (act === 'seek') { applyAnim(box, anim); redraw(box); return; }
    if (act === 'reset') {
      stopLoop(uid); box.dataset.playing = '0'; tl.value = 0; applyAnim(box, anim);
      var pb = box.querySelector('.lv-play'); if (pb) pb.textContent = '▶ 播放';
      redraw(box); return;
    }
    if (act === 'step') {
      stopLoop(uid); box.dataset.playing = '0';
      tl.value = Math.min(frames, (+tl.value) + Math.max(1, Math.round(frames / 20)));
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
    var place = function (html, frac) {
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
      place(card(id, topics ? { topics: topics } : null),
            list.length === 1 ? 0.35 : (j === 0 ? 0.3 : 0.75));
    });
  }

  window.LEARN_VIZ = { defs: DEFS, ids: IDS, card: card, update: update,
                       action: action, preset: preset, decorate: decorate, redraw: redraw };
  window.learnVizUpdate = update;
  window.learnVizAction = action;
  window.learnVizPreset = preset;
})();
