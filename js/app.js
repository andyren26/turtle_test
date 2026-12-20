/**
 * 國三海龜繪圖線上積木測驗 — 主應用程式控制器
 */
(function () {
  const QUESTIONS = window.QUIZ_QUESTIONS || [];
  const CONFIG = window.QUIZ_CONFIG || {};

  let session = null;
  let q5TestInput = 3; // 第 5 題模擬測試輸入值（3=正三角形, 6=正六邊形）
  let toastTimer = null;

  // DOM 參考
  const el = {};

  function $(id) {
    return document.getElementById(id);
  }

  function showToast(msg, type = "info") {
    const box = $("toast");
    if (!box) return;
    box.textContent = msg;
    box.className = `toast toast-${type} show`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      box.classList.remove("show");
    }, 3200);
  }

  function formatDateTime(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return d.toLocaleString("zh-TW", { hour12: false });
    } catch {
      return iso;
    }
  }

  function emptyAnswers() {
    const map = {};
    QUESTIONS.forEach((q) => {
      map[q.id] = [];
    });
    return map;
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function createPaletteOrders() {
    const orders = {};
    QUESTIONS.forEach((q) => {
      const types = (q.palette || []).map((p) => p.type);
      let shuffled = shuffleArray(types);
      // 若洗牌結果剛好與原本順序完全相同，再洗一次確保隨機打亂
      if (types.length > 1 && shuffled.every((t, i) => t === types[i])) {
        shuffled = shuffleArray(types);
      }
      orders[q.id] = shuffled;
    });
    return orders;
  }

  function ensurePaletteOrders(sess) {
    if (!sess.paletteOrders) {
      sess.paletteOrders = createPaletteOrders();
      QuizStorage.saveSession(sess);
    } else {
      let changed = false;
      QUESTIONS.forEach((q) => {
        if (!Array.isArray(sess.paletteOrders[q.id])) {
          const types = (q.palette || []).map((p) => p.type);
          sess.paletteOrders[q.id] = shuffleArray(types);
          changed = true;
        }
      });
      if (changed) QuizStorage.saveSession(sess);
    }
  }

  function countAnsweredQuestions(answers) {
    return QUESTIONS.filter((q) => answers && answers[q.id] && answers[q.id].length > 0).length;
  }

  // ==================== 畫面切換 ====================

  function switchView(viewName) {
    ["view-login", "view-quiz", "view-result"].forEach((id) => {
      const node = $(id);
      if (node) node.classList.toggle("hidden", id !== `view-${viewName}`);
    });
    updateHeaderStudentBadge();
  }

  function updateHeaderStudentBadge() {
    const badge = $("header-student-badge");
    if (!badge) return;
    if (session && session.student) {
      const s = session.student;
      badge.textContent = `${s.className} 班 ${s.seatNo} 號 ${s.name}`;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  // ==================== 登入與防重複作答檢查 ====================

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const className = $("input-class").value.trim();
    const seatRaw = $("input-seat").value.trim();
    const name = $("input-name").value.trim();
    const errBox = $("login-error");
    errBox.textContent = "";
    errBox.classList.add("hidden");

    if (!className) {
      return showLoginError("請選擇班級（930、931、932 或 936）");
    }
    const seatInt = parseInt(seatRaw, 10);
    if (!seatRaw || isNaN(seatInt) || seatInt < 1 || seatInt > 60) {
      return showLoginError("請輸入正確的座號（1～60 的數字）");
    }
    if (!name || name.length < 2) {
      return showLoginError("請輸入完整姓名");
    }

    const seatNo = String(seatInt).padStart(2, "0");
    const studentKey = QuizStorage.makeStudentKey(className, seatNo);
    const student = { className, seatNo, name, studentKey };

    const startBtn = $("btn-start-quiz");
    startBtn.disabled = true;
    startBtn.textContent = "正在驗證作答資格...";

    try {
      // 1. 先檢查本機是否已有此同學的交卷紀錄
      const localRecord = QuizStorage.getLocalSubmitted(studentKey);
      if (localRecord) {
        session = {
          student: localRecord.student || student,
          phase: "submitted",
          currentIndex: 0,
          answers: localRecord.answers || emptyAnswers(),
          startedAt: localRecord.startedAt || localRecord.submittedAt,
          submittedAt: localRecord.submittedAt,
          gradingResult: localRecord.gradingResult,
          syncStatus: localRecord.syncStatus || "synced",
          syncMessage: "此班級座號已在本機完成過測驗（每人限作答一次），以下為您的成績紀錄。",
        };
        QuizStorage.saveSession(session);
        renderResultScreen();
        showToast("偵測到您已完成測驗，已直接顯示您的成績單", "warn");
        return;
      }

      // 2. 若已設定 Google 試算表，查詢該班工作表是否已交卷或有暫存進度
      const cloud = await QuizStorage.checkStudentCloudStatus(studentKey, className);
      if (cloud.status === "submitted" && cloud.record) {
        session = {
          student: {
            className: cloud.record.className || className,
            seatNo: cloud.record.seatNo || seatNo,
            name: cloud.record.name || name,
            studentKey,
          },
          phase: "submitted",
          currentIndex: 0,
          answers: cloud.record.answers || emptyAnswers(),
          startedAt: cloud.record.startedAt || cloud.record.submittedAt,
          submittedAt: cloud.record.submittedAt,
          gradingResult: cloud.record.gradingResult,
          syncStatus: "synced",
          syncMessage: "老師的 Google 試算表已有您的作答紀錄（每人限作答一次），已為您載入原成績。",
        };
        QuizStorage.saveSession(session);
        QuizStorage.markLocalSubmitted(studentKey, session);
        renderResultScreen();
        showToast("您已完成過本測驗，已載入雲端成績紀錄", "warn");
        return;
      }

      if (cloud.status === "draft" && cloud.draft) {
        session = {
          student,
          phase: "quiz",
          currentIndex: Math.min(QUESTIONS.length - 1, Math.max(0, Number(cloud.draft.currentIndex) || 0)),
          answers: Object.assign(emptyAnswers(), cloud.draft.answers || {}),
          startedAt: cloud.draft.startedAt || new Date().toISOString(),
          submittedAt: null,
          gradingResult: null,
          syncStatus: "pending",
        };
        QuizStorage.saveSession(session);
        renderQuizScreen();
        showToast("已從雲端恢復您之前的作答進度！", "success");
        return;
      }

      // 3. 建立全新作答工作階段
      session = {
        student,
        phase: "quiz",
        currentIndex: 0,
        answers: emptyAnswers(),
        startedAt: new Date().toISOString(),
        submittedAt: null,
        gradingResult: null,
        syncStatus: "pending",
      };
      QuizStorage.saveSession(session);
      QuizStorage.scheduleCloudDraftSync(session);
      renderQuizScreen();
      showToast(`歡迎 ${name} 同學，開始測驗！系統會自動保存您的每一步。`, "success");
    } finally {
      startBtn.disabled = false;
      startBtn.textContent = "開始測驗";
    }
  }

  function showLoginError(msg) {
    const errBox = $("login-error");
    errBox.textContent = msg;
    errBox.classList.remove("hidden");
  }

  // ==================== 作答畫面渲染 ====================

  function renderQuizScreen() {
    switchView("quiz");
    renderQuestionTabs();
    renderCurrentQuestion();
  }

  function renderQuestionTabs() {
    const nav = $("question-tabs");
    nav.innerHTML = "";
    const answeredCount = countAnsweredQuestions(session.answers);
    $("quiz-progress-text").textContent = `已動手編輯：${answeredCount} / ${QUESTIONS.length} 題`;

    QUESTIONS.forEach((q, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const hasBlocks = (session.answers[q.id] || []).length > 0;
      btn.className = `q-tab${idx === session.currentIndex ? " active" : ""}${hasBlocks ? " has-answer" : ""}`;
      btn.innerHTML = `
        <span class="q-tab-num">第 ${q.number} 題</span>
        <span class="q-tab-pts">${q.points}分</span>
        <span class="q-tab-dot" title="${hasBlocks ? "已放積木" : "尚未作答"}"></span>
      `;
      btn.addEventListener("click", () => {
        session.currentIndex = idx;
        QuizStorage.saveSession(session);
        QuizStorage.scheduleCloudDraftSync(session);
        renderQuizScreen();
      });
      nav.appendChild(btn);
    });
  }

  function renderCurrentQuestion() {
    const q = QUESTIONS[session.currentIndex];
    if (!q) return;
    if (!session.answers[q.id]) session.answers[q.id] = [];

    $("q-unit-badge").textContent = q.unit;
    $("q-points-badge").textContent = `配分：${q.points} 分（依完成比例給分）`;
    $("q-title").textContent = `第 ${q.number} 題：${q.title}`;
    $("q-desc").textContent = q.description;
    $("q-hint-text").textContent = q.hint;

    const reqList = $("q-requirements");
    reqList.innerHTML = "";
    q.requirements.forEach((r) => {
      const li = document.createElement("li");
      li.textContent = r;
      reqList.appendChild(li);
    });

    // Q5 專屬輸入測試切換
    const q5Bar = $("q5-input-bar");
    if (q.hasTestInput) {
      q5Bar.classList.remove("hidden");
      $("btn-q5-tri").classList.toggle("active", q5TestInput === 3);
      $("btn-q5-hex").classList.toggle("active", q5TestInput === 6);
    } else {
      q5Bar.classList.add("hidden");
    }

    // 目標示意圖
    const targetCanvas = $("canvas-target");
    TurtleSim.renderTarget(targetCanvas, q, q5TestInput);
    $("target-caption").textContent = q.targetPreview?.caption || "";

    // 模擬預覽區開關
    const simCard = $("sim-preview-card");
    if (CONFIG.ALLOW_PREVIEW_RUN === false) {
      simCard.classList.add("hidden");
    } else {
      simCard.classList.remove("hidden");
    }

    // 渲染拖拉積木區
    renderBlocksAndPreview();

    // 上一題 / 下一題按鈕狀態
    $("btn-prev-q").disabled = session.currentIndex === 0;
    const isLast = session.currentIndex === QUESTIONS.length - 1;
    $("btn-next-q").classList.toggle("hidden", isLast);
    $("btn-open-submit").classList.toggle("is-highlight", isLast);
  }

  function renderBlocksAndPreview() {
    const q = QUESTIONS[session.currentIndex];
    const blocks = session.answers[q.id] || (session.answers[q.id] = []);
    ensurePaletteOrders(session);

    BlockEditor.render({
      paletteEl: $("palette-container"),
      workspaceEl: $("workspace-container"),
      question: q,
      blocks,
      paletteOrder: session.paletteOrders[q.id],
      readOnly: false,
      onChange: () => {
        QuizStorage.saveSession(session);
        QuizStorage.scheduleCloudDraftSync(session);
        showAutosaveTick();
        renderQuestionTabs();
        renderBlocksAndPreview();
      },
    });

    // 更新即時 Colab 程式碼儲存格（含行號與真實 4 格縮排參考線）
    $("python-preview-code").innerHTML = BlockEditor.blocksToColabHtml(q, blocks);

    // 即時更新海龜繪圖模擬畫布
    if (CONFIG.ALLOW_PREVIEW_RUN !== false) {
      runSimulationPreview();
    }
  }

  function runSimulationPreview() {
    const q = QUESTIONS[session.currentIndex];
    const blocks = session.answers[q.id] || [];
    const simCanvas = $("canvas-student");
    const warnBox = $("sim-warnings");

    const res = TurtleSim.runStudentBlocks(simCanvas, q, blocks, q5TestInput);
    if (res.warnings && res.warnings.length > 0) {
      warnBox.textContent = "提醒：" + res.warnings.join("；");
      warnBox.classList.remove("hidden");
    } else {
      warnBox.classList.add("hidden");
    }
  }

  function showAutosaveTick() {
    const elTick = $("autosave-indicator");
    if (!elTick) return;
    elTick.textContent = `✓ 已自動保存（${new Date().toLocaleTimeString("zh-TW", { hour12: false })}）`;
    elTick.classList.add("saved-pulse");
    setTimeout(() => elTick.classList.remove("saved-pulse"), 600);
  }

  // ==================== 交卷確認與計分上傳 ====================

  function openSubmitModal() {
    const listEl = $("submit-check-list");
    listEl.innerHTML = "";
    let emptyCount = 0;

    QUESTIONS.forEach((q) => {
      const count = (session.answers[q.id] || []).length;
      if (count === 0) emptyCount++;
      const li = document.createElement("li");
      li.className = count > 0 ? "check-ok" : "check-empty";
      li.innerHTML = `<span>第 ${q.number} 題：${q.title}</span><strong>${
        count > 0 ? `已放置積木` : "尚未放置積木（0 分）"
      }</strong>`;
      listEl.appendChild(li);
    });

    const warn = $("submit-empty-warning");
    if (emptyCount > 0) {
      warn.textContent = `提醒：還有 ${emptyCount} 題尚未放置任何積木，確定要交卷嗎？`;
      warn.classList.remove("hidden");
    } else {
      warn.classList.add("hidden");
    }

    $("modal-submit").classList.remove("hidden");
  }

  async function confirmFinalSubmit() {
    const confirmBtn = $("btn-confirm-submit");
    confirmBtn.disabled = true;
    confirmBtn.textContent = "正在計分並傳送成績...";

    // 1. 依完成比例進行評分
    const gradingResult = QuizGrader.gradeAll(QUESTIONS, session.answers);
    session.phase = "submitted";
    session.submittedAt = new Date().toISOString();
    session.gradingResult = gradingResult;
    session.syncStatus = "syncing";
    session.syncMessage = "正在將成績傳送到老師的 Google 試算表...";

    // 立即寫入本機鎖定（防止在傳送途中關閉網頁繞過）
    QuizStorage.saveSession(session);
    QuizStorage.markLocalSubmitted(session.student.studentKey, {
      student: session.student,
      submittedAt: session.submittedAt,
      startedAt: session.startedAt,
      gradingResult: session.gradingResult,
      answers: session.answers,
      syncStatus: "syncing",
    });

    $("modal-submit").classList.add("hidden");
    confirmBtn.disabled = false;
    confirmBtn.textContent = "確定交卷並送出成績";

    renderResultScreen();

    // 2. 傳送至老師的 Google 試算表
    await syncScoreToCloud();
  }

  async function syncScoreToCloud() {
    const statusBox = $("cloud-sync-box");
    const retryBtn = $("btn-retry-sync");
    statusBox.className = "sync-box sync-loading";
    statusBox.textContent = "⏳ 正在傳送成績至老師的 Google 試算表...";
    retryBtn.classList.add("hidden");

    const res = await QuizStorage.submitToGoogleSheet(session);
    if (res.ok) {
      session.syncStatus = "synced";
      session.syncMessage = res.message;
      // 若伺服器回傳原先已繳交的紀錄，以原始紀錄為準
      if (res.alreadySubmitted && res.record && res.record.gradingResult) {
        session.gradingResult = res.record.gradingResult;
        session.submittedAt = res.record.submittedAt || session.submittedAt;
      }
      QuizStorage.saveSession(session);
      QuizStorage.markLocalSubmitted(session.student.studentKey, session);
      renderResultScreen();
      showToast(res.message, "success");
    } else if (res.notConfigured) {
      session.syncStatus = "not_configured";
      session.syncMessage = res.message;
      QuizStorage.saveSession(session);
      updateSyncBoxUI();
    } else {
      session.syncStatus = "failed";
      session.syncMessage = res.message;
      QuizStorage.saveSession(session);
      updateSyncBoxUI();
      showToast("傳送至試算表失敗，請點「重新傳送成績」", "error");
    }
  }

  function updateSyncBoxUI() {
    const statusBox = $("cloud-sync-box");
    const retryBtn = $("btn-retry-sync");
    if (!statusBox || !session) return;

    if (session.syncStatus === "synced") {
      statusBox.className = "sync-box sync-ok";
      statusBox.textContent = "✅ " + (session.syncMessage || "成績已成功傳送到老師的 Google 試算表！");
      retryBtn.classList.add("hidden");
    } else if (session.syncStatus === "not_configured") {
      statusBox.className = "sync-box sync-warn";
      statusBox.textContent =
        "⚠️ 尚未設定 Google 試算表網址（請老師於 config.js 或右上角「教師管理」填入 Apps Script 網址）。您的成績已安全保存於本機。";
      retryBtn.classList.remove("hidden");
    } else if (session.syncStatus === "failed") {
      statusBox.className = "sync-box sync-err";
      statusBox.textContent = "❌ " + (session.syncMessage || "成績傳送失敗，請確認網路連線後重試。");
      retryBtn.classList.remove("hidden");
    } else {
      statusBox.className = "sync-box sync-loading";
      statusBox.textContent = "⏳ 正在傳送成績...";
      retryBtn.classList.add("hidden");
    }
  }

  // ==================== 成績單畫面 ====================

  function renderResultScreen() {
    switchView("result");
    const s = session.student;
    const gr = session.gradingResult;

    $("res-student-info").textContent = `${s.className} 班　${s.seatNo} 號　${s.name}`;
    $("res-submit-time").textContent = `繳交時間：${formatDateTime(session.submittedAt)}`;
    $("res-total-score").textContent = gr.totalScore;
    $("res-max-score").textContent = `/ ${gr.maxTotal} 分`;
    $("res-percent-bar").style.width = `${gr.percentage}%`;
    $("res-percent-text").textContent = `整體完成度 ${gr.percentage}%`;

    updateSyncBoxUI();

    const container = $("result-details-container");
    container.innerHTML = "";

    if (CONFIG.SHOW_DETAIL_AFTER_SUBMIT === false) {
      container.innerHTML = `<p class="muted-note">成績已送出，詳細得分由老師統一公布。</p>`;
      return;
    }

    gr.details.forEach((d) => {
      const card = document.createElement("div");
      card.className = "result-q-card";

      const badgeClass = d.score >= d.maxScore ? "score-full" : d.score > 0 ? "score-part" : "score-zero";

      let checksHtml = "";
      (d.checks || []).forEach((c) => {
        const icon = c.earned < 0 ? "−" : c.status === "full" ? "✓" : c.status === "partial" ? "△" : "✗";
        const cls = c.earned < 0 ? "chk-deduct" : `chk-${c.status}`;
        const ptsText = c.max > 0 ? `${c.earned} / ${c.max} 分` : `${c.earned} 分`;
        checksHtml += `
          <div class="check-row ${cls}">
            <span class="chk-icon">${icon}</span>
            <div class="chk-body">
              <div class="chk-label">${escapeHtml(c.label)}</div>
              <div class="chk-detail">${escapeHtml(c.detail)}</div>
            </div>
            <span class="chk-pts">${ptsText}</span>
          </div>
        `;
      });

      card.innerHTML = `
        <div class="result-q-header">
          <div>
            <span class="result-q-num">第 ${d.number} 題</span>
            <strong>${escapeHtml(d.title)}</strong>
          </div>
          <span class="result-score-pill ${badgeClass}">${d.score} / ${d.maxScore} 分（${d.percentage}%）</span>
        </div>
        <div class="result-checks">${checksHtml}</div>
        <details class="result-code-toggle">
          <summary>檢視您組裝的 Python 程式碼</summary>
          <pre class="result-code-pre">${escapeHtml(d.code || "")}</pre>
        </details>
      `;
      container.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ==================== 教師管理視窗（需輸入密碼） ====================

  function openTeacherModal() {
    $("teacher-pin-input").value = "";
    $("teacher-pin-error").classList.add("hidden");
    $("teacher-auth-step").classList.remove("hidden");
    $("teacher-panel-step").classList.add("hidden");
    $("modal-teacher").classList.remove("hidden");
    setTimeout(() => $("teacher-pin-input").focus(), 50);
  }

  function verifyTeacherPin() {
    const pin = $("teacher-pin-input").value.trim();
    const expected = String(CONFIG.TEACHER_PIN || "2026");
    if (pin !== expected) {
      $("teacher-pin-error").textContent = "管理密碼錯誤";
      $("teacher-pin-error").classList.remove("hidden");
      return;
    }
    $("teacher-auth-step").classList.add("hidden");
    $("teacher-panel-step").classList.remove("hidden");
    $("teacher-gas-url").value = QuizStorage.getScriptUrl();
    $("teacher-test-result").textContent = "";
  }

  async function handleTestCloud() {
    const url = $("teacher-gas-url").value.trim();
    QuizStorage.setScriptUrlOverride(url);
    const out = $("teacher-test-result");
    out.textContent = "⏳ 測試連線中...";
    const res = await QuizStorage.pingCloud();
    out.textContent = res.ok ? `✅ ${res.message}` : `❌ ${res.message}`;
  }

  function handleSaveGasUrl() {
    const url = $("teacher-gas-url").value.trim();
    QuizStorage.setScriptUrlOverride(url);
    showToast("已儲存此瀏覽器的試算表網址（正式部署請同步貼入 js/config.js）", "success");
    if (session && session.phase === "submitted" && session.syncStatus !== "synced") {
      updateSyncBoxUI();
    }
  }

  function handleResetForNextClass() {
    if (!confirm("確定要清除本機目前學生的畫面，切換回登入頁給下一班學生使用嗎？\n（已上傳至 Google 試算表的成績不會受影響）")) {
      return;
    }
    QuizStorage.clearActiveSessionOnly();
    session = null;
    $("input-class").value = "";
    $("input-seat").value = "";
    $("input-name").value = "";
    $("modal-teacher").classList.add("hidden");
    switchView("login");
    showToast("已重置本機畫面，可供下一位學生登入測驗", "info");
  }

  function handleClearAllLocalForTest() {
    if (!confirm("【教師測試專用】確定要清除本機所有作答與交卷紀錄嗎？（包含本機防重複鎖定）")) {
      return;
    }
    QuizStorage.clearAllLocalData();
    session = null;
    $("input-class").value = "";
    $("input-seat").value = "";
    $("input-name").value = "";
    $("modal-teacher").classList.add("hidden");
    switchView("login");
    showToast("已清除所有本機測驗紀錄", "warn");
  }

  function handleDownloadCsv() {
    const csv = QuizStorage.exportLocalCsv();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `國三海龜繪圖測驗_本機備份_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ==================== 初始化與事件綁定 ====================

  function init() {
    // 套用設定文字
    if (CONFIG.QUIZ_TITLE) {
      document.title = CONFIG.QUIZ_TITLE;
      $("app-title").textContent = CONFIG.QUIZ_TITLE;
    }
    if (CONFIG.QUIZ_SUBTITLE) {
      $("login-subtitle").textContent = CONFIG.QUIZ_SUBTITLE;
    }
    // 動態載入 config.js 中的班級下拉選單
    if (Array.isArray(CONFIG.CLASSES) && CONFIG.CLASSES.length > 0) {
      const sel = $("input-class");
      sel.innerHTML = `<option value="">請選擇班級</option>`;
      CONFIG.CLASSES.forEach((cls) => {
        const opt = document.createElement("option");
        opt.value = cls;
        opt.textContent = `${cls} 班`;
        sel.appendChild(opt);
      });
    }

    // 綁定事件
    $("login-form").addEventListener("submit", handleLoginSubmit);

    $("btn-prev-q").addEventListener("click", () => {
      if (session.currentIndex > 0) {
        session.currentIndex--;
        QuizStorage.saveSession(session);
        renderQuizScreen();
      }
    });

    $("btn-next-q").addEventListener("click", () => {
      if (session.currentIndex < QUESTIONS.length - 1) {
        session.currentIndex++;
        QuizStorage.saveSession(session);
        renderQuizScreen();
      }
    });

    $("btn-clear-q").addEventListener("click", () => {
      const q = QUESTIONS[session.currentIndex];
      if (!session.answers[q.id] || session.answers[q.id].length === 0) return;
      if (confirm(`確定要清空「第 ${q.number} 題」目前放置的所有積木嗎？`)) {
        session.answers[q.id] = [];
        QuizStorage.saveSession(session);
        QuizStorage.scheduleCloudDraftSync(session);
        renderQuestionTabs();
        renderBlocksAndPreview();
      }
    });

    $("btn-q5-tri").addEventListener("click", () => {
      q5TestInput = 3;
      renderCurrentQuestion();
    });
    $("btn-q5-hex").addEventListener("click", () => {
      q5TestInput = 6;
      renderCurrentQuestion();
    });

    $("btn-open-submit").addEventListener("click", openSubmitModal);
    $("btn-cancel-submit").addEventListener("click", () => $("modal-submit").classList.add("hidden"));
    $("btn-confirm-submit").addEventListener("click", confirmFinalSubmit);

    $("btn-retry-sync").addEventListener("click", syncScoreToCloud);

    // 教師管理
    $("btn-teacher-admin").addEventListener("click", openTeacherModal);
    $("btn-close-teacher").addEventListener("click", () => $("modal-teacher").classList.add("hidden"));
    $("btn-verify-pin").addEventListener("click", verifyTeacherPin);
    $("teacher-pin-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") verifyTeacherPin();
    });
    $("btn-save-gas").addEventListener("click", handleSaveGasUrl);
    $("btn-test-gas").addEventListener("click", handleTestCloud);
    $("btn-reset-next-class").addEventListener("click", handleResetForNextClass);
    $("btn-clear-all-local").addEventListener("click", handleClearAllLocalForTest);
    $("btn-download-csv").addEventListener("click", handleDownloadCsv);

    // 頁面關閉或背景化時確保寫入最新狀態
    window.addEventListener("beforeunload", () => {
      if (session) QuizStorage.saveSession(session);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && session) {
        QuizStorage.saveSession(session);
      }
    });

    // ★ 核心功能：重新開啟網頁時自動恢復「目前的畫面」
    const saved = QuizStorage.loadSession();
    if (saved && saved.student) {
      session = saved;
      if (session.phase === "submitted" && session.gradingResult) {
        renderResultScreen();
        showToast("已回到您的測驗完成畫面（每人限作答一次）", "info");
      } else {
        session.phase = "quiz";
        session.answers = Object.assign(emptyAnswers(), session.answers || {});
        session.currentIndex = Math.min(QUESTIONS.length - 1, Math.max(0, Number(session.currentIndex) || 0));
        renderQuizScreen();
        showToast(`歡迎回來，${session.student.name}！已自動恢復您第 ${session.currentIndex + 1} 題的作答進度。`, "success");
      }
    } else {
      switchView("login");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
