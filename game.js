/* ===== NeuroFlex – Game Engine ===== */

// ---------- State ----------
let currentGame = null;
let gameTimer = null;
let timeLeft = 30;
const GAME_DURATION = 30;

let score = 0;
let level = 1;
let streak = 0;
let bestStreakRound = 0;
let correctCount = 0;
let wrongCount = 0;
let roundHistory = []; // array of booleans

// Persistent stats
let totalScore = parseInt(localStorage.getItem('nf_total') || '0');
let bestStreak = parseInt(localStorage.getItem('nf_streak') || '0');
let gamesPlayed = parseInt(localStorage.getItem('nf_games') || '0');

// ---------- DOM refs ----------
const $home = document.getElementById('homeScreen');
const $game = document.getElementById('gameScreen');
const $results = document.getElementById('resultsScreen');

function updateHomeStats() {
  document.getElementById('totalScore').textContent = totalScore;
  document.getElementById('bestStreak').textContent = bestStreak;
  document.getElementById('gamesPlayed').textContent = gamesPlayed;
}
updateHomeStats();

// ---------- Navigation ----------
function showScreen(el) {
  [$home, $game, $results].forEach(s => s.classList.remove('active'));
  el.classList.add('active');
}

function goHome() {
  clearInterval(gameTimer);
  currentGame = null;
  showScreen($home);
  updateHomeStats();
}

// ---------- Start ----------
function startGame(type) {
  currentGame = type;
  score = 0; level = 1; streak = 0; bestStreakRound = 0;
  correctCount = 0; wrongCount = 0; roundHistory = [];
  timeLeft = GAME_DURATION;

  // Hide all game contents
  document.querySelectorAll('.game-content').forEach(el => el.classList.add('hidden'));

  const titles = { stroop: 'Colores & Palabras', memory: 'Secuencia Visual', math: 'Cálculo Rápido', reaction: 'Reflejos' };
  document.getElementById('gameTitle').textContent = titles[type];
  updateMeta();
  showScreen($game);

  if (type === 'stroop') { document.getElementById('stroopGame').classList.remove('hidden'); nextStroop(); }
  else if (type === 'memory') { document.getElementById('memoryGame').classList.remove('hidden'); initMemory(); }
  else if (type === 'math') { document.getElementById('mathGame').classList.remove('hidden'); nextMath(); }
  else if (type === 'reaction') { document.getElementById('reactionGame').classList.remove('hidden'); initReaction(); }

  startTimer();
}

function replayGame() { if (currentGame) startGame(currentGame); }

// ---------- Timer ----------
function startTimer() {
  const circle = document.getElementById('timerCircle');
  const text = document.getElementById('timerText');
  const circumference = 2 * Math.PI * 26; // r=26
  circle.style.strokeDasharray = circumference;

  clearInterval(gameTimer);
  timeLeft = GAME_DURATION;

  function tick() {
    text.textContent = timeLeft;
    const offset = circumference * (1 - timeLeft / GAME_DURATION);
    circle.style.strokeDashoffset = offset;
    circle.classList.remove('warning', 'danger');
    if (timeLeft <= 5) circle.classList.add('danger');
    else if (timeLeft <= 10) circle.classList.add('warning');

    if (timeLeft <= 0) { clearInterval(gameTimer); endGame(); return; }
    timeLeft--;
  }
  tick();
  gameTimer = setInterval(tick, 1000);
}

// ---------- Meta ----------
function updateMeta() {
  document.getElementById('metaLevel').innerHTML =
    `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1l2 5h5l-4 3 1.5 5L8 11l-4.5 3L5 9 1 6h5z"/></svg> Nivel ${level}`;
  document.getElementById('metaScore').innerHTML =
    `<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="8" r="6"/></svg> ${score} pts`;
}

function recordAnswer(correct) {
  roundHistory.push(correct);
  if (correct) {
    correctCount++; streak++;
    score += 10 + streak * 2;
    if (streak > bestStreakRound) bestStreakRound = streak;
    if (streak >= 3) showStreak();
  } else {
    wrongCount++; streak = 0; hideStreak();
  }
  // Level up every 5 correct
  level = Math.floor(correctCount / 5) + 1;
  updateMeta();
  showFeedback(correct);
}

