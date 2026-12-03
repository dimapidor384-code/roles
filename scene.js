// scene.js — 3D-сцена на фоне: блок из assets/grass_block.obj, камера и «полёты» между страницами.
// Подключается в index.html после config.js. Снаружи нужны только Scene.go(id) и Scene.atlas.
(() => {
  const MODEL = 'assets/grass_block.obj', TEXTURE = 'assets/grass_block_texture.png';

  /* ---------- .obj: чтение + триангуляция многоугольных граней ---------- */
  const EPS = 1e-9;
  function tri(f) {
    const n = f.length; if (n < 3) return [];
    if (n === 3) return [f];
    const nn = f[0].n.map(Math.abs), a = nn.indexOf(Math.max(...nn)), i = (a + 1) % 3, j = (a + 2) % 3;
    const q = f.map(p => [p.v[i], p.v[j]]);
    const cr = (A, B, C) => (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    const same = (p, r) => Math.abs(p[0] - r[0]) < EPS && Math.abs(p[1] - r[1]) < EPS;
    const inside = (p, A, B, C) => !(same(p, A) || same(p, B) || same(p, C)) && cr(A, B, p) > -EPS && cr(B, C, p) > -EPS && cr(C, A, p) > -EPS;
    let area = 0; q.forEach((p, k) => { const r = q[(k + 1) % n]; area += p[0] * r[1] - r[0] * p[1]; });
    const idx = f.map((_, k) => k); if (area < 0) idx.reverse();
    const out = [];
    while (idx.length > 3) {   // «отрезание ушей»
      let k = 0, found = false;
      for (; k < idx.length; k++) {
        const A = idx[(k + idx.length - 1) % idx.length], B = idx[k], C = idx[(k + 1) % idx.length], c = cr(q[A], q[B], q[C]);
        if (c < -EPS) continue;
        if (c > EPS && idx.some(m => m !== A && m !== B && m !== C && inside(q[m], q[A], q[B], q[C]))) continue;
        if (c > EPS) out.push([f[A], f[B], f[C]]);
        found = true; break;
      }
      if (!found) { k = 0; out.push([f[idx[idx.length - 1]], f[idx[0]], f[idx[1]]]); }
      idx.splice(k, 1);
    }
    if (cr(q[idx[0]], q[idx[1]], q[idx[2]]) > EPS) out.push([f[idx[0]], f[idx[1]], f[idx[2]]]);
    return out;
  }
  function parseOBJ(txt) {   // -> Float32Array: на вершину 8 чисел (позиция 3, uv 2, нормаль 3)
    const V = [], T = [], N = [], out = [];
    for (const ln of txt.split('\n')) {
      const p = ln.trim().split(/\s+/), k = p[0];
      if (k === 'v') V.push(p.slice(1, 4).map(Number));
      else if (k === 'vt') T.push(p.slice(1, 3).map(Number));
      else if (k === 'vn') N.push(p.slice(1, 4).map(Number));
      else if (k === 'f') {
        const f = p.slice(1).map(s => { const a = s.split('/'); return { v: V[+a[0] - 1], t: T[+a[1] - 1] || [0, 0], n: N[+a[2] - 1] || [0, 1, 0] }; });
        tri(f).forEach(t => t.forEach(q => out.push(...q.v, ...q.t, ...q.n)));
      }
    }
    return new Float32Array(out);
  }
  if (typeof document === 'undefined') { module.exports = { parseOBJ }; return; }

  /* ---------- позы камеры: где в кадре блок на каждой странице ----------
     bx, by — положение блока на экране (-1..1; x вправо, y вверх), d — расстояние до камеры,
     yaw / pitch / roll — ракурс камеры, blur — размытие (px), dim — яркость, gray — обесцвечивание,
     glow — свечение, amber — цвет свечения (0 зелёный … 1 янтарный), a — прозрачность.
     Хочешь по-другому расставить блок — меняй числа здесь. */
  const P = o => Object.assign({ bx: 0, by: 0, d: 7.4, yaw: 0, pitch: .45, roll: 0, blur: 0, dim: 1, gray: 0, glow: 1, amber: 0, a: 1 }, o);
  const POSES = {
    welcome: P({ by: .2, d: 8.2, yaw: -.6, pitch: .5 }),
    city:    P({ bx: .6, by: .72, d: 4.6, yaw: -1.5, pitch: .38, roll: -.14, blur: 6, dim: .9 }),
    nick:    P({ bx: -.72, by: -.2, d: 4.4, yaw: .5, pitch: .3, roll: .12, blur: 8, dim: .85 }),
    nope:    P({ bx: -.45, by: -.86, d: 5.8, yaw: 1.3, pitch: -.45, roll: .5, blur: 6, dim: .6, gray: .6 }),
    roles:   P({ bx: .6, by: -.8, d: 4.6, yaw: -2.3, pitch: .55, roll: -.1, blur: 7, dim: .85 }),
    profile: P({ bx: -.62, by: .8, d: 5, yaw: 2.5, pitch: .35, roll: .12, blur: 9, dim: .85 }),
    admin:   P({ bx: .85, by: .92, d: 6.4, yaw: -.8, pitch: .4, blur: 11, dim: .6, glow: .6 }),
    banned:  P({ by: .1, d: 9, yaw: -.6, blur: 8, dim: .35, gray: .9, glow: .2 }),
    closed:  P({ by: .2, d: 8.2, yaw: -.5, dim: .8, gray: .65, amber: 1 })
  };
  const INTRO = P({ d: 15, yaw: -3.4, pitch: 1.2, roll: .6, blur: 14, a: 0, glow: 0 });

  const atlas = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = TEXTURE; });
  atlas.catch(() => {});
  window.Scene = { atlas, go: () => ({ dx: .4, dy: 0 }) };   // заглушка: если WebGL нет, страницы просто плавно меняются

  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;z-index:0;pointer-events:none';
  document.body.prepend(cv);
  const dpr0 = Math.min(devicePixelRatio || 1, 2);
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: dpr0 < 2 });
  if (!gl) return;

  /* ---------- математика ---------- */
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const lerpPose = (a, b, k) => { const o = {}; for (const key in b) o[key] = a[key] + (b[key] - a[key]) * k; return o; };

  /* ---------- шейдеры ---------- */
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); });
    gl.linkProgram(p); return p;
  };
  const U = (p, n) => gl.getUniformLocation(p, n);
  const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const attrs = (p, b, list, stride) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    return list.map(([n, size, off]) => { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, off * 4); return l; });
  };
  const PB = prog(   // блок: текстура + простое освещение
    'attribute vec3 p,n;attribute vec2 t;uniform mat4 M;uniform mat3 R;varying vec3 vn;varying vec2 vt;void main(){vn=R*n;vt=t;gl_Position=M*vec4(p,1.);}',
    'precision mediump float;varying vec3 vn;varying vec2 vt;uniform sampler2D tx;uniform vec3 L,k;void main(){vec3 n=normalize(vn);vec3 c=texture2D(tx,vt).rgb*(.55+.45*max(dot(n,L),0.)+.08*n.y);c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),k.x)*k.y;gl_FragColor=vec4(c*k.z,k.z);}');
  const PG = prog(   // мягкое свечение за блоком
    'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}',
    'precision mediump float;uniform vec2 c;uniform vec2 g;uniform vec3 col;void main(){float d=length(gl_FragCoord.xy-c)/g.x;float a=g.y*exp(-d*d*2.2);gl_FragColor=vec4(col*a,a);}');
  const PP = prog(   // пиксельные «пылинки» в пространстве — дают параллакс при полёте камеры
    'attribute vec4 q;uniform mat4 VP;uniform float F,tm,al;varying float v;void main(){vec3 p=q.xyz;p.y=mod(p.y+tm*(.05+.1*q.w)+5.,10.)-5.;vec4 c=VP*vec4(p,1.);gl_Position=c;gl_PointSize=min(48.,(.03+.07*q.w)*F/max(c.w,.1));v=al*(.3+.7*fract(q.w*13.))*(.6+.4*sin(tm*1.5+q.w*40.))*smoothstep(.8,2.5,c.w);}',
    'precision mediump float;varying float v;uniform vec3 col;void main(){gl_FragColor=vec4(col*v,v);}');
  const bq = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  let rs = 7; const rnd = () => (rs = rs * 16807 % 2147483647) / 2147483647;
  const NP = 80, bp = buf(new Float32Array(Array.from({ length: NP * 4 }, (_, i) => i % 4 === 3 ? rnd() : (i % 4 === 1 ? (rnd() - .5) * 10 : (rnd() - .5) * 16))));

  /* ---------- модель ---------- */
  let bm = null, mesh = 0, loadedAt = 0;
  Promise.all([fetch(MODEL).then(r => r.text()), atlas]).then(([txt, img]) => {
    const d = parseOBJ(txt); bm = buf(d); mesh = d.length / 8;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    loadedAt = performance.now();
  }).catch(() => {});

  /* ---------- размеры холста ---------- */
  const M = 48;   // запас холста за краями экрана, чтобы размытие не светлело у границ
  let W = 0, H = 0, Hmax = 0, lastW = 0, focal = 1, dpr = dpr0;
  const FOV = 36 * Math.PI / 180;
  function resize() {
    W = innerWidth; if (W !== lastW) { lastW = W; Hmax = 0; }
    H = Hmax = Math.max(Hmax, innerHeight);   // клавиатура не должна сжимать сцену
    dpr = Math.min(devicePixelRatio || 1, 2);
    Object.assign(cv.style, { left: -M + 'px', top: -M + 'px', width: W + 2 * M + 'px', height: H + 2 * M + 'px' });
    cv.width = Math.round((W + 2 * M) * dpr); cv.height = Math.round((H + 2 * M) * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
    focal = Math.min(H, W * 2) / (2 * Math.tan(FOV / 2));
  }
  addEventListener('resize', resize); resize();

  /* ---------- камера и переходы ---------- */
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = Object.assign({}, INTRO), from = cur, target = null, tA = 0, dur = 1300, kick = 0, peak = 0, first = true;
  function go(id) {
    const to = Object.assign({}, POSES[id] || POSES.welcome), sp = document.querySelector('#' + id + ' [data-spot]');
    if (sp) { to.bx = (sp.offsetLeft + sp.offsetWidth / 2) / W * 2 - 1; to.by = 1 - (sp.offsetTop + sp.offsetHeight / 2) / H * 2; }
    const dx = to.bx - cur.bx, dy = to.by - cur.by;
    from = Object.assign({}, cur); target = to; tA = performance.now();
    dur = RM ? 1 : first ? 2000 : 1300; first = false;
    kick = clamp((to.yaw - from.yaw) * .05, -.25, .25); peak = clamp(Math.hypot(dx * 1.3, dy * .9) * 6, 3, 9);
    return { dx: (dx < 0 ? -1 : 1) * clamp(Math.abs(dx) / 1.1, .3, 1), dy: clamp(dy / 1.6, -1, 1) };
  }
  window.Scene.go = go;

  /* вращение блока пальцем на элементах с атрибутом data-drag */
  const dg = { on: false, x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0 };
  addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-drag]')) { dg.on = true; dg.x = e.clientX; dg.y = e.clientY; } });
  addEventListener('pointermove', e => { if (!dg.on) return; dg.vy = (e.clientX - dg.x) * .012; dg.vx = (e.clientY - dg.y) * .012; dg.ry += dg.vy; dg.rx += dg.vx; dg.x = e.clientX; dg.y = e.clientY; });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { dg.on = false; }));

  const GREEN = [.43, .86, .27], AMBER = [1, .72, .3];
  let spin = 0, last = performance.now(), curBlur = -1;
  (function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    const p = target ? clamp((now - tA) / dur, 0, 1) : 1, s = Math.sin(Math.PI * p);
    if (target) { cur = lerpPose(from, target, ease(p)); if (p === 1) target = null; }
    const o = Object.assign({}, cur);
    if (!RM) { o.d *= 1 + .32 * s; o.roll += kick * s; o.blur += peak * s; }
    spin += dt * (.35 + 1.3 * s);
    if (!dg.on) { dg.ry += dg.vy; dg.rx += dg.vx; dg.vx *= .94; dg.vy *= .94; dg.rx -= dg.rx * .04; }
    const by = o.by + .012 * Math.sin(t * 1.1), pitch = o.pitch + .03 * Math.sin(t * .8);
    const b = Math.round(o.blur * 2) / 2;
    if (b !== curBlur) { curBlur = b; cv.style.filter = b > 0 ? 'blur(' + b + 'px)' : 'none'; }

    const n = .1, f = 60, pm = [2 * focal / (W + 2 * M), 0, 0, 0, 0, 2 * focal / (H + 2 * M), 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
    const V = mul(move(o.bx * W / 2 * o.d / focal, by * H / 2 * o.d / focal, 0), mul(move(0, 0, -o.d), mul(rotZ(o.roll), mul(rotX(pitch), rotY(o.yaw)))));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.disable(gl.DEPTH_TEST);   // свечение
    gl.useProgram(PG);
    const la = attrs(PG, bq, [['a', 2, 0]], 2), c = GREEN.map((g, i) => g + (AMBER[i] - g) * o.amber);
    gl.uniform2f(U(PG, 'c'), (o.bx * W / 2 + W / 2 + M) * dpr, (by * H / 2 + H / 2 + M) * dpr);
    gl.uniform2f(U(PG, 'g'), focal * 1.05 / o.d * dpr, .26 * o.glow * o.a);
    gl.uniform3fv(U(PG, 'col'), c);
    gl.drawArrays(gl.TRIANGLES, 0, 3); la.forEach(l => gl.disableVertexAttribArray(l));

    gl.enable(gl.DEPTH_TEST);   // блок
    if (mesh) {
      const mv = mul(V, mul(rotX(dg.rx), rotY(spin + dg.ry)));
      gl.useProgram(PB);
      const lb = attrs(PB, bm, [['p', 3, 0], ['t', 2, 3], ['n', 3, 5]], 8);
      gl.uniformMatrix4fv(U(PB, 'M'), false, mul(pm, mv));
      gl.uniformMatrix3fv(U(PB, 'R'), false, [mv[0], mv[1], mv[2], mv[4], mv[5], mv[6], mv[8], mv[9], mv[10]]);
      gl.uniform3f(U(PB, 'L'), -.349, .648, .678);
      gl.uniform3f(U(PB, 'k'), o.gray, o.dim, o.a * clamp((now - loadedAt) / 700, 0, 1));
      gl.drawArrays(gl.TRIANGLES, 0, mesh); lb.forEach(l => gl.disableVertexAttribArray(l));
    }

    gl.depthMask(false);   // пылинки
    gl.useProgram(PP);
    const lp = attrs(PP, bp, [['q', 4, 0]], 4);
    gl.uniformMatrix4fv(U(PP, 'VP'), false, mul(pm, V));
    gl.uniform1f(U(PP, 'F'), focal * dpr); gl.uniform1f(U(PP, 'tm'), t); gl.uniform1f(U(PP, 'al'), .9 * o.a);
    gl.uniform3fv(U(PP, 'col'), c.map(x => x * .6 + .4));
    gl.drawArrays(gl.POINTS, 0, NP); lp.forEach(l => gl.disableVertexAttribArray(l));
    gl.depthMask(true);
  })(last);
})();
