/**
 * 相柳的飞行 — 雷霆战机风格竖版射击游戏
 *
 * 敌人差异化：小鬼（1低HP）、飞蛇（2中HP）、水妖（3+高HP）
 * 难度随对局提升：刷新变快、敌人HP与体型递增
 * 待替换资源（用户后续提供图片后可取消注释对应加载逻辑）
 */

const {
  FLAPPY_BGM_FILE_ID,
  FLAPPY_BGM_VOLUME,
} = require("../../config/gameBgm");
const { resolvePlayableMediaUrl } = require("../../utils/cloudMedia");

const STATE = { START: 'start', PLAYING: 'playing', OVER: 'over' }

/** 敌人类型定义 */
const ENEMY_TYPES = [
  {
    id: 'ghost',
    label: '小鬼',
    baseHp: 1,
    sizeMin: 0.055, sizeMax: 0.075,
    speedMult: 1.0,
    minScore: 0,
  },
  {
    id: 'snake',
    label: '飞蛇',
    baseHp: 2,
    sizeMin: 0.075, sizeMax: 0.1,
    color: '#8b3f3a', lightColor: '#b05f4a',
    speedMult: 0.85,
    minScore: 5,
  },
  {
    id: 'demon',
    label: '水妖',
    baseHp: 3,
    sizeMin: 0.1, sizeMax: 0.14,
    color: '#3f4a6b', lightColor: '#5f6a8b',
    speedMult: 0.7,
    minScore: 10,
  },
]

function scale(s, w, h) {
  return Math.min(w, h) * s
}

function lighten(hex, amt) {
  let c = parseInt(hex.slice(1), 16)
  let r = Math.min(255, (c >> 16) + amt)
  let g = Math.min(255, ((c >> 8) & 0xff) + amt)
  let b = Math.min(255, (c & 0xff) + amt)
  return `rgb(${r},${g},${b})`
}

