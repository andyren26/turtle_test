/**
 * 國三資訊科技《2-3 海龜繪圖（Google Colab 版）》線上積木測驗 — 教師設定檔
 * ============================================================
 * 請依照《設定與部署說明.md》部署 Google Apps Script 後，
 * 將產生的「網頁應用程式網址」貼到下方 GOOGLE_SCRIPT_URL 中。
 */
window.QUIZ_CONFIG = {
  // 測驗標題與副標題
  QUIZ_TITLE: "國三資訊科技｜2-3 海龜繪圖（Colab 版）拖拉積木線上測驗",
  QUIZ_SUBTITLE: "使用 Google Colab（ColabTurtle）語法｜共 5 題，每題 20 分（滿分 100 分），依完成比例給分",

  // ★ 請貼上您的 Google Apps Script 網頁應用程式網址（結尾為 /exec）
  // 例如："https://script.google.com/macros/s/AKfycbxxxxxxxxxxxxxxxx/exec"
  // 若留空 ""，測驗仍可正常作答與本機保存，但不會上傳至 Google 試算表。
  GOOGLE_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbwIPCRPHA4tiEQzLnJ0FESJcv1Q-YMxFO2e41i1nI77soDKOXBxItfK65ZskOvnuYqH0g/exec",

  // 測驗版本代碼（已更新為 Colab 版，與舊版作答紀錄區隔）
  QUIZ_VERSION: "turtle-colab-quiz-2026-v1",

  // 教師管理密碼（用於電腦教室「換下一班學生重置本機狀態」、測試試算表連線、匯出備份）
  TEACHER_PIN: "7932",

  // 是否允許學生在測驗中即時看到 Colab 海龜畫布模擬效果
  ALLOW_PREVIEW_RUN: true,

  // 交卷後是否顯示各題詳細得分檢核點（讓學生了解依比例給分的細項）
  SHOW_DETAIL_AFTER_SUBMIT: true,

  // 是否啟用雲端作答暫存（需要已設定 GOOGLE_SCRIPT_URL；開啟後學生換電腦輸入相同班級座號也能接續作答）
  ENABLE_CLOUD_DRAFT_SYNC: true,

  // 班級清單（送出成績後將自動寫入 Google 試算表中對應班級名稱的工作表）
  CLASSES: ["930", "931", "932", "936"],
};
