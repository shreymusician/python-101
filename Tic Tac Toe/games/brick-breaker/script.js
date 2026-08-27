/**
 * Neon Brick Breaker - Complete Game Engine
 * Featuring Multi-Ball Physics, Laser Cannons, Bomb Bricks, & Web Audio API
 */

(function () {
  'use strict';

  /* ==========================================================================
     Constants & Levels
     ========================================================================== */
  const LOGICAL_WIDTH = 480;
  const LOGICAL_HEIGHT = 560;
  const PADDLE_HEIGHT = 14;
  const DEFAULT_PADDLE_WIDTH = 90;
  const BALL_RADIUS = 7;
  const BASE_BALL_SPEED = 6.5;

  const BRICK_ROWS = 6;
  const BRICK_COLS = 8;
  const BRICK_WIDTH = 50;
  const BRICK_HEIGHT = 20;
  const BRICK_PADDING = 7;
  const BRICK_OFFSET_TOP = 50;
  const BRICK_OFFSET_LEFT = (LOGICAL_WIDTH - (BRICK_COLS * (BRICK_WIDTH + BRICK_PADDING) - BRICK_PADDING)) / 2;

  const POWERUP_TYPES = [
    { type: 'multi', icon: '💥', name: 'Multi-Ball!', color: '#00f2fe', duration: 0 },
    { type: 'laser', icon: '🔫', name: 'Laser Cannons Active!', color: '#ff2a6d', duration: 10000 },
    { type: 'wide', icon: '🛡️', name: 'Wide Shield Paddle!', color: '#10b981', duration: 12000 },
    { type: 'slow', icon: '⚡', name: 'Slow Motion Matrix!', color: '#f6d365', duration: 8000 }
  ];

  /* ==========================================================================
     Web Audio Synthesizer Engine
     ========================================================================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('breaker_neo_muted') === 'true';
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
      localStorage.setItem('breaker_neo_muted', muted.toString());
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    playPaddleHit() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.05);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    }

    playBrickHit(isExplosion = false) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = isExplosion ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(isExplosion ? 180 : 600, now);
      osc.frequency.exponentialRampToValueAtTime(isExplosion ? 60 : 900, now + 0.08);

      gain.gain.setValueAtTime(0.16, now);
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
      const freqs = [440, 554.37, 659.25, 880];
      freqs.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime + i * 0.04;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.1);
      });
    }

    playLaser() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);
    }

    playLostBall() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.25);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.25);
    }

    playWin() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const now = this.ctx.currentTime + i * 0.08;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.2);
      });
    }
  }

  /* ==========================================================================
     Particles, Lasers & Drops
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
      this.radius = Math.random() * 3 + 1.5;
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

  class PowerupDrop {
    constructor(x, y, powerup) {
      this.x = x;
      this.y = y;
      this.powerup = powerup;
      this.vy = 2.2;
      this.radius = 12;
    }

    update() {
      this.y += this.vy;
    }

    draw(ctx) {
      ctx.save();
      ctx.shadowColor = this.powerup.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = this.powerup.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '11px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.powerup.icon, this.x, this.y);
      ctx.restore();
    }
  }

  class LaserBeam {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vy = -12;
      this.width = 4;
      this.height = 16;
    }

    update() {
      this.y += this.vy;
    }

    draw(ctx) {
      ctx.save();
      ctx.shadowColor = '#ff2a6d';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ff2a6d';
      ctx.fillRect(this.x - this.width / 2, this.y, this.width, this.height);
      ctx.restore();
    }
  }

  /* ==========================================================================
     Neon Brick Breaker Controller
     ========================================================================== */
  class BrickBreakerGame {
    constructor() {
      this.canvas = document.getElementById('brick-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.sound = new SoundEngine();

      // State
      this.score = 0;
      this.highScore = parseInt(localStorage.getItem('breaker_neo_highscore'), 10) || 0;
      this.level = 1;
      this.lives = 3;
      this.isBallAttached = true;
      this.isGameOver = false;

      // Paddle
      this.paddle = {
        x: LOGICAL_WIDTH / 2 - DEFAULT_PADDLE_WIDTH / 2,
        y: LOGICAL_HEIGHT - 35,
        width: DEFAULT_PADDLE_WIDTH,
        height: PADDLE_HEIGHT,
        color: '#f6d365',
        speed: 8
      };

      // Balls Array (for multi-ball support)
      this.balls = [];
      this.bricks = [];
      this.drops = [];
      this.lasers = [];
      this.particles = [];
      this.floatingTexts = [];

      // Active power-up timers
      this.activePowerups = {
        laser: null,
        wide: null,
        slow: null
      };

      // Keyboard
      this.keys = { left: false, right: false };

      // DOM Elements
      this.dom = {
        score: document.getElementById('score-display'),
        highscore: document.getElementById('highscore-display'),
        level: document.getElementById('level-display'),
        livesDisplay: document.getElementById('lives-display'),
        startOverlay: document.getElementById('start-overlay'),
        restartBtn: document.getElementById('restart-btn'),
        howToPlayBtn: document.getElementById('how-to-play-btn'),
        soundBtn: document.getElementById('sound-btn'),
        soundIconOn: document.getElementById('sound-icon-on'),
        soundIconOff: document.getElementById('sound-icon-off'),
        gameModal: document.getElementById('game-modal'),
        modalFinalScore: document.getElementById('modal-final-score'),
        modalFinalLevel: document.getElementById('modal-final-level'),
        modalRetryBtn: document.getElementById('modal-retry-btn'),
        helpModal: document.getElementById('help-modal'),
        helpCloseX: document.getElementById('help-close-x'),
        helpGotItBtn: document.getElementById('help-got-it-btn')
      };

      this.setupCanvasDPI();
      this.initGame();
      this.bindEvents();
      this.loop();
    }

    setupCanvasDPI() {
      const dpr = window.devicePixelRatio || 1;
      this.canvas.width = LOGICAL_WIDTH * dpr;
      this.canvas.height = LOGICAL_HEIGHT * dpr;
      this.ctx.scale(dpr, dpr);
    }

    initGame() {
      this.score = 0;
      this.level = 1;
      this.lives = 3;
      this.isGameOver = false;
      this.drops = [];
      this.lasers = [];
      this.particles = [];
      this.floatingTexts = [];
      this.activePowerups = { laser: null, wide: null, slow: null };

      this.resetPaddle();
      this.initLevel(this.level);
      this.resetBall();
      this.updateHUD();
      this.updateSoundIcons();

      this.dom.gameModal.classList.add('hidden');
      this.dom.startOverlay.classList.remove('hidden');
    }

    resetPaddle() {
      this.paddle.width = DEFAULT_PADDLE_WIDTH;
      this.paddle.x = LOGICAL_WIDTH / 2 - this.paddle.width / 2;
    }

    resetBall() {
      this.isBallAttached = true;
      this.balls = [
        {
          x: this.paddle.x + this.paddle.width / 2,
          y: this.paddle.y - BALL_RADIUS - 1,
          vx: 0,
          vy: 0,
          radius: BALL_RADIUS,
          color: '#ffffff'
        }
      ];
      this.dom.startOverlay.classList.remove('hidden');
    }

    launchBall() {
      if (!this.isBallAttached) {
        // If lasers active, tapping shoots lasers!
        if (this.activePowerups.laser && this.activePowerups.laser > Date.now()) {
          this.shootLasers();
        }
        return;
      }
      this.isBallAttached = false;
      this.dom.startOverlay.classList.add('hidden');

      const speed = this.activePowerups.slow && this.activePowerups.slow > Date.now()
        ? BASE_BALL_SPEED * 0.7
        : BASE_BALL_SPEED;

      // Random slight initial angle
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.5;
      this.balls[0].vx = Math.cos(angle) * speed;
      this.balls[0].vy = Math.sin(angle) * speed;
      this.sound.playPaddleHit();
    }

    initLevel(lvl) {
      this.bricks = [];
      const colors = ['#00f2fe', '#f6d365', '#ff2a6d', '#10b981', '#a855f7'];

      for (let r = 0; r < BRICK_ROWS; r++) {
        for (let c = 0; c < BRICK_COLS; c++) {
          const x = BRICK_OFFSET_LEFT + c * (BRICK_WIDTH + BRICK_PADDING);
          const y = BRICK_OFFSET_TOP + r * (BRICK_HEIGHT + BRICK_PADDING);

          let hits = 1;
          let color = colors[r % colors.length];
          let isBomb = false;
          let hasPowerup = Math.random() < 0.25; // 25% chance of powerup drop

          if (lvl === 2) {
            // Space Invader Pattern with some 2-hit bricks
            if (r === 0 || (r === 1 && (c === 0 || c === 7))) {
              hits = 2;
              color = '#cbd5e1'; // Armored silver
            }
          } else if (lvl >= 3) {
            // Cyber Fortress with Bomb Bricks
            if (r === 2 && (c === 2 || c === 5)) {
              isBomb = true;
              color = '#ff2a6d'; // Bomb red
            } else if (r <= 1) {
              hits = 2;
              color = '#cbd5e1';
            }
          }

          this.bricks.push({
            x,
            y,
            width: BRICK_WIDTH,
            height: BRICK_HEIGHT,
            hits,
            maxHits: hits,
            color,
            isBomb,
            hasPowerup,
            alive: true
          });
        }
      }
    }

    bindEvents() {
      // Mouse & Touch Move Paddle Control
      const handleMove = (clientX) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = LOGICAL_WIDTH / rect.width;
        const mouseX = (clientX - rect.left) * scaleX;

        this.paddle.x = Math.max(
          0,
          Math.min(LOGICAL_WIDTH - this.paddle.width, mouseX - this.paddle.width / 2)
        );

        if (this.isBallAttached && this.balls.length > 0) {
          this.balls[0].x = this.paddle.x + this.paddle.width / 2;
        }
      };

      this.canvas.addEventListener('mousemove', (e) => handleMove(e.clientX));

      this.canvas.addEventListener('touchmove', (e) => {
        if (e.touches.length > 0) {
          e.preventDefault();
          handleMove(e.touches[0].clientX);
        }
      }, { passive: false });

      // Click / Touch to Launch or Shoot
      const handleTap = (e) => {
        e.preventDefault();
        this.launchBall();
      };

      this.canvas.addEventListener('click', handleTap);
      this.canvas.addEventListener('touchstart', handleTap, { passive: false });
      this.dom.startOverlay.addEventListener('click', handleTap);

      // Keyboard Controls
      window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
          this.keys.left = true;
        } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
          this.keys.right = true;
        } else if (e.key === ' ' || e.key === 'ArrowUp') {
          e.preventDefault();
          this.launchBall();
        }
      });

      window.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
          this.keys.left = false;
        } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
          this.keys.right = false;
        }
      });

      // Restart & Modal Actions
      this.dom.restartBtn.addEventListener('click', () => this.initGame());
      this.dom.modalRetryBtn.addEventListener('click', () => this.initGame());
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

    shootLasers() {
      this.sound.playLaser();
      this.lasers.push(new LaserBeam(this.paddle.x + 8, this.paddle.y));
      this.lasers.push(new LaserBeam(this.paddle.x + this.paddle.width - 8, this.paddle.y));
    }

    update() {
      if (this.isGameOver) return;

      // Update Keyboard Paddle Movement
      if (this.keys.left) {
        this.paddle.x = Math.max(0, this.paddle.x - this.paddle.speed);
        if (this.isBallAttached && this.balls.length > 0) {
          this.balls[0].x = this.paddle.x + this.paddle.width / 2;
        }
      }
      if (this.keys.right) {
        this.paddle.x = Math.min(LOGICAL_WIDTH - this.paddle.width, this.paddle.x + this.paddle.speed);
        if (this.isBallAttached && this.balls.length > 0) {
          this.balls[0].x = this.paddle.x + this.paddle.width / 2;
        }
      }

      // Update Power-up Expirations
      const now = Date.now();
      if (this.activePowerups.wide && this.activePowerups.wide < now) {
        this.activePowerups.wide = null;
        this.paddle.width = DEFAULT_PADDLE_WIDTH;
      }
      if (this.activePowerups.laser && this.activePowerups.laser < now) {
        this.activePowerups.laser = null;
      }
      if (this.activePowerups.slow && this.activePowerups.slow < now) {
        this.activePowerups.slow = null;
      }

      // Update Lasers
      for (let i = this.lasers.length - 1; i >= 0; i--) {
        const l = this.lasers[i];
        l.update();

        // Check collision with bricks
        let hit = false;
        for (let b of this.bricks) {
          if (b.alive && l.x > b.x && l.x < b.x + b.width && l.y > b.y && l.y < b.y + b.height) {
            this.damageBrick(b);
            hit = true;
            break;
          }
        }

        if (hit || l.y < 0) {
          this.lasers.splice(i, 1);
        }
      }

      // Update Power-up Drops
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.update();

        // Check paddle catch
        if (
          d.y + d.radius >= this.paddle.y &&
          d.y - d.radius <= this.paddle.y + this.paddle.height &&
          d.x >= this.paddle.x &&
          d.x <= this.paddle.x + this.paddle.width
        ) {
          this.applyPowerup(d.powerup);
          this.drops.splice(i, 1);
          continue;
        }

        if (d.y > LOGICAL_HEIGHT + 20) {
          this.drops.splice(i, 1);
        }
      }

      // Update Balls
      if (!this.isBallAttached) {
        for (let i = this.balls.length - 1; i >= 0; i--) {
          const ball = this.balls[i];
          ball.x += ball.vx;
          ball.y += ball.vy;

          // Wall Collisions
          if (ball.x - ball.radius <= 0) {
            ball.x = ball.radius;
            ball.vx = Math.abs(ball.vx);
            this.sound.playPaddleHit();
          } else if (ball.x + ball.radius >= LOGICAL_WIDTH) {
            ball.x = LOGICAL_WIDTH - ball.radius;
            ball.vx = -Math.abs(ball.vx);
            this.sound.playPaddleHit();
          }

          if (ball.y - ball.radius <= 0) {
            ball.y = ball.radius;
            ball.vy = Math.abs(ball.vy);
            this.sound.playPaddleHit();
          }

          // Paddle Collision
          if (
            ball.y + ball.radius >= this.paddle.y &&
            ball.y - ball.radius <= this.paddle.y + this.paddle.height &&
            ball.x >= this.paddle.x &&
            ball.x <= this.paddle.x + this.paddle.width &&
            ball.vy > 0
          ) {
            this.sound.playPaddleHit();

            // Deflect angle based on hit position
            const hitOffset = (ball.x - (this.paddle.x + this.paddle.width / 2)) / (this.paddle.width / 2);
            const maxAngle = (Math.PI / 3); // 60 deg max
            const angle = -Math.PI / 2 + hitOffset * maxAngle;
            const speed = Math.hypot(ball.vx, ball.vy);

            ball.vx = Math.sin(hitOffset * maxAngle) * speed;
            ball.vy = -Math.cos(hitOffset * maxAngle) * speed;
            ball.y = this.paddle.y - ball.radius - 1;
          }

          // Brick Collisions
          for (let b of this.bricks) {
            if (!b.alive) continue;

            if (
              ball.x + ball.radius > b.x &&
              ball.x - ball.radius < b.x + b.width &&
              ball.y + ball.radius > b.y &&
              ball.y - ball.radius < b.y + b.height
            ) {
              // Determine collision side
              const overlapLeft = ball.x + ball.radius - b.x;
              const overlapRight = b.x + b.width - (ball.x - ball.radius);
              const overlapTop = ball.y + ball.radius - b.y;
              const overlapBottom = b.y + b.height - (ball.y - ball.radius);

              const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

              if (minOverlap === overlapLeft || minOverlap === overlapRight) {
                ball.vx = -ball.vx;
              } else {
                ball.vy = -ball.vy;
              }

              this.damageBrick(b);
              break;
            }
          }

          // Ball Dropped Bottom
          if (ball.y - ball.radius > LOGICAL_HEIGHT) {
            this.balls.splice(i, 1);
          }
        }

        // Check if all balls lost
        if (this.balls.length === 0) {
          this.lives--;
          this.sound.playLostBall();
          this.updateHUD();

          if (this.lives <= 0) {
            this.triggerGameOver();
          } else {
            this.resetPaddle();
            this.resetBall();
          }
        }
      }

      // Update Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.update();
        if (p.alpha <= 0) this.particles.splice(i, 1);
      }

      // Update Floating Text
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const t = this.floatingTexts[i];
        t.update();
        if (t.alpha <= 0) this.floatingTexts.splice(i, 1);
      }

      // Check Level Clear
      if (this.bricks.every((b) => !b.alive)) {
        this.triggerLevelWin();
      }
    }

    damageBrick(brick) {
      brick.hits--;
      if (brick.hits <= 0) {
        brick.alive = false;
        const pts = brick.maxHits > 1 ? 25 : 15;
        this.score += pts;

        const bx = brick.x + brick.width / 2;
        const by = brick.y + brick.height / 2;

        this.sound.playBrickHit(brick.isBomb);

        for (let i = 0; i < 12; i++) {
          this.particles.push(new Particle(bx, by, brick.color));
        }
        this.floatingTexts.push(new FloatingText(bx, by, `+${pts}`, brick.color));

        // Bomb Explosion AOE
        if (brick.isBomb) {
          this.explodeNearby(brick);
        }

        // Powerup drop spawn
        if (brick.hasPowerup) {
          const p = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
          this.drops.push(new PowerupDrop(bx, by, p));
        }

        this.updateHUD();
      } else {
        // Armored brick cracked sound
        this.sound.playBrickHit(false);
      }
    }

    explodeNearby(bombBrick) {
      const radius = 75;
      const bx = bombBrick.x + bombBrick.width / 2;
      const by = bombBrick.y + bombBrick.height / 2;

      for (let b of this.bricks) {
        if (b.alive) {
          const cbx = b.x + b.width / 2;
          const cby = b.y + b.height / 2;
          if (Math.hypot(bx - cbx, by - cby) <= radius) {
            b.hits = 0;
            b.alive = false;
            this.score += 20;
            for (let i = 0; i < 10; i++) {
              this.particles.push(new Particle(cbx, cby, b.color));
            }
          }
        }
      }
    }

    applyPowerup(p) {
      this.sound.playPowerup();
      const px = this.paddle.x + this.paddle.width / 2;
      const py = this.paddle.y;

      this.floatingTexts.push(new FloatingText(px, py - 10, p.name, p.color));

      if (p.type === 'multi') {
        // Spawn 2 extra balls
        const activeBall = this.balls[0] || { x: px, y: py - 20, vx: 3, vy: -5 };
        this.balls.push({
          x: activeBall.x,
          y: activeBall.y,
          vx: -Math.abs(activeBall.vx) - 1,
          vy: activeBall.vy,
          radius: BALL_RADIUS,
          color: '#00f2fe'
        });
        this.balls.push({
          x: activeBall.x,
          y: activeBall.y,
          vx: Math.abs(activeBall.vx) + 1,
          vy: activeBall.vy,
          radius: BALL_RADIUS,
          color: '#ff2a6d'
        });
      } else if (p.type === 'wide') {
        this.paddle.width = DEFAULT_PADDLE_WIDTH * 1.45;
        this.activePowerups.wide = Date.now() + p.duration;
      } else if (p.type === 'laser') {
        this.activePowerups.laser = Date.now() + p.duration;
      } else if (p.type === 'slow') {
        this.activePowerups.slow = Date.now() + p.duration;
        this.balls.forEach((b) => {
          b.vx *= 0.75;
          b.vy *= 0.75;
        });
      }
    }

    triggerLevelWin() {
      this.sound.playWin();
      this.level++;
      this.score += 200 * this.level;
      this.initLevel(this.level);
      this.resetPaddle();
      this.resetBall();
      this.updateHUD();
      this.floatingTexts.push(
        new FloatingText(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2, `LEVEL ${this.level}!`, '#f6d365')
      );
    }

    triggerGameOver() {
      this.isGameOver = true;
      this.sound.playLostBall();

      if (this.score > this.highScore) {
        this.highScore = this.score;
        localStorage.setItem('breaker_neo_highscore', this.highScore.toString());
      }

      this.dom.modalFinalScore.textContent = this.score;
      this.dom.modalFinalLevel.textContent = this.level;
      this.dom.gameModal.classList.remove('hidden');
    }

    updateHUD() {
      this.dom.score.textContent = this.score;
      this.dom.highscore.textContent = Math.max(this.score, this.highScore);
      this.dom.level.textContent = this.level;

      const hearts = this.dom.livesDisplay.children;
      for (let i = 0; i < hearts.length; i++) {
        hearts[i].classList.toggle('active', i < this.lives);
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

    /* ==========================================================================
       Rendering Pipeline
       ========================================================================== */
    draw() {
      this.ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // 1. Draw Bricks
      for (let b of this.bricks) {
        if (!b.alive) continue;

        this.ctx.save();
        this.ctx.shadowColor = b.color;
        this.ctx.shadowBlur = b.isBomb ? 12 : 6;
        this.ctx.fillStyle = b.color;

        this.ctx.beginPath();
        this.ctx.roundRect(b.x, b.y, b.width, b.height, 4);
        this.ctx.fill();

        // Armored crack indicator if hit once
        if (b.maxHits > 1 && b.hits === 1) {
          this.ctx.strokeStyle = '#050714';
          this.ctx.lineWidth = 1.5;
          this.ctx.beginPath();
          this.ctx.moveTo(b.x + 8, b.y + 4);
          this.ctx.lineTo(b.x + 24, b.y + 14);
          this.ctx.stroke();
        }

        // Bomb icon
        if (b.isBomb) {
          this.ctx.font = '10px "Space Grotesk", sans-serif';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText('💣', b.x + b.width / 2, b.y + b.height / 2);
        }

        this.ctx.restore();
      }

      // 2. Draw Drops
      this.drops.forEach((d) => d.draw(this.ctx));

      // 3. Draw Lasers
      this.lasers.forEach((l) => l.draw(this.ctx));

      // 4. Draw Paddle
      this.ctx.save();
      const hasLaser = this.activePowerups.laser && this.activePowerups.laser > Date.now();
      const paddleColor = hasLaser ? '#ff2a6d' : this.paddle.color;

      this.ctx.shadowColor = paddleColor;
      this.ctx.shadowBlur = 12;
      this.ctx.fillStyle = paddleColor;
      this.ctx.beginPath();
      this.ctx.roundRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height, 7);
      this.ctx.fill();

      // Laser cannons visual indicators on paddle edges
      if (hasLaser) {
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(this.paddle.x + 4, this.paddle.y - 4, 6, 6);
        this.ctx.fillRect(this.paddle.x + this.paddle.width - 10, this.paddle.y - 4, 6, 6);
      }
      this.ctx.restore();

      // 5. Draw Balls
      for (let ball of this.balls) {
        this.ctx.save();
        this.ctx.shadowColor = '#00f2fe';
        this.ctx.shadowBlur = 10;
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
      }

      // 6. Draw Particles & Text
      this.particles.forEach((p) => p.draw(this.ctx));
      this.floatingTexts.forEach((t) => t.draw(this.ctx));
    }

    loop() {
      this.update();
      this.draw();
      requestAnimationFrame(() => this.loop());
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.brickGame = new BrickBreakerGame();
  });
})();
