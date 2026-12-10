// ==========================================================================
// Simulador Compacto de Filtros Analógicos: Paisaje 3D |H(s)|, Plano s y Fourier
// ==========================================================================

document.addEventListener("DOMContentLoaded", function () {
  const cv3d = document.getElementById("cv-3d");
  const cvPz = document.getElementById("cv-pz");
  const cvFreq = document.getElementById("cv-freq");
  if (!cv3d || !cvPz || !cvFreq) return;

  const sldWc = document.getElementById("sld-wc");
  const lblWc = document.getElementById("lbl-wc");
  const lblTf = document.getElementById("lbl-tf");
  const modeBtns = document.querySelectorAll("#filter-modes .preset-btn");

  let mode = "lpf"; // 'lpf' | 'hpf' | 'int' | 'der'

  // Magnitud |H(s)| para s = sigma + j*omega
  function evalMag(sigma, omega, wc, currentMode) {
    const sMag = Math.hypot(sigma, omega);
    const poleMag = Math.hypot(sigma + wc, omega);

    if (currentMode === "lpf") {
      return wc / Math.max(poleMag, 0.04);
    } else if (currentMode === "hpf") {
      return sMag / Math.max(poleMag, 0.04);
    } else if (currentMode === "int") {
      return 1.5 / Math.max(sMag, 0.08);
    } else {
      return sMag / 2.5;
    }
  }

  // ========================================================================
  // Panel 1: Superficie 3D |H(s)| con corte resaltado en el eje jw
  // ========================================================================
  function draw3D(wc) {
    const ctx = cv3d.getContext("2d");
    const W = cv3d.width, H = cv3d.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0F1115";
    ctx.fillRect(0, 0, W, H);

    const sigMin = -4.2, sigMax = 1.2;
    const wMin = -4.5, wMax = 4.5;
    const nSig = 22, nW = 24;
    const zCap = 2.6;

    // Proyección isométrica simple centrada
    function project(sig, w, z) {
      const u = (sig - (sigMin + sigMax) / 2) / 3.0;
      const v = w / 4.5;
      const sx = W * 0.5 + (u * 0.85 - v * 0.72) * 95;
      const sy = H * 0.72 + (u * 0.36 + v * 0.34) * 95 - Math.min(z, zCap) * 52;
      return { x: sx, y: sy };
    }

    // Malla 3D (líneas en dirección omega y sigma)
    ctx.lineWidth = 1;
    for (let i = 0; i <= nSig; i++) {
      const sig = sigMin + (i / nSig) * (sigMax - sigMin);
      ctx.strokeStyle = Math.abs(sig) < 0.12 ? "#10B981" : "#262C38";
      ctx.lineWidth = Math.abs(sig) < 0.12 ? 1.5 : 0.9;
      ctx.beginPath();
      for (let j = 0; j <= nW; j++) {
        const w = wMin + (j / nW) * (wMax - wMin);
        const z = evalMag(sig, w, wc, mode);
        const p = project(sig, w, z);
        if (j === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    for (let j = 0; j <= nW; j++) {
      const w = wMin + (j / nW) * (wMax - wMin);
      ctx.strokeStyle = Math.abs(w) < 0.15 ? "#374151" : "#1D222E";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let i = 0; i <= nSig; i++) {
        const sig = sigMin + (i / nSig) * (sigMax - sigMin);
        const z = evalMag(sig, w, wc, mode);
        const p = project(sig, w, z);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    // Resaltar el corte positivo de Fourier (sigma = 0, w >= 0) en verde brillante
    ctx.strokeStyle = "#10B981";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const w = (k / 40) * wMax;
      const z = evalMag(0, w, wc, mode);
      const p = project(0, w, z);
      if (k === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Etiquetas de orientación
    ctx.fillStyle = "#9CA3AF";
    ctx.font = "11px sans-serif";
    const pSig = project(sigMin, 0, 0);
    ctx.fillText("-σ", pSig.x - 14, pSig.y + 12);
    const pJw = project(0, wMax, 0);
    ctx.fillText("+jω", pJw.x - 10, pJw.y + 14);
  }

  // ========================================================================
  // Panel 2: Plano s (Polos ✕ y Ceros ○)
  // ========================================================================
  function drawPZ(wc) {
    const ctx = cvPz.getContext("2d");
    const W = cvPz.width, H = cvPz.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0F1115";
    ctx.fillRect(0, 0, W, H);

    const lim = 4.8;
    const cx = W * 0.68; // Desplazado a la derecha para dar espacio a -sigma
    const cy = H * 0.5;
    const scale = (W * 0.55) / lim;

    // Cuadrícula sutil
    ctx.strokeStyle = "#1E2430";
    ctx.lineWidth = 1;
    for (let v = -4; v <= 2; v++) {
      const x = cx + v * scale;
      if (x > 10 && x < W - 10) {
        ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, H - 12); ctx.stroke();
      }
    }
    for (let v = -3; v <= 3; v++) {
      const y = cy - v * scale;
      if (y > 12 && y < H - 12) {
        ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(W - 10, y); ctx.stroke();
      }
    }

    // Eje real sigma
    ctx.strokeStyle = "#4B5563";
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(10, cy); ctx.lineTo(W - 10, cy); ctx.stroke();
    ctx.setLineDash([]);

    // Eje imaginario jw (corte de Fourier)
    ctx.strokeStyle = "rgba(16, 185, 129, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, 12); ctx.lineTo(cx, H - 12); ctx.stroke();

    ctx.fillStyle = "#9CA3AF";
    ctx.font = "11px sans-serif";
    ctx.fillText("σ", W - 18, cy - 6);
    ctx.fillText("+jω", cx + 6, 20);

    function drawPole(sig, w, label) {
      const px = cx + sig * scale;
      const py = cy - w * scale;
      const r = 6;
      ctx.strokeStyle = "#EF4444";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r);
      ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r);
      ctx.stroke();
      ctx.fillStyle = "#F3F4F6";
      ctx.font = "11px sans-serif";
      ctx.fillText(label, px - 18, py + 20);
    }

    function drawZero(sig, w, label) {
      const px = cx + sig * scale;
      const py = cy - w * scale;
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = "#F3F4F6";
      ctx.font = "11px sans-serif";
      ctx.fillText(label, px + 10, py - 8);
    }

    if (mode === "lpf") {
      drawPole(-wc, 0, `-${wc.toFixed(1)}`);
    } else if (mode === "hpf") {
      drawZero(0, 0, "0");
      drawPole(-wc, 0, `-${wc.toFixed(1)}`);
    } else if (mode === "int") {
      drawPole(0, 0, "0");
    } else {
      drawZero(0, 0, "0");
    }
  }

  // ========================================================================
  // Panel 3: Respuesta en Frecuencia |H(jw)| (Fourier)
  // ========================================================================
  function drawFreq(wc) {
    const ctx = cvFreq.getContext("2d");
    const W = cvFreq.width, H = cvFreq.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0F1115";
    ctx.fillRect(0, 0, W, H);

    const padL = 36, padR = 14, padT = 22, padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const wMax = 5.0;
    const yMax = 2.2;

    // Ejes
    ctx.strokeStyle = "#374151";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, H - padB);
    ctx.lineTo(W - padR, H - padB);
    ctx.stroke();

    // Línea de ganancia = 1.0
    const yOne = H - padB - (1.0 / yMax) * plotH;
    ctx.strokeStyle = "#4B5563";
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(padL, yOne); ctx.lineTo(W - padR, yOne); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#9CA3AF";
    ctx.font = "11px sans-serif";
    ctx.fillText("1.0", 8, yOne + 4);
    ctx.fillText("0", 18, H - padB + 4);
    ctx.fillText("ω (rad/s)", W - 56, H - 8);

    // Curva |H(jw)|
    ctx.strokeStyle = "#10B981";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 140; i++) {
      const w = (i / 140) * wMax;
      const mag = Math.min(evalMag(0, w, wc, mode), yMax);
      const px = padL + (w / wMax) * plotW;
      const py = H - padB - (mag / yMax) * plotH;
      if (!started) { ctx.moveTo(px, py); started = true; }
      else { ctx.lineTo(px, py); }
    }
    ctx.stroke();

    // Marcar frecuencia de corte wc en filtros RC
    if (mode === "lpf" || mode === "hpf") {
      const cx = padL + (wc / wMax) * plotW;
      const cy = H - padB - (0.707 / yMax) * plotH;
      ctx.strokeStyle = "rgba(255, 122, 69, 0.55)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(cx, H - padB); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#FF7A45";
      ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, 2 * Math.PI); ctx.fill();
      ctx.font = "11px sans-serif";
      ctx.fillText(`ωc=${wc.toFixed(1)}`, Math.min(cx + 5, W - 52), cy - 6);
    }
  }

  function updateAll() {
    const wc = parseFloat(sldWc.value);
    const isRC = (mode === "lpf" || mode === "hpf");
    sldWc.disabled = !isRC;
    lblWc.textContent = isRC ? `${wc.toFixed(1)} rad/s` : "No aplica";

    if (mode === "lpf") lblTf.textContent = "H(s) = ωc / (s + ωc)";
    else if (mode === "hpf") lblTf.textContent = "H(s) = s / (s + ωc)";
    else if (mode === "int") lblTf.textContent = "H(s) = 1 / s (Explota en ω=0)";
    else lblTf.textContent = "H(s) = s (Crece sin límite)";

    draw3D(wc);
    drawPZ(wc);
    drawFreq(wc);
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      modeBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      mode = btn.dataset.mode;
      updateAll();
    });
  });

  sldWc.addEventListener("input", updateAll);
  updateAll();
});
