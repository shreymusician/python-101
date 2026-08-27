/**
 * NeoArcade Arena Hub - Core Script
 * Filter tabs, 4-Game stats aggregator, 3D Card Tilt, & Audio Effects
 */

(function () {
  'use strict';

  /* ==========================================================================
     Web Audio Synthesizer Engine
     ========================================================================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('arena_neo_muted') === 'true';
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
      localStorage.setItem('arena_neo_muted', muted.toString());
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    playHover() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.04);

      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.04);
    }

    playClick() {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);
    }
  }

  /* ==========================================================================
     Arena Hub Controller
     ========================================================================== */
  class ArenaHub {
    constructor() {
      this.sound = new SoundEngine();
      this.dom = {
        soundBtn: document.getElementById('sound-btn'),
        soundIconOn: document.getElementById('sound-icon-on'),
        soundIconOff: document.getElementById('sound-icon-off'),
        statTttRounds: document.getElementById('stat-ttt-rounds'),
        statBubbleScore: document.getElementById('stat-bubble-score'),
        statSnakeScore: document.getElementById('stat-snake-score'),
        statBreakerScore: document.getElementById('stat-breaker-score'),
        filterBtns: document.querySelectorAll('.filter-btn'),
        gameCards: document.querySelectorAll('.game-card'),
        tiltCards: document.querySelectorAll('.tilt-card')
      };

      this.init();
      this.bindEvents();
    }

    init() {
      this.loadStats();
      this.updateSoundIcons();
    }

    loadStats() {
      // Tic Tac Toe Rounds
      const tttRounds = localStorage.getItem('ttt_neo_rounds') || '0';
      if (this.dom.statTttRounds) this.dom.statTttRounds.textContent = tttRounds;

      // Bubble Shooter High Score
      const bubbleScore = localStorage.getItem('bubble_neo_highscore') || '0';
      if (this.dom.statBubbleScore) this.dom.statBubbleScore.textContent = bubbleScore;

      // Snake High Score
      const snakeScore = localStorage.getItem('snake_neo_highscore') || '0';
      if (this.dom.statSnakeScore) this.dom.statSnakeScore.textContent = snakeScore;

      // Brick Breaker High Score
      const breakerScore = localStorage.getItem('breaker_neo_highscore') || '0';
      if (this.dom.statBreakerScore) this.dom.statBreakerScore.textContent = breakerScore;
    }

    bindEvents() {
      // Sound Toggle
      if (this.dom.soundBtn) {
        this.dom.soundBtn.addEventListener('click', () => {
          this.sound.toggleMute();
          this.updateSoundIcons();
          if (!this.sound.muted) this.sound.playClick();
        });
      }

      // Category Filter Buttons
      this.dom.filterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          this.dom.filterBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');

          const filter = btn.dataset.filter;
          this.filterGames(filter);
        });
      });

      // Card Hover SFX & 3D Tilt (only when mouse is available)
      const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      if (hasFinePointer) {
        this.dom.tiltCards.forEach((card) => {
          card.addEventListener('mouseenter', () => {
            this.sound.playHover();
          });

          card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = ((y - centerY) / centerY) * -5;
            const rotateY = ((x - centerX) / centerX) * 5;

            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
          });

          card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateY(0)';
          });
        });
      }

      // Play button click sound
      const playBtns = document.querySelectorAll('.primary-btn');
      playBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
        });
      });
    }

    filterGames(category) {
      this.dom.gameCards.forEach((card) => {
        const cardCategory = card.dataset.category;
        if (category === 'all' || cardCategory === category) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      });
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
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.arenaHub = new ArenaHub();
  });
})();
