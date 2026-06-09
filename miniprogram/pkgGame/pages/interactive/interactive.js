// pages/interactive/interactive.js — Flappy Bird 逻辑：画布 / 小鸟 / 管道 / 碰撞与计分

const {
  FLAPPY_BGM_FILE_ID,
  FLAPPY_BGM_VOLUME,
} = require("../../config/gameBgm");
const { resolvePlayableMediaUrl } = require("../../utils/cloudMedia");

const STATE = {
  WAITING: 'waiting',
  PLAYING: 'playing',
  OVER: 'over',
}

// 贴图里碰撞圆心相对整张图的位置（0~1），对准桃子身体中心；翅膀不参与碰撞
const BIRD_TEXTURE_ANCHOR_U = 0.57
const BIRD_TEXTURE_ANCHOR_V = 0.53
// 黑底未做 Alpha 时：RGB 同时 ≤ 该值视为背景抠透明
const BIRD_KEY_BLACK_RGB_MAX = 40

// 程序化木柱：左暗右亮像素纹理（仿参考图，非贴图）
const WOOD_STOPS = [
  [0, '#3a2014'],
  [0.2, '#5a3018'],
  [0.42, '#8a4c22'],
  [0.65, '#c0682c'],
  [0.85, '#e8a038'],
  [1, '#f8dc68'],
]
const WOOD_OUTLINE = '#1a1008'

