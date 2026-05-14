/** 飞鼠 Flappy：游戏中全屏 canvas + 透明 cover-view 捕获任意点击起跳 */
const OBSTACLE_SRC = [
  "/images/flymouse-game/obstacle-1.png",
  "/images/flymouse-game/obstacle-2.png",
  "/images/flymouse-game/obstacle-3.png",
  "/images/flymouse-game/obstacle-4.png",
  "/images/flymouse-game/obstacle-5.png",
];

const GAP_FRACS = [
  { gapStart: 0.38, gapEnd: 0.62 },
  { gapStart: 0.36, gapEnd: 0.64 },
  { gapStart: 0.37, gapEnd: 0.61 },
  { gapStart: 0.35, gapEnd: 0.63 },
  { gapStart: 0.39, gapEnd: 0.6 },
];

const PLAYER_SRC = "/images/flymouse-game/player.png";

const BASE_RUN = 200;
const MAX_RUN = 520;
const RUN_PER_SCORE = 14;
const RUN_PER_SEC = 22;
const GRAVITY = 1650;
const FLAP_VY = -520;
const CEILING_FRAC = 0.04;
const GROUND_FRAC = 0.9;
const OBSTACLE_WIDTH_FRAC = 0.22;
const MIN_SPAWN_GAP = 200;
const SPAWN_GAP_SHRINK_PER_SCORE = 2.2;
/** 开局无敌时间（秒），避免首帧碰撞 / 尺寸未稳时误杀 */
const START_INVULN_SEC = 0.45;
const MIN_CANVAS_CSS = 48;

