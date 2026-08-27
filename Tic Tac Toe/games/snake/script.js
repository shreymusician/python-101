/**
 * Cyber Snake 2088 - Core Game Engine
 * Featuring Cyber Power-ups, Virtual D-Pad, Touch Swipes, Particle Explosions & Web Audio Synth
 */

(function () {
  'use strict';

  /* ==========================================================================
     Constants & Grid Config
     ========================================================================== */
  const GRID_SIZE = 20; // 20x20 grid
  const CELL_SIZE = 20; // Logical canvas is 400x400

  const POWERUP_TYPES = [
    { type: 'surge', icon: '⚡', name: 'Speed Surge (2x Score)!', color: '#f6d365', duration: 8000 },
    { type: 'warp', icon: '🌀', name: 'Ghost Warp Active!', color: '#a855f7', duration: 8000 },
    { type: 'trim', icon: '✂️', name: 'Tail Trimmed (+50 pts)!', color: '#ff2a6d', duration: 0 }
  ];

  /* ==========================================================================
     Web Audio Synthesizer Engine
     ========================================================================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('snake_neo_muted') === 'true';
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
      localStorage.setItem('snake_neo_muted', muted.toString());
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    playEat() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);
    }

    playPowerup() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime + idx * 0.05;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.12);
      });
    }

    playMove() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.03);
    }

    playCrash() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.3);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  /* ==========================================================================
     Particles & FX
     ========================================================================== */
  class Particle {
    constructor(x, y, color) {
      this.x = x;
      this.y = y;
      this.color = color;
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 1.5;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.radius = Math.random() * 3.5 + 1.5;
      this.alpha = 1;
      this.decay = Math.random() * 0.03 + 0.02;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.alpha -= this.decay;
    }

    draw(ctx) {
      if (this.alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class FloatingText {
    constructor(x, y, text, color = '#10b981') {
      this.x = x;
      this.y = y;
      this.text = text;
      this.color = color;
      this.alpha = 1;
      this.vy = -1.2;
    }

    update() {
      this.y += this.vy;
      this.alpha -= 0.025;
    }

    draw(ctx) {
      if (this.alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      ctx.font = 'bold 15px "Space Grotesk", sans-serif';
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 8;
      ctx.textAlign = 'center';
      ctx.fillText(this.text, this.x, this.y);
      ctx.restore();
    }
  }

  /* ==========================================================================
     Cyber Snake Game Controller
     ========================================================================== */
  class CyberSnakeGame {
    constructor() {
      this.canvas = document.getElementById('snake-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.sound = new SoundEngine();

      // State
      this.snake = [];
      this.direction = { x: 1, y: 0 };
      this.nextDirection = { x: 1, y: 0 };
      this.food = { x: 15, y: 10 };
      this.powerup = null; // { x, y, type, icon, name, color, expiresAt }
      this.activePowerup = null; // { type, name, color, endsAt }

      this.score = 0;
      this.highScore = parseInt(localStorage.getItem('snake_neo_highscore'), 10) || 0;
      this.speed = 120; // ms per tick
      this.isPlaying = false;
      this.isGameOver = false;
      this.gameTimer = null;

      // FX
      this.particles = [];
      this.floatingTexts = [];

      // Touch gesture variables
      this.touchStartX = 0;
      this.touchStartY = 0;

      // DOM Elements
      this.dom = {
        score: document.getElementById('score-display'),
        highscore: document.getElementById('highscore-display'),
        length: document.getElementById('length-display'),
        diffBtns: document.querySelectorAll('.diff-btn'),
        powerupBanner: document.getElementById('powerup-banner'),
        powerupIcon: document.getElementById('powerup-icon'),
        powerupName: document.getElementById('powerup-name'),
        powerupFill: document.getElementById('powerup-fill'),
        startOverlay: document.getElementById('start-overlay'),
        restartBtn: document.getElementById('restart-btn'),
        howToPlayBtn: document.getElementById('how-to-play-btn'),
        soundBtn: document.getElementById('sound-btn'),
        soundIconOn: document.getElementById('sound-icon-on'),
        soundIconOff: document.getElementById('sound-icon-off'),
        btnUp: document.getElementById('btn-up'),
        btnDown: document.getElementById('btn-down'),
        btnLeft: document.getElementById('btn-left'),
        btnRight: document.getElementById('btn-right'),
        gameModal: document.getElementById('game-modal'),
        modalFinalScore: document.getElementById('modal-final-score'),
        modalFinalLength: document.getElementById('modal-final-length'),
        modalRetryBtn: document.getElementById('modal-retry-btn'),
        helpModal: document.getElementById('help-modal'),
        helpCloseX: document.getElementById('help-close-x'),
        helpGotItBtn: document.getElementById('help-got-it-btn')
      };

      this.setupCanvasDPI();
      this.init();
      this.bindEvents();
      this.renderLoop();
    }

    setupCanvasDPI() {
      const dpr = window.devicePixelRatio || 1;
      this.canvas.width = 400 * dpr;
      this.canvas.height = 400 * dpr;
      this.ctx.scale(dpr, dpr);
    }

    init() {
      this.snake = [
        { x: 8, y: 10 },
        { x: 7, y: 10 },
        { x: 6, y: 10 }
      ];
      this.direction = { x: 1, y: 0 };
      this.nextDirection = { x: 1, y: 0 };
      this.score = 0;
      this.isPlaying = false;
      this.isGameOver = false;
      this.powerup = null;
      this.activePowerup = null;
      this.particles = [];
      this.floatingTexts = [];

      clearInterval(this.gameTimer);
      this.spawnFood();
      this.updateHUD();
      this.updateSoundIcons();

      this.dom.startOverlay.classList.remove('hidden');
      this.dom.gameModal.classList.add('hidden');
      this.dom.powerupBanner.classList.add('hidden');
    }

    start() {
      if (this.isPlaying) return;
      this.isPlaying = true;
      this.dom.startOverlay.classList.add('hidden');
      clearInterval(this.gameTimer);
      this.gameTimer = setInterval(() => this.tick(), this.speed);
    }

    bindEvents() {
      // Keyboard Controls
      window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        if (['arrowup', 'w'].includes(key)) {
          this.setDirection(0, -1);
        } else if (['arrowdown', 's'].includes(key)) {
          this.setDirection(0, 1);
        } else if (['arrowleft', 'a'].includes(key)) {
          this.setDirection(-1, 0);
        } else if (['arrowright', 'd'].includes(key)) {
          this.setDirection(1, 0);
        } else if (key === ' ' && !this.isPlaying && !this.isGameOver) {
          this.start();
        }
      });

      // Virtual D-Pad buttons
      const bindDpad = (btn, dx, dy) => {
        const handler = (e) => {
          e.preventDefault();
          this.setDirection(dx, dy);
        };
        btn.addEventListener('click', handler);
        btn.addEventListener('touchstart', handler, { passive: false });
      };

      bindDpad(this.dom.btnUp, 0, -1);
      bindDpad(this.dom.btnDown, 0, 1);
      bindDpad(this.dom.btnLeft, -1, 0);
      bindDpad(this.dom.btnRight, 1, 0);

      // Canvas Touch Swipes & Tap-to-start
      this.canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length > 0) {
          this.touchStartX = e.touches[0].clientX;
          this.touchStartY = e.touches[0].clientY;
        }
      }, { passive: true });

      this.canvas.addEventListener('touchmove', (e) => {
        if (e.touches.length > 0) {
          e.preventDefault(); // prevent scroll
        }
      }, { passive: false });

      this.canvas.addEventListener('touchend', (e) => {
        if (!this.isPlaying && !this.isGameOver) {
          this.start();
          return;
        }
        if (e.changedTouches.length > 0) {
          const dx = e.changedTouches[0].clientX - this.touchStartX;
          const dy = e.changedTouches[0].clientY - this.touchStartY;
          const absDx = Math.abs(dx);
          const absDy = Math.abs(dy);

          if (Math.max(absDx, absDy) > 20) {
            if (absDx > absDy) {
              this.setDirection(dx > 0 ? 1 : -1, 0);
            } else {
              this.setDirection(0, dy > 0 ? 1 : -1);
            }
          }
        }
      });

      this.dom.startOverlay.addEventListener('click', () => {
        this.start();
      });

      // Difficulty Selector
      this.dom.diffBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.dom.diffBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.speed = parseInt(btn.dataset.speed, 10);
          if (this.isPlaying) {
            clearInterval(this.gameTimer);
            this.gameTimer = setInterval(() => this.tick(), this.speed);
          }
        });
      });

      // Restart & Modal Actions
      this.dom.restartBtn.addEventListener('click', () => this.init());
      this.dom.modalRetryBtn.addEventListener('click', () => this.init());
      this.dom.howToPlayBtn.addEventListener('click', () => this.dom.helpModal.classList.remove('hidden'));
      this.dom.helpCloseX.addEventListener('click', () => this.dom.helpModal.classList.add('hidden'));
      this.dom.helpGotItBtn.addEventListener('click', () => this.dom.helpModal.classList.add('hidden'));

      // Sound Toggle
      this.dom.soundBtn.addEventListener('click', () => {
        this.sound.toggleMute();
        this.updateSoundIcons();
      });

      window.addEventListener('resize', () => {
        this.setupCanvasDPI();
      });
    }

    setDirection(dx, dy) {
      if (!this.isPlaying && !this.isGameOver) {
        this.start();
      }
      // Prevent 180-degree immediate reversal into own body
      if (dx !== 0 && this.direction.x !== -dx) {
        this.nextDirection = { x: dx, y: 0 };
        this.sound.playMove();
      } else if (dy !== 0 && this.direction.y !== -dy) {
        this.nextDirection = { x: 0, y: dy };
        this.sound.playMove();
      }
    }

    tick() {
      if (!this.isPlaying || this.isGameOver) return;

      this.direction = this.nextDirection;
      const head = {
        x: this.snake[0].x + this.direction.x,
        y: this.snake[0].y + this.direction.y
      };

      // Ghost Warp Handling (pass through walls if active)
      const hasWarp = this.activePowerup && this.activePowerup.type === 'warp';
      if (hasWarp) {
        if (head.x < 0) head.x = GRID_SIZE - 1;
        if (head.x >= GRID_SIZE) head.x = 0;
        if (head.y < 0) head.y = GRID_SIZE - 1;
        if (head.y >= GRID_SIZE) head.y = 0;
      } else {
        // Wall Collision
        if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
          this.triggerGameOver();
          return;
        }
      }

      // Self-Collision (skip tail end as it moves away)
      for (let i = 0; i < this.snake.length - 1; i++) {
        if (this.snake[i].x === head.x && this.snake[i].y === head.y) {
          this.triggerGameOver();
          return;
        }
      }

      // Move Snake forward
      this.snake.unshift(head);

      // Check Food Eaten
      if (head.x === this.food.x && head.y === this.food.y) {
        const mult = this.activePowerup && this.activePowerup.type === 'surge' ? 2 : 1;
        const pts = 10 * mult;
        this.score += pts;
        this.sound.playEat();

        // Spawn particles & floating text
        const px = head.x * CELL_SIZE + CELL_SIZE / 2;
        const py = head.y * CELL_SIZE + CELL_SIZE / 2;
        for (let i = 0; i < 10; i++) {
          this.particles.push(new Particle(px, py, '#00f2fe'));
        }
        this.floatingTexts.push(new FloatingText(px, py, `+${pts}`, '#00f2fe'));

        this.spawnFood();

        // 25% chance to spawn a special power-up if none active
        if (!this.powerup && Math.random() < 0.3) {
          this.spawnPowerup();
        }
      } else if (this.powerup && head.x === this.powerup.x && head.y === this.powerup.y) {
        // Collected Power-up!
        this.applyPowerup(this.powerup);
        this.powerup = null;
      } else {
        this.snake.pop();
      }

      // Check Powerup Timeout
      if (this.activePowerup) {
        const remaining = this.activePowerup.endsAt - Date.now();
        if (remaining <= 0) {
          this.activePowerup = null;
          this.dom.powerupBanner.classList.add('hidden');
        } else {
          const pct = Math.max(0, (remaining / this.activePowerup.totalDuration) * 100);
          this.dom.powerupFill.style.width = `${pct}%`;
        }
      }

      this.updateHUD();
    }

    spawnFood() {
      let valid = false;
      let pos = { x: 0, y: 0 };
      while (!valid) {
        pos.x = Math.floor(Math.random() * GRID_SIZE);
        pos.y = Math.floor(Math.random() * GRID_SIZE);
        valid = !this.snake.some((s) => s.x === pos.x && s.y === pos.y);
      }
      this.food = pos;
    }

    spawnPowerup() {
      const template = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
      let valid = false;
      let pos = { x: 0, y: 0 };
      while (!valid) {
        pos.x = Math.floor(Math.random() * GRID_SIZE);
        pos.y = Math.floor(Math.random() * GRID_SIZE);
        const onSnake = this.snake.some((s) => s.x === pos.x && s.y === pos.y);
        const onFood = this.food.x === pos.x && this.food.y === pos.y;
        valid = !onSnake && !onFood;
      }
      this.powerup = { ...template, x: pos.x, y: pos.y };
    }

    applyPowerup(p) {
      this.sound.playPowerup();
      const px = p.x * CELL_SIZE + CELL_SIZE / 2;
      const py = p.y * CELL_SIZE + CELL_SIZE / 2;

      for (let i = 0; i < 14; i++) {
        this.particles.push(new Particle(px, py, p.color));
      }
      this.floatingTexts.push(new FloatingText(px, py, p.name, p.color));

      if (p.type === 'trim') {
        const removeCount = Math.max(1, Math.floor(this.snake.length * 0.3));
        for (let i = 0; i < removeCount; i++) {
          if (this.snake.length > 3) this.snake.pop();
        }
        this.score += 50;
      } else {
        this.activePowerup = {
          type: p.type,
          name: p.name,
          color: p.color,
          totalDuration: p.duration,
          endsAt: Date.now() + p.duration
        };
        this.dom.powerupIcon.textContent = p.icon;
        this.dom.powerupName.textContent = p.name;
        this.dom.powerupBanner.style.color = p.color;
        this.dom.powerupBanner.style.borderColor = p.color;
        this.dom.powerupFill.style.backgroundColor = p.color;
        this.dom.powerupBanner.classList.remove('hidden');
      }
    }

    triggerGameOver() {
      this.isGameOver = true;
      this.isPlaying = false;
      clearInterval(this.gameTimer);
      this.sound.playCrash();

      if (this.score > this.highScore) {
        this.highScore = this.score;
        localStorage.setItem('snake_neo_highscore', this.highScore.toString());
      }

      this.dom.modalFinalScore.textContent = this.score;
      this.dom.modalFinalLength.textContent = this.snake.length;
      this.dom.gameModal.classList.remove('hidden');
    }

    updateHUD() {
      this.dom.score.textContent = this.score;
      this.dom.highscore.textContent = Math.max(this.score, this.highScore);
      this.dom.length.textContent = this.snake.length;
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

    /* ==========================================================================
       Rendering Pipeline
       ========================================================================== */
    draw() {
      this.ctx.clearRect(0, 0, 400, 400);

      // 1. Grid Background Lines
      this.ctx.save();
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      this.ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_SIZE; i++) {
        this.ctx.beginPath();
        this.ctx.moveTo(i * CELL_SIZE, 0);
        this.ctx.lineTo(i * CELL_SIZE, 400);
        this.ctx.stroke();

        this.ctx.beginPath();
        this.ctx.moveTo(0, i * CELL_SIZE);
        this.ctx.lineTo(400, i * CELL_SIZE);
        this.ctx.stroke();
      }
      this.ctx.restore();

      // 2. Draw Food Gem 💎
      const fx = this.food.x * CELL_SIZE + CELL_SIZE / 2;
      const fy = this.food.y * CELL_SIZE + CELL_SIZE / 2;
      this.ctx.save();
      this.ctx.shadowColor = '#00f2fe';
      this.ctx.shadowBlur = 12;
      this.ctx.fillStyle = '#00f2fe';
      this.ctx.beginPath();
      this.ctx.arc(fx, fy, CELL_SIZE / 2 - 3, 0, Math.PI * 2);
      this.ctx.fill();

      // Center bright gloss
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(fx - 2, fy - 2, 2.5, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();

      // 3. Draw Special Power-up
      if (this.powerup) {
        const px = this.powerup.x * CELL_SIZE + CELL_SIZE / 2;
        const py = this.powerup.y * CELL_SIZE + CELL_SIZE / 2;
        this.ctx.save();
        this.ctx.shadowColor = this.powerup.color;
        this.ctx.shadowBlur = 14;
        this.ctx.fillStyle = this.powerup.color;
        this.ctx.beginPath();
        this.ctx.arc(px, py, CELL_SIZE / 2 - 2, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.font = '12px "Space Grotesk", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(this.powerup.icon, px, py);
        this.ctx.restore();
      }

      // 4. Draw Snake Body
      const isWarp = this.activePowerup && this.activePowerup.type === 'warp';
      this.snake.forEach((segment, idx) => {
        const sx = segment.x * CELL_SIZE + 1.5;
        const sy = segment.y * CELL_SIZE + 1.5;
        const size = CELL_SIZE - 3;
        const isHead = idx === 0;

        this.ctx.save();
        if (isHead) {
          this.ctx.fillStyle = isWarp ? '#a855f7' : '#10b981';
          this.ctx.shadowColor = isWarp ? '#a855f7' : '#10b981';
          this.ctx.shadowBlur = 12;
        } else {
          const ratio = idx / this.snake.length;
          this.ctx.fillStyle = isWarp
            ? `rgba(168, 85, 247, ${1 - ratio * 0.5})`
            : `rgba(16, 185, 129, ${1 - ratio * 0.5})`;
          this.ctx.shadowBlur = 4;
          this.ctx.shadowColor = '#10b981';
        }

        // Rounded rect for cyber snake segment
        this.ctx.beginPath();
        this.ctx.roundRect(sx, sy, size, size, isHead ? 6 : 4);
        this.ctx.fill();

        // Draw eyes on head
        if (isHead) {
          this.ctx.fillStyle = '#050a14';
          const eyeOffX = this.direction.x !== 0 ? 0 : 4;
          const eyeOffY = this.direction.y !== 0 ? 0 : 4;

          this.ctx.beginPath();
          this.ctx.arc(sx + size / 2 - eyeOffX, sy + size / 2 - eyeOffY, 2, 0, Math.PI * 2);
          this.ctx.arc(sx + size / 2 + eyeOffX, sy + size / 2 + eyeOffY, 2, 0, Math.PI * 2);
          this.ctx.fill();
        }
        this.ctx.restore();
      });

      // 5. Draw Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.update();
        p.draw(this.ctx);
        if (p.alpha <= 0) this.particles.splice(i, 1);
      }

      // 6. Draw Floating Text
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const t = this.floatingTexts[i];
        t.update();
        t.draw(this.ctx);
        if (t.alpha <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    renderLoop() {
      this.draw();
      requestAnimationFrame(() => this.renderLoop());
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.snakeGame = new CyberSnakeGame();
  });
})();
