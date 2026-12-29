/* ==========================================================================
   台灣 108 課綱國小四年級「無限隨機動態出題引擎」 (Procedural Generator)
   支援八大單元動態產題 + 老師自訂算式自動轉為蘇格拉底階梯引導題
   ========================================================================== */

(function (global) {
  "use strict";

  const S = global.MathSolverTW;

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffleUnique(list) {
    const seen = new Set();
    const out = [];
    for (const item of list) {
      const key = String(item);
      if (!seen.has(key)) {
        seen.add(key);
        out.push(item);
      }
    }
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // 1. 四則與併式隨機題（含括號減除、先乘後加、先乘後減）
  function genMixedProblem() {
    const pattern = randInt(1, 3);
    const id = `gen-mixed-${Date.now()}-${randInt(10, 99)}`;

    if (pattern === 1) {
      // (A - B) ÷ C
      const items = [
        { name: "貼紙", unit: "張", act: "送給妹妹" },
        { name: "餅乾", unit: "片", act: "先吃掉" },
        { name: "彈珠", unit: "顆", act: "借給同學" },
        { name: "糖果", unit: "顆", act: "分給弟弟" }
      ];
      const it = pick(items);
      const c = randInt(3, 8);
      const q = randInt(4, 12);
      const rem = c * q;
      const b = randInt(5, 18);
      const a = rem + b;
      const expr = `(${a} - ${b}) ÷ ${c}`;

      return {
        id,
        unitId: "mixed",
        isGenerated: true,
        title: `隨機練習：${it.name}平分（括號併式）`,
        story: `小傑原本有 ${a} ${it.unit}${it.name}，${it.act} ${b} ${it.unit}後，剩下的平分給 ${c} 位朋友，每人可以分到幾${it.unit}？`,
        solver: { type: "mixed", expr },
        steps: [
          {
            botPrompt: `題目要先算「剩下幾${it.unit}」，再平分給 ${c} 人。\n寫成一個併式，哪一個才正確？`,
            choices: shuffleUnique([expr, `${a} - ${b} ÷ ${c}`, `${a} - ${b} = ${rem} ÷ ${c}`]),
            expected: [expr.replace(/\s+/g, ""), `(${a}-${b})/${c}`],
            hints: [
              `L1 提示：想一想，一定要先算「${a} - ${b}」，還是先算除法？`,
              `L2 提示：如果沒加括號，依照先乘除後加減會先算 ${b} ÷ ${c} 喔！`,
              `L3 提示：把要先算的減法用括號包起來：${expr}`
            ],
            misconceptions: [
              { contains: "=", reply: "抓到連等式錯誤！不可以寫兩個等號連在一起，要用括號寫成一個併式喔！" },
              { exact: `${a}-${b}÷${c}`, reply: "少了括號會變成先算除法喔！加上括號讓減法先算吧！" }
            ],
            successReply: `完全正確！加上括號 \`${expr}\` 就能確保先算剩下的數量 ✨`
          },
          {
            botPrompt: `逐次減項第一步：先算括號裡的 \`${a} - ${b}\` 等於多少？`,
            choices: shuffleUnique([String(rem), String(rem + 2), String(a + b)]),
            expected: [String(rem), `${rem}÷${c}`],
            hints: [`L1 提示：用 ${a} 減掉 ${b}。`, `L2 提示：${a} - ${b} = ${rem}！`],
            misconceptions: [
              { exact: String(a + b), reply: "東西分出去會變少，要用減法而不是加法喔！" }
            ],
            successReply: `答對了！下一行寫成 \`= ${rem} ÷ ${c}\`！`
          },
          {
            botPrompt: `最後一步：\`= ${rem} ÷ ${c}\`，每人分到幾${it.unit}？`,
            choices: shuffleUnique([String(q), String(q + 1), String(Math.max(1, q - 1))]),
            expected: [String(q), `${q}${it.unit}`],
            hints: [`L1 提示：想想 ${c} 的乘法表：${c} × 多少 = ${rem}？`, `L2 提示：答案是 ${q} ${it.unit}！`],
            misconceptions: [],
            successReply: `太棒了 🎉 每人分到 ${q} ${it.unit}${it.name}！`
          }
        ]
      };
    }

    if (pattern === 2) {
      // base + price × qty
      const snacks = [
        { main: "便當", pMain: randInt(75, 110), side: "紅茶", pSide: randInt(15, 30) },
        { main: "鉛筆盒", pMain: randInt(60, 120), side: "自動筆", pSide: randInt(12, 28) },
        { main: "故事書", pMain: randInt(120, 220), side: "書籤", pSide: randInt(14, 25) }
      ];
      const sc = pick(snacks);
      const qty = randInt(2, 5);
      const mulVal = sc.pSide * qty;
      const ans = sc.pMain + mulVal;
      const expr = `${sc.pMain} + ${sc.pSide} × ${qty}`;

      return {
        id,
        unitId: "mixed",
        isGenerated: true,
        title: `隨機練習：買${sc.main}與${sc.side}（先乘除後加減）`,
        story: `一個${sc.main} ${sc.pMain} 元，一個${sc.side} ${sc.pSide} 元。小安買了 1 個${sc.main}和 ${qty} 個${sc.side}，共要付多少元？`,
        solver: { type: "mixed", expr },
        steps: [
          {
            botPrompt: `依照台灣小學「單位量 × 單位數」約定，哪個併式最標準？`,
            choices: shuffleUnique([expr, `(${sc.pMain} + ${sc.pSide}) × ${qty}`, `${sc.pMain} + ${qty} × ${sc.pSide}`]),
            expected: [expr.replace(/\s+/g, ""), `${sc.pMain}+${sc.pSide}*${qty}`],
            hints: [
              `L1 提示：${sc.main}只買了 1 個，只有${sc.side}買了 ${qty} 個喔！`,
              `L2 提示：單位量 ${sc.pSide} 元 × ${qty} 個 = \`${sc.pSide} × ${qty}\`。`,
              `L3 提示：合起來是 \`${expr}\`！`
            ],
            misconceptions: [
              { contains: "(", reply: `加了括號會變成${sc.main}也買 ${qty} 個喔！` },
              { exact: `${sc.pMain}+${qty}×${sc.pSide}`, reply: `小四應用題強調「每份量在前 × 份數在後」，寫成 \`${sc.pSide} × ${qty}\` 最標準！` }
            ],
            successReply: `沒錯！\`${expr}\` 不用括號就會先算乘法！`
          },
          {
            botPrompt: `逐次減項第一步：先乘除、後加減，先算 \`${sc.pSide} × ${qty}\` 是多少？`,
            choices: shuffleUnique([String(mulVal), String(sc.pMain + sc.pSide), String(mulVal + sc.pSide)]),
            expected: [String(mulVal)],
            hints: [`L1 提示：不能先算加法，要先算 \`${sc.pSide} × ${qty}\`！`, `L2 提示：${sc.pSide} × ${qty} = ${mulVal}。`],
            misconceptions: [
              { exact: String(sc.pMain + sc.pSide), reply: "你剛剛先算加法囉！記得沒有括號時「先乘除、後加減」！" }
            ],
            successReply: `答對了！算式變成 \`= ${sc.pMain} + ${mulVal}\`！`
          },
          {
            botPrompt: `最後一步：\`${sc.pMain} + ${mulVal}\` 等於多少元？`,
            choices: shuffleUnique([String(ans), String(ans + 10), String(ans - 10)]),
            expected: [String(ans), `${ans}元`],
            hints: [`L1 提示：把 ${sc.pMain} 加上 ${mulVal}。`, `L2 提示：答案是 ${ans} 元！`],
            misconceptions: [],
            successReply: `破關成功 🎉 共要付 ${ans} 元！`
          }
        ]
      };
    }

    // pattern 3: wallet - price × qty
    const price = randInt(16, 35);
    const qty = randInt(3, 6);
    const cost = price * qty;
    const wallet = Math.ceil((cost + randInt(25, 95)) / 10) * 10;
    const ans = wallet - cost;
    const expr = `${wallet} - ${price} × ${qty}`;

    return {
      id,
      unitId: "mixed",
      isGenerated: true,
      title: `隨機練習：帶錢找零（先乘後減）`,
      story: `小晴帶了 ${wallet} 元去買飲料，一杯紅茶 ${price} 元，她買了 ${qty} 杯，還剩下多少元？`,
      solver: { type: "mixed", expr },
      steps: [
        {
          botPrompt: `帶 ${wallet} 元，買了 ${qty} 杯每杯 ${price} 元的紅茶，算「剩下幾元」該怎麼列併式？`,
          choices: shuffleUnique([expr, `(${wallet} - ${price}) × ${qty}`, `${price} × ${qty} - ${wallet}`]),
          expected: [expr.replace(/\s+/g, ""), `${wallet}-${price}*${qty}`],
          hints: [
            `L1 提示：先算出 ${qty} 杯紅茶共花 \`${price} × ${qty}\` 元，再從 ${wallet} 元扣掉！`,
            `L2 提示：寫成 \`${expr}\`！`
          ],
          misconceptions: [
            { contains: "(", reply: "加括號會變成先扣掉一杯再乘以杯數，意思就變囉！" }
          ],
          successReply: `完全正確！\`${expr}\` 會自動先算乘法！`
        },
        {
          botPrompt: `先算乘法 \`${price} × ${qty}\` 是多少元？`,
          choices: shuffleUnique([String(cost), String(wallet - price), String(cost + price)]),
          expected: [String(cost)],
          hints: [`L1 提示：先乘除後加減，算 ${price} × ${qty}。`, `L2 提示：${price} × ${qty} = ${cost} 元！`],
          misconceptions: [
            { exact: String(wallet - price), reply: "不能先算減法喔！先乘除、後加減！" }
          ],
          successReply: `讚！接著算 \`= ${wallet} - ${cost}\`！`
        },
        {
          botPrompt: `最後一步：\`${wallet} - ${cost}\` 還剩下多少元？`,
          choices: shuffleUnique([String(ans), String(ans + 10), String(Math.max(1, ans - 10))]),
          expected: [String(ans), `${ans}元`],
          hints: [`L1 提示：用 ${wallet} 減掉 ${cost}。`, `L2 提示：答案是 ${ans} 元！`],
          misconceptions: [],
          successReply: `答對了 🎉 還剩下 ${ans} 元！`
        }
      ]
    };
  }

  // 2. 二位數除法隨機題（交替出消 0 餘數陷阱 & 估商題）
  function genDivProblem() {
    const id = `gen-div-${Date.now()}-${randInt(10, 99)}`;
    const isZeroTrap = Math.random() < 0.55;

    if (isZeroTrap) {
      const baseDivisor = pick([2, 3, 4, 5, 6]);
      const divisor = baseDivisor * 10;
      const q = randInt(12, 35);
      const rSmall = randInt(1, baseDivisor - 1);
      const dividend = q * divisor + rSmall * 10;
      const actualRem = rSmall * 10;

      return {
        id,
        unitId: "div",
        isGenerated: true,
        title: `隨機練習：末位消 0 除法（${dividend} ÷ ${divisor}）`,
        story: `福利社有 ${dividend} 顆糖果，每 ${divisor} 顆裝成一袋，最多可以裝滿幾袋？還剩下幾顆？`,
        solver: { type: "div", dividend, divisor },
        steps: [
          {
            botPrompt: `算 \`${dividend} ÷ ${divisor}\`！同時劃掉一個 0 先算 \`${dividend / 10} ÷ ${baseDivisor}\`，商是 ${q}，請問消 0 後的「小餘數」是多少？`,
            choices: shuffleUnique([String(rSmall), String(actualRem), String(rSmall + 1)]),
            expected: [String(rSmall)],
            hints: [`L1 提示：${q} × ${baseDivisor} = ${q * baseDivisor}，用 ${dividend / 10} 減掉它！`, `L2 提示：小餘數是 ${rSmall}。`],
            misconceptions: [],
            successReply: `沒錯！\`${dividend / 10} ÷ ${baseDivisor} = ${q} ... ${rSmall}\`！`
          },
          {
            botPrompt: `陷阱關卡 ⚠️：回到原題 \`${dividend} ÷ ${divisor}\`，最多裝滿 ${q} 袋，那「真正剩下幾顆糖果」？`,
            choices: shuffleUnique([`${actualRem} 顆`, `${rSmall} 顆`, `${actualRem + 10} 顆`]),
            expected: [String(actualRem), `${actualRem}顆`],
            hints: [
              `L1 提示：驗算看看：${q} × ${divisor} = ${q * divisor}，離 ${dividend} 還差幾顆？`,
              `L2 提示：餘數要把劃掉的 0 補回來 → ${actualRem} 顆！`
            ],
            misconceptions: [
              { exact: String(rSmall), reply: `差點中計啦 😄！${q} × ${divisor} = ${q * divisor}，不是差 ${rSmall} 顆喔！要把劃掉的 0 補回餘數！` },
              { exact: `${rSmall}顆`, reply: `差點中計啦 😄！餘數要把劃掉的 0 還回去，所以是 ${actualRem} 顆喔！` }
            ],
            successReply: `超強避開消 0 陷阱 🎉 裝滿 ${q} 袋，還剩下 ${actualRem} 顆！`
          }
        ]
      };
    }

    // Estimation 2-digit divisor
    const divisor = pick([19, 21, 28, 29, 31, 38, 39, 41, 42]);
    const rounded = Math.round(divisor / 10) * 10;
    const q = randInt(12, 28);
    const rem = randInt(1, divisor - 1);
    const dividend = q * divisor + rem;

    return {
      id,
      unitId: "div",
      isGenerated: true,
      title: `隨機練習：二位數估商直式（${dividend} ÷ ${divisor}）`,
      story: `學校買了 ${dividend} 本練習簿，每班發 ${divisor} 本，最多可以發給幾個班？還剩幾本？`,
      solver: { type: "div", dividend, divisor },
      steps: [
        {
          botPrompt: `算 \`${dividend} ÷ ${divisor}\` 時，第一步「估商」要把除數 ${divisor} 看成哪個整十數最接近？`,
          choices: shuffleUnique([String(rounded), String(rounded + 10), String(Math.max(10, rounded - 10))]),
          expected: [String(rounded)],
          hints: [`L1 提示：看 ${divisor} 離哪一個整十數最近！`, `L2 提示：看成 ${rounded} 來估商最準！`],
          misconceptions: [],
          successReply: `答對了！把 ${divisor} 看成 ${rounded} 來試商！`
        },
        {
          botPrompt: `拿出草稿紙列直式算算看（記得餘數要比 ${divisor} 小）：\`${dividend} ÷ ${divisor}\` 的商和餘數是多少？`,
          choices: shuffleUnique([`${q} ... ${rem}`, `${q - 1} ... ${rem + divisor}`, `${q} ... ${rem + 1}`]),
          expected: [`${q}...${rem}`, `${q}餘${rem}`],
          hints: [
            `L1 提示：先算十位商，再把個位放下來試商！`,
            `L2 提示：驗算看看：${q} × ${divisor} = ${q * divisor}，再用 ${dividend} 減它！`,
            `L3 提示：答案是 \`${q} ... ${rem}\`！`
          ],
          misconceptions: [
            { contains: String(rem + divisor), reply: `餘數 ${rem + divisor} 比除數 ${divisor} 還大喔！代表商還可以調大 1！` }
          ],
          successReply: `太棒了 🎉 可以發給 ${q} 個班、剩下 ${rem} 本！`
        }
      ]
    };
  }

  // 3. 帶分數隨機題（借 1 減法或滿 1 進位加法）
  function genFracProblem() {
    const id = `gen-frac-${Date.now()}-${randInt(10, 99)}`;
    const den = pick([4, 5, 6, 7, 8, 9]);
    const isSub = Math.random() < 0.65;

    if (isSub) {
      const w2 = randInt(1, 2);
      const w1 = w2 + randInt(1, 2);
      const n1 = randInt(1, den - 2);
      const n2 = randInt(n1 + 1, den - 1);
      const borrowW = w1 - 1;
      const borrowN = n1 + den;
      const resW = borrowW - w2;
      const resN = borrowN - n2;

      return {
        id,
        unitId: "frac",
        isGenerated: true,
        title: `隨機練習：帶分數借 1 減法（${w1}又${n1}/${den} - ${w2}又${n2}/${den}）`,
        story: `桌上有 ${w1} 又 ${n1}/${den} 盒蛋糕，同學吃掉了 ${w2} 又 ${n2}/${den} 盒，還剩下幾盒蛋糕？`,
        solver: { type: "frac", w1, n1, d1: den, op: "-", w2, n2, d2: den },
        steps: [
          {
            botPrompt: `算 \`${w1}又${n1}/${den} - ${w2}又${n2}/${den}\` 🍰！分子 \`${n1}\` 不夠減 \`${n2}\`，向整數 ${w1} 借 1（1 = ${den}/${den}）後會變成多少？`,
            choices: shuffleUnique([`${borrowW}又${borrowN}/${den}`, `${borrowW}又${n1 + 10}/${den}`, `${w1}又${borrowN}/${den}`]),
            expected: [`${borrowW}又${borrowN}/${den}`, `${borrowW} ${borrowN}/${den}`],
            hints: [
              `L1 提示：分母是 ${den}，借來的 1 要換成 ${den}/${den}（不是 10 喔）！`,
              `L2 提示：整數 ${w1} 少 1 變 ${borrowW}，分子 ${n1} + ${den} = ${borrowN}！`
            ],
            misconceptions: [
              { contains: String(n1 + 10), reply: `分數借 1 看分母喔！這題分母是 ${den}，所以分子要加 ${den}，不是加 10！` }
            ],
            successReply: `答對了！變成 \`${borrowW}又${borrowN}/${den} - ${w2}又${n2}/${den}\`！`
          },
          {
            botPrompt: `整數減整數、分子減分子（分母維持 ${den}），還剩幾盒？`,
            choices: shuffleUnique([`${resW}又${resN}/${den}`, `${resW + 1}又${resN}/${den}`, `${resW}又${Math.max(1, resN - 1)}/${den}`]),
            expected: [`${resW}又${resN}/${den}`, `${resW} ${resN}/${den}`],
            hints: [`L1 提示：整數 ${borrowW} - ${w2} = ${resW}；分子 ${borrowN} - ${n2} = ${resN}。`],
            misconceptions: [],
            successReply: `破關成功 🎉 剩下 ${resW} 又 ${resN}/${den} 盒！（小四不強迫約分，直接滿分！）`
          }
        ]
      };
    }

    // Addition with carry
    const w1 = randInt(1, 2);
    const w2 = randInt(1, 2);
    const n1 = randInt(Math.ceil(den / 2), den - 1);
    const n2 = randInt(den - n1 + 1, den - 1);
    const sumW = w1 + w2;
    const sumN = n1 + n2;
    const resW = sumW + 1;
    const resN = sumN - den;

    return {
      id,
      unitId: "frac",
      isGenerated: true,
      title: `隨機練習：帶分數進位加法（${w1}又${n1}/${den} + ${w2}又${n2}/${den}）`,
      story: `紅繩長 ${w1} 又 ${n1}/${den} 公尺，藍繩長 ${w2} 又 ${n2}/${den} 公尺，兩條接起來共長幾公尺？`,
      solver: { type: "frac", w1, n1, d1: den, op: "+", w2, n2, d2: den },
      steps: [
        {
          botPrompt: `先把整數加整數、分子加分子：\`${w1}又${n1}/${den} + ${w2}又${n2}/${den}\` 會先得到哪一個假分數帶分數？`,
          choices: shuffleUnique([`${sumW}又${sumN}/${den}`, `${sumW}又${sumN}/${den * 2}`, `${resW}又${resN}/${den}`]),
          expected: [`${sumW}又${sumN}/${den}`, `${sumW} ${sumN}/${den}`, `${resW}又${resN}/${den}`],
          hints: [`L1 提示：分母維持 ${den} 不相加！整數 ${w1} + ${w2} = ${sumW}，分子 ${n1} + ${n2} = ${sumN}。`],
          misconceptions: [
            { contains: `/${den * 2}`, reply: `分母不可以相加喔！每一份還是 1/${den}，分母保持 ${den}！` }
          ],
          successReply: `沒錯！分子 ${sumN} 已經超過分母 ${den} 了，可以進位！`
        },
        {
          botPrompt: `把 \`${sumW}又${sumN}/${den}\` 裡滿 ${den}/${den} 的部分進位成 1，最終帶分數是多少？`,
          choices: shuffleUnique([`${resW}又${resN}/${den}`, `${sumW}又${resN}/${den}`, `${resW}又${resN + 1}/${den}`]),
          expected: [`${resW}又${resN}/${den}`, `${resW} ${resN}/${den}`],
          hints: [`L1 提示：${sumN} - ${den} = ${resN}，整數 ${sumW} 進 1 變 ${resW}！`],
          misconceptions: [],
          successReply: `答對了 🎉 共長 ${resW} 又 ${resN}/${den} 公尺！`
        }
      ]
    };
  }

  // 4. 二位小數隨機題（整數減二位小數 或 二位小數 × 整數）
  function genDecProblem() {
    const id = `gen-dec-${Date.now()}-${randInt(10, 99)}`;
    const isMul = Math.random() < 0.5;

    if (isMul) {
      const aInt = randInt(11, 45) * 5; // 0.55..2.25 nice numbers
      const aStr = (aInt / 100).toFixed(2);
      const b = randInt(3, 9);
      const solved = S.solveDecimalTW(aStr, "×", String(b));
      const wrongPlace = (parseFloat(solved.trimmedResult) * 10).toFixed(1).replace(/\.0$/, "");

      return {
        id,
        unitId: "dec",
        isGenerated: true,
        title: `隨機練習：二位小數 × 整數（${aStr} × ${b}）`,
        story: `一瓶果汁有 ${aStr} 公升，買 ${b} 瓶共有幾公升？`,
        solver: { type: "dec", a: aStr, op: "×", b: String(b) },
        steps: [
          {
            botPrompt: `寫 \`${aStr} × ${b}\` 的乘法直式時，乘數 ${b} 要怎麼對齊？`,
            choices: ["末位靠右對齊（先當整數算）", "一定要小數點對齊"],
            expected: ["末位靠右對齊（先當整數算）", "靠右對齊", "靠右"],
            hints: ["L1 提示：小數乘法先當整數算完再點小數點，所以要「末位靠右對齊」！"],
            misconceptions: [
              { contains: "小數點", reply: "小數點對齊是「加減法」的規則喔！小數乘法直式是「末位靠右對齊」！" }
            ],
            successReply: `觀念超穩！先當整數 \`${aInt} × ${b} = ${aInt * b}\`，再往左數 2 位點小數點！`
          },
          {
            botPrompt: `從右邊往左數 2 位點上小數點（末尾 0 可劃掉），答案是幾公升？`,
            choices: shuffleUnique([solved.trimmedResult, wrongPlace, (parseFloat(solved.trimmedResult) + 1).toFixed(2).replace(/0+$/, "").replace(/\.$/, "")]),
            expected: [solved.trimmedResult, solved.fullResult, `${solved.trimmedResult}公升`],
            hints: [`L1 提示：${aInt * b} 往左數 2 位點小數點變成 ${solved.fullResult}！`],
            misconceptions: [],
            successReply: `答對了 🎉 共有 ${solved.trimmedResult} 公升！`
          }
        ]
      };
    }

    // Integer minus 2-decimal
    const whole = randInt(4, 10);
    const subWhole = randInt(1, whole - 2);
    const subFrac = randInt(12, 89);
    const bStr = `${subWhole}.${String(subFrac).padStart(2, "0")}`;
    const solved = S.solveDecimalTW(String(whole), "-", bStr);
    const wrongNoBorrow = `${whole - subWhole}.${String(100 - subFrac).padStart(2, "0")}`;

    return {
      id,
      unitId: "dec",
      isGenerated: true,
      title: `隨機練習：整數減二位小數（${whole} - ${bStr}）`,
      story: `一條繩子長 ${whole} 公尺，剪掉 ${bStr} 公尺後，還剩下幾公尺？`,
      solver: { type: "dec", a: String(whole), op: "-", b: bStr },
      steps: [
        {
          botPrompt: `寫 \`${whole} - ${bStr}\` 的減法直式時，要把整數 ${whole} 補寫成什麼再對齊小數點？`,
          choices: [`${whole}.00`, `${whole}.0`, "不用補 0，直接靠右對齊"],
          expected: [`${whole}.00`],
          hints: [`L1 提示：${bStr} 有兩位小數（百分位），所以 ${whole} 也要補兩位小數變成 \`${whole}.00\`！`],
          misconceptions: [],
          successReply: `沒錯！寫成 \`${whole}.00 - ${bStr}\`，紅線對齊小數點！`
        },
        {
          botPrompt: `仔細連續借位計算 \`${whole}.00 - ${bStr}\`，還剩幾公尺？`,
          choices: shuffleUnique([solved.trimmedResult, wrongNoBorrow, `${whole - subWhole}.${String(subFrac).padStart(2, "0")}`]),
          expected: [solved.trimmedResult, solved.fullResult, `${solved.trimmedResult}公尺`],
          hints: [
            `L1 提示：個位 ${whole} 借 1 剩 ${whole - 1}，十分位變 9、百分位變 10！`,
            `L2 提示：答案是 ${solved.trimmedResult} 公尺！`
          ],
          misconceptions: [
            { exact: wrongNoBorrow, reply: `個位 ${whole} 借出 1 之後剩下 ${whole - 1}，忘記扣掉借出的 1 囉！` }
          ],
          successReply: `破關成功 🎉 還剩下 ${solved.trimmedResult} 公尺！`
        }
      ]
    };
  }

  // 5. 時間 60 進位隨機題
  function genTimeProblem() {
    const id = `gen-time-${Date.now()}-${randInt(10, 99)}`;
    const h2 = randInt(1, 3);
    const h1 = h2 + randInt(1, 3);
    const m1 = randInt(5, 30);
    const m2 = randInt(m1 + 10, 55);
    const solved = S.solveTimeTW(h1, m1, "-", h2, m2);

    return {
      id,
      unitId: "time",
      isGenerated: true,
      title: `隨機練習：時間借位減法（${h1}時${m1}分 - ${h2}時${m2}分）`,
      story: `動畫電影從下午 ${h2} 時 ${m2} 分開始放映，到下午 ${h1} 時 ${m1} 分結束，片長幾小時幾分鐘？`,
      solver: { type: "time", h1, m1, op: "-", h2, m2 },
      steps: [
        {
          botPrompt: `列直式 \`${h1} 時 ${m1} 分 - ${h2} 時 ${m2} 分\` ⏰！${m1} 分不夠減 ${m2} 分，向「時」借 1 小時後，分鐘會變成幾分？`,
          choices: shuffleUnique([`${m1 + 60} 分`, `${m1 + 10} 分`, `${m1 + 100} 分`]),
          expected: [String(m1 + 60), `${m1 + 60}分`],
          hints: [`L1 提示：1 小時 = 60 分鐘，所以借來的是 60 分！`, `L2 提示：${m1} + 60 = ${m1 + 60} 分！`],
          misconceptions: [
            { contains: String(m1 + 10), reply: "時間是 60 進位，不是 10 進位喔！借 1 小時要加 60 分！" }
          ],
          successReply: `讚！變成 \`${h1 - 1} 時 ${m1 + 60} 分 - ${h2} 時 ${m2} 分\`！`
        },
        {
          botPrompt: `現在分鐘 \`${m1 + 60} - ${m2}\`，小時 \`${h1 - 1} - ${h2}\`，片長幾小時幾分鐘？`,
          choices: shuffleUnique([`${solved.resH} 小時 ${solved.resM} 分鐘`, `${solved.resH + 1} 小時 ${solved.resM} 分鐘`, `${solved.resH} 小時 ${Math.max(5, solved.resM - 10)} 分鐘`]),
          expected: [`${solved.resH}小時${solved.resM}分鐘`, `${solved.resH}時${solved.resM}分`, `${solved.resH}:${solved.resM}`],
          hints: [`L1 提示：分鐘 ${m1 + 60} - ${m2} = ${solved.resM}，小時 ${h1 - 1} - ${h2} = ${solved.resH}。`],
          misconceptions: [],
          successReply: `答對了 🎉 片長 ${solved.resH} 小時 ${solved.resM} 分鐘！`
        }
      ]
    };
  }

  // 6. 大數與概數隨機題
  function genApproxProblem() {
    const id = `gen-approx-${Date.now()}-${randInt(10, 99)}`;
    const scenarios = [
      {
        method: "ceil",
        placeUnit: 100,
        num: randInt(12, 48) * 100 + randInt(11, 89),
        makeStory: n => `一雙運動鞋售價 ${n} 元，媽媽只帶百元鈔票，最少要付幾元才夠買？（取概數到百位）`,
        why: "無條件進入法（錢不夠不能少付，有尾數就要多付一張百元鈔）"
      },
      {
        method: "floor",
        placeUnit: 100,
        num: randInt(21, 65) * 100 + randInt(15, 95),
        makeStory: n => `存摺裡有 ${n} 元，提款機每次只能領出百元鈔票，最多可以領出多少元？（取概數到百位）`,
        why: "無條件捨去法（不足 100 元的零錢領不出來）"
      },
      {
        method: "round",
        placeUnit: 1000,
        num: randInt(12, 85) * 1000 + randInt(120, 890),
        makeStory: n => `遊樂園今天共有 ${n} 人入園，新聞報導要以「四捨五入法」取概數到千位，大約是多少人？`,
        why: "四捨五入法（看百位數字決定進位或捨去）"
      }
    ];
    const sc = pick(scenarios);
    const solved = S.solveApproxTW(sc.num, sc.method, sc.placeUnit);
    const alt = sc.method === "ceil" ? solved.result - sc.placeUnit : solved.result + sc.placeUnit;

    return {
      id,
      unitId: "approx",
      isGenerated: true,
      title: `隨機練習：${solved.methodLabel}（取到${solved.placeName}）`,
      story: sc.makeStory(sc.num),
      solver: { type: "approx", num: sc.num, method: sc.method, placeUnit: sc.placeUnit },
      steps: [
        {
          botPrompt: `先判斷生活情境！這題應該用哪一種取概數的方法？`,
          choices: shuffleUnique([
            "無條件進入法",
            "無條件捨去法",
            "四捨五入法"
          ]),
          expected: [solved.methodLabel, sc.why],
          hints: [`L1 提示：想一想生活情境：${sc.why}`],
          misconceptions: [],
          successReply: `判斷精準！這題要用「${solved.methodLabel}」！`
        },
        {
          botPrompt: `把 \`${sc.num}\` 用「${solved.methodLabel}」取概數到**${solved.placeName}**，答案是多少？`,
          choices: shuffleUnique([String(solved.result), String(alt), String(sc.num)]),
          expected: [String(solved.result), `${solved.result}元`, `${solved.result}人`],
          hints: [`L1 提示：${solved.reason}`, `L2 提示：${solved.formula}`],
          misconceptions: [],
          successReply: `答對了 🎉 \`${solved.formula}\`！來看看四位分級表吧！`
        }
      ]
    };
  }

  // 7. 周長與面積隨機題
  function genAreaProblem() {
    const id = `gen-area-${Date.now()}-${randInt(10, 99)}`;
    const w = randInt(5, 14);
    const h = randInt(3, w - 1);
    const unit = pick(["公尺", "公分"]);
    const askArea = Math.random() < 0.5;
    const solved = S.solveAreaPerimeterTW(w, h, unit);
    const targetName = askArea ? "面積" : "周長";
    const ans = askArea ? solved.area : solved.perimeter;
    const ansUnit = askArea ? solved.areaUnit : unit;
    const wrongOther = askArea ? solved.perimeter : solved.area;

    return {
      id,
      unitId: "area",
      isGenerated: true,
      title: `隨機練習：長方形${targetName}（${w}×${h}）`,
      story: askArea
        ? `教室的布告欄長 ${w} ${unit}、寬 ${h} ${unit}，如果要用色紙「鋪滿整個布告欄」，面積是多少${solved.areaUnit}？`
        : `一個長方形花圃長 ${w} ${unit}、寬 ${h} ${unit}，沿著「花圃外圍繞一圈」掛彩帶，需要幾${unit}彩帶？`,
      solver: { type: "area", width: w, height: h, unit },
      steps: [
        {
          botPrompt: `抓出關鍵字！這題要算的是「周長」還是「面積」？公式是什麼？`,
          choices: [
            "周長：(長 + 寬) × 2",
            "面積：長 × 寬"
          ],
          expected: askArea ? ["面積：長×寬", "面積", "長×寬"] : ["周長：(長+寬)×2", "周長", "(長+寬)×2"],
          hints: [
            askArea ? "L1 提示：「鋪滿裡面」算的是大小 → 面積（長 × 寬）！" : "L1 提示：「外圍繞一圈」算的是邊線長度 → 周長 (長 + 寬) × 2！"
          ],
          misconceptions: [],
          successReply: `沒錯！這題要算的是**${targetName}**！`
        },
        {
          botPrompt: `代入長 ${w} ${unit}、寬 ${h} ${unit}，算出的${targetName}是多少 ${ansUnit}？`,
          choices: shuffleUnique([`${ans} ${ansUnit}`, `${wrongOther} ${ansUnit}`, `${w + h} ${ansUnit}`]),
          expected: [String(ans), `${ans}${ansUnit}`],
          hints: [
            askArea ? `L1 提示：面積 = ${w} × ${h} = ${ans}！` : `L1 提示：周長 = (${w} + ${h}) × 2 = ${w + h} × 2 = ${ans}！`
          ],
          misconceptions: [
            { contains: String(wrongOther), reply: `小心！${wrongOther} 是算成「${askArea ? "周長" : "面積"}」了喔！再代入正確公式算算看！` }
          ],
          successReply: `破關成功 🎉 答案是 ${ans} ${ansUnit}！`
        }
      ]
    };
  }

  // 8. 角度與旋轉角隨機題
  function genAngleProblem() {
    const id = `gen-angle-${Date.now()}-${randInt(10, 99)}`;
    const isClock = Math.random() < 0.5;

    if (isClock) {
      const startH = pick([12, 1, 2, 3, 6, 9]);
      const steps = randInt(2, 7);
      const solved = S.solveAngleTW("clock", startH, steps);
      return {
        id,
        unitId: "angle",
        isGenerated: true,
        title: `隨機練習：鐘面旋轉角（從 ${startH} 轉到 ${solved.endHour}）`,
        story: `時鐘指針從 ${startH} 開始，沿著順時針方向轉了 ${steps} 大格停在 ${solved.endHour}，請問共轉了幾度？`,
        solver: { type: "angle", mode: "clock", v1: startH, v2: steps },
        steps: [
          {
            botPrompt: `鐘面每轉 1 大格是 30°，現在順時針轉了 ${steps} 大格，算式應該怎麼列？`,
            choices: shuffleUnique([`30 × ${steps}`, `15 × ${steps}`, `60 × ${steps}`]),
            expected: [`30×${steps}`, `30*${steps}`, String(solved.degrees)],
            hints: [`L1 提示：1 大格 = 30°，${steps} 大格就是 \`30 × ${steps}\`！`],
            misconceptions: [],
            successReply: `沒錯！就是 \`30° × ${steps}\`！`
          },
          {
            botPrompt: `\`30° × ${steps}\` 等於幾度呢？`,
            choices: shuffleUnique([`${solved.degrees} 度`, `${solved.degrees + 30} 度`, `${solved.degrees - 30} 度`]),
            expected: [String(solved.degrees), `${solved.degrees}度`, `${solved.degrees}°`],
            hints: [`L1 提示：3 × ${steps} = ${3 * steps}，後面補一個 0 → ${solved.degrees}°！`],
            misconceptions: [],
            successReply: `答對了 🎉 共轉了 ${solved.degrees}°（${solved.kind}）！`
          }
        ]
      };
    }

    const baseAngle = pick([90, 180]);
    const baseName = baseAngle === 90 ? "直角（90°）" : "平角（180°）";
    const known = baseAngle === 90 ? randInt(25, 65) : randInt(35, 145);
    const solved = S.solveAngleTW("compose", baseAngle, known);

    return {
      id,
      unitId: "angle",
      isGenerated: true,
      title: `隨機練習：${baseName}拆分求角度`,
      story: `兩個角拼起來剛好是一個${baseName}，其中一個角是 ${known}°，請問另一個角是幾度？`,
      solver: { type: "angle", mode: "compose", v1: baseAngle, v2: known },
      steps: [
        {
          botPrompt: `兩個角合起來是${baseName}，已知其中一個角是 ${known}°，另一個角要怎麼算？`,
          choices: shuffleUnique([`${baseAngle} - ${known}`, `${baseAngle} + ${known}`, `360 - ${known}`]),
          expected: [`${baseAngle}-${known}`, String(solved.unknownAngle)],
          hints: [`L1 提示：全部是 ${baseAngle}°，扣掉已知的 ${known}°！`],
          misconceptions: [],
          successReply: `對！用 \`${baseAngle}° - ${known}°\`！`
        },
        {
          botPrompt: `算算看 \`${baseAngle} - ${known}\` 等於幾度？`,
          choices: shuffleUnique([`${solved.unknownAngle} 度`, `${solved.unknownAngle + 10} 度`, `${Math.max(5, solved.unknownAngle - 10)} 度`]),
          expected: [String(solved.unknownAngle), `${solved.unknownAngle}度`, `${solved.unknownAngle}°`],
          hints: [`L1 提示：${baseAngle} - ${known} = ${solved.unknownAngle}°！`],
          misconceptions: [],
          successReply: `破關成功 🎉 另一個角是 ${solved.unknownAngle}°！`
        }
      ]
    };
  }

  function generateRandomProblem(unitId) {
    switch (unitId) {
      case "mixed": return genMixedProblem();
      case "div": return genDivProblem();
      case "frac": return genFracProblem();
      case "dec": return genDecProblem();
      case "time": return genTimeProblem();
      case "approx": return genApproxProblem();
      case "area": return genAreaProblem();
      case "angle": return genAngleProblem();
      default: return genMixedProblem();
    }
  }

  // 把老師在網頁表單新增的「自訂四則算式」自動轉成多步驟蘇格拉底引導題！
  function buildAutoMixedQuestion({ title, story, expr }) {
    const solved = S.solveMixedOpsTW(expr);
    if (!solved.ok) return { ok: false, error: solved.reason };

    const steps = solved.steps.map((st, idx) => {
      const isLast = idx === solved.steps.length - 1;
      const ansStr = String(st.stepResult);
      const wrong1 = String(st.stepResult + (st.stepResult > 10 ? 10 : 2));
      const wrong2 = String(Math.max(1, st.stepResult - 1));
      return {
        botPrompt: idx === 0
          ? `我們來一步步解這道自訂題！\n算式：\`${solved.original}\`\n依照「${st.ruleLabel}」，第一步要先算 \`${st.a} ${st.op} ${st.b}\`，等於多少？`
          : `太棒了！算式變成 \`${st.exprBeforePlain}\`。\n接下來依據「${st.ruleLabel}」，算 \`${st.a} ${st.op} ${st.b}\` 是多少？`,
        choices: shuffleUnique([ansStr, wrong1, wrong2]),
        expected: [ansStr],
        hints: [
          `L1 提示：這一關的規則是「${st.ruleLabel}」。`,
          `L2 提示：專心算 \`${st.a} ${st.op} ${st.b}\`，其他數字先不動喔！`,
          `L3 提示：\`${st.subExpr}\`！`
        ],
        misconceptions: [],
        successReply: isLast
          ? `破關成功 🎉 答案是 ${solved.answer}！看看完整的逐次減項標準寫法吧！`
          : `答對了！這一步得到 ${st.stepResult}，算式變成 \`= ${st.exprAfterPlain}\`。`
      };
    });

    return {
      ok: true,
      question: {
        id: `custom-${Date.now()}`,
        unitId: "mixed",
        isCustom: true,
        title: title || `自訂題：${solved.original}`,
        story: story || `請用台灣小四「逐次減項」方式計算：${solved.original}`,
        solver: { type: "mixed", expr: solved.original },
        steps
      }
    };
  }

  // 通用自訂問答題建構（支援所有單元）
  function buildCustomManualQuestion({ unitId, title, story, prompt, answer, hint1, hint2, wrongChoice1, wrongChoice2 }) {
    const choices = shuffleUnique([answer, wrongChoice1, wrongChoice2].filter(Boolean));
    return {
      id: `custom-${Date.now()}`,
      unitId,
      isCustom: true,
      title: title || "老師新增練習題",
      story,
      solver: null,
      steps: [
        {
          botPrompt: prompt || "請依照學校教的步驟算算看，答案是多少呢？",
          choices,
          expected: [answer],
          hints: [
            hint1 ? `L1 提示：${hint1}` : "L1 提示：先圈出題目裡的數字和關鍵字！",
            hint2 ? `L2 提示：${hint2}` : `L2 提示：再檢查看看進位、對齊或計算順序喔！`,
            `L3 提示：正確答案是 ${answer}，試著驗算看看為什麼！`
          ],
          misconceptions: [],
          successReply: `太厲害了 🎉 這題老師自訂題答對了！答案就是 ${answer}！`
        }
      ]
    };
  }

  global.MathGeneratorTW = {
    generateRandomProblem,
    buildAutoMixedQuestion,
    buildCustomManualQuestion
  };
})(window);
