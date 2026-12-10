// ==========================================================================
// Simuladores Interactivos para la pestaña de Transformada de Laplace
// Traducidos de MATLAB (script_Laplace_Interactivo_prueba1 y taylor_circunferencia_interactiva_prueba0)
// ==========================================================================

document.addEventListener("DOMContentLoaded", function () {
  initLaplaceSimulator();
  initTaylorSimulator();
});

/* --------------------------------------------------------------------------
   1. SIMULADOR DE POLOS EN EL PLANO COMPLEJO: z(t) = e^((r + j*w) * t)
   -------------------------------------------------------------------------- */
function initLaplaceSimulator() {
  const cvVec = document.getElementById("cv-vectors");
  const cvTrace = document.getElementById("cv-trace");
  const cvTime = document.getElementById("cv-time");
  if (!cvVec || !cvTrace || !cvTime) return;

  const sldT = document.getElementById("sld-t");
  const numT = document.getElementById("num-t");
  const sldR = document.getElementById("sld-r");
  const numR = document.getElementById("num-r");
  const sldW = document.getElementById("sld-w");
  const numW = document.getElementById("num-w");
  const btnPlay = document.getElementById("btn-play-laplace");
  const hintR = document.getElementById("hint-r");
  const hintW = document.getElementById("hint-w");

  const titleVec = document.getElementById("title-vectors");
  const titleTrace = document.getElementById("title-trace");
  const titleTime = document.getElementById("title-time");

  const T_MAX = 4 * Math.PI;
  const N_PTS = 150;
  let animId = null;
  let isPlaying = false;

  // Helpers matemáticos complejos
  function calcZ(r, w, t) {
    const mag = Math.exp(r * t);
    return {
      re: mag * Math.cos(w * t),
      im: mag * Math.sin(w * t),
      mag: mag
    };
  }

  // Derivada analítica exacta: dz/dt = (r + j*w) * e^((r + j*w)*t)
  function calcDz(r, w, t) {
    const z = calcZ(r, w, t);
    return {
      re: r * z.re - w * z.im,
      im: r * z.im + w * z.re
    };
  }

  function updateHints(r, w) {
    if (r < -0.001) {
      hintR.textContent = "Decrece (Estable)";
      hintR.style.color = "#10B981";
    } else if (r > 0.001) {
      hintR.textContent = "Crece (Inestable)";
      hintR.style.color = "#EF4444";
    } else {
      hintR.textContent = "Amplitud constante";
      hintR.style.color = "#FF7A45";
    }

    if (Math.abs(w) < 0.01) {
      hintW.textContent = "Sin oscilación";
    } else {
      hintW.textContent = w > 0 ? "Giro antihorario" : "Giro horario";
    }
  }

  // Dibuja una flecha en canvas
  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;

    const headLen = Math.min(10, Math.max(5, len * 0.25));
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Dibuja ejes cartesianos centrados para el plano complejo
  function drawComplexAxes(ctx, W, H, lim) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0F1115";
    ctx.fillRect(0, 0, W, H);

    const cx = W / 2;
    const cy = H / 2;

    // Cuadrícula sutil
    ctx.strokeStyle = "#1E2430";
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      const px = cx + (i / 2) * (W * 0.4);
      const py = cy + (i / 2) * (H * 0.4);
      ctx.beginPath(); ctx.moveTo(px, 10); ctx.lineTo(px, H - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, py); ctx.lineTo(W - 10, py); ctx.stroke();
    }

    // Ejes principales
    ctx.strokeStyle = "#4B5563";
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(10, cy); ctx.lineTo(W - 10, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, 10); ctx.lineTo(cx, H - 10); ctx.stroke();
    ctx.setLineDash([]);

    // Etiquetas
    ctx.fillStyle = "#9CA3AF";
    ctx.font = "11px sans-serif";
    ctx.fillText("Re", W - 24, cy - 6);
    ctx.fillText("Im", cx + 6, 18);
    ctx.fillText("±" + lim.toFixed(1), W - 36, H - 10);
  }

  function render() {
    const tVal = parseFloat(sldT.value);
    const r = parseFloat(numR.value) || 0;
    const w = parseFloat(numW.value) || 0;

    updateHints(r, w);

    // Calcular arreglo completo para fijar escala estable (como en MATLAB)
    let maxLim = 1.0;
    const pts = [];
    for (let i = 0; i <= N_PTS; i++) {
      const ti = (i / N_PTS) * T_MAX;
      const z = calcZ(r, w, ti);
      const dz = calcDz(r, w, ti);
      pts.push({ t: ti, z: z, dz: dz });
      maxLim = Math.max(maxLim, Math.abs(z.re), Math.abs(z.im), Math.abs(dz.re), Math.abs(dz.im));
    }
    const lim = Math.min(Math.max(maxLim * 1.15, 1.2), 50);

    const zNow = calcZ(r, w, tVal);
    const dzNow = calcDz(r, w, tVal);

    // --------------------------------------------------------
    // Panel 1: Vectores Posición z(t) y Derivada dz/dt
    // --------------------------------------------------------
    const ctx1 = cvVec.getContext("2d");
    const W1 = cvVec.width, H1 = cvVec.height;
    const scale1 = (W1 * 0.42) / lim;
    drawComplexAxes(ctx1, W1, H1, lim);

    const ox = W1 / 2, oy = H1 / 2;
    const zx = ox + zNow.re * scale1;
    const zy = oy - zNow.im * scale1;
    const dzx = zx + dzNow.re * scale1;
    const dzy = zy - dzNow.im * scale1;

    drawArrow(ctx1, ox, oy, zx, zy, "#38BDF8", 2.5);   // z(t) azul celeste
    drawArrow(ctx1, zx, zy, dzx, dzy, "#FF7A45", 2.2); // dz/dt naranja

    ctx1.fillStyle = "#F3F4F6";
    ctx1.beginPath(); ctx1.arc(zx, zy, 4, 0, 2 * Math.PI); ctx1.fill();
    titleVec.textContent = `Vectores: Posición y Velocidad (t = ${tVal.toFixed(2)} s)`;

    // --------------------------------------------------------
    // Panel 2: Trayectoria Histórica en el Plano Complejo
    // --------------------------------------------------------
    const ctx2 = cvTrace.getContext("2d");
    const W2 = cvTrace.width, H2 = cvTrace.height;
    // Escala basada solo en z(t)
    let limZ = 1.2;
    for (const p of pts) {
      limZ = Math.max(limZ, Math.abs(p.z.re), Math.abs(p.z.im));
    }
    limZ = Math.min(limZ * 1.15, 50);
    const scale2 = (W2 * 0.42) / limZ;
    drawComplexAxes(ctx2, W2, H2, limZ);

    ctx2.strokeStyle = "#10B981";
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    let started = false;
    for (const p of pts) {
      if (p.t > tVal) break;
      const px = W2 / 2 + p.z.re * scale2;
      const py = H2 / 2 - p.z.im * scale2;
      if (!started) { ctx2.moveTo(px, py); started = true; }
      else { ctx2.lineTo(px, py); }
    }
    ctx2.lineTo(W2 / 2 + zNow.re * scale2, H2 / 2 - zNow.im * scale2);
    ctx2.stroke();

    ctx2.fillStyle = "#EF4444";
    ctx2.beginPath();
    ctx2.arc(W2 / 2 + zNow.re * scale2, H2 / 2 - zNow.im * scale2, 5, 0, 2 * Math.PI);
    ctx2.fill();
    titleTrace.textContent = `Trayectoria Histórica en C`;

    // --------------------------------------------------------
    // Panel 3: Señal Real en el Tiempo Re{z(t)} vs t
    // --------------------------------------------------------
    const ctx3 = cvTime.getContext("2d");
    const W3 = cvTime.width, H3 = cvTime.height;
    ctx3.clearRect(0, 0, W3, H3);
    ctx3.fillStyle = "#0F1115";
    ctx3.fillRect(0, 0, W3, H3);

    const padL = 35, padR = 15, padT = 20, padB = 25;
    const plotW = W3 - padL - padR;
    const plotH = H3 - padT - padB;
    const midY = padT + plotH / 2;

    // Eje horizontal t y cuadrícula
    ctx3.strokeStyle = "#1E2430";
    ctx3.lineWidth = 1;
    ctx3.beginPath(); ctx3.moveTo(padL, padT); ctx3.lineTo(padL, H3 - padB); ctx3.stroke();
    ctx3.strokeStyle = "#4B5563";
    ctx3.setLineDash([4, 4]);
    ctx3.beginPath(); ctx3.moveTo(padL, midY); ctx3.lineTo(W3 - padR, midY); ctx3.stroke();
    ctx3.setLineDash([]);

    ctx3.fillStyle = "#9CA3AF";
    ctx3.font = "11px sans-serif";
    ctx3.fillText("0", padL - 12, midY + 4);
    ctx3.fillText("t (s)", W3 - 30, H3 - 8);
    ctx3.fillText("+" + limZ.toFixed(1), 4, padT + 10);
    ctx3.fillText("-" + limZ.toFixed(1), 4, H3 - padB);

    // Curva de Re{z(t)} hasta tVal
    ctx3.strokeStyle = "#10B981";
    ctx3.lineWidth = 2.2;
    ctx3.beginPath();
    let startedT = false;
    for (const p of pts) {
      if (p.t > tVal) break;
      const px = padL + (p.t / T_MAX) * plotW;
      const py = midY - (p.z.re / limZ) * (plotH / 2);
      if (!startedT) { ctx3.moveTo(px, py); startedT = true; }
      else { ctx3.lineTo(px, py); }
    }
    const curPx = padL + (tVal / T_MAX) * plotW;
    const curPy = midY - (zNow.re / limZ) * (plotH / 2);
    ctx3.lineTo(curPx, curPy);
    ctx3.stroke();

    // Punto actual
    ctx3.fillStyle = "#FF7A45";
    ctx3.beginPath();
    ctx3.arc(curPx, curPy, 5, 0, 2 * Math.PI);
    ctx3.fill();

    titleTime.textContent = `Señal en el tiempo: Re{z(t)} = ${zNow.re.toFixed(2)}`;
  }

  // Sincronización de sliders y campos numéricos
  sldT.addEventListener("input", () => { numT.value = sldT.value; render(); });
  numT.addEventListener("input", () => {
    let v = Math.min(T_MAX, Math.max(0, parseFloat(numT.value) || 0));
    sldT.value = v;
    render();
  });

  sldR.addEventListener("input", () => { numR.value = sldR.value; render(); });
  numR.addEventListener("input", () => {
    const v = parseFloat(numR.value);
    if (!isNaN(v)) {
      sldR.value = Math.min(1, Math.max(-2, v));
      render();
    }
  });

  sldW.addEventListener("input", () => { numW.value = sldW.value; render(); });
  numW.addEventListener("input", () => {
    const v = parseFloat(numW.value);
    if (!isNaN(v)) {
      sldW.value = Math.min(10, Math.max(-10, v));
      render();
    }
  });

  // Botones de casos rápidos
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = parseFloat(btn.dataset.r);
      const w = parseFloat(btn.dataset.w);
      sldR.value = r; numR.value = r;
      sldW.value = w; numW.value = w;
      render();
    });
  });

  // Animación Play/Pause
  function step() {
    if (!isPlaying) return;
    let nextT = parseFloat(sldT.value) + 0.06;
    if (nextT > T_MAX) nextT = 0;
    sldT.value = nextT.toFixed(2);
    numT.value = nextT.toFixed(2);
    render();
    animId = requestAnimationFrame(step);
  }

  btnPlay.addEventListener("click", () => {
    isPlaying = !isPlaying;
    if (isPlaying) {
      btnPlay.textContent = "⏸ Pausa";
      animId = requestAnimationFrame(step);
    } else {
      btnPlay.textContent = "▶ Play";
      cancelAnimationFrame(animId);
    }
  });

  render();
}

