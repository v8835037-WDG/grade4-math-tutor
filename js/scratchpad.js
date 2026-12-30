/* ==========================================================================
   平板手寫草稿計算紙 (Pointer Events Canvas) & 台灣中文語音朗讀 (Web Speech API)
   ========================================================================== */

(function (global) {
  "use strict";

  // 1. 中文數學語音朗讀（自動把數學符號轉成台灣小學念法）
  function normalizeForSpeech(text) {
    return String(text || "")
      .replace(/`/g, "")
      .replace(/\*\*/g, "")
      .replace(/(\d+)\s*又\s*(\d+)\s*\/\s*(\d+)/g, "$1 又 $3 分之 $2")
      .replace(/(\d+)\s*\/\s*(\d+)/g, "$2 分之 $1")
      .replace(/÷/g, " 除以 ")
      .replace(/×/g, " 乘以 ")
      .replace(/≈/g, " 大約等於 ")
      .replace(/=/g, " 等於 ")
      .replace(/°/g, " 度")
      .replace(/\.\.\./g, " 餘 ")
      .replace(/[🔍🎉✨⚠️💡🎨😈🐞🧭📘📝🎲⭐⏰🍕📏📐🟦🔢🎯🌈📕🛡️]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  let speaking = false;

  function speakText(rawText, onStateChange) {
    if (!("speechSynthesis" in window)) {
      if (onStateChange) onStateChange(false, "此瀏覽器不支援語音朗讀");
      return;
    }
    window.speechSynthesis.cancel();
    if (speaking) {
      speaking = false;
      if (onStateChange) onStateChange(false);
      return;
    }
    const clean = normalizeForSpeech(rawText);
    if (!clean) return;

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "zh-TW";
    utter.rate = 0.95;
    utter.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices() || [];
    const twVoice = voices.find(v => /zh[-_]TW/i.test(v.lang)) || voices.find(v => /zh/i.test(v.lang));
    if (twVoice) utter.voice = twVoice;

    utter.onstart = () => {
      speaking = true;
      if (onStateChange) onStateChange(true);
    };
    utter.onend = () => {
      speaking = false;
      if (onStateChange) onStateChange(false);
    };
    utter.onerror = () => {
      speaking = false;
      if (onStateChange) onStateChange(false);
    };
    window.speechSynthesis.speak(utter);
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    speaking = false;
  }

  // 2. 平板觸控／Apple Pencil 手寫草稿計算紙
  function initScratchpad({ canvasId, colorBtnsSelector, eraserBtnId, undoBtnId, clearBtnId }) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");

    let drawing = false;
    let mode = "pen"; // 'pen' | 'eraser'
    let penColor = "#1e293b";
    let penWidth = 3.2;
    const strokes = [];
    let currentStroke = null;

    function resizeCanvas() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(260, Math.floor(rect.width));
      const h = 250;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redrawAll();
    }

    function drawGrid(w, h) {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      ctx.fillStyle = isDark ? "#181d27" : "#fffdf7";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(100, 116, 139, 0.16)";
      ctx.lineWidth = 1;
      const step = 24;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    }

    function drawStroke(st) {
      if (!st.points.length) return;
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = st.width;
      if (st.mode === "eraser") {
        ctx.strokeStyle = isDark ? "#181d27" : "#fffdf7";
      } else {
        ctx.strokeStyle = (st.color === "#1e293b" && isDark) ? "#f1f5f9" : st.color;
      }
      ctx.beginPath();
      ctx.moveTo(st.points[0].x, st.points[0].y);
      for (let i = 1; i < st.points.length; i++) {
        ctx.lineTo(st.points[i].x, st.points[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    function redrawAll() {
      const w = parseFloat(canvas.style.width) || 320;
      const h = parseFloat(canvas.style.height) || 250;
      drawGrid(w, h);
      for (const st of strokes) drawStroke(st);
    }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvas.addEventListener("pointerdown", e => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      drawing = true;
      const pt = getPos(e);
      currentStroke = {
        mode,
        color: penColor,
        width: mode === "eraser" ? 18 : penWidth,
        points: [pt]
      };
      strokes.push(currentStroke);
      drawStroke(currentStroke);
    });

    canvas.addEventListener("pointermove", e => {
      if (!drawing || !currentStroke) return;
      e.preventDefault();
      const pt = getPos(e);
      const prev = currentStroke.points[currentStroke.points.length - 1];
      currentStroke.points.push(pt);
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = currentStroke.width;
      ctx.strokeStyle = currentStroke.mode === "eraser"
        ? (isDark ? "#181d27" : "#fffdf7")
        : ((currentStroke.color === "#1e293b" && isDark) ? "#f1f5f9" : currentStroke.color);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
    });

    function endDraw() {
      drawing = false;
      currentStroke = null;
    }
    canvas.addEventListener("pointerup", endDraw);
    canvas.addEventListener("pointercancel", endDraw);

    const colorBtns = document.querySelectorAll(colorBtnsSelector);
    const eraserBtn = document.getElementById(eraserBtnId);

    colorBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        mode = "pen";
        penColor = btn.dataset.penColor;
        colorBtns.forEach(b => b.classList.toggle("active-pen", b === btn));
        if (eraserBtn) eraserBtn.classList.remove("btn-primary");
      });
    });

    if (eraserBtn) {
      eraserBtn.addEventListener("click", () => {
        mode = "eraser";
        colorBtns.forEach(b => b.classList.remove("active-pen"));
        eraserBtn.classList.add("btn-primary");
      });
    }

    const undoBtn = document.getElementById(undoBtnId);
    if (undoBtn) {
      undoBtn.addEventListener("click", () => {
        strokes.pop();
        redrawAll();
      });
    }

    const clearBtn = document.getElementById(clearBtnId);
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        strokes.length = 0;
        redrawAll();
      });
    }

    window.addEventListener("resize", () => {
      if (canvas.offsetParent !== null) resizeCanvas();
    });

    return {
      resize: resizeCanvas,
      redraw: redrawAll,
      clear: () => { strokes.length = 0; redrawAll(); }
    };
  }

  global.AmiTools = {
    speakText,
    stopSpeaking,
    initScratchpad
  };
})(window);
