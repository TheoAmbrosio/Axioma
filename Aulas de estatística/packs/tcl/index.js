// Pacote local do Delta para as aulas de LGN e TCL do Axioma.
// Tags (o compilador renomeia <x> para <delta-x>):
//   <tcl-sim dist="dado|u|bern|exp" n="1" escolher="true">   somas padronizadas virando normal
//   <lgn-sim dist="dado">                                     médias acumuladas, faixas do TCL e de Chebyshev
//   <normal-sim k="1">                                        área sob a normal e z·φ(z)
//   <dobro-sim>                                               X+Y contra 2X para dois dados
//   <mgf-sim>                                                 função geradora da soma padronizada de dados
//   <pesquisa-sim p="0.52">                                   100 pesquisas e suas margens de erro
//   <binom-area lugares="180" p="0.92" vendidas="190">        overbooking: binomial exata contra a normal
// Sem rede e sem globais além dos elementos.
(() => {
  const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  const Phi = (z) => {
    const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
    return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
  };
  const fmt = (x, d = 2) => x.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (x, d = 1) => fmt(100 * x, d) + "%";
  const E = (t, a = {}, x = "") => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(" ")}>${x}</${t}>`;
  const RED = "var(--tx-curve)", BAR = "var(--tx-bar)";
  const LF = [0];
  const logf = (n) => { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; };

  function axes(W, H, m, x0, x1, y0, y1, xt, yt, xl, yl) {
    const X = (x) => m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r);
    const Y = (y) => H - m.b - (y - y0) / (y1 - y0) * (H - m.t - m.b);
    let g = E("line", { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, stroke: "currentColor", "stroke-opacity": 0.35 });
    xt.forEach((t) => (g += E("text", { x: X(t), y: H - m.b + 22, "text-anchor": "middle" }, xl ? xl(t) : fmt(t, 0))));
    yt.forEach((t) => (g += E("line", { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), stroke: "currentColor", "stroke-opacity": 0.08 }) +
      E("text", { x: m.l - 8, y: Y(t) + 5, "text-anchor": "end" }, yl ? yl(t) : fmt(t, t % 1 ? 1 : 0))));
    return { X, Y, g };
  }
  const path = (pts) => "M" + pts.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join("L");

  // Monta o cartão: título, gráfico à esquerda e controles à direita.
  function shell(el, title, controls) {
    el.innerHTML = `<div class="widget tx">` +
      `<div class="tx-grid"><div class="tx-fig"><svg role="img" aria-label="${title}"></svg></div><div class="tx-ctl">${controls}</div></div></div>`;
    const q = (s) => el.querySelector(s);
    // Depois de usar um controle, devolve o foco à apresentação: o passador volta a mudar de slide.
    el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setTimeout(() => b.blur(), 0); });
    el.addEventListener("change", (e) => { if (e.target.matches("input,select")) e.target.blur(); });
    return { svg: q("svg"), fig: q(".tx-fig"), q, all: (s) => el.querySelectorAll(s) };
  }
  function watch(fig, draw) { new ResizeObserver(() => { if (fig.clientWidth) draw(); }).observe(fig); }
  const range = (k, label, min, max, step, val) =>
    `<label class="tx-l">${label} <b data-o="${k}"></b><input class="range" type="range" data-i="${k}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  const btns = (k, vals, lab) => `<div class="tx-row">${vals.map((v, i) => `<button type="button" data-${k}="${v}">${lab ? lab[i] : fmt(+v, String(v).includes(".") ? 2 : 0)}</button>`).join("")}</div>`;

  const DIST = {
    dado: { nome: "Um dado honesto", v0: 1, p: [1, 1, 1, 1, 1, 1].map((x) => x / 6) },
    u: { nome: "Um dado viciado nas pontas", v0: 1, p: [0.4, 0.05, 0.05, 0.05, 0.05, 0.4] },
    bern: { nome: "Sim ou não (probabilidade p)", v0: 0, p: null },
    exp: { nome: "Um tempo de espera", cont: true },
  };
  function dist(key, p) {
    const d = DIST[key] || DIST.dado;
    if (d.cont) return { cont: true, mu: 1, sd: 1, sample: () => -Math.log(1 - Math.random()) };
    const ps = key === "bern" ? [1 - p, p] : d.p;
    let mu = 0, m2 = 0;
    ps.forEach((q, i) => { const x = d.v0 + i; mu += q * x; m2 += q * x * x; });
    return { v0: d.v0, p: ps, mu, sd: Math.sqrt(m2 - mu * mu),
      sample: () => { let r = Math.random(), i = 0; while (i < ps.length - 1 && (r -= ps[i]) > 0) i++; return d.v0 + i; } };
  }
  function inset(svg, d) {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    let g = "";
    if (d.cont) {
      const pts = []; for (let i = 0; i <= 60; i++) { const x = i / 12; pts.push([8 + x / 5 * (W - 16), H - 18 - Math.exp(-x) * (H - 26)]); }
      g = E("path", { d: path(pts) + `L${W - 8},${H - 18}L8,${H - 18}Z`, fill: BAR, "fill-opacity": 0.8 });
    } else {
      const k = d.p.length, bw = (W - 16) / k, mx = Math.max(...d.p);
      d.p.forEach((q, i) => { const h = q / mx * (H - 30); g += E("rect", { x: 8 + i * bw + 3, y: H - 18 - h, width: bw - 6, height: h, fill: BAR, rx: 2 }) + E("text", { x: 8 + i * bw + bw / 2, y: H - 3, "text-anchor": "middle", class: "tx-s" }, d.v0 + i); });
    }
    svg.innerHTML = g;
  }

  // ---------- Somas viram sino ----------
  class TclSim extends HTMLElement {
    connectedCallback() {
      if (this.dataset.ready) return; this.dataset.ready = "1";
      const st = { d: this.getAttribute("dist") || "dado", n: +(this.getAttribute("n") || 1), p: +(this.getAttribute("p") || 0.1) };
      const pick = this.getAttribute("escolher") === "true";
      const sel = pick ? `<label class="tx-l">Cada observação é<select data-s>${Object.entries(DIST).map(([k, v]) => `<option value="${k}"${k === st.d ? " selected" : ""}>${v.nome}</option>`).join("")}</select></label>` : `<p class="tx-l">${DIST[st.d].nome}</p>`;
      const ui = shell(this, "Somas viram sino",
        sel + `<div class="tx-pbox">${range("p", "p =", 0.02, 0.98, 0.01, st.p)}</div><svg class="tx-inset"></svg>` +
        range("n", "Somar n =", 1, 100, 1, st.n) + btns("n", [1, 2, 5, 30, 100]) +
        `<dl class="tx-nums"><dt>E[S<sub>n</sub>] = nμ</dt><dd data-r="es"></dd><dt>DP(S<sub>n</sub>) = σ√n</dt><dd data-r="ds"></dd><dt>P(Z<sub>n</sub> ≤ 1) exata</dt><dd data-r="pe"></dd><dt>Φ(1)</dt><dd>0,8413</dd></dl>`);
      const draw = () => {
        const W = ui.fig.clientWidth, H = ui.fig.clientHeight, d = dist(st.d, st.p), n = st.n, s = d.sd * Math.sqrt(n), M = n * d.mu, m = { l: 48, r: 14, t: 16, b: 36 };
        ui.q(".tx-pbox").hidden = st.d !== "bern";
        ui.q('[data-o="p"]').textContent = fmt(st.p); ui.q('[data-o="n"]').textContent = n;
        inset(ui.q(".tx-inset"), d);
        let bars = [], dens = null, pe = 0;
        if (d.cont) {
          dens = []; const lg = logf(n - 1);
          for (let i = 0; i <= 320; i++) { const z = -4 + i * 0.025, x = M + s * z; dens.push([z, x > 0 ? s * Math.exp((n - 1) * Math.log(x) - x - lg) : 0]); }
          const x = n + Math.sqrt(n); let t = 0, lt = -x; for (let k = 0; k < n; k++) { t += Math.exp(lt); lt += Math.log(x) - Math.log(k + 1); } pe = 1 - t;
        } else {
          let f = [1];
          for (let j = 0; j < n; j++) { const g = new Float64Array(f.length + d.p.length - 1); f.forEach((a, i) => d.p.forEach((q, r) => (g[i + r] += a * q))); f = g; }
          const dz = 1 / s; f.forEach((q, i) => { const z = (n * d.v0 + i - M) / s; if (z <= 1 + 1e-9) pe += q; if (z > -4.5 && z < 4.5 && q > 1e-7) bars.push([z, q / dz, dz]); });
        }
        const top = Math.max(0.45, ...bars.map((b) => b[1]), ...(dens || []).map((p) => p[1])) * 1.08;
        const yt = [0, 0.1, 0.2, 0.3, 0.4].filter((t) => t < top);
        const A = axes(W, H, m, -4, 4, 0, top, [-3, -2, -1, 0, 1, 2, 3], yt);
        let g = A.g; const cx = (x) => Math.max(m.l, Math.min(W - m.r, x));
        bars.forEach(([z, h, w]) => { const x0 = cx(A.X(z - w / 2)), x1 = cx(A.X(z + w / 2)); if (x1 <= x0) return; g += E("rect", { x: (x0 + 0.5).toFixed(1), y: A.Y(h).toFixed(1), width: Math.max(1, x1 - x0 - 1).toFixed(1), height: (A.Y(0) - A.Y(h)).toFixed(1), fill: BAR, "fill-opacity": 0.85 }); });
        if (dens) g += E("path", { d: path(dens.map(([z, h]) => [A.X(z), A.Y(Math.min(h, top))])) + `L${A.X(4)},${A.Y(0)}L${A.X(-4)},${A.Y(0)}Z`, fill: BAR, "fill-opacity": 0.6 });
        const c = []; for (let i = 0; i <= 200; i++) { const z = -4 + i * 0.04; c.push([A.X(z), A.Y(phi(z))]); }
        g += E("path", { d: path(c), fill: "none", stroke: RED, "stroke-width": 3 });
        g += E("text", { x: W - m.r, y: 12, "text-anchor": "end" }, "z = (Sₙ − nμ) / (σ√n)") + E("text", { x: m.l, y: 12 }, `n = ${n}`);
        ui.svg.innerHTML = g;
        ui.q('[data-r="es"]').textContent = fmt(M); ui.q('[data-r="ds"]').textContent = fmt(s); ui.q('[data-r="pe"]').textContent = fmt(pe, 4);
      };
      ui.q('[data-i="n"]').oninput = (e) => { st.n = +e.target.value; draw(); };
      ui.q('[data-i="p"]').oninput = (e) => { st.p = +e.target.value; draw(); };
      if (pick) ui.q("[data-s]").onchange = (e) => { st.d = e.target.value; draw(); };
      ui.all("[data-n]").forEach((b) => (b.onclick = () => { st.n = +b.dataset.n; ui.q('[data-i="n"]').value = st.n; draw(); }));
      watch(ui.fig, draw);
    }
  }

  // ---------- Lei dos Grandes Números ----------
  class LgnSim extends HTMLElement {
    connectedCallback() {
      if (this.dataset.ready) return; this.dataset.ready = "1";
      const d = dist(this.getAttribute("dist") || "dado", 0.5);
      const st = { many: false, seqs: [[]] }; let timer = null;
      const ui = shell(this, "Média dos lançamentos",
        `<p class="tx-l">${DIST[this.getAttribute("dist") || "dado"].nome}</p><p class="tx-mute">Depois de <b data-r="n">0</b> observações, a média é</p><p class="tx-big" data-r="m">–</p>` +
        `<div class="tx-row"><button type="button" data-add="10">+10</button><button type="button" data-add="100">+100</button></div>` +
        `<div class="tx-row"><button type="button" class="tx-main" data-a>Animar até 1000</button></div>` +
        `<div class="tx-row"><button type="button" data-many aria-pressed="false">20 sequências</button><button type="button" data-reset>Recomeçar</button></div>` +
        `<p class="tx-key"><i style="background:${RED}"></i>μ <i style="background:var(--tx-fill)"></i>faixa de 95% pelo TCL <i class="dash"></i>cota de Chebyshev (95%)</p>`);
      const lo = Math.max(d.v0, d.mu - 2.2 * d.sd), hi = Math.min(d.v0 + d.p.length - 1, d.mu + 2.2 * d.sd);
      const draw = () => {
        const W = ui.fig.clientWidth, H = ui.fig.clientHeight, N = Math.max(20, ...st.seqs.map((s) => s.length)), m = { l: 48, r: 14, t: 16, b: 36 };
        const yt = []; for (let v = Math.ceil(lo); v <= hi; v++) yt.push(v);
        const A = axes(W, H, m, 1, N, lo, hi, [1, ...[0.25, 0.5, 0.75, 1].map((f) => Math.round(f * N))], yt);
        const cl = (v) => Math.max(lo, Math.min(hi, v));
        const up = [], dn = [], cu = [], cd = [];
        for (let i = 0; i <= 120; i++) { const n = 1 + i / 120 * (N - 1), b = 2 * d.sd / Math.sqrt(n), c = d.sd / Math.sqrt(0.05 * n); up.push([A.X(n), A.Y(cl(d.mu + b))]); dn.unshift([A.X(n), A.Y(cl(d.mu - b))]); cu.push([A.X(n), A.Y(cl(d.mu + c))]); cd.push([A.X(n), A.Y(cl(d.mu - c))]); }
        let g = A.g + E("path", { d: path(up.concat(dn)) + "Z", fill: "var(--tx-fill)" });
        g += E("path", { d: path(cu), fill: "none", stroke: "currentColor", "stroke-opacity": 0.55, "stroke-dasharray": "6 5", "stroke-width": 1.5 }) + E("path", { d: path(cd), fill: "none", stroke: "currentColor", "stroke-opacity": 0.55, "stroke-dasharray": "6 5", "stroke-width": 1.5 });
        g += E("line", { x1: m.l, x2: W - m.r, y1: A.Y(d.mu), y2: A.Y(d.mu), stroke: RED, "stroke-width": 2 });
        st.seqs.forEach((s, j) => { if (!s.length) return; const pts = []; let sum = 0; const step = Math.max(1, Math.floor(s.length / 600));
          for (let i = 0; i < s.length; i++) { sum += s[i]; if (i % step && i !== s.length - 1) continue; pts.push([A.X(i + 1), A.Y(cl(sum / (i + 1)))]); }
          g += E("path", { d: path(pts), fill: "none", stroke: BAR, "stroke-width": j ? 1 : 2.5, "stroke-opacity": j ? 0.35 : 1 }); });
        g += E("text", { x: W - m.r, y: 12, "text-anchor": "end" }, "número de observações") + E("text", { x: m.l, y: 12 }, "média até aqui");
        ui.svg.innerHTML = g;
        const s0 = st.seqs[0]; ui.q('[data-r="n"]').textContent = s0.length; ui.q('[data-r="m"]').textContent = s0.length ? fmt(s0.reduce((a, b) => a + b, 0) / s0.length, 3) : "–";
      };
      const add = (k) => { st.seqs.forEach((s) => { for (let i = 0; i < k && s.length < 5000; i++) s.push(d.sample()); }); draw(); };
      const stop = () => { clearInterval(timer); timer = null; ui.q("[data-a]").textContent = "Animar até 1000"; };
      const reset = () => { stop(); st.seqs = Array.from({ length: st.many ? 20 : 1 }, () => []); draw(); };
      ui.all("[data-add]").forEach((b) => (b.onclick = () => add(+b.dataset.add)));
      ui.q("[data-a]").onclick = () => { if (timer) return stop(); ui.q("[data-a]").textContent = "Pausar"; timer = setInterval(() => { if (st.seqs[0].length >= 1000) return stop(); add(4); }, 30); };
      ui.q("[data-reset]").onclick = reset;
      ui.q("[data-many]").onclick = (e) => { st.many = !st.many; e.target.setAttribute("aria-pressed", st.many); const L = st.seqs[0].length; reset(); add(L); };
      add(30); watch(ui.fig, draw);
    }
  }

  // ---------- Curva normal ----------
  class NormalSim extends HTMLElement {
    connectedCallback() {
      if (this.dataset.ready) return; this.dataset.ready = "1";
      const st = { k: +(this.getAttribute("k") || 1), sym: false };
      const ui = shell(this, "A curva normal",
        range("k", "Área entre −k e k, com k =", 0, 3.5, 0.01, st.k) + btns("k", [1, 1.96, 2, 3]) +
        `<p class="tx-mute">P(−k ≤ Z ≤ k)</p><p class="tx-big" data-r="a"></p>` +
        `<div class="tx-row"><button type="button" data-sym aria-pressed="false">Mostrar z·φ(z)</button></div><p class="tx-mute">z·φ(z) é ímpar: a área positiva e a negativa são iguais, então E[Z] = 0.</p>`);
      const draw = () => {
        const W = ui.fig.clientWidth, H = ui.fig.clientHeight, k = st.k, m = { l: 48, r: 14, t: 16, b: 36 };
        const A = axes(W, H, m, -4, 4, st.sym ? -0.3 : 0, 0.45, [-3, -2, -1, 0, 1, 2, 3], st.sym ? [-0.2, 0, 0.2, 0.4] : [0, 0.1, 0.2, 0.3, 0.4]);
        const c = [], ar = [[A.X(-k), A.Y(0)]];
        for (let i = 0; i <= 200; i++) { const z = -4 + i * 0.04; c.push([A.X(z), A.Y(phi(z))]); if (z >= -k && z <= k) ar.push([A.X(z), A.Y(phi(z))]); }
        ar.push([A.X(k), A.Y(phi(k))], [A.X(k), A.Y(0)]);
        let g = A.g + E("path", { d: path(ar) + "Z", fill: "var(--tx-fill)" }) + E("path", { d: path(c), fill: "none", stroke: RED, "stroke-width": 3 });
        if (st.sym) {
          const pp = [[A.X(0), A.Y(0)]], pn = [[A.X(0), A.Y(0)]], cc = [];
          for (let i = 0; i <= 100; i++) { const z = i * 0.04; pp.push([A.X(z), A.Y(z * phi(z))]); pn.push([A.X(-z), A.Y(-z * phi(z))]); }
          for (let i = 0; i <= 200; i++) { const z = -4 + i * 0.04; cc.push([A.X(z), A.Y(z * phi(z))]); }
          g += E("path", { d: path(pp) + "Z", fill: BAR, "fill-opacity": 0.35 }) + E("path", { d: path(pn) + "Z", fill: RED, "fill-opacity": 0.25 }) + E("path", { d: path(cc), fill: "none", stroke: BAR, "stroke-width": 2.5 });
          g += E("line", { x1: m.l, x2: W - m.r, y1: A.Y(0), y2: A.Y(0), stroke: "currentColor", "stroke-opacity": 0.5 });
          g += E("text", { x: A.X(1.5), y: A.Y(0.27) }, "área +") + E("text", { x: A.X(-1.5), y: A.Y(-0.27), "text-anchor": "middle" }, "área −");
        }
        g += E("text", { x: A.X(0), y: A.Y(0.42), "text-anchor": "middle" }, "φ(z)") + E("text", { x: W - m.r, y: 12, "text-anchor": "end" }, "z");
        ui.svg.innerHTML = g;
        ui.q('[data-o="k"]').textContent = fmt(k); ui.q('[data-r="a"]').textContent = pct(2 * Phi(k) - 1);
      };
      ui.q('[data-i="k"]').oninput = (e) => { st.k = +e.target.value; draw(); };
      ui.all("[data-k]").forEach((b) => (b.onclick = () => { st.k = +b.dataset.k; ui.q('[data-i="k"]').value = st.k; draw(); }));
      ui.q("[data-sym]").onclick = (e) => { st.sym = !st.sym; e.target.setAttribute("aria-pressed", st.sym); draw(); };
      watch(ui.fig, draw);
    }
  }

  // ---------- X+Y contra 2X ----------
  class DobroSim extends HTMLElement {
    connectedCallback() {
      if (this.dataset.ready) return; this.dataset.ready = "1";
      const st = { dobro: false };
      const ui = shell(this, "Dois dados contra um dado dobrado",
        `<p class="tx-mute">X e Y são dois dados independentes.</p>` +
        `<dl class="tx-nums"><dt>Var(X + Y)</dt><dd>35/6 ≈ 5,83</dd><dt data-v>Var(2X)</dt><dd data-v>35/3 ≈ 11,67</dd></dl>` +
        `<div class="tx-row"><button type="button" data-d aria-pressed="false">Mostrar 2X</button></div>` +
        `<p class="tx-key"><i style="background:${BAR}"></i>X + Y <i style="background:${RED}"></i>2X</p>`);
      const draw = () => {
        const W = ui.fig.clientWidth, H = ui.fig.clientHeight, m = { l: 48, r: 14, t: 16, b: 36 };
        const A = axes(W, H, m, 1.4, 12.6, 0, 0.19, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [0, 0.05, 0.1, 0.15], null, (t) => fmt(t, 2));
        const bw = (A.X(2) - A.X(1)) * 0.8; let g = A.g;
        for (let s = 2; s <= 12; s++) { const q = (6 - Math.abs(s - 7)) / 36; g += E("rect", { x: A.X(s) - bw / 2, y: A.Y(q), width: bw, height: A.Y(0) - A.Y(q), fill: BAR, "fill-opacity": 0.8, rx: 2 }); }
        if (st.dobro) for (let s = 2; s <= 12; s += 2) g += E("rect", { x: A.X(s) - bw / 2 + 3, y: A.Y(1 / 6), width: bw - 6, height: A.Y(0) - A.Y(1 / 6), fill: "none", stroke: RED, "stroke-width": 3, rx: 2 });
        g += E("text", { x: m.l, y: 12 }, "probabilidade") + E("text", { x: W - m.r, y: 12, "text-anchor": "end" }, "valor");
        ui.svg.innerHTML = g; ui.all("[data-v]").forEach((x) => (x.style.visibility = st.dobro ? "visible" : "hidden"));
      };
      ui.q("[data-d]").onclick = (e) => { st.dobro = !st.dobro; e.target.setAttribute("aria-pressed", st.dobro); draw(); };
      watch(ui.fig, draw);
    }
  }

  // ---------- Função geradora ----------
  class MgfSim extends HTMLElement {
    connectedCallback() {
      if (this.dataset.ready) return; this.dataset.ready = "1";
      const st = { n: 1 }; const sd = Math.sqrt(35 / 12);
      const MY = (s) => { let t = 0; for (let k = 1; k <= 6; k++) t += Math.exp(s * (k - 3.5) / sd); return t / 6; };
      const ui = shell(this, "A função geradora se aproxima da normal",
        `<p class="tx-mute">Z<sub>n</sub> é a soma padronizada de n dados.</p>` + range("n", "n =", 1, 60, 1, 1) + btns("n", [1, 2, 5, 20, 60]) +
        `<dl class="tx-nums"><dt>M<sub>Z<sub>n</sub></sub>(2)</dt><dd data-r="m"></dd><dt>(1 + 4/(2n))<sup>n</sup></dt><dd data-r="a"></dd><dt>e<sup>2</sup></dt><dd>7,389</dd></dl>` +
        `<p class="tx-key"><i style="background:${BAR}"></i>M<sub>Z<sub>n</sub></sub>(t) <i class="dash"></i>(1 + t²/2n)<sup>n</sup> <i style="background:${RED}"></i>e<sup>t²/2</sup></p>`);
      const draw = () => {
        const W = ui.fig.clientWidth, H = ui.fig.clientHeight, n = st.n, m = { l: 48, r: 14, t: 16, b: 36 };
        const A = axes(W, H, m, -2, 2, 0, 8, [-2, -1, 0, 1, 2], [0, 2, 4, 6, 8]);
        const f1 = [], f2 = [], f3 = [];
        for (let i = 0; i <= 160; i++) { const t = -2 + i * 0.025; f1.push([A.X(t), A.Y(Math.min(8, Math.pow(MY(t / Math.sqrt(n)), n)))]); f2.push([A.X(t), A.Y(Math.min(8, Math.pow(1 + t * t / (2 * n), n)))]); f3.push([A.X(t), A.Y(Math.exp(t * t / 2))]); }
        let g = A.g + E("path", { d: path(f3), fill: "none", stroke: RED, "stroke-width": 3 }) + E("path", { d: path(f2), fill: "none", stroke: "currentColor", "stroke-opacity": 0.6, "stroke-dasharray": "6 5", "stroke-width": 2 }) + E("path", { d: path(f1), fill: "none", stroke: BAR, "stroke-width": 3 });
        g += E("text", { x: W - m.r, y: 12, "text-anchor": "end" }, "t") + E("text", { x: m.l, y: 12 }, `n = ${n}`);
        ui.svg.innerHTML = g; ui.q('[data-o="n"]').textContent = n;
        ui.q('[data-r="m"]').textContent = fmt(Math.pow(MY(2 / Math.sqrt(n)), n), 3); ui.q('[data-r="a"]').textContent = fmt(Math.pow(1 + 2 / n, n), 3);
      };
      ui.q('[data-i="n"]').oninput = (e) => { st.n = +e.target.value; draw(); };
      ui.all("[data-n]").forEach((b) => (b.onclick = () => { st.n = +b.dataset.n; ui.q('[data-i="n"]').value = st.n; draw(); }));
      watch(ui.fig, draw);
    }
  }

  // ---------- 100 pesquisas ----------
  class PesquisaSim extends HTMLElement {
    connectedCallback() {
      if (this.dataset.ready) return; this.dataset.ready = "1";
      const p = +(this.getAttribute("p") || 0.52); const st = { n: 2500, polls: [] };
      const ui = shell(this, "Cem pesquisas com a mesma margem",
        `<p class="tx-mute">Na população, ${fmt(100 * p, 0)}% votam no candidato. Cada pesquisa sorteia n pessoas.</p>` +
        range("n", "Entrevistados n =", 100, 5000, 100, st.n) + btns("n", [100, 400, 1000, 2500]) +
        `<div class="tx-row"><button type="button" data-fix aria-pressed="false">Fixar margem em 2 pontos</button></div>` +
        `<div class="tx-row"><button type="button" class="tx-main" data-go>Fazer 100 pesquisas</button></div>` +
        `<dl class="tx-nums"><dt data-r="ml">Margem 0,98/√n</dt><dd data-r="m"></dd><dt>Acertaram</dt><dd data-r="h"></dd><dt>Esperado pelo TCL</dt><dd data-r="c"></dd></dl>` +
        `<p class="tx-key"><i style="background:${BAR}"></i>contém o valor real <i style="background:${RED}"></i>errou</p>`);
      const run = () => { st.polls = []; for (let j = 0; j < 100; j++) { let c = 0; for (let i = 0; i < st.n; i++) if (Math.random() < p) c++; st.polls.push(c / st.n); } draw(); };
      const draw = () => {
        const W = ui.fig.clientWidth, H = ui.fig.clientHeight, m = { l: 48, r: 14, t: 16, b: 36 }, mg = st.fix ? 0.02 : 0.98 / Math.sqrt(st.n);
        const R = st.fix ? 0.06 : 0.2, tk = st.fix ? [-0.06, -0.04, -0.02, 0, 0.02, 0.04, 0.06] : [-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15];
        const A = axes(W, H, m, p - R, p + R, 0, 100, tk.map((x) => p + x), [], (t) => fmt(100 * t, 0) + "%");
        let g = A.g, hit = 0; const rh = (H - m.t - m.b) / 100;
        st.polls.forEach((q, j) => { const ok = Math.abs(q - p) <= mg; if (ok) hit++; const y = m.t + (j + 0.5) * rh, col = ok ? BAR : RED;
          g += E("line", { x1: A.X(Math.max(p - R, q - mg)), x2: A.X(Math.min(p + R, q + mg)), y1: y, y2: y, stroke: col, "stroke-width": Math.max(1.5, rh * 0.55), "stroke-opacity": ok ? 0.75 : 1 }); });
        g += E("line", { x1: A.X(p), x2: A.X(p), y1: m.t - 4, y2: H - m.b, stroke: "currentColor", "stroke-width": 2 });
        g += E("text", { x: A.X(p) + 6, y: 12 }, "valor real");
        if (st.fix) [-0.02, 0.02].forEach((d) => (g += E("line", { x1: A.X(p + d), x2: A.X(p + d), y1: m.t - 4, y2: H - m.b, stroke: RED, "stroke-width": 1.5, "stroke-dasharray": "6 5" })));
        ui.svg.innerHTML = g; ui.q('[data-o="n"]').textContent = st.n.toLocaleString("pt-BR");
        ui.q('[data-r="m"]').textContent = "± " + fmt(100 * mg, 1) + " pontos"; ui.q('[data-r="ml"]').textContent = st.fix ? "Margem fixa" : "Margem 0,98/√n";
        ui.q('[data-r="c"]').textContent = "cerca de " + fmt(100 * (2 * Phi(mg * Math.sqrt(st.n) / Math.sqrt(p * (1 - p))) - 1), 0) + " de 100"; ui.q('[data-r="h"]').textContent = st.polls.length ? `${hit} de 100` : "–";
      };
      const fixBtn = ui.q("[data-fix]"), slider = ui.q('[data-i="n"]');
      const setFix = (on) => { st.fix = on; fixBtn.setAttribute("aria-pressed", on); fixBtn.classList.toggle("tx-on", on);
        fixBtn.textContent = on ? "Margem fixa em 2 pontos ✓ (soltar)" : "Fixar margem em 2 pontos";
        run(); };
      fixBtn.onclick = () => setFix(!st.fix);
      slider.oninput = (e) => { st.n = +e.target.value; st.polls = []; draw(); };
      ui.all("[data-n]").forEach((b) => (b.onclick = () => { st.n = +b.dataset.n; slider.value = st.n; run(); }));
      ui.q("[data-go]").onclick = run;
      run(); watch(ui.fig, draw);
    }
  }

  // ---------- Overbooking ----------
  class BinomArea extends HTMLElement {
    connectedCallback() {
      if (this.dataset.ready) return; this.dataset.ready = "1";
      const L = +(this.getAttribute("lugares") || 180), p = +(this.getAttribute("p") || 0.92); const st = { N: +(this.getAttribute("vendidas") || 190) };
      const ui = shell(this, "Overbooking",
        `<p class="tx-mute">${L} lugares. Cada passageiro aparece com probabilidade ${fmt(p, 2)}.</p>` + range("N", "Passagens vendidas:", L, L + 20, 1, st.N) +
        `<dl class="tx-nums"><dt>μ = Np</dt><dd data-r="mu"></dd><dt>σ</dt><dd data-r="sd"></dd><dt>P(faltar lugar) exata</dt><dd data-r="ex"></dd><dt>Normal com correção</dt><dd data-r="ap"></dd><dt>Normal sem correção</dt><dd data-r="sc"></dd></dl>` +
        `<p class="tx-key"><i style="background:${BAR}"></i>cabe todo mundo <i style="background:${RED}"></i>falta lugar</p>`);
      const draw = () => {
        const W = ui.fig.clientWidth, H = ui.fig.clientHeight, N = st.N, mu = N * p, sd = Math.sqrt(N * p * (1 - p)), m = { l: 56, r: 14, t: 16, b: 36 };
        const pm = (k) => Math.exp(logf(N) - logf(k) - logf(N - k) + k * Math.log(p) + (N - k) * Math.log(1 - p));
        const k0 = Math.max(0, Math.floor(mu - 4.5 * sd)), k1 = N; let ex = 0, top = 0;
        for (let k = k0; k <= k1; k++) { const q = pm(k); top = Math.max(top, q); if (k > L) ex += q; }
        const A = axes(W, H, m, k0 - 0.5, k1 + 0.5, 0, top * 1.12, [], [0, 0.05, 0.1].filter((t) => t < top * 1.1), null, (t) => fmt(t, 2));
        let g = A.g; const bw = Math.max(1, (A.X(1) - A.X(0)) * 0.85);
        for (let k = k0; k <= k1; k++) { const q = pm(k); g += E("rect", { x: A.X(k) - bw / 2, y: A.Y(q), width: bw, height: A.Y(0) - A.Y(q), fill: k > L ? RED : BAR, "fill-opacity": 0.8 }); }
        const step = Math.max(1, Math.round((k1 - k0) / 8)); for (let k = Math.ceil(k0 / step) * step; k <= k1; k += step) g += E("text", { x: A.X(k), y: H - m.b + 22, "text-anchor": "middle" }, k);
        const c = []; for (let i = 0; i <= 200; i++) { const x = k0 - 0.5 + i / 200 * (k1 - k0 + 1); c.push([A.X(x), A.Y(phi((x - mu) / sd) / sd)]); }
        g += E("path", { d: path(c), fill: "none", stroke: "currentColor", "stroke-width": 2.5 });
        g += E("line", { x1: A.X(L + 0.5), x2: A.X(L + 0.5), y1: m.t, y2: H - m.b, stroke: RED, "stroke-dasharray": "5 4", "stroke-width": 2 }) + E("text", { x: A.X(L + 0.5) - 6, y: m.t + 12, "text-anchor": "end" }, `${L} lugares`);
        g += E("text", { x: W - m.r, y: 12, "text-anchor": "end" }, "passageiros que aparecem");
        ui.svg.innerHTML = g; ui.q('[data-o="N"]').textContent = N;
        ui.q('[data-r="mu"]').textContent = fmt(mu, 1); ui.q('[data-r="sd"]').textContent = fmt(sd, 2); ui.q('[data-r="ex"]').textContent = pct(ex);
        ui.q('[data-r="ap"]').textContent = pct(1 - Phi((L + 0.5 - mu) / sd)); ui.q('[data-r="sc"]').textContent = pct(1 - Phi((L + 1 - mu) / sd));
      };
      ui.q('[data-i="N"]').oninput = (e) => { st.N = +e.target.value; draw(); };
      watch(ui.fig, draw);
    }
  }

  const defs = { "delta-tcl-sim": TclSim, "delta-lgn-sim": LgnSim, "delta-normal-sim": NormalSim, "delta-dobro-sim": DobroSim, "delta-mgf-sim": MgfSim, "delta-pesquisa-sim": PesquisaSim, "delta-binom-area": BinomArea };
  Object.entries(defs).forEach(([k, v]) => { if (!customElements.get(k)) customElements.define(k, v); });
})();
