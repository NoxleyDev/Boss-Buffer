/* BOSS BUFFER 0.3.2 — Click Rush, Snake and Traffic Light. */
(() => {
  'use strict';

  const RECORD_KEYS = {
    rush: 'bossbuffer-record-clickrush',
    snake: 'bossbuffer-record-snake',
    traffic: 'bossbuffer-record-traffic'
  };
  const memoryRecords = { rush: 0, snake: 0, traffic: 0 };
  const labels = {
    rush: { en: 'Click Rush', es: 'Click Rush' },
    snake: { en: 'Snake', es: 'Snake' },
    traffic: { en: 'Traffic Light', es: 'Semáforo' }
  };
  let active = null;

  const tr = (en, es) => active?.lang === 'es' ? es : en;
  const audio = name => window.BossBufferAudio?.sfx(name);
  const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  function readRecord(kind) {
    try {
      const value = Number(localStorage.getItem(RECORD_KEYS[kind]));
      if (Number.isFinite(value) && value >= 0) memoryRecords[kind] = value;
    } catch (_) { /* use the in-memory fallback when storage is disabled */ }
    return memoryRecords[kind] || 0;
  }

  function writeRecord(kind, score) {
    const best = readRecord(kind);
    if (score <= best) return false;
    memoryRecords[kind] = score;
    try { localStorage.setItem(RECORD_KEYS[kind], String(score)); } catch (_) { /* current-session record still works */ }
    window.dispatchEvent(new CustomEvent('bossbuffer:minigame-record-updated', { detail: { kind, score } }));
    return true;
  }

  function stop() {
    if (!active) return;
    if (active.interval) clearInterval(active.interval);
    if (active.timeout) clearTimeout(active.timeout);
    if (active.clickHandler) active.stage.removeEventListener('click', active.clickHandler);
    if (active.keyHandler) window.removeEventListener('keydown', active.keyHandler);
    const stage = active.stage;
    const language = active.lang;
    if (stage?.isConnected) {
      stage.innerHTML = `<div class="mini-stage-placeholder"><span>✦</span><b>${trFor(language, 'Choose your game', 'Elige tu juego')}</b><small>${trFor(language, 'Your personal bests are saved on this device.', 'Tus récords se guardan en este dispositivo.')}</small></div>`;
    }
    active = null;
  }

  function recordText(kind) {
    const best = readRecord(kind);
    if (kind === 'rush') return `${best} ${tr('clicks', 'clics')}`;
    if (kind === 'snake') return `${best} ${tr('points', 'puntos')}`;
    return `${best} ${tr('points', 'puntos')}`;
  }

  function gameIntro(kind, description) {
    const title = labels[kind][active.lang];
    return `<div class="mini-game-intro mini-${kind}-theme">
      <div class="mini-game-emblem mini-emblem-${kind}">${kind === 'rush' ? '✦' : kind === 'snake' ? '●' : '🚦'}</div>
      <div class="mini-game-eyebrow">FUNBOX ARCADE · ${tr('PERSONAL BEST', 'RÉCORD PERSONAL')}</div>
      <h3>${title}</h3>
      <p>${description}</p>
      <div class="mini-record-card"><span>${tr('YOUR RECORD', 'TU RÉCORD')}</span><strong>${recordText(kind)}</strong></div>
      <div class="mini-intro-actions"><button class="mini-primary" data-mini-action="start">${tr('START GAME', 'EMPEZAR')}</button><button class="mini-secondary" data-mini-action="record">${tr('VIEW RECORD', 'VER RÉCORD')}</button></div>
      <p class="mini-record-note hidden" data-record-note>${tr('Your best score is saved on this device.', 'Tu mejor puntuación se guarda en este dispositivo.')}</p>
    </div>`;
  }

  function updateRecordDisplay(kind, stage) {
    const target = stage.querySelector('[data-best-score]');
    if (target) target.textContent = recordText(kind);
  }

  function showEnd(kind, stage, score, detail = '') {
    const bestBefore = readRecord(kind);
    const isRecord = score > bestBefore || !!active?.recordBroken;
    if (score > bestBefore) writeRecord(kind, score);
    const best = readRecord(kind);
    const title = labels[kind][active.lang];
    const scoreLabel = kind === 'rush' ? tr('clicks', 'clics') : tr('points', 'puntos');
    stage.innerHTML = `<div class="mini-game-result ${isRecord ? 'new-record' : ''}">
      <div class="result-trophy">${isRecord ? '🏆' : '✦'}</div>
      <div class="mini-game-eyebrow">${isRecord ? tr('NEW PERSONAL RECORD!', '¡NUEVO RÉCORD PERSONAL!') : tr('ROUND FINISHED', 'PARTIDA TERMINADA')}</div>
      <h3>${title}</h3>
      <div class="result-score"><strong>${score}</strong><span>${scoreLabel}</span></div>
      ${detail ? `<p>${detail}</p>` : ''}
      <div class="mini-record-card"><span>${tr('PERSONAL BEST', 'RÉCORD PERSONAL')}</span><strong>${best} ${scoreLabel}</strong></div>
      <div class="mini-intro-actions"><button class="mini-primary" data-mini-action="restart">${tr('PLAY AGAIN', 'VOLVER A JUGAR')}</button><button class="mini-secondary" data-mini-action="record">${tr('VIEW RECORD', 'VER RÉCORD')}</button></div>
      <p class="mini-record-note hidden" data-record-note>${tr('This record is saved locally on this device.', 'Este récord se guarda localmente en este dispositivo.')}</p>
    </div>`;
    if (!(isRecord && score > bestBefore)) audio('gameover');
  }

  function beginRush(stage) {
    active.score = 0;
    active.recordBroken = false;
    active.playing = true;
    active.startedAt = performance.now();
    active.duration = 15000;
    stage.innerHTML = `<div class="mini-game-play mini-rush-play">
      <div class="mini-play-head"><div><span class="mini-game-eyebrow">${tr('REACTION CHALLENGE', 'RETO DE REFLEJOS')}</span><h3>Click Rush</h3></div><div class="mini-stat-pills"><span>${tr('TIME', 'TIEMPO')} <b data-rush-time>15.0</b>s</span><span>${tr('BEST', 'RÉCORD')} <b data-best-score>${readRecord('rush')}</b></span></div></div>
      <div class="rush-arena"><div class="rush-burst burst-one"></div><div class="rush-burst burst-two"></div><button class="rush-tap-button" data-mini-action="rush-tap"><span>CLICK!</span><small>${tr('TAP AS FAST AS YOU CAN', '¡PULSA TAN RÁPIDO COMO PUEDAS!')}</small></button></div>
      <div class="mini-score-footer"><span>${tr('YOUR SCORE', 'TU PUNTUACIÓN')}</span><strong data-rush-score>0</strong><button class="mini-secondary mini-small-button" data-mini-action="restart">↻ ${tr('RESTART', 'REINICIAR')}</button></div>
    </div>`;
    audio('start');
    active.interval = setInterval(() => {
      if (!active || active.kind !== 'rush') return;
      const left = Math.max(0, active.duration - (performance.now() - active.startedAt));
      const timer = stage.querySelector('[data-rush-time]');
      if (timer) timer.textContent = (left / 1000).toFixed(1);
      if (left <= 0) {
        clearInterval(active.interval); active.interval = null; active.playing = false;
        showEnd('rush', stage, active.score, tr('15 seconds. How quick are your fingers?', '15 segundos. ¿Qué rapidez tienen tus dedos?'));
      }
    }, 60);
  }

  const SNAKE_COLS = 24;
  const SNAKE_ROWS = 18;
  const CELL = 20;

  function randomFood(snake) {
    let food;
    do { food = { x: randomInt(1, SNAKE_COLS - 2), y: randomInt(1, SNAKE_ROWS - 2) }; }
    while (snake.some(part => part.x === food.x && part.y === food.y));
    return food;
  }

  function snakeBody() {
    const midX = Math.floor(SNAKE_COLS / 2);
    const midY = Math.floor(SNAKE_ROWS / 2);
    active.snake = [
      { x: midX, y: midY },
      { x: midX - 1, y: midY },
      { x: midX - 2, y: midY },
      { x: midX - 3, y: midY }
    ];
    active.direction = { x: 1, y: 0 };
    active.nextDirection = { x: 1, y: 0 };
    active.food = randomFood(active.snake);
  }

  function snakeHud(stage) {
    const score = stage.querySelector('[data-snake-score]');
    const lives = stage.querySelector('[data-snake-lives]');
    const best = stage.querySelector('[data-best-score]');
    if (score) score.textContent = String(active.score);
    if (lives) lives.textContent = '♥ '.repeat(active.lives).trim() + (active.lives < 3 ? ' ♡ '.repeat(3 - active.lives).trim() : '');
    if (best) best.textContent = String(readRecord('snake'));
  }

  function drawSnake(stage) {
    const canvas = stage.querySelector('#snake-canvas');
    if (!canvas || !active) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#102c39'); bg.addColorStop(1, '#173f45');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(177,235,216,.075)'; ctx.lineWidth = 1;
    for (let x = 0; x <= SNAKE_COLS; x++) { ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, h); ctx.stroke(); }
    for (let y = 0; y <= SNAKE_ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(w, y * CELL); ctx.stroke(); }

    const fx = (active.food.x + .5) * CELL, fy = (active.food.y + .5) * CELL;
    ctx.save(); ctx.shadowColor = '#ff9b73'; ctx.shadowBlur = 17;
    const foodGrad = ctx.createRadialGradient(fx - 3, fy - 3, 1, fx, fy, 10);
    foodGrad.addColorStop(0, '#fff0bd'); foodGrad.addColorStop(.38, '#ffb17a'); foodGrad.addColorStop(1, '#e95c67');
    ctx.fillStyle = foodGrad; ctx.beginPath(); ctx.arc(fx, fy, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    active.snake.forEach((part, index) => {
      const x = part.x * CELL + 1, y = part.y * CELL + 1;
      const size = CELL - 2;
      const grad = ctx.createLinearGradient(x, y, x + size, y + size);
      if (index === 0) { grad.addColorStop(0, '#c7ffb0'); grad.addColorStop(1, '#57d5a2'); }
      else { grad.addColorStop(0, '#70e0b0'); grad.addColorStop(1, '#249b82'); }
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, size, size, index === 0 ? 7 : 5);
      if (index === 0) {
        ctx.fillStyle = '#173b3b';
        const dx = active.direction.x, dy = active.direction.y;
        const eye1 = { x: x + 10 + dx * 2 - dy * 4, y: y + 9 + dy * 2 - dx * 4 };
        const eye2 = { x: x + 10 + dx * 2 + dy * 4, y: y + 9 + dy * 2 + dx * 4 };
        ctx.beginPath(); ctx.arc(eye1.x, eye1.y, 1.8, 0, Math.PI * 2); ctx.arc(eye2.x, eye2.y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  function roundRect(ctx, x, y, w, h, radius) {
    ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.arcTo(x + w, y, x + w, y + h, radius); ctx.arcTo(x + w, y + h, x, y + h, radius); ctx.arcTo(x, y + h, x, y, radius); ctx.arcTo(x, y, x + w, y, radius); ctx.closePath(); ctx.fill();
  }

  function snakeLivesLost(stage) {
    active.lives--;
    audio('life');
    if (active.lives <= 0) {
      clearInterval(active.interval); active.interval = null; active.playing = false;
      showEnd('snake', stage, active.score, tr('Three lives used. Better luck next run!', 'Has agotado las tres vidas. ¡Mejor suerte la próxima vez!'));
      return true;
    }
    snakeBody(); snakeHud(stage); drawSnake(stage);
    const feedback = stage.querySelector('[data-snake-feedback]');
    if (feedback) feedback.textContent = tr('Careful! One life lost.', '¡Cuidado! Has perdido una vida.');
    return false;
  }

  function snakeTick(stage) {
    if (!active || active.kind !== 'snake' || !active.playing) return;
    active.direction = active.nextDirection;
    const head = active.snake[0];
    const next = { x: head.x + active.direction.x, y: head.y + active.direction.y };
    const hitsWall = next.x < 0 || next.y < 0 || next.x >= SNAKE_COLS || next.y >= SNAKE_ROWS;
    const hitsSelf = active.snake.some((part, index) => index < active.snake.length - 1 && part.x === next.x && part.y === next.y);
    if (hitsWall || hitsSelf) { snakeLivesLost(stage); return; }
    active.snake.unshift(next);
    if (next.x === active.food.x && next.y === active.food.y) {
      active.score += 10;
      if (writeRecord('snake', active.score)) active.recordBroken = true;
      active.food = randomFood(active.snake);
      audio('eat');
      snakeHud(stage);
      const feedback = stage.querySelector('[data-snake-feedback]');
      if (feedback) feedback.textContent = tr('Nice! Keep going.', '¡Bien! Sigue así.');
    } else active.snake.pop();
    drawSnake(stage);
  }

  function setSnakeDirection(direction) {
    if (!active || active.kind !== 'snake' || !active.playing) return;
    const dirs = {
      up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
    };
    const next = dirs[direction]; if (!next) return;
    if (next.x === -active.direction.x && next.y === -active.direction.y) return;
    active.nextDirection = next;
  }

  function beginSnake(stage) {
    active.score = 0; active.lives = 3; active.playing = true; active.recordBroken = false;
    snakeBody();
    stage.innerHTML = `<div class="mini-game-play mini-snake-play">
      <div class="mini-play-head"><div><span class="mini-game-eyebrow">${tr('ARCADE CLASSIC', 'CLÁSICO ARCADE')}</span><h3>Snake</h3></div><div class="mini-stat-pills"><span>${tr('SCORE', 'PUNTOS')} <b data-snake-score>0</b></span><span class="snake-lives" data-snake-lives>♥ ♥ ♥</span></div></div>
      <div class="snake-board-wrap"><canvas id="snake-canvas" width="480" height="360" aria-label="Snake game board"></canvas><div class="snake-board-glow"></div></div>
      <div class="snake-controls"><div class="snake-record-line"><span>${tr('BEST', 'RÉCORD')} <b data-best-score>${readRecord('snake')}</b></span><span data-snake-feedback>${tr('Use arrow keys or the pad.', 'Usa las flechas o los controles.')}</span></div>
      <div class="snake-pad" aria-label="Direction controls"><button data-mini-action="snake-dir" data-dir="up" aria-label="Up">▲</button><div><button data-mini-action="snake-dir" data-dir="left" aria-label="Left">◀</button><button data-mini-action="snake-dir" data-dir="down" aria-label="Down">▼</button><button data-mini-action="snake-dir" data-dir="right" aria-label="Right">▶</button></div></div></div>
    </div>`;
    snakeHud(stage); drawSnake(stage); audio('start');
    active.interval = setInterval(() => snakeTick(stage), 135);
    active.keyHandler = event => {
      if (!active || active.kind !== 'snake' || !active.playing) return;
      if (event.target && event.target.closest && event.target.closest('input, textarea, select')) return;
      const focusedWindow = stage.closest('.app-window');
      if (focusedWindow && !focusedWindow.classList.contains('window-focused')) return;
      const map = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
      if (map[event.key]) { event.preventDefault(); setSnakeDirection(map[event.key]); }
    };
    window.addEventListener('keydown', active.keyHandler);
  }

  const trafficNames = {
    wait: { en: 'WAIT', es: 'ESPERA' },
    red: { en: 'STOP', es: 'ALTO' },
    green: { en: 'GO!', es: '¡YA!' }
  };

  function renderTraffic(stage) {
    if (!active || active.kind !== 'traffic') return;
    const phase = active.phase;
    const panel = stage.querySelector('.traffic-signal');
    const status = stage.querySelector('[data-traffic-status]');
    const lives = stage.querySelector('[data-traffic-lives]');
    const score = stage.querySelector('[data-traffic-score]');
    const best = stage.querySelector('[data-best-score]');
    if (panel) panel.dataset.phase = phase;
    if (status) { status.textContent = trafficNames[phase][active.lang]; status.className = `traffic-state-label state-${phase}`; }
    if (lives) lives.textContent = '♥ '.repeat(active.lives).trim() + (active.lives < 3 ? ' ♡ '.repeat(3 - active.lives).trim() : '');
    if (score) score.textContent = String(active.score);
    if (best) best.textContent = String(readRecord('traffic'));
    const feedback = stage.querySelector('[data-traffic-feedback]');
    if (feedback) feedback.textContent = phase === 'green' ? tr('CLICK NOW!', '¡PULSA AHORA!') : tr('Wait for green.', 'Espera al verde.');
  }

  function trafficGameOver(stage) {
    clearTimeout(active.timeout); active.timeout = null;
    active.playing = false;
    showEnd('traffic', stage, active.score, tr('You had three chances. Train your reaction time!', 'Tenías tres oportunidades. ¡Entrena tus reflejos!'));
  }

  function trafficLoseLife(stage, missedGreen = false) {
    if (!active || !active.playing) return;
    active.lives--;
    audio('wrong');
    if (active.lives <= 0) { trafficGameOver(stage); return; }
    renderTraffic(stage);
    const feedback = stage.querySelector('[data-traffic-feedback]');
    if (feedback) feedback.textContent = missedGreen ? tr('Too slow! One life lost.', '¡Demasiado lento! Has perdido una vida.') : tr('Not green! One life lost.', '¡No estaba verde! Has perdido una vida.');
  }

  function trafficNext(stage) {
    if (!active || active.kind !== 'traffic' || !active.playing) return;
    const options = ['wait', 'red', 'wait', 'green', 'wait', 'green', 'red'];
    let next = options[randomInt(0, options.length - 1)];
    if (next === active.phase) next = next === 'green' ? 'wait' : 'green';
    active.phase = next;
    renderTraffic(stage);
    const duration = next === 'green' ? randomInt(900, 1450) : next === 'red' ? randomInt(650, 1150) : randomInt(550, 1050);
    active.timeout = setTimeout(() => {
      if (!active || active.kind !== 'traffic' || !active.playing) return;
      if (active.phase === 'green') trafficLoseLife(stage, true);
      if (active && active.playing) trafficNext(stage);
    }, duration);
  }

  function beginTraffic(stage) {
    active.score = 0; active.lives = 3; active.playing = true; active.recordBroken = false; active.phase = 'wait';
    stage.innerHTML = `<div class="mini-game-play mini-traffic-play">
      <div class="mini-play-head"><div><span class="mini-game-eyebrow">${tr('REFLEX TEST', 'PRUEBA DE REFLEJOS')}</span><h3>${labels.traffic[active.lang]}</h3></div><div class="mini-stat-pills"><span>${tr('SCORE', 'PUNTOS')} <b data-traffic-score>0</b></span><span class="traffic-lives" data-traffic-lives>♥ ♥ ♥</span></div></div>
      <div class="traffic-arena"><div class="traffic-signal" data-phase="wait"><i class="traffic-light red-light"></i><i class="traffic-light amber-light"></i><i class="traffic-light green-light"></i></div><div class="traffic-copy"><strong class="traffic-state-label state-wait" data-traffic-status>WAIT</strong><p>${tr('Only tap while the green light is on.', 'Pulsa solo cuando esté encendida la luz verde.')}</p></div></div>
      <button class="traffic-hit-button" data-mini-action="traffic-hit"><span>${tr('TAP THE LIGHT', 'PULSA EL SEMÁFORO')}</span><small data-traffic-feedback>${tr('Wait for green.', 'Espera al verde.')}</small></button>
      <div class="traffic-footer"><span>${tr('BEST', 'RÉCORD')} <b data-best-score>${readRecord('traffic')}</b></span><button class="mini-secondary mini-small-button" data-mini-action="restart">↻ ${tr('RESTART', 'REINICIAR')}</button></div>
    </div>`;
    audio('start');
    // Begin with an unpredictable wait, so the player must pay attention.
    active.timeout = setTimeout(() => trafficNext(stage), randomInt(700, 1250));
  }

  function toggleRecord(stage) {
    const panel = stage.querySelector('[data-record-note]');
    if (!panel) return;
    const willShow = panel.classList.contains('hidden');
    panel.textContent = `${tr('Your personal best:', 'Tu récord personal:')} ${recordText(active.kind)}. ${tr('Saved on this device.', 'Guardado en este dispositivo.')}`;
    panel.classList.toggle('hidden', !willShow);
  }

  function handleAction(action, target, stage) {
    if (!active) return;
    if (action === 'record') { toggleRecord(stage); return; }
    if (action === 'start' || action === 'restart') {
      if (active.interval) clearInterval(active.interval);
      if (active.timeout) clearTimeout(active.timeout);
      if (active.keyHandler) { window.removeEventListener('keydown', active.keyHandler); active.keyHandler = null; }
      active.interval = null; active.timeout = null;
      if (active.kind === 'rush') beginRush(stage);
      if (active.kind === 'snake') beginSnake(stage);
      if (active.kind === 'traffic') beginTraffic(stage);
      return;
    }
    if (!active.playing) return;

    if (action === 'rush-tap' && active.kind === 'rush') {
      active.score++;
      const score = stage.querySelector('[data-rush-score]'); if (score) score.textContent = String(active.score);
      if (active.score % 3 === 0) audio('tap');
      return;
    }
    if (action === 'snake-dir' && active.kind === 'snake') { setSnakeDirection(target.dataset.dir); return; }
    if (action === 'traffic-hit' && active.kind === 'traffic') {
      if (active.phase === 'green') {
        active.score++;
        if (writeRecord('traffic', active.score)) active.recordBroken = true;
        clearTimeout(active.timeout);
        active.phase = 'wait';
        renderTraffic(stage);
        audio('green');
        active.timeout = setTimeout(() => trafficNext(stage), randomInt(250, 650));
      } else {
        trafficLoseLife(stage, false);
      }
    }
  }

  function start(kind, stage, language = 'en') {
    if (!['rush', 'snake', 'traffic'].includes(kind) || !stage) return;
    stop();
    active = { kind, stage, lang: language === 'es' ? 'es' : 'en', score: 0, lives: 3, playing: false, interval: null, timeout: null };
    const descriptions = {
      rush: trFor(active.lang, 'Tap as many times as you can in 15 seconds.', 'Pulsa tantas veces como puedas en 15 segundos.'),
      snake: trFor(active.lang, 'Eat the glowing food, grow longer and avoid the walls and your tail. Three lives.', 'Come la comida brillante, crece y evita las paredes y tu cola. Tienes tres vidas.'),
      traffic: trFor(active.lang, 'Tap only on GREEN. Red or WAIT means do not click. Three lives.', 'Pulsa solo con VERDE. Con ROJO o WAIT no hagas clic. Tienes tres vidas.')
    };
    stage.innerHTML = gameIntro(kind, descriptions[kind]);
    active.clickHandler = event => {
      const button = event.target.closest('[data-mini-action]');
      if (!button || !stage.contains(button)) return;
      handleAction(button.dataset.miniAction, button, stage);
    };
    stage.addEventListener('click', active.clickHandler);
  }

  function trFor(language, en, es) { return language === 'es' ? es : en; }
  function getRecord(kind) { return RECORD_KEYS[kind] ? readRecord(kind) : 0; }
  function getRecords() { return { rush: getRecord('rush'), snake: getRecord('snake'), traffic: getRecord('traffic') }; }

  window.BossBufferMiniGames = Object.freeze({ start, stop, getRecord, getRecords });
})();