Page({
  canvas: null,
  ctx: null,
  dpr: 1,
  width: 0,
  height: 0,
  rafId: null,
  loopRunning: false,
  bgImage: null,
  birdImage: null,
  birdChromaCanvas: null,
  /** @type {WechatMiniprogram.InnerAudioContext | null} */
  _bgm: null,
  _bgmShouldPlay: false,
  _bgmLoading: false,

  bird: null,
  pipes: [],
  score: 0,
  gameState: STATE.WAITING,
  lastPipeSpawn: 0,
  pipeSpawnInterval: 1800,

  onLoad() {},

  onReady() {
    const query = wx.createSelectorQuery()
    query
      .select('#gameCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) return
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        const sys = wx.getSystemInfoSync()
        const dpr = sys.pixelRatio || 1
        const w = res[0].width
        const h = res[0].height
        canvas.width = w * dpr
        canvas.height = h * dpr
        ctx.scale(dpr, dpr)

        this.canvas = canvas
        this.ctx = ctx
        this.dpr = dpr
        this.width = w
        this.height = h

        this.resetBird()
        this.pipes = []
        this.score = 0
        this.gameState = STATE.WAITING
        this.lastPipeSpawn = 0

        wx.createSelectorQuery()
          .select('#birdChromaCanvas')
          .fields({ node: true, size: true })
          .exec((r2) => {
            if (r2 && r2[0] && r2[0].node) {
              this.birdChromaCanvas = r2[0].node
            }
            this.loadBackgroundImage()
            this.loadBirdImage()
            this.initBgm()
            this.startLoop()
          })
      })
  },

  onUnload() {
    this.stopLoop()
    this.destroyBgm()
  },

  onHide() {
    this.stopLoop()
    this.pauseBgm()
  },

  onShow() {
    if (this.canvas && this.ctx && !this.loopRunning) {
      this.startLoop()
    }
    this.playBgm()
  },

  /**
   * 从云存储 fileID 加载并循环播放背景音乐
   */
  initBgm() {
    const fileId = String(FLAPPY_BGM_FILE_ID || "").trim();
    if (!fileId || this._bgmLoading) return;
    this._bgmLoading = true;
    resolvePlayableMediaUrl(fileId)
      .then((url) => {
        this.attachBgm(url);
        this.playBgm();
      })
      .catch((err) => {
        console.warn("[interactive] 背景音乐加载失败", err);
      })
      .finally(() => {
        this._bgmLoading = false;
      });
  },

  /** @param {string} src 可播放的 https 临时链或本地路径 */
  attachBgm(src) {
    this.destroyBgm();
    const ctx = wx.createInnerAudioContext();
    this._bgm = ctx;
    ctx.src = src;
    ctx.loop = true;
    ctx.volume =
      typeof FLAPPY_BGM_VOLUME === "number"
        ? Math.min(1, Math.max(0, FLAPPY_BGM_VOLUME))
        : 0.42;
    ctx.obeyMuteSwitch = false;
    ctx.onError((err) => {
      console.warn("[interactive] bgm play error", err);
    });
    if (this._bgmShouldPlay) {
      try {
        ctx.play();
      } catch (e) {
        console.warn("[interactive] bgm play", e);
      }
    }
  },

  playBgm() {
    this._bgmShouldPlay = true;
    if (this._bgm) {
      try {
        this._bgm.play();
      } catch (e) {
        console.warn("[interactive] bgm resume", e);
      }
    }
  },

  pauseBgm() {
    this._bgmShouldPlay = false;
    if (this._bgm) {
      try {
        this._bgm.pause();
      } catch (e) {
        console.warn("[interactive] bgm pause", e);
      }
    }
  },

  destroyBgm() {
    this._bgmShouldPlay = false;
    if (this._bgm) {
      try {
        this._bgm.stop();
        this._bgm.destroy();
      } catch (e) {
        console.warn("[interactive] destroyBgm", e);
      }
      this._bgm = null;
    }
  },

  loadBackgroundImage() {
    const canvas = this.canvas
    if (!canvas) return
    const img = canvas.createImage()
    img.onload = () => {
      this.bgImage = img
    }
    img.onerror = () => {
      this.bgImage = null
    }
    img.src = '/pkgGame/images/flappy-bg.jpg'
  },

  /**
   * 贴图里应抠成透明的像素：纯黑/近黑底、天蓝 UI 同色、整块浅青底（人物暖色高 R 一般不命中）
   */
  birdPixelShouldBeTransparent(r, g, b) {
    const thr = BIRD_KEY_BLACK_RGB_MAX
    if (r <= thr && g <= thr && b <= thr) return true
    const sr = 112
    const sg = 197
    const sb = 206
    const dr = r - sr
    const dg = g - sg
    const db = b - sb
    if (dr * dr + dg * dg + db * db <= 72 * 72) return true
    if (r <= 158 && b >= 165 && g >= 148 && b - r >= 26) return true
    return false
  },

  fillBirdChromaPixels(octx, img, w, h) {
    if (!octx || typeof octx.getImageData !== 'function') return false
    octx.clearRect(0, 0, w, h)
    octx.drawImage(img, 0, 0, w, h)
    let imageData
    try {
      imageData = octx.getImageData(0, 0, w, h)
    } catch (e2) {
      return false
    }
    const d = imageData.data
    // 检测是否已自带 Alpha（抠图 PNG），有则直接使用原图
    for (let i = 3; i < d.length; i += 4) {
      if (d[i] < 255) return false
    }
    for (let i = 0; i < d.length; i += 4) {
      if (this.birdPixelShouldBeTransparent(d[i], d[i + 1], d[i + 2])) {
        d[i + 3] = 0
      }
    }
    octx.putImageData(imageData, 0, 0)
    return true
  },

  /**
   * 抠掉黑底 / 天蓝底，成功返回可 drawImage 的画布（离屏或备用节点），失败返回 null
   */
  buildBirdTextureTransparent(img) {
    const w = Math.floor(img.width)
    const h = Math.floor(img.height)
    if (!(w > 0 && h > 0)) return null
    const maxSide = 1024
    if (w > maxSide || h > maxSide) {
      return null
    }
    if (typeof wx.createOffscreenCanvas === 'function') {
      try {
        const off = wx.createOffscreenCanvas({ type: '2d', width: w, height: h })
        const octx = off.getContext('2d')
        if (this.fillBirdChromaPixels(octx, img, w, h)) return off
      } catch (e) {
        /* 走备用画布 */
      }
    }
    const node = this.birdChromaCanvas
    if (node) {
      try {
        node.width = w
        node.height = h
      } catch (e) {
        return null
      }
      const octx = node.getContext('2d')
      if (this.fillBirdChromaPixels(octx, img, w, h)) return node
    }
    return null
  },

  loadBirdImage() {
    const canvas = this.canvas
    if (!canvas) return
    const img = canvas.createImage()
    img.onload = () => {
      const keyed = this.buildBirdTextureTransparent(img)
      this.birdImage = keyed || img
    }
    img.onerror = () => {
      this.birdImage = null
    }
    img.src = '/pkgGame/images/bird.png'
  },

  drawBackground(ctx, w, h) {
    const img = this.bgImage
    if (img && img.width > 0) {
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, 0, 0, w, h)
      ctx.restore()
      return
    }
    ctx.fillStyle = '#2a3238'
    ctx.fillRect(0, 0, w, h)
  },

  resetBird() {
    const m = Math.min(this.width, this.height)
    // 碰撞圆跟随新贴图体型，比旧版小圆放大到约 2 倍
    const hitR = m * 0.048
    const drawSize = hitR * 2.88
    this.bird = {
      x: this.width * 0.28,
      y: this.height * 0.45,
      hitR,
      drawSize,
      vy: 0,
      // 每帧重力偏小、起跳初速度偏小 → 跳得低、下落更缓
      gravity: Math.max(0.038, this.height * 0.0002),
      jumpVy: -Math.max(3.5, this.height * 0.007),
    }
  },

  spawnPipe(now) {
    const gap = this.height * 0.26
    const minTop = this.height * 0.08
    const maxTop = this.height - gap - minTop
    const topHeight = minTop + Math.random() * (maxTop - minTop)
    this.pipes.push({
      x: this.width + 8,
      topHeight,
      gap,
      width: Math.max(58, this.width * 0.17),
      speed: Math.max(2.2, this.width * 0.006),
      passed: false,
    })
    this.lastPipeSpawn = now
  },

  stopLoop() {
    this.loopRunning = false
    if (this.canvas && this.rafId != null) {
      this.canvas.cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  },

  startLoop() {
    if (!this.canvas || !this.ctx || this.loopRunning) return
    this.loopRunning = true
    const loop = () => {
      if (!this.loopRunning) return
      this.tick()
      this.rafId = this.canvas.requestAnimationFrame(loop)
    }
    this.rafId = this.canvas.requestAnimationFrame(loop)
  },

  tick() {
    const ctx = this.ctx
    const w = this.width
    const h = this.height
    const bird = this.bird
    const now = Date.now()

    this.drawBackground(ctx, w, h)

    if (this.gameState === STATE.PLAYING) {
      bird.vy += bird.gravity
      bird.y += bird.vy

      if (bird.y - bird.hitR <= 0 || bird.y + bird.hitR >= h) {
        this.gameOver()
      }

      if (now - this.lastPipeSpawn > this.pipeSpawnInterval) {
        this.spawnPipe(now)
      }

      for (let i = this.pipes.length - 1; i >= 0; i--) {
        const p = this.pipes[i]
        p.x -= p.speed

        if (!p.passed && bird.x > p.x + p.width) {
          p.passed = true
          this.score += 1
        }

        if (p.x + p.width < -20) {
          this.pipes.splice(i, 1)
        }
      }

      this.checkCollisions()
    }

    this.drawPipes(ctx)
    this.drawBird(ctx)
    if (this.gameState === STATE.WAITING) {
      this._drawStartUI(ctx, w, h)
    } else if (this.gameState === STATE.PLAYING) {
      this._drawHUD(ctx, w, h)
    } else if (this.gameState === STATE.OVER) {
      this._drawOverUI(ctx, w, h)
    }
  },

  checkCollisions() {
    const bird = this.bird
    const bx = bird.x
    const by = bird.y
    const br = bird.hitR

    for (const p of this.pipes) {
      if (bx + br <= p.x || bx - br >= p.x + p.width) continue
      const gapTop = p.topHeight
      const gapBottom = p.topHeight + p.gap
      if (by - br < gapTop || by + br > gapBottom) {
        this.gameOver()
        return
      }
    }
  },

  gameOver() {
    if (this.gameState !== STATE.PLAYING) return
    this.gameState = STATE.OVER
    // 小鸟死亡时停止背景音乐
    this.pauseBgm()
  },

  drawBird(ctx) {
    const b = this.bird
    const img = this.birdImage
    if (img && img.width > 0) {
      const S = b.drawSize
      const left = b.x - S * BIRD_TEXTURE_ANCHOR_U
      const top = b.y - S * BIRD_TEXTURE_ANCHOR_V
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, left, top, S, S)
      ctx.restore()
      return
    }
    ctx.fillStyle = '#f7dc6f'
    ctx.strokeStyle = '#d4ac0d'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.hitR, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  },

  pipeHash(a, b, c) {
    let n = (a * 374761393 + b * 668265263 + (c | 0) * 1274126177) | 0
    n = ((n >> 13) ^ n) | 0
    return ((n * (n * n * 60493 + 19990303)) >>> 0) / 4294967296
  },

  woodColorAt(u, v, jitter) {
    let c = WOOD_STOPS[0][1]
    for (let i = 1; i < WOOD_STOPS.length; i++) {
      if (u >= WOOD_STOPS[i - 1][0]) c = WOOD_STOPS[i][1]
    }
    if (v < 0.1) {
      const hi = WOOD_STOPS[WOOD_STOPS.length - 1][1]
      return jitter > 0.55 ? hi : c
    }
    if (jitter > 0.78) {
      const idx = WOOD_STOPS.findIndex((s) => s[1] === c)
      if (idx > 0) return WOOD_STOPS[idx - 1][1]
    } else if (jitter < 0.12 && u < 0.9) {
      const idx = WOOD_STOPS.findIndex((s) => s[1] === c)
      if (idx >= 0 && idx < WOOD_STOPS.length - 1) return WOOD_STOPS[idx + 1][1]
    }
    return c
  },

  drawWoodBody(ctx, x, y, w, h, seed, brighter) {
    const cell = Math.max(4, Math.round(w / 10), Math.round(h / 52))
    const inset = 2
    const bx = x + inset
    const by = y + inset
    const bw = Math.max(cell, w - inset * 2)
    const bh = Math.max(cell, h - inset * 2)
    const cols = Math.ceil(bw / cell)
    const rows = Math.ceil(bh / cell)

    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = WOOD_OUTLINE
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h))

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = bx + col * cell
        const py = by + row * cell
        const pw = Math.min(cell, bx + bw - px)
        const ph = Math.min(cell, by + bh - py)
        const stagger = (row & 1) * 0.12
        const u = Math.min(1, (col + stagger + 0.5) / cols)
        const v = (row + 0.5) / rows
        const jitter = this.pipeHash(col, row, seed)
        let color = this.woodColorAt(u, v, jitter)
        if (brighter) {
          const lift = this.pipeHash(col + 7, row + 3, seed)
          color = lift > 0.4 ? WOOD_STOPS[WOOD_STOPS.length - 1][1] : WOOD_STOPS[WOOD_STOPS.length - 2][1]
        }
        ctx.fillStyle = color
        ctx.fillRect(Math.floor(px), Math.floor(py), Math.ceil(pw), Math.ceil(ph))
      }
    }
    ctx.restore()
  },

  drawWoodLip(ctx, x, y, w, h, seed) {
    this.drawWoodBody(ctx, x, y, w, h, seed + 17, true)
    ctx.save()
    ctx.imageSmoothingEnabled = false
    const band = Math.max(2, Math.floor(h * 0.22))
    ctx.fillStyle = '#fff4c0'
    ctx.fillRect(Math.floor(x + 3), Math.floor(y + 2), Math.ceil(w - 6), band)
    ctx.fillStyle = WOOD_OUTLINE
    ctx.lineWidth = 2
    ctx.strokeRect(Math.floor(x) + 0.5, Math.floor(y) + 0.5, Math.ceil(w) - 1, Math.ceil(h) - 1)
    ctx.restore()
  },

  drawWoodColumn(ctx, x, y, w, h, seed, mouth) {
    if (h <= 0) return
    const lipH = Math.max(10, Math.round(w * 0.24))
    const flare = w * 0.07
    const lx = x - flare
    const lw = w + flare * 2

    if (mouth === 'bottom') {
      const bodyH = Math.max(0, h - lipH)
      if (bodyH > 0) this.drawWoodBody(ctx, x, y, w, bodyH, seed, false)
      this.drawWoodLip(ctx, lx, y + bodyH, lw, lipH, seed)
      return
    }
    if (mouth === 'top') {
      const bodyH = Math.max(0, h - lipH)
      this.drawWoodLip(ctx, lx, y, lw, lipH, seed)
      if (bodyH > 0) this.drawWoodBody(ctx, x, y + lipH, w, bodyH, seed, false)
      return
    }
    this.drawWoodBody(ctx, x, y, w, h, seed, false)
  },

  drawPipes(ctx) {
    for (const p of this.pipes) {
      const gapY = p.topHeight + p.gap
      const seed = Math.floor(p.x * 0.7) ^ (p.topHeight | 0)
      this.drawWoodColumn(ctx, p.x, 0, p.width, p.topHeight, seed, 'bottom')
      this.drawWoodColumn(
        ctx,
        p.x,
        gapY,
        p.width,
        this.height - gapY,
        seed + 31,
        'top'
      )
    }
  },

  drawScore(ctx) {
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#2c3e50'
    ctx.lineWidth = 4
    ctx.font = 'bold 36px sans-serif'
    ctx.textAlign = 'center'
    const text = String(this.score)
    ctx.strokeText(text, this.width / 2, 56)
    ctx.fillText(text, this.width / 2, 56)
  },

  /* ================================================================
     绘制工具
     ================================================================ */

  _roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y)
    ctx.arcTo(x + w, y, x + w, y + r, r)
    ctx.lineTo(x + w, y + h - r)
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
    ctx.lineTo(x + r, y + h)
    ctx.arcTo(x, y + h, x, y + h - r, r)
    ctx.lineTo(x, y + r)
    ctx.arcTo(x, y, x + r, y, r)
    ctx.closePath()
  },

  /* ================================================================
     绘制 — 开始界面
     ================================================================ */

  _drawStartUI(ctx, w, h) {
    /* 半透明遮罩 */
    ctx.fillStyle = 'rgba(247, 242, 232, 0.85)'
    ctx.fillRect(0, 0, w, h)

    /* 装饰光晕 */
    const pulse = 0.3 + Math.sin(Date.now() * 0.002) * 0.1
    const glow = ctx.createRadialGradient(w / 2, h * 0.25, 0, w / 2, h * 0.25, Math.min(w, h) * 0.25)
    glow.addColorStop(0, `rgba(196, 92, 72, ${pulse * 0.08})`)
    glow.addColorStop(1, 'rgba(196, 92, 72, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)

    /* 卡片 */
    const cardW = Math.min(w * 0.72, 480)
    const cardH = cardW * 1.0
    const cx = (w - cardW) / 2, cy = (h - cardH) / 2 - cardH * 0.05
    const cr = 16

    ctx.fillStyle = 'rgba(43,43,43,0.06)'
    this._roundRect(ctx, cx + 4, cy + 4, cardW, cardH, cr)
    ctx.fill()

    ctx.fillStyle = '#f5efe3'
    this._roundRect(ctx, cx, cy, cardW, cardH, cr)
    ctx.fill()

    ctx.strokeStyle = 'rgba(47,74,111,0.2)'
    ctx.lineWidth = 2
    this._roundRect(ctx, cx, cy, cardW, cardH, cr)
    ctx.stroke()

    /* 上装饰线 */
    ctx.fillStyle = '#c45c48'
    ctx.fillRect(cx + cardW * 0.2, cy + 18, cardW * 0.6, 3)

    /* 图标 */
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const iconR = cardW * 0.1
    ctx.beginPath()
    ctx.arc(w / 2, cy + cardH * 0.16, iconR, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(196, 92, 72, 0.08)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(196, 92, 72, 0.2)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.font = `${cardW * 0.13}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#c45c48'
    ctx.fillText('饕', w / 2, cy + cardH * 0.16)

    /* 标题 */
    ctx.font = `bold ${cardW * 0.09}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#2b2b2b'
    ctx.fillText('帝江的旅行', w / 2, cy + cardH * 0.35)

    /* 副标题 */
    ctx.font = `${cardW * 0.042}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('饕餮化形 · 贪味亦贪人间烟火', w / 2, cy + cardH * 0.46)

    /* 分隔线 */
    ctx.strokeStyle = '#c45c48'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(w / 2 - 30, cy + cardH * 0.52)
    ctx.lineTo(w / 2 + 30, cy + cardH * 0.52)
    ctx.stroke()

    /* 描述 */
    ctx.font = `${cardW * 0.038}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('躲避木柱 · 穿越山海 · 飞向自由', w / 2, cy + cardH * 0.60)

    /* 开始按钮 */
    const btnW = cardW * 0.5
    const btnH = cardH * 0.1
    const btnX = (w - btnW) / 2
    const btnY = cy + cardH * 0.68
    ctx.fillStyle = '#c45c48'
    this._roundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    this._roundRect(ctx, btnX + 4, btnY + 3, btnW - 8, btnH * 0.4, btnH / 4)
    ctx.fill()

    ctx.font = `bold ${cardW * 0.05}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#f7f2e8'
    ctx.fillText('点击开始', w / 2, btnY + btnH / 2)

    /* 下装饰线 */
    ctx.fillStyle = '#c45c48'
    ctx.fillRect(cx + cardW * 0.2, cy + cardH - 21, cardW * 0.6, 3)

    /* 底部闪烁提示 */
    const p2 = 0.3 + Math.sin(Date.now() * 0.004) * 0.15
    ctx.globalAlpha = p2
    ctx.font = `${cardW * 0.035}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#c45c48'
    ctx.fillText('— 点击任意处开始 —', w / 2, cy + cardH + 36)
    ctx.globalAlpha = 1
  },

  /* ================================================================
     绘制 — HUD（游戏内计分）
     ================================================================ */

  _drawHUD(ctx, w, h) {
    /* 分数居中 */
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#2c3e50'
    ctx.lineWidth = 4
    ctx.font = `bold ${Math.min(w, h) * 0.055}px sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    const text = String(this.score)
    ctx.strokeText(text, w / 2, 14)
    ctx.fillText(text, w / 2, 14)

    /* 最高分（从 storage 读取——简易实现） */
    try {
      const best = wx.getStorageSyncSync ? wx.getStorageSyncSync('flappy_best') || 0 : 0
      if (best > 0) {
        ctx.globalAlpha = 0.5
        ctx.font = `${Math.min(w, h) * 0.03}px sans-serif`
        ctx.fillStyle = '#fff'
        ctx.strokeStyle = '#2c3e50'
        ctx.lineWidth = 2
        ctx.strokeText(`最高 ${best}`, w / 2, 14 + Math.min(w, h) * 0.06)
        ctx.fillText(`最高 ${best}`, w / 2, 14 + Math.min(w, h) * 0.06)
        ctx.globalAlpha = 1
      }
    } catch (e) { /* ignore */ }
  },

  /* ================================================================
     绘制 — 结束界面
     ================================================================ */

  _drawOverUI(ctx, w, h) {
    /* 半透明遮罩 */
    ctx.fillStyle = 'rgba(247, 242, 232, 0.88)'
    ctx.fillRect(0, 0, w, h)

    /* 暗角 */
    const vg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) * 0.6)
    vg.addColorStop(0, 'rgba(43,43,43,0)')
    vg.addColorStop(1, 'rgba(43,43,43,0.06)')
    ctx.fillStyle = vg
    ctx.fillRect(0, 0, w, h)

    /* 卡片 */
    const cardW = Math.min(w * 0.72, 480)
    const cardH = cardW * 1.05
    const cx = (w - cardW) / 2, cy = (h - cardH) / 2 - cardH * 0.03
    const cr = 16

    ctx.fillStyle = 'rgba(43,43,43,0.06)'
    this._roundRect(ctx, cx + 4, cy + 4, cardW, cardH, cr)
    ctx.fill()

    ctx.fillStyle = '#f5efe3'
    this._roundRect(ctx, cx, cy, cardW, cardH, cr)
    ctx.fill()

    ctx.strokeStyle = 'rgba(47,74,111,0.2)'
    ctx.lineWidth = 2
    this._roundRect(ctx, cx, cy, cardW, cardH, cr)
    ctx.stroke()

    /* 上装饰线 */
    ctx.fillStyle = '#c45c48'
    ctx.fillRect(cx + cardW * 0.2, cy + 18, cardW * 0.6, 3)

    /* 标题 */
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `bold ${cardW * 0.075}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#c45c48'
    ctx.fillText('游戏结束', w / 2, cy + cardH * 0.12)

    /* 分隔线 */
    ctx.strokeStyle = '#c45c48'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(w / 2 - 25, cy + cardH * 0.19)
    ctx.lineTo(w / 2 + 25, cy + cardH * 0.19)
    ctx.stroke()

    /* 得分 */
    ctx.font = `${cardW * 0.04}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('得分', w / 2, cy + cardH * 0.27)

    ctx.font = `bold ${cardW * 0.13}px sans-serif`
    ctx.fillStyle = '#2b2b2b'
    ctx.fillText(String(this.score), w / 2, cy + cardH * 0.38)

    /* 评价 */
    const label = this.score < 5 ? '初起飞翔'
      : this.score < 15 ? '穿云过柱'
      : this.score < 30 ? '山海行者'
      : this.score < 50 ? '饕餮之威'
      : '九天逍遥'

    ctx.font = `${cardW * 0.04}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('评价', w / 2, cy + cardH * 0.50)

    ctx.font = `bold ${cardW * 0.055}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#c45c48'
    ctx.fillText(label, w / 2, cy + cardH * 0.57)

    /* 重开按钮 */
    const btnW = cardW * 0.5
    const btnH = cardH * 0.1
    const btnX = (w - btnW) / 2
    const btnY = cy + cardH * 0.68
    ctx.fillStyle = '#c45c48'
    this._roundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    this._roundRect(ctx, btnX + 4, btnY + 3, btnW - 8, btnH * 0.4, btnH / 4)
    ctx.fill()

    ctx.font = `bold ${cardW * 0.05}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#f7f2e8'
    ctx.fillText('点击重来', w / 2, btnY + btnH / 2)

    /* 下装饰线 */
    ctx.fillStyle = '#c45c48'
    ctx.fillRect(cx + cardW * 0.2, cy + cardH - 21, cardW * 0.6, 3)

    /* 闪烁提示 */
    const pulse = 0.3 + Math.sin(Date.now() * 0.004) * 0.15
    ctx.globalAlpha = pulse
    ctx.font = `${cardW * 0.035}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#c45c48'
    ctx.fillText('— 点击任意处重来 —', w / 2, cy + cardH + 36)
    ctx.globalAlpha = 1
  },

  onTap() {
    if (!this.bird) return

    if (this.gameState === STATE.WAITING) {
      this.gameState = STATE.PLAYING
      this.pipes = []
      this.score = 0
      this.lastPipeSpawn = Date.now() - this.pipeSpawnInterval
      this.bird.vy = this.bird.jumpVy
      this.playBgm()
      return
    }

    if (this.gameState === STATE.PLAYING) {
      this.bird.vy = this.bird.jumpVy
      return
    }

    if (this.gameState === STATE.OVER) {
      this.resetBird()
      this.pipes = []
      this.score = 0
      this.gameState = STATE.PLAYING
      this.lastPipeSpawn = Date.now() - this.pipeSpawnInterval
      this.bird.vy = this.bird.jumpVy
      // 点击重开后恢复背景音乐
      this.playBgm()
    }
  },

  onShareAppMessage() {
    return {
      title: `飞一跳 · 得分 ${this.score}`,
    }
  },
})