// ---------- Feedback ----------
function showFeedback(correct) {
  const id = currentGame + 'Feedback';
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = correct ? '✓' : '✗';
  el.style.color = correct ? 'var(--success)' : 'var(--danger)';
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

function showStreak() {
  const bar = document.getElementById('streakBar');
  document.getElementById('streakCount').textContent = streak;
  bar.classList.add('visible');
}
function hideStreak() {
  document.getElementById('streakBar').classList.remove('visible');
}

// ==================== STROOP ====================
const STROOP_COLORS = [
  { name: 'Rojo', hex: '#EF4444' },
  { name: 'Azul', hex: '#3B82F6' },
  { name: 'Verde', hex: '#10B981' },
  { name: 'Amarillo', hex: '#F59E0B' },
  { name: 'Rosa', hex: '#EC4899' },
  { name: 'Naranja', hex: '#F97316' },
];

function nextStroop() {
  if (currentGame !== 'stroop') return;
  const wordColor = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
  let textColor;
  do { textColor = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)]; }
  while (textColor.name === wordColor.name);

  const wordEl = document.getElementById('stroopWord');
  wordEl.textContent = wordColor.name;
  wordEl.style.color = textColor.hex;
  wordEl.style.animation = 'none';
  void wordEl.offsetWidth;
  wordEl.style.animation = 'wordPop 0.3s ease';

  // Build options: correct answer + 3 distractors
  let options = [textColor];
  while (options.length < 4) {
    const c = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    if (!options.find(o => o.name === c.name)) options.push(c);
  }
  options = shuffle(options);

  const container = document.getElementById('stroopOptions');
  container.innerHTML = '';
  options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'stroop-btn';
    btn.textContent = opt.name;
    btn.onclick = () => {
      const correct = opt.name === textColor.name;
      recordAnswer(correct);
      btn.style.background = correct ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)';
      btn.style.borderColor = correct ? 'var(--success)' : 'var(--danger)';
      setTimeout(() => nextStroop(), 400);
    };
    container.appendChild(btn);
  });
}

// ==================== MEMORY ====================
let memorySequence = [];
let memoryInput = [];
let memoryPhase = 'show'; // show | input

function initMemory() {
  memorySequence = [];
  memoryInput = [];
  const grid = document.getElementById('memoryGrid');
  const size = 3;
  grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
  grid.innerHTML = '';
  for (let i = 0; i < size * size; i++) {
    const cell = document.createElement('div');
    cell.className = 'memory-cell';
    cell.dataset.index = i;
    cell.onclick = () => handleMemoryClick(i);
    grid.appendChild(cell);
  }
  addToSequence();
}

function addToSequence() {
  memoryPhase = 'show';
  const count = 9;
  const next = Math.floor(Math.random() * count);
  memorySequence.push(next);
  document.getElementById('memoryInstruction').textContent = 'Observa la secuencia...';
  playSequence();
}

function playSequence() {
  const cells = document.querySelectorAll('.memory-cell');
  let i = 0;
  const speed = Math.max(300, 600 - level * 30);
  function lightUp() {
    if (i >= memorySequence.length) {
      memoryPhase = 'input';
      memoryInput = [];
      document.getElementById('memoryInstruction').textContent = 'Tu turno: repite la secuencia';
      return;
    }
    cells[memorySequence[i]].classList.add('lit');
    setTimeout(() => {
      cells[memorySequence[i]].classList.remove('lit');
      i++;
      setTimeout(lightUp, 200);
    }, speed);
  }
  setTimeout(lightUp, 500);
}

function handleMemoryClick(index) {
  if (memoryPhase !== 'input' || currentGame !== 'memory') return;
  const cells = document.querySelectorAll('.memory-cell');
  const expected = memorySequence[memoryInput.length];

  if (index === expected) {
    cells[index].classList.add('correct');
    setTimeout(() => cells[index].classList.remove('correct'), 300);
    memoryInput.push(index);
    if (memoryInput.length === memorySequence.length) {
      recordAnswer(true);
      setTimeout(() => addToSequence(), 600);
    }
  } else {
    cells[index].classList.add('wrong');
    setTimeout(() => cells[index].classList.remove('wrong'), 400);
    recordAnswer(false);
    memorySequence = [];
    setTimeout(() => addToSequence(), 800);
  }
}

// ==================== MATH ====================
function nextMath() {
  if (currentGame !== 'math') return;
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a, b, answer;
  const maxNum = 10 + level * 5;

  if (op === '+') {
    a = Math.floor(Math.random() * maxNum) + 1;
    b = Math.floor(Math.random() * maxNum) + 1;
    answer = a + b;
  } else if (op === '-') {
    a = Math.floor(Math.random() * maxNum) + 1;
    b = Math.floor(Math.random() * a) + 1;
    answer = a - b;
  } else {
    a = Math.floor(Math.random() * 12) + 2;
    b = Math.floor(Math.random() * 12) + 2;
    answer = a * b;
  }

  const problemEl = document.getElementById('mathProblem');
  problemEl.textContent = `${a} ${op} ${b} = ?`;
  problemEl.style.animation = 'none';
  void problemEl.offsetWidth;
  problemEl.style.animation = 'wordPop 0.3s ease';

  // Generate options
  let options = [answer];
  while (options.length < 4) {
    const offset = Math.floor(Math.random() * 10) - 5;
    const wrong = answer + (offset === 0 ? 1 : offset);
    if (!options.includes(wrong) && wrong >= 0) options.push(wrong);
  }
  options = shuffle(options);

  const container = document.getElementById('mathOptions');
  container.innerHTML = '';
  options.forEach(val => {
    const btn = document.createElement('button');
    btn.className = 'math-btn';
    btn.textContent = val;
    btn.onclick = () => {
      const correct = val === answer;
      recordAnswer(correct);
      btn.style.background = correct ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)';
      btn.style.borderColor = correct ? 'var(--success)' : 'var(--danger)';
      setTimeout(() => nextMath(), 400);
    };
    container.appendChild(btn);
  });
}

