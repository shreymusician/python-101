/**
 * Bubble Shooter Neo - Complete Game Engine
 * Featuring Mobile Touch-Drag Aim, Hexagonal Grid Physics, Laser Reflections & Web Audio API
 */

(function () {
  'use strict';

  /* ==========================================================================
     Constants & Color Palette
     ========================================================================== */
  const LOGICAL_WIDTH = 480;
  const LOGICAL_HEIGHT = 600;
  const BUBBLE_RADIUS = 28;
  const ROW_HEIGHT = BUBBLE_RADIUS * 1.732; // sqrt(3) ~ 1.732
  const GRID_COLS = 8;
  const GRID_ROWS = 12;
  const SHOOTER_Y = LOGICAL_HEIGHT - 45;
  const DANGER_Y = LOGICAL_HEIGHT - 115;
  const BUBBLE_SPEED = 19;

  const COLOR_PALETTE = [
    { name: 'cyan', hex: '#00f2fe', glow: 'rgba(0, 242, 254, 0.5)', highlight: '#c8f9ff' },
    { name: 'magenta', hex: '#ff2a6d', glow: 'rgba(255, 42, 109, 0.5)', highlight: '#ffd0df' },
    { name: 'yellow', hex: '#f6d365', glow: 'rgba(246, 211, 101, 0.5)', highlight: '#fff6d6' },
    { name: 'green', hex: '#10b981', glow: 'rgba(16, 185, 129, 0.5)', highlight: '#c6f7e2' },
    { name: 'purple', hex: '#a855f7', glow: 'rgba(168, 85, 247, 0.5)', highlight: '#ebd4ff' },
    { name: 'orange', hex: '#f97316', glow: 'rgba(249, 115, 22, 0.5)', highlight: '#ffe2cf' }
  ];

  /* ==========================================================================
     Web Audio Synthesizer Engine
     ========================================================================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('bubble_neo_muted') === 'true';
    }

    init() {
      if (!this.ctx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) this.ctx = new AudioContext();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    setMuted(muted) {
      this.muted = muted;
      localStorage.setItem('bubble_neo_muted', muted.toString());
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    playShoot() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(750, now + 0.08);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);
    }

    playBounce() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.04);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.04);
    }

    playStick() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    }

    playPop(combo = 1) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const baseFreq = 480 + Math.min(combo * 60, 400);
      const notes = [baseFreq, baseFreq * 1.25, baseFreq * 1.5];

      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime + idx * 0.04;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.3, now + 0.12);

        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.12);
      });
    }

    playDrop() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(350, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.2);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.2);
    }

    playWin() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime + i * 0.08;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.25);
      });
    }

    playGameOver() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const freqs = [400, 350, 300, 220];
      freqs.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime + i * 0.12;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.2);
      });
    }
  }

  /* ==========================================================================
     Particle & Floating Score FX
     ========================================================================== */
  class Particle {
    constructor(x, y, color) {
      this.x = x;
      this.y = y;
      this.color = color;
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 2;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.radius = Math.random() * 4 + 2;
      this.alpha = 1;
      this.decay = Math.random() * 0.025 + 0.02;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.vy += 0.15;
      this.alpha -= this.decay;
    }

    draw(ctx) {
      if (this.alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      ctx.fillStyle = this.color.hex;
      ctx.shadowColor = this.color.hex;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class FloatingText {
    constructor(x, y, text, color = '#f6d365') {
      this.x = x;
      this.y = y;
      this.text = text;
      this.color = color;
      this.alpha = 1;
      this.vy = -1.5;
    }

    update() {
      this.y += this.vy;
      this.alpha -= 0.022;
    }

    draw(ctx) {
      if (this.alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      ctx.font = 'bold 18px "Space Grotesk", sans-serif';
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 10;
      ctx.textAlign = 'center';
      ctx.fillText(this.text, this.x, this.y);
      ctx.restore();
    }
  }

  class FallingBubble {
    constructor(x, y, color) {
      this.x = x;
      this.y = y;
      this.color = color;
      this.vx = (Math.random() - 0.5) * 5;
      this.vy = Math.random() * -3 - 2;
      this.gravity = 0.35;
      this.alpha = 1;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.vy += this.gravity;
      this.alpha -= 0.015;
    }

    draw(ctx) {
      if (this.alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      drawSingleBubble(ctx, this.x, this.y, this.color);
      ctx.restore();
    }
  }

  function drawSingleBubble(ctx, x, y, color, scale = 1) {
    if (!color) return;
    const r = BUBBLE_RADIUS * scale;

    ctx.save();
    ctx.shadowColor = color.glow;
    ctx.shadowBlur = 12;

    const grad = ctx.createRadialGradient(
      x - r * 0.3,
      y - r * 0.3,
      r * 0.1,
      x,
      y,
      r
    );
    grad.addColorStop(0, color.highlight);
    grad.addColorStop(0.3, color.hex);
    grad.addColorStop(1, '#050710');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r - 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.2, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  /* ==========================================================================
     Bubble Shooter Main Controller
     ========================================================================== */
  class BubbleShooterGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.sound = new SoundEngine();

      this.score = 0;
      this.highScore = parseInt(localStorage.getItem('bubble_neo_highscore'), 10) || 0;
      this.level = 1;
      this.foulsLeft = 5;
      this.maxFouls = 5;
      this.comboStreak = 0;
      this.isGameOver = false;

      this.grid = [];
      this.activeColors = [];

      this.aimAngle = -Math.PI / 2;
      this.currentBubble = null;
      this.nextBubble = null;
      this.shootingBubble = null;
      this.isTouching = false;

      this.particles = [];
      this.floatingTexts = [];
      this.fallingBubbles = [];

      this.dom = {
        score: document.getElementById('score-display'),
        highscore: document.getElementById('highscore-display'),
        level: document.getElementById('level-display'),
        foulDots: document.getElementById('foul-dots'),
        nextPreview: document.getElementById('next-bubble-preview'),
        swapBtn: document.getElementById('swap-btn'),
        comboBadge: document.getElementById('combo-badge'),
        restartBtn: document.getElementById('restart-btn'),
        howToPlayBtn: document.getElementById('how-to-play-btn'),
        soundBtn: document.getElementById('sound-btn'),
        soundIconOn: document.getElementById('sound-icon-on'),
        soundIconOff: document.getElementById('sound-icon-off'),
        gameModal: document.getElementById('game-modal'),
        modalIcon: document.getElementById('modal-icon'),
        modalTitle: document.getElementById('modal-title'),
        modalSubtitle: document.getElementById('modal-subtitle'),
        modalFinalScore: document.getElementById('modal-final-score'),
        modalFinalLevel: document.getElementById('modal-final-level'),
        modalRetryBtn: document.getElementById('modal-retry-btn'),
        helpModal: document.getElementById('help-modal'),
        helpCloseX: document.getElementById('help-close-x'),
        helpGotItBtn: document.getElementById('help-got-it-btn')
      };

      this.setupCanvasDPI();
      this.init();
      this.bindEvents();
      this.loop();
    }

    setupCanvasDPI() {
      const dpr = window.devicePixelRatio || 1;
      this.canvas.width = LOGICAL_WIDTH * dpr;
      this.canvas.height = LOGICAL_HEIGHT * dpr;
      this.ctx.scale(dpr, dpr);
    }

    init() {
      this.score = 0;
      this.level = 1;
      this.foulsLeft = 5;
      this.maxFouls = 5;
      this.comboStreak = 0;
      this.isGameOver = false;
      this.shootingBubble = null;
      this.isTouching = false;
      this.particles = [];
      this.floatingTexts = [];
      this.fallingBubbles = [];

      this.initActiveColors();
      this.initGrid();
      this.currentBubble = this.getRandomActiveColor();
      this.nextBubble = this.getRandomActiveColor();

      this.updateHUD();
      this.updateSoundIcons();
      this.dom.gameModal.classList.add('hidden');
    }

    initActiveColors() {
      const count = Math.min(4 + (this.level - 1), COLOR_PALETTE.length);
      this.activeColors = COLOR_PALETTE.slice(0, count);
    }

    getRandomActiveColor() {
      const colorsOnGrid = this.getUniqueColorsOnGrid();
      if (colorsOnGrid.length > 0) {
        return colorsOnGrid[Math.floor(Math.random() * colorsOnGrid.length)];
      }
      return this.activeColors[Math.floor(Math.random() * this.activeColors.length)];
    }

    getUniqueColorsOnGrid() {
      const set = new Set();
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < this.getColsInRow(r); c++) {
          if (this.grid[r] && this.grid[r][c]) {
            set.add(this.grid[r][c]);
          }
        }
      }
      return Array.from(set);
    }

    getColsInRow(row) {
      return row % 2 === 0 ? GRID_COLS : GRID_COLS - 1;
    }

    getBubbleCoord(row, col) {
      const isOdd = row % 2 === 1;
      const x = isOdd
        ? (col + 1.0) * (2 * BUBBLE_RADIUS)
        : (col + 0.5) * (2 * BUBBLE_RADIUS);
      const y = row * ROW_HEIGHT + BUBBLE_RADIUS;
      return { x, y };
    }

    initGrid() {
      this.grid = [];
      const startingRows = 5;

      for (let r = 0; r < GRID_ROWS; r++) {
        this.grid[r] = [];
        const cols = this.getColsInRow(r);
        for (let c = 0; c < cols; c++) {
          if (r < startingRows) {
            this.grid[r][c] = this.activeColors[Math.floor(Math.random() * this.activeColors.length)];
          } else {
            this.grid[r][c] = null;
          }
        }
      }
    }

    bindEvents() {
      const updateAimFromClient = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = LOGICAL_WIDTH / rect.width;
        const scaleY = LOGICAL_HEIGHT / rect.height;
        const mouseX = (clientX - rect.left) * scaleX;
        const mouseY = (clientY - rect.top) * scaleY;

        const shooterX = LOGICAL_WIDTH / 2;
        const dx = mouseX - shooterX;
        const dy = mouseY - SHOOTER_Y;

        let angle = Math.atan2(dy, dx);
        if (angle > -0.15 && angle < Math.PI / 2) angle = -0.15;
        if (angle < -Math.PI + 0.15 || angle >= Math.PI / 2) angle = -Math.PI + 0.15;

        this.aimAngle = angle;
      };

      this.canvas.addEventListener('mousemove', (e) => {
        updateAimFromClient(e.clientX, e.clientY);
      });

      this.canvas.addEventListener('click', (e) => {
        if (this.isGameOver || this.shootingBubble) return;
        updateAimFromClient(e.clientX, e.clientY);
        this.shoot();
      });

      this.canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length > 0) {
          this.isTouching = true;
          updateAimFromClient(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });

      this.canvas.addEventListener('touchmove', (e) => {
        if (e.touches.length > 0) {
          e.preventDefault();
          updateAimFromClient(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });

      this.canvas.addEventListener('touchend', () => {
        if (this.isTouching) {
          this.isTouching = false;
          if (!this.isGameOver && !this.shootingBubble) {
            this.shoot();
          }
        }
      });

      this.canvas.addEventListener('touchcancel', () => {
        this.isTouching = false;
      });

      this.dom.swapBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.swapBubbles();
      });

      this.dom.soundBtn.addEventListener('click', () => {
        this.sound.toggleMute();
        this.updateSoundIcons();
      });

      this.dom.restartBtn.addEventListener('click', () => {
        this.sound.playStick();
        this.init();
      });

      this.dom.modalRetryBtn.addEventListener('click', () => {
        this.sound.playStick();
        this.init();
      });

      this.dom.howToPlayBtn.addEventListener('click', () => {
        this.dom.helpModal.classList.remove('hidden');
      });

      this.dom.helpCloseX.addEventListener('click', () => {
        this.dom.helpModal.classList.add('hidden');
      });

      this.dom.helpGotItBtn.addEventListener('click', () => {
        this.dom.helpModal.classList.add('hidden');
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          this.aimAngle = Math.max(-Math.PI + 0.15, this.aimAngle - 0.08);
        } else if (e.key === 'ArrowRight') {
          this.aimAngle = Math.min(-0.15, this.aimAngle + 0.08);
        } else if (e.key === ' ' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!this.isGameOver && !this.shootingBubble) {
            this.shoot();
          }
        } else if (e.key.toLowerCase() === 's') {
          this.swapBubbles();
        }
      });

      window.addEventListener('resize', () => {
        this.setupCanvasDPI();
      });
    }

    swapBubbles() {
      if (this.shootingBubble || this.isGameOver) return;
      this.sound.playBounce();
      const temp = this.currentBubble;
      this.currentBubble = this.nextBubble;
      this.nextBubble = temp;
      this.updateHUD();
    }

    shoot() {
      if (!this.currentBubble) return;

      this.shootingBubble = {
        x: LOGICAL_WIDTH / 2,
        y: SHOOTER_Y,
        vx: Math.cos(this.aimAngle) * BUBBLE_SPEED,
        vy: Math.sin(this.aimAngle) * BUBBLE_SPEED,
        color: this.currentBubble
      };

      this.sound.playShoot();
      this.currentBubble = this.nextBubble;
      this.nextBubble = this.getRandomActiveColor();
      this.updateHUD();
    }

    update() {
      if (this.shootingBubble) {
        const b = this.shootingBubble;
        b.x += b.vx;
        b.y += b.vy;

        if (b.x - BUBBLE_RADIUS <= 0) {
          b.x = BUBBLE_RADIUS;
          b.vx = -b.vx;
          this.sound.playBounce();
        } else if (b.x + BUBBLE_RADIUS >= LOGICAL_WIDTH) {
          b.x = LOGICAL_WIDTH - BUBBLE_RADIUS;
          b.vx = -b.vx;
          this.sound.playBounce();
        }

        if (b.y - BUBBLE_RADIUS <= 0) {
          this.snapBubbleToGrid(b);
          this.shootingBubble = null;
        } else {
          let collided = false;
          for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < this.getColsInRow(r); c++) {
              if (this.grid[r][c]) {
                const target = this.getBubbleCoord(r, c);
                const dist = Math.hypot(b.x - target.x, b.y - target.y);
                if (dist < BUBBLE_RADIUS * 1.85) {
                  collided = true;
                  break;
                }
              }
            }
            if (collided) break;
          }

          if (collided) {
            this.snapBubbleToGrid(b);
            this.shootingBubble = null;
          }
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.update();
        if (p.alpha <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const t = this.floatingTexts[i];
        t.update();
        if (t.alpha <= 0) this.floatingTexts.splice(i, 1);
      }

      for (let i = this.fallingBubbles.length - 1; i >= 0; i--) {
        const fb = this.fallingBubbles[i];
        fb.update();
        if (fb.alpha <= 0 || fb.y > LOGICAL_HEIGHT + 50) {
          this.fallingBubbles.splice(i, 1);
        }
      }
    }

    snapBubbleToGrid(bubble) {
      let closestSlot = null;
      let minDistance = Infinity;

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < this.getColsInRow(r); c++) {
          if (this.grid[r][c] === null) {
            const coord = this.getBubbleCoord(r, c);
            const dist = Math.hypot(bubble.x - coord.x, bubble.y - coord.y);
            if (dist < minDistance) {
              minDistance = dist;
              closestSlot = { r, c };
            }
          }
        }
      }

      if (!closestSlot) {
        this.triggerGameOver();
        return;
      }

      this.grid[closestSlot.r][closestSlot.c] = bubble.color;
      this.sound.playStick();

      const matches = this.findMatches(closestSlot.r, closestSlot.c, bubble.color);

      if (matches.length >= 3) {
        this.comboStreak++;
        const points = matches.length * 10 * this.comboStreak;
        this.score += points;

        this.sound.playPop(this.comboStreak);

        const centerCoord = this.getBubbleCoord(closestSlot.r, closestSlot.c);
        this.floatingTexts.push(
          new FloatingText(centerCoord.x, centerCoord.y, `+${points}`, bubble.color.hex)
        );

        if (this.comboStreak > 1) {
          this.floatingTexts.push(
            new FloatingText(
              centerCoord.x,
              centerCoord.y - 24,
              `COMBO x${this.comboStreak}!`,
              '#f6d365'
            )
          );
        }

        matches.forEach(({ r, c }) => {
          const coord = this.getBubbleCoord(r, c);
          const color = this.grid[r][c];
          this.grid[r][c] = null;
          for (let i = 0; i < 14; i++) {
            this.particles.push(new Particle(coord.x, coord.y, color));
          }
        });

        this.dropFloatingBubbles();

        if (this.isBoardEmpty()) {
          this.triggerLevelComplete();
          return;
        }
      } else {
        this.comboStreak = 0;
        this.foulsLeft--;

        if (this.foulsLeft <= 0) {
          this.dropCeiling();
          this.foulsLeft = this.maxFouls;
        }
      }

      if (this.checkDangerLine()) {
        this.triggerGameOver();
        return;
      }

      this.updateHUD();
    }

    findMatches(startR, startC, targetColor) {
      const visited = Array.from({ length: GRID_ROWS }, () => []);
      const matches = [];
      const queue = [{ r: startR, c: startC }];
      visited[startR][startC] = true;

      while (queue.length > 0) {
        const { r, c } = queue.shift();
        matches.push({ r, c });

        const neighbors = this.getNeighbors(r, c);
        for (let n of neighbors) {
          if (!visited[n.r][n.c] && this.grid[n.r][n.c] === targetColor) {
            visited[n.r][n.c] = true;
            queue.push(n);
          }
        }
      }

      return matches;
    }

    getNeighbors(r, c) {
      const neighbors = [];
      const isOdd = r % 2 === 1;

      const deltas = isOdd
        ? [
            { dr: -1, dc: 0 },
            { dr: -1, dc: 1 },
            { dr: 0, dc: -1 },
            { dr: 0, dc: 1 },
            { dr: 1, dc: 0 },
            { dr: 1, dc: 1 }
          ]
        : [
            { dr: -1, dc: -1 },
            { dr: -1, dc: 0 },
            { dr: 0, dc: -1 },
            { dr: 0, dc: 1 },
            { dr: 1, dc: -1 },
            { dr: 1, dc: 0 }
          ];

      for (let d of deltas) {
        const nr = r + d.dr;
        const nc = c + d.dc;
        if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < this.getColsInRow(nr)) {
          neighbors.push({ r: nr, c: nc });
        }
      }

      return neighbors;
    }

    dropFloatingBubbles() {
      const connected = Array.from({ length: GRID_ROWS }, () => []);
      const queue = [];

      for (let c = 0; c < this.getColsInRow(0); c++) {
        if (this.grid[0][c]) {
          connected[0][c] = true;
          queue.push({ r: 0, c });
        }
      }

      while (queue.length > 0) {
        const { r, c } = queue.shift();
        const neighbors = this.getNeighbors(r, c);
        for (let n of neighbors) {
          if (!connected[n.r][n.c] && this.grid[n.r][n.c]) {
            connected[n.r][n.c] = true;
            queue.push(n);
          }
        }
      }

      let droppedCount = 0;
      for (let r = 1; r < GRID_ROWS; r++) {
        for (let c = 0; c < this.getColsInRow(r); c++) {
          if (this.grid[r][c] && !connected[r][c]) {
            const coord = this.getBubbleCoord(r, c);
            this.fallingBubbles.push(new FallingBubble(coord.x, coord.y, this.grid[r][c]));
            this.grid[r][c] = null;
            droppedCount++;
          }
        }
      }

      if (droppedCount > 0) {
        const bonus = droppedCount * 25;
        this.score += bonus;
        this.sound.playDrop();
        this.floatingTexts.push(
          new FloatingText(
            LOGICAL_WIDTH / 2,
            LOGICAL_HEIGHT / 2,
            `CASCADE +${bonus}!`,
            '#00f2fe'
          )
        );
      }
    }

    dropCeiling() {
      for (let r = GRID_ROWS - 1; r > 0; r--) {
        const currentCols = this.getColsInRow(r);
        const prevCols = this.getColsInRow(r - 1);
        for (let c = 0; c < currentCols; c++) {
          this.grid[r][c] = c < prevCols ? this.grid[r - 1][c] : null;
        }
      }

      const topCols = this.getColsInRow(0);
      for (let c = 0; c < topCols; c++) {
        this.grid[0][c] = this.activeColors[Math.floor(Math.random() * this.activeColors.length)];
      }

      this.sound.playDrop();
      this.floatingTexts.push(
        new FloatingText(LOGICAL_WIDTH / 2, 80, 'CEILING DROPPED!', '#ff2a6d')
      );
    }

    checkDangerLine() {
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < this.getColsInRow(r); c++) {
          if (this.grid[r][c]) {
            const coord = this.getBubbleCoord(r, c);
            if (coord.y + BUBBLE_RADIUS >= DANGER_Y) {
              return true;
            }
          }
        }
      }
      return false;
    }

    isBoardEmpty() {
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < this.getColsInRow(r); c++) {
          if (this.grid[r][c]) return false;
        }
      }
      return true;
    }

    triggerLevelComplete() {
      this.level++;
      this.score += 500 * this.level;
      this.sound.playWin();
      this.initActiveColors();
      this.initGrid();
      this.updateHUD();
      this.floatingTexts.push(
        new FloatingText(
          LOGICAL_WIDTH / 2,
          LOGICAL_HEIGHT / 2,
          `LEVEL ${this.level}!`,
          '#f6d365'
        )
      );
    }

    triggerGameOver() {
      this.isGameOver = true;
      this.sound.playGameOver();

      if (this.score > this.highScore) {
        this.highScore = this.score;
        localStorage.setItem('bubble_neo_highscore', this.highScore.toString());
      }

      this.dom.modalIcon.textContent = '💥';
      this.dom.modalTitle.textContent = 'Game Over!';
      this.dom.modalSubtitle.textContent = 'The bubbles crossed the danger line.';
      this.dom.modalFinalScore.textContent = this.score;
      this.dom.modalFinalLevel.textContent = this.level;
      this.dom.gameModal.classList.remove('hidden');
    }

    updateHUD() {
      this.dom.score.textContent = this.score;
      this.dom.highscore.textContent = Math.max(this.score, this.highScore);
      this.dom.level.textContent = this.level;

      const dots = this.dom.foulDots.children;
      for (let i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('active', i < this.foulsLeft);
      }

      if (this.nextBubble) {
        this.dom.nextPreview.style.backgroundColor = this.nextBubble.hex;
      }

      if (this.comboStreak > 1) {
        this.dom.comboBadge.classList.add('visible');
        this.dom.comboBadge.querySelector('.combo-text').textContent = `COMBO x${this.comboStreak} 🔥`;
      } else {
        this.dom.comboBadge.classList.remove('visible');
      }
    }

    updateSoundIcons() {
      if (this.sound.muted) {
        this.dom.soundIconOn.classList.add('hidden');
        this.dom.soundIconOff.classList.remove('hidden');
      } else {
        this.dom.soundIconOn.classList.remove('hidden');
        this.dom.soundIconOff.classList.add('hidden');
      }
    }

    draw() {
      this.ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      this.ctx.save();
      this.ctx.strokeStyle = 'rgba(255, 42, 109, 0.4)';
      this.ctx.lineWidth = 2;
      this.ctx.setLineDash([8, 8]);
      this.ctx.beginPath();
      this.ctx.moveTo(0, DANGER_Y);
      this.ctx.lineTo(LOGICAL_WIDTH, DANGER_Y);
      this.ctx.stroke();
      this.ctx.restore();

      if (!this.shootingBubble && !this.isGameOver) {
        this.drawAimLaser();
      }

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < this.getColsInRow(r); c++) {
          const color = this.grid[r][c];
          if (color) {
            const coord = this.getBubbleCoord(r, c);
            drawSingleBubble(this.ctx, coord.x, coord.y, color);
          }
        }
      }

      this.fallingBubbles.forEach((fb) => fb.draw(this.ctx));
      this.particles.forEach((p) => p.draw(this.ctx));

      this.drawShooter();

      if (this.shootingBubble) {
        drawSingleBubble(
          this.ctx,
          this.shootingBubble.x,
          this.shootingBubble.y,
          this.shootingBubble.color
        );
      }

      this.floatingTexts.forEach((t) => t.draw(this.ctx));
    }

    drawAimLaser() {
      this.ctx.save();
      this.ctx.strokeStyle = this.currentBubble ? this.currentBubble.hex : '#00f2fe';
      this.ctx.lineWidth = 3;
      this.ctx.setLineDash([6, 6]);
      this.ctx.shadowColor = this.currentBubble ? this.currentBubble.glow : 'rgba(0,242,254,0.5)';
      this.ctx.shadowBlur = 8;
      this.ctx.globalAlpha = 0.65;

      let startX = LOGICAL_WIDTH / 2;
      let startY = SHOOTER_Y;
      let angle = this.aimAngle;
      let maxBounces = 2;

      this.ctx.beginPath();
      this.ctx.moveTo(startX, startY);

      for (let b = 0; b <= maxBounces; b++) {
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);

        let targetX, targetY;
        if (dx < 0) {
          const tWall = (BUBBLE_RADIUS - startX) / dx;
          targetX = BUBBLE_RADIUS;
          targetY = startY + dy * tWall;
        } else {
          const tWall = (LOGICAL_WIDTH - BUBBLE_RADIUS - startX) / dx;
          targetX = LOGICAL_WIDTH - BUBBLE_RADIUS;
          targetY = startY + dy * tWall;
        }

        if (targetY < BUBBLE_RADIUS) {
          const tCeiling = (BUBBLE_RADIUS - startY) / dy;
          targetX = startX + dx * tCeiling;
          targetY = BUBBLE_RADIUS;
          this.ctx.lineTo(targetX, targetY);
          break;
        }

        this.ctx.lineTo(targetX, targetY);

        startX = targetX;
        startY = targetY;
        angle = Math.PI - angle;
      }

      this.ctx.stroke();
      this.ctx.restore();
    }

    drawShooter() {
      const shooterX = LOGICAL_WIDTH / 2;
      const shooterY = SHOOTER_Y;

      this.ctx.save();
      this.ctx.translate(shooterX, shooterY);
      this.ctx.rotate(this.aimAngle + Math.PI / 2);

      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(0, 0, BUBBLE_RADIUS + 6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.fillStyle = this.currentBubble ? this.currentBubble.hex : '#00f2fe';
      this.ctx.shadowColor = this.currentBubble ? this.currentBubble.glow : '#00f2fe';
      this.ctx.shadowBlur = 10;
      this.ctx.beginPath();
      this.ctx.moveTo(0, -BUBBLE_RADIUS - 16);
      this.ctx.lineTo(8, -BUBBLE_RADIUS - 4);
      this.ctx.lineTo(-8, -BUBBLE_RADIUS - 4);
      this.ctx.closePath();
      this.ctx.fill();

      this.ctx.restore();

      if (this.currentBubble && !this.shootingBubble) {
        drawSingleBubble(this.ctx, shooterX, shooterY, this.currentBubble);
      }
    }

    loop() {
      this.update();
      this.draw();
      requestAnimationFrame(() => this.loop());
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.bubbleShooter = new BubbleShooterGame();
  });
})();
