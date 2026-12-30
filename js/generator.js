/* ==========================================================================
   台灣 108 課綱國小四年級「防重複抽牌 × 43 種題型動態出題引擎」 (Generator v2)
   - Shuffle Bag 抽牌袋 + 最近 30 題指紋防重：保證不連續重複題型與情境
   - 支援「🌈 綜合隨機挑戰」跨單元抽題與考前範圍勾選
   - 支援全八大單元「一鍵自動拆解」自訂題目產生器
   ========================================================================== */

(function (global) {
  "use strict";

  const S = global.MathSolverTW;

  const ALL_UNIT_IDS = ["mixed", "div", "frac", "dec", "time", "approx", "area", "angle"];

  const KIDS = ["小傑", "小晴", "小安", "小宇", "可樂", "小語", "阿豪", "多多"];
  const STORY_THEMES = [
    { place: "恐龍樂園", item: "恐龍貼紙", unit: "張", snack: "恐龍造型餅乾", sUnit: "片", box: "盒", vehicle: "遊園小火車" },
    { place: "珍珠奶茶店", item: "集點卡", unit: "張", snack: "珍奶麻糬", sUnit: "顆", box: "袋", vehicle: "外送餐車" },
    { place: "太空補給站", item: "能量水晶", unit: "顆", snack: "太空餅乾", sUnit: "片", box: "箱", vehicle: "太空梭" },
    { place: "卡牌商店", item: "閃亮卡牌", unit: "張", snack: "小熊軟糖", sUnit: "顆", box: "包", vehicle: "接駁車" },
    { place: "貓咪咖啡廳", item: "貓咪書籤", unit: "張", snack: "魚形餅乾", sUnit: "片", box: "盒", vehicle: "觀光巴士" },
    { place: "校外教學", item: "紀念徽章", unit: "枚", snack: "手工蛋捲", sUnit: "根", box: "盒", vehicle: "遊覽車" },
    { place: "運動會園遊會", item: "闖關券", unit: "張", snack: "地瓜球", sUnit: "顆", box: "袋", vehicle: "校車" },
    { place: "烘焙教室", item: "食譜卡", unit: "張", snack: "杯子蛋糕", sUnit: "個", box: "盒", vehicle: "餐車" }
  ];

  // Shuffle bag state & recent problem fingerprints
  const templateBags = {};
  let unitMixBag = [];
  let themeBag = [];
  const recentSignatures = [];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function shuffleUnique(list) {
    const seen = new Set();
    const out = [];
    for (const item of list) {
      const key = String(item);
      if (key && !seen.has(key)) {
        seen.add(key);
        out.push(item);
      }
    }
    return shuffleArray(out);
  }

  function drawTheme() {
    if (!themeBag.length) themeBag = shuffleArray(STORY_THEMES);
    return themeBag.pop();
  }

  function drawTemplate(unitId, templates) {
    if (!templateBags[unitId] || !templateBags[unitId].length) {
      templateBags[unitId] = shuffleArray(templates.map((_, idx) => idx));
    }
    const idx = templateBags[unitId].pop();
    return templates[idx];
  }

  function recordSignature(sig) {
    recentSignatures.push(sig);
    if (recentSignatures.length > 35) recentSignatures.shift();
  }

  function uid(prefix) {
    return `gen-${prefix}-${Date.now()}-${randInt(100, 999)}`;
  }

  /* ==================== 1. 整數四則與併式 (7 種題型) ==================== */
  const MIXED_TEMPLATES = [
    // T1: (A - B) ÷ C
    () => {
      const th = drawTheme();
      const kid = pick(KIDS);
      const c = randInt(3, 8);
      const q = randInt(4, 13);
      const rem = c * q;
      const b = randInt(5, 19);
      const a = rem + b;
      const expr = `(${a} - ${b}) ÷ ${c}`;
      return {
        sig: `m1:${expr}`,
        problem: {
          id: uid("mixed"), unitId: "mixed", isGenerated: true,
          title: `${th.place}：${th.snack}平分（括號先減後除）`,
          story: `在${th.place}裡，${kid}有 ${a} ${th.sUnit}${th.snack}，先分掉 ${b} ${th.sUnit}後，剩下的平分給 ${c} 位朋友，每人拿到幾${th.sUnit}？`,
          solver: { type: "mixed", expr },
          steps: [
            {
              botPrompt: `題目要先算「剩下幾${th.sUnit}」，再平分給 ${c} 人。寫成一個併式應該選哪一個？`,
              choices: shuffleUnique([expr, `${a} - ${b} ÷ ${c}`, `${a} - ${b} = ${rem} ÷ ${c}`]),
              expected: [expr.replace(/\s+/g, ""), `(${a}-${b})/${c}`],
              hints: [`L1 提示：一定要先算「${a} - ${b}」，沒有括號會先算除法喔！`, `L2 提示：把減法用括號包起來：${expr}`],
              misconceptions: [
                { contains: "=", reply: "抓到連等式錯誤！不能把兩個等號連在一起寫，要用括號合併成一個算式喔！" },
                { exact: `${a}-${b}÷${c}`, reply: "少了括號會變成先算除法喔！幫減法加上括號吧！" }
              ],
              successReply: `答對了！加上括號 \`${expr}\` 就能先算剩下的數量 ✨`
            },
            {
              botPrompt: `逐次減項第一步：括號裡的 \`${a} - ${b}\` 等於多少？`,
              choices: shuffleUnique([String(rem), String(rem + 2), String(a + b)]),
              expected: [String(rem), `${rem}÷${c}`],
              hints: [`L1 提示：算算看 ${a} 減掉 ${b}。`, `L2 提示：${a} - ${b} = ${rem}！`],
              misconceptions: [{ exact: String(a + b), reply: "分掉會變少，應該要用減法喔！" }],
              successReply: `讚！下一行寫成 \`= ${rem} ÷ ${c}\`！`
            },
            {
              botPrompt: `最後一步：\`= ${rem} ÷ ${c}\`，每人拿到幾${th.sUnit}？`,
              choices: shuffleUnique([String(q), String(q + 1), String(Math.max(1, q - 1))]),
              expected: [String(q), `${q}${th.sUnit}`],
              hints: [`L1 提示：想想 ${c} × 多少 = ${rem}？`, `L2 提示：答案是 ${q} ${th.sUnit}！`],
              misconceptions: [],
              successReply: `破關成功 🎉 每人拿到 ${q} ${th.sUnit}${th.snack}！`
            }
          ]
        }
      };
    },
    // T2: (A + B) ÷ C
    () => {
      const th = drawTheme();
      const kid = pick(KIDS);
      const c = randInt(4, 9);
      const q = randInt(5, 14);
      const total = c * q;
      const a = randInt(Math.floor(total * 0.35), Math.floor(total * 0.65));
      const b = total - a;
      const expr = `(${a} + ${b}) ÷ ${c}`;
      return {
        sig: `m2:${expr}`,
        problem: {
          id: uid("mixed"), unitId: "mixed", isGenerated: true,
          title: `${th.place}：合起來裝袋（括號先加後除）`,
          story: `${kid}在${th.place}收集了紅色${th.item} ${a} ${th.unit}、藍色${th.item} ${b} ${th.unit}，合起來每 ${c} ${th.unit}裝成一包，可以裝成幾包？`,
          solver: { type: "mixed", expr },
          steps: [
            {
              botPrompt: `要先算「紅藍合起來共幾${th.unit}」，再每 ${c} ${th.unit}分一包！正確併式是哪一個？`,
              choices: shuffleUnique([expr, `${a} + ${b} ÷ ${c}`, `(${a} - ${b}) ÷ ${c}`]),
              expected: [expr.replace(/\s+/g, ""), `(${a}+${b})/${c}`],
              hints: [`L1 提示：沒加括號會先算除法喔，要把加法用括號包起來！`, `L2 提示：寫成 \`${expr}\`！`],
              misconceptions: [{ exact: `${a}+${b}÷${c}`, reply: "沒有括號會先算除法喔！合起來要先算，所以加法要加括號！" }],
              successReply: `超棒！寫成 \`${expr}\`！`
            },
            {
              botPrompt: `第一步先算括號內 \`${a} + ${b}\` 等於多少？`,
              choices: shuffleUnique([String(total), String(total + 10), String(Math.abs(a - b))]),
              expected: [String(total)],
              hints: [`L1 提示：把 ${a} 和 ${b} 加起來等於 ${total}！`],
              misconceptions: [],
              successReply: `沒錯！算式變成 \`= ${total} ÷ ${c}\`！`
            },
            {
              botPrompt: `最後一步：\`= ${total} ÷ ${c}\`，可以裝成幾包？`,
              choices: shuffleUnique([String(q), String(q + 2), String(Math.max(1, q - 1))]),
              expected: [String(q), `${q}包`],
              hints: [`L1 提示：${c} × ${q} = ${total}，所以是 ${q} 包！`],
              misconceptions: [],
              successReply: `太厲害了 🎉 可以裝成 ${q} 包！`
            }
          ]
        }
      };
    },
    // T3: base + price × qty
    () => {
      const combos = [
        { m: "便當", pm: randInt(75, 115), s: "冬瓜茶", ps: randInt(15, 30) },
        { m: "繪本", pm: randInt(120, 210), s: "貼紙包", ps: randInt(15, 35) },
        { m: "造型鉛筆盒", pm: randInt(65, 130), s: "彩虹筆", ps: randInt(12, 26) },
        { m: "恐龍模型", pm: randInt(150, 260), s: "鑰匙圈", ps: randInt(18, 35) }
      ];
      const cb = pick(combos);
      const qty = randInt(2, 6);
      const mul = cb.ps * qty;
      const ans = cb.pm + mul;
      const expr = `${cb.pm} + ${cb.ps} × ${qty}`;
      return {
        sig: `m3:${expr}`,
        problem: {
          id: uid("mixed"), unitId: "mixed", isGenerated: true,
          title: `買${cb.m}和${cb.s}（先乘除後加減）`,
          story: `一個${cb.m} ${cb.pm} 元，一個${cb.s} ${cb.ps} 元。${pick(KIDS)}買了 1 個${cb.m}和 ${qty} 個${cb.s}，一共要付多少元？`,
          solver: { type: "mixed", expr },
          steps: [
            {
              botPrompt: `依照台灣小學「單位量 × 單位數」的約定，哪一個併式最標準？`,
              choices: shuffleUnique([expr, `(${cb.pm} + ${cb.ps}) × ${qty}`, `${cb.pm} + ${qty} × ${cb.ps}`]),
              expected: [expr.replace(/\s+/g, ""), `${cb.pm}+${cb.ps}*${qty}`],
              hints: [`L1 提示：每份 ${cb.ps} 元買 ${qty} 個，寫成 \`${cb.ps} × ${qty}\`！`, `L2 提示：答案是 \`${expr}\`！`],
              misconceptions: [
                { contains: "(", reply: `加上括號會變成${cb.m}也買 ${qty} 個喔！` },
                { exact: `${cb.pm}+${qty}×${cb.ps}`, reply: `小四應用題重視「每份量 × 份數」，寫成 \`${cb.ps} × ${qty}\` 最標準！` }
              ],
              successReply: `完全正確！\`${expr}\` 不用括號就會先算乘法！`
            },
            {
              botPrompt: `先乘除、後加減！第一步先算 \`${cb.ps} × ${qty}\` 是多少元？`,
              choices: shuffleUnique([String(mul), String(cb.pm + cb.ps), String(mul + cb.ps)]),
              expected: [String(mul)],
              hints: [`L1 提示：先算乘法 \`${cb.ps} × ${qty}\` = ${mul}！`],
              misconceptions: [{ exact: String(cb.pm + cb.ps), reply: "不能先算加法喔！記住口訣：先乘除、後加減！" }],
              successReply: `答對了！寫成 \`= ${cb.pm} + ${mul}\`！`
            },
            {
              botPrompt: `最後一步：\`${cb.pm} + ${mul}\` 共要付幾元？`,
              choices: shuffleUnique([String(ans), String(ans + 10), String(ans - 10)]),
              expected: [String(ans), `${ans}元`],
              hints: [`L1 提示：${cb.pm} + ${mul} = ${ans} 元！`],
              misconceptions: [],
              successReply: `答對了 🎉 一共要付 ${ans} 元！`
            }
          ]
        }
      };
    },
    // T4: wallet - price × qty
    () => {
      const price = randInt(18, 45);
      const qty = randInt(3, 6);
      const cost = price * qty;
      const wallet = Math.ceil((cost + randInt(30, 120)) / 50) * 50;
      const ans = wallet - cost;
      const drink = pick(["珍珠奶茶", "柳橙汁", "鮮奶茶", "多多綠茶"]);
      const expr = `${wallet} - ${price} × ${qty}`;
      return {
        sig: `m4:${expr}`,
        problem: {
          id: uid("mixed"), unitId: "mixed", isGenerated: true,
          title: `買${drink}找零（先乘後減）`,
          story: `${pick(KIDS)}帶了 ${wallet} 元去買飲料，一杯${drink} ${price} 元，買了 ${qty} 杯，還剩下多少元？`,
          solver: { type: "mixed", expr },
          steps: [
            {
              botPrompt: `先算買飲料共花幾元，再從 ${wallet} 元扣掉！正確併式是哪一個？`,
              choices: shuffleUnique([expr, `(${wallet} - ${price}) × ${qty}`, `${price} × ${qty} - ${wallet}`]),
              expected: [expr.replace(/\s+/g, ""), `${wallet}-${price}*${qty}`],
              hints: [`L1 提示：總金額 ${wallet} 元減掉 ${qty} 杯飲料的價錢 \`${price} × ${qty}\`！`],
              misconceptions: [{ contains: "(", reply: "加括號會變成先減掉 1 杯再乘以杯數，就不對囉！" }],
              successReply: `對！寫成 \`${expr}\`！`
            },
            {
              botPrompt: `第一步先算乘法 \`${price} × ${qty}\` 是多少元？`,
              choices: shuffleUnique([String(cost), String(wallet - price), String(cost + 10)]),
              expected: [String(cost)],
              hints: [`L1 提示：先乘除、後加減：${price} × ${qty} = ${cost}。`],
              misconceptions: [{ exact: String(wallet - price), reply: "要先乘除、後加減喔！先算 `×` 再算 `-`！" }],
              successReply: `讚！算式變成 \`= ${wallet} - ${cost}\`！`
            },
            {
              botPrompt: `最後一步：\`${wallet} - ${cost}\` 還剩下幾元？`,
              choices: shuffleUnique([String(ans), String(ans + 10), String(Math.max(1, ans - 10))]),
              expected: [String(ans), `${ans}元`],
              hints: [`L1 提示：${wallet} - ${cost} = ${ans} 元！`],
              misconceptions: [],
              successReply: `破關成功 🎉 還剩下 ${ans} 元！`
            }
          ]
        }
      };
    },
    // T5: (A - B) × C (折扣價買多份)
    () => {
      const orig = randInt(45, 95);
      const disc = randInt(5, 18);
      const sale = orig - disc;
      const qty = randInt(3, 7);
      const ans = sale * qty;
      const item = pick(["漢堡", "壽司便當", "繪本", "模型包"]);
      const expr = `(${orig} - ${disc}) × ${qty}`;
      return {
        sig: `m5:${expr}`,
        problem: {
          id: uid("mixed"), unitId: "mixed", isGenerated: true,
          title: `特價優惠買多份（括號先減後乘）`,
          story: `一個${item}原價 ${orig} 元，今天特價每個便宜 ${disc} 元。${pick(KIDS)}買了 ${qty} 個，一共要付多少元？`,
          solver: { type: "mixed", expr },
          steps: [
            {
              botPrompt: `要先算出「特價後一個幾元」，再乘以 ${qty} 個！哪一個併式正確？`,
              choices: shuffleUnique([expr, `${orig} - ${disc} × ${qty}`, `${orig} × ${qty} - ${disc}`]),
              expected: [expr.replace(/\s+/g, ""), `(${orig}-${disc})*${qty}`],
              hints: [`L1 提示：每個都便宜 ${disc} 元，要先算 \`${orig} - ${disc}\`，所以要加括號！`],
              misconceptions: [{ exact: `${orig}-${disc}×${qty}`, reply: "少了括號會變成先算減掉多少倍，括號包住 `原價 - 折扣` 才會先算特價喔！" }],
              successReply: `超準！\`${expr}\`！`
            },
            {
              botPrompt: `先算括號裡 \`${orig} - ${disc}\`，特價後一個多少元？`,
              choices: shuffleUnique([String(sale), String(orig + disc), String(sale - 5)]),
              expected: [String(sale)],
              hints: [`L1 提示：${orig} 減掉 ${disc} 等於 ${sale} 元！`],
              misconceptions: [],
              successReply: `對！算式變成 \`= ${sale} × ${qty}\`！`
            },
            {
              botPrompt: `最後一步：\`${sale} × ${qty}\` 一共要付幾元？`,
              choices: shuffleUnique([String(ans), String(ans + sale), String(Math.max(10, ans - 10))]),
              expected: [String(ans), `${ans}元`],
              hints: [`L1 提示：${sale} × ${qty} = ${ans} 元！`],
              misconceptions: [],
              successReply: `太棒了 🎉 一共要付 ${ans} 元！`
            }
          ]
        }
      };
    },
    // T6: A × B + C × D (雙乘法加總)
    () => {
      const p1 = randInt(15, 35), q1 = randInt(2, 5);
      const p2 = randInt(12, 28), q2 = randInt(2, 5);
      const m1 = p1 * q1, m2 = p2 * q2, ans = m1 + m2;
      const expr = `${p1} × ${q1} + ${p2} × ${q2}`;
      return {
        sig: `m6:${expr}`,
        problem: {
          id: uid("mixed"), unitId: "mixed", isGenerated: true,
          title: `點心雙拼總價（兩組乘法再相加）`,
          story: `麵包店裡，一個紅豆麵包 ${p1} 元，一個甜甜圈 ${p2} 元。媽媽買了 ${q1} 個紅豆麵包和 ${q2} 個甜甜圈，共要付多少元？`,
          solver: { type: "mixed", expr },
          steps: [
            {
              botPrompt: `看算式 \`${expr}\`，有兩個乘法和一個加法！依照先乘除後加減，先算左邊 \`${p1} × ${q1}\` 等於多少？`,
              choices: shuffleUnique([String(m1), String(p1 + q1), String(m1 + p1)]),
              expected: [String(m1)],
              hints: [`L1 提示：${p1} × ${q1} = ${m1} 元！`],
              misconceptions: [],
              successReply: `答對了！接著看右邊乘法 \`${p2} × ${q2}\`！`
            },
            {
              botPrompt: `接著算右邊 \`${p2} × ${q2}\` 等於多少元？`,
              choices: shuffleUnique([String(m2), String(m1 + p2), String(m2 + p2)]),
              expected: [String(m2)],
              hints: [`L1 提示：千萬不能先算 \`${m1} + ${p2}\` 喔！要先算乘法 \`${p2} × ${q2}\` = ${m2}！`],
              misconceptions: [{ exact: String(m1 + p2), reply: "停！不可以先做中間的加法喔，右邊還有乘法要先算！" }],
              successReply: `太棒了！算式變成 \`= ${m1} + ${m2}\`！`
            },
            {
              botPrompt: `最後一步：\`${m1} + ${m2}\` 共要付幾元？`,
              choices: shuffleUnique([String(ans), String(ans + 10), String(Math.max(10, ans - 10))]),
              expected: [String(ans), `${ans}元`],
              hints: [`L1 提示：${m1} + ${m2} = ${ans} 元！`],
              misconceptions: [],
              successReply: `破關成功 🎉 共要付 ${ans} 元！`
            }
          ]
        }
      };
    },
    // T7: A ÷ B ÷ C (連除問題 N-4-3)
    () => {
      const th = drawTheme();
      const c = randInt(3, 6);
      const b = randInt(3, 6);
      const q = randInt(4, 10);
      const mid = c * q;
      const a = b * mid;
      const expr = `${a} ÷ ${b} ÷ ${c}`;
      return {
        sig: `m7:${expr}`,
        problem: {
          id: uid("mixed"), unitId: "mixed", isGenerated: true,
          title: `${th.place}：連除分組（由左而右）`,
          story: `${th.place}共有 ${a} ${th.sUnit}${th.snack}，先平分裝成 ${b} 大箱，再把每大箱平分給 ${c} 位小朋友，每人分到幾${th.sUnit}？`,
          solver: { type: "mixed", expr },
          steps: [
            {
              botPrompt: `算式是連除 \`${expr}\`！只有除法時要「由左而右」算，第一步 \`${a} ÷ ${b}\`（每大箱有幾${th.sUnit}）是多少？`,
              choices: shuffleUnique([String(mid), String(q), String(mid + b)]),
              expected: [String(mid)],
              hints: [`L1 提示：先算 ${a} ÷ ${b} = ${mid}！`],
              misconceptions: [],
              successReply: `沒錯！每大箱有 ${mid} ${th.sUnit}，算式變成 \`= ${mid} ÷ ${c}\`！`
            },
            {
              botPrompt: `最後一步：\`= ${mid} ÷ ${c}\`，每人分到幾${th.sUnit}？`,
              choices: shuffleUnique([String(q), String(q + 1), String(Math.max(1, q - 1))]),
              expected: [String(q), `${q}${th.sUnit}`],
              hints: [`L1 提示：${c} × ${q} = ${mid}！`],
              misconceptions: [],
              successReply: `答對了 🎉 每人分到 ${q} ${th.sUnit}${th.snack}！`
            }
          ]
        }
      };
    }
  ];

  /* ==================== 2. 二位數除法與估商 (5 種題型) ==================== */
  const DIV_TEMPLATES = [
    // D1: 末位消 0 餘數還原陷阱
    () => {
      const th = drawTheme();
      const baseD = pick([2, 3, 4, 5, 6, 7]);
      const divisor = baseD * 10;
      const q = randInt(11, 34);
      const rSmall = randInt(1, baseD - 1);
      const dividend = q * divisor + rSmall * 10;
      const actualRem = rSmall * 10;
      return {
        sig: `d1:${dividend}/${divisor}`,
        problem: {
          id: uid("div"), unitId: "div", isGenerated: true,
          title: `末位消 0 陷阱（${dividend} ÷ ${divisor}）`,
          story: `${th.place}準備了 ${dividend} ${th.sUnit}${th.snack}，每 ${divisor} ${th.sUnit}裝成一${th.box}，最多裝滿幾${th.box}？還剩幾${th.sUnit}？`,
          solver: { type: "div", dividend, divisor },
          steps: [
            {
              botPrompt: `同時劃掉一個 0 先算 \`${dividend / 10} ÷ ${baseD}\`，商是 ${q}，消 0 後的「小餘數」是多少？`,
              choices: shuffleUnique([String(rSmall), String(actualRem), String(rSmall + 1)]),
              expected: [String(rSmall)],
              hints: [`L1 提示：${q} × ${baseD} = ${q * baseD}，${dividend / 10} 減掉它剩 ${rSmall}！`],
              misconceptions: [],
              successReply: `對！\`${dividend / 10} ÷ ${baseD} = ${q} ... ${rSmall}\`！接下來小心陷阱 ⚠️`
            },
            {
              botPrompt: `回到原題 \`${dividend} ÷ ${divisor}\`，最多裝滿 ${q} ${th.box}，那「真正剩下幾${th.sUnit}」？`,
              choices: shuffleUnique([`${actualRem} ${th.sUnit}`, `${rSmall} ${th.sUnit}`, `${actualRem + 10} ${th.sUnit}`]),
              expected: [String(actualRem), `${actualRem}${th.sUnit}`],
              hints: [`L1 提示：驗算 ${q} × ${divisor} = ${q * divisor}，還差 ${actualRem}！`, `L2 提示：被劃掉的 0 要還給餘數 → ${actualRem}！`],
              misconceptions: [{ exact: String(rSmall), reply: `差點中計啦 😄！${q} × ${divisor} = ${q * divisor}，把劃掉的 0 還給餘數是多少？` }],
              successReply: `漂亮避開消 0 陷阱 🎉 裝滿 ${q} ${th.box}，剩 ${actualRem} ${th.sUnit}！`
            }
          ]
        }
      };
    },
    // D2: 二位數估商直式
    () => {
      const divisor = pick([18, 19, 21, 22, 28, 29, 31, 32, 38, 39, 41, 42]);
      const rounded = Math.round(divisor / 10) * 10;
      const q = randInt(12, 29);
      const rem = randInt(2, divisor - 1);
      const dividend = q * divisor + rem;
      return {
        sig: `d2:${dividend}/${divisor}`,
        problem: {
          id: uid("div"), unitId: "div", isGenerated: true,
          title: `二位數估商直式（${dividend} ÷ ${divisor}）`,
          story: `圖書館買了 ${dividend} 本漫畫書，每層書架放 ${divisor} 本，最多放滿幾層？還剩幾本？`,
          solver: { type: "div", dividend, divisor },
          steps: [
            {
              botPrompt: `第一步「估商」：要把除數 ${divisor} 看成哪個最接近的整十數來試商？`,
              choices: shuffleUnique([String(rounded), String(rounded + 10), String(Math.max(10, rounded - 10))]),
              expected: [String(rounded)],
              hints: [`L1 提示：${divisor} 最接近 ${rounded}！`],
              misconceptions: [],
              successReply: `答對了！把 ${divisor} 看成 ${rounded} 試商最快！`
            },
            {
              botPrompt: `用草稿紙列直式算算看 \`${dividend} ÷ ${divisor}\` 的商和餘數是多少？（記得餘數 < ${divisor}）`,
              choices: shuffleUnique([`${q} ... ${rem}`, `${q - 1} ... ${rem + divisor}`, `${q} ... ${rem - 1}`]),
              expected: [`${q}...${rem}`, `${q}餘${rem}`],
              hints: [`L1 提示：${q} × ${divisor} = ${q * divisor}，再用 ${dividend} 減掉它！`, `L2 提示：答案是 \`${q} ... ${rem}\`！`],
              misconceptions: [{ contains: String(rem + divisor), reply: `餘數 ${rem + divisor} 比除數 ${divisor} 大喔，代表商還可以再大 1！` }],
              successReply: `太厲害了 🎉 放滿 ${q} 層、剩下 ${rem} 本！`
            }
          ]
        }
      };
    },
    // D3: 餘數要進 1 的生活應用題（搭車／搭帳篷）
    () => {
      const th = drawTheme();
      const divisor = pick([24, 28, 32, 36, 40]);
      const q = randInt(4, 12);
      const rem = randInt(5, divisor - 4);
      const dividend = q * divisor + rem;
      return {
        sig: `d3:${dividend}/${divisor}`,
        problem: {
          id: uid("div"), unitId: "div", isGenerated: true,
          title: `${th.place}：坐${th.vehicle}（餘數要不要加 1？）`,
          story: `四年級有 ${dividend} 位師生要去${th.place}，每輛${th.vehicle}最多坐 ${divisor} 人，最少要租幾輛${th.vehicle}才夠全部人坐？`,
          solver: { type: "div", dividend, divisor },
          steps: [
            {
              botPrompt: `先算除法 \`${dividend} ÷ ${divisor}\`，商和餘數是多少？`,
              choices: shuffleUnique([`${q} ... ${rem}`, `${q + 1} ... ${rem}`, `${q} ... 0`]),
              expected: [`${q}...${rem}`, `${q}餘${rem}`],
              hints: [`L1 提示：${q} × ${divisor} = ${q * divisor}，剩下 ${rem} 人。`],
              misconceptions: [],
              successReply: `沒錯！\`${dividend} ÷ ${divisor} = ${q} ... ${rem}\`（坐滿 ${q} 輛，還有 ${rem} 人沒上車）！`
            },
            {
              botPrompt: `關鍵思考 🧠：剩下的 ${rem} 個人也要一起出發！所以最少要租「幾輛」${th.vehicle}？`,
              choices: shuffleUnique([`${q + 1} 輛`, `${q} 輛`, `${q + 2} 輛`]),
              expected: [String(q + 1), `${q + 1}輛`],
              hints: [`L1 提示：總不能把剩下的 ${rem} 個人留在學校吧 😅！還要再多租 1 輛！`, `L2 提示：${q} + 1 = ${q + 1} 輛！`],
              misconceptions: [{ exact: `${q}輛`, reply: `只租 ${q} 輛的話，剩下的 ${rem} 個人會坐不到車喔！還要再多加 1 輛車！` }],
              successReply: `觀念滿分 🎉 最少要租 ${q + 1} 輛${th.vehicle}！`
            }
          ]
        }
      };
    },
    // D4: 餘數捨去（帶錢最多買幾個）
    () => {
      const divisor = pick([25, 35, 45, 55, 65]);
      const q = randInt(5, 14);
      const rem = randInt(6, divisor - 5);
      const dividend = q * divisor + rem;
      const item = pick(["模型車", "立體拼圖", "手繪筆記本", "彩色筆組"]);
      return {
        sig: `d4:${dividend}/${divisor}`,
        problem: {
          id: uid("div"), unitId: "div", isGenerated: true,
          title: `帶錢買${item}（餘數不夠買一個）`,
          story: `${pick(KIDS)}存了 ${dividend} 元，一個${item}賣 ${divisor} 元，最多可以買幾個？還剩幾元？`,
          solver: { type: "div", dividend, divisor },
          steps: [
            {
              botPrompt: `算 \`${dividend} ÷ ${divisor}\`，最多可以買幾個？（剩下的錢不夠再買一個喔！）`,
              choices: shuffleUnique([`${q} 個`, `${q + 1} 個`, `${q - 1} 個`]),
              expected: [String(q), `${q}個`],
              hints: [`L1 提示：${q} × ${divisor} = ${q * divisor} 元，再買一個就超過 ${dividend} 元囉！`],
              misconceptions: [{ exact: `${q + 1}個`, reply: `買 ${q + 1} 個需要 ${(q + 1) * divisor} 元，錢不夠喔！` }],
              successReply: `對！最多可以買 ${q} 個（花掉 ${q * divisor} 元）！`
            },
            {
              botPrompt: `花掉 ${q * divisor} 元後，還剩下幾元（也就是餘數）？`,
              choices: shuffleUnique([`${rem} 元`, `${rem + 5} 元`, `${Math.max(1, rem - 5)} 元`]),
              expected: [String(rem), `${rem}元`],
              hints: [`L1 提示：${dividend} - ${q * divisor} = ${rem} 元！`],
              misconceptions: [],
              successReply: `破關成功 🎉 最多買 ${q} 個，還剩 ${rem} 元！`
            }
          ]
        }
      };
    },
    // D5: 四位數 ÷ 二位數整十
    () => {
      const divisor = pick([20, 30, 40, 50]);
      const q = randInt(25, 48);
      const rem = randInt(5, divisor - 5);
      const dividend = q * divisor + rem;
      return {
        sig: `d5:${dividend}/${divisor}`,
        problem: {
          id: uid("div"), unitId: "div", isGenerated: true,
          title: `四位數除以整十（${dividend} ÷ ${divisor}）`,
          story: `玩具工廠生產了 ${dividend} 個積木零件，每 ${divisor} 個裝成一盒，可以裝滿幾盒？還剩幾個？`,
          solver: { type: "div", dividend, divisor },
          steps: [
            {
              botPrompt: `看前兩位或三位估算：\`${dividend} ÷ ${divisor}\` 的商是幾位數？十位商是多少？`,
              choices: shuffleUnique([`二位數，十位商是 ${Math.floor(q / 10)}`, `三位數，百位商是 ${Math.floor(q / 10)}`, `二位數，十位商是 ${Math.floor(q / 10) + 1}`]),
              expected: [`二位數，十位商是${Math.floor(q / 10)}`, String(Math.floor(q / 10))],
              hints: [`L1 提示：${divisor} × ${Math.floor(q / 10) * 10} = ${divisor * Math.floor(q / 10) * 10}，最接近 ${dividend}！`],
              misconceptions: [],
              successReply: `估商超準！十位商是 ${Math.floor(q / 10)}！`
            },
            {
              botPrompt: `完成直式計算，\`${dividend} ÷ ${divisor}\` 的商與餘數是多少？`,
              choices: shuffleUnique([`${q} ... ${rem}`, `${q} ... ${rem + 10}`, `${q - 1} ... ${rem}`]),
              expected: [`${q}...${rem}`, `${q}餘${rem}`],
              hints: [`L1 提示：${q} × ${divisor} = ${q * divisor}，餘數是 ${rem}！`],
              misconceptions: [],
              successReply: `答對了 🎉 可以裝滿 ${q} 盒、剩下 ${rem} 個！`
            }
          ]
        }
      };
    }
  ];

  /* ==================== 3. 分數與帶分數 (6 種題型) ==================== */
  const FRAC_TEMPLATES = [
    // F1: 帶分數借 1 減法
    () => {
      const den = pick([4, 5, 6, 7, 8, 9]);
      const w2 = randInt(1, 2), w1 = w2 + randInt(1, 2);
      const n1 = randInt(1, den - 2), n2 = randInt(n1 + 1, den - 1);
      const bW = w1 - 1, bN = n1 + den, rW = bW - w2, rN = bN - n2;
      return {
        sig: `f1:${w1}_${n1}-${w2}_${n2}/${den}`,
        problem: {
          id: uid("frac"), unitId: "frac", isGenerated: true,
          title: `帶分數借 1 減法（${w1}又${n1}/${den} - ${w2}又${n2}/${den}）`,
          story: `冰箱有 ${w1} 又 ${n1}/${den} 盒草莓蛋糕，吃掉 ${w2} 又 ${n2}/${den} 盒，還剩下幾盒？`,
          solver: { type: "frac", w1, n1, d1: den, op: "-", w2, n2, d2: den },
          steps: [
            {
              botPrompt: `\`${n1}/${den}\` 不夠減 \`${n2}/${den}\`，向整數 ${w1} 借 1（1 = ${den}/${den}）會變成多少？`,
              choices: shuffleUnique([`${bW}又${bN}/${den}`, `${bW}又${n1 + 10}/${den}`, `${w1}又${bN}/${den}`]),
              expected: [`${bW}又${bN}/${den}`, `${bW} ${bN}/${den}`],
              hints: [`L1 提示：分母是 ${den}，借 1 要加 ${den} 到分子（不是加 10）！`],
              misconceptions: [{ contains: String(n1 + 10), reply: `分數借 1 看分母喔！這題分母是 ${den}，不是借 10！` }],
              successReply: `答對了！變成 \`${bW}又${bN}/${den} - ${w2}又${n2}/${den}\`！`
            },
            {
              botPrompt: `整數減整數、分子減分子，還剩幾盒？（小四不強迫約分）`,
              choices: shuffleUnique([`${rW}又${rN}/${den}`, `${rW + 1}又${rN}/${den}`, `${rW}又${Math.max(1, rN - 1)}/${den}`]),
              expected: [`${rW}又${rN}/${den}`, `${rW} ${rN}/${den}`],
              hints: [`L1 提示：整數 ${bW} - ${w2} = ${rW}，分子 ${bN} - ${n2} = ${rN}！`],
              misconceptions: [],
              successReply: `破關成功 🎉 剩下 ${rW} 又 ${rN}/${den} 盒！`
            }
          ]
        }
      };
    },
    // F2: 帶分數進位加法
    () => {
      const den = pick([4, 5, 6, 7, 8]);
      const w1 = randInt(1, 2), w2 = randInt(1, 2);
      const n1 = randInt(Math.ceil(den / 2), den - 1);
      const n2 = randInt(den - n1 + 1, den - 1);
      const sW = w1 + w2, sN = n1 + n2, rW = sW + 1, rN = sN - den;
      return {
        sig: `f2:${w1}_${n1}+${w2}_${n2}/${den}`,
        problem: {
          id: uid("frac"), unitId: "frac", isGenerated: true,
          title: `帶分數進位加法（${w1}又${n1}/${den} + ${w2}又${n2}/${den}）`,
          story: `紅彩帶長 ${w1} 又 ${n1}/${den} 公尺，黃彩帶長 ${w2} 又 ${n2}/${den} 公尺，合起來共長幾公尺？`,
          solver: { type: "frac", w1, n1, d1: den, op: "+", w2, n2, d2: den },
          steps: [
            {
              botPrompt: `整數加整數、分子加分子（分母不變），先合併成哪一個數？`,
              choices: shuffleUnique([`${sW}又${sN}/${den}`, `${sW}又${sN}/${den * 2}`, `${rW}又${rN}/${den}`]),
              expected: [`${sW}又${sN}/${den}`, `${rW}又${rN}/${den}`],
              hints: [`L1 提示：分母保持 ${den} 不相加！分子 ${n1} + ${n2} = ${sN}。`],
              misconceptions: [{ contains: `/${den * 2}`, reply: `分母不可以相加喔！分母保持 ${den}！` }],
              successReply: `沒錯！分子滿 ${den} 了可以進位！`
            },
            {
              botPrompt: `把滿 ${den}/${den} 的部分進位成 1，最終帶分數是多少？`,
              choices: shuffleUnique([`${rW}又${rN}/${den}`, `${sW}又${rN}/${den}`, `${rW}又${rN + 1}/${den}`]),
              expected: [`${rW}又${rN}/${den}`, `${rW} ${rN}/${den}`],
              hints: [`L1 提示：整數進 1 變 ${rW}，分子 ${sN} - ${den} = ${rN}！`],
              misconceptions: [],
              successReply: `答對了 🎉 共長 ${rW} 又 ${rN}/${den} 公尺！`
            }
          ]
        }
      };
    },
    // F3: 假分數換帶分數
    () => {
      const den = pick([3, 4, 5, 6, 7, 8]);
      const w = randInt(2, 4);
      const r = randInt(1, den - 1);
      const num = w * den + r;
      return {
        sig: `f3:${num}/${den}`,
        problem: {
          id: uid("frac"), unitId: "frac", isGenerated: true,
          title: `假分數換帶分數（${num}/${den}）`,
          story: `一個披薩切成 ${den} 片，派對上共有 ${num}/${den} 個披薩，換成帶分數是幾個披薩？`,
          solver: { type: "frac-special", mode: "improper-to-mixed", w: 0, n: num, d: den },
          steps: [
            {
              botPrompt: `假分數換帶分數用「分子 ÷ 分母」！算算看 \`${num} ÷ ${den}\` 商和餘數是多少？`,
              choices: shuffleUnique([`${w} ... ${r}`, `${w - 1} ... ${r + den}`, `${w} ... ${r + 1}`]),
              expected: [`${w}...${r}`, `${w}餘${r}`],
              hints: [`L1 提示：${den} × ${w} = ${w * den}，還剩 ${r} 片！`],
              misconceptions: [],
              successReply: `對！商是 ${w}（完整披薩）、餘數是 ${r}（剩下的片數）！`
            },
            {
              botPrompt: `商放整數、餘數放分子、分母維持 ${den}，換成帶分數是多少？`,
              choices: shuffleUnique([`${w}又${r}/${den}`, `${r}又${w}/${den}`, `${w}又${r}/${num}`]),
              expected: [`${w}又${r}/${den}`, `${w} ${r}/${den}`],
              hints: [`L1 提示：整數 ${w}、分子 ${r}、分母 ${den} → \`${w}又${r}/${den}\`！`],
              misconceptions: [{ exact: `${r}又${w}/${den}`, reply: "商才是完整披薩（整數），餘數放分子喔！不要放反囉！" }],
              successReply: `破關成功 🎉 就是 ${w} 又 ${r}/${den} 個披薩！`
            }
          ]
        }
      };
    },
    // F4: 帶分數換假分數
    () => {
      const den = pick([3, 4, 5, 6, 8]);
      const w = randInt(2, 4);
      const n = randInt(1, den - 1);
      const totalN = w * den + n;
      return {
        sig: `f4:${w}_${n}/${den}`,
        problem: {
          id: uid("frac"), unitId: "frac", isGenerated: true,
          title: `帶分數換假分數（${w}又${n}/${den}）`,
          story: `每條巧克力平分成 ${den} 小塊，${pick(KIDS)}有 ${w} 又 ${n}/${den} 條，全部換成假分數是幾分之幾條？`,
          solver: { type: "frac-special", mode: "mixed-to-improper", w, n, d: den },
          steps: [
            {
              botPrompt: `先把 ${w} 條完整的巧克力全部切成 ${den} 小塊：\`${w} × ${den}\` 是幾小塊？`,
              choices: shuffleUnique([String(w * den), String(w + den), String(w * n)]),
              expected: [String(w * den)],
              hints: [`L1 提示：1 條有 ${den} 小塊，${w} 條有 ${w} × ${den} = ${w * den} 小塊！`],
              misconceptions: [],
              successReply: `沒錯！有 ${w * den} 小塊，再加上原本的 ${n} 小塊！`
            },
            {
              botPrompt: `加上原本的分子 ${n}，換成假分數是多少？`,
              choices: shuffleUnique([`${totalN}/${den}`, `${w * den}/${den}`, `${totalN}/${den * w}`]),
              expected: [`${totalN}/${den}`],
              hints: [`L1 提示：${w * den} + ${n} = ${totalN}，分母維持 ${den} → \`${totalN}/${den}\`！`],
              misconceptions: [],
              successReply: `答對了 🎉 換成假分數是 ${totalN}/${den} 條！`
            }
          ]
        }
      };
    },
    // F5: 分數 × 整數倍 (N-4-5)
    () => {
      const den = pick([5, 6, 7, 8, 9]);
      const n = randInt(2, den - 2);
      const mult = randInt(3, 5);
      const rawN = n * mult;
      const rW = Math.floor(rawN / den);
      const rN = rawN % den;
      const finalStr = rN === 0 ? String(rW) : `${rW}又${rN}/${den}`;
      return {
        sig: `f5:${n}/${den}x${mult}`,
        problem: {
          id: uid("frac"), unitId: "frac", isGenerated: true,
          title: `分數 × 整數倍（${n}/${den} × ${mult}）`,
          story: `做一個鬆餅需要 ${n}/${den} 杯牛奶，做 ${mult} 個鬆餅一共需要幾杯牛奶？`,
          solver: { type: "frac-special", mode: "mul-int", w: 0, n, d: den, mult },
          steps: [
            {
              botPrompt: `分數乘以整數時「分母不變，分子乘整數」！\`${n}/${den} × ${mult}\` 先得到哪個假分數？`,
              choices: shuffleUnique([`${rawN}/${den}`, `${rawN}/${den * mult}`, `${n + mult}/${den}`]),
              expected: [`${rawN}/${den}`],
              hints: [`L1 提示：分母維持 ${den} 不要乘喔！分子 ${n} × ${mult} = ${rawN}。`],
              misconceptions: [{ exact: `${rawN}/${den * mult}`, reply: "小心！分母不可以跟著乘以整數喔，只乘分子就好！" }],
              successReply: `觀念超穩！得到 \`${rawN}/${den}\`！`
            },
            {
              botPrompt: `把假分數 \`${rawN}/${den}\` 換成帶分數（或整數）是多少杯？`,
              choices: shuffleUnique([finalStr, `${rW + 1}又${rN}/${den}`, `${rW}又${Math.max(1, (rN + 1) % den)}/${den}`]),
              expected: [finalStr, `${rawN}/${den}`],
              hints: [`L1 提示：${rawN} ÷ ${den} = ${rW} ... ${rN} → ${finalStr}！`],
              misconceptions: [],
              successReply: `破關成功 🎉 共需要 ${finalStr} 杯牛奶！`
            }
          ]
        }
      };
    },
    // F6: 簡單異分母等值分數加法 (N-4-6)
    () => {
      const pairs = [
        { n1: 1, d1: 2, n2: 1, d2: 4 },
        { n1: 1, d1: 2, n2: 1, d2: 6 },
        { n1: 1, d1: 3, n2: 1, d2: 6 },
        { n1: 2, d1: 5, n2: 1, d2: 10 },
        { n1: 3, d1: 4, n2: 1, d2: 8 }
      ];
      const pr = pick(pairs);
      const mult = pr.d2 / pr.d1;
      const convN = pr.n1 * mult;
      const ansN = convN + pr.n2;
      return {
        sig: `f6:${pr.n1}/${pr.d1}+${pr.n2}/${pr.d2}`,
        problem: {
          id: uid("frac"), unitId: "frac", isGenerated: true,
          title: `等值分數加法（${pr.n1}/${pr.d1} + ${pr.n2}/${pr.d2}）`,
          story: `妹妹喝了 ${pr.n1}/${pr.d1} 瓶果汁，弟弟喝了 ${pr.n2}/${pr.d2} 瓶果汁，兩人共喝了幾瓶？`,
          solver: { type: "frac", w1: 0, n1: pr.n1, d1: pr.d1, op: "+", w2: 0, n2: pr.n2, d2: pr.d2 },
          steps: [
            {
              botPrompt: `分母 ${pr.d1} 和 ${pr.d2} 不同，先把 \`${pr.n1}/${pr.d1}\` 換成等值分數（分母變成 ${pr.d2}），會變成幾分之幾？`,
              choices: shuffleUnique([`${convN}/${pr.d2}`, `${pr.n1}/${pr.d2}`, `${pr.n1 + mult}/${pr.d2}`]),
              expected: [`${convN}/${pr.d2}`],
              hints: [`L1 提示：分母從 ${pr.d1} 變 ${pr.d2} 乘以 ${mult}，分子也要乘以 ${mult}！`],
              misconceptions: [],
              successReply: `答對了！\`${pr.n1}/${pr.d1} = ${convN}/${pr.d2}\`！`
            },
            {
              botPrompt: `現在同分母了：\`${convN}/${pr.d2} + ${pr.n2}/${pr.d2}\` 共喝了幾瓶？`,
              choices: shuffleUnique([`${ansN}/${pr.d2}`, `${ansN}/${pr.d2 * 2}`, `${ansN - 1}/${pr.d2}`]),
              expected: [`${ansN}/${pr.d2}`],
              hints: [`L1 提示：分子 ${convN} + ${pr.n2} = ${ansN}，分母維持 ${pr.d2}！`],
              misconceptions: [],
              successReply: `太棒了 🎉 兩人共喝了 ${ansN}/${pr.d2} 瓶果汁！`
            }
          ]
        }
      };
    }
  ];

  /* ==================== 4. 二位小數直式 (5 種題型) ==================== */
  const DEC_TEMPLATES = [
    // Dec1: 整數減二位小數
    () => {
      const whole = randInt(4, 12);
      const sw = randInt(1, whole - 2);
      const sf = randInt(12, 88);
      const bStr = `${sw}.${String(sf).padStart(2, "0")}`;
      const solved = S.solveDecimalTW(String(whole), "-", bStr);
      const wrongNoBorrow = `${whole - sw}.${String(100 - sf).padStart(2, "0")}`;
      return {
        sig: `dec1:${whole}-${bStr}`,
        problem: {
          id: uid("dec"), unitId: "dec", isGenerated: true,
          title: `整數減二位小數（${whole} - ${bStr}）`,
          story: `一條彩帶長 ${whole} 公尺，布置教室用掉 ${bStr} 公尺，還剩下幾公尺？`,
          solver: { type: "dec", a: String(whole), op: "-", b: bStr },
          steps: [
            {
              botPrompt: `寫減法直式時，要把整數 ${whole} 補成哪個樣子來對齊小數點？`,
              choices: [`${whole}.00`, `${whole}.0`, "不用補 0 直接靠右對齊"],
              expected: [`${whole}.00`],
              hints: [`L1 提示：${bStr} 有兩位小數，所以補成 \`${whole}.00\` 最整齊！`],
              misconceptions: [],
              successReply: `超標準！寫成 \`${whole}.00 - ${bStr}\`！`
            },
            {
              botPrompt: `仔細連續借位計算 \`${whole}.00 - ${bStr}\`，還剩幾公尺？`,
              choices: shuffleUnique([solved.trimmedResult, wrongNoBorrow, `${whole - sw}.${String(sf).padStart(2, "0")}`]),
              expected: [solved.trimmedResult, solved.fullResult, `${solved.trimmedResult}公尺`],
              hints: [`L1 提示：個位借 1 後剩 ${whole - 1}，十分位變 9、百分位變 10！`],
              misconceptions: [{ exact: wrongNoBorrow, reply: `個位 ${whole} 借 1 給後面了，記得個位剩 ${whole - 1} 喔！` }],
              successReply: `破關成功 🎉 還剩下 ${solved.trimmedResult} 公尺！`
            }
          ]
        }
      };
    },
    // Dec2: 二位小數 + 二位小數（對齊小數點、末尾0）
    () => {
      const a = (randInt(115, 485) / 100).toFixed(2);
      const b = (randInt(125, 395) / 100).toFixed(2);
      const solved = S.solveDecimalTW(a, "+", b);
      return {
        sig: `dec2:${a}+${b}`,
        problem: {
          id: uid("dec"), unitId: "dec", isGenerated: true,
          title: `二位小數加法（${a} + ${b}）`,
          story: `爸爸買了一顆重 ${a} 公斤的西瓜，又買了一串重 ${b} 公斤的香蕉，兩種水果共重幾公斤？`,
          solver: { type: "dec", a, op: "+", b },
          steps: [
            {
              botPrompt: `列直式算 \`${a} + ${b}\` 時，最重要的對齊原則是什麼？`,
              choices: ["小數點要垂直對齊", "從最左邊對齊", "把小數點刪掉直接加"],
              expected: ["小數點要垂直對齊", "小數點對齊"],
              hints: [`L1 提示：小數加減法一定要「小數點垂直對齊」！`],
              misconceptions: [],
              successReply: `沒錯！個位對個位、十分位對十分位、百分位對百分位！`
            },
            {
              botPrompt: `算算看 \`${a} + ${b}\` 共重幾公斤？`,
              choices: shuffleUnique([solved.trimmedResult, (parseFloat(solved.trimmedResult) + 0.1).toFixed(2), (parseFloat(solved.trimmedResult) - 0.1).toFixed(2)]),
              expected: [solved.trimmedResult, solved.fullResult, `${solved.trimmedResult}公斤`],
              hints: [`L1 提示：從百分位往左進位相加，答案是 ${solved.trimmedResult}！`],
              misconceptions: [],
              successReply: `答對了 🎉 共重 ${solved.trimmedResult} 公斤！`
            }
          ]
        }
      };
    },
    // Dec3: 二位小數 - 二位小數（含十分位一位數補0）
    () => {
      const a1 = randInt(35, 85); // 3.5 .. 8.5 (1 decimal place!)
      const aStr = (a1 / 10).toFixed(1);
      const bVal = randInt(112, a1 * 10 - 15);
      const bStr = (bVal / 100).toFixed(2);
      const solved = S.solveDecimalTW(aStr, "-", bStr);
      return {
        sig: `dec3:${aStr}-${bStr}`,
        problem: {
          id: uid("dec"), unitId: "dec", isGenerated: true,
          title: `一位小數減二位小數（${aStr} - ${bStr}）`,
          story: `水壺裡有 ${aStr} 公升的水，爬山喝掉 ${bStr} 公升，還剩下幾公升？`,
          solver: { type: "dec", a: aStr, op: "-", b: bStr },
          steps: [
            {
              botPrompt: `\`${aStr}\` 只有一位小數，\`${bStr}\` 有兩位小數，直式對齊時要把 \`${aStr}\` 補 0 寫成什麼？`,
              choices: [`${aStr}0`, `0.${aStr.replace(".", "")}`, "不用補 0 直接靠右對齊"],
              expected: [`${aStr}0`],
              hints: [`L1 提示：在百分位補上一個 0，變成 \`${aStr}0\`，小數點對齊！`],
              misconceptions: [],
              successReply: `答對了！變成 \`${aStr}0 - ${bStr}\` 就能輕鬆借位減！`
            },
            {
              botPrompt: `算算看 \`${aStr}0 - ${bStr}\` 還剩幾公升？`,
              choices: shuffleUnique([solved.trimmedResult, (parseFloat(solved.trimmedResult) + 0.1).toFixed(2), (parseFloat(solved.trimmedResult) + 1).toFixed(2)]),
              expected: [solved.trimmedResult, solved.fullResult, `${solved.trimmedResult}公升`],
              hints: [`L1 提示：答案是 ${solved.trimmedResult} 公升！`],
              misconceptions: [],
              successReply: `破關成功 🎉 還剩下 ${solved.trimmedResult} 公升！`
            }
          ]
        }
      };
    },
    // Dec4: 二位小數 × 一位整數
    () => {
      const aInt = randInt(12, 46) * 5;
      const aStr = (aInt / 100).toFixed(2);
      const b = randInt(3, 9);
      const solved = S.solveDecimalTW(aStr, "×", String(b));
      const wrong10 = (parseFloat(solved.trimmedResult) * 10).toFixed(1).replace(/\.0$/, "");
      return {
        sig: `dec4:${aStr}x${b}`,
        problem: {
          id: uid("dec"), unitId: "dec", isGenerated: true,
          title: `二位小數 × 一位整數（${aStr} × ${b}）`,
          story: `一罐豆漿有 ${aStr} 公升，早餐店買了 ${b} 罐，共有幾公升？`,
          solver: { type: "dec", a: aStr, op: "×", b: String(b) },
          steps: [
            {
              botPrompt: `寫小數乘法直式 \`${aStr} × ${b}\` 時，乘數 ${b} 要怎麼對齊？`,
              choices: ["末位靠右對齊（先當整數乘）", "小數點對齊"],
              expected: ["末位靠右對齊（先當整數乘）", "靠右對齊", "靠右"],
              hints: [`L1 提示：小數乘法先當整數 \`${aInt} × ${b}\` 算，所以「末位靠右對齊」！`],
              misconceptions: [{ contains: "小數點", reply: "小數點對齊是加減法喔！小數乘法直式是「末位靠右對齊」！" }],
              successReply: `觀念滿分！先算 \`${aInt} × ${b} = ${aInt * b}\`，再往左數 2 位點小數點！`
            },
            {
              botPrompt: `點上小數點並劃掉末尾多餘的 0，答案是幾公升？`,
              choices: shuffleUnique([solved.trimmedResult, wrong10, (parseFloat(solved.trimmedResult) + 1).toFixed(2).replace(/0+$/, "").replace(/\.$/, "")]),
              expected: [solved.trimmedResult, solved.fullResult, `${solved.trimmedResult}公升`],
              hints: [`L1 提示：往左數 2 位點小數點得到 ${solved.fullResult} → ${solved.trimmedResult}！`],
              misconceptions: [],
              successReply: `答對了 🎉 共有 ${solved.trimmedResult} 公升豆漿！`
            }
          ]
        }
      };
    },
    // Dec5: 二位小數 × 二位整數
    () => {
      const aInt = pick([125, 135, 145, 165, 225, 245, 315]);
      const aStr = (aInt / 100).toFixed(2);
      const b = pick([12, 14, 15, 16, 18, 24]);
      const solved = S.solveDecimalTW(aStr, "×", String(b));
      return {
        sig: `dec5:${aStr}x${b}`,
        problem: {
          id: uid("dec"), unitId: "dec", isGenerated: true,
          title: `二位小數 × 二位整數（${aStr} × ${b}）`,
          story: `每包餅乾重 ${aStr} 公斤，超商進貨 ${b} 包，總重幾公斤？`,
          solver: { type: "dec", a: aStr, op: "×", b: String(b) },
          steps: [
            {
              botPrompt: `先當整數算 \`${aInt} × ${b}\` = ${aInt * b}。因為被乘數 \`${aStr}\` 是二位小數，要從右邊往左數幾位點小數點？`,
              choices: ["2 位", "1 位", "3 位"],
              expected: ["2", "2位"],
              hints: [`L1 提示：看 ${aStr} 小數點後面有幾位數字！`],
              misconceptions: [],
              successReply: `沒錯！往左數 2 位點小數點！`
            },
            {
              botPrompt: `把 \`${aInt * b}\` 往左數 2 位點小數點（末尾 0 可劃掉），總重幾公斤？`,
              choices: shuffleUnique([solved.trimmedResult, (parseFloat(solved.trimmedResult) * 10).toFixed(1).replace(/\.0$/, ""), (parseFloat(solved.trimmedResult) + 1).toFixed(2).replace(/0+$/, "").replace(/\.$/, "")]),
              expected: [solved.trimmedResult, solved.fullResult, `${solved.trimmedResult}公斤`],
              hints: [`L1 提示：結果是 ${solved.fullResult}，簡寫為 ${solved.trimmedResult}！`],
              misconceptions: [],
              successReply: `破關成功 🎉 總重 ${solved.trimmedResult} 公斤！`
            }
          ]
        }
      };
    }
  ];

  /* ==================== 5. 時間 60 進位 (5 種題型) ==================== */
  const TIME_TEMPLATES = [
    // T1: 借 60 分減法
    () => {
      const h2 = randInt(1, 3), h1 = h2 + randInt(1, 3);
      const m1 = randInt(5, 28), m2 = randInt(m1 + 12, 55);
      const solved = S.solveTimeTW(h1, m1, "-", h2, m2);
      return {
        sig: `t1:${h1}:${m1}-${h2}:${m2}`,
        problem: {
          id: uid("time"), unitId: "time", isGenerated: true,
          title: `時間借位減法（${h1}時${m1}分 - ${h2}時${m2}分）`,
          story: `動畫電影從下午 ${h2} 時 ${m2} 分開演，到下午 ${h1} 時 ${m1} 分結束，共放映幾小時幾分鐘？`,
          solver: { type: "time", h1, m1, op: "-", h2, m2 },
          steps: [
            {
              botPrompt: `${m1} 分不夠減 ${m2} 分，向「時」借 1 小時後，分鐘會變成幾分？`,
              choices: shuffleUnique([`${m1 + 60} 分`, `${m1 + 10} 分`, `${m1 + 100} 分`]),
              expected: [String(m1 + 60), `${m1 + 60}分`],
              hints: [`L1 提示：1 小時 = 60 分，${m1} + 60 = ${m1 + 60} 分！`],
              misconceptions: [{ contains: String(m1 + 10), reply: "時間是 60 進位不是 10 進位喔！借 1 小時是借 60 分！" }],
              successReply: `答對了！變成 \`${h1 - 1} 時 ${m1 + 60} 分 - ${h2} 時 ${m2} 分\`！`
            },
            {
              botPrompt: `算出最後結果是幾小時幾分鐘？`,
              choices: shuffleUnique([`${solved.resH} 小時 ${solved.resM} 分鐘`, `${solved.resH + 1} 小時 ${solved.resM} 分鐘`, `${solved.resH} 小時 ${Math.max(5, solved.resM - 10)} 分鐘`]),
              expected: [`${solved.resH}小時${solved.resM}分鐘`, `${solved.resH}時${solved.resM}分`, `${solved.resH}:${solved.resM}`],
              hints: [`L1 提示：分鐘 ${m1 + 60} - ${m2} = ${solved.resM}，小時 ${h1 - 1} - ${h2} = ${solved.resH}！`],
              misconceptions: [],
              successReply: `破關成功 🎉 共放映 ${solved.resH} 小時 ${solved.resM} 分鐘！`
            }
          ]
        }
      };
    },
    // T2: 滿 60 分進位加法
    () => {
      const h1 = randInt(1, 3), h2 = randInt(1, 2);
      const m1 = randInt(32, 55), m2 = randInt(65 - m1, 55);
      const solved = S.solveTimeTW(h1, m1, "+", h2, m2);
      return {
        sig: `t2:${h1}:${m1}+${h2}:${m2}`,
        problem: {
          id: uid("time"), unitId: "time", isGenerated: true,
          title: `時間滿 60 進位加法（${h1}時${m1}分 + ${h2}時${m2}分）`,
          story: `${pick(KIDS)}練鋼琴花了 ${h1} 小時 ${m1} 分鐘，畫畫又花了 ${h2} 小時 ${m2} 分鐘，兩項活動共花幾小時幾分鐘？`,
          solver: { type: "time", h1, m1, op: "+", h2, m2 },
          steps: [
            {
              botPrompt: `先把分鐘相加：\`${m1} + ${m2}\` = ${solved.rawSumM} 分，滿 60 分進位 1 小時後，分鐘還剩幾分？`,
              choices: shuffleUnique([`${solved.resM} 分`, `${solved.rawSumM - 100 >= 0 ? solved.rawSumM - 100 : solved.resM + 10} 分`, `${solved.rawSumM} 分`]),
              expected: [String(solved.resM), `${solved.resM}分`],
              hints: [`L1 提示：用 ${solved.rawSumM} 扣掉 60 分鐘 = ${solved.resM} 分！`],
              misconceptions: [],
              successReply: `答對了！滿 60 分進 1 小時，剩 ${solved.resM} 分！`
            },
            {
              botPrompt: `小時部分 \`${h1} + ${h2}\` 再加上進位的 1 小時，總共幾小時幾分鐘？`,
              choices: shuffleUnique([`${solved.resH} 小時 ${solved.resM} 分鐘`, `${h1 + h2} 小時 ${solved.resM} 分鐘`, `${solved.resH + 1} 小時 ${solved.resM} 分鐘`]),
              expected: [`${solved.resH}小時${solved.resM}分鐘`, `${solved.resH}時${solved.resM}分`],
              hints: [`L1 提示：${h1} + ${h2} + 1 = ${solved.resH} 小時！`],
              misconceptions: [],
              successReply: `太棒了 🎉 共花了 ${solved.resH} 小時 ${solved.resM} 分鐘！`
            }
          ]
        }
      };
    },
    // T3: 跨上午 → 下午 24 小時制
    () => {
      const amH = randInt(8, 11), amM = randInt(25, 50);
      const pmH = randInt(1, 4), pmM = randInt(5, amM - 5);
      const h24 = pmH + 12;
      const solved = S.solveTimeTW(h24, pmM, "-", amH, amM);
      return {
        sig: `t3:${amH}:${amM}->${h24}:${pmM}`,
        problem: {
          id: uid("time"), unitId: "time", isGenerated: true,
          title: `跨午 24 小時制（上午${amH}:${amM} → 下午${pmH}:${String(pmM).padStart(2, "0")}）`,
          story: `校外教學上午 ${amH} 時 ${amM} 分出發，下午 ${pmH} 時 ${String(pmM).padStart(2, "0")} 分回到學校，一共經過幾小時幾分鐘？`,
          solver: { type: "time", h1: h24, m1: pmM, op: "-", h2: amH, m2: amM },
          steps: [
            {
              botPrompt: `跨過中午 12 時要先轉成 **24 小時制**！下午 ${pmH} 時 ${String(pmM).padStart(2, "0")} 分等於幾時幾分？`,
              choices: shuffleUnique([`${h24} 時 ${String(pmM).padStart(2, "0")} 分`, `${pmH + 10} 時 ${String(pmM).padStart(2, "0")} 分`, `${pmH} 時 ${String(pmM).padStart(2, "0")} 分`]),
              expected: [`${h24}時${String(pmM).padStart(2, "0")}分`, `${h24}時${pmM}分`, `${h24}:${String(pmM).padStart(2, "0")}`],
              hints: [`L1 提示：下午的時間加上 12 小時：${pmH} + 12 = ${h24} 時！`],
              misconceptions: [],
              successReply: `沒錯！轉成 \`${h24} 時 ${pmM} 分 - ${amH} 時 ${amM} 分\`！`
            },
            {
              botPrompt: `向 ${h24} 時借 1 小時（60 分）再相減，一共經過幾小時幾分鐘？`,
              choices: shuffleUnique([`${solved.resH} 小時 ${solved.resM} 分鐘`, `${solved.resH + 1} 小時 ${solved.resM} 分鐘`, `${solved.resH} 小時 ${Math.max(5, solved.resM - 10)} 分鐘`]),
              expected: [`${solved.resH}小時${solved.resM}分鐘`, `${solved.resH}時${solved.resM}分`],
              hints: [`L1 提示：分鐘 ${pmM} + 60 - ${amM} = ${solved.resM}，小時 ${h24 - 1} - ${amH} = ${solved.resH}！`],
              misconceptions: [],
              successReply: `破關成功 🎉 一共經過 ${solved.resH} 小時 ${solved.resM} 分鐘！`
            }
          ]
        }
      };
    },
    // T4: 往前推算開始時間
    () => {
      const endH = randInt(15, 18), endM = randInt(10, 25);
      const durH = randInt(1, 2), durM = randInt(endM + 10, 50);
      const solved = S.solveTimeTW(endH, endM, "-", durH, durM);
      return {
        sig: `t4:${endH}:${endM}-${durH}:${durM}`,
        problem: {
          id: uid("time"), unitId: "time", isGenerated: true,
          title: `往前推算出發時間（幾點要出門？）`,
          story: `魔術表演在 ${endH} 時 ${endM} 分開演，從家裡搭車到會場要 ${durH} 小時 ${durM} 分鐘，最晚幾時幾分要出門？`,
          solver: { type: "time", h1: endH, m1: endM, op: "-", h2: durH, m2: durM },
          steps: [
            {
              botPrompt: `往前推算要用減法：\`${endH} 時 ${endM} 分 - ${durH} 時 ${durM} 分\`。借 1 小時後，分鐘會變成多少？`,
              choices: shuffleUnique([`${endM + 60} 分`, `${endM + 10} 分`, `${endM + 30} 分`]),
              expected: [String(endM + 60), `${endM + 60}分`],
              hints: [`L1 提示：借 1 小時 = 60 分 → ${endM} + 60 = ${endM + 60} 分！`],
              misconceptions: [],
              successReply: `對！變成 \`${endH - 1} 時 ${endM + 60} 分 - ${durH} 時 ${durM} 分\`！`
            },
            {
              botPrompt: `最晚幾時幾分要出門呢？`,
              choices: shuffleUnique([`${solved.resH} 時 ${solved.resM} 分`, `${solved.resH + 1} 時 ${solved.resM} 分`, `${solved.resH} 時 ${Math.max(5, solved.resM - 10)} 分`]),
              expected: [`${solved.resH}時${solved.resM}分`, `${solved.resH}:${solved.resM}`],
              hints: [`L1 提示：分鐘 ${endM + 60} - ${durM} = ${solved.resM}，小時 ${endH - 1} - ${durH} = ${solved.resH}！`],
              misconceptions: [],
              successReply: `答對了 🎉 最晚 ${solved.resH} 時 ${solved.resM} 分要出門！`
            }
          ]
        }
      };
    },
    // T5: 往後推算抵達時間
    () => {
      const startH = randInt(9, 13), startM = randInt(35, 55);
      const durH = randInt(1, 3), durM = randInt(65 - startM, 50);
      const solved = S.solveTimeTW(startH, startM, "+", durH, durM);
      return {
        sig: `t5:${startH}:${startM}+${durH}:${durM}`,
        problem: {
          id: uid("time"), unitId: "time", isGenerated: true,
          title: `往後推算抵達時間（火車何時到站？）`,
          story: `火車在 ${startH} 時 ${startM} 分開車，行車時間是 ${durH} 小時 ${durM} 分鐘，幾時幾分會抵達終點站？`,
          solver: { type: "time", h1: startH, m1: startM, op: "+", h2: durH, m2: durM },
          steps: [
            {
              botPrompt: `往後推算用加法！分鐘 \`${startM} + ${durM} = ${solved.rawSumM}\` 分，滿 60 進位後剩幾分？`,
              choices: shuffleUnique([`${solved.resM} 分`, `${solved.rawSumM} 分`, `${solved.resM + 10} 分`]),
              expected: [String(solved.resM), `${solved.resM}分`],
              hints: [`L1 提示：${solved.rawSumM} - 60 = ${solved.resM} 分！`],
              misconceptions: [],
              successReply: `沒錯！進位 1 小時後剩 ${solved.resM} 分！`
            },
            {
              botPrompt: `所以火車幾時幾分會抵達終點站？`,
              choices: shuffleUnique([`${solved.resH} 時 ${solved.resM} 分`, `${startH + durH} 時 ${solved.resM} 分`, `${solved.resH + 1} 時 ${solved.resM} 分`]),
              expected: [`${solved.resH}時${solved.resM}分`, `${solved.resH}:${solved.resM}`],
              hints: [`L1 提示：${startH} + ${durH} + 1 = ${solved.resH} 時！`],
              misconceptions: [],
              successReply: `破關成功 🎉 ${solved.resH} 時 ${solved.resM} 分抵達終點站！`
            }
          ]
        }
      };
    }
  ];

  /* ==================== 6. 大數與概數 (5 種題型) ==================== */
  const APPROX_TEMPLATES = [
    // A1: 無條件進入（買東西付百元鈔）
    () => {
      const num = randInt(12, 49) * 100 + randInt(11, 89);
      const solved = S.solveApproxTW(num, "ceil", 100);
      return {
        sig: `ap1:${num}`,
        problem: {
          id: uid("approx"), unitId: "approx", isGenerated: true,
          title: `無條件進入法（付百元鈔買球鞋）`,
          story: `一雙運動鞋售價 ${num} 元，爸爸錢包裡只有百元鈔票，最少要付幾元才夠買？（取概數到百位）`,
          solver: { type: "approx", num, method: "ceil", placeUnit: 100 },
          steps: [
            {
              botPrompt: `付錢買東西不能少付零頭，應該用哪一種取概數法？`,
              choices: ["無條件進入法", "無條件捨去法", "四捨五入法"],
              expected: ["無條件進入法", "無條件進入"],
              hints: [`L1 提示：少付幾十元店員不會賣喔，只要有尾數就要多付一張百元鈔！`],
              misconceptions: [],
              successReply: `對！付錢與搭車都要用「無條件進入法」！`
            },
            {
              botPrompt: `把 \`${num}\` 用無條件進入法取到百位，答案是多少元？`,
              choices: shuffleUnique([String(solved.result), String(solved.result - 100), String(solved.result + 100)]),
              expected: [String(solved.result), `${solved.result}元`],
              hints: [`L1 提示：${solved.reason}`],
              misconceptions: [],
              successReply: `破關成功 🎉 最少要付 ${solved.result} 元！`
            }
          ]
        }
      };
    },
    // A2: 無條件捨去（提款機領百元鈔）
    () => {
      const num = randInt(21, 75) * 100 + randInt(15, 95);
      const solved = S.solveApproxTW(num, "floor", 100);
      return {
        sig: `ap2:${num}`,
        problem: {
          id: uid("approx"), unitId: "approx", isGenerated: true,
          title: `無條件捨去法（提款機領百元鈔）`,
          story: `存摺裡有 ${num} 元，提款機只能領出百元鈔票，最多可以領出多少元？（取概數到百位）`,
          solver: { type: "approx", num, method: "floor", placeUnit: 100 },
          steps: [
            {
              botPrompt: `不足 100 元的零錢領不出來，應該用哪一種取概數法？`,
              choices: ["無條件捨去法", "無條件進入法", "四捨五入法"],
              expected: ["無條件捨去法", "無條件捨去"],
              hints: [`L1 提示：不夠一百元不能硬領出來，尾數要直接捨去！`],
              misconceptions: [],
              successReply: `超準！這題要用「無條件捨去法」！`
            },
            {
              botPrompt: `把 \`${num}\` 用無條件捨去法取到百位，最多領出幾元？`,
              choices: shuffleUnique([String(solved.result), String(solved.result + 100), String(solved.result - 100)]),
              expected: [String(solved.result), `${solved.result}元`],
              hints: [`L1 提示：百位後面的尾數全部變成 0 → ${solved.result} 元！`],
              misconceptions: [],
              successReply: `答對了 🎉 最多可以領出 ${solved.result} 元！`
            }
          ]
        }
      };
    },
    // A3: 四捨五入到千位
    () => {
      const num = randInt(12, 88) * 1000 + randInt(120, 890);
      const solved = S.solveApproxTW(num, "round", 1000);
      const alt = solved.result > num ? solved.result - 1000 : solved.result + 1000;
      return {
        sig: `ap3:${num}`,
        problem: {
          id: uid("approx"), unitId: "approx", isGenerated: true,
          title: `四捨五入法（取概數到千位）`,
          story: `動物園週末共有 ${num} 位遊客入園，用「四捨五入法」取概數到千位，大約是多少人？`,
          solver: { type: "approx", num, method: "round", placeUnit: 1000 },
          steps: [
            {
              botPrompt: `取概數到「千位」時，要看哪一個位值的數字來決定進位或捨去？`,
              choices: ["百位（千位的右邊一位）", "千位本身", "十位"],
              expected: ["百位（千位的右邊一位）", "百位"],
              hints: [`L1 提示：看指定位值的「右邊緊鄰那一位」，千位右邊是百位！`],
              misconceptions: [],
              successReply: `觀念超清楚！看百位數字「${Math.floor((num % 1000) / 100)}」！`
            },
            {
              botPrompt: `\`${num}\` 四捨五入到千位，大約是多少人？`,
              choices: shuffleUnique([String(solved.result), String(alt), String(num)]),
              expected: [String(solved.result), `${solved.result}人`],
              hints: [`L1 提示：${solved.reason}`],
              misconceptions: [],
              successReply: `破關成功 🎉 \`${solved.formula}\` 人！`
            }
          ]
        }
      };
    },
    // A4: 四捨五入到萬位（大數四位分級）
    () => {
      const wan = randInt(15, 78);
      const rest = randInt(1200, 8900);
      const num = wan * 10000 + rest;
      const solved = S.solveApproxTW(num, "round", 10000);
      const alt = solved.result > num ? solved.result - 10000 : solved.result + 10000;
      return {
        sig: `ap4:${num}`,
        problem: {
          id: uid("approx"), unitId: "approx", isGenerated: true,
          title: `大數四位分級與萬位概數（${num}）`,
          story: `某座城市有 ${num} 位居民，依台灣「四位一分級」先讀讀看，再用四捨五入法取概數到「萬位」約幾人？`,
          solver: { type: "approx", num, method: "round", placeUnit: 10000 },
          steps: [
            {
              botPrompt: `台灣習慣從右邊每 4 位切一級（個十百千｜萬十萬），\`${num}\` 怎麼讀？`,
              choices: shuffleUnique([`${wan}萬${rest}`, `${Math.floor(num / 1000)}千`, `${wan}千${rest}`]),
              expected: [`${wan}萬${rest}`],
              hints: [`L1 提示：右邊四位是 ${rest}，左邊萬級是 ${wan} 萬！`],
              misconceptions: [],
              successReply: `沒錯！就是「${wan}萬${rest}」！`
            },
            {
              botPrompt: `用四捨五入法取概數到「萬位」（看千位數字 ${Math.floor(rest / 1000)}），大約是多少人？`,
              choices: shuffleUnique([String(solved.result), String(alt), `${wan}0000`]),
              expected: [String(solved.result), `${solved.result / 10000}萬`, `${solved.result}人`],
              hints: [`L1 提示：${solved.reason}`],
              misconceptions: [],
              successReply: `答對了 🎉 \`${solved.formula}\`！`
            }
          ]
        }
      };
    },
    // A5: 先取概數再估算總價
    () => {
      const a = randInt(12, 35) * 100 + randInt(12, 88);
      const b = randInt(11, 29) * 100 + randInt(12, 88);
      const sa = S.solveApproxTW(a, "round", 100).result;
      const sb = S.solveApproxTW(b, "round", 100).result;
      const ans = sa + sb;
      return {
        sig: `ap5:${a}+${b}`,
        problem: {
          id: uid("approx"), unitId: "approx", isGenerated: true,
          title: `先取概數再估算總價`,
          story: `書包賣 ${a} 元、餐袋賣 ${b} 元。先分別用「四捨五入法」取概數到百位，再估算兩樣合起來大約多少元？`,
          solver: { type: "approx", num: a, method: "round", placeUnit: 100 },
          steps: [
            {
              botPrompt: `先算兩個概數：書包 ${a} ≈ ${sa} 元，那餐袋 ${b} 四捨五入到百位大約是幾元？`,
              choices: shuffleUnique([String(sb), String(sb + 100), String(Math.max(100, sb - 100))]),
              expected: [String(sb), `${sb}元`],
              hints: [`L1 提示：看 ${b} 的十位數字決定進位或捨去 → ${sb} 元！`],
              misconceptions: [],
              successReply: `答對了！書包約 ${sa} 元，餐袋約 ${sb} 元！`
            },
            {
              botPrompt: `把兩個概數加起來：\`${sa} + ${sb}\` 大約多少元？`,
              choices: shuffleUnique([String(ans), String(ans + 100), String(ans - 100)]),
              expected: [String(ans), `${ans}元`],
              hints: [`L1 提示：${sa} + ${sb} = ${ans} 元！`],
              misconceptions: [],
              successReply: `破關成功 🎉 兩樣合起來大約 ${ans} 元！`
            }
          ]
        }
      };
    }
  ];

  /* ==================== 7. 周長與面積 (5 種題型) ==================== */
  const AREA_TEMPLATES = [
    // Ar1: 長方形周長
    () => {
      const w = randInt(6, 15), h = randInt(3, w - 1);
      const unit = pick(["公尺", "公分"]);
      const solved = S.solveAreaPerimeterTW(w, h, unit);
      return {
        sig: `ar1:${w}x${h}`,
        problem: {
          id: uid("area"), unitId: "area", isGenerated: true,
          title: `長方形周長（${w} × ${h} ${unit}）`,
          story: `一個長方形菜園長 ${w} ${unit}、寬 ${h} ${unit}，沿著「四周圍一圈木柵欄」，需要多長的柵欄？`,
          solver: { type: "area", width: w, height: h, unit },
          steps: [
            {
              botPrompt: `「四周圍一圈」要算的是周長還是面積？公式是什麼？`,
              choices: ["周長：(長 + 寬) × 2", "面積：長 × 寬"],
              expected: ["周長：(長+寬)×2", "周長"],
              hints: [`L1 提示：圍外框一圈是算長度 → 周長 (長 + 寬) × 2！`],
              misconceptions: [],
              successReply: `判斷正確！圍一圈就是算周長！`
            },
            {
              botPrompt: `代入 \`(${w} + ${h}) × 2\`，需要幾${unit}柵欄？`,
              choices: shuffleUnique([`${solved.perimeter} ${unit}`, `${solved.area} ${unit}`, `${w + h} ${unit}`]),
              expected: [String(solved.perimeter), `${solved.perimeter}${unit}`],
              hints: [`L1 提示：${w} + ${h} = ${w + h}，乘以 2 = ${solved.perimeter} ${unit}！`],
              misconceptions: [
                { contains: String(solved.area), reply: `小心！${solved.area} 是算成面積（長 × 寬）囉！` },
                { exact: `${w + h}${unit}`, reply: `${w + h} 只有半圈喔，記得乘以 2！` }
              ],
              successReply: `破關成功 🎉 需要 ${solved.perimeter} ${unit}！`
            }
          ]
        }
      };
    },
    // Ar2: 長方形面積
    () => {
      const w = randInt(6, 14), h = randInt(3, w - 1);
      const unit = pick(["公尺", "公分"]);
      const solved = S.solveAreaPerimeterTW(w, h, unit);
      return {
        sig: `ar2:${w}x${h}`,
        problem: {
          id: uid("area"), unitId: "area", isGenerated: true,
          title: `長方形面積（${w} × ${h} ${unit}）`,
          story: `教室黑板長 ${w} ${unit}、寬 ${h} ${unit}，用色紙「鋪滿整個黑板」，面積是多少${solved.areaUnit}？`,
          solver: { type: "area", width: w, height: h, unit },
          steps: [
            {
              botPrompt: `「鋪滿整個表面」算的是周長還是面積？`,
              choices: ["面積：長 × 寬", "周長：(長 + 寬) × 2"],
              expected: ["面積：長×寬", "面積"],
              hints: [`L1 提示：鋪滿裡面的大小是「面積」＝ 長 × 寬！`],
              misconceptions: [],
              successReply: `沒錯！要算面積！`
            },
            {
              botPrompt: `代入 \`${w} × ${h}\`，面積是多少 ${solved.areaUnit}？`,
              choices: shuffleUnique([`${solved.area} ${solved.areaUnit}`, `${solved.perimeter} ${solved.areaUnit}`, `${w + h} ${solved.areaUnit}`]),
              expected: [String(solved.area), `${solved.area}${solved.areaUnit}`],
              hints: [`L1 提示：${w} × ${h} = ${solved.area} ${solved.areaUnit}！`],
              misconceptions: [{ contains: String(solved.perimeter), reply: `${solved.perimeter} 是周長喔！面積要算長 × 寬！` }],
              successReply: `答對了 🎉 面積是 ${solved.area} ${solved.areaUnit}！`
            }
          ]
        }
      };
    },
    // Ar3: 正方形周長與面積
    () => {
      const s = randInt(5, 13);
      const unit = pick(["公尺", "公分"]);
      const askArea = Math.random() < 0.5;
      const solved = S.solveAreaPerimeterTW(s, s, unit);
      return {
        sig: `ar3:${s}:${askArea}`,
        problem: {
          id: uid("area"), unitId: "area", isGenerated: true,
          title: `正方形${askArea ? "面積" : "周長"}（邊長 ${s} ${unit}）`,
          story: askArea
            ? `一塊正方形野餐墊邊長 ${s} ${unit}，這塊野餐墊的「面積」是多少${solved.areaUnit}？`
            : `一張正方形卡片邊長 ${s} ${unit}，在卡片「四條邊貼上花邊」，共需要幾${unit}花邊？`,
          solver: { type: "area", width: s, height: s, unit },
          steps: [
            {
              botPrompt: `正方形 4 條邊一樣長！這題要用哪一個公式？`,
              choices: ["邊長 × 邊長（面積）", "邊長 × 4（周長）"],
              expected: askArea ? ["邊長×邊長（面積）", "邊長×邊長", "面積"] : ["邊長×4（周長）", "邊長×4", "周長"],
              hints: [askArea ? "L1 提示：面積 = 邊長 × 邊長！" : "L1 提示：周長（四條邊）= 邊長 × 4！"],
              misconceptions: [],
              successReply: `公式選超對！`
            },
            {
              botPrompt: `代入邊長 ${s}，答案是多少？`,
              choices: shuffleUnique([
                `${askArea ? solved.area : solved.perimeter} ${askArea ? solved.areaUnit : unit}`,
                `${askArea ? solved.perimeter : solved.area} ${askArea ? solved.areaUnit : unit}`,
                `${s * 2} ${askArea ? solved.areaUnit : unit}`
              ]),
              expected: [String(askArea ? solved.area : solved.perimeter), `${askArea ? solved.area : solved.perimeter}${askArea ? solved.areaUnit : unit}`],
              hints: [askArea ? `L1 提示：${s} × ${s} = ${solved.area}！` : `L1 提示：${s} × 4 = ${solved.perimeter}！`],
              misconceptions: [],
              successReply: `破關成功 🎉 答案是 ${askArea ? `${solved.area} ${solved.areaUnit}` : `${solved.perimeter} ${unit}`}！`
            }
          ]
        }
      };
    },
    // Ar4: 已知正方形周長反推邊長與面積
    () => {
      const s = randInt(5, 11);
      const peri = s * 4;
      const area = s * s;
      return {
        sig: `ar4:${s}`,
        problem: {
          id: uid("area"), unitId: "area", isGenerated: true,
          title: `已知周長反推正方形面積（周長 ${peri} 公分）`,
          story: `用一條長 ${peri} 公分的鐵絲剛好圍成一個正方形，請問這個正方形的「面積」是多少平方公分？`,
          solver: { type: "area", width: s, height: s, unit: "公分" },
          steps: [
            {
              botPrompt: `正方形有 4 條一樣長的邊，周長是 ${peri} 公分，第一步先算出「1 條邊長」是多少公分？`,
              choices: shuffleUnique([`${s} 公分`, `${s * 2} 公分`, `${peri - 4} 公分`]),
              expected: [String(s), `${s}公分`],
              hints: [`L1 提示：把周長平分成 4 條邊：${peri} ÷ 4 = ${s} 公分！`],
              misconceptions: [],
              successReply: `太棒了！每條邊長都是 ${s} 公分！`
            },
            {
              botPrompt: `知道邊長是 ${s} 公分後，正方形面積 \`${s} × ${s}\` 是多少平方公分？`,
              choices: shuffleUnique([`${area} 平方公分`, `${peri} 平方公分`, `${s * 2} 平方公分`]),
              expected: [String(area), `${area}平方公分`],
              hints: [`L1 提示：${s} × ${s} = ${area} 平方公分！`],
              misconceptions: [],
              successReply: `神準破關 🎉 面積是 ${area} 平方公分！`
            }
          ]
        }
      };
    },
    // Ar5: 平方公尺 ↔ 平方公分單位換算 (N-4-11)
    () => {
      const sqm = randInt(2, 9);
      const sqcm = sqm * 10000;
      return {
        sig: `ar5:${sqm}`,
        problem: {
          id: uid("area"), unitId: "area", isGenerated: true,
          title: `面積單位換算（${sqm} 平方公尺 = ? 平方公分）`,
          story: `客廳地毯面積是 ${sqm} 平方公尺，換算成「平方公分」是多少平方公分？`,
          solver: { type: "area", width: sqm, height: 1, unit: "公尺" },
          steps: [
            {
              botPrompt: `先回憶關鍵換算：1 公尺 = 100 公分，所以 \`1 平方公尺 = 100 × 100\` 等於多少平方公分？`,
              choices: ["10000 平方公分", "100 平方公分", "1000 平方公分"],
              expected: ["10000", "10000平方公分"],
              hints: [`L1 提示：100 公分 × 100 公分 = 10000 平方公分（有 4 個 0）！`],
              misconceptions: [{ contains: "100平方", reply: "1 公尺才是 100 公分喔！面積要「長 × 寬」= 100 × 100 = 10000 平方公分！" }],
              successReply: `記超牢！1 平方公尺 = 10000 平方公分 ✨`
            },
            {
              botPrompt: `那 ${sqm} 平方公尺等於多少平方公分呢？`,
              choices: shuffleUnique([`${sqcm} 平方公分`, `${sqm * 100} 平方公分`, `${sqm * 1000} 平方公分`]),
              expected: [String(sqcm), `${sqcm}平方公分`],
              hints: [`L1 提示：${sqm} × 10000 = ${sqcm}！`],
              misconceptions: [],
              successReply: `答對了 🎉 ${sqm} 平方公尺 = ${sqcm} 平方公分！`
            }
          ]
        }
      };
    }
  ];

  /* ==================== 8. 角度與旋轉角 (5 種題型) ==================== */
  const ANGLE_TEMPLATES = [
    // An1: 鐘面順時針旋轉角
    () => {
      const startH = pick([12, 1, 2, 3, 6, 9]);
      const steps = randInt(2, 7);
      const solved = S.solveAngleTW("clock", startH, steps, "cw");
      return {
        sig: `an1:${startH}+${steps}`,
        problem: {
          id: uid("angle"), unitId: "angle", isGenerated: true,
          title: `鐘面順時針旋轉角（${startH} → ${solved.endHour}）`,
          story: `時鐘指針從 ${startH} 開始，沿著「順時針」方向轉了 ${steps} 大格停在 ${solved.endHour}，請問共轉了幾度？`,
          solver: { type: "angle", mode: "clock", v1: startH, v2: steps, direction: "cw" },
          steps: [
            {
              botPrompt: `鐘面每 1 大格是 30°，順時針轉了 ${steps} 大格，算式怎麼列？`,
              choices: shuffleUnique([`30 × ${steps}`, `15 × ${steps}`, `60 × ${steps}`]),
              expected: [`30×${steps}`, `30*${steps}`, String(solved.degrees)],
              hints: [`L1 提示：1 大格 = 30°，${steps} 大格是 \`30 × ${steps}\`！`],
              misconceptions: [],
              successReply: `對！就是 \`30° × ${steps}\`！`
            },
            {
              botPrompt: `\`30° × ${steps}\` 等於幾度？`,
              choices: shuffleUnique([`${solved.degrees} 度`, `${solved.degrees + 30} 度`, `${solved.degrees - 30} 度`]),
              expected: [String(solved.degrees), `${solved.degrees}度`, `${solved.degrees}°`],
              hints: [`L1 提示：3 × ${steps} = ${3 * steps}，補 0 得 ${solved.degrees}°！`],
              misconceptions: [],
              successReply: `破關成功 🎉 共轉了 ${solved.degrees}°（${solved.kind}）！`
            }
          ]
        }
      };
    },
    // An2: 鐘面逆時針旋轉角
    () => {
      const startH = pick([12, 3, 6, 9, 10]);
      const steps = randInt(2, 6);
      const solved = S.solveAngleTW("clock", startH, steps, "ccw");
      return {
        sig: `an2:${startH}-${steps}`,
        problem: {
          id: uid("angle"), unitId: "angle", isGenerated: true,
          title: `鐘面逆時針旋轉角（${startH} 往回轉到 ${solved.endHour}）`,
          story: `時鐘指針原本指在 ${startH}，沿著「逆時針（往回）」方向轉了 ${steps} 大格，最後停在數字幾？共轉了幾度？`,
          solver: { type: "angle", mode: "clock", v1: startH, v2: steps, direction: "ccw" },
          steps: [
            {
              botPrompt: `逆時針就是數字變小往回數！從 ${startH} 往回數 ${steps} 大格，指針會停在哪個數字？`,
              choices: shuffleUnique([String(solved.endHour), String(((startH - 1 + steps) % 12) + 1), String((solved.endHour % 12) + 1)]),
              expected: [String(solved.endHour)],
              hints: [`L1 提示：從 ${startH} 逆時針一格一格往回數 ${steps} 格，停在 ${solved.endHour}！`],
              misconceptions: [{ exact: String(((startH - 1 + steps) % 12) + 1), reply: "那是順時針的方向喔！這題是「逆時針」往回轉！" }],
              successReply: `超精準！停在數字 ${solved.endHour}！`
            },
            {
              botPrompt: `每大格 30°，逆時針轉了 ${steps} 大格一共轉了幾度？`,
              choices: shuffleUnique([`${solved.degrees} 度`, `${solved.degrees + 30} 度`, `${Math.max(30, solved.degrees - 30)} 度`]),
              expected: [String(solved.degrees), `${solved.degrees}度`, `${solved.degrees}°`],
              hints: [`L1 提示：30° × ${steps} = ${solved.degrees}°！`],
              misconceptions: [],
              successReply: `答對了 🎉 逆時針轉了 ${solved.degrees}°（${solved.kind}）！`
            }
          ]
        }
      };
    },
    // An3: 直角 90° 拆分
    () => {
      const known = randInt(22, 68);
      const solved = S.solveAngleTW("compose", 90, known);
      return {
        sig: `an3:90-${known}`,
        problem: {
          id: uid("angle"), unitId: "angle", isGenerated: true,
          title: `直角拆分求角度（90° - ${known}°）`,
          story: `兩個角合起來剛好是一個直角（90°），其中一個角是 ${known}°，另一個角是幾度？`,
          solver: { type: "angle", mode: "compose", v1: 90, v2: known },
          steps: [
            {
              botPrompt: `直角是 90°，扣掉已知的 ${known}°，算式怎麼寫？`,
              choices: [`90 - ${known}`, `180 - ${known}`, `90 + ${known}`],
              expected: [`90-${known}`, String(solved.unknownAngle)],
              hints: [`L1 提示：直角 = 90°，所以用 \`90 - ${known}\`！`],
              misconceptions: [],
              successReply: `沒錯！就是 \`90° - ${known}°\`！`
            },
            {
              botPrompt: `算算看 \`90 - ${known}\` 等於幾度？`,
              choices: shuffleUnique([`${solved.unknownAngle} 度`, `${solved.unknownAngle + 10} 度`, `${Math.max(5, solved.unknownAngle - 10)} 度`]),
              expected: [String(solved.unknownAngle), `${solved.unknownAngle}度`, `${solved.unknownAngle}°`],
              hints: [`L1 提示：90 - ${known} = ${solved.unknownAngle}°！`],
              misconceptions: [],
              successReply: `破關成功 🎉 另一個角是 ${solved.unknownAngle}°！`
            }
          ]
        }
      };
    },
    // An4: 平角 180° 拆分
    () => {
      const known = randInt(35, 145);
      const solved = S.solveAngleTW("compose", 180, known);
      return {
        sig: `an4:180-${known}`,
        problem: {
          id: uid("angle"), unitId: "angle", isGenerated: true,
          title: `平角拆分求角度（180° - ${known}°）`,
          story: `一條直線上切出兩個角，合起來是平角（180°），其中一個角是 ${known}°，另一個角是幾度？`,
          solver: { type: "angle", mode: "compose", v1: 180, v2: known },
          steps: [
            {
              botPrompt: `一條直線的「平角」是幾度？要怎麼算剩下的角？`,
              choices: [`180 - ${known}`, `90 - ${known}`, `360 - ${known}`],
              expected: [`180-${known}`, String(solved.unknownAngle)],
              hints: [`L1 提示：平角 = 180°，用 \`180 - ${known}\`！`],
              misconceptions: [],
              successReply: `對！平角是 180°！`
            },
            {
              botPrompt: `\`180 - ${known}\` 等於幾度？`,
              choices: shuffleUnique([`${solved.unknownAngle} 度`, `${solved.unknownAngle + 10} 度`, `${Math.max(5, solved.unknownAngle - 10)} 度`]),
              expected: [String(solved.unknownAngle), `${solved.unknownAngle}度`, `${solved.unknownAngle}°`],
              hints: [`L1 提示：180 - ${known} = ${solved.unknownAngle}°！`],
              misconceptions: [],
              successReply: `答對了 🎉 另一個角是 ${solved.unknownAngle}°！`
            }
          ]
        }
      };
    },
    // An5: 周角 360° 拆分 + 角度種類判斷
    () => {
      const known = pick([110, 125, 135, 140, 150, 210, 225, 240, 250]);
      const solved = S.solveAngleTW("compose", 360, known);
      const kind = solved.unknownAngle < 90 ? "銳角" : solved.unknownAngle === 90 ? "直角" : solved.unknownAngle < 180 ? "鈍角" : "超過平角（優角）";
      return {
        sig: `an5:360-${known}`,
        problem: {
          id: uid("angle"), unitId: "angle", isGenerated: true,
          title: `周角 360° 拆分（360° - ${known}°）`,
          story: `旋轉一圈是周角（360°），已經轉了 ${known}°，還要再轉幾度才能剛好回到起點完成一圈？`,
          solver: { type: "angle", mode: "compose", v1: 360, v2: known },
          steps: [
            {
              botPrompt: `周角一圈是 360°，扣掉已轉的 ${known}°，還差幾度？`,
              choices: shuffleUnique([`${solved.unknownAngle} 度`, `${solved.unknownAngle + 20} 度`, `${Math.max(10, solved.unknownAngle - 20)} 度`]),
              expected: [String(solved.unknownAngle), `${solved.unknownAngle}度`, `${solved.unknownAngle}°`],
              hints: [`L1 提示：用 360° 減掉 ${known}° = ${solved.unknownAngle}°！`],
              misconceptions: [],
              successReply: `算對了！還差 ${solved.unknownAngle}°！`
            },
            {
              botPrompt: `加分題：原本已經轉的 ${known}° 比 90° 大還是小？如果一個角「小於 90°」叫什麼角？`,
              choices: ["銳角", "鈍角", "平角"],
              expected: ["銳角"],
              hints: [`L1 提示：尖尖的、小於 90° 叫做「銳角」；大於 90° 小於 180° 叫做「鈍角」！`],
              misconceptions: [],
              successReply: `破關成功 🎉 小於 90° 是銳角！這題剩下的是 ${solved.unknownAngle}°（${kind}）！`
            }
          ]
        }
      };
    }
  ];

  const UNIT_TEMPLATE_MAP = {
    mixed: MIXED_TEMPLATES,
    div: DIV_TEMPLATES,
    frac: FRAC_TEMPLATES,
    dec: DEC_TEMPLATES,
    time: TIME_TEMPLATES,
    approx: APPROX_TEMPLATES,
    area: AREA_TEMPLATES,
    angle: ANGLE_TEMPLATES
  };

  function generateRandomProblem(unitId) {
    const templates = UNIT_TEMPLATE_MAP[unitId] || MIXED_TEMPLATES;
    // Try up to 6 times to avoid any signature seen in the last 35 problems
    let chosen = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      const fn = drawTemplate(unitId, templates);
      const candidate = fn();
      chosen = candidate;
      if (!recentSignatures.includes(candidate.sig)) break;
    }
    recordSignature(chosen.sig);
    return chosen.problem;
  }

  // 綜合隨機挑戰：在允許的單元清單中用抽牌袋輪流出題，保證跨單元不重複！
  function generateFromScope(allowedUnits) {
    const pool = (Array.isArray(allowedUnits) && allowedUnits.length)
      ? allowedUnits.filter(u => UNIT_TEMPLATE_MAP[u])
      : ALL_UNIT_IDS;
    // Keep only still-allowed units in unitMixBag
    unitMixBag = unitMixBag.filter(u => pool.includes(u));
    if (!unitMixBag.length) {
      unitMixBag = shuffleArray(pool);
    }
    const pickedUnit = unitMixBag.pop();
    return generateRandomProblem(pickedUnit);
  }

  // 把老師輸入的自訂四則算式自動拆解成多步驟蘇格拉底引導題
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
        title: title || `自訂四則：${solved.original}`,
        story: story || `請用台灣小四「逐次減項」方式計算：${solved.original}`,
        solver: { type: "mixed", expr: solved.original },
        steps
      }
    };
  }

  // 全八大單元自動產生引導步驟（讓老師/家長免手寫步驟就能快速新增各單元題目！）
  function buildAutoUnitQuestion(unitId, data) {
    if (unitId === "mixed") {
      return buildAutoMixedQuestion({ title: data.title, story: data.story, expr: data.expr });
    }
    if (unitId === "div") {
      const solved = S.solveLongDivisionTW(data.dividend, data.divisor);
      if (!solved.ok) return { ok: false, error: solved.reason };
      const ans = solved.remainder === 0 ? String(solved.quotient) : `${solved.quotient} ... ${solved.remainder}`;
      return {
        ok: true,
        question: {
          id: `custom-${Date.now()}`, unitId: "div", isCustom: true,
          title: data.title || `自訂除法：${solved.dividend} ÷ ${solved.divisor}`,
          story: data.story || `請用台灣直式除法計算：${solved.dividend} ÷ ${solved.divisor}`,
          solver: { type: "div", dividend: solved.dividend, divisor: solved.divisor },
          steps: [
            {
              botPrompt: `${solved.estTip ? solved.estTip + "\n" : ""}請算出 \`${solved.dividend} ÷ ${solved.divisor}\` 的商和餘數（格式如 \`商 ... 餘數\`）：`,
              choices: shuffleUnique([ans, `${solved.quotient + 1} ... ${solved.remainder}`, `${solved.quotient} ... ${solved.remainder + 1}`]),
              expected: [ans.replace(/\s+/g, ""), `${solved.quotient}餘${solved.remainder}`, ...(solved.remainder === 0 ? [String(solved.quotient)] : [])],
              hints: [`L1 提示：記得驗算「商 × 除數 + 餘數 = 被除數」，且餘數要比 ${solved.divisor} 小！`, `L2 提示：答案是 ${ans}！`],
              misconceptions: [],
              successReply: `答對了 🎉 正確結果是 ${solved.horizontal}！`
            }
          ]
        }
      };
    }
    if (unitId === "frac") {
      const solved = S.solveMixedFractionTW(data.w1, data.n1, data.d1, data.op, data.w2, data.n2, data.d2);
      if (!solved.ok) return { ok: false, error: solved.reason };
      const ans = solved.resN === 0 ? String(solved.resW) : (solved.resW === 0 ? `${solved.resN}/${solved.den}` : `${solved.resW}又${solved.resN}/${solved.den}`);
      return {
        ok: true,
        question: {
          id: `custom-${Date.now()}`, unitId: "frac", isCustom: true,
          title: data.title || `自訂分數計算`,
          story: data.story || `計算：${data.w1}又${data.n1}/${data.d1} ${data.op} ${data.w2}又${data.n2}/${data.d2}`,
          solver: { type: "frac", w1: Number(data.w1), n1: Number(data.n1), d1: Number(data.d1), op: data.op, w2: Number(data.w2), n2: Number(data.n2), d2: Number(data.d2) },
          steps: [
            {
              botPrompt: `算出答案是多少？（分母維持 ${solved.den}，小四不強迫約分）`,
              choices: shuffleUnique([ans, `${solved.resW + 1}又${solved.resN}/${solved.den}`, `${solved.resW}又${Math.max(1, (solved.resN + 1) % solved.den)}/${solved.den}`]),
              expected: [ans, ans.replace("又", " ")],
              hints: [`L1 提示：${solved.steps[0].summary}`, `L2 提示：答案是 ${ans}！`],
              misconceptions: [],
              successReply: `破關成功 🎉 答案是 ${ans}！`
            }
          ]
        }
      };
    }
    if (unitId === "dec") {
      const solved = S.solveDecimalTW(data.a, data.op, data.b);
      if (!solved.ok) return { ok: false, error: solved.reason };
      return {
        ok: true,
        question: {
          id: `custom-${Date.now()}`, unitId: "dec", isCustom: true,
          title: data.title || `自訂小數：${data.a} ${data.op} ${data.b}`,
          story: data.story || `請用小數直式計算：${data.a} ${data.op} ${data.b}`,
          solver: { type: "dec", a: String(data.a), op: data.op, b: String(data.b) },
          steps: [
            {
              botPrompt: `${solved.ruleSummary}\n算算看 \`${data.a} ${data.op} ${data.b}\` 等於多少？`,
              choices: shuffleUnique([solved.trimmedResult, (parseFloat(solved.trimmedResult) + 0.1).toFixed(2), (parseFloat(solved.trimmedResult) + 1).toFixed(2)]),
              expected: [solved.trimmedResult, solved.fullResult],
              hints: [`L1 提示：${solved.ruleSummary}`, `L2 提示：答案是 ${solved.trimmedResult}！`],
              misconceptions: [],
              successReply: `答對了 🎉 答案是 ${solved.trimmedResult}！`
            }
          ]
        }
      };
    }
    if (unitId === "time") {
      const solved = S.solveTimeTW(data.h1, data.m1, data.op, data.h2, data.m2);
      if (!solved.ok) return { ok: false, error: solved.reason };
      const ans = `${solved.resH} 時 ${solved.resM} 分`;
      return {
        ok: true,
        question: {
          id: `custom-${Date.now()}`, unitId: "time", isCustom: true,
          title: data.title || `自訂時間：${data.h1}時${data.m1}分 ${data.op} ${data.h2}時${data.m2}分`,
          story: data.story || `用 60 進位直式計算：${data.h1} 時 ${data.m1} 分 ${data.op} ${data.h2} 時 ${data.m2} 分`,
          solver: { type: "time", h1: Number(data.h1), m1: Number(data.m1), op: data.op, h2: Number(data.h2), m2: Number(data.m2) },
          steps: [
            {
              botPrompt: `記住 1 小時 = 60 分鐘！計算結果是幾時幾分？`,
              choices: shuffleUnique([ans, `${solved.resH + 1} 時 ${solved.resM} 分`, `${solved.resH} 時 ${Math.max(0, solved.resM - 10)} 分`]),
              expected: [ans.replace(/\s+/g, ""), `${solved.resH}小時${solved.resM}分鐘`, `${solved.resH}:${solved.resM}`],
              hints: [`L1 提示：60 進位計算，答案是 ${ans}！`],
              misconceptions: [],
              successReply: `答對了 🎉 答案是 ${ans}！`
            }
          ]
        }
      };
    }
    if (unitId === "approx") {
      const solved = S.solveApproxTW(data.num, data.method, data.placeUnit);
      if (!solved.ok) return { ok: false, error: solved.reason };
      return {
        ok: true,
        question: {
          id: `custom-${Date.now()}`, unitId: "approx", isCustom: true,
          title: data.title || `自訂概數：${solved.num}（${solved.methodLabel}）`,
          story: data.story || `請把 ${solved.num} 用「${solved.methodLabel}」取概數到${solved.placeName}。`,
          solver: { type: "approx", num: solved.num, method: solved.method, placeUnit: solved.placeUnit },
          steps: [
            {
              botPrompt: `把 \`${solved.num}\` 用「${solved.methodLabel}」取概數到**${solved.placeName}**，答案是多少？`,
              choices: shuffleUnique([String(solved.result), String(solved.result + solved.placeUnit), String(Math.max(0, solved.result - solved.placeUnit))]),
              expected: [String(solved.result)],
              hints: [`L1 提示：${solved.reason}`],
              misconceptions: [],
              successReply: `破關成功 🎉 \`${solved.formula}\`！`
            }
          ]
        }
      };
    }
    if (unitId === "area") {
      const solved = S.solveAreaPerimeterTW(data.width, data.height, data.unit || "公分");
      if (!solved.ok) return { ok: false, error: solved.reason };
      const askArea = data.ask === "area";
      const ans = askArea ? solved.area : solved.perimeter;
      const uLbl = askArea ? solved.areaUnit : solved.unit;
      return {
        ok: true,
        question: {
          id: `custom-${Date.now()}`, unitId: "area", isCustom: true,
          title: data.title || `自訂${askArea ? "面積" : "周長"}（${solved.width}×${solved.height}）`,
          story: data.story || `一個長 ${solved.width} ${solved.unit}、寬 ${solved.height} ${solved.unit}的圖形，請問${askArea ? "面積" : "周長"}是多少？`,
          solver: { type: "area", width: solved.width, height: solved.height, unit: solved.unit },
          steps: [
            {
              botPrompt: `請算出這個圖形的「${askArea ? "面積" : "周長"}」是多少 ${uLbl}？`,
              choices: shuffleUnique([`${ans} ${uLbl}`, `${askArea ? solved.perimeter : solved.area} ${uLbl}`, `${solved.width + solved.height} ${uLbl}`]),
              expected: [String(ans), `${ans}${uLbl}`],
              hints: [`L1 提示：${askArea ? solved.areaFormula : solved.periFormula}`],
              misconceptions: [],
              successReply: `答對了 🎉 答案是 ${ans} ${uLbl}！`
            }
          ]
        }
      };
    }
    if (unitId === "angle") {
      const solved = S.solveAngleTW(data.mode || "clock", data.v1, data.v2, data.direction || "cw");
      if (!solved.ok) return { ok: false, error: solved.reason };
      const ans = solved.mode === "clock" ? solved.degrees : solved.unknownAngle;
      return {
        ok: true,
        question: {
          id: `custom-${Date.now()}`, unitId: "angle", isCustom: true,
          title: data.title || `自訂角度題`,
          story: data.story || solved.explanation,
          solver: { type: "angle", mode: solved.mode, v1: Number(data.v1), v2: Number(data.v2), direction: data.direction || "cw" },
          steps: [
            {
              botPrompt: `請算出角度是多少度？`,
              choices: shuffleUnique([`${ans} 度`, `${ans + 30} 度`, `${Math.max(10, ans - 15)} 度`]),
              expected: [String(ans), `${ans}度`, `${ans}°`],
              hints: [`L1 提示：${solved.formula}`],
              misconceptions: [],
              successReply: `破關成功 🎉 答案是 ${ans}°！`
            }
          ]
        }
      };
    }
    return { ok: false, error: "不支援的單元類型" };
  }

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
            hint2 ? `L2 提示：${hint2}` : "L2 提示：再檢查看看進位、對齊或計算順序喔！",
            `L3 提示：正確答案是 ${answer}，試著驗算看看為什麼！`
          ],
          misconceptions: [],
          successReply: `太厲害了 🎉 這題自訂題答對了！答案就是 ${answer}！`
        }
      ]
    };
  }

  global.MathGeneratorTW = {
    ALL_UNIT_IDS,
    generateRandomProblem,
    generateFromScope,
    buildAutoMixedQuestion,
    buildAutoUnitQuestion,
    buildCustomManualQuestion
  };
})(window);
