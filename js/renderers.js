/* ==========================================================================
   台灣小四數學課本視覺卡片、SVG 圖解與阿米換裝吉祥物渲染器 (v2)
   ========================================================================== */

(function (global) {
  "use strict";

  const { escapeHtml } = global.MathSolverTW;

  function fmtFracHtml(whole, num, den) {
    let out = "";
    if (whole && whole !== 0) {
      out += `<span class="math-mono" style="font-weight:800;margin-right:2px">${whole}</span>`;
    }
    if (num !== 0) {
      out += `<span class="frac math-mono"><span class="frac-num">${num}</span><span class="frac-den">${den}</span></span>`;
    } else if (!whole) {
      out += `<span class="math-mono" style="font-weight:800">0</span>`;
    }
    return `<span style="display:inline-flex;align-items:center;vertical-align:middle">${out}</span>`;
  }

  // 阿米換裝造型 SVG 吉祥物
  function renderAmiMascotSvg(accessoryId = "none", size = 44) {
    let accSvg = "";
    if (accessoryId === "cap") {
      accSvg = `
        <path d="M16 20 Q32 8 48 20 Z" fill="#0284c7"/>
        <path d="M36 18 L56 22 Q54 26 42 23 Z" fill="#0369a1"/>
        <circle cx="32" cy="12" r="2.2" fill="#fbbf24"/>
      `;
    } else if (accessoryId === "glasses") {
      accSvg = `
        <circle cx="24" cy="31" r="8" fill="none" stroke="#1e293b" stroke-width="2.4"/>
        <circle cx="40" cy="31" r="8" fill="none" stroke="#1e293b" stroke-width="2.4"/>
        <line x1="32" y1="31" x2="32" y2="31" stroke="#1e293b" stroke-width="2.4"/>
        <path d="M31.5 31 Q32 29.5 32.5 31" stroke="#1e293b" stroke-width="2.2" fill="none"/>
      `;
    } else if (accessoryId === "crown") {
      accSvg = `
        <polygon points="18,21 21,9 28,16 32,7 36,16 43,9 46,21" fill="#fbbf24" stroke="#b45309" stroke-width="1.5" stroke-linejoin="round"/>
        <circle cx="32" cy="15" r="2" fill="#ef4444"/>
      `;
    } else if (accessoryId === "wizard") {
      accSvg = `
        <ellipse cx="32" cy="20" rx="22" ry="4.5" fill="#4f46e5"/>
        <polygon points="18,19 32,2 46,19" fill="#6366f1"/>
        <text x="29" y="15" font-size="7" fill="#fde047">★</text>
      `;
    } else if (accessoryId === "astronaut") {
      accSvg = `
        <circle cx="32" cy="34" r="25" fill="#38bdf8" fill-opacity="0.16" stroke="#0284c7" stroke-width="2.4"/>
        <path d="M16 20 Q22 14 29 14" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
      `;
    }

    return `
      <svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
        <circle cx="32" cy="35" r="22" fill="var(--primary)" opacity="0.15"/>
        <path d="M16 27 C16 15, 48 15, 48 27 L50 45 C50 53, 42 57, 32 57 C22 57, 14 53, 14 45 Z" fill="var(--primary)"/>
        <path d="M18 17 L24 23 L15 25 Z" fill="var(--primary)"/>
        <path d="M46 17 L40 23 L49 25 Z" fill="var(--primary)"/>
        <circle cx="24" cy="31" r="6.5" fill="#ffffff"/>
        <circle cx="40" cy="31" r="6.5" fill="#ffffff"/>
        <circle cx="25" cy="31" r="3" fill="#1e293b"/>
        <circle cx="39" cy="31" r="3" fill="#1e293b"/>
        <polygon points="32,34 28,39 36,39" fill="#fbbf24"/>
        <path d="M23 46 Q32 52 41 46" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
        ${accSvg}
      </svg>
    `;
  }

  // 1. 整數四則逐次減項卡片
  function renderMixedOpsCard(solved, revealCount = null) {
    const stepsToShow = revealCount === null ? solved.steps : solved.steps.slice(0, revealCount);
    const rowsHtml = stepsToShow.map((st, idx) => `
      <div class="mixed-row">
        <div class="math-mono" style="font-size:1.05rem">
          ${idx === 0
            ? `<span style="display:inline-block;width:22px"></span>`
            : `<span style="display:inline-block;width:22px;font-weight:800;color:var(--primary)">=</span>`}
          <span>${st.exprBeforeHtml}</span>
        </div>
        <span class="rule-chip">${escapeHtml(st.ruleLabel)}：${escapeHtml(st.subExpr)}</span>
      </div>
    `).join("");

    const finalRow = (revealCount === null || revealCount >= solved.steps.length)
      ? `<div class="math-mono" style="padding-top:6px;font-size:1.12rem;font-weight:800;color:var(--success)">
           <span style="display:inline-block;width:22px;color:var(--primary)">=</span>${solved.answer}
         </div>`
      : `<div class="math-mono" style="padding-top:6px;font-size:1.05rem;color:var(--text-muted)">
           <span style="display:inline-block;width:22px;color:var(--primary)">=</span>${stepsToShow.length ? escapeHtml(stepsToShow[stepsToShow.length - 1].exprAfterPlain) : escapeHtml(solved.original)}
         </div>`;

    return `
      <div class="tb-card">
        <div class="tb-head">
          <span>📝 逐次減項（遞等式）標準寫法</span>
          <span class="math-mono" style="color:var(--text-muted)">${solved.standardCode}</span>
        </div>
        <div class="tb-inner">
          ${rowsHtml}
          ${finalRow}
        </div>
      </div>
    `;
  }

  // 2. 台灣課本直式除法卡片
  function renderLongDivisionCard(solved) {
    const cols = solved.totalCols;
    const cellStyle = "display:inline-block;width:24px;text-align:center;";

    const qRow = solved.qChars.map(c => `<span style="${cellStyle}font-weight:800;color:var(--primary)">${c === " " ? "&nbsp;" : c}</span>`).join("");
    const dRow = solved.digits.map((d, idx) => {
      const cancelled = solved.zeroCancel && idx >= cols - solved.zeroCancel.zerosRemoved;
      return `<span style="${cellStyle}font-weight:800">${cancelled ? `<span class="strike-zero">${d}</span>` : d}</span>`;
    }).join("");

    const divStr = String(solved.divisor);
    const divisorHtml = solved.zeroCancel
      ? divStr.slice(0, divStr.length - solved.zeroCancel.zerosRemoved) +
        divStr.slice(divStr.length - solved.zeroCancel.zerosRemoved).split("").map(z => `<span class="strike-zero">${z}</span>`).join("")
      : divStr;

    function alignNum(num, colEnd, extraStyle = "") {
      const s = String(num);
      const startCol = colEnd - s.length + 1;
      let out = "";
      for (let c = 0; c < cols; c++) {
        const ch = (c >= startCol && c <= colEnd) ? s[c - startCol] : "&nbsp;";
        out += `<span style="${cellStyle}${extraStyle}">${ch}</span>`;
      }
      return out;
    }

    const workRows = solved.rows.map((r, i) => {
      const partialLine = i === 0 ? "" : `<div style="line-height:1.25">${alignNum(r.partial, r.colEnd)}</div>`;
      const prodLine = `<div style="line-height:1.25;border-bottom:1.5px solid var(--text);display:inline-block">${alignNum(r.product, r.colEnd, "color:var(--text-muted);")}</div>`;
      const remLine = i === solved.rows.length - 1
        ? `<div style="line-height:1.25;padding-top:2px">${alignNum(r.rem, r.colEnd, "font-weight:800;color:var(--error);")}</div>`
        : "";
      return `${partialLine}<div>${prodLine}</div>${remLine}`;
    }).join("");

    const zeroTip = solved.zeroCancel ? `
      <div class="callout callout-warn">
        <b>⚠️ 末位消 0 餘數陷阱提醒：</b>同時劃掉 ${solved.zeroCancel.zerosRemoved} 個 0 算成
        <span class="math-mono" style="font-weight:800">${solved.zeroCancel.reducedDividend} ÷ ${solved.zeroCancel.reducedDivisor} = ${solved.zeroCancel.reducedQuotient} ... ${solved.zeroCancel.reducedRemainder}</span>；
        ${solved.zeroCancel.reducedRemainder > 0
          ? `但真正的餘數要補回劃掉的 0 → <b>餘數是 ${solved.zeroCancel.actualRemainder}，不是 ${solved.zeroCancel.reducedRemainder}！</b>`
          : `剛好整除，餘數為 0。`}
      </div>
    ` : "";

    return `
      <div class="tb-card">
        <div class="tb-head">
          <span>➗ 台灣課本直式除法卡片</span>
          <span class="math-mono" style="color:var(--primary)">${escapeHtml(solved.horizontal)}</span>
        </div>
        <div class="tb-inner">
          <div class="math-mono" style="display:inline-flex;align-items:flex-start;font-size:1.12rem">
            <div style="padding:24px 8px 0 0;font-weight:800;text-align:right;min-width:40px">${divisorHtml}</div>
            <div>
              <div style="padding-left:4px;line-height:1.25">${qRow}</div>
              <div class="long-div-bracket" style="padding:2px 0 0 4px;line-height:1.25">${dRow}</div>
              <div style="padding:2px 0 0 6px">${workRows}</div>
            </div>
          </div>
        </div>
        ${solved.estTip ? `<div style="font-size:0.88rem;color:var(--text-muted)">💡 <b>試商小幫手：</b>${escapeHtml(solved.estTip)}</div>` : ""}
        ${zeroTip}
        <div class="callout callout-ok" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px">
          <span>✅ 驗算（商 × 除數 + 餘數）：<b class="math-mono">${escapeHtml(solved.verifyFormula)}</b></span>
          <span style="color:var(--success);font-weight:700">餘數 ${solved.remainder} &lt; 除數 ${solved.divisor}</span>
        </div>
      </div>
    `;
  }

  // 3. 帶分數披薩 SVG 卡片
  function renderFractionPizzaSvg(whole, num, den) {
    const totalSlices = whole * den + num;
    const circles = Math.max(1, Math.min(5, Math.ceil(totalSlices / den)));
    const size = 58, r = 24, cx = 29, cy = 29;
    let svgs = "";
    let rem = totalSlices;

    for (let c = 0; c < circles; c++) {
      const filled = Math.min(den, Math.max(0, rem));
      rem -= filled;
      let slices = "";
      for (let s = 0; s < den; s++) {
        const a1 = (s * 2 * Math.PI) / den - Math.PI / 2;
        const a2 = ((s + 1) * 2 * Math.PI) / den - Math.PI / 2;
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const x2 = cx + r * Math.cos(a2);
        const y2 = cy + r * Math.sin(a2);
        const largeArc = (a2 - a1) > Math.PI ? 1 : 0;
        const fill = s < filled ? "var(--primary)" : "var(--surface-alt)";
        slices += `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${fill}" fill-opacity="${s < filled ? "0.8" : "1"}" stroke="var(--border)" stroke-width="1.2"/>`;
      }
      svgs += `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${slices}<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--text)" stroke-width="1.2" opacity="0.45"/></svg>`;
    }
    return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">${svgs}</div>`;
  }

  function renderFractionCard(solved) {
    const stepsHtml = solved.steps.map(s => `
      <div class="tb-inner" style="font-size:0.88rem">
        <div style="font-weight:800;color:var(--primary);margin-bottom:2px">${escapeHtml(s.label)}</div>
        <div>${escapeHtml(s.summary)} → ${fmtFracHtml(s.w, s.n, s.d)}</div>
      </div>
    `).join("");

    return `
      <div class="tb-card">
        <div class="tb-head">
          <span>🍕 帶分數視覺圖解（向整數借 1 / 滿 1 進位）</span>
          <span class="math-mono" style="color:var(--text-muted)">${solved.standardCode}</span>
        </div>
        <div class="tb-inner" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
          <div style="font-size:1.1rem">
            ${fmtFracHtml(solved.w1, solved.n1, solved.den)}
            <span style="margin:0 6px;font-weight:800">${solved.op}</span>
            ${fmtFracHtml(solved.w2, solved.n2, solved.den)}
            <span style="margin:0 6px;font-weight:800">=</span>
            <span style="color:var(--success)">${fmtFracHtml(solved.resW, solved.resN, solved.den)}</span>
          </div>
          ${renderFractionPizzaSvg(solved.resW, solved.resN, solved.den)}
        </div>
        ${stepsHtml}
        ${solved.isReducible ? `
          <div class="callout callout-info">
            ✅ <b>小四課綱友善判定：</b>保留 ${fmtFracHtml(solved.resW, solved.resN, solved.den)} 即為滿分答案（約分到最簡分數是五年級課程）。
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderFractionSpecialCard(solved) {
    const stepsHtml = solved.steps.map(s => `
      <div class="tb-inner" style="font-size:0.88rem">
        <div style="font-weight:800;color:var(--primary);margin-bottom:2px">${escapeHtml(s.label)}</div>
        <div>${escapeHtml(s.summary)} → ${fmtFracHtml(s.w, s.n, s.d)}</div>
      </div>
    `).join("");
    const leftHtml = solved.mode === "mul-int"
      ? `${fmtFracHtml(0, solved.n1, solved.den)} <span style="margin:0 6px;font-weight:800">× ${solved.mult} =</span>`
      : `${fmtFracHtml(solved.w1, solved.n1, solved.den)} <span style="margin:0 6px;font-weight:800">=</span>`;

    return `
      <div class="tb-card">
        <div class="tb-head">
          <span>🍕 ${escapeHtml(solved.title)}</span>
          <span class="math-mono" style="color:var(--text-muted)">${solved.standardCode}</span>
        </div>
        <div class="tb-inner" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px">
          <div style="font-size:1.1rem">
            ${leftHtml}
            <span style="color:var(--success)">${fmtFracHtml(solved.resW, solved.resN, solved.den)}</span>
          </div>
          ${renderFractionPizzaSvg(solved.resW, solved.resN, solved.den)}
        </div>
        ${stepsHtml}
      </div>
    `;
  }

  // 4. 二位小數直式卡片
  function renderDecimalCard(solved) {
    if (solved.op === "×") {
      const resDisplay = solved.hasTrailingZeroTrim
        ? `${escapeHtml(solved.fullResult)} → 劃掉末尾 0 得 <b style="color:var(--success)">${escapeHtml(solved.trimmedResult)}</b>`
        : `<b style="color:var(--success)">${escapeHtml(solved.trimmedResult)}</b>`;

      return `
        <div class="tb-card">
          <div class="tb-head">
            <span>📐 二位小數 × 整數直式（末位靠右對齊）</span>
            <span class="math-mono" style="color:var(--text-muted)">${solved.standardCode}</span>
          </div>
          <div class="tb-inner" style="display:flex;flex-wrap:wrap;align-items:center;gap:16px">
            <div class="math-mono" style="font-size:1.18rem;text-align:right;border-right:2px dashed var(--primary);padding-right:8px">
              <div>${escapeHtml(solved.a)}</div>
              <div style="border-bottom:2px solid var(--text);padding-bottom:2px"><span style="margin-right:10px;color:var(--text-muted)">×</span>${escapeHtml(solved.b)}</div>
              <div style="padding-top:3px;font-weight:800;color:var(--success)">${escapeHtml(solved.fullResult)}</div>
            </div>
            <div style="font-size:0.88rem;flex:1;min-width:160px;display:flex;flex-direction:column;gap:4px">
              <div style="font-weight:800">對位重點（跟加減法不同！）：</div>
              <div style="color:var(--text-muted)">1. 乘法直式看<b>右側虛線</b>靠右對齊。</div>
              <div style="color:var(--text-muted)">2. 算完從右往左數 <b>${solved.decPlaces} 位</b>點上小數點。</div>
              <div>3. 結果：${resDisplay}</div>
            </div>
          </div>
        </div>
      `;
    }

    const [intA, fracA = ""] = solved.padA.split(".");
    const [intB, fracB = ""] = solved.padB.split(".");
    const [intR, fracR = ""] = solved.fullResult.split(".");

    return `
      <div class="tb-card">
        <div class="tb-head">
          <span>📍 二位小數加減直式（小數點垂直對齊）</span>
          <span class="math-mono" style="color:var(--text-muted)">${solved.standardCode}</span>
        </div>
        <div class="tb-inner" style="display:flex;flex-wrap:wrap;align-items:center;gap:16px">
          <table class="math-mono" style="font-size:1.18rem;border-collapse:collapse">
            <tr>
              <td style="padding-right:8px"></td>
              <td style="text-align:right;font-weight:700">${escapeHtml(intA)}</td>
              <td style="text-align:center;font-weight:800;color:var(--error);padding:0 3px;border-left:1px dashed var(--error);border-right:1px dashed var(--error)">.</td>
              <td style="text-align:left;font-weight:700;${solved.paddedA ? "color:var(--accent)" : ""}">${escapeHtml(fracA)}</td>
            </tr>
            <tr style="border-bottom:2px solid var(--text)">
              <td style="padding-right:8px;font-weight:800;color:var(--text-muted)">${solved.op}</td>
              <td style="text-align:right;font-weight:700">${escapeHtml(intB)}</td>
              <td style="text-align:center;font-weight:800;color:var(--error);padding:0 3px;border-left:1px dashed var(--error);border-right:1px dashed var(--error)">.</td>
              <td style="text-align:left;font-weight:700;${solved.paddedB ? "color:var(--accent)" : ""}">${escapeHtml(fracB)}</td>
            </tr>
            <tr>
              <td></td>
              <td style="text-align:right;font-weight:800;color:var(--success);padding-top:4px">${escapeHtml(intR)}</td>
              <td style="text-align:center;font-weight:800;color:var(--error);padding:4px 3px 0;border-left:1px dashed var(--error);border-right:1px dashed var(--error)">.</td>
              <td style="text-align:left;font-weight:800;color:var(--success);padding-top:4px">${escapeHtml(fracR)}</td>
            </tr>
          </table>
          <div style="font-size:0.88rem;flex:1;min-width:160px;display:flex;flex-direction:column;gap:4px">
            <div style="font-weight:800">小數點對齊檢查：</div>
            <div style="color:var(--text-muted)">• 紅色虛線把所有小數點排成一直線。</div>
            ${solved.paddedA || solved.paddedB ? `<div style="color:var(--accent);font-weight:700">• 藍色數字是自動補上的 0（整齊對位）！</div>` : ""}
            ${solved.hasTrailingZeroTrim ? `<div>• 末尾 0 可簡寫為 <b>${escapeHtml(solved.trimmedResult)}</b>。</div>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  // 5. 時間 60 進位直式卡片
  function renderTimeCard(solved) {
    const borrowHint = solved.borrowed
      ? `<div class="math-mono" style="font-size:0.88rem;color:var(--error);font-weight:800;display:flex;justify-content:center;gap:44px;padding-bottom:2px">
           <span>${solved.h1 - 1}</span><span>+60</span>
         </div>`
      : "";
    const carryRow = solved.carried
      ? `<tr style="color:var(--text-muted);font-size:0.95rem">
           <td></td>
           <td style="text-align:center;padding:3px 0">${solved.h1 + solved.h2}</td>
           <td style="text-align:center;padding:3px 0">${solved.rawSumM} <span style="font-size:0.85rem;color:var(--primary)">(滿60進1)</span></td>
         </tr>`
      : "";

    return `
      <div class="tb-card">
        <div class="tb-head">
          <span>⏰ 時間複名數直式（60 進位）</span>
          <span class="math-mono" style="color:var(--text-muted)">${solved.standardCode}</span>
        </div>
        <div class="tb-inner">
          ${borrowHint}
          <table class="math-mono" style="width:100%;max-width:270px;margin:0 auto;font-size:1.12rem;border-collapse:collapse">
            <thead>
              <tr style="font-size:0.88rem;color:var(--text-muted);border-bottom:1px solid var(--border)">
                <th style="width:30px"></th>
                <th style="padding:4px;text-align:center">時</th>
                <th style="padding:4px;text-align:center">分</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td></td>
                <td style="text-align:center;padding:4px;font-weight:700">${solved.borrowed ? `<span class="borrow-strike">${solved.h1}</span>` : solved.h1}</td>
                <td style="text-align:center;padding:4px;font-weight:700">${solved.m1}</td>
              </tr>
              <tr style="border-bottom:2px solid var(--text)">
                <td style="text-align:center;font-weight:800;color:var(--text-muted)">${solved.op}</td>
                <td style="text-align:center;padding:4px;font-weight:700">${solved.h2}</td>
                <td style="text-align:center;padding:4px;font-weight:700">${solved.m2}</td>
              </tr>
              ${carryRow}
              <tr>
                <td></td>
                <td style="text-align:center;padding-top:6px;font-weight:800;color:var(--success)">${solved.resH}</td>
                <td style="text-align:center;padding-top:6px;font-weight:800;color:var(--success)">${solved.resM}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style="font-size:0.88rem;color:var(--text-muted)">
          ${solved.borrowed
            ? `💡 借 1 小時 = 借 <b>60 分</b>（不是 10！），先算 ${solved.m1} + 60 - ${solved.m2} = ${solved.resM} 分。`
            : solved.carried
              ? `💡 分鐘合計 ${solved.rawSumM} 分，滿 60 分進位成 1 小時，剩 ${solved.resM} 分。`
              : `💡 答案：<b>${solved.resH} 時 ${solved.resM} 分</b>。`}
        </div>
      </div>
    `;
  }

  // 6. 大數位值與概數卡片
  function renderApproxCard(solved) {
    const s = String(solved.num).padStart(8, " ");
    const labels = ["千萬", "百萬", "十萬", "萬", "千", "百", "十", "個"];
    const targetIdx = { 10000: 3, 1000: 4, 100: 5, 10: 6 }[solved.placeUnit] ?? -1;

    const thCells = labels.map((l, i) => `
      <th style="padding:4px 5px;font-size:0.84rem;border:1px solid var(--border);background:${i < 4 ? "var(--secondary)" : "var(--surface-alt)"};color:${i === targetIdx ? "var(--primary)" : "var(--text-muted)"}">${l}</th>
    `).join("");

    const tdCells = s.split("").map((ch, i) => `
      <td style="padding:6px;text-align:center;font-weight:800;border:1px solid var(--border);${i === targetIdx ? "background:var(--warning-bg);color:var(--warning);" : ""}">${ch === " " ? "" : ch}</td>
    `).join("");

    return `
      <div class="tb-card">
        <div class="tb-head">
          <span>🔢 大數四位分級與概數（${escapeHtml(solved.methodLabel)}）</span>
          <span class="math-mono" style="color:var(--primary)">${escapeHtml(solved.formula)}</span>
        </div>
        <div class="tb-inner">
          <table class="math-mono" style="width:100%;border-collapse:collapse;font-size:1.02rem">
            <thead>
              <tr>
                <th colspan="4" style="font-size:0.84rem;padding:2px;color:var(--secondary-fg)">萬級</th>
                <th colspan="4" style="font-size:0.84rem;padding:2px;color:var(--text-muted)">個級</th>
              </tr>
              <tr>${thCells}</tr>
            </thead>
            <tbody><tr>${tdCells}</tr></tbody>
          </table>
        </div>
        <div class="callout callout-info">
          <b>🎯 取概數判斷：</b>${escapeHtml(solved.reason)}<br>
          四位分級讀法：<b>${escapeHtml(solved.twGrouping)}</b> → 近似值 <b class="math-mono">${escapeHtml(solved.formula)}</b>
        </div>
      </div>
    `;
  }

  // 7. 周長與面積 SVG 卡片
  function renderAreaCard(solved) {
    const maxDim = Math.max(solved.width, solved.height);
    const scaleW = Math.max(76, Math.round((solved.width / maxDim) * 145));
    const scaleH = Math.max(58, Math.round((solved.height / maxDim) * 104));
    const showGrid = solved.width <= 12 && solved.height <= 12;

    let gridLines = "";
    if (showGrid) {
      for (let i = 1; i < solved.width; i++) {
        const x = 35 + (i * scaleW) / solved.width;
        gridLines += `<line x1="${x.toFixed(1)}" y1="26" x2="${x.toFixed(1)}" y2="${26 + scaleH}" stroke="var(--accent)" stroke-width="0.9" opacity="0.45"/>`;
      }
      for (let j = 1; j < solved.height; j++) {
        const y = 26 + (j * scaleH) / solved.height;
        gridLines += `<line x1="35" y1="${y.toFixed(1)}" x2="${35 + scaleW}" y2="${y.toFixed(1)}" stroke="var(--accent)" stroke-width="0.9" opacity="0.45"/>`;
      }
    }

    const svgW = scaleW + 100;
    const svgH = scaleH + 54;

    return `
      <div class="tb-card">
        <div class="tb-head">
          <span>🟦 ${solved.isSquare ? "正方形" : "長方形"}周長與面積圖解</span>
          <span class="math-mono" style="color:var(--text-muted)">${solved.standardCode}</span>
        </div>
        <div class="tb-inner" style="display:flex;flex-wrap:wrap;align-items:center;gap:14px">
          <svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" style="flex-shrink:0">
            <rect x="35" y="26" width="${scaleW}" height="${scaleH}" fill="var(--accent)" fill-opacity="0.18" stroke="var(--primary)" stroke-width="3" rx="2"/>
            ${gridLines}
            <text x="${35 + scaleW / 2}" y="18" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text)">長 ${solved.width} ${solved.unit}</text>
            <text x="${43 + scaleW}" y="${26 + scaleH / 2 + 4}" text-anchor="start" font-size="13" font-weight="700" fill="var(--text)">寬 ${solved.height} ${solved.unit}</text>
          </svg>
          <div style="font-size:0.88rem;flex:1;min-width:170px;display:flex;flex-direction:column;gap:6px">
            <div style="padding:7px 9px;border-radius:8px;border:1px solid var(--primary);background:var(--secondary)">
              <b>🟠 周長（外框繞一圈）：</b><br>
              <span class="math-mono" style="font-weight:800">${escapeHtml(solved.periFormula)}</span>
            </div>
            <div style="padding:7px 9px;border-radius:8px;border:1px solid var(--accent);background:var(--accent-bg)">
              <b>🔵 面積（裡面鋪滿格子）：</b><br>
              <span class="math-mono" style="font-weight:800">${escapeHtml(solved.areaFormula)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // 8. 角度與鐘面旋轉角 SVG 卡片（支援順時針 & 逆時針！）
  function renderAngleCard(solved) {
    let svgHtml = "";
    if (solved.mode === "clock") {
      const cx = 64, cy = 64, r = 52;
      const isCCW = solved.direction === "ccw";
      const startDeg = (solved.startHour % 12) * 30 - 90;
      const endDeg = isCCW ? startDeg - solved.degrees : startDeg + solved.degrees;
      const toRad = d => (d * Math.PI) / 180;
      const x1 = cx + 38 * Math.cos(toRad(startDeg));
      const y1 = cy + 38 * Math.sin(toRad(startDeg));
      const x2 = cx + 38 * Math.cos(toRad(endDeg));
      const y2 = cy + 38 * Math.sin(toRad(endDeg));
      const largeArc = solved.degrees > 180 ? 1 : 0;
      const sweep = isCCW ? 0 : 1;
      const sectorColor = isCCW ? "var(--accent)" : "var(--primary)";
      const sector = solved.degrees === 360
        ? `<circle cx="${cx}" cy="${cy}" r="38" fill="${sectorColor}" fill-opacity="0.24"/>`
        : `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A 38 38 0 ${largeArc} ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${sectorColor}" fill-opacity="0.26"/>`;

      let nums = "";
      for (let h = 1; h <= 12; h++) {
        const a = toRad(h * 30 - 90);
        const nx = cx + 43 * Math.cos(a);
        const ny = cy + 43 * Math.sin(a) + 4;
        nums += `<text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text-muted)">${h}</text>`;
      }

      svgHtml = `
        <svg width="128" height="128" viewBox="0 0 128 128" style="flex-shrink:0">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--surface-alt)" stroke="var(--border)" stroke-width="2"/>
          ${sector}
          ${nums}
          <line x1="${cx}" y1="${cy}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="var(--text-muted)" stroke-width="2.5" stroke-dasharray="3 2"/>
          <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${sectorColor}" stroke-width="3" stroke-linecap="round"/>
          <circle cx="${cx}" cy="${cy}" r="3.5" fill="${sectorColor}"/>
        </svg>
      `;
    } else {
      const cx = 78, cy = 80, r = 56;
      const kRad = (solved.knownAngle * Math.PI) / 180;
      const bRad = (solved.baseAngle * Math.PI) / 180;
      const kx = cx + r * Math.cos(-kRad);
      const ky = cy + r * Math.sin(-kRad);
      const bx = cx + r * Math.cos(-bRad);
      const by = cy + r * Math.sin(-bRad);
      const largeKnown = solved.knownAngle > 180 ? 1 : 0;
      const largeUnk = solved.unknownAngle > 180 ? 1 : 0;

      svgHtml = `
        <svg width="156" height="102" viewBox="0 0 156 102" style="flex-shrink:0">
          <path d="M ${cx} ${cy} L ${cx + r} ${cy} A ${r} ${r} 0 ${largeKnown} 0 ${kx.toFixed(1)} ${ky.toFixed(1)} Z" fill="var(--accent)" fill-opacity="0.25"/>
          <path d="M ${cx} ${cy} L ${kx.toFixed(1)} ${ky.toFixed(1)} A ${r} ${r} 0 ${largeUnk} 0 ${bx.toFixed(1)} ${by.toFixed(1)} Z" fill="var(--primary)" fill-opacity="0.25"/>
          <line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="var(--text)" stroke-width="2"/>
          <line x1="${cx}" y1="${cy}" x2="${kx.toFixed(1)}" y2="${ky.toFixed(1)}" stroke="var(--primary)" stroke-width="2.5"/>
          <line x1="${cx}" y1="${cy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="var(--text)" stroke-width="2"/>
          <text x="${cx + 18}" y="${cy - 8}" font-size="13" font-weight="700" fill="var(--accent)">${solved.knownAngle}°</text>
          <text x="${cx - 34}" y="${cy - 18}" font-size="13" font-weight="800" fill="var(--primary)">${solved.unknownAngle}°</text>
        </svg>
      `;
    }

    return `
      <div class="tb-card">
        <div class="tb-head">
          <span>📐 ${solved.mode === "clock" ? `鐘面${solved.dirLabel || "順時針"}旋轉角圖解` : "角度合成與拆分圖解"}</span>
          <span class="math-mono" style="color:var(--primary)">${escapeHtml(solved.formula)}</span>
        </div>
        <div class="tb-inner" style="display:flex;flex-wrap:wrap;align-items:center;gap:14px">
          ${svgHtml}
          <div style="font-size:0.88rem;flex:1;min-width:155px;line-height:1.6">
            <div style="font-weight:800;font-size:1.05rem;color:var(--success);margin-bottom:4px" class="math-mono">${escapeHtml(solved.formula)}</div>
            <div>${escapeHtml(solved.explanation)}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderTextbookCard(solved, revealCount = null) {
    if (!solved || !solved.ok) return "";
    if (solved.type === "mixed") return renderMixedOpsCard(solved, revealCount);
    if (solved.type === "div") return renderLongDivisionCard(solved);
    if (solved.type === "frac") return renderFractionCard(solved);
    if (solved.type === "frac-special") return renderFractionSpecialCard(solved);
    if (solved.type === "dec") return renderDecimalCard(solved);
    if (solved.type === "time") return renderTimeCard(solved);
    if (solved.type === "approx") return renderApproxCard(solved);
    if (solved.type === "area") return renderAreaCard(solved);
    if (solved.type === "angle") return renderAngleCard(solved);
    return "";
  }

  global.MathRenderersTW = {
    fmtFracHtml,
    renderAmiMascotSvg,
    renderFractionPizzaSvg,
    renderTextbookCard
  };
})(window);