Page({
  data: {
    gameState: STATE.START,
    score: 0,
    hpPercent: 100,
    enemiesKilled: 0,
  },

  /* ---- 画布 ---- */
  canvas: null, ctx: null, dpr: 1,
  width: 0, height: 0,
  rafId: null, loopRunning: false,
  _canvasTop: 0, _canvasLeft: 0,
  bgImage: null,
  playerImage: null,
  enemyImages: null,

  /* ---- BGM ---- */
  /** @type {WechatMiniprogram.InnerAudioContext | null} */
  _bgm: null,
  _bgmShouldPlay: false,
  _bgmLoading: false,

  /* ---- 游戏状态 ---- */
  _state: STATE.START,
  score: 0,
  enemiesKilled: 0,
  _difficultyLevel: 1,

  /* ---- 玩家 ---- */
  player: null,
  _targetX: 0, _targetY: 0,

  /* ---- 实体池 ---- */
  bullets: [], enemies: [], particles: [],

  /* ---- 计时器 ---- */
  _lastShoot: 0, _lastSpawn: 0,

  /* ---- 难度参数 ---- */
  _spawnInterval: 1800,
  _enemySpeed: 1.4,

  /* ================================================================
     LIFECYCLE
     ================================================================ */

  onReady() {
    const q = wx.createSelectorQuery()
    q.select('#gameCanvas').fields({ node: true, size: true }).exec((res) => {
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

      wx.createSelectorQuery()
        .select('#gameCanvas')
        .boundingClientRect((rect) => {
          if (rect) {
            this._canvasTop = rect.top || 0
            this._canvasLeft = rect.left || 0
          }
        })
        .exec()

      this._initGame()
      this._loadBackgroundImage()
      this._loadPlayerImage()
      this._loadEnemyImages()
      this.initBgm()
      this.startLoop()
    })
  },

  onUnload() { this.stopLoop(); this.destroyBgm() },
  onHide() { this.stopLoop(); this.pauseBgm() },
  onShow() {
    if (this.canvas && this.ctx && !this.loopRunning) this.startLoop()
    this.playBgm()
  },

  _setState(s) {
    this._state = s
    this.setData({ gameState: s })
  },

  /* ================================================================
     BGM
     ================================================================ */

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
        console.warn("[xiangliuShooter] bgm load failed", err);
      })
      .finally(() => {
        this._bgmLoading = false;
      });
  },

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
      console.warn("[xiangliuShooter] bgm play error", err);
    });
    if (this._bgmShouldPlay) {
      try { ctx.play() } catch (e) { console.warn("[xiangliuShooter] bgm play", e) }
    }
  },

  playBgm() {
    this._bgmShouldPlay = true;
    if (this._bgm) {
      try { this._bgm.play() } catch (e) { console.warn("[xiangliuShooter] bgm resume", e) }
    }
  },

  pauseBgm() {
    this._bgmShouldPlay = false;
    if (this._bgm) {
      try { this._bgm.pause() } catch (e) { console.warn("[xiangliuShooter] bgm pause", e) }
    }
  },

  destroyBgm() {
    this._bgmShouldPlay = false;
    if (this._bgm) {
      try { this._bgm.stop(); this._bgm.destroy() } catch (e) { console.warn("[xiangliuShooter] destroyBgm", e) }
      this._bgm = null;
    }
  },

  /* ================================================================
     初始化 / 重置
     ================================================================ */

  _initGame() {
    this.score = 0
    this.enemiesKilled = 0
    this.bullets = []
    this.enemies = []
    this.particles = []
    this._spawnInterval = 1800
    this._enemySpeed = 1.4
    this._lastShoot = 0
    this._lastSpawn = 0
    this._difficultyLevel = 1

    const s = scale(0.08, this.width, this.height)
    this.player = {
      x: this.width / 2,
      y: this.height - this.height * 0.18,
      r: s / 2, size: s,
      hp: 5, maxHp: 5,
    }
    this._targetX = this.player.x
    this._targetY = this.player.y

    this.setData({
      gameState: STATE.START,
      score: 0,
      hpPercent: 100,
      enemiesKilled: 0,
    })
    this._state = STATE.START
  },

  _resetRound() {
    this.score = 0
    this.enemiesKilled = 0
    this.bullets = []
    this.enemies = []
    this.particles = []
    this._spawnInterval = 1800
    this._enemySpeed = 1.4
    this._lastShoot = 0
    this._lastSpawn = 0
    this._difficultyLevel = 1

    const s = scale(0.08, this.width, this.height)
    this.player.x = this.width / 2
    this.player.y = this.height - this.height * 0.18
    this.player.r = s / 2
    this.player.size = s
    this.player.hp = this.player.maxHp
    this._targetX = this.player.x
    this._targetY = this.player.y

    this.setData({ score: 0, hpPercent: 100, enemiesKilled: 0 })
  },

  /* ================================================================
     触摸控制（画布偏移修正）
     ================================================================ */

  onTouchStart(e) {
    /* 开始/结束 → 点击即玩 */
    if (this._state === STATE.START || this._state === STATE.OVER) {
      this._resetRound()
      this._setState(STATE.PLAYING)
      this.playBgm()
      return
    }
    this._updateTarget(e)
  },
  onTouchMove(e) {
    if (this._state !== STATE.PLAYING) return
    this._updateTarget(e)
  },
  onTouchEnd() {},

  _updateTarget(e) {
    const t = e.touches[0]
    if (!t) return
    this._targetX = t.clientX - this._canvasLeft
    this._targetY = t.clientY - this._canvasTop
  },

  /* ================================================================
     游戏循环
     ================================================================ */

  startLoop() {
    if (!this.canvas || !this.ctx || this.loopRunning) return
    this.loopRunning = true
    const loop = () => {
      if (!this.loopRunning) return
      this._tick(Date.now())
      this.rafId = this.canvas.requestAnimationFrame(loop)
    }
    this.rafId = this.canvas.requestAnimationFrame(loop)
  },

  stopLoop() {
    this.loopRunning = false
    if (this.canvas && this.rafId != null) {
      this.canvas.cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  },

  _tick(now) {
    const ctx = this.ctx, w = this.width, h = this.height

    this._drawBackground(ctx, w, h, now)

    if (this._state === STATE.PLAYING) {
      this._updatePlayer(now)
      this._updateBullets()
      this._updateEnemies()
      this._checkCollisions()
      this._spawnEnemies(now)
      this._updateParticles()
      this._updateDifficulty()
    }

    this._drawParticles(ctx)
    this._drawEnemies(ctx)
    this._drawBullets(ctx)
    this._drawPlayer(ctx, now)

    /* 场景UI叠加 */
    if (this._state === STATE.START) {
      this._drawStartUI(ctx, w, h, now)
    } else if (this._state === STATE.PLAYING) {
      this._drawHUD(ctx, w, h)
    } else if (this._state === STATE.OVER) {
      this._drawOverUI(ctx, w, h, now)
    }
  },

  /* ================================================================
     更新 — 玩家
     ================================================================ */

  _updatePlayer(now) {
    const p = this.player
    const dx = this._targetX - p.x
    const dy = this._targetY - p.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist > 1) {
      const speed = Math.min(this.width, this.height) * 0.012
      p.x += (dx / dist) * Math.min(dist, speed)
      p.y += (dy / dist) * Math.min(dist, speed)
    }
    const margin = p.r + 4
    p.x = Math.max(margin, Math.min(this.width - margin, p.x))
    p.y = Math.max(this.height * 0.25, Math.min(this.height - margin, p.y))

    /* 自动射击 */
    if (now - this._lastShoot > 220) {
      this._lastShoot = now
      this._spawnBullet(p.x, p.y - p.r)
    }
  },

  _spawnBullet(x, y) {
    this.bullets.push({
      x, y,
      r: scale(0.008, this.width, this.height),
      speed: scale(0.014, this.width, this.height),
    })
  },

  _updateBullets() {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      this.bullets[i].y -= this.bullets[i].speed
      if (this.bullets[i].y + this.bullets[i].r < 0) {
        this.bullets.splice(i, 1)
      }
    }
  },

  /* ================================================================
     更新 — 敌人（含类型权重与HP缩放）
     ================================================================ */

  _pickEnemyType() {
    const avail = ENEMY_TYPES.filter(t => this.score >= t.minScore)
    const weights = avail.map(t => {
      if (t.id === 'ghost') return Math.max(20, 60 - this.score * 0.5)
      if (t.id === 'snake') return Math.min(80, 40 + this.score * 0.3)
      return Math.min(80, Math.max(20, 20 + this.score * 0.5))
    })
    const total = weights.reduce((a, b) => a + b, 0)
    let r = Math.random() * total
    for (let i = 0; i < avail.length; i++) {
      r -= weights[i]
      if (r <= 0) return avail[i]
    }
    return avail[avail.length - 1]
  },

  _spawnEnemies(now) {
    if (now - this._lastSpawn < this._spawnInterval) return
    this._lastSpawn = now

    const margin = scale(0.08, this.width, this.height)
    const x = margin + Math.random() * (this.width - margin * 2)
    const type = this._pickEnemyType()

    /* HP 随难度递增（每 20 分 +1，上限与类型挂钩） */
    const hpBonus = Math.min(Math.floor(this.score / 20), 3)
    const hp = Math.min(type.baseHp + hpBonus, 6)

    const s = scale(type.sizeMin + Math.random() * (type.sizeMax - type.sizeMin), this.width, this.height)

    this.enemies.push({
      x, y: -s,
      r: s / 2, size: s,
      hp, maxHp: hp,
      type: type.id,
      imgIdx: Math.random() * ({ ghost: 3, snake: 2, demon: 2 }[type.id] || 1) | 0,
      speed: this._enemySpeed * type.speedMult * (0.85 + Math.random() * 0.3),
      /* ⬇ 横向摆动大幅降低 */
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.005 + Math.random() * 0.008,
      wobbleAmp: scale(0.002, this.width, this.height),
    })
  },

  _updateEnemies() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]
      e.y += e.speed
      e.wobble += e.wobbleSpeed
      e.x = Math.max(e.r, Math.min(this.width - e.r, e.x + Math.sin(e.wobble) * e.wobbleAmp))

      if (e.y - e.r > this.height) {
        this.enemies.splice(i, 1)
        this._damagePlayer(1)
      }
    }
  },

  _updateDifficulty() {
    const prev = this._difficultyLevel
    this._spawnInterval = Math.max(450, 1800 - this.score * 10)
    this._enemySpeed = Math.min(4.0, 1.4 + this.score * 0.012)
    this._difficultyLevel = Math.min(10, 1 + Math.floor(this.score / 15))
  },

  /* ================================================================
     碰撞检测
     ================================================================ */

  _checkCollisions() {
    const p = this.player
    if (!p) return

    /* 子弹 vs 敌人 */
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]
      let used = false
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j]
        const dx = b.x - e.x, dy = b.y - e.y
        if (dx * dx + dy * dy < (b.r + e.r) * (b.r + e.r)) {
          e.hp -= 1
          used = true
          this._spawnHitParticles(e.x, e.y, 4)
          if (e.hp <= 0) {
            this.score += 1
            this.enemiesKilled += 1
            this.setData({ score: this.score, enemiesKilled: this.enemiesKilled })
            this._spawnHitParticles(e.x, e.y, 12)
            this.enemies.splice(j, 1)
          }
          break
        }
      }
      if (used) this.bullets.splice(i, 1)
    }

    /* 敌人 vs 玩家 */
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]
      const dx = p.x - e.x, dy = p.y - e.y
      if (dx * dx + dy * dy < (p.r + e.r) * (p.r + e.r)) {
        this._spawnHitParticles(e.x, e.y, 10)
        this.enemies.splice(i, 1)
        this._damagePlayer(1)
      }
    }
  },

  _damagePlayer(amount) {
    const p = this.player
    if (!p) return
    p.hp -= amount
    this.setData({ hpPercent: Math.max(0, (p.hp / p.maxHp) * 100) })
    if (p.hp <= 0) this._gameOver()
  },

  _gameOver() {
    this._setState(STATE.OVER)
    this.pauseBgm()
  },

  /* ================================================================
     粒子
     ================================================================ */

  _spawnHitParticles(x, y, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 1 + Math.random() * 3
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.5 + Math.random() * 2.5,
        life: 1,
        decay: 0.02 + Math.random() * 0.03,
        color: ['#c6a664', '#e8c878', '#c45c48', '#3d6b5f'][Math.random() * 4 | 0],
      })
    }
  },

  _updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i]
      pt.x += pt.vx
      pt.y += pt.vy
      pt.life -= pt.decay
      pt.vy += 0.05
      if (pt.life <= 0) this.particles.splice(i, 1)
    }
  },

  /* ================================================================
     加载外部图片
     ================================================================ */

  _loadBackgroundImage() {
    const canvas = this.canvas
    if (!canvas) return
    const img = canvas.createImage()
    img.onload = () => { this.bgImage = img }
    img.onerror = () => { this.bgImage = null }
    img.src = '/pkgGame/images/xiangliubeijing.jpg'
  },

  _loadPlayerImage() {
    const canvas = this.canvas
    if (!canvas) return
    const img = canvas.createImage()
    img.onload = () => { this.playerImage = img }
    img.onerror = () => { this.playerImage = null }
    img.src = '/pkgGame/images/xiangliu.png'
  },

  _loadEnemyImages() {
    const canvas = this.canvas
    if (!canvas) return
    this.enemyImages = { ghost: [], snake: [], demon: [] }
    const map = {
      ghost: ['a1.png', 'a2.png', 'a3.png'],
      snake: ['b1.png', 'b2.png'],
      demon: ['c1.png', 'c2.png'],
    }
    for (const [type, files] of Object.entries(map)) {
      for (const f of files) {
        const img = canvas.createImage()
        img.onerror = () => {}
        img.src = `/pkgGame/images/${f}`
        this.enemyImages[type].push(img)
      }
    }
  },

  /* ================================================================
     绘制 — 背景（优先使用贴图，fallback 程序化国风山水）
     ================================================================ */

  _drawBackground(ctx, w, h, now) {
    const img = this.bgImage
    if (img && img.width > 0) {
      ctx.drawImage(img, 0, 0, w, h)
      return
    }
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#d4cfc0')
    sky.addColorStop(0.35, '#ede4d5')
    sky.addColorStop(0.7, '#f0e8d8')
    sky.addColorStop(1, '#e8dcc8')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)

    this._drawMountain(ctx, w * 0.1, h * 0.72, w * 0.35, h * 0.28, '#c8bfae')
    this._drawMountain(ctx, w * 0.55, h * 0.78, w * 0.4, h * 0.22, '#d0c7b5')
    this._drawMountain(ctx, w * 0.3, h * 0.82, w * 0.5, h * 0.18, '#c4bbaa')

    this._drawCloud(ctx, w * 0.15, h * 0.25, w * 0.18, now)
    this._drawCloud(ctx, w * 0.7, h * 0.18, w * 0.22, now + 5000)
    this._drawCloud(ctx, w * 0.4, h * 0.35, w * 0.14, now + 10000)

    for (let i = 0; i < 8; i++) {
      const px = (Math.sin(now * 0.0003 + i * 2.7) * 0.4 + 0.5) * w
      const py = (Math.sin(now * 0.0002 + i * 1.3) * 0.3 + 0.35) * h
      const pr = 1.5 + Math.sin(now * 0.001 + i) * 1
      ctx.globalAlpha = 0.2 + Math.sin(now * 0.0008 + i * 0.7) * 0.1
      ctx.fillStyle = '#c6a664'
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  },

  _drawMountain(ctx, x, baseY, w, h, color) {
    ctx.fillStyle = color
    ctx.beginPath(); ctx.moveTo(x, baseY)
    const peaks = 3 + (w / 60) | 0
    const segW = w / peaks
    for (let i = 0; i < peaks; i++) {
      const cx = x + segW * i + segW * 0.5
      const cy = baseY - h * (0.4 + Math.sin(i * 1.5) * 0.3 + 0.2)
      ctx.quadraticCurveTo(cx, cy, x + segW * (i + 1), baseY)
    }
    ctx.closePath(); ctx.fill()
  },

  _drawCloud(ctx, cx, cy, size, now) {
    const drift = Math.sin(now * 0.0001) * size * 0.05
    ctx.globalAlpha = 0.35
    ctx.fillStyle = '#e8e0d0'
    const r = size * 0.3
    ctx.beginPath()
    ctx.arc(cx + drift, cy, r, 0, Math.PI * 2)
    ctx.arc(cx + size * 0.2 + drift, cy - r * 0.4, r * 0.8, 0, Math.PI * 2)
    ctx.arc(cx + size * 0.4 + drift, cy, r * 0.7, 0, Math.PI * 2)
    ctx.arc(cx + size * 0.2 + drift, cy + r * 0.3, r * 0.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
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
     绘制 — 开始界面（完整卡片 + 按钮）
     ================================================================ */

  _drawStartUI(ctx, w, h, now) {
    /* 半透明遮罩 */
    ctx.fillStyle = 'rgba(247, 242, 232, 0.88)'
    ctx.fillRect(0, 0, w, h)

    /* 飘落花瓣（原 _drawStartDecor 逻辑） */
    for (let i = 0; i < 12; i++) {
      const t = now * 0.0006 + i * 1.8
      const px = ((t * 37 + i * 71) % w)
      const py = ((t * 53 + i * 43) % (h * 0.45)) + h * 0.05
      const size = 3 + Math.sin(i * 0.7) * 1.5
      const alpha = 0.15 + Math.sin(t + i) * 0.1
      const rot = t + i
      ctx.save(); ctx.translate(px, py); ctx.rotate(rot)
      ctx.globalAlpha = alpha
      ctx.fillStyle = '#c6a664'
      ctx.beginPath()
      ctx.ellipse(0, 0, size, size * 0.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      ctx.globalAlpha = 1
    }

    /* 卡片 */
    const cardW = Math.min(w * 0.72, 500)
    const cardH = cardW * 1.05
    const cx = (w - cardW) / 2, cy = (h - cardH) / 2
    const cr = 16

    /* 卡片阴影 */
    ctx.fillStyle = 'rgba(43,43,43,0.06)'
    this._roundRect(ctx, cx + 4, cy + 4, cardW, cardH, cr)
    ctx.fill()

    /* 卡片背景 */
    ctx.fillStyle = '#f5efe3'
    this._roundRect(ctx, cx, cy, cardW, cardH, cr)
    ctx.fill()

    /* 卡片边框 */
    ctx.strokeStyle = 'rgba(47,74,111,0.2)'
    ctx.lineWidth = 2
    this._roundRect(ctx, cx, cy, cardW, cardH, cr)
    ctx.stroke()

    /* 上装饰线 */
    ctx.fillStyle = '#c6a664'
    ctx.fillRect(cx + cardW * 0.2, cy + 20, cardW * 0.6, 3)

    /* 图标 "柳" */
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `${cardW * 0.13}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#1a4d3e'
    /* 圆形图标背景 */
    const iconR = cardW * 0.1
    ctx.beginPath()
    ctx.arc(w / 2, cy + cardH * 0.16, iconR, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(26,77,62,0.08)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(26,77,62,0.2)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#1a4d3e'
    ctx.fillText('柳', w / 2, cy + cardH * 0.16)

    /* 标题 */
    ctx.font = `bold ${cardW * 0.09}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#2b2b2b'
    ctx.fillText('相柳的飞行', w / 2, cy + cardH * 0.36)

    /* 副标题 */
    ctx.font = `${cardW * 0.045}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('九首蛇相 · 水畔凶神', w / 2, cy + cardH * 0.47)

    /* 分隔线 */
    ctx.strokeStyle = '#c45c48'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(w / 2 - 40, cy + cardH * 0.53)
    ctx.lineTo(w / 2 + 40, cy + cardH * 0.53)
    ctx.stroke()

    /* 描述 */
    ctx.font = `${cardW * 0.04}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('躲避敌人 · 发射水弹 · 守护不周山', w / 2, cy + cardH * 0.62)

    /* 开始按钮 */
    const btnW = cardW * 0.5
    const btnH = cardH * 0.1
    const btnX = (w - btnW) / 2
    const btnY = cy + cardH * 0.70
    ctx.fillStyle = '#1a4d3e'
    this._roundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2)
    ctx.fill()
    /* 按钮高光 */
    ctx.fillStyle = 'rgba(255,255,255,0.08)'
    this._roundRect(ctx, btnX + 4, btnY + 3, btnW - 8, btnH * 0.4, btnH / 4)
    ctx.fill()

    ctx.font = `bold ${cardW * 0.05}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#f7f2e8'
    ctx.fillText('点击开始', w / 2, btnY + btnH / 2)

    /* 下装饰线 */
    ctx.fillStyle = '#c6a664'
    ctx.fillRect(cx + cardW * 0.2, cy + cardH - 23, cardW * 0.6, 3)

    /* 底部闪烁提示 */
    const pulse = 0.3 + Math.sin(now * 0.004) * 0.15
    ctx.globalAlpha = pulse
    ctx.font = `${cardW * 0.035}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#c45c48'
    ctx.fillText('— 点击任意处开始 —', w / 2, cy + cardH + 40)
    ctx.globalAlpha = 1
  },

  /* ================================================================
     绘制 — HUD（游戏内计分条）
     ================================================================ */

  _drawHUD(ctx, w, h) {
    const pad = 16
    const barW = w * 0.3
    const barH = 10

    /* 左侧：分数 */
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.font = `bold ${Math.min(w, h) * 0.04}px sans-serif`
    ctx.fillStyle = 'rgba(43,43,43,0.5)'
    ctx.fillText('得分', pad, pad)
    ctx.font = `bold ${Math.min(w, h) * 0.055}px sans-serif`
    ctx.fillStyle = '#c45c48'
    ctx.fillText(String(this.score), pad, pad + Math.min(w, h) * 0.045)

    /* 右侧：HP 条 */
    const hpX = w - pad - barW
    const hpY = pad + 4

    ctx.textAlign = 'right'
    ctx.textBaseline = 'top'
    ctx.font = `${Math.min(w, h) * 0.032}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = 'rgba(43,43,43,0.5)'
    ctx.fillText('生命', w - pad, pad)

    /* HP条背景 */
    ctx.fillStyle = 'rgba(43,43,43,0.1)'
    this._roundRect(ctx, hpX, hpY + Math.min(w, h) * 0.04, barW, barH, barH / 2)
    ctx.fill()

    /* HP条填充 */
    const pct = this.player ? this.player.hp / this.player.maxHp : 1
    const fillW = barW * pct
    if (fillW > 2) {
      const hpGrad = ctx.createLinearGradient(hpX, 0, hpX + barW, 0)
      hpGrad.addColorStop(0, pct > 0.5 ? '#3d6b5f' : '#c6a664')
      hpGrad.addColorStop(1, pct > 0.5 ? '#6bb892' : '#c45c48')
      ctx.fillStyle = hpGrad
      this._roundRect(ctx, hpX, hpY + Math.min(w, h) * 0.04, fillW, barH, barH / 2)
      ctx.fill()
    }

    /* 击退计数 */
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.font = `${Math.min(w, h) * 0.028}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = 'rgba(43,43,43,0.35)'
    ctx.fillText(`击退 ${this.enemiesKilled}`, w / 2, pad + 2)
  },

  /* ================================================================
     绘制 — 结束界面（完整卡片 + 统计 + 按钮）
     ================================================================ */

  _drawOverUI(ctx, w, h, now) {
    /* 半透明遮罩 */
    ctx.fillStyle = 'rgba(247, 242, 232, 0.88)'
    ctx.fillRect(0, 0, w, h)

    /* 暗角 */
    const vg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) * 0.6)
    vg.addColorStop(0, 'rgba(43,43,43,0)')
    vg.addColorStop(1, 'rgba(43,43,43,0.06)')
    ctx.fillStyle = vg
    ctx.fillRect(0, 0, w, h)

    /* 飘落粒子 */
    for (let i = 0; i < 6; i++) {
      const px = (Math.sin(now * 0.0004 + i * 2.3) * 0.45 + 0.5) * w
      const py = ((now * 0.02 + i * 37) % (h * 0.6)) + h * 0.1
      ctx.globalAlpha = 0.2
      ctx.fillStyle = '#c45c48'
      ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1

    /* 卡片 */
    const cardW = Math.min(w * 0.72, 500)
    const cardH = cardW * 1.2
    const cx = (w - cardW) / 2, cy = (h - cardH) / 2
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

    ctx.fillStyle = '#c6a664'
    ctx.fillRect(cx + cardW * 0.2, cy + 20, cardW * 0.6, 3)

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
    ctx.moveTo(w / 2 - 30, cy + cardH * 0.19)
    ctx.lineTo(w / 2 + 30, cy + cardH * 0.19)
    ctx.stroke()

    /* 最终得分 */
    ctx.font = `${cardW * 0.04}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('最终得分', w / 2, cy + cardH * 0.27)

    ctx.font = `bold ${cardW * 0.13}px sans-serif`
    ctx.fillStyle = '#2b2b2b'
    ctx.fillText(String(this.score), w / 2, cy + cardH * 0.38)

    /* 统计行 */
    const statY = cy + cardH * 0.50
    const statGap = cardW * 0.15

    /* 击退敌人 */
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.font = `bold ${cardW * 0.06}px sans-serif`
    ctx.fillStyle = '#1a4d3e'
    ctx.fillText(String(this.enemiesKilled), w / 2 - 10, statY)
    ctx.font = `${cardW * 0.035}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('击退敌人', w / 2 - 10, statY + cardW * 0.065)

    /* 分隔竖线 */
    ctx.strokeStyle = 'rgba(43,43,43,0.08)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(w / 2, statY - cardW * 0.05)
    ctx.lineTo(w / 2, statY + cardW * 0.07)
    ctx.stroke()

    /* 生命残量 */
    const hpPct = this.player ? Math.round((this.player.hp / this.player.maxHp) * 100) : 0
    ctx.textAlign = 'left'
    ctx.font = `bold ${cardW * 0.06}px sans-serif`
    ctx.fillStyle = '#1a4d3e'
    ctx.fillText(`${hpPct}%`, w / 2 + 10, statY)
    ctx.font = `${cardW * 0.035}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('生命残量', w / 2 + 10, statY + cardW * 0.065)

    /* 难度评价 */
    const label = this.score < 15 ? '初入山海' : this.score < 40 ? '小有所成'
      : this.score < 80 ? '渐入佳境' : this.score < 130 ? '驰骋山海' : '九首通天'

    ctx.textAlign = 'center'
    ctx.font = `${cardW * 0.04}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#8a7e6b'
    ctx.fillText('难度评价', w / 2, cy + cardH * 0.66)

    ctx.font = `bold ${cardW * 0.06}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#c45c48'
    ctx.fillText(label, w / 2, cy + cardH * 0.73)

    /* 重开按钮 */
    const btnW = cardW * 0.5
    const btnH = cardH * 0.09
    const btnX = (w - btnW) / 2
    const btnY = cy + cardH * 0.80
    ctx.fillStyle = '#1a4d3e'
    this._roundRect(ctx, btnX, btnY, btnW, btnH, btnH / 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.08)'
    this._roundRect(ctx, btnX + 4, btnY + 3, btnW - 8, btnH * 0.4, btnH / 4)
    ctx.fill()

    ctx.font = `bold ${cardW * 0.05}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#f7f2e8'
    ctx.fillText('点击重来', w / 2, btnY + btnH / 2)

    /* 下装饰线 */
    ctx.fillStyle = '#c6a664'
    ctx.fillRect(cx + cardW * 0.2, cy + cardH - 23, cardW * 0.6, 3)

    /* 闪烁提示 */
    const pulse = 0.3 + Math.sin(now * 0.004) * 0.15
    ctx.globalAlpha = pulse
    ctx.font = `${cardW * 0.035}px "Songti SC", "SimSun", serif`
    ctx.fillStyle = '#c45c48'
    ctx.fillText('— 点击任意处重来 —', w / 2, cy + cardH + 40)
    ctx.globalAlpha = 1
  },

  /* ================================================================
     绘制 — 玩家（相柳 · 九首蛇相）
     ================================================================ */

  _drawPlayer(ctx, now) {
    const p = this.player
    if (!p) return
    const { x, y, r } = p
    const bobY = this._state === STATE.START ? Math.sin(now * 0.003) * 5 : 0
    const py = y + bobY

    /* 使用贴图（保持宽高比，横向适配玩家尺寸） */
    const img = this.playerImage
    if (img && img.width > 0) {
      const drawW = p.size * 2.5
      const drawH = drawW * (img.height / img.width)
      ctx.save()
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(img, x - drawW / 2, py - drawH / 2, drawW, drawH)
      ctx.restore()
      return
    }

    /* 光环 */
    const glow = ctx.createRadialGradient(x, py, 0, x, py, r * 2)
    glow.addColorStop(0, 'rgba(26, 77, 62, 0.15)')
    glow.addColorStop(1, 'rgba(26, 77, 62, 0)')
    ctx.fillStyle = glow
    ctx.beginPath(); ctx.arc(x, py, r * 2, 0, Math.PI * 2); ctx.fill()

    /* 小蛇头（六首） */
    const numHeads = 6
    for (let i = 0; i < numHeads; i++) {
      const angle = (i / numHeads) * Math.PI * 2 + Math.PI * 0.25 + Math.sin(now * 0.002 + i) * 0.15
      const hx = x + Math.cos(angle) * r * 0.72
      const hy = py + Math.sin(angle) * r * 0.72
      const hr = r * 0.28

      ctx.strokeStyle = '#2d6b4f'
      ctx.lineWidth = hr * 0.8; ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x + Math.cos(angle) * r * 0.35, py + Math.sin(angle) * r * 0.35)
      ctx.quadraticCurveTo(
        x + Math.cos(angle + 0.3) * r * 0.6,
        py + Math.sin(angle + 0.3) * r * 0.6, hx, hy)
      ctx.stroke()

      const hg = ctx.createRadialGradient(hx - hr * 0.2, hy - hr * 0.2, 0, hx, hy, hr)
      hg.addColorStop(0, '#5aa07e'); hg.addColorStop(1, '#1a4d3e')
      ctx.fillStyle = hg
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill()

      ctx.fillStyle = '#fff'
      ctx.beginPath(); ctx.arc(hx - hr * 0.3, hy - hr * 0.15, hr * 0.35, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(hx + hr * 0.3, hy - hr * 0.15, hr * 0.35, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2b2b2b'
      ctx.beginPath(); ctx.arc(hx - hr * 0.3, hy - hr * 0.15, hr * 0.18, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(hx + hr * 0.3, hy - hr * 0.15, hr * 0.18, 0, Math.PI * 2); ctx.fill()
    }

    /* 主身体 */
    const bg = ctx.createRadialGradient(x - r * 0.25, py - r * 0.25, 0, x, py, r)
    bg.addColorStop(0, '#6bb892'); bg.addColorStop(0.4, '#3d8b6a')
    bg.addColorStop(0.8, '#1a4d3e'); bg.addColorStop(1, '#0d2e24')
    ctx.fillStyle = bg
    ctx.beginPath(); ctx.arc(x, py, r, 0, Math.PI * 2); ctx.fill()

    /* 眼睛 */
    const eyeR = r * 0.17; const eyeY = py - r * 0.08
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.ellipse(x - r * 0.28, eyeY, eyeR, eyeR * 1.3, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#2b2b2b'
    ctx.beginPath(); ctx.arc(x - r * 0.28 - eyeR * 0.15, eyeY + eyeR * 0.1, eyeR * 0.55, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(x - r * 0.28 - eyeR * 0.1, eyeY - eyeR * 0.2, eyeR * 0.2, 0, Math.PI * 2); ctx.fill()

    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.ellipse(x + r * 0.28, eyeY, eyeR, eyeR * 1.3, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#2b2b2b'
    ctx.beginPath(); ctx.arc(x + r * 0.28 + eyeR * 0.15, eyeY + eyeR * 0.1, eyeR * 0.55, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(x + r * 0.28 + eyeR * 0.1, eyeY - eyeR * 0.2, eyeR * 0.2, 0, Math.PI * 2); ctx.fill()

    /* 腮红 */
    ctx.fillStyle = 'rgba(196, 92, 72, 0.25)'
    ctx.beginPath(); ctx.ellipse(x - r * 0.5, py + r * 0.15, r * 0.18, r * 0.1, 0, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(x + r * 0.5, py + r * 0.15, r * 0.18, r * 0.1, 0, 0, Math.PI * 2); ctx.fill()

    /* 嘴巴 */
    ctx.strokeStyle = '#0d2e24'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.arc(x, py + r * 0.25, r * 0.2, 0.1, Math.PI - 0.1); ctx.stroke()
  },

  /* ================================================================
     绘制 — 敌人（三种类型差异化外观）
     ================================================================ */

  _drawEnemies(ctx) {
    for (const e of this.enemies) this._drawOneEnemy(ctx, e)
  },

  _drawOneEnemy(ctx, e) {
    const { x, y, r, hp, maxHp, type, imgIdx, size } = e

    /* 使用贴图 */
    const imgs = this.enemyImages && this.enemyImages[type]
    const img = imgs && imgs[imgIdx]
    if (img && img.width > 0) {
      const drawW = size * 1.5
      const drawH = drawW * (img.height / img.width)
      ctx.save()
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(img, x - drawW / 2, y - drawH / 2, drawW, drawH)
      ctx.restore()
      this._drawEnemyHpDots(ctx, x, y, r, hp, maxHp)
      return
    }

    const tDef = ENEMY_TYPES.find(t => t.id === type) || ENEMY_TYPES[0]
    const baseColor = tDef.color
    const lightColor = tDef.lightColor

    if (type === 'snake') {
      /* 飞蛇 — 梭形身体 */
      const bodyGrad = ctx.createRadialGradient(x, y - r * 0.3, 0, x, y, r)
      bodyGrad.addColorStop(0, lightColor); bodyGrad.addColorStop(1, baseColor)
      ctx.fillStyle = bodyGrad
      ctx.beginPath()
      ctx.ellipse(x, y - r * 0.1, r * 1.1, r * 0.75, 0, 0, Math.PI * 2)
      ctx.fill()

      /* 眼睛 */
      const er = r * 0.2
      ctx.fillStyle = '#fff'
      ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.2, er, er * 1.2, 0, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.ellipse(x + r * 0.4, y - r * 0.2, er, er * 1.2, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2b2b2b'
      ctx.beginPath(); ctx.arc(x - r * 0.4, y - r * 0.2, er * 0.45, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(x + r * 0.4, y - r * 0.2, er * 0.45, 0, Math.PI * 2); ctx.fill()

      /* 蛇信 */
      ctx.strokeStyle = '#c45c48'; ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(x, y + r * 0.2)
      ctx.lineTo(x - r * 0.15, y + r * 0.5); ctx.moveTo(x, y + r * 0.2)
      ctx.lineTo(x + r * 0.15, y + r * 0.5)
      ctx.stroke()

    } else if (type === 'demon') {
      /* 水妖 — 圆顶 + 触须 */
      const bodyGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r)
      bodyGrad.addColorStop(0, lightColor); bodyGrad.addColorStop(1, baseColor)
      ctx.fillStyle = bodyGrad
      ctx.beginPath()
      ctx.arc(x, y - r * 0.2, r, Math.PI, 0)
      const by = y + r * 0.6
      const wc = 3; const ww = (r * 2) / wc
      for (let i = 0; i < wc; i++) {
        const wx1 = x - r + i * ww
        ctx.quadraticCurveTo(wx1 + ww * 0.25, by - r * 0.15, wx1 + ww * 0.5, by)
        ctx.quadraticCurveTo(wx1 + ww * 0.75, by - r * 0.15, wx1 + ww, by)
      }
      ctx.closePath(); ctx.fill()

      /* 触须 */
      ctx.strokeStyle = lightColor; ctx.lineWidth = 2
      for (let i = 0; i < 3; i++) {
        const tx = x - r * 0.4 + i * r * 0.4
        ctx.beginPath()
        ctx.moveTo(tx, by)
        ctx.quadraticCurveTo(tx + Math.sin(i) * 5, by + r * 0.3, tx + Math.cos(i * 2) * 4, by + r * 0.5)
        ctx.stroke()
      }

      /* 独眼 */
      const er = r * 0.3
      ctx.fillStyle = '#fff'
      ctx.beginPath(); ctx.arc(x, y - r * 0.1, er, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2b2b2b'
      ctx.beginPath(); ctx.arc(x, y - r * 0.1, er * 0.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.beginPath(); ctx.arc(x - er * 0.1, y - r * 0.1 - er * 0.2, er * 0.2, 0, Math.PI * 2); ctx.fill()

    } else {
      /* 小鬼 — 圆顶波浪底（默认） */
      const bodyGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r)
      bodyGrad.addColorStop(0, lightColor); bodyGrad.addColorStop(1, baseColor)
      ctx.fillStyle = bodyGrad
      ctx.beginPath()
      ctx.arc(x, y - r * 0.15, r, Math.PI, 0)
      const by = y + r * 0.7
      const wc = 3; const ww = (r * 2) / wc
      for (let i = 0; i < wc; i++) {
        const wx1 = x - r + i * ww
        ctx.quadraticCurveTo(wx1 + ww * 0.25, by - (i % 2 === 0 ? r * 0.18 : 0), wx1 + ww * 0.5, by)
        ctx.quadraticCurveTo(wx1 + ww * 0.75, by - (i % 2 === 0 ? r * 0.18 : 0), wx1 + ww, by)
      }
      ctx.closePath(); ctx.fill()

      const er = r * 0.22
      ctx.fillStyle = '#fff'
      ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.12, er, er * 1.2, 0, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.ellipse(x + r * 0.35, y - r * 0.12, er, er * 1.2, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2b2b2b'
      ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.12, er * 0.45, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.12, er * 0.45, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2b2b2b'
      ctx.beginPath(); ctx.arc(x, y + r * 0.18, r * 0.1, 0, Math.PI * 2); ctx.fill()
    }

    /* HP 指示点（图像路径已提前绘制，此处仅为程序化绘制补充） */
    this._drawEnemyHpDots(ctx, x, y, r, hp, maxHp)
  },

  _drawEnemyHpDots(ctx, x, y, r, hp, maxHp) {
    if (maxHp <= 1) return
    for (let i = 0; i < maxHp; i++) {
      ctx.fillStyle = i < hp ? '#e8c878' : 'rgba(43,43,43,0.2)'
      ctx.beginPath()
      ctx.arc(x - ((maxHp - 1) * r * 0.18) + i * r * 0.36, y + r * 0.65, r * 0.07, 0, Math.PI * 2)
      ctx.fill()
    }
  },

  /* ================================================================
     绘制 — 子弹
     ================================================================ */

  _drawBullets(ctx) {
    for (const b of this.bullets) {
      const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 3)
      glow.addColorStop(0, 'rgba(198, 166, 100, 0.3)')
      glow.addColorStop(1, 'rgba(198, 166, 100, 0)')
      ctx.fillStyle = glow
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 3, 0, Math.PI * 2); ctx.fill()

      const bg = ctx.createRadialGradient(b.x - b.r * 0.2, b.y - b.r * 0.2, 0, b.x, b.y, b.r)
      bg.addColorStop(0, '#f0dc90'); bg.addColorStop(0.5, '#c6a664'); bg.addColorStop(1, '#8a7040')
      ctx.fillStyle = bg
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill()

      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.beginPath(); ctx.arc(b.x - b.r * 0.25, b.y - b.r * 0.25, b.r * 0.35, 0, Math.PI * 2); ctx.fill()
    }
  },

  /* ================================================================
     绘制 — 粒子
     ================================================================ */

  _drawParticles(ctx) {
    for (const pt of this.particles) {
      ctx.globalAlpha = pt.life
      ctx.fillStyle = pt.color
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * pt.life, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  },

  /* ================================================================
     share
     ================================================================ */

  onShareAppMessage() {
    return { title: `相柳的飞行 · 得分 ${this.score} · 难度 Lv.${this._difficultyLevel}` }
  },
})
