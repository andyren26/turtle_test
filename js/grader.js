/**
 * Google Colab（ColabTurtle 版）依完成比例給分評分引擎
 * 每題 20 分，總分 100 分；各檢核點獨立給分，不會因單一錯誤而整題 0 分
 */
window.QuizGrader = (function () {
  function round1(val) {
    return Math.round(val * 10) / 10;
  }

  function makeCheck(label, earned, max, detail) {
    const e = round1(Math.max(0, Math.min(max, earned)));
    const status = e >= max - 0.01 ? "full" : e > 0 ? "partial" : "none";
    return { label, earned: e, max, status, detail };
  }

  function flatten(list) {
    const out = [];
    for (const b of list || []) {
      out.push(b);
      if (b.children) out.push(...flatten(b.children));
      if (b.elseChildren) out.push(...flatten(b.elseChildren));
    }
    return out;
  }

  // ==================== 第 1 題（20 分）：Colab 初始化與基本移動 ====================
  function gradeQ1(blocks) {
    const list = blocks || [];
    const checks = [];

    const idxPip = list.findIndex((b) => b.type === "pip_install");
    const idxImport = list.findIndex((b) => b.type === "import_colab");
    const idxInit = list.findIndex((b) => b.type === "init_turtle");
    const idxShape = list.findIndex((b) => b.type === "shape");
    const idxFwd = list.findIndex((b) => b.type === "forward");
    const idxRight = list.findIndex((b) => b.type === "right");
    const idxLeft = list.findIndex((b) => b.type === "left");

    // 1. !pip3 install ColabTurtle (3)
    if (idxPip === 0) {
      checks.push(makeCheck("安裝套件 !pip3 install ColabTurtle", 3, 3, "正確置於程式第 1 行"));
    } else if (idxPip > 0) {
      checks.push(makeCheck("安裝套件 !pip3 install ColabTurtle", 2, 3, "有安裝套件，但應放在最前面"));
    } else {
      checks.push(makeCheck("安裝套件 !pip3 install ColabTurtle", 0, 3, "缺少 !pip3 install ColabTurtle"));
    }

    // 2. import ColabTurtle.Turtle as john (3)
    if (idxImport !== -1 && (idxPip === -1 || idxImport > idxPip)) {
      checks.push(makeCheck("引用模組 import ColabTurtle.Turtle as john", 3, 3, "順序與語法皆正確"));
    } else if (idxImport !== -1) {
      checks.push(makeCheck("引用模組 import ColabTurtle.Turtle as john", 2, 3, "有引用模組，但應放在安裝套件之後"));
    } else {
      checks.push(makeCheck("引用模組 import ColabTurtle.Turtle as john", 0, 3, "缺少 import ColabTurtle.Turtle as john"));
    }

    // 3. john.initializeTurtle() (3)
    if (idxInit !== -1 && (idxImport === -1 || idxInit > idxImport)) {
      checks.push(makeCheck("產生 Colab 畫布 john.initializeTurtle()", 3, 3, "順序與語法皆正確"));
    } else if (idxInit !== -1) {
      checks.push(makeCheck("產生 Colab 畫布 john.initializeTurtle()", 2, 3, "有產生畫布，但應放在引用模組之後"));
    } else {
      checks.push(makeCheck("產生 Colab 畫布 john.initializeTurtle()", 0, 3, "缺少 john.initializeTurtle()"));
    }

    // 4. john.shape('turtle') (3)
    if (idxShape !== -1) {
      const val = list[idxShape].params?.shape;
      const afterInit = idxInit !== -1 && idxShape > idxInit;
      if (val === "'turtle'" && afterInit) {
        checks.push(makeCheck("設定海龜外型為 'turtle'", 3, 3, "外型與順序皆正確"));
      } else if (val === "'turtle'") {
        checks.push(makeCheck("設定海龜外型為 'turtle'", 2, 3, "外型正確，但須放在 initializeTurtle() 之後"));
      } else if (afterInit) {
        checks.push(makeCheck("設定海龜外型為 'turtle'", 1.5, 3, `有使用 shape()，但選到 ${val}`));
      } else {
        checks.push(makeCheck("設定海龜外型為 'turtle'", 1, 3, "有使用 shape()，但外型與順序需調整"));
      }
    } else {
      checks.push(makeCheck("設定海龜外型為 'turtle'", 0, 3, "缺少 john.shape('turtle')"));
    }

    // 5. john.forward(100) (4)
    if (idxFwd !== -1) {
      const dist = String(list[idxFwd].params?.dist);
      const afterInit = idxInit !== -1 && idxFwd > idxInit;
      if (dist === "100" && afterInit) {
        checks.push(makeCheck("往前走 100 個單位", 4, 4, "距離 100 與順序皆正確"));
      } else if (dist === "100") {
        checks.push(makeCheck("往前走 100 個單位", 2.5, 4, "距離正確，但須放在 initializeTurtle() 之後"));
      } else if (afterInit) {
        checks.push(makeCheck("往前走 100 個單位", 2, 4, `有使用 forward()，但距離為 ${dist}`));
      } else {
        checks.push(makeCheck("往前走 100 個單位", 1, 4, "有使用 forward()，但距離與順序需調整"));
      }
    } else {
      checks.push(makeCheck("往前走 100 個單位", 0, 4, "缺少 john.forward(100)"));
    }

    // 6. john.right(90) (4)
    if (idxRight !== -1) {
      const angle = String(list[idxRight].params?.angle);
      const goodOrder = idxInit !== -1 && idxRight > idxInit && (idxFwd === -1 || idxRight > idxFwd);
      if (angle === "90" && goodOrder) {
        checks.push(makeCheck("原地右轉 90 度", 4, 4, "角度 90 與順序皆正確"));
      } else if (angle === "90") {
        checks.push(makeCheck("原地右轉 90 度", 2.5, 4, "角度 90 正確，但應放在往前走之後"));
      } else if (goodOrder) {
        checks.push(makeCheck("原地右轉 90 度", 2, 4, `有使用 right()，但角度為 ${angle}`));
      } else {
        checks.push(makeCheck("原地右轉 90 度", 1, 4, "有使用 right()，但角度與順序需調整"));
      }
    } else if (idxLeft !== -1) {
      checks.push(makeCheck("原地右轉 90 度", 1.5, 4, "使用了左轉 left()，題目要求為右轉 right(90)"));
    } else {
      checks.push(makeCheck("原地右轉 90 度", 0, 4, "缺少 john.right(90)"));
    }

    let raw = checks.reduce((s, c) => s + c.earned, 0);
    if (idxRight !== -1 && idxLeft !== -1) {
      raw = Math.max(0, raw - 1);
      checks.push(makeCheck("無多餘干擾積木", -1, 0, "程式中多放了不需要的 left() 積木（扣 1 分）"));
    }

    return { score: round1(Math.min(20, raw)), maxScore: 20, checks };
  }

  // ==================== 第 2 題（20 分）：Colab 提筆定位與下筆繪線 ====================
  function gradeQ2(blocks) {
    const list = blocks || [];
    const checks = [];

    const idxGoto = list.findIndex((b) => b.type === "goto");
    const penupIndices = list.map((b, i) => (b.type === "penup" ? i : -1)).filter((i) => i !== -1);
    const pendownIndices = list.map((b, i) => (b.type === "pendown" ? i : -1)).filter((i) => i !== -1);
    const fwdIndices = list.map((b, i) => (b.type === "forward" ? i : -1)).filter((i) => i !== -1);
    const hasRight = list.some((b) => b.type === "right");

    const firstPenup = penupIndices.length > 0 ? penupIndices[0] : -1;
    const firstPendown = pendownIndices.length > 0 ? pendownIndices[0] : -1;

    // 1. 定位前先提筆 (4)
    if (firstPenup !== -1 && (idxGoto === -1 || firstPenup < idxGoto)) {
      checks.push(makeCheck("定位前先提筆 penup()", 4, 4, "正確在定位前先提筆"));
    } else if (firstPenup !== -1) {
      checks.push(makeCheck("定位前先提筆 penup()", 2, 4, "有使用 penup()，但未放在 goto() 之前"));
    } else {
      checks.push(makeCheck("定位前先提筆 penup()", 0, 4, "缺少定位前的 john.penup()"));
    }

    // 2. goto(150, 250) (4)
    if (idxGoto !== -1) {
      const coords = String(list[idxGoto].params?.coords);
      if (coords === "150, 250") {
        checks.push(makeCheck("定位到 Colab 座標 (150, 250)", 4, 4, "座標 (150, 250) 正確"));
      } else {
        checks.push(makeCheck("定位到 Colab 座標 (150, 250)", 2, 4, `有使用 goto()，但座標選為 (${coords})`));
      }
    } else {
      checks.push(makeCheck("定位到 Colab 座標 (150, 250)", 0, 4, "缺少 john.goto(150, 250)"));
    }

    // 3. 定位後下筆 pendown() (3)
    if (firstPendown !== -1 && (idxGoto === -1 || firstPendown > idxGoto)) {
      checks.push(makeCheck("定位後下筆 pendown()", 3, 3, "正確於定位後執行下筆"));
    } else if (firstPendown !== -1) {
      checks.push(makeCheck("定位後下筆 pendown()", 1.5, 3, "有使用 pendown()，但順序應在 goto() 之後"));
    } else {
      checks.push(makeCheck("定位後下筆 pendown()", 0, 3, "缺少 john.pendown()"));
    }

    // 4. 下筆後往前畫 120 (4)
    const firstFwd = fwdIndices.length > 0 ? fwdIndices[0] : -1;
    if (firstFwd !== -1) {
      const dist = String(list[firstFwd].params?.dist);
      const afterDown = firstPendown !== -1 && firstFwd > firstPendown;
      if (dist === "120" && afterDown) {
        checks.push(makeCheck("下筆後往前畫 120 單位", 4, 4, "長度 120 與下筆順序皆正確"));
      } else if (dist === "120") {
        checks.push(makeCheck("下筆後往前畫 120 單位", 2.5, 4, "長度 120 正確，但應放在 pendown() 之後"));
      } else if (afterDown) {
        checks.push(makeCheck("下筆後往前畫 120 單位", 2, 4, `有畫線移動，但距離為 ${dist}`));
      } else {
        checks.push(makeCheck("下筆後往前畫 120 單位", 1, 4, "有使用 forward()，但距離與順序需修正"));
      }
    } else {
      checks.push(makeCheck("下筆後往前畫 120 單位", 0, 4, "缺少畫線的 john.forward(120)"));
    }

    // 5. 畫完後再次提筆 (2.5)
    const secondPenup = penupIndices.find((i) => firstFwd !== -1 && i > firstFwd);
    const anyPenupAfterDown = penupIndices.find((i) => firstPendown !== -1 && i > firstPendown);
    if (secondPenup !== undefined) {
      checks.push(makeCheck("畫完線後再次提筆", 2.5, 2.5, "正確在畫完線後再次執行 penup()"));
    } else if (anyPenupAfterDown !== undefined) {
      checks.push(makeCheck("畫完線後再次提筆", 1.5, 2.5, "有第二次提筆，但順序需放在 forward(120) 之後"));
    } else {
      checks.push(makeCheck("畫完線後再次提筆", 0, 2.5, "缺少畫完線後的第二次 john.penup()"));
    }

    // 6. 最後提筆往前移動 80 (2.5)
    const secondFwd = fwdIndices.length >= 2 ? fwdIndices[1] : -1;
    if (secondFwd !== -1) {
      const dist2 = String(list[secondFwd].params?.dist);
      const afterPenup2 = secondPenup !== undefined && secondFwd > secondPenup;
      if (dist2 === "80" && afterPenup2) {
        checks.push(makeCheck("最後提筆往前移動 80", 2.5, 2.5, "距離 80 與提筆後移動皆正確"));
      } else if (dist2 === "80") {
        checks.push(makeCheck("最後提筆往前移動 80", 1.5, 2.5, "距離 80 正確，但須在第二次提筆之後"));
      } else if (afterPenup2) {
        checks.push(makeCheck("最後提筆往前移動 80", 1.5, 2.5, `有提筆後移動，但距離為 ${dist2}`));
      } else {
        checks.push(makeCheck("最後提筆往前移動 80", 1, 2.5, "有第二段移動，但距離與提筆順序需調整"));
      }
    } else {
      checks.push(makeCheck("最後提筆往前移動 80", 0, 2.5, "缺少最後的 john.forward(80)"));
    }

    let raw = checks.reduce((s, c) => s + c.earned, 0);
    if (hasRight) {
      raw = Math.max(0, raw - 1);
      checks.push(makeCheck("無多餘干擾積木", -1, 0, "本題前置已朝右，不需要額外 right()（扣 1 分）"));
    }
    return { score: round1(Math.min(20, raw)), maxScore: 20, checks };
  }

  // ==================== 第 3 題（20 分）：Colab initializeTurtle + for 迴圈正五邊形 ====================
  function gradeQ3(blocks) {
    const list = blocks || [];
    const checks = [];

    const initTopIdx = list.findIndex((b) => b.type === "init_turtle");
    const loopIdx = list.findIndex((b) => b.type === "for_loop");
    const loopBlk = loopIdx !== -1 ? list[loopIdx] : null;
    const body = loopBlk ? loopBlk.children || [] : [];
    const allBlocks = flatten(list);
    const initInBody = body.some((b) => b.type === "init_turtle");

    // 1. 迴圈外最上方呼叫 john.initializeTurtle() (3)
    if (initTopIdx !== -1 && (loopIdx === -1 || initTopIdx < loopIdx)) {
      checks.push(makeCheck("迴圈前產生 Colab 畫布 initializeTurtle()", 3, 3, "正確置於迴圈外最上方"));
    } else if (initTopIdx !== -1) {
      checks.push(makeCheck("迴圈前產生 Colab 畫布 initializeTurtle()", 1.5, 3, "放在迴圈外，但應移至迴圈開始前"));
    } else if (initInBody) {
      checks.push(makeCheck("迴圈前產生 Colab 畫布 initializeTurtle()", 1, 3, "不小心放進迴圈內，會重複清空畫布"));
    } else {
      checks.push(makeCheck("迴圈前產生 Colab 畫布 initializeTurtle()", 0, 3, "缺少 john.initializeTurtle()"));
    }

    // 2. 使用 for 迴圈 (3)
    checks.push(
      loopBlk
        ? makeCheck("使用 for 迴圈積木", 3, 3, "正確使用計次式 for 迴圈")
        : makeCheck("使用 for 迴圈積木", 0, 3, "尚未使用 for 迴圈")
    );

    // 3. 重複次數 range(5) (3)
    if (loopBlk && String(loopBlk.params?.count) === "5") {
      checks.push(makeCheck("迴圈次數設為 range(5)", 3, 3, "正五邊形重複 5 次正確"));
    } else if (loopBlk) {
      checks.push(
        makeCheck("迴圈次數設為 range(5)", 0, 3, `目前設為 range(${loopBlk.params?.count})，正五邊形應為 5`)
      );
    } else {
      checks.push(makeCheck("迴圈次數設為 range(5)", 0, 3, "未設定迴圈次數"));
    }

    // 4. 迴圈內 forward(80) (5)
    const fwdInBody = body.find((b) => b.type === "forward");
    const fwdAny = allBlocks.find((b) => b.type === "forward");
    if (fwdInBody && String(fwdInBody.params?.dist) === "80") {
      checks.push(makeCheck("迴圈內前進 80 單位", 5, 5, "john.forward(80) 正確縮排在迴圈內"));
    } else if (fwdInBody) {
      checks.push(
        makeCheck("迴圈內前進 80 單位", 3, 5, `有放進迴圈內，但邊長設為 ${fwdInBody.params?.dist}（應為 80）`)
      );
    } else if (fwdAny && String(fwdAny.params?.dist) === "80") {
      checks.push(makeCheck("迴圈內前進 80 單位", 2.5, 5, "邊長 80 正確，但沒有放進 for 迴圈內部"));
    } else if (fwdAny) {
      checks.push(makeCheck("迴圈內前進 80 單位", 1, 5, "有使用 forward()，但位置與邊長需修正"));
    } else {
      checks.push(makeCheck("迴圈內前進 80 單位", 0, 5, "缺少 john.forward(80)"));
    }

    // 5. 迴圈內 right(72) (5)
    const rightInBody = body.find((b) => b.type === "right");
    const leftInBody = body.find((b) => b.type === "left");
    const rightAny = allBlocks.find((b) => b.type === "right");
    if (rightInBody && String(rightInBody.params?.angle) === "72") {
      checks.push(makeCheck("迴圈內右轉 72 度", 5, 5, "john.right(72) 正確縮排在迴圈內"));
    } else if (rightInBody) {
      checks.push(
        makeCheck("迴圈內右轉 72 度", 3, 5, `有放進迴圈內，但角度為 ${rightInBody.params?.angle}°（應為 72°）`)
      );
    } else if (leftInBody && String(leftInBody.params?.angle) === "72") {
      checks.push(makeCheck("迴圈內右轉 72 度", 2.5, 5, "角度 72° 且有進迴圈，但方向應為右轉 right()"));
    } else if (rightAny && String(rightAny.params?.angle) === "72") {
      checks.push(makeCheck("迴圈內右轉 72 度", 2.5, 5, "右轉 72° 正確，但沒有放進 for 迴圈內部"));
    } else if (rightAny || leftInBody) {
      checks.push(makeCheck("迴圈內右轉 72 度", 1, 5, "有使用轉向指令，但位置與角度需修正"));
    } else {
      checks.push(makeCheck("迴圈內右轉 72 度", 0, 5, "缺少 john.right(72)"));
    }

    // 6. 迴圈內順序（先前進再右轉）(1)
    const idxF = body.findIndex((b) => b.type === "forward");
    const idxR = body.findIndex((b) => b.type === "right");
    if (idxF !== -1 && idxR !== -1 && idxF < idxR) {
      checks.push(makeCheck("迴圈內順序（先前進再右轉）", 1, 1, "順序正確"));
    } else if (idxF !== -1 && idxR !== -1) {
      checks.push(makeCheck("迴圈內順序（先前進再右轉）", 0.5, 1, "兩者都在迴圈內，建議先前進再右轉"));
    } else {
      checks.push(makeCheck("迴圈內順序（先前進再右轉）", 0, 1, "迴圈內尚未同時包含前進與右轉"));
    }

    const raw = checks.reduce((s, c) => s + c.earned, 0);
    return { score: round1(Math.min(20, raw)), maxScore: 20, checks };
  }

  // ==================== 第 4 題（20 分）：Colab 雙重 for 迴圈 ====================
  function gradeQ4(blocks) {
    const list = blocks || [];
    const checks = [];
    const allBlocks = flatten(list);

    const outerLoop = list.find((b) => b.type === "for_loop") || null;
    const outerBody = outerLoop ? outerLoop.children || [] : [];
    const innerLoopIdx = outerBody.findIndex((b) => b.type === "for_loop");
    const innerLoop = innerLoopIdx !== -1 ? outerBody[innerLoopIdx] : null;
    const innerBody = innerLoop ? innerLoop.children || [] : [];

    // 1. 外層迴圈 range(4) (3)
    if (outerLoop && String(outerLoop.params?.count) === "4") {
      checks.push(makeCheck("外層 for 迴圈重複 4 次", 3, 3, `外層迴圈 for ${outerLoop.params?.var} in range(4): 正確`));
    } else if (outerLoop) {
      checks.push(
        makeCheck("外層 for 迴圈重複 4 次", 1.5, 3, `有外層迴圈，但次數為 ${outerLoop.params?.count}（應為 4）`)
      );
    } else {
      checks.push(makeCheck("外層 for 迴圈重複 4 次", 0, 3, "缺少外層 for 迴圈"));
    }

    // 2. 外層內、內層前先 pendown() (2.5)
    const downOuterIdx = outerBody.findIndex((b) => b.type === "pendown");
    const downAny = allBlocks.some((b) => b.type === "pendown");
    if (downOuterIdx !== -1 && (innerLoopIdx === -1 || downOuterIdx < innerLoopIdx)) {
      checks.push(makeCheck("畫正方形前先下筆 pendown()", 2.5, 2.5, "正確放在外層迴圈且在內層迴圈之前"));
    } else if (downOuterIdx !== -1) {
      checks.push(makeCheck("畫正方形前先下筆 pendown()", 1.5, 2.5, "有放在外層迴圈，但應移至內層迴圈之前"));
    } else if (downAny) {
      checks.push(makeCheck("畫正方形前先下筆 pendown()", 1, 2.5, "有使用 pendown()，但縮排層級不對"));
    } else {
      checks.push(makeCheck("畫正方形前先下筆 pendown()", 0, 2.5, "缺少 john.pendown()"));
    }

    // 3. 巢狀內層迴圈 range(4) 且變數不混用 (4)
    if (innerLoop) {
      let pts = 1.5;
      const details = ["已建立巢狀內層迴圈"];
      if (String(innerLoop.params?.count) === "4") {
        pts += 1.5;
        details.push("次數 4 正確");
      } else {
        details.push(`次數為 ${innerLoop.params?.count}（正方形應為 4）`);
      }
      if (outerLoop && innerLoop.params?.var !== outerLoop.params?.var) {
        pts += 1;
        details.push(`變數 ${outerLoop.params?.var}/${innerLoop.params?.var} 未混用`);
      } else {
        details.push("外層與內層迴圈變數相同，建議改用不同變數（i 與 j）");
      }
      checks.push(makeCheck("巢狀內層迴圈（4 次且變數不混用）", pts, 4, details.join("；")));
    } else if (list.filter((b) => b.type === "for_loop").length >= 2) {
      checks.push(makeCheck("巢狀內層迴圈（4 次且變數不混用）", 1, 4, "有放兩個迴圈，但未將第二個拖進外層迴圈內部"));
    } else {
      checks.push(makeCheck("巢狀內層迴圈（4 次且變數不混用）", 0, 4, "缺少巢狀內層 for 迴圈"));
    }

    // 4. 內層 forward(60) (3)
    const inFwd = innerBody.find((b) => b.type === "forward");
    const anyFwd60 = allBlocks.find((b) => b.type === "forward" && String(b.params?.dist) === "60");
    if (inFwd && String(inFwd.params?.dist) === "60") {
      checks.push(makeCheck("內層畫正方形邊長 forward(60)", 3, 3, "邊長 60 正確置於內層迴圈"));
    } else if (inFwd) {
      checks.push(makeCheck("內層畫正方形邊長 forward(60)", 1.5, 3, `在內層迴圈內，但邊長設為 ${inFwd.params?.dist}`));
    } else if (anyFwd60) {
      checks.push(makeCheck("內層畫正方形邊長 forward(60)", 1, 3, "有 forward(60)，但未放進內層迴圈"));
    } else {
      checks.push(makeCheck("內層畫正方形邊長 forward(60)", 0, 3, "缺少內層 john.forward(60)"));
    }

    // 5. 內層 right(90) (3)
    const inRight = innerBody.find((b) => b.type === "right");
    const anyRight90 = allBlocks.find((b) => b.type === "right" && String(b.params?.angle) === "90");
    if (inRight && String(inRight.params?.angle) === "90") {
      checks.push(makeCheck("內層右轉 right(90)", 3, 3, "右轉 90° 正確置於內層迴圈"));
    } else if (inRight) {
      checks.push(makeCheck("內層右轉 right(90)", 1.5, 3, `在內層迴圈內，但角度設為 ${inRight.params?.angle}°`));
    } else if (anyRight90) {
      checks.push(makeCheck("內層右轉 right(90)", 1, 3, "有 right(90)，但未放進內層迴圈"));
    } else {
      checks.push(makeCheck("內層右轉 right(90)", 0, 3, "缺少內層 john.right(90)"));
    }

    // 6. 畫完正方形後於外層 penup() (2)
    const upOuterIdx = outerBody.findIndex((b) => b.type === "penup");
    const upAny = allBlocks.some((b) => b.type === "penup");
    if (upOuterIdx !== -1 && (innerLoopIdx === -1 || upOuterIdx > innerLoopIdx)) {
      checks.push(makeCheck("畫完一個正方形後提筆 penup()", 2, 2, "正確置於外層且在內層迴圈之後"));
    } else if (upOuterIdx !== -1) {
      checks.push(makeCheck("畫完一個正方形後提筆 penup()", 1, 2, "有放在外層，但順序應在內層迴圈之後"));
    } else if (upAny) {
      checks.push(makeCheck("畫完一個正方形後提筆 penup()", 0.5, 2, "有使用 penup()，但縮排層級不對"));
    } else {
      checks.push(makeCheck("畫完一個正方形後提筆 penup()", 0, 2, "缺少畫完後的 john.penup()"));
    }

    // 7. 外層提筆後移動間隔 forward(120) (2.5)
    const outerFwdIdx = outerBody.findIndex((b) => b.type === "forward");
    const outerFwd = outerFwdIdx !== -1 ? outerBody[outerFwdIdx] : null;
    const anyFwd120 = allBlocks.find((b) => b.type === "forward" && String(b.params?.dist) === "120");
    if (outerFwd && String(outerFwd.params?.dist) === "120" && upOuterIdx !== -1 && outerFwdIdx > upOuterIdx) {
      checks.push(makeCheck("提筆後間隔移動 forward(120)", 2.5, 2.5, "間隔 120 與縮排順序皆正確"));
    } else if (outerFwd && String(outerFwd.params?.dist) === "120" && outerFwdIdx > innerLoopIdx) {
      checks.push(makeCheck("提筆後間隔移動 forward(120)", 2, 2.5, "間隔 120 正確，記得先提筆再移動"));
    } else if (outerFwd && upOuterIdx !== -1 && outerFwdIdx > upOuterIdx) {
      checks.push(
        makeCheck("提筆後間隔移動 forward(120)", 1.5, 2.5, `位置正確，但間隔距離設為 ${outerFwd.params?.dist}（應為 120）`)
      );
    } else if (anyFwd120) {
      checks.push(makeCheck("提筆後間隔移動 forward(120)", 1, 2.5, "有 forward(120)，但縮排位置應放在外層迴圈最後"));
    } else {
      checks.push(makeCheck("提筆後間隔移動 forward(120)", 0, 2.5, "缺少外層間隔移動 john.forward(120)"));
    }

    const raw = checks.reduce((s, c) => s + c.earned, 0);
    return { score: round1(Math.min(20, raw)), maxScore: 20, checks };
  }

  // ==================== 第 5 題（20 分）：Colab if...else 依選項繪圖 ====================
  function gradeQ5Orientation(ifBlk, allBlocks, swap) {
    const checks = [];
    const expectedCond = swap ? "draw_what == 6" : "draw_what == 3";

    if (ifBlk) {
      const condOk = ifBlk.params?.cond === expectedCond;
      checks.push(
        condOk
          ? makeCheck("使用 if...else 並設定正確條件", 4, 4, `條件 ${ifBlk.params?.cond} 正確`)
          : makeCheck("使用 if...else 並設定正確條件", 2, 4, `有使用 if...else，但條件目前為 ${ifBlk.params?.cond}`)
      );
    } else {
      checks.push(makeCheck("使用 if...else 並設定正確條件", 0, 4, "缺少 if...else 雙向選擇積木"));
    }

    const triBranch = ifBlk ? (swap ? ifBlk.elseChildren || [] : ifBlk.children || []) : [];
    const hexBranch = ifBlk ? (swap ? ifBlk.children || [] : ifBlk.elseChildren || []) : [];

    function gradePolygonBranch(branch, name, expectedSides, expectedAngle) {
      const loop = branch.find((b) => b.type === "for_loop") || null;
      const body = loop ? loop.children || [] : [];

      // 迴圈 (3)
      if (loop && String(loop.params?.count) === String(expectedSides)) {
        checks.push(makeCheck(`${name}分支使用 range(${expectedSides})`, 3, 3, `迴圈重複 ${expectedSides} 次正確`));
      } else if (loop) {
        checks.push(
          makeCheck(
            `${name}分支使用 range(${expectedSides})`,
            1.5,
            3,
            `有放入迴圈，但次數為 ${loop.params?.count}（應為 ${expectedSides}）`
          )
        );
      } else {
        checks.push(makeCheck(`${name}分支使用 range(${expectedSides})`, 0, 3, `${name}分支缺少 for 迴圈`));
      }

      // forward(100) (2.5)
      const fIn = body.find((b) => b.type === "forward");
      const fDirect = branch.find((b) => b.type === "forward");
      if (fIn && String(fIn.params?.dist) === "100") {
        checks.push(makeCheck(`${name}邊長 t.forward(100)`, 2.5, 2.5, "正確放入迴圈內且邊長為 100"));
      } else if (fIn) {
        checks.push(makeCheck(`${name}邊長 t.forward(100)`, 1.5, 2.5, `在迴圈內，但邊長設為 ${fIn.params?.dist}`));
      } else if (fDirect && String(fDirect.params?.dist) === "100") {
        checks.push(makeCheck(`${name}邊長 t.forward(100)`, 1.5, 2.5, "邊長 100 正確，但未放進 for 迴圈內"));
      } else if (fDirect) {
        checks.push(makeCheck(`${name}邊長 t.forward(100)`, 0.5, 2.5, "有使用 forward()，但位置與邊長需修正"));
      } else {
        checks.push(makeCheck(`${name}邊長 t.forward(100)`, 0, 2.5, `${name}缺少 t.forward(100)`));
      }

      // right(expectedAngle) (2.5)
      const rIn = body.find((b) => b.type === "right");
      const lIn = body.find((b) => b.type === "left");
      const rDirect = branch.find((b) => b.type === "right");
      if (rIn && String(rIn.params?.angle) === String(expectedAngle)) {
        checks.push(makeCheck(`${name}轉角 t.right(${expectedAngle})`, 2.5, 2.5, `正確右轉 ${expectedAngle}°`));
      } else if (rIn) {
        checks.push(
          makeCheck(
            `${name}轉角 t.right(${expectedAngle})`,
            1.5,
            2.5,
            `在迴圈內，但角度設為 ${rIn.params?.angle}°（應為 ${expectedAngle}°）`
          )
        );
      } else if (lIn && String(lIn.params?.angle) === String(expectedAngle)) {
        checks.push(makeCheck(`${name}轉角 t.right(${expectedAngle})`, 1.5, 2.5, `角度 ${expectedAngle}° 正確，方向應為 right()`));
      } else if (rDirect && String(rDirect.params?.angle) === String(expectedAngle)) {
        checks.push(makeCheck(`${name}轉角 t.right(${expectedAngle})`, 1.5, 2.5, "角度正確，但未放進 for 迴圈內"));
      } else if (rDirect || lIn) {
        checks.push(makeCheck(`${name}轉角 t.right(${expectedAngle})`, 0.5, 2.5, "有使用轉向，但位置與角度需修正"));
      } else {
        checks.push(makeCheck(`${name}轉角 t.right(${expectedAngle})`, 0, 2.5, `${name}缺少 t.right(${expectedAngle})`));
      }
    }

    gradePolygonBranch(triBranch, "正三角形", 3, 120);
    gradePolygonBranch(hexBranch, "正六邊形", 6, 60);

    if (!ifBlk && allBlocks.length > 0) {
      const hasAnyLoop = allBlocks.some((b) => b.type === "for_loop");
      const hasAnyFwd = allBlocks.some((b) => b.type === "forward");
      const hasAnyTurn = allBlocks.some((b) => b.type === "right");
      const bonus = (hasAnyLoop ? 2 : 0) + (hasAnyFwd ? 1 : 0) + (hasAnyTurn ? 1 : 0);
      if (bonus > 0) {
        checks.push(makeCheck("未使用選擇結構但有完成部分繪圖積木", bonus, 0, "依部分完成給予基礎分數"));
      }
    }

    const raw = checks.reduce((s, c) => s + c.earned, 0);
    return { score: round1(Math.min(20, raw)), maxScore: 20, checks };
  }

  function gradeQ5(blocks) {
    const list = blocks || [];
    const allBlocks = flatten(list);
    const ifBlk = list.find((b) => b.type === "if_else") || null;

    const normal = gradeQ5Orientation(ifBlk, allBlocks, false);
    const swapped = gradeQ5Orientation(ifBlk, allBlocks, true);
    return swapped.score > normal.score ? swapped : normal;
  }

  function gradeQuestion(question, blocks) {
    let result;
    switch (question.id) {
      case "q1":
        result = gradeQ1(blocks);
        break;
      case "q2":
        result = gradeQ2(blocks);
        break;
      case "q3":
        result = gradeQ3(blocks);
        break;
      case "q4":
        result = gradeQ4(blocks);
        break;
      case "q5":
        result = gradeQ5(blocks);
        break;
      default:
        result = { score: 0, maxScore: 20, checks: [] };
    }
    const percentage = Math.round((result.score / result.maxScore) * 100);
    const code = window.BlockEditor ? window.BlockEditor.blocksToPython(question, blocks) : "";
    return {
      questionId: question.id,
      number: question.number,
      title: question.title,
      score: result.score,
      maxScore: result.maxScore,
      percentage,
      checks: result.checks,
      code,
    };
  }

  function gradeAll(questions, answersByQid) {
    const details = questions.map((q) => gradeQuestion(q, (answersByQid && answersByQid[q.id]) || []));
    const totalScore = round1(details.reduce((sum, d) => sum + d.score, 0));
    const maxTotal = details.reduce((sum, d) => sum + d.maxScore, 0);
    return {
      totalScore,
      maxTotal,
      percentage: Math.round((totalScore / maxTotal) * 100),
      details,
    };
  }

  return {
    gradeQuestion,
    gradeAll,
  };
})();
