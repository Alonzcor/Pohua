// ==========================================================================
// Simulador Interactivo: Convergencia de Cosenos a la Delta de Dirac
// Traducido de simulador_dirac.m (v2 con N, dw y animación)
// ==========================================================================

document.addEventListener("DOMContentLoaded", function () {
  const cv = document.getElementById("cv-dirac");
  if (!cv) return;

  const sldN = document.getElementById("sld-dirac-n");
  const sldDw = document.getElementById("sld-dirac-dw");
  const lblN = document.getElementById("lbl-dirac-n");
  const lblDw = document.getElementById("lbl-dirac-dw");
  const hintDw = document.getElementById("hint-dirac-dw");
  const titleEl = document.getElementById("title-dirac");
  const metricsEl = document.getElementById("info-dirac-metrics");
  const btnPlay = document.getElementById("btn-play-dirac");
  const presetBtns = document.querySelectorAll("#dirac-presets .preset-btn");

  const T_MIN = -15;
  const T_MAX = 15;
  const NUM_PTS = 1200;
  const N_MAX = 150;

  let animTimer = null;
  let isPlaying = false;

  function calcSum(N, dw) {
    const pts = [];
    let peak = -Infinity;
    for (let i = 0; i <= NUM_PTS; i++) {
      const t = T_MIN + (i / NUM_PTS) * (T_MAX - T_MIN);
      let s = 0;
      for (let n = 1; n <= N; n++) {
        s += Math.cos(n * dw * t);
      }
      const y = (dw / Math.PI) * s;
      if (y > peak) peak = y;
      pts.push({ t, y });
    }
    return { pts, peak };
  }

  function render() {
    const N = parseInt(sldN.value, 10);
    const dw = parseFloat(sldDw.value);
    const wMax = N * dw;
    const tRep = (2 * Math.PI) / dw;

    lblN.textContent = `N = ${N}`;
    lblDw.textContent = `${dw.toFixed(2)} rad/s`;
    hintDw.textContent = `Picos cada ${tRep.toFixed(2)} s`;
    titleEl.textContent = `Suma de N = ${N} cosenos | Δω = ${dw.toFixed(2)} rad/s (Ωmax = ${wMax.toFixed(1)} rad/s)`;

    const { pts, peak } = calcSum(N, dw);
    metricsEl.textContent = `Altura en t=0: ${peak.toFixed(2)} | Distancia entre picos T = ${tRep.toFixed(2)} s`;

    const ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0F1115";
    ctx.fillRect(0, 0, W, H);

    const padL = 46, padR = 18, padT = 20, padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const yMin = -4;
    const yMax = Math.max(24, peak + 3);

    function toX(t) {
      return padL + ((t - T_MIN) / (T_MAX - T_MIN)) * plotW;
    }
    function toY(y) {
      return H - padB - ((y - yMin) / (yMax - yMin)) * plotH;
    }

    // Cuadrícula vertical (cada 5 s)
    ctx.strokeStyle = "#1E2430";
    ctx.lineWidth = 1;
    for (let t = -15; t <= 15; t += 5) {
      const px = toX(t);
      ctx.beginPath(); ctx.moveTo(px, padT); ctx.lineTo(px, H - padB); ctx.stroke();
      ctx.fillStyle = "#9CA3AF";
      ctx.font = "11px sans-serif";
      ctx.fillText(String(t), px - 6, H - 10);
    }

    // Línea de referencia en y = 0
    const yZero = toY(0);
    ctx.strokeStyle = "#4B5563";
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(padL, yZero); ctx.lineTo(W - padR, yZero); ctx.stroke();
    ctx.setLineDash([]);

    // Eje Y
    ctx.strokeStyle = "#374151";
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, H - padB); ctx.stroke();

    ctx.fillStyle = "#9CA3AF";
    ctx.font = "11px sans-serif";
    ctx.fillText("0", 22, yZero + 4);
    ctx.fillText(yMax.toFixed(0), 14, padT + 10);
    ctx.fillText("t (s)", W - 34, H - 10);

    // Curva de suma de cosenos
    ctx.strokeStyle = "#FF7A45";
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = toX(p.t);
      const py = toY(p.y);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  function stopAnim() {
    isPlaying = false;
    clearInterval(animTimer);
    btnPlay.textContent = "▶ Animar N";
    btnPlay.style.backgroundColor = "#10B981";
  }

  btnPlay.addEventListener("click", () => {
    if (isPlaying) {
      stopAnim();
      return;
    }
    let currentN = parseInt(sldN.value, 10);
    if (currentN >= N_MAX) {
      currentN = 1;
      sldN.value = 1;
    }
    isPlaying = true;
    btnPlay.textContent = "⏸ Detener";
    btnPlay.style.backgroundColor = "#EF4444";

    animTimer = setInterval(() => {
      currentN += 1;
      if (currentN > N_MAX) {
        stopAnim();
        return;
      }
      sldN.value = currentN;
      render();
    }, 45);
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      stopAnim();
      sldN.value = btn.dataset.n;
      sldDw.value = btn.dataset.dw;
      render();
    });
  });

  sldN.addEventListener("input", render);
  sldDw.addEventListener("input", render);
  render();
});