Page({
  data: {
    overlay: "ready",
    score: 0,
    lastScore: 0,
  },

  _startLockUntil: 0,

  onUnload() {
    this._running = false;
    this._teardownRaf();
    this._canvas = null;
    this._ctx = null;
  },

  _teardownRaf() {
    if (this._cancelRaf) {
      this._cancelRaf();
      this._cancelRaf = null;
    }
  },

  onOverlayTap() {
    const o = this.data.overlay;
    if (o === "ready" || o === "over") {
      const now = Date.now();
      if (now < this._startLockUntil) return;
      this._startLockUntil = now + 500;
      this._startGame();
    }
  },

  /** 全屏任意点起跳：cover-view 或 canvas 兜底 */
  onAnyTouch() {
    if (this.data.overlay === "none" && this._playing) {
      this._flap();
    }
  },

  _flap() {
    if (!this._playing) return;
    const t = Date.now();
    if (t - (this._lastFlapMs || 0) < 72) return;
    this._lastFlapMs = t;
    this._vy = FLAP_VY;
  },

  _startGame() {
    this._running = false;
    this._teardownRaf();
    this._playing = false;
    this._canvas = null;
    this._ctx = null;
    this._sessionId = (this._sessionId || 0) + 1;
    this.setData({ overlay: "none", score: 0, lastScore: 0 }, () => {
      wx.nextTick(() => this._ensureCanvasThenStart(0));
    });
  },

  _ensureCanvasThenStart(retry) {
    const n = typeof retry === "number" ? retry : 0;
    const query = wx.createSelectorQuery().in(this);
    query
      .select("#gameCanvas")
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          if (n < 15) setTimeout(() => this._ensureCanvasThenStart(n + 1), 48);
          else wx.showToast({ title: "画布未就绪", icon: "none" });
          return;
        }
        const canvas = res[0].node;
        let cssW = res[0].width;
        let cssH = res[0].height;
        if (cssW < MIN_CANVAS_CSS || cssH < MIN_CANVAS_CSS) {
          const win =
            typeof wx.getWindowInfo === "function"
              ? wx.getWindowInfo()
              : wx.getSystemInfoSync();
          const fw = win.windowWidth || win.screenWidth || 375;
          const fh =
            (win.windowHeight || win.screenHeight || 667) -
            (win.statusBarHeight || 0) -
            44;
          if (cssW < MIN_CANVAS_CSS) cssW = Math.max(MIN_CANVAS_CSS, Math.floor(fw * 0.86));
          if (cssH < MIN_CANVAS_CSS) cssH = Math.max(MIN_CANVAS_CSS, Math.floor(fh * 0.45));
        }
        if (cssW < MIN_CANVAS_CSS || cssH < MIN_CANVAS_CSS) {
          if (n < 20) setTimeout(() => this._ensureCanvasThenStart(n + 1), 60);
          else {
            wx.showToast({ title: "画布尺寸异常", icon: "none" });
            this.setData({ overlay: "ready" });
          }
          return;
        }

        const sys =
          typeof wx.getWindowInfo === "function"
            ? wx.getWindowInfo()
            : wx.getSystemInfoSync();
        const dpr = sys.pixelRatio || 1;
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
        const ctx = canvas.getContext("2d");
        ctx.scale(dpr, dpr);

        this._canvas = canvas;
        this._ctx = ctx;
        this._cssW = cssW;
        this._cssH = cssH;
        this._dpr = dpr;

        const loadImg = (src) =>
          new Promise((resolve, reject) => {
            const img = canvas.createImage();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error("load " + src));
            img.src = src;
          });

        const sid = this._sessionId;
        Promise.all([
          ...OBSTACLE_SRC.map((s) => loadImg(s)),
          loadImg(PLAYER_SRC),
        ])
          .then(([o0, o1, o2, o3, o4, player]) => {
            if (sid !== this._sessionId) return;
            this._imgObs = [o0, o1, o2, o3, o4];
            this._imgPlayer = player;
            this._beginLoopAfterLoad();
          })
          .catch(() => {
            this._sessionId = (this._sessionId || 0) + 1;
            wx.showToast({ title: "素材加载失败", icon: "none" });
            this.setData({ overlay: "ready" });
          });
      });
  },

  _beginLoopAfterLoad() {
    this._resetWorld();
    this._running = true;
    this._playing = true;
    this._lastT = Date.now();
    this._invulnLeft = START_INVULN_SEC;

    const canvas = this._canvas;
    const sid = this._sessionId;
    const raf =
      canvas && canvas.requestAnimationFrame
        ? (cb) => canvas.requestAnimationFrame(cb)
        : (cb) => setTimeout(() => cb(Date.now()), 16);
    const caf =
      canvas && canvas.cancelAnimationFrame
        ? (id) => canvas.cancelAnimationFrame(id)
        : clearTimeout;

    const tick = (ts) => {
      if (!this._running || sid !== this._sessionId) return;
      const now = typeof ts === "number" && !Number.isNaN(ts) ? ts : Date.now();
      const dt = Math.min(0.05, (now - this._lastT) / 1000);
      this._lastT = now;
      this._step(dt);
      if (this._running && sid === this._sessionId) {
        this._rafId = raf(tick);
      }
    };
    this._cancelRaf = () => {
      if (this._rafId != null) caf(this._rafId);
      this._rafId = null;
    };
    this._rafId = raf(tick);
  },

  _resetWorld() {
    const w = this._cssW;
    const h = this._cssH;
    this._playing = true;
    this._score = 0;
    this._vy = 0;
    this._startMs = Date.now();
    this._bx = w * 0.26;
    this._by = h * 0.5;
    this._br = Math.max(6, Math.min(w, h) * 0.038);
    this._obstacles = [];
    this._spawnObstacle(true);
  },

  _spawnObstacle(initial) {
    const w = this._cssW;
    const h = this._cssH;
    const kind = Math.floor(Math.random() * this._imgObs.length);
    const img = this._imgObs[kind];
    const drawH = h;
    const drawW = drawH * (img.width / img.height);
    const ow = Math.max(w * OBSTACLE_WIDTH_FRAC, drawW * 0.85);
    const oh = drawH;
    const x = initial ? w + ow * 0.3 : w + ow + Math.random() * w * 0.12;
    const fr = GAP_FRACS[kind] || GAP_FRACS[0];
    this._obstacles.push({
      x,
      kind,
      w: ow,
      h: oh,
      gapStart: fr.gapStart,
      gapEnd: fr.gapEnd,
      passed: false,
    });
  },

  _gameOver() {
    this._running = false;
    this._playing = false;
    this._teardownRaf();
    this._canvas = null;
    this._ctx = null;
    const s = this._score;
    this.setData({
      overlay: "over",
      lastScore: s,
      score: s,
    });
  },

  _step(dt) {
    const w = this._cssW;
    const h = this._cssH;
    const ctx = this._ctx;

    const elapsed = (Date.now() - this._startMs) / 1000;
    const runSpeed = Math.min(
      MAX_RUN,
      BASE_RUN + this._score * RUN_PER_SCORE + elapsed * RUN_PER_SEC
    );

    this._vy += GRAVITY * dt;
    this._by += this._vy * dt;

    if (this._invulnLeft > 0) {
      this._invulnLeft -= dt;
    }

    const ceiling = h * CEILING_FRAC;
    const ground = h * GROUND_FRAC;
    if (
      this._invulnLeft <= 0 &&
      (this._by - this._br < ceiling || this._by + this._br > ground)
    ) {
      this._gameOver();
      return;
    }

    for (let i = 0; i < this._obstacles.length; i++) {
      this._obstacles[i].x -= runSpeed * dt;
    }

    while (this._obstacles.length && this._obstacles[0].x + this._obstacles[0].w < -40) {
      this._obstacles.shift();
    }

    let spawnGap = Math.max(
      MIN_SPAWN_GAP,
      MIN_SPAWN_GAP + 140 - this._score * SPAWN_GAP_SHRINK_PER_SCORE
    );
    spawnGap = Math.min(spawnGap, Math.max(120, w * 0.55));
    const last = this._obstacles[this._obstacles.length - 1];
    const spawnLine = w - spawnGap;
    if (!last || last.x + last.w < spawnLine) {
      this._spawnObstacle(false);
    }

    const bx = this._bx;
    const by = this._by;
    const br = this._br;

    for (let i = 0; i < this._obstacles.length; i++) {
      const o = this._obstacles[i];
      const ox = o.x;
      const ow = o.w;
      const gapTop = o.h * o.gapStart;
      const gapBot = o.h * o.gapEnd;

      if (!o.passed && bx > ox + ow * 0.5) {
        o.passed = true;
        this._score += 1;
        this.setData({ score: this._score });
      }

      if (
        this._invulnLeft <= 0 &&
        bx + br > ox &&
        bx - br < ox + ow
      ) {
        if (by - br < gapTop || by + br > gapBot) {
          this._gameOver();
          return;
        }
      }
    }

    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < this._obstacles.length; i++) {
      const o = this._obstacles[i];
      const img = this._imgObs[o.kind];
      ctx.drawImage(img, o.x, 0, o.w, o.h);
    }

    const pw = this._imgPlayer.width;
    const ph = this._imgPlayer.height;
    const pScale = (this._br * 2.2) / Math.max(ph, 1);
    const pdw = pw * pScale;
    const pdh = ph * pScale;
    ctx.drawImage(this._imgPlayer, bx - pdw / 2, by - pdh / 2, pdw, pdh);

    const fs = Math.max(18, Math.floor(w * 0.055));
    ctx.font = "bold " + fs + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tx = w * 0.5;
    const ty = h * 0.1;
    const scoreStr = String(this._score);
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = Math.max(3, fs * 0.12);
    ctx.strokeText(scoreStr, tx, ty);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(scoreStr, tx, ty);
  },
});
