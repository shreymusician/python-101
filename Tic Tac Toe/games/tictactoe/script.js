/**
 * Tic-Tac-Toe Neo - Subgame Engine
 * Featuring Minimax AI, Web Audio Synthesizer, Confetti System, & Persistence
 */

(function () {
  'use strict';

  const THEMES = {
    classic: { x: '✕', o: '◯', name: 'Classic Neon' },
    cyber: { x: '⚡', o: '💀', name: 'Cyberpunk' },
    space: { x: '🚀', o: '🛸', name: 'Cosmic Orbit' },
    pets: { x: '🐱', o: '🐶', name: 'Cat vs Dog' },
    food: { x: '🍕', o: '🍔', name: 'Snack Attack' }
  };

  const WINNING_COMBOS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  /* ==========================================================================
     Web Audio Synthesizer Engine
     ========================================================================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('ttt_neo_muted') === 'true';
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
      localStorage.setItem('ttt_neo_muted', muted.toString());
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    playTone(freq, type = 'sine', duration = 0.15, gainVal = 0.12, startDelay = 0) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime + startDelay;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration);
    }

    playMove(player) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;

      const baseFreq = player === 'X' ? 440 : 330;
      const targetFreq = player === 'X' ? 660 : 260;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.12);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.12);
    }

    playWin() {
      if (this.muted) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this.playTone(freq, 'sine', 0.35, 0.14, idx * 0.09);
      });
    }

    playTie() {
      if (this.muted) return;
      const notes = [440, 392, 349.23];
      notes.forEach((freq, idx) => {
        this.playTone(freq, 'sawtooth', 0.22, 0.08, idx * 0.12);
      });
    }

    playClick() {
      this.playTone(800, 'sine', 0.04, 0.06);
    }
  }

  /* ==========================================================================
     Canvas Confetti Engine
     ========================================================================== */
  class ConfettiEngine {
    constructor(canvasId) {
      this.canvas = document.getElementById(canvasId);
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
      this.particles = [];
      this.animationFrame = null;
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      if (!this.canvas) return;
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }

    burst(x = window.innerWidth / 2, y = window.innerHeight / 2, count = 75) {
      if (!this.ctx) return;
      const colors = ['#00f2fe', '#4facfe', '#ff2a6d', '#ff758c', '#f6d365', '#9b51e0'];

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 9 + 4;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          radius: Math.random() * 6 + 4,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: Math.random() * 360,
          rotationSpeed: (Math.random() - 0.5) * 10,
          opacity: 1,
          decay: Math.random() * 0.015 + 0.008,
          gravity: 0.25
        });
      }

      if (!this.animationFrame) {
        this.render();
      }
    }

    render() {
      if (!this.ctx) return;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.98;
        p.rotation += p.rotationSpeed;
        p.opacity -= p.decay;

        if (p.opacity <= 0 || p.y > this.canvas.height) {
          this.particles.splice(i, 1);
          continue;
        }

        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate((p.rotation * Math.PI) / 180);
        this.ctx.globalAlpha = Math.max(0, p.opacity);
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.radius, -p.radius / 2, p.radius * 2, p.radius);
        this.ctx.restore();
      }

      if (this.particles.length > 0) {
        this.animationFrame = requestAnimationFrame(() => this.render());
      } else {
        this.animationFrame = null;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }
  }

  /* ==========================================================================
     Game Controller
     ========================================================================== */
  class TicTacToeGame {
    constructor() {
      this.sound = new SoundEngine();
      this.confetti = new ConfettiEngine('confetti-canvas');

      this.boardState = Array(9).fill(null);
      this.currentPlayer = 'X';
      this.gameMode = 'pvp';
      this.currentTheme = 'classic';
      this.isGameOver = false;
      this.isAiThinking = false;
      this.moveHistory = [];
      this.totalRounds = 0;

      this.playerNames = { X: 'Player 1', O: 'Player 2' };
      this.scores = { x: 0, o: 0, ties: 0, streakX: 0, streakO: 0 };

      this.dom = {
        board: document.getElementById('board'),
        cells: document.querySelectorAll('.cell'),
        strikeSvg: document.getElementById('strike-svg'),
        strikeLine: document.getElementById('strike-line'),
        turnPill: document.getElementById('turn-pill'),
        turnSymbol: document.getElementById('turn-symbol'),
        turnText: document.getElementById('turn-text'),
        aiSpinner: document.getElementById('ai-spinner'),
        modeBtns: document.querySelectorAll('.mode-btn'),
        scoreX: document.getElementById('score-x'),
        scoreO: document.getElementById('score-o'),
        scoreTies: document.getElementById('score-ties'),
        streakX: document.getElementById('streak-x'),
        streakO: document.getElementById('streak-o'),
        playerXLabel: document.getElementById('player-x-label'),
        playerOLabel: document.getElementById('player-o-label'),
        scoreSymbolX: document.getElementById('score-symbol-x'),
        scoreSymbolO: document.getElementById('score-symbol-o'),
        cardX: document.getElementById('card-x'),
        cardO: document.getElementById('card-o'),
        cardTies: document.getElementById('card-ties'),
        undoBtn: document.getElementById('undo-btn'),
        restartBtn: document.getElementById('restart-btn'),
        resetScoreBtn: document.getElementById('reset-score-btn'),
        soundBtn: document.getElementById('sound-btn'),
        soundIconOn: document.getElementById('sound-icon-on'),
        soundIconOff: document.getElementById('sound-icon-off'),
        themeBtn: document.getElementById('theme-btn'),
        resultModal: document.getElementById('result-modal'),
        modalIcon: document.getElementById('modal-icon'),
        modalTitle: document.getElementById('modal-title'),
        modalSubtitle: document.getElementById('modal-subtitle'),
        statRounds: document.getElementById('stat-rounds'),
        statWinner: document.getElementById('stat-winner'),
        modalPlayAgainBtn: document.getElementById('modal-play-again-btn'),
        modalCloseBtn: document.getElementById('modal-close-btn'),
        settingsModal: document.getElementById('settings-modal'),
        settingsCloseX: document.getElementById('settings-close-x'),
        saveSettingsBtn: document.getElementById('save-settings-btn'),
        player1Input: document.getElementById('player1-name-input'),
        player2Input: document.getElementById('player2-name-input'),
        themeChoices: document.querySelectorAll('.theme-choice-btn')
      };

      this.loadSavedData();
      this.bindEvents();
      this.updateThemeSymbols();
      this.renderScores();
      this.updateTurnUI();
      this.updateSoundIcons();
    }

    loadSavedData() {
      try {
        const savedScores = localStorage.getItem('ttt_neo_scores');
        if (savedScores) this.scores = JSON.parse(savedScores);

        const savedMode = localStorage.getItem('ttt_neo_mode');
        if (savedMode) this.gameMode = savedMode;

        const savedTheme = localStorage.getItem('ttt_neo_theme');
        if (savedTheme && THEMES[savedTheme]) this.currentTheme = savedTheme;

        const savedNames = localStorage.getItem('ttt_neo_names');
        if (savedNames) {
          this.playerNames = JSON.parse(savedNames);
          this.dom.player1Input.value = this.playerNames.X;
          this.dom.player2Input.value = this.playerNames.O;
        }

        const savedRounds = localStorage.getItem('ttt_neo_rounds');
        if (savedRounds) this.totalRounds = parseInt(savedRounds, 10) || 0;
      } catch (err) {
        console.warn('Could not load saved game state', err);
      }

      this.dom.modeBtns.forEach((btn) => {
        const isMatch = btn.dataset.mode === this.gameMode;
        btn.classList.toggle('active', isMatch);
        btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      });

      this.dom.themeChoices.forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.theme === this.currentTheme);
      });
    }

    saveData() {
      try {
        localStorage.setItem('ttt_neo_scores', JSON.stringify(this.scores));
        localStorage.setItem('ttt_neo_mode', this.gameMode);
        localStorage.setItem('ttt_neo_theme', this.currentTheme);
        localStorage.setItem('ttt_neo_names', JSON.stringify(this.playerNames));
        localStorage.setItem('ttt_neo_rounds', this.totalRounds.toString());
      } catch (err) {
        console.warn('Could not save game state', err);
      }
    }

    bindEvents() {
      this.dom.cells.forEach((cell) => {
        const handleCell = () => {
          const index = parseInt(cell.dataset.index, 10);
          this.handleCellClick(index);
        };
        cell.addEventListener('click', handleCell);
        cell.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCell();
          }
        });
      });

      this.dom.modeBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const newMode = btn.dataset.mode;
          if (this.gameMode === newMode) return;
          this.sound.playClick();
          this.gameMode = newMode;
          this.dom.modeBtns.forEach((b) => {
            b.classList.remove('active');
            b.setAttribute('aria-selected', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-selected', 'true');
          this.saveData();
          this.resetRound(true);
        });
      });

      this.dom.restartBtn.addEventListener('click', () => {
        this.sound.playClick();
        this.resetRound();
      });

      this.dom.undoBtn.addEventListener('click', () => {
        this.sound.playClick();
        this.undoMove();
      });

      this.dom.resetScoreBtn.addEventListener('click', () => {
        this.sound.playClick();
        if (confirm('Reset all scores and win streaks to zero?')) {
          this.resetScores();
        }
      });

      this.dom.soundBtn.addEventListener('click', () => {
        this.sound.toggleMute();
        this.updateSoundIcons();
        if (!this.sound.muted) this.sound.playClick();
      });

      this.dom.themeBtn.addEventListener('click', () => {
        this.sound.playClick();
        this.openSettings();
      });

      this.dom.settingsCloseX.addEventListener('click', () => {
        this.sound.playClick();
        this.closeSettings();
      });

      this.dom.settingsModal.addEventListener('click', (e) => {
        if (e.target === this.dom.settingsModal) this.closeSettings();
      });

      this.dom.themeChoices.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          this.dom.themeChoices.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.currentTheme = btn.dataset.theme;
        });
      });

      this.dom.saveSettingsBtn.addEventListener('click', () => {
        this.sound.playClick();
        const p1Name = this.dom.player1Input.value.trim() || 'Player 1';
        const p2Name = this.dom.player2Input.value.trim() || 'Player 2';
        this.playerNames.X = p1Name;
        this.playerNames.O = p2Name;
        this.updateThemeSymbols();
        this.saveData();
        this.closeSettings();
      });

      this.dom.modalPlayAgainBtn.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.resultModal.classList.add('hidden');
        this.resetRound();
      });

      this.dom.modalCloseBtn.addEventListener('click', () => {
        this.sound.playClick();
        this.dom.resultModal.classList.add('hidden');
      });

      window.addEventListener('resize', () => {
        if (this.isGameOver) {
          const winResult = this.checkWinner(this.boardState);
          if (winResult && winResult.combo) {
            this.drawStrikeLine(winResult.combo, winResult.winner);
          }
        }
      });
    }

    getSymbol(player) {
      return THEMES[this.currentTheme][player.toLowerCase()];
    }

    updateThemeSymbols() {
      this.dom.scoreSymbolX.textContent = this.getSymbol('X');
      this.dom.scoreSymbolO.textContent = this.getSymbol('O');
      this.updateCellGhosts();

      this.dom.cells.forEach((cell, idx) => {
        const val = this.boardState[idx];
        if (val) cell.textContent = this.getSymbol(val);
      });

      this.updateTurnUI();
      this.renderScores();
    }

    updateCellGhosts() {
      const currentSym = this.getSymbol(this.currentPlayer);
      this.dom.cells.forEach((cell) => {
        cell.setAttribute('data-ghost-symbol', currentSym);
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

    handleCellClick(index) {
      if (this.isGameOver || this.isAiThinking || this.boardState[index] !== null) return;

      this.makeMove(index, this.currentPlayer);

      const winResult = this.checkWinner(this.boardState);
      if (winResult) {
        this.handleGameOver(winResult);
        return;
      }

      if (this.checkTie(this.boardState)) {
        this.handleGameOver({ winner: 'tie' });
        return;
      }

      this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
      this.updateTurnUI();

      if (this.gameMode !== 'pvp' && this.currentPlayer === 'O') {
        this.triggerAiMove();
      }
    }

    makeMove(index, player) {
      this.boardState[index] = player;
      this.moveHistory.push({ index, player });

      const cell = this.dom.cells[index];
      cell.textContent = this.getSymbol(player);
      cell.classList.add('taken');
      cell.classList.add(player === 'X' ? 'placed-x' : 'placed-o');

      this.sound.playMove(player);
      this.dom.undoBtn.disabled = false;
    }

    triggerAiMove() {
      this.isAiThinking = true;
      this.dom.aiSpinner.classList.remove('hidden');
      this.dom.undoBtn.disabled = true;

      const delay = Math.floor(Math.random() * 200) + 350;

      setTimeout(() => {
        if (this.isGameOver) {
          this.isAiThinking = false;
          this.dom.aiSpinner.classList.add('hidden');
          return;
        }

        let aiIndex;
        if (this.gameMode === 'easy') {
          aiIndex = this.getRandomMove();
        } else if (this.gameMode === 'medium') {
          aiIndex = this.getMediumMove();
        } else {
          aiIndex = this.getBestMoveMinimax();
        }

        this.isAiThinking = false;
        this.dom.aiSpinner.classList.add('hidden');

        if (aiIndex !== undefined && aiIndex !== null && this.boardState[aiIndex] === null) {
          this.makeMove(aiIndex, 'O');

          const winResult = this.checkWinner(this.boardState);
          if (winResult) {
            this.handleGameOver(winResult);
            return;
          }

          if (this.checkTie(this.boardState)) {
            this.handleGameOver({ winner: 'tie' });
            return;
          }

          this.currentPlayer = 'X';
          this.updateTurnUI();
          this.dom.undoBtn.disabled = this.moveHistory.length === 0;
        }
      }, delay);
    }

    getAvailableMoves(board = this.boardState) {
      const moves = [];
      board.forEach((val, idx) => {
        if (val === null) moves.push(idx);
      });
      return moves;
    }

    getRandomMove() {
      const available = this.getAvailableMoves();
      return available[Math.floor(Math.random() * available.length)];
    }

    getMediumMove() {
      if (Math.random() > 0.7) return this.getRandomMove();

      const available = this.getAvailableMoves();
      for (let move of available) {
        const tempBoard = [...this.boardState];
        tempBoard[move] = 'O';
        if (this.checkWinner(tempBoard)) return move;
      }
      for (let move of available) {
        const tempBoard = [...this.boardState];
        tempBoard[move] = 'X';
        if (this.checkWinner(tempBoard)) return move;
      }
      if (this.boardState[4] === null) return 4;
      return this.getRandomMove();
    }

    getBestMoveMinimax() {
      const available = this.getAvailableMoves();
      if (available.length === 9) {
        return [0, 2, 4, 6, 8][Math.floor(Math.random() * 5)];
      }

      let bestScore = -Infinity;
      let bestMove = available[0];

      for (let move of available) {
        const tempBoard = [...this.boardState];
        tempBoard[move] = 'O';
        const score = this.minimax(tempBoard, 0, false, -Infinity, Infinity);
        if (score > bestScore) {
          bestScore = score;
          bestMove = move;
        }
      }
      return bestMove;
    }

    minimax(board, depth, isMaximizing, alpha, beta) {
      const winResult = this.checkWinner(board);
      if (winResult) return winResult.winner === 'O' ? 10 - depth : depth - 10;
      if (this.checkTie(board)) return 0;

      const available = this.getAvailableMoves(board);

      if (isMaximizing) {
        let maxEval = -Infinity;
        for (let move of available) {
          board[move] = 'O';
          const evaluation = this.minimax(board, depth + 1, false, alpha, beta);
          board[move] = null;
          maxEval = Math.max(maxEval, evaluation);
          alpha = Math.max(alpha, evaluation);
          if (beta <= alpha) break;
        }
        return maxEval;
      } else {
        let minEval = Infinity;
        for (let move of available) {
          board[move] = 'X';
          const evaluation = this.minimax(board, depth + 1, true, alpha, beta);
          board[move] = null;
          minEval = Math.min(minEval, evaluation);
          beta = Math.min(beta, evaluation);
          if (beta <= alpha) break;
        }
        return minEval;
      }
    }

    checkWinner(board) {
      for (let combo of WINNING_COMBOS) {
        const [a, b, c] = combo;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
          return { winner: board[a], combo };
        }
      }
      return null;
    }

    checkTie(board) {
      return board.every((cell) => cell !== null);
    }

    handleGameOver(result) {
      this.isGameOver = true;
      this.totalRounds++;
      this.dom.undoBtn.disabled = true;

      if (result.winner === 'tie') {
        this.scores.ties++;
        this.scores.streakX = 0;
        this.scores.streakO = 0;
        this.sound.playTie();
        this.showResultModal({
          icon: '⚖️',
          title: "It's a Draw!",
          subtitle: 'A hard-fought stalemate with no open paths.',
          winnerName: 'Tie'
        });
      } else {
        const winner = result.winner;
        const winnerSym = this.getSymbol(winner);
        const winnerName = this.getPlayerDisplayName(winner);

        if (winner === 'X') {
          this.scores.x++;
          this.scores.streakX++;
          this.scores.streakO = 0;
        } else {
          this.scores.o++;
          this.scores.streakO++;
          this.scores.streakX = 0;
        }

        this.highlightWinningCells(result.combo);
        this.drawStrikeLine(result.combo, winner);

        this.sound.playWin();
        this.confetti.burst();

        setTimeout(() => {
          this.showResultModal({
            icon: '🏆',
            title: `${winnerName} Wins!`,
            subtitle: `${winnerSym} dominated the grid with a brilliant 3-in-a-row!`,
            winnerName: `${winnerName} (${winnerSym})`
          });
        }, 700);
      }

      this.saveData();
      this.renderScores();
      this.updateTurnUI();
    }

    highlightWinningCells(combo) {
      combo.forEach((idx) => this.dom.cells[idx].classList.add('win-cell'));
    }

    drawStrikeLine(combo, winner) {
      const boardRect = this.dom.board.getBoundingClientRect();
      const cell1Rect = this.dom.cells[combo[0]].getBoundingClientRect();
      const cell3Rect = this.dom.cells[combo[2]].getBoundingClientRect();

      const x1 = cell1Rect.left + cell1Rect.width / 2 - boardRect.left;
      const y1 = cell1Rect.top + cell1Rect.height / 2 - boardRect.top;
      const x2 = cell3Rect.left + cell3Rect.width / 2 - boardRect.left;
      const y2 = cell3Rect.top + cell3Rect.height / 2 - boardRect.top;

      this.dom.strikeLine.setAttribute('x1', x1);
      this.dom.strikeLine.setAttribute('y1', y1);
      this.dom.strikeLine.setAttribute('x2', x2);
      this.dom.strikeLine.setAttribute('y2', y2);

      this.dom.strikeSvg.className = `strike-line-svg visible ${
        winner === 'X' ? 'strike-line-x' : 'strike-line-o'
      }`;
    }

    clearStrikeLine() {
      this.dom.strikeSvg.className = 'strike-line-svg';
    }

    showResultModal({ icon, title, subtitle, winnerName }) {
      this.dom.modalIcon.textContent = icon;
      this.dom.modalTitle.textContent = title;
      this.dom.modalSubtitle.textContent = subtitle;
      this.dom.statRounds.textContent = this.totalRounds;
      this.dom.statWinner.textContent = winnerName;
      this.dom.resultModal.classList.remove('hidden');
    }

    getPlayerDisplayName(player) {
      if (this.gameMode !== 'pvp' && player === 'O') {
        if (this.gameMode === 'easy') return 'AI (Easy)';
        if (this.gameMode === 'medium') return 'AI (Medium)';
        return 'AI (Master)';
      }
      return this.playerNames[player] || `Player ${player}`;
    }

    updateTurnUI() {
      this.dom.board.setAttribute('data-turn', this.currentPlayer);
      this.updateCellGhosts();

      if (this.isGameOver) {
        this.dom.turnPill.className = 'turn-pill';
        this.dom.turnText.textContent = 'Game Over';
        this.dom.turnSymbol.textContent = '🏁';
        this.dom.cardX.classList.remove('active-turn');
        this.dom.cardO.classList.remove('active-turn');
        return;
      }

      const sym = this.getSymbol(this.currentPlayer);
      const name = this.getPlayerDisplayName(this.currentPlayer);

      this.dom.turnSymbol.textContent = sym;
      this.dom.turnText.textContent = `${name}'s Turn`;

      this.dom.turnPill.className = `turn-pill ${
        this.currentPlayer === 'X' ? 'turn-x' : 'turn-o'
      }`;

      this.dom.cardX.classList.toggle('active-turn', this.currentPlayer === 'X');
      this.dom.cardO.classList.toggle('active-turn', this.currentPlayer === 'O');
    }

    renderScores() {
      this.dom.scoreX.textContent = this.scores.x;
      this.dom.scoreO.textContent = this.scores.o;
      this.dom.scoreTies.textContent = this.scores.ties;

      this.dom.streakX.textContent = `Streak: ${this.scores.streakX} 🔥`;
      this.dom.streakO.textContent = `Streak: ${this.scores.streakO} 🔥`;

      this.dom.playerXLabel.textContent = this.playerNames.X;
      this.dom.playerOLabel.textContent =
        this.gameMode === 'pvp' ? this.playerNames.O : 'AI Robot';
    }

    undoMove() {
      if (this.isGameOver || this.moveHistory.length === 0 || this.isAiThinking) return;

      if (this.gameMode === 'pvp') {
        const lastMove = this.moveHistory.pop();
        this.revertMove(lastMove.index);
        this.currentPlayer = lastMove.player;
      } else {
        if (this.moveHistory.length >= 2) {
          const aiMove = this.moveHistory.pop();
          this.revertMove(aiMove.index);
          const playerMove = this.moveHistory.pop();
          this.revertMove(playerMove.index);
          this.currentPlayer = 'X';
        } else if (this.moveHistory.length === 1) {
          const move = this.moveHistory.pop();
          this.revertMove(move.index);
          this.currentPlayer = 'X';
        }
      }

      this.updateTurnUI();
      this.dom.undoBtn.disabled = this.moveHistory.length === 0;
    }

    revertMove(index) {
      this.boardState[index] = null;
      const cell = this.dom.cells[index];
      cell.textContent = '';
      cell.className = 'cell';
    }

    resetRound(keepStartingPlayer = false) {
      this.boardState.fill(null);
      this.moveHistory = [];
      this.isGameOver = false;
      this.isAiThinking = false;

      this.dom.cells.forEach((cell) => {
        cell.textContent = '';
        cell.className = 'cell';
      });

      this.clearStrikeLine();
      this.dom.resultModal.classList.add('hidden');
      this.dom.aiSpinner.classList.add('hidden');
      this.dom.undoBtn.disabled = true;

      this.currentPlayer = 'X';
      this.updateTurnUI();
    }

    resetScores() {
      this.scores = { x: 0, o: 0, ties: 0, streakX: 0, streakO: 0 };
      this.totalRounds = 0;
      this.saveData();
      this.renderScores();
      this.resetRound();
    }

    openSettings() {
      this.dom.settingsModal.classList.remove('hidden');
      this.dom.player1Input.value = this.playerNames.X;
      this.dom.player2Input.value = this.playerNames.O;
      this.dom.themeChoices.forEach((b) => {
        b.classList.toggle('active', b.dataset.theme === this.currentTheme);
      });
    }

    closeSettings() {
      this.dom.settingsModal.classList.add('hidden');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.ticTacToe = new TicTacToeGame();
  });
})();