// ==================== REACTION ====================
let reactionState = 'idle'; // idle | waiting | go | done
let reactionStart = 0;
let reactionTimeout = null;
let reactionRounds = 0;
let reactionTotalTime = 0;

function initReaction() {
  reactionState = 'idle';
  reactionRounds = 0;
  reactionTotalTime = 0;
  const area = document.getElementById('reactionArea');
  area.className = 'reaction-area';
  document.getElementById('reactionMessage').textContent = 'Toca para comenzar';
  document.getElementById('reactionTime').textContent = '';
}

function handleReactionClick() {
  if (currentGame !== 'reaction') return;
  const area = document.getElementById('reactionArea');
  const msg = document.getElementById('reactionMessage');
  const time = document.getElementById('reactionTime');

  if (reactionState === 'idle') {
    reactionState = 'waiting';
    area.className = 'reaction-area waiting';
    msg.textContent = 'Espera el verde...';
    time.textContent = '';
    const delay = 1000 + Math.random() * 3000;
    reactionTimeout = setTimeout(() => {
      reactionState = 'go';
      area.className = 'reaction-area go';
      msg.textContent = '¡TOCA AHORA!';
      reactionStart = performance.now();
    }, delay);
  } else if (reactionState === 'waiting') {
    // Too early!
    clearTimeout(reactionTimeout);
    reactionState = 'idle';
    area.className = 'reaction-area';
    msg.textContent = '¡Demasiado pronto! Toca para reintentar';
    time.textContent = '';
    recordAnswer(false);
  } else if (reactionState === 'go') {
    const elapsed = Math.round(performance.now() - reactionStart);
    reactionState = 'idle';
    area.className = 'reaction-area result';
    msg.textContent = 'Tiempo de reacción';
    time.textContent = elapsed + ' ms';
    reactionRounds++;
    reactionTotalTime += elapsed;
    const isGood = elapsed < 400;
    recordAnswer(isGood);
    if (isGood) score += Math.max(0, 50 - Math.floor(elapsed / 10));
    updateMeta();
    setTimeout(() => {
      if (currentGame === 'reaction') {
        area.className = 'reaction-area';
        msg.textContent = 'Toca para continuar';
        time.textContent = '';
      }
    }, 1200);
  }
}

// ==================== END GAME ====================
function endGame() {
  hideStreak();
  clearTimeout(reactionTimeout);

  // Save stats
  totalScore += score;
  if (bestStreakRound > bestStreak) bestStreak = bestStreakRound;
  gamesPlayed++;
  localStorage.setItem('nf_total', totalScore);
  localStorage.setItem('nf_streak', bestStreak);
  localStorage.setItem('nf_games', gamesPlayed);

  // Results
  const total = correctCount + wrongCount;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  let icon, title;
  if (accuracy >= 80) { icon = '🏆'; title = '¡Extraordinario!'; }
  else if (accuracy >= 60) { icon = '⭐'; title = '¡Muy bien!'; }
  else if (accuracy >= 40) { icon = '💪'; title = '¡Buen esfuerzo!'; }
  else { icon = '🧠'; title = '¡Sigue practicando!'; }

  document.getElementById('resultsIcon').textContent = icon;
  document.getElementById('resultsTitle').textContent = title;
  document.getElementById('resultsSubtitle').textContent =
    currentGame === 'reaction'
      ? `Promedio: ${reactionRounds > 0 ? Math.round(reactionTotalTime / reactionRounds) : '--'} ms`
      : `Has respondido ${total} preguntas`;

  document.getElementById('resultScore').textContent = score;
  document.getElementById('resultAccuracy').textContent = accuracy + '%';
  document.getElementById('resultStreak').textContent = bestStreakRound;

  // Mini bar chart
  const chart = document.getElementById('resultsChart');
  chart.innerHTML = '';
  const recent = roundHistory.slice(-20);
  recent.forEach(r => {
    const bar = document.createElement('div');
    bar.className = 'chart-bar ' + (r ? 'correct' : 'wrong');
    bar.style.height = r ? (40 + Math.random() * 60) + '%' : '20%';
    chart.appendChild(bar);
  });

  showScreen($results);
}

// ==================== UTILS ====================
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
