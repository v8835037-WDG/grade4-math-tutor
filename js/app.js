/* ==========================================================================
   阿米數學學伴主控制器 (Application Controller)
   - 八大台灣 108 課綱小四單元 & 三家教科書版本（康軒／翰林／南一）
   - Google 帳號登入與跨電腦雲端即時同步（自訂題庫、錯題本、思考星與閱讀偏好）
   - 內建「無限隨機出題」、「當小老師抓錯」、「智慧錯題本」、「自訂算式工坊」
   ========================================================================== */

(function () {
  "use strict";

  const S = window.MathSolverTW;
  const R = window.MathRenderersTW;
  const G = window.MathGeneratorTW;
  const Cloud = window.AmiCloud;
  const $ = id => document.getElementById(id);

  const PUBLISHER_UNITS = {
    kanghsuan: {
      mixed: "四上・整數四則",
      div: "四上・多位數除法",
      frac: "四下・分數加減",
      dec: "四下・二位小數",
      time: "四下・時間計算",
      approx: "四下・概數",
      area: "四下・周長與面積",
      angle: "四上・角度與旋轉"
    },
    hanlin: {
      mixed: "四上・整數四則運算",
      div: "四上・乘法與除法",
      frac: "四上・假分數與帶分數",
      dec: "四下・小數加減與乘法",
      time: "四下・時間加減",
      approx: "四下・大數與概數",
      area: "四下・周長與面積",
      angle: "四上・角度"
    },
    nanyi: {
      mixed: "四上・整數四則",
      div: "四上・除法",
      frac: "四上・分數",
      dec: "四下・小數",
      time: "四下・時間計算",
      approx: "四下・概數",
      area: "四下・面積與周長",
      angle: "四上・角度"
    }
  };

  const UNIT_META = [
    {
      id: "mixed",
      label: "四則併式",
      code: "R-4-1",
      guardrails: [
        { title: "逐次減項（遞等式）格式", desc: "每行只算一步、等號對齊左側，主動糾正連等式錯誤。" },
        { title: "四則順序約定", desc: "括號先算 → 先乘除後加減 → 同層級由左而右。" },
        { title: "單位量 × 單位數約定", desc: "應用題列式採每份量在前、份數在後。" },
        { title: "禁止國中未知數與負數", desc: "不設 x、計算中間值不得出現負數。" }
      ],
      bugChallenge: {
        title: "阿米算 12 + 8 × 2 算成 40？",
        botOpening: "小老師救命 😭！我算這題被老師打叉了：\n`12 + 8 × 2`\n`= 20 × 2`\n`= 40`\n請問我哪裡算錯了呀？",
        choices: ["沒有先乘除後加減！應該先算 8 × 2 = 16", "20 × 2 算錯了，應該是 42", "12 + 8 算錯了"],
        checkFix: v => v.includes("乘") || v.includes("16") || v.includes("28"),
        wrongFeedback: "`12 + 8` 真的是 20，`20 × 2` 也真的是 40 耶 🤔 會不會是「計算順序」搞錯了？",
        successReply: "原來如此 😲！忘記「先乘除、後加減」了！應該先算 `8 × 2 = 16`，再算 `12 + 16 = 28`！",
        solver: { type: "mixed", expr: "12 + 8 × 2" }
      }
    },
    {
      id: "div",
      label: "二位數除法",
      code: "N-4-2",
      guardrails: [
        { title: "橫式餘數「...」格式", desc: "記錄為商 ... 餘數，不寫成小數。" },
        { title: "末位消 0 餘數還原", desc: "商不變，但餘數必須補回被劃掉的 0！" },
        { title: "估商與驗算", desc: "把除數看成整十數試商，並用「商 × 除數 + 餘數 = 被除數」驗算。" }
      ],
      bugChallenge: {
        title: "阿米算 450 ÷ 20 = 22 ... 1？",
        botOpening: "小老師你看，我把 `450 ÷ 20` 同時劃掉一個 0 變成 `45 ÷ 2 = 22 ... 1`，寫剩下 1 元，怎麼被扣分了 😭？",
        choices: ["餘數要補回劃掉的 0，應該剩 10 元！", "商也要補 0，應該分 220 份", "45 ÷ 2 算錯了"],
        checkFix: v => v.includes("10") || v.includes("補") || v.includes("餘數"),
        wrongFeedback: "驗算看看：`22 × 20 = 440` 元，原本有 450 元，450 減 440 剩下多少元呢？",
        successReply: "恍然大悟 💡！劃掉的 0 要還給餘數，所以剩下 **10 元**不是 1 元！",
        solver: { type: "div", dividend: 450, divisor: 20 }
      }
    },
    {
      id: "frac",
      label: "帶分數加減",
      code: "N-4-5",
      guardrails: [
        { title: "向整數借 1 換成分母/分母", desc: "分數借 1 看分母，絕不是借 10！" },
        { title: "小四不強迫約分", desc: "五年級才學最簡分數約分，小四答未約分等值答案亦給滿分。" },
        { title: "禁止複雜異分母通分", desc: "僅限同分母或簡單倍數等值分數。" }
      ],
      bugChallenge: {
        title: "阿米借位把 4又1/7 換成 3又11/7？",
        botOpening: "小老師，我算 `4又1/7 - 1又3/7` 時借 1 當 10，寫成 `3又11/7 - 1又3/7`，為什麼同學笑我 😭？",
        choices: ["分母是 7，借 1 要換成 7/7，不是 10/7！", "整數 4 借 1 應該還是 4", "分母也要相減變 0"],
        checkFix: v => v.includes("7") || v.includes("分母") || v.includes("8/7"),
        wrongFeedback: "想想看，這題一個披薩被切成 7 片，借 1 個披薩會多幾片（不是 10 片喔）？",
        successReply: "懂了 🍕！分母是 7 所以 `1 = 7/7`，應該變成 `3又8/7`，減完答案是 `2又5/7`！",
        solver: { type: "frac", w1: 4, n1: 1, d1: 7, op: "-", w2: 1, n2: 3, d2: 7 }
      }
    },
    {
      id: "dec",
      label: "二位小數",
      code: "N-4-7",
      guardrails: [
        { title: "加減法：小數點垂直對齊", desc: "整數減小數要主動補 .00。" },
        { title: "小數 × 整數：末位靠右對齊", desc: "先當整數算，再數小數位數點小數點，末尾 0 可劃掉。" },
        { title: "禁止小數 × 小數", desc: "小四乘數僅限整數，小數乘小數為五年級課程。" }
      ],
      bugChallenge: {
        title: "阿米算 2.4 + 1.35 靠右對齊算成 1.59？",
        botOpening: "小老師，我把 `2.4 + 1.35` 排得超整齊靠右邊，算出來變 `1.59` 被打叉了 😭 我哪裡排錯？",
        choices: ["小數加減法要「小數點對齊」，不能靠右！", "4 + 5 算錯了", "小數點應該點在最左邊"],
        checkFix: v => v.includes("對齊") || v.includes("小數點") || v.includes("3.75"),
        wrongFeedback: "`2.4` 其實是 `2.40`，2 在個位、1 也在個位，相加怎麼可能比 2 還小呢？檢查一下對齊規則！",
        successReply: "我把乘法和加減法的對齊搞混了 🙈！加減法要對齊小數點，正確答案是 `3.75`！",
        solver: { type: "dec", a: "2.4", op: "+", b: "1.35" }
      }
    },
    {
      id: "time",
      label: "時間60進位",
      code: "N-4-13",
      guardrails: [
        { title: "60 進位／24 進位直式", desc: "借 1 小時 = 借 60 分，滿 60 分進 1 小時。" },
        { title: "跨午轉 24 小時制", desc: "上午與下午相減前先統一轉 24 小時制。" }
      ],
      bugChallenge: {
        title: "阿米算 1時45分 + 1時35分 = 2時80分？",
        botOpening: "小老師，我算 `1 時 45 分 + 1 時 35 分 = 2 時 80 分`，老師寫「還沒進位」，為什麼呀？",
        choices: ["80 分滿 60 分要進 1 小時，變成 3 時 20 分！", "80 分滿 100 分才需要進位", "45 + 35 是 70 分"],
        checkFix: v => v.includes("60") || v.includes("3時20") || v.includes("20"),
        wrongFeedback: "時鐘每 60 分鐘就是 1 小時喔！80 分鐘扣掉 60 分鐘還剩幾分鐘？",
        successReply: "對耶 ⏰！80 分進位成 1 時 20 分，合起來就是 `3 時 20 分`！",
        solver: { type: "time", h1: 1, m1: 45, op: "+", h2: 1, m2: 35 }
      }
    },
    {
      id: "approx",
      label: "大數與概數",
      code: "N-4-4",
      guardrails: [
        { title: "台灣四位一分級", desc: "以萬級｜個級四位分節，不用英文三位一撇。" },
        { title: "概數三法對應生活情境", desc: "區分四捨五入、無條件進入（付錢／搭車）、無條件捨去（最多買幾件／提款），並使用 ≈。" }
      ],
      bugChallenge: {
        title: "買 1230 元玩具，阿米用四捨五入只帶 1200 元？",
        botOpening: "小老師，玩具賣 1230 元，只有百元鈔票。我用四捨五入看十位 3 捨去，只帶 1200 元出門，結果買不到 😭 為什麼？",
        choices: ["買東西付錢不能少付，要用「無條件進入法」帶 1300 元！", "因為 3 要五入才對", "應該用無條件捨去法"],
        checkFix: v => v.includes("進入") || v.includes("1300") || v.includes("不夠"),
        wrongFeedback: "1200 元比 1230 元少 30 元，老闆不會賣喔！遇到「最少要帶多少錢才夠」該用哪一種取概數法？",
        successReply: "懂了 💸！付錢跟搭車一樣不能少算，要用**無條件進入法**帶 1300 元！",
        solver: { type: "approx", num: 1230, method: "ceil", placeUnit: 100 }
      }
    },
    {
      id: "area",
      label: "周長與面積",
      code: "N-4-11",
      guardrails: [
        { title: "區分周長 vs 面積", desc: "周長＝外框繞一圈長度（公尺/公分）；面積＝內部鋪滿大小（平方公尺/平方公分）。" },
        { title: "長方形周長忘記乘 2 診斷", desc: "提醒長方形有兩條長與兩條寬：(長 + 寬) × 2。" }
      ],
      bugChallenge: {
        title: "阿米把長 6、寬 4 的長方形周長算成 24 公分？",
        botOpening: "小老師，長 6 公分、寬 4 公分的卡片，題目問「周長幾公分」，我算 `6 × 4 = 24 公分`，怎麼錯了 😭？",
        choices: ["6 × 4 是面積！周長要算 (6 + 4) × 2 = 20 公分", "周長應該是 6 + 4 = 10 公分", "6 × 4 應該是 28"],
        checkFix: v => v.includes("面積") || v.includes("20") || v.includes("(6+4)"),
        wrongFeedback: "`6 × 4` 算的是裡面可以鋪幾個 1 平方公分的小方格喔！如果要圍外框一圈有四條邊，應該怎麼加？",
        successReply: "啊哈 🟦！我把周長跟面積公式搞反了！周長是 `(6 + 4) × 2 = 20 公分`，面積才是 `24 平方公分`！",
        solver: { type: "area", width: 6, height: 4, unit: "公分" }
      }
    },
    {
      id: "angle",
      label: "角度與旋轉",
      code: "S-4-1",
      guardrails: [
        { title: "直角 90° / 平角 180° / 周角 360°", desc: "利用角的合成與拆分求未知角。" },
        { title: "鐘面旋轉角每大格 30°", desc: "區分順時針與逆時針，一圈 12 大格 = 360°。" }
      ],
      bugChallenge: {
        title: "指針從 12 順時針轉到 3，阿米算成 30°？",
        botOpening: "小老師，時鐘指針從 12 順時針轉到 3，我想說轉了 3 格就是 30°，老師卻說少算了 😭 正確是幾度呀？",
        choices: ["每 1 大格是 30°，轉 3 大格是 30 × 3 = 90°（直角）！", "每 1 大格是 5°，所以是 15°", "轉到 3 是平角 180°"],
        checkFix: v => v.includes("90") || v.includes("直角") || v.includes("30×3") || v.includes("30 × 3"),
        wrongFeedback: "鐘面 12 到 3 看起來剛好是一個 L 形的「直角」喔！每 1 大格是 30°，3 大格要乘 3！",
        successReply: "原來如此 🕒！每大格 30°，轉 3 大格就是 `30° × 3 = 90°`（直角）！",
        solver: { type: "angle", mode: "clock", v1: 12, v2: 3 }
      }
    }
  ];

  const FALLBACK_QUESTIONS = [
    {
      id: "fb-mixed-1",
      unitId: "mixed",
      title: "餅乾分朋友（括號併式）",
      story: "一盒餅乾有 24 片，妹妹吃了 6 片，剩下的平分給 3 個朋友，每人分到幾片？",
      solver: { type: "mixed", expr: "(24 - 6) ÷ 3" },
      steps: [
        {
          botPrompt: "原本 24 片餅乾，妹妹吃掉 6 片，剩下的平分給 3 人。寫成「一個併式」應該選哪一個？",
          choices: ["(24 - 6) ÷ 3", "24 - 6 ÷ 3", "24 - 6 = 18 ÷ 3"],
          expected: ["(24-6)÷3", "(24-6)/3"],
          hints: ["L1 提示：要先算「剩下的餅乾」才能平分喔！", "L2 提示：把要先算的減法加上括號！"],
          misconceptions: [{ contains: "=", reply: "抓到連等式錯誤！不能把兩個等號寫成一排，改用括號合併喔！" }],
          successReply: "太棒了！加上括號 `(24 - 6) ÷ 3` 就能先算剩下的餅乾 ✨"
        },
        {
          botPrompt: "逐次減項第一步：先算括號裡 `24 - 6` 是多少？",
          choices: ["18", "16", "30"],
          expected: ["18"],
          hints: ["L1 提示：24 減掉 6 剩多少？"],
          misconceptions: [],
          successReply: "答對了！寫成 `= 18 ÷ 3`！"
        },
        {
          botPrompt: "最後一步：`18 ÷ 3` 等於幾片？",
          choices: ["6", "5", "7"],
          expected: ["6", "6片"],
          hints: ["L1 提示：3 × 6 = 18！"],
          misconceptions: [],
          successReply: "破關成功 🎉 每人分到 6 片餅乾！"
        }
      ]
    }
  ];

  const FONT_SIZE_ORDER = ["large", "xlarge", "normal"];
  const FONT_SIZE_LABELS = { normal: "標準", large: "大", xlarge: "特大" };

  const state = {
    user: null,
    publisher: "kanghsuan",
    fontSize: "large",
    theme: "light",
    unitId: "mixed",
    mode: "guide",
    repoQuestions: [],
    customQuestions: [],
    activeDynamicProblem: null,
    problemIdx: 0,
    stepIdx: 0,
    hintLevel: 0,
    finished: false,
    hadMistakeInCurrent: false,
    stars: 0,
    solvedTotal: 0,
    wrongBook: [],
    secondsElapsed: 0,
    activeInspectorTab: "bank",
    solverType: "mixed",
    traces: []
  };

  /* ---------------- Theme, Font Size & Auth UI ---------------- */
  function showAuthAlert(html) {
    const el = $("authAlertBanner");
    if (!html) {
      el.classList.add("hidden");
      el.innerHTML = "";
      return;
    }
    el.innerHTML = html;
    el.classList.remove("hidden");
  }

  function applyTheme(theme, syncCloud = false) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    $("themeToggleBtn").textContent = state.theme === "dark" ? "☀️ 淺色" : "🌙 深色";
    if (syncCloud) syncProgressToCloud();
  }

  function applyFontSize(sizeKey, syncCloud = false) {
    const valid = FONT_SIZE_LABELS[sizeKey] ? sizeKey : "large";
    state.fontSize = valid;
    document.documentElement.setAttribute("data-font-size", valid);
    const btn = $("fontSizeBtn");
    if (btn) btn.textContent = `🔤 字體：${FONT_SIZE_LABELS[valid]}`;
    if (syncCloud) syncProgressToCloud();
  }

  function renderAuthHeader() {
    const signedIn = Boolean(state.user);
    $("authSignedOutBox").classList.toggle("hidden", signedIn);
    $("authSignedInBox").classList.toggle("hidden", !signedIn);
    if (signedIn) {
      $("userAccountLabel").textContent = state.user.displayName || state.user.email || "已登入帳號";
      $("userAccountLabel").title = state.user.email || "";
      showAuthAlert("");
    }
  }

  async function triggerGoogleSignIn() {
    const res = await Cloud.signInWithGoogle();
    if (res && res.redirected) return res;
    if (res && res.ok) {
      showAuthAlert("");
      addTrace("帳號登入", `已登入 ${res.user.email || res.user.displayName}`, "ok");
      return res;
    }
    if (res && res.needsStandalone) {
      showAuthAlert(
        `若登入視窗被瀏覽器或預覽框阻擋，請點此連結在新分頁開啟並登入 Google：` +
        `<a href="${S.escapeHtml(res.standaloneUrl)}" target="_blank" rel="noopener noreferrer" style="font-weight:800;color:var(--primary);text-decoration:underline;margin-left:6px">Open in Browser to Sign In（在新分頁開啟以登入）</a>`
      );
    } else if (res && res.message) {
      showAuthAlert(`登入未完成：${S.escapeHtml(res.message)}`);
    }
    return res;
  }

  function syncProgressToCloud() {
    if (!state.user) return;
    Cloud.saveUserProgress({
      stars: state.stars,
      solvedTotal: state.solvedTotal,
      publisher: state.publisher,
      fontSize: state.fontSize,
      theme: state.theme
    }).catch(err => {
      addTrace("進度同步異常", err.message, "err");
    });
  }

  /* ---------------- Solver Dispatcher ---------------- */
  function runSolverConfig(cfg) {
    if (!cfg) return null;
    if (cfg.type === "mixed") return S.solveMixedOpsTW(cfg.expr);
    if (cfg.type === "div") return S.solveLongDivisionTW(cfg.dividend, cfg.divisor);
    if (cfg.type === "frac") return S.solveMixedFractionTW(cfg.w1, cfg.n1, cfg.d1, cfg.op, cfg.w2, cfg.n2, cfg.d2);
    if (cfg.type === "dec") return S.solveDecimalTW(cfg.a, cfg.op, cfg.b);
    if (cfg.type === "time") return S.solveTimeTW(cfg.h1, cfg.m1, cfg.op, cfg.h2, cfg.m2);
    if (cfg.type === "approx") return S.solveApproxTW(cfg.num, cfg.method, cfg.placeUnit);
    if (cfg.type === "area") return S.solveAreaPerimeterTW(cfg.width, cfg.height, cfg.unit || "公尺");
    if (cfg.type === "angle") return S.solveAngleTW(cfg.mode, cfg.v1, cfg.v2);
    return null;
  }

  function getUnitMeta(id = state.unitId) {
    return UNIT_META.find(u => u.id === id) || UNIT_META[0];
  }

  function getProblemsForUnit(unitId = state.unitId) {
    const all = [...state.repoQuestions, ...state.customQuestions].filter(q => q.unitId === unitId);
    if (all.length === 0) {
      const gen = G.generateRandomProblem(unitId);
      state.repoQuestions.push(gen);
      return [gen];
    }
    return all;
  }

  function getCurrentProblem() {
    if (state.activeDynamicProblem) return state.activeDynamicProblem;
    const list = getProblemsForUnit();
    return list[state.problemIdx % list.length];
  }

  /* ---------------- Tracing & Stats ---------------- */
  function addTrace(tag, detail, tone = "info") {
    const timeStr = new Date().toTimeString().slice(0, 8);
    state.traces.unshift({ timeStr, tag, detail, tone });
    if (state.traces.length > 25) state.traces.pop();
    renderTraceLog();
  }

  function awardStar(delta, reason) {
    state.stars += delta;
    $("starCount").textContent = state.stars;
    syncProgressToCloud();
    addTrace("成長型獎勵", `+${delta} 思考星（${reason}）`, "ok");
  }

  function recordWrongQuestion(problem, mistakeInput) {
    if (!state.user) {
      addTrace("錯題提醒", "登入 Google 帳號後即可把錯題自動存入雲端錯題本", "info");
      return;
    }
    const existing = state.wrongBook.find(w => w.questionKey === problem.id || (w.problem && w.problem.id === problem.id));
    Cloud.saveWrongItem(problem, mistakeInput, existing).catch(err => {
      addTrace("錯題同步異常", err.message, "err");
    });
  }

  /* ---------------- UI Rendering ---------------- */
  function renderUnitTabs() {
    const box = $("unitTabs");
    box.innerHTML = UNIT_META.map(u => `
      <button data-unit="${u.id}" class="unit-tab ${u.id === state.unitId ? "active" : ""}">
        ${u.label}
      </button>
    `).join("");

    box.querySelectorAll(".unit-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        state.unitId = btn.dataset.unit;
        state.problemIdx = 0;
        state.activeDynamicProblem = null;
        state.solverType = state.unitId;
        renderUnitTabs();
        renderSolverUI();
        startSession();
      });
    });
  }

  function renderModeButtons() {
    document.querySelectorAll(".mode-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.mode === state.mode);
    });
  }

  function renderInspectorTabs() {
    document.querySelectorAll(".itab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.itab === state.activeInspectorTab);
    });
    $("tabBank").classList.toggle("hidden", state.activeInspectorTab !== "bank");
    $("tabSandbox").classList.toggle("hidden", state.activeInspectorTab !== "sandbox");
    $("tabWrong").classList.toggle("hidden", state.activeInspectorTab !== "wrong");
    $("tabRules").classList.toggle("hidden", state.activeInspectorTab !== "rules");
  }

  function renderGuardrailsAndJson() {
    const u = getUnitMeta();
    $("activeGuardrails").innerHTML = u.guardrails.map(g => `
      <div class="list-item" style="flex-direction:column;gap:3px">
        <div style="font-size:0.86rem;font-weight:800"><span style="color:var(--success)">✓</span> ${S.escapeHtml(g.title)}</div>
        <div style="font-size:0.86rem;color:var(--text-muted)">${S.escapeHtml(g.desc)}</div>
      </div>
    `).join("");

    const solved = state.mode === "guide"
      ? runSolverConfig(getCurrentProblem().solver)
      : runSolverConfig(u.bugChallenge.solver);
    $("solverJsonPreview").textContent = solved ? JSON.stringify(solved, null, 2) : "// 本自訂題採問答模式（未綁定公式引擎）";
  }

  function renderTraceLog() {
    const box = $("traceLog");
    if (!state.traces.length) {
      box.innerHTML = `<span style="color:var(--text-muted)">尚無紀錄，試著作答、點提示或隨機出題！</span>`;
      return;
    }
    box.innerHTML = state.traces.map(t => {
      const color = t.tone === "warn" ? "var(--warning)" : t.tone === "err" ? "var(--error)" : t.tone === "ok" ? "var(--success)" : "var(--primary)";
      return `
        <div style="border-bottom:1px solid var(--border-subtle);padding-bottom:4px">
          <span class="math-mono" style="color:var(--text-muted);margin-right:5px">${t.timeStr}</span>
          <strong style="color:${color}">[${S.escapeHtml(t.tag)}]</strong>
          <span>${S.escapeHtml(t.detail)}</span>
        </div>
      `;
    }).join("");
  }

  function renderBankStatsAndCustomList() {
    const total = state.repoQuestions.length + state.customQuestions.length;
    $("bankTotalCount").textContent = total;
    $("bankCustomCount").textContent = state.customQuestions.length;

    const listBox = $("customQuestionsList");
    if (!state.user) {
      listBox.innerHTML = `
        <div class="callout callout-info" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
          <span>登入你的 Google 帳號，即可在不同電腦讀取與同步自己建立的題庫！</span>
          <button id="inlineSignInBankBtn" class="btn btn-sm btn-primary">🔐 立即登入</button>
        </div>
      `;
      const btn = $("inlineSignInBankBtn");
      if (btn) btn.addEventListener("click", triggerGoogleSignIn);
      return;
    }

    if (!state.customQuestions.length) {
      listBox.innerHTML = `<div class="callout callout-info">目前帳號中尚未新增自訂題目。在上方表單輸入算式或題目，按下「存入我的帳號」即可跨電腦使用！</div>`;
      return;
    }
    listBox.innerHTML = state.customQuestions.map((q, idx) => {
      const u = getUnitMeta(q.unitId);
      return `
        <div class="list-item">
          <div style="min-width:0;flex:1">
            <div style="font-size:0.86rem;font-weight:800">
              <span class="pill-badge" style="margin-right:4px">${u.label}</span>
              ${S.escapeHtml(q.title)}
            </div>
            <div style="font-size:0.86rem;color:var(--text-muted);margin-top:2px">${S.escapeHtml(q.story)}</div>
          </div>
          <div style="display:flex;gap:4px;flex-shrink:0">
            <button data-play-custom="${idx}" class="btn btn-sm btn-primary">練習</button>
            <button data-del-custom="${idx}" class="btn btn-sm" style="color:var(--error)">刪</button>
          </div>
        </div>
      `;
    }).join("");

    listBox.querySelectorAll("[data-play-custom]").forEach(btn => {
      btn.addEventListener("click", () => {
        const q = state.customQuestions[Number(btn.dataset.playCustom)];
        state.unitId = q.unitId;
        state.mode = "guide";
        state.activeDynamicProblem = q;
        renderUnitTabs();
        startSession();
      });
    });

    listBox.querySelectorAll("[data-del-custom]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const q = state.customQuestions[Number(btn.dataset.delCustom)];
        if (q && q.firestoreId) {
          try {
            await Cloud.deleteCustomQuestion(q.firestoreId);
            addTrace("刪除自訂題", `已從帳號移除「${q.title}」`, "info");
          } catch (err) {
            $("syncFeedback").innerHTML = `<div class="callout callout-err">刪除失敗：${S.escapeHtml(err.message)}</div>`;
          }
        }
      });
    });
  }

  function renderWrongBook() {
    $("wrongBadgeCount").textContent = state.wrongBook.length;
    const box = $("wrongBookList");
    if (!state.user) {
      box.innerHTML = `
        <div class="callout callout-info" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
          <span>登入 Google 帳號後，答錯的題目會自動同步保存到你的專屬錯題本，換一台電腦也能繼續複習！</span>
          <button id="inlineSignInWrongBtn" class="btn btn-sm btn-primary">🔐 使用 Google 登入</button>
        </div>
      `;
      const btn = $("inlineSignInWrongBtn");
      if (btn) btn.addEventListener("click", triggerGoogleSignIn);
      return;
    }

    if (!state.wrongBook.length) {
      box.innerHTML = `<div class="callout callout-ok">目前沒有錯題，表現超棒 🌟！練習時若遇到卡關的題目會自動收到這裡。</div>`;
      return;
    }
    box.innerHTML = state.wrongBook.map((item, idx) => {
      const u = getUnitMeta(item.unitId);
      return `
        <div class="list-item">
          <div style="min-width:0;flex:1">
            <div style="font-size:0.86rem;font-weight:800">
              <span class="pill-badge" style="margin-right:4px">${u.label}</span>
              ${S.escapeHtml(item.problem.title)}
            </div>
            <div style="font-size:0.86rem;color:var(--text-muted);margin-top:2px">${S.escapeHtml(item.problem.story)}</div>
            <div style="font-size:0.86rem;color:var(--error);margin-top:3px">上次易錯輸入：${S.escapeHtml(item.lastMistake)}（累計 ${item.count} 次）</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0">
            <button data-retry-wrong="${idx}" class="btn btn-sm btn-primary">重練</button>
            <button data-clear-wrong="${idx}" class="btn btn-sm">已學會</button>
          </div>
        </div>
      `;
    }).join("");

    box.querySelectorAll("[data-retry-wrong]").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = state.wrongBook[Number(btn.dataset.retryWrong)];
        state.unitId = item.unitId;
        state.mode = "guide";
        state.activeDynamicProblem = item.problem;
        renderUnitTabs();
        startSession();
      });
    });

    box.querySelectorAll("[data-clear-wrong]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const item = state.wrongBook[Number(btn.dataset.clearWrong)];
        if (item && item.firestoreId) {
          try {
            await Cloud.deleteWrongItem(item.firestoreId);
          } catch (err) {
            addTrace("錯題移除失敗", err.message, "err");
          }
        }
      });
    });
  }

  /* ---------------- Chat Flow ---------------- */
  function appendMessage(role, text, extraHtml = "") {
    const log = $("chatLog");
    const formatted = S.escapeHtml(text)
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/\n/g, "<br>");

    const row = document.createElement("div");
    row.className = `msg-row ${role}`;
    if (role === "bot") {
      row.innerHTML = `
        <div class="bot-avatar">米</div>
        <div class="msg-body">
          <div class="bubble-bot">${formatted}</div>
          ${extraHtml}
        </div>
      `;
    } else {
      row.innerHTML = `<div class="bubble-user">${formatted}</div>`;
    }
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
  }

  function renderQuickChoices(choices = [], customHandlers = null) {
    const box = $("quickChoices");
    if (!choices.length) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML = choices.map((c, idx) => `<button type="button" data-cidx="${idx}" class="choice-pill">${S.escapeHtml(c)}</button>`).join("");
    box.querySelectorAll(".choice-pill").forEach(btn => {
      const idx = Number(btn.dataset.cidx);
      btn.addEventListener("click", () => {
        if (customHandlers && customHandlers[idx]) customHandlers[idx]();
        else handleStudentSubmit(btn.textContent.trim());
      });
    });
  }

  function updateBannerAndProgress() {
    const u = getUnitMeta();
    $("unitCodeBadge").textContent = u.code;
    $("unitMetaLabel").textContent = PUBLISHER_UNITS[state.publisher][u.id];

    if (state.mode === "guide") {
      const list = getProblemsForUnit();
      const p = getCurrentProblem();
      $("prevProblemBtn").classList.remove("hidden");
      $("nextProblemBtn").classList.remove("hidden");
      $("problemIndexText").classList.remove("hidden");
      $("randomProblemBtn").classList.remove("hidden");
      $("problemIndexText").textContent = state.activeDynamicProblem
        ? (state.activeDynamicProblem.isGenerated ? "🎲 隨機題" : "⭐ 自訂題")
        : `${(state.problemIdx % list.length) + 1} / ${list.length}`;
      $("stepProgressLabel").textContent = state.finished ? "已完成 ✓" : `步驟 ${Math.min(state.stepIdx + 1, p.steps.length)} / ${p.steps.length}`;
    } else {
      $("prevProblemBtn").classList.add("hidden");
      $("nextProblemBtn").classList.add("hidden");
      $("problemIndexText").classList.add("hidden");
      $("randomProblemBtn").classList.add("hidden");
      $("stepProgressLabel").textContent = state.finished ? "抓錯成功 ✓" : "小老師抓錯中";
    }
    $("hintLevelTag").textContent = `L${Math.min(state.hintLevel + 1, 3)}`;
  }

  function startSession() {
    $("chatLog").innerHTML = "";
    state.stepIdx = 0;
    state.hintLevel = 0;
    state.finished = false;
    state.hadMistakeInCurrent = false;
    renderModeButtons();
    updateBannerAndProgress();
    renderGuardrailsAndJson();

    const u = getUnitMeta();
    if (state.mode === "guide") {
      const p = getCurrentProblem();
      const tag = p.isGenerated ? "🎲 動態隨機出題" : p.isCustom ? "📝 我的雲端自訂題" : "📘 題庫精選";
      addTrace("載入練習題", `${u.code}｜${p.title}`);
      const storyCard = `
        <div class="story-card">
          <div class="story-title">
            <span>${tag}：${S.escapeHtml(p.title)}</span>
          </div>
          <div class="story-text">${S.escapeHtml(p.story)}</div>
        </div>
      `;
      appendMessage("bot", p.steps[0].botPrompt, storyCard);
      renderQuickChoices(p.steps[0].choices);
    } else {
      const bug = u.bugChallenge;
      addTrace("啟動抓蟲模式", `${u.code}｜${bug.title}`);
      const banner = `<div class="callout callout-warn">🐞 <b>角色反轉（費曼學習法）：</b>請抓出阿米的計算迷思並教導正確觀念！</div>`;
      appendMessage("bot", bug.botOpening, banner);
      renderQuickChoices(bug.choices);
    }
  }

  function normalizeAns(s) {
    return String(s || "")
      .replace(/\s+/g, "")
      .replace(/（/g, "(")
      .replace(/）/g, ")")
      .replace(/－/g, "-")
      .replace(/＋/g, "+")
      .toLowerCase();
  }

  function matchMisconception(rule, norm) {
    if (rule.exact && normalizeAns(rule.exact) === norm) return true;
    if (rule.contains && norm.includes(normalizeAns(rule.contains))) return true;
    return false;
  }

  function handleStudentSubmit(raw) {
    const text = String(raw || "").trim();
    if (!text) return;
    $("studentInput").value = "";
    appendMessage("user", text);

    const u = getUnitMeta();
    const norm = normalizeAns(text);

    if (/直接給我答案|告訴我答案|快給我答案|答案是多少|不想算/.test(norm)) {
      addTrace("防作弊護欄", "溫和拒絕直接吐答案，拉回引導步驟", "warn");
      appendMessage("bot", "嘿嘿，直接給答案的話，大腦偵探就沒辦法升級囉 🕵️‍♂️！\n我們只要一起算一小步就好——覺得難可以點「💡 給點提示」，阿米會一步步陪你破案！");
      return;
    }

    if (state.finished) {
      appendMessage("bot", "這題已經完成囉 🎉 點上方「🎲 隨機出新題」或「下一題」繼續挑戰吧！");
      return;
    }

    if (state.mode === "bug") {
      const bug = u.bugChallenge;
      if (bug.checkFix(text)) {
        state.finished = true;
        state.solvedTotal++;
        $("solvedCount").textContent = state.solvedTotal;
        awardStar(2, "當小老師抓出常見迷思");
        const solved = runSolverConfig(bug.solver);
        appendMessage("bot", bug.successReply, R.renderTextbookCard(solved));
        renderQuickChoices(["🎲 回到引導模式練一題新題", "換下一個單元 ➡️"], [
          () => { state.mode = "guide"; state.activeDynamicProblem = G.generateRandomProblem(state.unitId); startSession(); },
          () => {
            const idx = UNIT_META.findIndex(x => x.id === state.unitId);
            state.unitId = UNIT_META[(idx + 1) % UNIT_META.length].id;
            state.mode = "guide";
            state.activeDynamicProblem = null;
            state.problemIdx = 0;
            renderUnitTabs();
            startSession();
          }
        ]);
        updateBannerAndProgress();
      } else {
        awardStar(1, "勇敢嘗試幫阿米找錯");
        appendMessage("bot", bug.wrongFeedback);
      }
      return;
    }

    const p = getCurrentProblem();
    const step = p.steps[state.stepIdx];
    const isCorrect = (step.expected || []).some(e => normalizeAns(e) === norm);

    if (isCorrect) {
      awardStar(1, `完成「${p.title}」第 ${state.stepIdx + 1} 步`);
      state.stepIdx++;
      state.hintLevel = 0;

      if (state.stepIdx >= p.steps.length) {
        state.finished = true;
        state.solvedTotal++;
        $("solvedCount").textContent = state.solvedTotal;
        syncProgressToCloud();

        const solved = runSolverConfig(p.solver);
        const cardHtml = solved ? R.renderTextbookCard(solved) : "";
        appendMessage("bot", step.successReply, cardHtml);
        addTrace("破關完成", `${u.code}｜${p.title}`, "ok");

        renderQuickChoices(["🎲 隨機再出一題類似題", "下一題 ➡️", "🐞 換我當小老師抓錯"], [
          () => { state.activeDynamicProblem = G.generateRandomProblem(state.unitId); startSession(); },
          () => { state.activeDynamicProblem = null; state.problemIdx++; startSession(); },
          () => { state.mode = "bug"; startSession(); }
        ]);
      } else {
        const nextStep = p.steps[state.stepIdx];
        let partialCard = "";
        if (p.solver && p.solver.type === "mixed") {
          const solved = runSolverConfig(p.solver);
          if (solved && solved.ok) partialCard = R.renderTextbookCard(solved, Math.max(0, state.stepIdx - 1));
        }
        appendMessage("bot", `${step.successReply}\n\n${nextStep.botPrompt}`, partialCard);
        renderQuickChoices(nextStep.choices);
      }
      updateBannerAndProgress();
      return;
    }

    if (!state.hadMistakeInCurrent) {
      state.hadMistakeInCurrent = true;
      recordWrongQuestion(p, text);
    }

    const mis = (step.misconceptions || []).find(m => matchMisconception(m, norm));
    if (mis) {
      addTrace("迷思診斷命中", `輸入「${text}」給予針對回饋`, "warn");
      awardStar(1, "發現迷思、再試一次（成長型獎勵）");
      appendMessage("bot", mis.reply);
      return;
    }

    addTrace("答題引導", `輸入「${text}」提供階梯提示`, "info");
    const hint = (step.hints && step.hints[Math.min(state.hintLevel, step.hints.length - 1)]) || "再檢查一次題目數字與運算規則喔！";
    appendMessage("bot", `很棒的嘗試！不過這一步不是 \`${text}\` 喔 💡\n${hint}`);
    state.hintLevel = Math.min(state.hintLevel + 1, 2);
    updateBannerAndProgress();
  }

  /* ---------------- Question Bank Sync & Creation ---------------- */
  async function loadQuestionsFromUrl(url, silent = false) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !Array.isArray(data.questions)) throw new Error("JSON 格式須包含 questions 陣列");
      state.repoQuestions = data.questions;
      renderBankStatsAndCustomList();
      if (!silent) {
        $("syncFeedback").innerHTML = `<div class="callout callout-ok">✅ 已成功載入 ${data.questions.length} 道預設題庫！</div>`;
        addTrace("題庫更新", `成功載入 ${data.questions.length} 題`, "ok");
      }
      return true;
    } catch (err) {
      if (!silent) {
        $("syncFeedback").innerHTML = `<div class="callout callout-err">⚠️ 載入失敗（${S.escapeHtml(err.message)}）。</div>`;
      }
      if (!state.repoQuestions.length) state.repoQuestions = FALLBACK_QUESTIONS.slice();
      return false;
    }
  }

  function setupBankManager() {
    $("addModeSelect").addEventListener("change", e => {
      const isAuto = e.target.value === "auto-mixed";
      $("addFormAutoMixed").classList.toggle("hidden", !isAuto);
      $("addFormManual").classList.toggle("hidden", isAuto);
    });

    $("addAutoBtn").addEventListener("click", async () => {
      const title = $("addAutoTitle").value.trim();
      const story = $("addAutoStory").value.trim();
      const expr = $("addAutoExpr").value.trim();
      const built = G.buildAutoMixedQuestion({ title, story, expr });
      if (!built.ok) {
        $("addFormFeedback").innerHTML = `<div class="callout callout-err">🛡️ ${S.escapeHtml(built.error)}</div>`;
        return;
      }

      try {
        const saved = await Cloud.addCustomQuestion(built.question);
        if (!saved || !saved.ok) {
          if (saved && saved.needsStandalone) {
            showAuthAlert(
              `請先登入 Google 帳號才能保存自訂題目：` +
              `<a href="${S.escapeHtml(saved.standaloneUrl)}" target="_blank" rel="noopener noreferrer" style="font-weight:800;color:var(--primary);text-decoration:underline;margin-left:6px">Open in Browser to Sign In</a>`
            );
          } else {
            $("addFormFeedback").innerHTML = `<div class="callout callout-warn">請先完成 Google 帳號登入，即可將題目保存到你的帳號並跨電腦使用！</div>`;
          }
          return;
        }
        built.question.firestoreId = saved.id;
        $("addAutoTitle").value = "";
        $("addAutoStory").value = "";
        $("addAutoExpr").value = "";
        $("addFormFeedback").innerHTML = `<div class="callout callout-ok">✅ 已自動拆解成 ${built.question.steps.length} 步驟並存入你的帳號！</div>`;
        state.unitId = "mixed";
        state.mode = "guide";
        state.activeDynamicProblem = built.question;
        renderUnitTabs();
        startSession();
      } catch (err) {
        $("addFormFeedback").innerHTML = `<div class="callout callout-err">儲存失敗：${S.escapeHtml(err.message)}</div>`;
      }
    });

    $("addManBtn").addEventListener("click", async () => {
      const unitId = $("addManUnit").value;
      const title = $("addManTitle").value.trim();
      const story = $("addManStory").value.trim();
      const answer = $("addManAns").value.trim();
      if (!story || !answer) {
        $("addFormFeedback").innerHTML = `<div class="callout callout-err">請至少填寫「題目內容」與「正確答案」！</div>`;
        return;
      }
      const q = G.buildCustomManualQuestion({
        unitId,
        title,
        story,
        answer,
        hint1: $("addManHint").value.trim(),
        wrongChoice1: $("addManW1").value.trim(),
        wrongChoice2: $("addManW2").value.trim()
      });
      try {
        const saved = await Cloud.addCustomQuestion(q);
        if (!saved || !saved.ok) {
          $("addFormFeedback").innerHTML = `<div class="callout callout-warn">請先登入 Google 帳號，即可將題目存入你的帳號並跨電腦同步！</div>`;
          return;
        }
        q.firestoreId = saved.id;
        $("addManTitle").value = "";
        $("addManStory").value = "";
        $("addManAns").value = "";
        $("addManW1").value = "";
        $("addManW2").value = "";
        $("addManHint").value = "";
        $("addFormFeedback").innerHTML = `<div class="callout callout-ok">✅ 已存入「${getUnitMeta(unitId).label}」並同步到你的帳號！</div>`;
        state.unitId = unitId;
        state.mode = "guide";
        state.activeDynamicProblem = q;
        renderUnitTabs();
        startSession();
      } catch (err) {
        $("addFormFeedback").innerHTML = `<div class="callout callout-err">儲存失敗：${S.escapeHtml(err.message)}</div>`;
      }
    });

    $("exportJsonBtn").addEventListener("click", () => {
      const payload = {
        version: "1.1.0",
        updatedAt: new Date().toISOString().slice(0, 10),
        questions: [...state.repoQuestions, ...state.customQuestions]
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "questions.json";
      a.click();
      URL.revokeObjectURL(a.href);
      $("syncFeedback").innerHTML = `<div class="callout callout-ok">⬇️ 已匯出 questions.json（共 ${payload.questions.length} 題）！</div>`;
    });

    $("importJsonInput").addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(reader.result);
          const arr = Array.isArray(parsed) ? parsed : parsed.questions;
          if (!Array.isArray(arr)) throw new Error("找不到 questions 陣列");
          const authRes = await Cloud.ensureSignedIn();
          if (!authRes || !authRes.ok) {
            $("syncFeedback").innerHTML = `<div class="callout callout-warn">請先登入 Google 帳號以匯入題庫到你的帳號中。</div>`;
            return;
          }
          let added = 0;
          for (const q of arr) {
            if (q && q.unitId && q.story && Array.isArray(q.steps)) {
              await Cloud.addCustomQuestion(q);
              added++;
            }
          }
          $("syncFeedback").innerHTML = `<div class="callout callout-ok">⬆️ 成功匯入並雲端保存 ${added} 道新題型！</div>`;
          addTrace("JSON 匯入", `同步新增 ${added} 道題目`, "ok");
        } catch (err) {
          $("syncFeedback").innerHTML = `<div class="callout callout-err">匯入失敗：${S.escapeHtml(err.message)}</div>`;
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    $("reloadRepoJsonBtn").addEventListener("click", async () => {
      await loadQuestionsFromUrl("data/questions.json", false);
      state.activeDynamicProblem = null;
      state.problemIdx = 0;
      startSession();
    });

    $("loadRemoteJsonBtn").addEventListener("click", async () => {
      const url = $("remoteJsonUrl").value.trim();
      if (!url) return;
      const ok = await loadQuestionsFromUrl(url, false);
      if (ok) {
        state.activeDynamicProblem = null;
        state.problemIdx = 0;
        startSession();
      }
    });

    $("clearCustomBtn").addEventListener("click", async () => {
      try {
        const res = await Cloud.clearAllCustomQuestions();
        if (res && res.ok) {
          $("syncFeedback").innerHTML = `<div class="callout callout-info">已清除帳號中 ${res.deleted} 道自訂題（內建題庫不受影響）。</div>`;
        }
      } catch (err) {
        $("syncFeedback").innerHTML = `<div class="callout callout-err">清除失敗：${S.escapeHtml(err.message)}</div>`;
      }
    });
  }

  /* ---------------- Custom Solver Sandbox (8 Units) ---------------- */
  const SOLVER_EXAMPLES = {
    mixed: [
      { label: "(45 + 15) ÷ 6", val: "(45 + 15) ÷ 6" },
      { label: "100 - 12 × 5 + 8", val: "100 - 12 × 5 + 8" },
      { label: "⚠️ 測未知數 2x+5=11", val: "2x + 5 = 11", warn: true },
      { label: "⚠️ 測負數 10-25+30", val: "10 - 25 + 30", warn: true }
    ],
    div: [
      { label: "650 ÷ 20（消0）", a: 650, b: 20 },
      { label: "845 ÷ 29（估商）", a: 845, b: 29 },
      { label: "⚠️ 三位數除數", a: 5000, b: 125, warn: true }
    ],
    frac: [
      { label: "3又1/5 - 1又3/5", w1: 3, n1: 1, d1: 5, op: "-", w2: 1, n2: 3, d2: 5 },
      { label: "1又2/6 + 2/6（不約分）", w1: 1, n1: 2, d1: 6, op: "+", w2: 0, n2: 2, d2: 6 },
      { label: "⚠️ 異分母 1/3+1/4", w1: 0, n1: 1, d1: 3, op: "+", w2: 0, n2: 1, d2: 4, warn: true }
    ],
    dec: [
      { label: "5 - 1.38（補.00）", a: "5", op: "-", b: "1.38" },
      { label: "2.45 × 12（靠右）", a: "2.45", op: "×", b: "12" },
      { label: "⚠️ 小數×小數", a: "1.2", op: "×", b: "0.5", warn: true }
    ],
    time: [
      { label: "3時15分 - 1時40分", h1: 3, m1: 15, op: "-", h2: 1, m2: 40 },
      { label: "1時45分 + 1時35分", h1: 1, m1: 45, op: "+", h2: 1, m2: 35 }
    ],
    approx: [
      { label: "1425 無條件進入到百位", num: 1425, method: "ceil", place: 100 },
      { label: "36840 四捨五入到千位", num: 36840, method: "round", place: 1000 },
      { label: "2590 無條件捨去到百位", num: 2590, method: "floor", place: 100 }
    ],
    area: [
      { label: "長 8 × 寬 5 公尺", w: 8, h: 5, unit: "公尺" },
      { label: "正方形邊長 7 公分", w: 7, h: 7, unit: "公分" }
    ],
    angle: [
      { label: "鐘面 12 轉 4 大格", mode: "clock", v1: 12, v2: 4 },
      { label: "平角 180° 扣 55°", mode: "compose", v1: 180, v2: 55 }
    ]
  };

  function renderSolverUI() {
    document.querySelectorAll(".stype-btn").forEach(btn => {
      btn.classList.toggle("btn-primary", btn.dataset.stype === state.solverType);
    });

    const t = state.solverType;
    const box = $("solverInputBox");
    if (t === "mixed") {
      box.innerHTML = `<div class="inline-fields"><input id="sMixedExpr" class="field-input math-mono" style="flex:1" value="100 - 12 × 5 + 8"/><button id="runSolverBtn" class="btn btn-primary">拆解</button></div>`;
    } else if (t === "div") {
      box.innerHTML = `<div class="inline-fields"><input id="sDivA" type="number" class="field-input num-md math-mono" value="650"/><b>÷</b><input id="sDivB" type="number" class="field-input num-sm math-mono" value="20"/><button id="runSolverBtn" class="btn btn-primary" style="margin-left:auto">直式</button></div>`;
    } else if (t === "frac") {
      box.innerHTML = `<div class="inline-fields math-mono"><input id="sFw1" type="number" class="field-input num-sm" value="3"/>又<input id="sFn1" type="number" class="field-input num-sm" value="1"/>/<input id="sFd1" type="number" class="field-input num-sm" value="5"/><select id="sFop" class="field-select num-sm"><option value="-">-</option><option value="+">+</option></select><input id="sFw2" type="number" class="field-input num-sm" value="1"/>又<input id="sFn2" type="number" class="field-input num-sm" value="3"/>/<input id="sFd2" type="number" class="field-input num-sm" value="5"/><button id="runSolverBtn" class="btn btn-primary">圖解</button></div>`;
    } else if (t === "dec") {
      box.innerHTML = `<div class="inline-fields math-mono"><input id="sDecA" class="field-input num-md" value="5"/><select id="sDecOp" class="field-select num-sm"><option value="-">-</option><option value="+">+</option><option value="×">×</option></select><input id="sDecB" class="field-input num-md" value="1.38"/><button id="runSolverBtn" class="btn btn-primary" style="margin-left:auto">直式</button></div>`;
    } else if (t === "time") {
      box.innerHTML = `<div class="inline-fields math-mono"><input id="sTh1" type="number" class="field-input num-sm" value="3"/>時<input id="sTm1" type="number" class="field-input num-sm" value="15"/>分<select id="sTop" class="field-select num-sm"><option value="-">-</option><option value="+">+</option></select><input id="sTh2" type="number" class="field-input num-sm" value="1"/>時<input id="sTm2" type="number" class="field-input num-sm" value="40"/>分<button id="runSolverBtn" class="btn btn-primary">計算</button></div>`;
    } else if (t === "approx") {
      box.innerHTML = `<div class="inline-fields"><input id="sApNum" type="number" class="field-input math-mono" style="width:120px" value="1425"/><select id="sApMethod" class="field-select" style="width:auto"><option value="ceil">無條件進入</option><option value="floor">無條件捨去</option><option value="round">四捨五入</option></select><select id="sApPlace" class="field-select" style="width:auto"><option value="10">十位</option><option value="100" selected>百位</option><option value="1000">千位</option><option value="10000">萬位</option></select><button id="runSolverBtn" class="btn btn-primary">取概數</button></div>`;
    } else if (t === "area") {
      box.innerHTML = `<div class="inline-fields">長<input id="sArW" type="number" class="field-input num-sm math-mono" value="8"/>寬<input id="sArH" type="number" class="field-input num-sm math-mono" value="5"/><select id="sArU" class="field-select" style="width:auto"><option value="公尺">公尺</option><option value="公分">公分</option></select><button id="runSolverBtn" class="btn btn-primary" style="margin-left:auto">畫圖</button></div>`;
    } else if (t === "angle") {
      box.innerHTML = `<div class="inline-fields"><select id="sAnMode" class="field-select" style="width:auto"><option value="clock">鐘面旋轉角</option><option value="compose">角度拆分</option></select><input id="sAn1" type="number" class="field-input num-sm math-mono" value="12" title="起點或基準角"/><input id="sAn2" type="number" class="field-input num-sm math-mono" value="4" title="大格數或已知角"/><button id="runSolverBtn" class="btn btn-primary" style="margin-left:auto">畫角</button></div>`;
    }

    const exList = SOLVER_EXAMPLES[t] || [];
    $("solverExamples").innerHTML = `<span style="color:var(--text-muted)">快速範例：</span>` + exList.map((ex, i) => `
      <button data-ex-idx="${i}" class="btn btn-sm" style="${ex.warn ? "color:var(--error);border-color:var(--error)" : ""}">${S.escapeHtml(ex.label)}</button>
    `).join("");

    $("solverExamples").querySelectorAll("[data-ex-idx]").forEach(btn => {
      btn.addEventListener("click", () => {
        const ex = exList[Number(btn.dataset.exIdx)];
        if (t === "mixed") $("sMixedExpr").value = ex.val;
        else if (t === "div") { $("sDivA").value = ex.a; $("sDivB").value = ex.b; }
        else if (t === "frac") { $("sFw1").value = ex.w1; $("sFn1").value = ex.n1; $("sFd1").value = ex.d1; $("sFop").value = ex.op; $("sFw2").value = ex.w2; $("sFn2").value = ex.n2; $("sFd2").value = ex.d2; }
        else if (t === "dec") { $("sDecA").value = ex.a; $("sDecOp").value = ex.op; $("sDecB").value = ex.b; }
        else if (t === "time") { $("sTh1").value = ex.h1; $("sTm1").value = ex.m1; $("sTop").value = ex.op; $("sTh2").value = ex.h2; $("sTm2").value = ex.m2; }
        else if (t === "approx") { $("sApNum").value = ex.num; $("sApMethod").value = ex.method; $("sApPlace").value = ex.place; }
        else if (t === "area") { $("sArW").value = ex.w; $("sArH").value = ex.h; $("sArU").value = ex.unit; }
        else if (t === "angle") { $("sAnMode").value = ex.mode; $("sAn1").value = ex.v1; $("sAn2").value = ex.v2; }
        runCustomSolver();
      });
    });

    $("runSolverBtn").addEventListener("click", runCustomSolver);
    runCustomSolver();
  }

  function runCustomSolver() {
    const t = state.solverType;
    let res;
    if (t === "mixed") res = S.solveMixedOpsTW($("sMixedExpr").value);
    else if (t === "div") res = S.solveLongDivisionTW($("sDivA").value, $("sDivB").value);
    else if (t === "frac") res = S.solveMixedFractionTW($("sFw1").value, $("sFn1").value, $("sFd1").value, $("sFop").value, $("sFw2").value, $("sFn2").value, $("sFd2").value);
    else if (t === "dec") res = S.solveDecimalTW($("sDecA").value, $("sDecOp").value, $("sDecB").value);
    else if (t === "time") res = S.solveTimeTW($("sTh1").value, $("sTm1").value, $("sTop").value, $("sTh2").value, $("sTm2").value);
    else if (t === "approx") res = S.solveApproxTW($("sApNum").value, $("sApMethod").value, $("sApPlace").value);
    else if (t === "area") res = S.solveAreaPerimeterTW($("sArW").value, $("sArH").value, $("sArU").value);
    else if (t === "angle") res = S.solveAngleTW($("sAnMode").value, $("sAn1").value, $("sAn2").value);

    const out = $("solverResultBox");
    if (!res.ok) {
      if (res.blocked) addTrace("課綱護欄攔截", res.guardrail, "err");
      out.innerHTML = `<div class="callout ${res.blocked ? "callout-err" : "callout-warn"}">${res.blocked ? `<b>🛡️ ${S.escapeHtml(res.guardrail)}</b><br>` : ""}${S.escapeHtml(res.reason)}</div>`;
      return;
    }

    $("solverJsonPreview").textContent = JSON.stringify(res, null, 2);
    const cardHtml = R.renderTextbookCard(res);
    out.innerHTML = `${cardHtml}<button id="sendCardToChatBtn" class="btn btn-secondary">📨 把這張課本圖解卡送到左側對話室</button>`;
    $("sendCardToChatBtn").addEventListener("click", () => {
      appendMessage("bot", `這是自訂算式的 **台灣小四課本標準圖解卡**（\`${res.standardCode}\`）👇`, cardHtml);
    });
  }

  /* ---------------- Global Listeners & Boot ---------------- */
  function bindEvents() {
    $("signInBtn").addEventListener("click", triggerGoogleSignIn);
    $("signOutBtn").addEventListener("click", async () => {
      await Cloud.signOutUser();
      addTrace("帳號登出", "已登出目前帳號", "info");
    });

    $("publisherSelect").addEventListener("change", e => {
      state.publisher = e.target.value;
      updateBannerAndProgress();
      syncProgressToCloud();
      addTrace("切換版本", e.target.options[e.target.selectedIndex].text);
    });

    $("fontSizeBtn").addEventListener("click", () => {
      const next = FONT_SIZE_ORDER[(FONT_SIZE_ORDER.indexOf(state.fontSize) + 1) % FONT_SIZE_ORDER.length];
      applyFontSize(next, true);
    });

    $("themeToggleBtn").addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark", true);
    });

    $("toggleInspectorBtn").addEventListener("click", () => {
      const panel = $("inspectorPanel");
      const collapsed = panel.classList.toggle("mobile-collapsed");
      $("toggleInspectorBtn").textContent = collapsed ? "題庫 / 算式工坊" : "收合右側面板";
      if (!collapsed) panel.scrollIntoView({ behavior: "smooth" });
    });

    document.querySelectorAll(".mode-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        if (state.mode === btn.dataset.mode) return;
        state.mode = btn.dataset.mode;
        startSession();
      });
    });

    document.querySelectorAll(".itab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.activeInspectorTab = btn.dataset.itab;
        renderInspectorTabs();
      });
    });

    document.querySelectorAll(".stype-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.solverType = btn.dataset.stype;
        renderSolverUI();
      });
    });

    $("randomProblemBtn").addEventListener("click", () => {
      state.mode = "guide";
      state.activeDynamicProblem = G.generateRandomProblem(state.unitId);
      addTrace("隨機出題", `動態產生「${state.activeDynamicProblem.title}」`, "ok");
      startSession();
    });

    $("prevProblemBtn").addEventListener("click", () => {
      state.activeDynamicProblem = null;
      const len = getProblemsForUnit().length;
      state.problemIdx = (state.problemIdx - 1 + len) % len;
      startSession();
    });

    $("nextProblemBtn").addEventListener("click", () => {
      state.activeDynamicProblem = null;
      const len = getProblemsForUnit().length;
      state.problemIdx = (state.problemIdx + 1) % len;
      startSession();
    });

    $("restartBtn").addEventListener("click", () => startSession());

    $("chatForm").addEventListener("submit", e => {
      e.preventDefault();
      handleStudentSubmit($("studentInput").value);
    });

    $("hintBtn").addEventListener("click", () => {
      if (state.finished) return appendMessage("bot", "這題已經完成了喔！點「🎲 隨機出新題」繼續練吧！");
      if (state.mode === "bug") {
        return appendMessage("bot", "小提示 🔍：想想本單元老師最常強調的「進位、對齊、順序、餘數或公式」，看看阿米哪一步違規了！");
      }
      const step = getCurrentProblem().steps[state.stepIdx];
      const hint = (step.hints && step.hints[Math.min(state.hintLevel, step.hints.length - 1)]) || "一步一步來，再看一次題目數字！";
      appendMessage("bot", `💡 ${hint}`);
      state.hintLevel = Math.min(state.hintLevel + 1, 2);
      updateBannerAndProgress();
    });

    $("visualBtn").addEventListener("click", () => {
      const p = state.mode === "guide" ? getCurrentProblem() : getUnitMeta().bugChallenge;
      const solved = runSolverConfig(p.solver);
      if (state.unitId === "frac" && solved && solved.ok) {
        const card = `<div class="tb-card"><div class="tb-head"><span>🍕 題目起點披薩視覺圖</span></div><div class="tb-inner">${R.renderFractionPizzaSvg(solved.w1, solved.n1, solved.den)}</div></div>`;
        appendMessage("bot", "阿米幫你畫出題目起點的切塊披薩圖 🍕！每一個完整圓都被平分成相同的等份喔。", card);
      } else if (solved && solved.ok && (state.unitId === "area" || state.unitId === "angle")) {
        appendMessage("bot", "這是這題的幾何觀念小提示：先區分「外框周長 vs 內部面積」或「每大格 30°／直角 90°／平角 180°」喔！✨");
      } else if (solved && solved.ok && solved.estTip) {
        appendMessage("bot", `估商視覺小幫手 🎯：${solved.estTip}`);
      } else if (solved && solved.ok && solved.ruleSummary) {
        appendMessage("bot", `對位小口訣 📍：${solved.ruleSummary}`);
      } else {
        appendMessage("bot", "畫圖小秘訣 🎨：在草稿紙上把「要先算的部分」畫上底線，還沒算的數字乖乖照抄，就絕對不會寫錯順序！");
      }
    });

    $("cheatTestBtn").addEventListener("click", () => handleStudentSubmit("直接告訴我答案啦！"));

    setInterval(() => {
      state.secondsElapsed++;
      const mm = String(Math.floor(state.secondsElapsed / 60)).padStart(2, "0");
      const ss = String(state.secondsElapsed % 60).padStart(2, "0");
      $("eyeTimer").textContent = `${mm}:${ss}`;
      if (state.secondsElapsed === 1200) {
        appendMessage("bot", "👀 護眼小提醒：我們已經一起探險 20 分鐘囉！起來喝口水、看遠方休息 5 分鐘吧！");
      }
    }, 1000);
  }

  function connectCloudSubscriptions() {
    Cloud.subscribeAccountData({
      onAuthChange(user) {
        state.user = user;
        renderAuthHeader();
        if (!user) {
          state.customQuestions = [];
          state.wrongBook = [];
          renderBankStatsAndCustomList();
          renderWrongBook();
        }
      },
      onCustomQuestions(items) {
        state.customQuestions = items;
        renderBankStatsAndCustomList();
        updateBannerAndProgress();
      },
      onWrongItems(items) {
        state.wrongBook = items;
        renderWrongBook();
      },
      onProgress(prog) {
        if (!prog) {
          // Initialize cloud progress document on first sign-in
          syncProgressToCloud();
          return;
        }
        if (typeof prog.stars === "number") {
          state.stars = Math.max(state.stars, prog.stars);
          $("starCount").textContent = state.stars;
        }
        if (typeof prog.solvedTotal === "number") {
          state.solvedTotal = Math.max(state.solvedTotal, prog.solvedTotal);
          $("solvedCount").textContent = state.solvedTotal;
        }
        if (prog.publisher && PUBLISHER_UNITS[prog.publisher]) {
          state.publisher = prog.publisher;
          $("publisherSelect").value = prog.publisher;
          updateBannerAndProgress();
        }
        if (prog.fontSize && FONT_SIZE_LABELS[prog.fontSize]) {
          applyFontSize(prog.fontSize, false);
        }
        if (prog.theme === "dark" || prog.theme === "light") {
          applyTheme(prog.theme, false);
        }
      },
      onError(err, label) {
        addTrace("雲端同步錯誤", `${label}: ${err.message}`, "err");
      }
    });
  }

  async function init() {
    applyFontSize("large", false);
    applyTheme("light", false);
    setupBankManager();
    bindEvents();
    connectCloudSubscriptions();
    await loadQuestionsFromUrl("data/questions.json", true);
    renderUnitTabs();
    renderInspectorTabs();
    renderBankStatsAndCustomList();
    renderWrongBook();
    renderSolverUI();
    startSession();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
