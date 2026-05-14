/**
 * Flappy 式小程序：单 canvas + 纯几何（圆鸟 + 矩形管），不依赖 PNG，避免素材加载/不绘制问题。
 * 状态：menu → playing → gameover（点按循环）
 */
const GRAVITY = 1800;
const FLAP_VY = -560;
const PIPE_W_FRAC = 0.13;
const PIPE_GAP_FRAC = 0.26;
const PIPE_SPAWN_FRAC = 0.42;
const BASE_PIPE_SPEED = 210;
const MAX_PIPE_SPEED = 420;
const MIN_CANVAS = 48;

Page({
  data: {},

  onUnload() {
    this._stopLoop();
  },

  onReady() {
    this._booted = false;
    wx.nextTick(() => this._initCanvas(0));
  },

  _stopLoop() {
    this._running = false;
    if (this._cancelRaf) {
      this._cancelRaf();
      this._cancelRaf = null;
    }
  },

  onTap() {
    const st = this._gameState;
    if (st === "menu") {
      this._startPlaying();
      return;
    }
    if (st === "gameover") {
      this._resetRound();
      this._gameState = "menu";
      this._drawFrame();
      return;
    }
    if (st === "playing") {
      const t = Date.now();
      if (t - (this._lastFlap || 0) < 80) return;
      this._lastFlap = t;
      this._birdVy = FLAP_VY;
    }
  },

  _initCanvas(retry) {
    const n = typeof retry === "number" ? retry : 0;
    const query = wx.createSelectorQuery().in(this);
    query
      .select("#gameCanvas")
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          if (n < 25) setTimeout(() => this._initCanvas(n + 1), 40);
          else wx.showToast({ title: "画布未就绪", icon: "none" });
          return;
        }
        const canvas = res[0].node;
        let cw = res[0].width;
        let ch = res[0].height;
        const win =
          typeof wx.getWindowInfo === "function"
            ? wx.getWindowInfo()
            : wx.getSystemInfoSync();
        if (cw < MIN_CANVAS) cw = Math.floor(win.windowWidth || 375);
        if (ch < MIN_CANVAS) {
          ch = Math.floor(
            (win.windowHeight || 667) - (win.statusBarHeight || 0) - 48
          );
        }

        const dpr = win.pixelRatio || 1;
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
        const ctx = canvas.getContext("2d");
        ctx.scale(dpr, dpr);

        this._canvas = canvas;
        this._ctx = ctx;
        this._W = cw;
        this._H = ch;
        this._booted = true;

        this._gameState = "menu";
        this._lastT = Date.now();
        this._drawFrame();
      });
  },

  _resetRound() {
    const w = this._W;
    const h = this._H;
    this._birdX = w * 0.28;
    this._birdY = h * 0.42;
    this._birdR = Math.max(10, Math.min(w, h) * 0.035);
    this._birdVy = 0;
    this._pipes = [];
    this._score = 0;
    this._groundScroll = 0;
    this._startMs = Date.now();
  },

  _startPlaying() {
    if (!this._booted || !this._ctx) return;
    this._stopLoop();
    this._resetRound();
    this._spawnPipe();
    this._gameState = "playing";
    this._running = true;
    this._lastT = Date.now();

    const canvas = this._canvas;
    const raf =
      canvas && canvas.requestAnimationFrame
        ? (cb) => canvas.requestAnimationFrame(cb)
        : (cb) => setTimeout(() => cb(Date.now()), 16);
    const caf =
      canvas && canvas.cancelAnimationFrame
        ? (id) => canvas.cancelAnimationFrame(id)
        : clearTimeout;

    const loop = () => {
      if (!this._running) return;
      const now = Date.now();
      const dt = Math.min(0.05, (now - this._lastT) / 1000);
      this._lastT = now;
      this._tick(dt);
      if (this._running) {
        this._rafId = raf(loop);
      }
    };
    this._cancelRaf = () => {
      if (this._rafId != null) caf(this._rafId);
      this._rafId = null;
    };
    this._rafId = raf(loop);
  },

  _tick(dt) {
    const w = this._W;
    const h = this._H;
    const elapsed = (Date.now() - this._startMs) / 1000;
    const pipeSpeed = Math.min(
      MAX_PIPE_SPEED,
      BASE_PIPE_SPEED + this._score * 12 + elapsed * 25
    );

    this._birdVy += GRAVITY * dt;
    this._birdY += this._birdVy * dt;

    const margin = 4;
    if (this._birdY - this._birdR < margin || this._birdY + this._birdR > h - margin) {
      this._gameOver();
      return;
    }

    for (let i = 0; i < this._pipes.length; i++) {
      this._pipes[i].x -= pipeSpeed * dt;
    }
    while (this._pipes.length && this._pipes[0].x + this._pipes[0].w < -20) {
      this._pipes.shift();
    }

    const needW = w * PIPE_SPAWN_FRAC;
    const last = this._pipes[this._pipes.length - 1];
    if (!last || last.x < w - needW) {
      this._spawnPipe();
    }

    const bx = this._birdX;
    const by = this._birdY;
    const br = this._birdR;

    for (let j = 0; j < this._pipes.length; j++) {
      const p = this._pipes[j];
      const gapTop = p.gapY0;
      const gapBot = p.gapY1;

      if (!p.passed && bx > p.x + p.w) {
        p.passed = true;
        this._score += 1;
      }

      const overlapX = bx + br > p.x && bx - br < p.x + p.w;
      if (overlapX) {
        if (by - br < gapTop || by + br > gapBot) {
          this._gameOver();
          return;
        }
      }
    }

    this._groundScroll = ((this._groundScroll || 0) + pipeSpeed * dt) % 400;

    this._drawGame();
  },

  _spawnPipe() {
    const w = this._W;
    const h = this._H;
    const pw = Math.max(36, w * PIPE_W_FRAC);
    const gap = Math.max(110, h * PIPE_GAP_FRAC);
    const minTop = h * 0.12;
    const maxTop = h * 0.72 - gap;
    const gapY0 = minTop + Math.random() * Math.max(8, maxTop - minTop);
    const gapY1 = gapY0 + gap;
    this._pipes.push({
      x: w + 8,
      w: pw,
      gapY0: gapY0,
      gapY1: gapY1,
      passed: false,
    });
  },

  _gameOver() {
    this._stopLoop();
    this._gameState = "gameover";
    this._drawFrame();
  },

  _drawFrame() {
    if (!this._ctx) return;
    if (this._gameState === "menu") {
      this._drawMenu();
      return;
    }
    if (this._gameState === "gameover") {
      this._drawGameOver();
      return;
    }
  },

  _drawMenu() {
    const ctx = this._ctx;
    const w = this._W;
    const h = this._H;
    this._drawSkyAndGround(ctx, w, h, 0);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, h * 0.32, w, h * 0.36);
    ctx.fillStyle = "#fff";
    ctx.font = "bold " + Math.floor(w * 0.065) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("飞鼠闯关", w * 0.5, h * 0.4);
    ctx.font = Math.floor(w * 0.04) + "px sans-serif";
    ctx.fillText("点按屏幕开始", w * 0.5, h * 0.52);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = Math.floor(w * 0.032) + "px sans-serif";
    ctx.fillText("再点按 = 向上飞", w * 0.5, h * 0.58);
  },

  _drawGameOver() {
    const ctx = this._ctx;
    const w = this._W;
    const h = this._H;
    this._drawSkyAndGround(ctx, w, h, 0);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, h * 0.3, w, h * 0.4);
    ctx.fillStyle = "#fff";
    ctx.font = "bold " + Math.floor(w * 0.055) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("本轮结束", w * 0.5, h * 0.42);
    ctx.font = Math.floor(w * 0.04) + "px sans-serif";
    ctx.fillText("得分 " + this._score, w * 0.5, h * 0.5);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = Math.floor(w * 0.034) + "px sans-serif";
    ctx.fillText("点按再来", w * 0.5, h * 0.58);
  },

  _drawSkyAndGround(ctx, w, h, groundScroll) {
    const g0 = h * 0.82;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, g0);
    skyGrad.addColorStop(0, "#81d4fa");
    skyGrad.addColorStop(1, "#4fc3f7");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, g0);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let c = 0; c < 5; c++) {
      const cx = (c * w) / 4.2 + (groundScroll * 0.08) % (w * 0.3);
      ctx.beginPath();
      ctx.arc(cx % (w + 80) - 40, g0 * 0.55, w * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    const gh = h - g0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, g0, w, gh);
    ctx.clip();
    const stripe = 16;
    const off = groundScroll % (stripe * 2);
    for (let sx = -off - stripe * 6; sx < w + stripe * 8; sx += stripe * 2) {
      ctx.fillStyle = "#7cb342";
      ctx.beginPath();
      ctx.moveTo(sx, g0);
      ctx.lineTo(sx + stripe * 2, h);
      ctx.lineTo(sx + stripe, h);
      ctx.lineTo(sx - stripe, g0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#558b2f";
      ctx.beginPath();
      ctx.moveTo(sx + stripe, g0);
      ctx.lineTo(sx + stripe * 3, h);
      ctx.lineTo(sx + stripe * 2, h);
      ctx.lineTo(sx, g0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  _drawGame() {
    const ctx = this._ctx;
    const w = this._W;
    const h = this._H;
    const gs = this._groundScroll || 0;

    ctx.clearRect(0, 0, w, h);
    this._drawSkyAndGround(ctx, w, h, gs);

    ctx.fillStyle = "#5d4037";
    ctx.strokeStyle = "#3e2723";
    ctx.lineWidth = 2;
    for (let i = 0; i < this._pipes.length; i++) {
      const p = this._pipes[i];
      const x = p.x;
      const pw = p.w;
      const gt = p.gapY0;
      const gb = p.gapY1;
      ctx.fillRect(x, 0, pw, gt);
      ctx.strokeRect(x, 0, pw, gt);
      ctx.fillRect(x, gb, pw, h - gb);
      ctx.strokeRect(x, gb, pw, h - gb);
      ctx.fillStyle = "#66bb6a";
      ctx.fillRect(x - 1, gt - 6, pw + 2, 8);
      ctx.fillRect(x - 1, gb - 2, pw + 2, 8);
      ctx.fillStyle = "#5d4037";
    }

    const bx = this._birdX;
    const by = this._birdY;
    const br = this._birdR;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = "#ffcc33";
    ctx.fill();
    ctx.strokeStyle = "#f57f17";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#333";
    ctx.beginPath();
    ctx.arc(bx + br * 0.25, by - br * 0.15, br * 0.12, 0, Math.PI * 2);
    ctx.fill();

    const fs = Math.max(18, Math.floor(w * 0.055));
    ctx.font = "bold " + fs + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tx = w * 0.5;
    const ty = h * 0.09;
    const str = String(this._score);
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = Math.max(3, fs * 0.12);
    ctx.strokeText(str, tx, ty);
    ctx.fillStyle = "#fff";
    ctx.fillText(str, tx, ty);
  },
});
