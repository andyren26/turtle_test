/**
 * 本機自動保存（localStorage）與 Google 試算表（Apps Script）雲端同步模組
 * 確保：
 * 1. 關閉網頁重開後回到「目前的畫面」（作答中恢復進度；已交卷停在成績單）
 * 2. 一人限作答一次（本機紀錄 + 試算表伺服器雙重驗證）
 */
window.QuizStorage = (function () {
  function getVersion() {
    return (window.QUIZ_CONFIG && window.QUIZ_CONFIG.QUIZ_VERSION) || "turtle-quiz-v1";
  }

  function sessionKey() {
    return `turtle_quiz_session__${getVersion()}`;
  }

  function registryKey() {
    return `turtle_quiz_submitted__${getVersion()}`;
  }

  function scriptOverrideKey() {
    return "turtle_quiz_gas_url_override";
  }

  function getScriptUrl() {
    const override = localStorage.getItem(scriptOverrideKey());
    if (override && override.trim()) return override.trim();
    return ((window.QUIZ_CONFIG && window.QUIZ_CONFIG.GOOGLE_SCRIPT_URL) || "").trim();
  }

  function setScriptUrlOverride(url) {
    const trimmed = (url || "").trim();
    if (trimmed) {
      localStorage.setItem(scriptOverrideKey(), trimmed);
    } else {
      localStorage.removeItem(scriptOverrideKey());
    }
  }

  function makeStudentKey(className, seatNo) {
    const cls = String(className || "").trim().toUpperCase();
    const num = String(parseInt(seatNo, 10) || String(seatNo || "").trim()).padStart(2, "0");
    return `${cls}_${num}`;
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(sessionKey());
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      console.error("Failed to parse saved session:", e);
      return null;
    }
  }

  function saveSession(session) {
    try {
      session.updatedAt = new Date().toISOString();
      localStorage.setItem(sessionKey(), JSON.stringify(session));
      return true;
    } catch (e) {
      console.error("Failed to save session:", e);
      return false;
    }
  }

  function clearActiveSessionOnly() {
    localStorage.removeItem(sessionKey());
  }

  function loadLocalRegistry() {
    try {
      const raw = localStorage.getItem(registryKey());
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function markLocalSubmitted(studentKey, record) {
    try {
      const reg = loadLocalRegistry();
      reg[studentKey] = record;
      localStorage.setItem(registryKey(), JSON.stringify(reg));
    } catch (e) {
      console.error("Failed to save local registry:", e);
    }
  }

  function getLocalSubmitted(studentKey) {
    const reg = loadLocalRegistry();
    return reg[studentKey] || null;
  }

  function clearAllLocalData() {
    localStorage.removeItem(sessionKey());
    localStorage.removeItem(registryKey());
  }

  // ==================== Google Apps Script 雲端溝通 ====================

  async function pingCloud() {
    const url = getScriptUrl();
    if (!url) return { ok: false, message: "尚未設定 GOOGLE_SCRIPT_URL" };
    try {
      const sep = url.includes("?") ? "&" : "?";
      const resp = await fetch(`${url}${sep}action=ping&t=${Date.now()}`, {
        method: "GET",
        redirect: "follow",
      });
      const data = await resp.json();
      return { ok: !!data.ok, message: data.message || "連線成功", data };
    } catch (err) {
      return { ok: false, message: "連線失敗：" + err.message };
    }
  }

  /**
   * 登入時向 Google 試算表查詢：
   * - 是否已經交卷（防止換電腦或清瀏覽器重複測驗）
   * - 是否有雲端暫存進度（支援換電腦接續作答）
   */
  async function checkStudentCloudStatus(studentKey, className) {
    const url = getScriptUrl();
    if (!url) return { configured: false, status: "new" };
    try {
      const sep = url.includes("?") ? "&" : "?";
      const qs = new URLSearchParams({
        action: "check",
        studentKey,
        className: className || "",
        version: getVersion(),
        t: String(Date.now()),
      });
      const resp = await fetch(`${url}${sep}${qs.toString()}`, {
        method: "GET",
        redirect: "follow",
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      return { configured: true, ...data };
    } catch (err) {
      console.warn("Cloud check failed:", err);
      return { configured: true, status: "error", error: err.message };
    }
  }

  /**
   * 背景同步作答中草稿（選用，防換電腦遺失進度）
   */
  let draftTimer = null;
  function scheduleCloudDraftSync(session) {
    const url = getScriptUrl();
    if (!url) return;
    if (window.QUIZ_CONFIG && window.QUIZ_CONFIG.ENABLE_CLOUD_DRAFT_SYNC === false) return;
    if (!session || session.phase !== "quiz") return;

    clearTimeout(draftTimer);
    draftTimer = setTimeout(async () => {
      try {
        await fetch(url, {
          method: "POST",
          redirect: "follow",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "save_draft",
            version: getVersion(),
            studentKey: session.student.studentKey,
            className: session.student.className,
            seatNo: session.student.seatNo,
            name: session.student.name,
            currentIndex: session.currentIndex,
            answers: session.answers,
            startedAt: session.startedAt,
          }),
        });
      } catch (err) {
        // 草稿同步失敗不干擾作答，本機 localStorage 已完整保存
        console.warn("Draft sync skipped:", err.message);
      }
    }, 2200);
  }

  /**
   * 正式交卷並寫入老師的 Google 試算表
   * 使用 text/plain;charset=utf-8 以符合 CORS Simple Request，免除 OPTIONS preflight 失敗問題
   */
  async function submitToGoogleSheet(session) {
    const url = getScriptUrl();
    if (!url) {
      return {
        ok: false,
        notConfigured: true,
        message: "尚未設定 Google 試算表網址（成績已安全保存在本機）",
      };
    }

    const res = session.gradingResult;
    const payload = {
      action: "submit",
      version: getVersion(),
      submittedAt: session.submittedAt,
      startedAt: session.startedAt,
      studentKey: session.student.studentKey,
      className: session.student.className,
      seatNo: session.student.seatNo,
      name: session.student.name,
      totalScore: res.totalScore,
      maxTotal: res.maxTotal,
      percentage: res.percentage,
      questionScores: res.details.map((d) => d.score),
      summary: res.details.map((d) => `Q${d.number}:${d.score}/${d.maxScore}(${d.percentage}%)`).join(" | "),
      codes: res.details.map((d) => d.code),
      gradingResult: res,
      answers: session.answers,
    };

    try {
      const resp = await fetch(url, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (data.ok) {
        const targetTab = data.sheetName || session.student.className;
        return {
          ok: true,
          alreadySubmitted: !!data.alreadySubmitted,
          sheetName: targetTab,
          record: data.record || null,
          message: data.alreadySubmitted
            ? `試算表「${targetTab}」工作表已有您的繳交紀錄，已載入原始成績`
            : `成績已成功傳送到老師的 Google 試算表「${targetTab}」工作表！`,
        };
      }
      return { ok: false, message: data.message || "試算表回傳錯誤" };
    } catch (err) {
      return {
        ok: false,
        message: "傳送失敗，請檢查網路後按「重新傳送成績」：" + err.message,
      };
    }
  }

  /**
   * 匯出本機成績紀錄為 CSV（教師備用）
   */
  function exportLocalCsv() {
    const reg = loadLocalRegistry();
    const active = loadSession();
    const rows = Object.values(reg);
    if (active && active.phase === "submitted" && !reg[active.student.studentKey]) {
      rows.push({
        student: active.student,
        submittedAt: active.submittedAt,
        gradingResult: active.gradingResult,
      });
    }
    const header = ["繳交時間", "班級", "座號", "姓名", "總分", "第1題", "第2題", "第3題", "第4題", "第5題"];
    const lines = [header.join(",")];
    rows.forEach((r) => {
      const st = r.student || {};
      const gr = r.gradingResult || { totalScore: 0, details: [] };
      const qs = [0, 1, 2, 3, 4].map((i) => (gr.details[i] ? gr.details[i].score : ""));
      const cols = [
        r.submittedAt || "",
        st.className || "",
        st.seatNo || "",
        st.name || "",
        gr.totalScore ?? "",
        ...qs,
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
      lines.push(cols.join(","));
    });
    return "\uFEFF" + lines.join("\r\n");
  }

  return {
    getScriptUrl,
    setScriptUrlOverride,
    makeStudentKey,
    loadSession,
    saveSession,
    clearActiveSessionOnly,
    clearAllLocalData,
    markLocalSubmitted,
    getLocalSubmitted,
    pingCloud,
    checkStudentCloudStatus,
    scheduleCloudDraftSync,
    submitToGoogleSheet,
    exportLocalCsv,
  };
})();
