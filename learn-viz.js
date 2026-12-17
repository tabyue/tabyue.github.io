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
    // 左上角图例衬底：曲线常从顶部穿过，半透明卡片底色保证图例文字可读
    s += '<rect x="' + (X0 + 2) + '" y="' + (Y0 + 2) + '" width="216" height="46" rx="4" fill="' +
         CARD + '"/>';
    s += line(X0, Y0, X0, Y1, T3) + line(X0, Y1, X1, Y1, T3);
    if (xlab) s += text(X1, Y1 + 14, xlab, T3, 'end', 10);
    if (ylab) s += text(X0 + 4, Y0 + 10, ylab, T3, null, 10);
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
        g += text(X0 + 8, Y0 + 12, '蓝：策略可读', P, null, 11) +
             text(X0 + 8, Y0 + 26, '紫：辅助分支可读视觉', V, null, 11) +
             text(X0 + 8, Y0 + 40, '策略全程读不到几何 token', T3, null, 11);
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
    }
  };

  var IDS = Object.keys(DEFS);

  function card(id) {
    var d = DEFS[id];
    if (!d) return '<div class="learn-viz lv-missing">交互图解「' + esc(id) + '」尚未注册</div>';
    var init = {}, i, ctrl = '';
    d.controls.forEach(function (c) {
      init[c.k] = c.val;
      ctrl += '<label class="lv-ctrl"><span>' + esc(c.label) + ' <b data-k="' + c.k + '">' +
        fmt(c.val) + esc(c.unit || '') + '</b></span><input type="range" data-k="' + c.k +
        '" data-unit="' + esc(c.unit || '') + '" min="' + c.min + '" max="' + c.max +
        '" step="' + c.step + '" value="' + c.val + '" oninput="learnVizUpdate(this)" aria-label="' +
        esc(c.label) + '"></label>';
    });
    var r;
    try { r = d.draw(init); } catch (e) { r = { svg: '', vals: [], note: '组件初始化失败：' + e.message }; }
    return '<div class="learn-viz" data-viz="' + id + '">' +
      '<div class="lv-head"><span class="lv-badge">交互图解</span><span class="lv-title">' + esc(d.title) + '</span></div>' +
      '<p class="lv-hint">' + esc(d.hint) + '</p>' +
      '<div class="lv-controls">' + ctrl + '</div>' +
      '<svg class="lv-svg" viewBox="0 0 640 200" role="img" aria-label="' + esc(d.title) + '交互图">' + r.svg + '</svg>' +
      '<div class="lv-readouts">' + r.vals.join('') + '</div>' +
      '<p class="lv-note">' + esc(r.note) + '</p></div>';
  }

  function update(el) {
    var box = el.closest ? el.closest('.learn-viz') : null;
    if (!box) return;
    var d = DEFS[box.getAttribute('data-viz')];
    if (!d) return;
    var v = {};
    var inputs = box.querySelectorAll('input[type="range"]');
    for (var i = 0; i < inputs.length; i++) {
      var inp = inputs[i], k = inp.getAttribute('data-k');
      v[k] = +inp.value;
      var b = box.querySelector('b[data-k="' + k + '"]');
      if (b) b.textContent = fmt(v[k]) + (inp.getAttribute('data-unit') || '');
    }
    var r;
    try { r = d.draw(v); } catch (e) { r = { svg: '', vals: [], note: '计算失败：' + e.message }; }
    box.querySelector('.lv-svg').innerHTML = r.svg;
    box.querySelector('.lv-readouts').innerHTML = r.vals.join('');
    box.querySelector('.lv-note').textContent = r.note;
  }

  window.LEARN_VIZ = { defs: DEFS, ids: IDS, card: card, update: update };
  window.learnVizUpdate = update;
})();
