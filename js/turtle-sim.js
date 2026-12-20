/**
 * Google Colab（ColabTurtle）800×500 海龜繪圖模擬引擎
 * 完全對應真實 ColabTurtle 座標與方向規則：
 * - 畫布大小 800 × 500，原點 (0, 0) 位於左上角（x 向右遞增，y 向下遞增）
 * - initializeTurtle() 後預設位於畫布中心 (400, 250)，預設朝上（heading = 270°）
 * - right(deg) 順時針旋轉（heading 增加），left(deg) 逆時針旋轉（heading 減少）
 * - 預設 Colab 深色畫布背景與白色／亮青線條
 */
window.TurtleSim = (function () {
  const WORLD_W = 800;
  const WORLD_H = 500;

  function drawColabCanvasBg(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    // Google Colab ColabTurtle 經典深黑畫布背景
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, 0, w, h);

    const sx = w / WORLD_W;
    const sy = h / WORLD_H;

    // 淡灰座標格線（每 100 單位一格）
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1;
    for (let x = 100; x < WORLD_W; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x * sx, 0);
      ctx.lineTo(x * sx, h);
      ctx.stroke();
    }
    for (let y = 100; y < WORLD_H; y += 100) {
      ctx.beginPath();
      ctx.moveTo(0, y * sy);
      ctx.lineTo(w, y * sy);
      ctx.stroke();
    }

    // 中心十字準心 (400, 250)
    const cx = 400 * sx;
    const cy = 250 * sy;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy);
    ctx.lineTo(cx + 6, cy);
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx, cy + 6);
    ctx.stroke();

    // 座標提示標籤
    ctx.fillStyle = "rgba(203, 213, 225, 0.72)";
    ctx.font = "10px Consolas, monospace";
    ctx.fillText("(0,0)", 5, 12);
    ctx.fillText("(400,250)", cx + 5, cy + 12);
    ctx.fillText("800×500", w - 46, h - 6);
  }

  function drawTurtleCursor(ctx, x, y, headingDeg, shape, sx, sy) {
    const px = x * sx;
    const py = y * sy;
    // 在 ColabTurtle 中 heading 0° = 向右 (+x)，90° = 向下 (+y)，270° = 向上 (-y)
    // 與 HTML5 Canvas rotate(rad) 方向完全一致！
    const rad = (headingDeg * Math.PI) / 180;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rad);

    if (shape === "circle") {
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 方向小尖點
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(5, 0, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // ColabTurtle 預設小海龜外型
      ctx.fillStyle = "#22c55e";
      [
        [3.8, -5.5],
        [3.8, 5.5],
        [-3.8, -5.5],
        [-3.8, 5.5],
      ].forEach(([lx, ly]) => {
        ctx.beginPath();
        ctx.arc(lx, ly, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
      // 頭部（朝向目前行進方向 +x）
      ctx.beginPath();
      ctx.arc(8.2, 0, 3.0, 0, Math.PI * 2);
      ctx.fill();
      // 龜殼
      ctx.fillStyle = "#4ade80";
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * 執行 ColabTurtle 繪圖指令序列
   */
  function renderCommands(canvas, commands, options = {}) {
    if (!canvas) return { segmentCount: 0 };
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const sx = w / WORLD_W;
    const sy = h / WORLD_H;

    drawColabCanvasBg(ctx, w, h);

    const init = options.initialState || {};
    const state = {
      x: typeof init.x === "number" ? init.x : 400,
      y: typeof init.y === "number" ? init.y : 250,
      heading: typeof init.heading === "number" ? init.heading : 270, // Colab 預設朝上 (270°)
      penDown: typeof init.penDown === "boolean" ? init.penDown : true,
      shape: init.shape || "turtle",
    };

    const segments = [];
    const penUpMoves = [];
    let steps = 0;
    const MAX_STEPS = 500;

    function runList(list) {
      for (const cmd of list) {
        if (steps++ > MAX_STEPS) return;
        switch (cmd.type) {
          case "init_turtle":
            // 重新呼叫 initializeTurtle() 會清空畫布並回到中心 (400, 250) 朝上
            segments.length = 0;
            penUpMoves.length = 0;
            state.x = 400;
            state.y = 250;
            state.heading = 270;
            state.penDown = true;
            state.shape = "turtle";
            break;
          case "shape":
            state.shape = cmd.value;
            break;
          case "penup":
            state.penDown = false;
            break;
          case "pendown":
            state.penDown = true;
            break;
          case "forward": {
            const rad = (state.heading * Math.PI) / 180;
            const nx = state.x + cmd.value * Math.cos(rad);
            const ny = state.y + cmd.value * Math.sin(rad);
            if (state.penDown) {
              segments.push({ x1: state.x, y1: state.y, x2: nx, y2: ny });
            } else {
              penUpMoves.push({ x1: state.x, y1: state.y, x2: nx, y2: ny });
            }
            state.x = nx;
            state.y = ny;
            break;
          }
          case "right":
            state.heading = (state.heading + cmd.value) % 360;
            break;
          case "left":
            state.heading = (state.heading - cmd.value + 360) % 360;
            break;
          case "goto": {
            if (state.penDown) {
              segments.push({ x1: state.x, y1: state.y, x2: cmd.x, y2: cmd.y });
            } else {
              penUpMoves.push({ x1: state.x, y1: state.y, x2: cmd.x, y2: cmd.y });
            }
            state.x = cmd.x;
            state.y = cmd.y;
            break;
          }
          case "repeat":
            for (let k = 0; k < Math.min(cmd.count, 30); k++) {
              runList(cmd.body || []);
            }
            break;
        }
      }
    }

    runList(commands || []);

    // 提筆移動軌跡（淡虛線）
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    for (const m of penUpMoves) {
      ctx.beginPath();
      ctx.moveTo(m.x1 * sx, m.y1 * sy);
      ctx.lineTo(m.x2 * sx, m.y2 * sy);
      ctx.stroke();
    }
    ctx.restore();

    // 下筆實線路徑
    ctx.save();
    ctx.strokeStyle = options.strokeColor || "#f8fafc";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of segments) {
      ctx.beginPath();
      ctx.moveTo(s.x1 * sx, s.y1 * sy);
      ctx.lineTo(s.x2 * sx, s.y2 * sy);
      ctx.stroke();
    }
    ctx.restore();

    // 起點標記紅點
    if (options.showStartDot && segments.length > 0) {
      const first = segments[0];
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(first.x1 * sx, first.y1 * sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (options.hideTurtle !== true) {
      drawTurtleCursor(ctx, state.x, state.y, state.heading, state.shape, sx, sy);
    }
    return { segmentCount: segments.length, state };
  }

  /**
   * 編譯並執行學生組裝的 Colab 積木
   */
  function runStudentBlocks(canvas, question, blocks, testInputVal = 3) {
    const warnings = [];
    let hasInstall = question.id !== "q1";
    let hasImport = question.id !== "q1";
    let hasInit = question.id !== "q1" && !question.requireInitInBlocks;

    function compile(list) {
      const cmds = [];
      for (const b of list || []) {
        const p = b.params || {};
        if (b.type === "pip_install") {
          hasInstall = true;
        } else if (b.type === "import_colab") {
          if (!hasInstall) warnings.push("在 Colab 中須先執行 !pip3 install ColabTurtle 再引用模組！");
          hasImport = true;
        } else if (b.type === "init_turtle") {
          if (!hasImport) warnings.push("尚未引用 ColabTurtle.Turtle 模組就呼叫 initializeTurtle()！");
          hasInit = true;
          cmds.push({ type: "init_turtle" });
        } else if (b.type === "shape") {
          if (!hasInit) warnings.push("尚未呼叫 initializeTurtle() 產生畫布！");
          else cmds.push({ type: "shape", value: (p.shape || "'turtle'").replace(/'/g, "") });
        } else if (b.type === "forward") {
          if (!hasInit) warnings.push("尚未呼叫 initializeTurtle() 產生畫布！");
          else cmds.push({ type: "forward", value: Number(p.dist) || 0 });
        } else if (b.type === "right") {
          if (!hasInit) warnings.push("尚未呼叫 initializeTurtle() 產生畫布！");
          else cmds.push({ type: "right", value: Number(p.angle) || 0 });
        } else if (b.type === "left") {
          if (!hasInit) warnings.push("尚未呼叫 initializeTurtle() 產生畫布！");
          else cmds.push({ type: "left", value: Number(p.angle) || 0 });
        } else if (b.type === "penup") {
          if (!hasInit) warnings.push("尚未呼叫 initializeTurtle() 產生畫布！");
          else cmds.push({ type: "penup" });
        } else if (b.type === "pendown") {
          if (!hasInit) warnings.push("尚未呼叫 initializeTurtle() 產生畫布！");
          else cmds.push({ type: "pendown" });
        } else if (b.type === "goto") {
          if (!hasInit) {
            warnings.push("尚未呼叫 initializeTurtle() 產生畫布！");
          } else {
            const parts = String(p.coords || "400, 250")
              .split(",")
              .map((v) => Number(v.trim()) || 0);
            cmds.push({ type: "goto", x: parts[0], y: parts[1] });
          }
        } else if (b.type === "for_loop") {
          const count = Number(p.count) || 0;
          cmds.push({
            type: "repeat",
            count,
            body: compile(b.children || []),
          });
        } else if (b.type === "if_else") {
          const cond = p.cond || "draw_what == 3";
          let condTrue = false;
          if (cond === "draw_what == 3") condTrue = Number(testInputVal) === 3;
          else if (cond === "draw_what == 6") condTrue = Number(testInputVal) === 6;
          else if (cond === "draw_what > 3") condTrue = Number(testInputVal) > 3;
          const branch = condTrue ? b.children || [] : b.elseChildren || [];
          cmds.push(...compile(branch));
        }
      }
      return cmds;
    }

    const cmds = compile(blocks);
    const res = renderCommands(canvas, cmds, {
      initialState: question.initialState,
      strokeColor: "#38bdf8",
      showStartDot: true,
      hideTurtle: !hasInit,
    });
    return { ...res, warnings: [...new Set(warnings)] };
  }

  /**
   * 繪製目標示意圖
   */
  function renderTarget(canvas, question, testInputVal = 3) {
    const tp = question.targetPreview;
    if (!tp) return;
    const cmds = tp.byInput ? tp.byInput[testInputVal] || tp.byInput[3] : tp.commands;
    return renderCommands(canvas, cmds, {
      initialState: tp.initialState || question.initialState,
      strokeColor: "#f8fafc",
      showStartDot: true,
    });
  }

  return {
    renderTarget,
    runStudentBlocks,
  };
})();
