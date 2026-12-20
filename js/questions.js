/**
 * 國三海龜繪圖（Google Colab / ColabTurtle 版）5 題積木測驗題庫
 * 每題 20 分，總分 100 分
 * 依據課本 2-3-1「Colab 繪圖模組」小提示與 2-3-2、2-3-3 單元範例改寫
 *
 * ColabTurtle 特性：
 * 1. 安裝套件：!pip3 install ColabTurtle
 * 2. 引用模組：import ColabTurtle.Turtle as 變數
 * 3. 產生畫布：變數.initializeTurtle()
 * 4. 畫布預設大小 800×500，原點 (0, 0) 在左上角，海龜初始位於中心 (400, 250) 且預設朝上（北）
 */
window.QUIZ_QUESTIONS = [
  {
    id: "q1",
    number: 1,
    points: 20,
    unit: "2-3-1 Colab 繪圖模組與基本移動",
    title: "Colab 環境初始化與海龜移動",
    description:
      "在 Google Colab 中使用海龜繪圖，需先安裝並引用 ColabTurtle 模組。請從左側拖拉積木，依序完成以下 Colab 程式：",
    requirements: [
      "安裝 Colab 繪圖模組套件：!pip3 install ColabTurtle",
      "引用 ColabTurtle.Turtle 模組並命名為變數 john",
      "呼叫 john.initializeTurtle() 產生 Colab 畫布（初始位在中心 (400, 250) 並朝上）",
      "將海龜外型設定為 'turtle'（海龜造型）",
      "讓 john 往前畫出 100 個單位的線段",
      "讓 john 原地右轉 90 度（轉為朝右）",
    ],
    hint: "Colab 依序需要三個準備步驟：安裝套件 → import ... as 變數 → 變數.initializeTurtle()，不需要 IDLE 的 Screen() 與 Turtle() 喔！",
    starterCode: [],
    turtleVar: "john",
    targetPreview: {
      commands: [
        { type: "shape", value: "turtle" },
        { type: "forward", value: 100 },
        { type: "right", value: 90 },
      ],
      caption: "Colab 畫布 (800×500)：從中心 (400, 250) 向上畫 100 單位，再右轉 90° 朝右",
    },
    palette: [
      {
        type: "pip_install",
        category: "setup",
        label: "安裝套件",
        template: "!pip3 install ColabTurtle",
        params: [],
        reusable: false,
      },
      {
        type: "import_colab",
        category: "setup",
        label: "引用模組",
        template: "import ColabTurtle.Turtle as john",
        params: [],
        reusable: false,
      },
      {
        type: "init_turtle",
        category: "setup",
        label: "產生畫布",
        template: "john.initializeTurtle()",
        params: [],
        reusable: false,
      },
      {
        type: "shape",
        category: "looks",
        label: "設定外型",
        template: "john.shape({shape})",
        params: [
          {
            key: "shape",
            options: ["'turtle'", "'circle'"],
            default: "'circle'",
          },
        ],
        reusable: false,
      },
      {
        type: "forward",
        category: "motion",
        label: "往前走",
        template: "john.forward({dist})",
        params: [
          {
            key: "dist",
            options: ["50", "100", "150", "200"],
            default: "50",
          },
        ],
        reusable: true,
      },
      {
        type: "right",
        category: "motion",
        label: "原地右轉",
        template: "john.right({angle})",
        params: [
          {
            key: "angle",
            options: ["45", "60", "90", "120"],
            default: "45",
          },
        ],
        reusable: true,
      },
      {
        type: "left",
        category: "motion",
        label: "原地左轉",
        template: "john.left({angle})",
        params: [
          {
            key: "angle",
            options: ["45", "90"],
            default: "90",
          },
        ],
        reusable: true,
      },
    ],
  },
  {
    id: "q2",
    number: 2,
    points: 20,
    unit: "2-3-2 Colab 座標定位 goto() 與提筆/下筆",
    title: "提筆定位與下筆繪線（Colab 座標）",
    description:
      "Colab 畫布大小為 800×500（左上角為 (0, 0)），前置程式已產生畫布並讓 john 右轉朝右（預設為下筆狀態）。請拖拉積木完成以下步驟：",
    requirements: [
      "先提筆，避免移動定位時留下多餘線條",
      "將 john 定位到畫布左側座標 (150, 250)",
      "下筆準備繪圖",
      "往前畫出長度 120 個單位的線段",
      "再次提筆，接著往前移動 80 個單位（不留下軌跡）",
    ],
    hint: "Colab 畫布原點 (0,0) 在左上角，座標皆為正數；記得移動定位前先 penup()，畫完線後也要再 penup() 喔！",
    starterCode: [
      "!pip3 install ColabTurtle",
      "import ColabTurtle.Turtle as john",
      "john.initializeTurtle()",
      "john.right(90)",
    ],
    turtleVar: "john",
    initialState: { x: 400, y: 250, heading: 0, penDown: true, shape: "turtle" },
    targetPreview: {
      initialState: { x: 400, y: 250, heading: 0, penDown: true, shape: "turtle" },
      commands: [
        { type: "penup" },
        { type: "goto", x: 150, y: 250 },
        { type: "pendown" },
        { type: "forward", value: 120 },
        { type: "penup" },
        { type: "forward", value: 80 },
      ],
      caption: "無痕移到 (150, 250) → 往右畫長 120 線段 → 提筆再往右移 80",
    },
    palette: [
      {
        type: "penup",
        category: "pen",
        label: "提筆",
        template: "john.penup()",
        params: [],
        reusable: true,
      },
      {
        type: "pendown",
        category: "pen",
        label: "下筆",
        template: "john.pendown()",
        params: [],
        reusable: true,
      },
      {
        type: "goto",
        category: "motion",
        label: "定位座標",
        template: "john.goto({coords})",
        params: [
          {
            key: "coords",
            options: ["150, 250", "400, 250", "600, 250", "150, 100"],
            default: "400, 250",
          },
        ],
        reusable: true,
      },
      {
        type: "forward",
        category: "motion",
        label: "往前走",
        template: "john.forward({dist})",
        params: [
          {
            key: "dist",
            options: ["80", "100", "120", "150"],
            default: "100",
          },
        ],
        reusable: true,
      },
      {
        type: "right",
        category: "motion",
        label: "原地右轉",
        template: "john.right({angle})",
        params: [
          {
            key: "angle",
            options: ["72", "90"],
            default: "90",
          },
        ],
        reusable: true,
      },
    ],
  },
  {
    id: "q3",
    number: 3,
    points: 20,
    unit: "2-3-2 Colab for 迴圈的使用",
    title: "用 for 迴圈畫正五邊形",
    description:
      "前置程式已安裝並引用 ColabTurtle 模組為 john。請先產生 Colab 畫布，再利用 for 迴圈畫出邊長 80 的正五邊形：",
    requirements: [
      "呼叫 john.initializeTurtle() 產生 Colab 畫布（放在迴圈外面最上方）",
      "使用 for 迴圈重複 5 次",
      "在迴圈內：往前走 80 個單位",
      "在迴圈內：原地右轉 72 度（正五邊形外角 = 360 ÷ 5）",
    ],
    hint: "Colab 寫法不需要 window.exitonclick()！但開始畫圖前一定要先呼叫 john.initializeTurtle()，且不可放進 for 迴圈內（否則會一直重置畫布）。",
    starterCode: [
      "!pip3 install ColabTurtle",
      "import ColabTurtle.Turtle as john",
    ],
    turtleVar: "john",
    requireInitInBlocks: true,
    initialState: { x: 400, y: 250, heading: 270, penDown: true, shape: "turtle" },
    targetPreview: {
      initialState: { x: 400, y: 250, heading: 270, penDown: true, shape: "turtle" },
      commands: [
        {
          type: "repeat",
          count: 5,
          body: [
            { type: "forward", value: 80 },
            { type: "right", value: 72 },
          ],
        },
      ],
      caption: "產生畫布後，以 for 迴圈畫出邊長 80 的正五邊形（右轉 72° × 5 次）",
    },
    palette: [
      {
        type: "init_turtle",
        category: "setup",
        label: "產生畫布",
        template: "john.initializeTurtle()",
        params: [],
        reusable: false,
      },
      {
        type: "for_loop",
        category: "control",
        kind: "container",
        label: "重複迴圈",
        template: "for {var} in range({count}):",
        params: [
          { key: "var", options: ["i", "j"], default: "i" },
          { key: "count", options: ["3", "4", "5", "6"], default: "4" },
        ],
        reusable: true,
      },
      {
        type: "forward",
        category: "motion",
        label: "往前走",
        template: "john.forward({dist})",
        params: [
          {
            key: "dist",
            options: ["50", "60", "80", "100"],
            default: "50",
          },
        ],
        reusable: true,
      },
      {
        type: "right",
        category: "motion",
        label: "原地右轉",
        template: "john.right({angle})",
        params: [
          {
            key: "angle",
            options: ["60", "72", "90", "120"],
            default: "90",
          },
        ],
        reusable: true,
      },
      {
        type: "left",
        category: "motion",
        label: "原地左轉",
        template: "john.left({angle})",
        params: [
          {
            key: "angle",
            options: ["72", "90"],
            default: "72",
          },
        ],
        reusable: true,
      },
    ],
  },
  {
    id: "q4",
    number: 4,
    points: 20,
    unit: "2-3-2 Colab 雙重 for 迴圈",
    title: "平行排列的 4 個正方形",
    description:
      "Colab 前置程式已將 john 轉向正右方，並提筆定位到左側 (120, 250)。請使用「雙重 for 迴圈」畫出 4 個平行排列的正方形：",
    requirements: [
      "外層迴圈（變數 i）重複 4 次，代表畫 4 個正方形",
      "外層迴圈內先執行下筆 john.pendown()",
      "接著放入內層迴圈（變數 j）重複 4 次，裡面放「前進 60」與「右轉 90」畫出一個正方形",
      "內層迴圈結束後（仍在外層迴圈內）：先提筆 john.penup()，再往前移動 120 個單位到下一個起點",
    ],
    hint: "注意兩個重點：(1) 外層與內層迴圈變數不可混用（用 i 與 j）；(2) 提筆與前進 120 屬於外層迴圈，不要放進內層迴圈！",
    starterCode: [
      "!pip3 install ColabTurtle",
      "import ColabTurtle.Turtle as john",
      "john.initializeTurtle()",
      "john.right(90)",
      "john.penup()",
      "john.goto(120, 250)",
    ],
    turtleVar: "john",
    initialState: { x: 120, y: 250, heading: 0, penDown: false, shape: "turtle" },
    targetPreview: {
      initialState: { x: 120, y: 250, heading: 0, penDown: false, shape: "turtle" },
      commands: [
        {
          type: "repeat",
          count: 4,
          body: [
            { type: "pendown" },
            {
              type: "repeat",
              count: 4,
              body: [
                { type: "forward", value: 60 },
                { type: "right", value: 90 },
              ],
            },
            { type: "penup" },
            { type: "forward", value: 120 },
          ],
        },
      ],
      caption: "Colab 畫布：4 個邊長 60 的正方形，彼此起點間隔 120 單位",
    },
    palette: [
      {
        type: "for_loop",
        category: "control",
        kind: "container",
        label: "重複迴圈",
        template: "for {var} in range({count}):",
        params: [
          { key: "var", options: ["i", "j"], default: "i" },
          { key: "count", options: ["3", "4", "5", "6"], default: "3" },
        ],
        reusable: true,
      },
      {
        type: "pendown",
        category: "pen",
        label: "下筆",
        template: "john.pendown()",
        params: [],
        reusable: true,
      },
      {
        type: "penup",
        category: "pen",
        label: "提筆",
        template: "john.penup()",
        params: [],
        reusable: true,
      },
      {
        type: "forward",
        category: "motion",
        label: "往前走",
        template: "john.forward({dist})",
        params: [
          {
            key: "dist",
            options: ["40", "60", "90", "120"],
            default: "40",
          },
        ],
        reusable: true,
      },
      {
        type: "right",
        category: "motion",
        label: "原地右轉",
        template: "john.right({angle})",
        params: [
          {
            key: "angle",
            options: ["60", "72", "90", "120"],
            default: "90",
          },
        ],
        reusable: true,
      },
    ],
  },
  {
    id: "q5",
    number: 5,
    points: 20,
    unit: "2-3-3 Colab if...else 選擇結構",
    title: "依選項畫正三角形或正六邊形",
    description:
      "Colab 前置程式已初始化海龜 t（定位在 (340, 200) 並朝右），且讓使用者輸入數字存入 draw_what（3 代表正三角形，6 代表正六邊形）。請利用 if...else 與 for 迴圈完成程式：",
    requirements: [
      "使用 if...else 雙向選擇積木，判斷條件 draw_what == 3",
      "當條件成立（正三角形）：放入 for 迴圈重複 3 次，前進 100、右轉 120 度",
      "否則 else（正六邊形）：放入 for 迴圈重複 6 次，前進 100、右轉 60 度",
    ],
    hint: "可點擊右側「模擬輸入 3」與「模擬輸入 6」切換預覽兩種圖形！（若條件改寫 draw_what == 6 並將兩種圖形互換，同樣會給滿分）",
    starterCode: [
      "!pip3 install ColabTurtle",
      "import ColabTurtle.Turtle as t",
      "t.initializeTurtle()",
      "t.right(90)",
      "t.penup()",
      "t.goto(340, 200)",
      "t.pendown()",
      "draw_what = int(input('輸入你想畫的圖形(3.正三角形 6.正六邊形)：'))",
    ],
    turtleVar: "t",
    hasTestInput: true,
    initialState: { x: 340, y: 200, heading: 0, penDown: true, shape: "turtle" },
    targetPreview: {
      initialState: { x: 340, y: 200, heading: 0, penDown: true, shape: "turtle" },
      byInput: {
        3: [
          {
            type: "repeat",
            count: 3,
            body: [
              { type: "forward", value: 100 },
              { type: "right", value: 120 },
            ],
          },
        ],
        6: [
          {
            type: "repeat",
            count: 6,
            body: [
              { type: "forward", value: 100 },
              { type: "right", value: 60 },
            ],
          },
        ],
      },
      caption: "輸入 3 畫正三角形（右轉 120°）；輸入 6 畫正六邊形（右轉 60°）",
    },
    palette: [
      {
        type: "if_else",
        category: "logic",
        kind: "if_else",
        label: "雙向選擇",
        template: "if {cond}:",
        elseLabel: "else:",
        params: [
          {
            key: "cond",
            options: ["draw_what == 3", "draw_what == 6", "draw_what > 3"],
            default: "draw_what == 3",
          },
        ],
        reusable: false,
      },
      {
        type: "for_loop",
        category: "control",
        kind: "container",
        label: "重複迴圈",
        template: "for {var} in range({count}):",
        params: [
          { key: "var", options: ["j", "i"], default: "j" },
          { key: "count", options: ["3", "4", "5", "6"], default: "3" },
        ],
        reusable: true,
      },
      {
        type: "forward",
        category: "motion",
        label: "往前走",
        template: "t.forward({dist})",
        params: [
          {
            key: "dist",
            options: ["60", "80", "100", "150"],
            default: "60",
          },
        ],
        reusable: true,
      },
      {
        type: "right",
        category: "motion",
        label: "原地右轉",
        template: "t.right({angle})",
        params: [
          {
            key: "angle",
            options: ["60", "72", "90", "120"],
            default: "90",
          },
        ],
        reusable: true,
      },
      {
        type: "left",
        category: "motion",
        label: "原地左轉",
        template: "t.left({angle})",
        params: [
          {
            key: "angle",
            options: ["60", "120"],
            default: "60",
          },
        ],
        reusable: true,
      },
    ],
  },
];
