/* ==========================================================================
   台灣 108 課綱國小四年級數學運算引擎 (Pedagogical Solver Engine v2)
   嚴格遵守台灣國小現場教法：
   - R-4-1 / R-4-2：整數四則逐次減項（禁負數、禁未知數 x、禁連等式）
   - N-4-2：多位數直式除法、末位消 0 餘數還原、估商與驗算
   - N-4-5 / N-4-6：帶分數向整數借 1、假分數↔帶分數、分數×整數、等值分數
   - N-4-7：二位小數加減對齊小數點、小數 × 整數末位靠右（禁小數 × 小數）
   - N-4-13：時間複名數 60 進位與 24 小時制
   - N-4-1 / N-4-4：一億以內大數四位分級與概數三法（四捨五入／無條件進入／捨去）
   - N-4-11 / S-4-3：長方形／正方形周長與面積
   - S-4-1 / S-4-2：角度合成（直角/平角/周角）與鐘面順／逆時針旋轉角
   ========================================================================== */

(function (global) {
  "use strict";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    return b === 0 ? a : gcd(b, a % b);
  }

  // 1. 整數四則與併式（逐次減項）
  function solveMixedOpsTW(rawInput) {
    const cleaned = String(rawInput || "")
      .replace(/\s+/g, "")
      .replace(/（/g, "(")
      .replace(/）/g, ")")
      .replace(/\*/g, "×")
      .replace(/\//g, "÷")
      .replace(/－/g, "-")
      .replace(/＋/g, "+");

    if (!cleaned) {
      return { ok: false, blocked: false, reason: "請輸入整數四則算式，例如：(24 - 6) ÷ 3" };
    }
    if (/[a-zA-Z=]/.test(cleaned)) {
      if (cleaned.includes("=") && !/[a-zA-Z]/.test(cleaned)) {
        return {
          ok: false,
          blocked: true,
          guardrail: "禁止連等式格式錯誤（R-4-1）",
          reason: "輸入算式時不需要寫等號「=」喔！逐次減項要把等號對齊在下一行最左邊，不可以連寫兩個等號。"
        };
      }
      return {
        ok: false,
        blocked: true,
        guardrail: "超綱攔截：禁止使用未知數代數（國中範圍）",
        reason: "偵測到英文字母（例如 x）或方程式！台灣小四不設未知數，應用題會以畫圖或加減／乘除互逆引導。"
      };
    }
    if (!/^[0-9+\-×÷()]+$/.test(cleaned)) {
      return { ok: false, blocked: false, reason: "請使用整數與 +、-、×、÷、( ) 符號。" };
    }

    const tokens = [];
    let i = 0;
    while (i < cleaned.length) {
      const ch = cleaned[i];
      if (/[0-9]/.test(ch)) {
        let numStr = "";
        while (i < cleaned.length && /[0-9]/.test(cleaned[i])) numStr += cleaned[i++];
        tokens.push({ type: "num", val: parseInt(numStr, 10) });
      } else {
        if (ch === "-" && (tokens.length === 0 || tokens[tokens.length - 1].type === "op" || tokens[tokens.length - 1].val === "(")) {
          return {
            ok: false,
            blocked: true,
            guardrail: "超綱攔截：小四尚未學習負數",
            reason: "算式中出現負數！小四僅學習 0 與正數，負數屬於國中課程。"
          };
        }
        tokens.push({ type: ch === "(" || ch === ")" ? "paren" : "op", val: ch });
        i++;
      }
    }

    let depth = 0;
    for (const t of tokens) {
      if (t.val === "(") depth++;
      if (t.val === ")") depth--;
      if (depth < 0) return { ok: false, blocked: false, reason: "括號沒有成對喔！" };
    }
    if (depth !== 0) return { ok: false, blocked: false, reason: "括號缺少右括號「)」喔！" };

    function plainTokens(arr) {
      return arr
        .map(t => (t.type === "op" ? ` ${t.val} ` : String(t.val)))
        .join("")
        .replace(/\(\s+/g, "(")
        .replace(/\s+\)/g, ")");
    }

    function highlightTokens(arr, hiStart, hiEnd) {
      return arr
        .map((t, idx) => {
          const txt = t.type === "op" ? ` ${t.val} ` : String(t.val);
          if (idx === hiStart && idx === hiEnd) return `<span class="step-mark">${txt}</span>`;
          if (idx === hiStart) return `<span class="step-mark">${txt}`;
          if (idx === hiEnd) return `${txt}</span>`;
          return txt;
        })
        .join("")
        .replace(/\(\s+/g, "(")
        .replace(/\s+\)/g, ")");
    }

    let cur = tokens.slice();
    const steps = [];
    let guard = 0;

    while (cur.length > 1 && guard < 30) {
      guard++;
      let openIdx = -1;
      let closeIdx = -1;
      for (let idx = 0; idx < cur.length; idx++) {
        if (cur[idx].val === "(") openIdx = idx;
        if (cur[idx].val === ")") {
          closeIdx = idx;
          break;
        }
      }

      const inParen = openIdx !== -1 && closeIdx !== -1;
      const start = inParen ? openIdx + 1 : 0;
      const end = inParen ? closeIdx - 1 : cur.length - 1;

      if (inParen && start === end && cur[start].type === "num") {
        cur.splice(closeIdx, 1);
        cur.splice(openIdx, 1);
        continue;
      }

      let hasMulDiv = false;
      let hasAddSub = false;
      for (let idx = start; idx <= end; idx++) {
        if (cur[idx].type === "op") {
          if (cur[idx].val === "×" || cur[idx].val === "÷") hasMulDiv = true;
          else hasAddSub = true;
        }
      }

      let opIdx = -1;
      for (let idx = start; idx <= end; idx++) {
        if (cur[idx].type === "op") {
          if (hasMulDiv && (cur[idx].val === "×" || cur[idx].val === "÷")) {
            opIdx = idx;
            break;
          }
          if (!hasMulDiv && (cur[idx].val === "+" || cur[idx].val === "-")) {
            opIdx = idx;
            break;
          }
        }
      }

      if (opIdx <= start || opIdx >= end || cur[opIdx - 1].type !== "num" || cur[opIdx + 1].type !== "num") {
        return { ok: false, blocked: false, reason: "算式格式不完整，請檢查符號前後是否都有數字。" };
      }

      const a = cur[opIdx - 1].val;
      const op = cur[opIdx].val;
      const b = cur[opIdx + 1].val;
      let res;

      if (op === "+") res = a + b;
      else if (op === "-") {
        if (a < b) {
          return {
            ok: false,
            blocked: true,
            guardrail: "超綱攔截：計算過程出現負數",
            reason: `算到「${a} - ${b}」時不夠減（變成負數）！小四尚未學習負數。`
          };
        }
        res = a - b;
      } else if (op === "×") {
        res = a * b;
      } else if (op === "÷") {
        if (b === 0) return { ok: false, blocked: false, reason: "除數不能是 0！" };
        if (a % b !== 0) {
          return {
            ok: false,
            blocked: true,
            guardrail: "小四併式範圍提醒：非整除除法",
            reason: `「${a} ÷ ${b}」不能整除。小四四則併式單元皆設計為整除算式，若要練習餘數請切換「直式除法」。`
          };
        }
        res = a / b;
      }

      let ruleLabel = "同層級由左而右算";
      if (inParen) ruleLabel = hasMulDiv && hasAddSub ? "括號內先乘除、後加減" : "括號裡面的先算";
      else if (hasMulDiv && hasAddSub) ruleLabel = "先乘除、後加減";

      const exprBeforePlain = plainTokens(cur);
      const exprBeforeHtml = highlightTokens(cur, opIdx - 1, opIdx + 1);

      const next = cur.slice();
      next.splice(opIdx - 1, 3, { type: "num", val: res });
      if (inParen && opIdx - 1 === openIdx + 1 && opIdx + 1 === closeIdx - 1) {
        next.splice(openIdx + 2, 1);
        next.splice(openIdx, 1);
      }

      steps.push({
        exprBeforePlain,
        exprBeforeHtml,
        a,
        op,
        b,
        stepResult: res,
        subExpr: `${a} ${op} ${b} = ${res}`,
        ruleLabel,
        exprAfterPlain: plainTokens(next)
      });
      cur = next;
    }

    return {
      ok: true,
      type: "mixed",
      original: plainTokens(tokens),
      steps,
      answer: cur[0].val,
      standardCode: "R-4-1 / R-4-2"
    };
  }

  // 2. 二位數除法直式（含末位消 0 餘數還原與估商）
  function solveLongDivisionTW(dividend, divisor) {
    dividend = Number(dividend);
    divisor = Number(divisor);
    if (!Number.isInteger(dividend) || !Number.isInteger(divisor) || dividend < 1 || divisor < 1) {
      return { ok: false, blocked: false, reason: "請輸入正整數的被除數與除數。" };
    }
    if (divisor > 99) {
      return {
        ok: false,
        blocked: true,
        guardrail: "小四範圍提醒（N-4-2）",
        reason: "小四除法以「除數是一或二位數」為核心練習，建議除數設在 2～99 之間！"
      };
    }
    if (dividend > 99999) {
      return { ok: false, blocked: true, guardrail: "小四範圍提醒（N-4-2）", reason: "被除數建議在五位數以內。" };
    }

    const quotient = Math.floor(dividend / divisor);
    const remainder = dividend % divisor;

    let zeroCancel = null;
    if (dividend % 10 === 0 && divisor % 10 === 0) {
      let z = 0;
      let d1 = dividend;
      let d2 = divisor;
      while (d1 % 10 === 0 && d2 % 10 === 0) {
        d1 /= 10;
        d2 /= 10;
        z++;
      }
      zeroCancel = {
        zerosRemoved: z,
        reducedDividend: d1,
        reducedDivisor: d2,
        reducedQuotient: Math.floor(d1 / d2),
        reducedRemainder: d1 % d2,
        actualRemainder: remainder
      };
    }

    let estTip = null;
    if (divisor >= 10) {
      const rounded = Math.round(divisor / 10) * 10;
      estTip = rounded !== divisor && rounded > 0
        ? `把除數 ${divisor} 看成最接近的整十數 ${rounded} 來估商！`
        : `除數是整十數 ${divisor}，直接想 ${divisor / 10} 的乘法表最快！`;
    }

    const digits = String(dividend).split("").map(Number);
    const totalCols = digits.length;
    const qChars = Array(totalCols).fill(" ");
    const rows = [];
    let current = 0;
    let started = false;

    for (let idx = 0; idx < totalCols; idx++) {
      current = current * 10 + digits[idx];
      if (!started && current < divisor && idx < totalCols - 1) continue;
      started = true;
      const qDigit = Math.floor(current / divisor);
      const product = qDigit * divisor;
      const nextRem = current - product;
      qChars[idx] = String(qDigit);
      rows.push({ colEnd: idx, partial: current, qDigit, product, rem: nextRem });
      current = nextRem;
    }

    return {
      ok: true,
      type: "div",
      dividend,
      divisor,
      quotient,
      remainder,
      horizontal: remainder === 0 ? `${dividend} ÷ ${divisor} = ${quotient}` : `${dividend} ÷ ${divisor} = ${quotient} ... ${remainder}`,
      verifyFormula: remainder === 0 ? `${quotient} × ${divisor} = ${dividend}` : `${quotient} × ${divisor} + ${remainder} = ${dividend}`,
      estTip,
      zeroCancel,
      totalCols,
      digits,
      qChars,
      rows,
      standardCode: "N-4-2"
    };
  }

  // 3. 帶分數加減（向整數借 1・不強迫約分・支援簡單等值分數）
  function solveMixedFractionTW(w1, n1, d1, op, w2, n2, d2) {
    w1 = Number(w1); n1 = Number(n1); d1 = Number(d1);
    w2 = Number(w2); n2 = Number(n2); d2 = Number(d2);
    if ([w1, n1, d1, w2, n2, d2].some(v => !Number.isInteger(v)) || d1 <= 1 || d2 <= 1 || w1 < 0 || w2 < 0 || n1 < 0 || n2 < 0) {
      return { ok: false, blocked: false, reason: "請輸入正確的正整數與分母（分母需大於 1）。" };
    }
    const origD1 = d1;
    const origD2 = d2;
    const steps = [];

    if (d1 !== d2) {
      const big = Math.max(d1, d2);
      const small = Math.min(d1, d2);
      if (big % small !== 0) {
        return {
          ok: false,
          blocked: true,
          guardrail: "超綱攔截：複雜異分母通分（五年級範圍）",
          reason: `分母 ${d1} 與 ${d2} 非倍數關係！用最小公倍數通分是五年級範圍，小四僅限同分母或簡單倍數等值分數。`
        };
      }
      const mult = big / small;
      if (d1 < d2) {
        steps.push({
          label: `步驟 0：利用等值分數，把分母 ${d1} 換成分母 ${big}（分子分母同乘 ${mult}）`,
          summary: `${n1}/${d1} = ${n1 * mult}/${big}`,
          w: w1, n: n1 * mult, d: big
        });
        n1 *= mult;
        d1 = big;
      } else {
        steps.push({
          label: `步驟 0：利用等值分數，把分母 ${d2} 換成分母 ${big}（分子分母同乘 ${mult}）`,
          summary: `${n2}/${d2} = ${n2 * mult}/${big}`,
          w: w2, n: n2 * mult, d: big
        });
        n2 *= mult;
        d2 = big;
      }
    }

    const den = d1;
    const total1 = w1 * den + n1;
    const total2 = w2 * den + n2;
    let resW = 0, resN = 0, borrowed = false, carried = false;

    if (op === "+") {
      const sumW = w1 + w2;
      const sumN = n1 + n2;
      steps.push({
        label: "步驟 1：整數加整數，分子加分子（分母不變）",
        summary: `整數 ${w1} + ${w2} = ${sumW}；分子 ${n1} + ${n2} = ${sumN}（分母維持 ${den}）`,
        w: sumW, n: sumN, d: den
      });
      if (sumN >= den) {
        carried = true;
        const extraW = Math.floor(sumN / den);
        resW = sumW + extraW;
        resN = sumN % den;
        steps.push({
          label: "步驟 2：假分數滿 1 進位成帶分數",
          summary: `${sumN}/${den} 進位 ${extraW} 個整數，變成 ${resW}${resN ? ` 又 ${resN}/${den}` : ""}`,
          w: resW, n: resN, d: den
        });
      } else {
        resW = sumW;
        resN = sumN;
      }
    } else {
      if (total1 < total2) {
        return {
          ok: false,
          blocked: true,
          guardrail: "超綱攔截：分數減法不夠減（負數）",
          reason: "前面的分數比後面小，不夠減！小四尚未學習負數。"
        };
      }
      let adjW1 = w1;
      let adjN1 = n1;
      if (n1 < n2) {
        borrowed = true;
        adjW1 = w1 - 1;
        adjN1 = n1 + den;
        steps.push({
          label: `步驟 1：分數不夠減，向整數借 1（1 = ${den}/${den}）`,
          summary: `整數 ${w1} 借 1 變 ${adjW1}，分子 ${n1} + ${den} = ${adjN1}`,
          w: adjW1, n: adjN1, d: den
        });
      }
      resW = adjW1 - w2;
      resN = adjN1 - n2;
      steps.push({
        label: borrowed ? "步驟 2：整數減整數，分子減分子" : "步驟 1：整數減整數，分子減分子（分母不變）",
        summary: `整數 ${adjW1} - ${w2} = ${resW}；分子 ${adjN1} - ${n2} = ${resN}`,
        w: resW, n: resN, d: den
      });
    }

    return {
      ok: true,
      type: "frac",
      w1, n1, w2, n2, den, op,
      origD1, origD2,
      resW, resN,
      borrowed, carried,
      isReducible: resN > 0 && gcd(resN, den) > 1,
      steps,
      standardCode: origD1 !== origD2 ? "N-4-6" : "N-4-5"
    };
  }

  // 3B. 分數 × 整數 或 假分數↔帶分數 視覺解答
  function solveFractionSpecialTW(mode, w, n, d, mult = 1) {
    w = Number(w); n = Number(n); d = Number(d); mult = Number(mult);
    if (mode === "improper-to-mixed") {
      const resW = Math.floor(n / d);
      const resN = n % d;
      return {
        ok: true,
        type: "frac-special",
        mode,
        w1: 0, n1: n, den: d,
        resW, resN,
        title: "假分數換帶分數（用除法）",
        steps: [
          { label: "步驟 1：分子 ÷ 分母", summary: `${n} ÷ ${d} = ${resW} ... ${resN}`, w: 0, n, d },
          { label: "步驟 2：商當整數、餘數當分子（分母不變）", summary: `商是 ${resW}、餘數是 ${resN}、分母維持 ${d}`, w: resW, n: resN, d }
        ],
        standardCode: "N-4-5"
      };
    }
    if (mode === "mixed-to-improper") {
      const totalN = w * d + n;
      return {
        ok: true,
        type: "frac-special",
        mode,
        w1: w, n1: n, den: d,
        resW: 0, resN: totalN,
        title: "帶分數換假分數",
        steps: [
          { label: `步驟 1：把 ${w} 個整數全部切成 ${d} 等份`, summary: `${w} × ${d} = ${w * d}（片）`, w, n, d },
          { label: "步驟 2：加上原本的分子", summary: `${w * d} + ${n} = ${totalN} → ${totalN}/${d}`, w: 0, n: totalN, d }
        ],
        standardCode: "N-4-5"
      };
    }
    // mul-int: (n/d) × mult
    const rawN = n * mult;
    const resW = Math.floor(rawN / d);
    const resN = rawN % d;
    return {
      ok: true,
      type: "frac-special",
      mode: "mul-int",
      w1: 0, n1: n, den: d, mult,
      resW, resN,
      title: `分數 × 整數倍（分母不變，分子乘整數）`,
      steps: [
        { label: "步驟 1：分母不變，分子乘以整數", summary: `${n} × ${mult} = ${rawN} → 得到 ${rawN}/${d}`, w: 0, n: rawN, d },
        ...(resW > 0 ? [{ label: "步驟 2：假分數換成帶分數", summary: `${rawN} ÷ ${d} = ${resW} ... ${resN}`, w: resW, n: resN, d }] : [])
      ],
      standardCode: "N-4-5"
    };
  }

  // 4. 二位小數直式（加減小數點對齊；乘整數末位靠右）
  function solveDecimalTW(rawA, op, rawB) {
    const sA = String(rawA).trim();
    const sB = String(rawB).trim();
    if (!/^\d+(\.\d+)?$/.test(sA) || !/^\d+(\.\d+)?$/.test(sB)) {
      return { ok: false, blocked: false, reason: "請輸入非負的整數或二位小數，例如 5、1.38、2.45。" };
    }
    const decLenA = (sA.split(".")[1] || "").length;
    const decLenB = (sB.split(".")[1] || "").length;
    if (decLenA > 2 || decLenB > 2) {
      return {
        ok: false,
        blocked: true,
        guardrail: "小四範圍提醒（N-4-7：二位小數）",
        reason: "小四以「二位小數（百分位）」為主，三位以上小數（千分位）是五年級範圍喔！"
      };
    }

    if (op === "×") {
      if (decLenA > 0 && decLenB > 0) {
        return {
          ok: false,
          blocked: true,
          guardrail: "超綱攔截：小數 × 小數（五年級範圍）",
          reason: "偵測到「小數 × 小數」！小四只學「二位小數 × 整數」，小數乘小數是五年級課程。"
        };
      }
      const intA = Math.round(parseFloat(sA) * Math.pow(10, decLenA));
      const intB = Math.round(parseFloat(sB) * Math.pow(10, decLenB));
      const totalDec = decLenA + decLenB;
      const rawProd = intA * intB;
      const padded = String(rawProd).padStart(totalDec + 1, "0");
      const intPart = totalDec > 0 ? padded.slice(0, padded.length - totalDec) : padded;
      const fracPart = totalDec > 0 ? padded.slice(padded.length - totalDec) : "";
      const fullResult = totalDec > 0 ? `${intPart}.${fracPart}` : intPart;
      const trimmedResult = fullResult.includes(".") ? fullResult.replace(/0+$/, "").replace(/\.$/, "") : fullResult;

      return {
        ok: true,
        type: "dec",
        op: "×",
        a: sA, b: sB,
        decPlaces: totalDec,
        fullResult,
        trimmedResult,
        hasTrailingZeroTrim: fullResult !== trimmedResult,
        ruleSummary: "小數 × 整數：直式「末位靠右對齊」，先當整數算完再從右邊點小數點！",
        standardCode: "N-4-7"
      };
    }

    const scale = 100;
    const aScaled = Math.round(parseFloat(sA) * scale);
    const bScaled = Math.round(parseFloat(sB) * scale);
    if (op === "-" && aScaled < bScaled) {
      return {
        ok: false,
        blocked: true,
        guardrail: "超綱攔截：小數減法不夠減（負數）",
        reason: `「${sA} - ${sB}」不夠減會變成負數，小四尚未學習負數！`
      };
    }
    const maxDec = Math.max(decLenA, decLenB, 1);
    const padA = parseFloat(sA).toFixed(maxDec);
    const padB = parseFloat(sB).toFixed(maxDec);
    const resScaled = op === "+" ? aScaled + bScaled : aScaled - bScaled;
    const fullResult = (resScaled / scale).toFixed(maxDec);
    const trimmedResult = fullResult.replace(/0+$/, "").replace(/\.$/, "");

    return {
      ok: true,
      type: "dec",
      op,
      a: sA, b: sB,
      padA, padB,
      paddedA: padA !== sA,
      paddedB: padB !== sB,
      fullResult,
      trimmedResult,
      hasTrailingZeroTrim: fullResult !== trimmedResult,
      ruleSummary: "小數加減法：直式「小數點一定要垂直對齊」，空位補 0 再計算！",
      standardCode: "N-4-7"
    };
  }

  // 5. 時間複名數 60 進位直式
  function solveTimeTW(h1, m1, op, h2, m2) {
    h1 = Number(h1); m1 = Number(m1); h2 = Number(h2); m2 = Number(m2);
    if ([h1, m1, h2, m2].some(v => !Number.isInteger(v) || v < 0) || m1 >= 60 || m2 >= 60) {
      return { ok: false, blocked: false, reason: "小時需為非負整數，分鐘需在 0～59 之間。" };
    }
    if (op === "-" && h1 * 60 + m1 < h2 * 60 + m2) {
      return { ok: false, blocked: true, guardrail: "時間減法檢查（N-4-13）", reason: "前面的時間較短，無法直接相減喔！" };
    }
    let resH, resM, borrowed = false, carried = false, rawSumM = 0;
    if (op === "+") {
      rawSumM = m1 + m2;
      resH = h1 + h2 + (rawSumM >= 60 ? 1 : 0);
      resM = rawSumM >= 60 ? rawSumM - 60 : rawSumM;
      carried = rawSumM >= 60;
    } else {
      if (m1 < m2) {
        borrowed = true;
        resH = (h1 - 1) - h2;
        resM = (m1 + 60) - m2;
      } else {
        resH = h1 - h2;
        resM = m1 - m2;
      }
    }
    return {
      ok: true,
      type: "time",
      h1, m1, op, h2, m2,
      resH, resM,
      borrowed, carried, rawSumM,
      standardCode: "N-4-13"
    };
  }

  // 6. 大數與概數三法（N-4-1 / N-4-4）
  function solveApproxTW(num, method, placeUnit) {
    num = Number(num);
    placeUnit = Number(placeUnit);
    if (!Number.isInteger(num) || num < 0 || num >= 100000000) {
      return { ok: false, blocked: true, guardrail: "一億以內的數（N-4-1）", reason: "小四大數範圍為一億（100,000,000）以內的非負整數喔！" };
    }
    const placeNames = { 10: "十位", 100: "百位", 1000: "千位", 10000: "萬位" };
    const placeName = placeNames[placeUnit] || `${placeUnit}位`;
    const remainder = num % placeUnit;
    const base = num - remainder;
    let result = base;
    let methodLabel = "";
    let reason = "";

    if (method === "floor") {
      methodLabel = "無條件捨去法";
      result = base;
      reason = `指定取到「${placeName}」，後面尾數 ${remainder} 全部直接捨去變成 0。`;
    } else if (method === "ceil") {
      methodLabel = "無條件進入法";
      result = remainder > 0 ? base + placeUnit : base;
      reason = remainder > 0
        ? `指定取到「${placeName}」，後面尾數 ${remainder} 不為 0，所以進 1 到${placeName}，後面補 0！`
        : `尾數剛好是 0，不需要再進位。`;
    } else {
      methodLabel = "四捨五入法";
      const nextDigit = Math.floor((remainder * 10) / placeUnit);
      if (nextDigit >= 5) {
        result = base + placeUnit;
        reason = `看「${placeName}」右邊一位數字是 ${nextDigit}（≥ 5），所以進 1！`;
      } else {
        result = base;
        reason = `看「${placeName}」右邊一位數字是 ${nextDigit}（≤ 4），所以直接捨去！`;
      }
    }

    const wan = Math.floor(num / 10000);
    const ge = num % 10000;
    const twGrouping = wan > 0 ? `${wan}萬 ${String(ge).padStart(4, "0")}` : String(ge);

    return {
      ok: true,
      type: "approx",
      num,
      twGrouping,
      method,
      methodLabel,
      placeUnit,
      placeName,
      result,
      formula: `${num} ≈ ${result}`,
      reason,
      standardCode: "N-4-4"
    };
  }

  // 7. 長方形／正方形周長與面積（N-4-11 / S-4-3）
  function solveAreaPerimeterTW(width, height, unit = "公分") {
    width = Number(width);
    height = Number(height);
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || width > 500 || height > 500) {
      return { ok: false, blocked: false, reason: "請輸入 1～500 之間的正整數邊長！" };
    }
    const isSquare = width === height;
    const perimeter = isSquare ? width * 4 : (width + height) * 2;
    const area = width * height;
    const areaUnit = unit === "公尺" ? "平方公尺" : "平方公分";
    const periFormula = isSquare
      ? `${width} × 4 = ${perimeter}（${unit}）`
      : `(${width} + ${height}) × 2 = ${perimeter}（${unit}）`;
    const areaFormula = `${width} × ${height} = ${area}（${areaUnit}）`;

    return {
      ok: true,
      type: "area",
      width,
      height,
      unit,
      areaUnit,
      isSquare,
      perimeter,
      area,
      periFormula,
      areaFormula,
      standardCode: "N-4-11 / S-4-3"
    };
  }

  // 8. 角度合成與鐘面順／逆時針旋轉角（S-4-1 / S-4-2）
  function solveAngleTW(mode, v1, v2, direction = "cw") {
    v1 = Number(v1);
    v2 = Number(v2);
    if (mode === "clock") {
      if (!Number.isInteger(v1) || !Number.isInteger(v2) || v1 < 1 || v1 > 12 || v2 < 1 || v2 > 12) {
        return { ok: false, blocked: false, reason: "起點請填 1～12，移動大格數請填 1～12。" };
      }
      const isCCW = direction === "ccw";
      const endHour = isCCW
        ? ((((v1 - 1 - v2) % 12) + 12) % 12) + 1
        : ((v1 - 1 + v2) % 12) + 1;
      const degrees = v2 * 30;
      const kind = degrees === 90 ? "直角" : degrees === 180 ? "平角" : degrees === 360 ? "周角" : degrees < 90 ? "銳角" : "鈍角";
      const dirLabel = isCCW ? "逆時針" : "順時針";
      return {
        ok: true,
        type: "angle",
        mode: "clock",
        direction: isCCW ? "ccw" : "cw",
        dirLabel,
        startHour: v1,
        steps: v2,
        endHour,
        degrees,
        kind,
        formula: `30° × ${v2} = ${degrees}°`,
        explanation: `鐘面一圈 360° 平分成 12 大格，每 1 大格是 30°；從 ${v1} 沿${dirLabel}方向轉 ${v2} 大格到 ${endHour}，共轉了 ${degrees}°（${kind}）。`,
        standardCode: "S-4-2"
      };
    } else {
      if (![90, 180, 360].includes(v1) || !Number.isInteger(v2) || v2 <= 0 || v2 >= v1) {
        return { ok: false, blocked: false, reason: "基準角請選 90°（直角）、180°（平角）或 360°（周角），已知角需小於基準角。" };
      }
      const unknown = v1 - v2;
      const baseName = v1 === 90 ? "直角（90°）" : v1 === 180 ? "平角（180°）" : "周角（360°）";
      return {
        ok: true,
        type: "angle",
        mode: "compose",
        baseAngle: v1,
        baseName,
        knownAngle: v2,
        unknownAngle: unknown,
        formula: `${v1}° - ${v2}° = ${unknown}°`,
        explanation: `合起來是${baseName}，扣掉已知的 ${v2}°，剩下的角就是 ${unknown}°！`,
        standardCode: "S-4-1"
      };
    }
  }

  global.MathSolverTW = {
    escapeHtml,
    solveMixedOpsTW,
    solveLongDivisionTW,
    solveMixedFractionTW,
    solveFractionSpecialTW,
    solveDecimalTW,
    solveTimeTW,
    solveApproxTW,
    solveAreaPerimeterTW,
    solveAngleTW
  };
})(window);