/* --------------------------------------------------------------------------
   2. SIMULADOR DE SERIE DE TAYLOR PARA e^(i*t)
   -------------------------------------------------------------------------- */
function initTaylorSimulator() {
  const cv = document.getElementById("cv-taylor");
  if (!cv) return;

  const sldT = document.getElementById("sld-taylor-t");
  const sldN = document.getElementById("sld-taylor-n");
  const lblT = document.getElementById("lbl-taylor-t");
  const lblN = document.getElementById("lbl-taylor-n");
  const titleEl = document.getElementById("title-taylor");

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1.5) return;

    const headLen = Math.min(9, Math.max(4, len * 0.22));
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;

    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderTaylor() {
    const tVal = parseFloat(sldT.value);
    const N = parseInt(sldN.value, 10);
    const deg = (tVal * 180) / Math.PI;

    lblT.textContent = `${tVal.toFixed(2)} rad (${deg.toFixed(1)}°)`;
    lblN.textContent = `N = ${N}`;
    titleEl.textContent = `e^(it) en el plano complejo | t = ${tVal.toFixed(2)} rad (${deg.toFixed(1)}°)`;

    const ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height;
    const cx = W / 2, cy = H / 2;
    const lim = 1.6;
    const scale = Math.min(W, H) / (2 * lim);

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0F1115";
    ctx.fillRect(0, 0, W, H);

    // Ejes
    ctx.strokeStyle = "#262C38";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();

    ctx.fillStyle = "#9CA3AF";
    ctx.font = "12px sans-serif";
    ctx.fillText("Re", W - 26, cy - 8);
    ctx.fillText("Im", cx + 8, 18);

    // Círculo unitario punteado
    ctx.strokeStyle = "#4B5563";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, 1 * scale, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arco recorrido e^{it} en verde esmeralda
    if (tVal > 0.01) {
      ctx.strokeStyle = "#10B981";
      ctx.lineWidth = 3;
      ctx.beginPath();
      // En canvas el ángulo positivo va hacia abajo, por eso usamos -tVal
      ctx.arc(cx, cy, 1 * scale, 0, -tVal, true);
      ctx.stroke();
    }

    // Cálculo de los términos de Taylor: (i*t)^n / n!
    let curRe = 0, curIm = 0;
    let fact = 1;
    for (let n = 0; n < N; n++) {
      if (n > 0) fact *= n;
      const mag = Math.pow(tVal, n) / fact;
      // i^n cicla: 1, i, -1, -i
      const mod4 = n % 4;
      let dRe = 0, dIm = 0;
      if (mod4 === 0) dRe = mag;
      else if (mod4 === 1) dIm = mag;
      else if (mod4 === 2) dRe = -mag;
      else dIm = -mag;

      const x1 = cx + curRe * scale;
      const y1 = cy - curIm * scale;
      const nextRe = curRe + dRe;
      const nextIm = curIm + dIm;
      const x2 = cx + nextRe * scale;
      const y2 = cy - nextIm * scale;

      drawArrow(ctx, x1, y1, x2, y2, "#38BDF8", 1.8);

      curRe = nextRe;
      curIm = nextIm;
    }

    // Vector suma resultante en naranja
    const sumX = cx + curRe * scale;
    const sumY = cy - curIm * scale;
    drawArrow(ctx, cx, cy, sumX, sumY, "#FF7A45", 2.5);

    // Punto exacto e^{it} en verde
    const exX = cx + Math.cos(tVal) * scale;
    const exY = cy - Math.sin(tVal) * scale;
    ctx.fillStyle = "#10B981";
    ctx.beginPath(); ctx.arc(exX, exY, 6, 0, 2 * Math.PI); ctx.fill();

    // Punto aproximado de Taylor en rojo
    ctx.fillStyle = "#EF4444";
    ctx.beginPath(); ctx.arc(sumX, sumY, 4, 0, 2 * Math.PI); ctx.fill();
  }

  sldT.addEventListener("input", renderTaylor);
  sldN.addEventListener("input", renderTaylor);
  renderTaylor();
}
