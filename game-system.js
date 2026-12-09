/*
 * BOSS BUFFER 0.3.2 — daily shift, objectives, localization and time tracking.
 * A workday lasts exactly 600,000 real milliseconds (10 minutes).
 * The in-game clock advances from 09:15 to 14:20 over that exact interval.
 */
(() => {
  'use strict';

  const DAY_LENGTH_MS = 600000;
  const WORK_PHASE_MS = 300000;
  const START_MINUTES = 9 * 60 + 15;
  const END_MINUTES = 14 * 60 + 20;
  const t = (en, es) => language === 'es' ? es : en;

  const strings = {
    menuSubtitle: ['OFFICE SIMULATOR', 'SIMULADOR DE OFICINA'],
    languageLabel: ['LANGUAGE', 'IDIOMA'],
    menuInstructions: ['Your first shift begins at 09:15. Complete your duties before the afternoon break.', 'Tu primera jornada empieza a las 09:15. Completa tus tareas antes del descanso de la tarde.'],
    startDay: ['START DAY 1', 'EMPEZAR DÍA 1'],
    helpMouse: ['Look around (captured)', 'Mirar alrededor (ratón capturado)'],
    helpE: ['Enter / leave the computer', 'Entrar / salir del ordenador'],
    helpC: ['Zoom the view while held', 'Acercar la vista mientras la mantienes'],
    helpEsc: ['Release mouse capture', 'Liberar el ratón'],
    helpFoot: ['You stay seated. Move the mouse to look; you cannot walk around.', 'Permaneces sentado. Mueve el ratón para mirar; no puedes caminar.'],
    gotIt: ['GOT IT', 'ENTENDIDO'],
    taskTitle: ["TODAY'S TASKS", 'TAREAS DE HOY'],
    workPeriod: ['WORK PERIOD', 'HORARIO DE TRABAJO'],
    breakPeriod: ['FREE TIME', 'TIEMPO LIBRE'],
    archiveEmails: ['Archive incoming emails', 'Archivar correos recibidos'],
    solveMath: ['Solve calculations', 'Resolver operaciones'],
    taskRemaining: ['remaining', 'pendientes'],
    dayComplete: ['Day complete!', '¡Jornada terminada!'],
    shiftEnded: ['Your shift has ended. Here is your daily report.', 'Tu jornada ha terminado. Este es el resumen del día.'],
    dailyReport: ['BOSS BUFFER · DAILY REPORT', 'BOSS BUFFER · INFORME DIARIO'],
    tasksCompleted: ['Tasks completed', 'Tareas completadas'],
    tasksMissed: ['Tasks left unfinished', 'Tareas sin terminar'],
    timeByApp: ['TIME SPENT BY APP', 'TIEMPO POR APLICACIÓN'],
    totalTime: ['Total shift', 'Duración de jornada'],
    nextDay: ['START NEXT DAY', 'EMPEZAR SIGUIENTE DÍA'],
    dayLabel: ['DAY', 'DÍA'],
    sent: ['Sent', 'Enviados'],
    office: ['Office', 'Oficina'],
    desktop: ['Desktop', 'Escritorio'],
    worktasks: ['WorkTasks', 'WorkTasks'],
    mailbox: ['MailBox', 'MailBox'],
    browser: ['WebBrowser', 'WebBrowser'],
    securitycam: ['SecurityCam', 'SecurityCam'],
    myfiles: ['My Files', 'Mis archivos'],
    other: ['Other apps', 'Otras aplicaciones'],
    waiting: ['Waiting for the next assigned calculation…', 'Esperando la siguiente operación asignada…'],
    allMathDone: ['All assigned calculations are complete.', 'Has completado todas las operaciones asignadas.'],
    calculation: ['CALCULATION', 'OPERACIÓN'],
    easy: ['BASIC', 'FÁCIL'],
    yourAnswer: ['Your answer', 'Tu respuesta'],
    typeResult: ['Type result', 'Escribe el resultado'],
    submit: ['SUBMIT', 'RESPONDER'],
    completed: ['COMPLETED', 'COMPLETADAS'],
    workPoints: ['WORK POINTS', 'PUNTOS DE TRABAJO'],
    accuracy: ['ACCURACY', 'PRECISIÓN'],
    correct: ['Correct! The next task is ready.', '¡Correcto! La siguiente tarea está lista.'],
    incorrect: ['Not quite. Check the calculation and try again.', 'No es correcto. Revisa la operación e inténtalo otra vez.'],
    inbox: ['Inbox', 'Bandeja de entrada'],
    unread: ['unread', 'sin leer'],
    emptyInbox: ['Your inbox is empty', 'Tu bandeja está vacía'],
    noMessages: ['No more messages for now.', 'No hay más mensajes por ahora.'],
    reply: ['Reply', 'Responder'],
    replied: ['Reply sent', 'Respuesta enviada'],
    archive: ['Archive', 'Archivar'],
    refresh: ['Refresh', 'Actualizar'],
    from: ['From', 'De'],
    autoReply: ["Thanks for your email. I've received your message and will take care of it. Best regards, Alex.", 'Gracias por tu correo. He recibido tu mensaje y me encargaré de ello. Un saludo, Alex.'],
    replySent: ['A prepared reply was sent automatically.', 'Se ha enviado automáticamente una respuesta preparada.'],
    archived: ['Message archived.', 'Correo archivado.'],
    mailArrived: ['New email received', 'Nuevo correo recibido'],
    workQueue: ['There is work waiting in your queue.', 'Hay trabajo pendiente en tu lista.'],
    browserHome: ['Welcome to OfficeNet', 'Bienvenido a OfficeNet'],
    intranet: ['Company Intranet', 'Intranet de la empresa'],
    gamezone: ['GameZone', 'GameZone'],
    videotube: ['VideoTube', 'VideoTube'],
    news: ['NewsNow', 'Noticias'],
    memes: ['MemeSpace', 'MemeSpace'],
    securityOffline: ['The office camera network is not connected yet.', 'La red de cámaras de la oficina aún no está conectada.'],
    browserFictional: ['Fictional OfficeNet · Ready', 'OfficeNet ficticia · Lista'],
    start: ['Start', 'Inicio'],
    goodLuck: ['Good luck today.', '¡Suerte hoy!'],
    systemReady: ['SYSTEM READY', 'SISTEMA LISTO'],
    welcomeTitle: ['Welcome to your workspace.', 'Te damos la bienvenida.'],
    welcomeBody: ['Click an icon to open an application. You can move, minimize, maximize and close its window.', 'Haz clic en un icono para abrir una aplicación. Puedes mover, minimizar, maximizar y cerrar sus ventanas.'],
    welcomeEyebrow: ['BOSS BUFFER · FIRST WORKDAY', 'BOSS BUFFER · PRIMER DÍA DE TRABAJO'],
    desktopReady: ['All systems operational', 'Todos los sistemas funcionan'],
    workTag: ['WORK', 'TRABAJO'],
    emailTag: ['EMAIL', 'CORREO'],
    webTag: ['WEB', 'WEB'],
    start: ['Start', 'Inicio'],
    myfiles: ['My Files', 'Mis archivos'],
    exitOffice: ['PRESS E TO RETURN TO THE OFFICE', 'PULSA E PARA VOLVER A LA OFICINA'],
    allSystems: ['All systems operational', 'Todos los sistemas operativos'],
    appReady: ['is ready.', 'está lista.'],
    appOpened: ['opened', 'abierta'],
    reportTitle: ['Daily activity', 'Actividad diaria'],
    completedSuffix: ['completed', 'completadas'],
    missedSuffix: ['unfinished', 'sin terminar'],
    freeTimeNow: ['Your duties are done. Enjoy the rest of the shift!', 'Has terminado tus tareas. ¡Disfruta del resto de la jornada!'],
  };

  let language = 'en';
  try { language = localStorage.getItem('bossbuffer-language') === 'es' ? 'es' : 'en'; } catch (_) { /* storage may be disabled in private/file contexts */ }
  const locale = () => language === 'es' ? 'es-ES' : 'en-US';
  const translate = key => {
    const pair = strings[key];
    return pair ? pair[language === 'es' ? 1 : 0] : key;
  };

  function applyLanguage() {
    document.documentElement.lang = language;
    document.querySelectorAll('[data-language]').forEach(button => {
      button.classList.toggle('active', button.dataset.language === language);
      button.setAttribute('aria-pressed', button.dataset.language === language ? 'true' : 'false');
    });
    const menuInstructions = document.getElementById('menu-instructions');
    if (menuInstructions) menuInstructions.textContent = translate('menuInstructions');
    const enterButton = document.getElementById('enter-button');
    if (enterButton) enterButton.textContent = translate('startDay');
    const osStatus = document.getElementById('os-status-text'); if (osStatus) osStatus.textContent = translate('systemReady');
    const welcomeTitle = document.getElementById('os-welcome-title'); if (welcomeTitle) welcomeTitle.textContent = translate('welcomeTitle');
    const welcomeBody = document.getElementById('os-welcome-body'); if (welcomeBody) welcomeBody.textContent = translate('welcomeBody');
    const welcomeEyebrow = document.getElementById('os-welcome-eyebrow'); if (welcomeEyebrow) welcomeEyebrow.textContent = translate('welcomeEyebrow');
    const welcomeStatus = document.getElementById('os-welcome-status'); if (welcomeStatus) welcomeStatus.textContent = translate('desktopReady');
    const startLabel = document.getElementById('os-start-label'); if (startLabel) startLabel.textContent = translate('start');
    const myFilesLabel = document.getElementById('desktop-myfiles-label'); if (myFilesLabel) myFilesLabel.textContent = translate('myfiles');
    const exitNote = document.getElementById('os-exit-label'); if (exitNote) exitNote.textContent = translate('exitOffice');
    const goodLuck = document.getElementById('start-menu-goodluck'); if (goodLuck) goodLuck.textContent = translate('goodLuck');
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.dataset.i18n;
      if (strings[key]) element.textContent = translate(key);
    });
    const look = document.querySelector('#look-hint span:last-child');
    const computer = document.querySelector('#computer-hint span:last-child');
    if (look) look.textContent = language === 'es' ? 'USAR ORDENADOR' : 'USE COMPUTER';
    if (computer) computer.textContent = language === 'es' ? 'VOLVER A LA OFICINA' : 'RETURN TO OFFICE';
    window.dispatchEvent(new CustomEvent('bossbuffer:language-changed', { detail: { language } }));
    renderHud();
  }

  function setLanguage(next) {
    language = next === 'es' ? 'es' : 'en';
    try { localStorage.setItem('bossbuffer-language', language); } catch (_) { /* language still applies for this session */ }
    applyLanguage();
  }

  document.querySelectorAll('[data-language]').forEach(button => {
    button.addEventListener('click', () => setLanguage(button.dataset.language));
  });

  const state = {
    day: 1,
    started: false,
    finished: false,
    startAt: 0,
    elapsed: 0,
    lastHudUpdate: 0,
    tasks: [],
    emailsReleased: 0,
    activeApp: 'office',
    appTimes: Object.create(null),
    lastAppChange: 0,
    emailCounter: 0,
    workPoints: 0,
  };

  const hud = {
    root: document.getElementById('task-hud'),
    title: document.getElementById('task-hud-title'),
    phase: document.getElementById('task-hud-phase'),
    percent: document.getElementById('task-hud-percent'),
    fill: document.getElementById('task-hud-progress-fill'),
    items: document.getElementById('task-hud-items'),
    clock: document.getElementById('task-hud-clock'),
    count: document.getElementById('task-hud-count'),
    toggle: document.getElementById('task-hud-toggle'),
  };
  const summary = {
    root: document.getElementById('day-summary'),
    content: document.getElementById('day-summary-content'),
    next: document.getElementById('next-day-button'),
  };

  function formatClock(totalMinutes) {
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function getClock() {
    if (state.finished) return formatClock(END_MINUTES);
    if (!state.started) return formatClock(START_MINUTES);
    const gameMinutes = START_MINUTES + Math.round((state.elapsed / DAY_LENGTH_MS) * (END_MINUTES - START_MINUTES));
    return formatClock(Math.min(END_MINUTES, gameMinutes));
  }

  function mathQuestion(index) {
    // Day 1 is deliberately gentle; later days gradually broaden the range.
    const day = state.day;
    const addOnlyFirst = day === 1 && index % 3 !== 2;
    if (addOnlyFirst || Math.random() < .55) {
      const max = Math.min(120 + day * 18, 320);
      const a = 12 + Math.floor(Math.random() * Math.max(12, max - 12));
      const b = 3 + Math.floor(Math.random() * Math.max(8, Math.floor(max / 2)));
      return { a, b, operator: '+', answer: a + b };
    }
    const a = 2 + Math.floor(Math.random() * Math.min(10 + day, 16));
    const b = 2 + Math.floor(Math.random() * Math.min(8 + Math.floor(day / 2), 12));
    return { a, b, operator: '×', answer: a * b };
  }

  function buildTasks() {
    const mathCount = Math.min(8 + (state.day - 1) * 2, 20);
    const mailCount = Math.min(4 + Math.floor((state.day - 1) * 1.2), 10);
    const total = mathCount + mailCount;
    const sequence = [];
    let mathMade = 0, mailMade = 0;
    for (let i = 0; i < total; i++) {
      let type;
      const mailDue = mailMade < mailCount && (i % 3 === 1 || mathMade >= mathCount);
      if (mailDue) { type = 'mail'; mailMade++; }
      else { type = 'math'; mathMade++; }
      const id = `day-${state.day}-${type}-${type === 'mail' ? mailMade : mathMade}`;
      sequence.push({
        id, type, done: false, released: false,
        releaseAt: total === 1 ? 0 : Math.round((i / (total - 1)) * 299000),
        payload: type === 'math' ? mathQuestion(mathMade) : null,
        ordinal: type === 'mail' ? mailMade : mathMade,
      });
    }
    state.tasks = sequence;
  }

  function getGroups() {
    const math = state.tasks.filter(task => task.type === 'math');
    const mail = state.tasks.filter(task => task.type === 'mail');
    return [
      { type: 'mail', label: translate('archiveEmails'), tasks: mail },
      { type: 'math', label: translate('solveMath'), tasks: math },
    ];
  }

  function renderHud() {
    if (!hud.root) return;
    if (!state.started || state.finished) {
      hud.root.classList.add('hidden');
      return;
    }
    hud.root.classList.remove('hidden');
    const done = state.tasks.filter(task => task.done).length;
    const total = state.tasks.length || 1;
    const percent = Math.floor(done / total * 100);
    hud.title.textContent = `${translate('taskTitle')} · ${translate('dayLabel')} ${state.day}`;
    hud.phase.textContent = state.elapsed < WORK_PHASE_MS ? translate('workPeriod') : translate('breakPeriod');
    hud.percent.textContent = `${percent}%`;
    hud.fill.style.width = `${percent}%`;
    hud.clock.textContent = getClock();
    hud.count.textContent = `${done} / ${state.tasks.length}`;
    hud.items.innerHTML = getGroups().map(group => {
      const complete = group.tasks.filter(task => task.done).length;
      const pending = group.tasks.length - complete;
      return `<div class="task-hud-row"><span class="task-hud-check ${complete === group.tasks.length ? 'complete' : ''}">${complete === group.tasks.length ? '✓' : '•'}</span><span class="task-hud-label">${group.label}</span><strong>${complete}/${group.tasks.length}</strong><small>${pending ? ` · ${pending} ${translate('taskRemaining')}` : ''}</small></div>`;
    }).join('');
  }

  function makeEmail(task) {
    const day = state.day;
    const mailNo = ++state.emailCounter;
    const mandatory = !!task;
    const people = [
      { from: 'Martin — Team Lead', initials: 'ML', subject: 'Weekly figures', body: 'Morning! Please confirm you have received the weekly figures. The department summary is attached to the shared folder.' },
      { from: 'Office Announcements', initials: 'OA', subject: 'Meeting room update', body: 'The small meeting room is available this afternoon. Please keep the table tidy after using it.' },
      { from: 'Human Resources', initials: 'HR', subject: 'Staff information', body: 'Please check that your contact details are up to date in the staff directory. Thank you.' },
      { from: 'Printer Service', initials: 'PS', subject: 'Printer status', body: 'The office printer has completed its routine check. No technical action is required.' },
      { from: 'Nina — Accounts', initials: 'NA', subject: 'Invoice reference', body: 'Could you confirm that the invoice reference has been added to the shared spreadsheet?' },
      { from: 'Facilities', initials: 'FA', subject: 'Desk maintenance', body: 'A reminder that routine desk maintenance is scheduled for later this week.' },
      { from: 'Project Team', initials: 'PT', subject: 'Small project update', body: 'The project notes have been updated. Please review them when you have a free moment.' },
      { from: 'Office Announcements', initials: 'OA', subject: 'Friday notice', body: 'There will be a short office announcement at the end of the week.' },
    ];
    const item = people[(mailNo - 1) % people.length];
    const localBodies = language === 'es' ? [
      'Buenos días. Confirma que has recibido las cifras semanales. El resumen del departamento está en la carpeta compartida.',
      'La sala de reuniones pequeña está disponible esta tarde. Por favor, deja la mesa ordenada después de usarla.',
      'Comprueba que tus datos de contacto estén actualizados en el directorio del personal. Gracias.',
      'La impresora de la oficina ha completado su revisión rutinaria. No hace falta ninguna acción técnica.',
      '¿Puedes confirmar que la referencia de la factura se ha añadido a la hoja de cálculo compartida?',
      'Te recordamos que el mantenimiento rutinario de los escritorios está programado para esta semana.',
      'Las notas del proyecto se han actualizado. Revísalas cuando tengas un momento libre.',
      'Habrá un breve anuncio en la oficina al final de la semana.'
    ] : null;
    const baseTime = getClock();
    return {
      id: `email-${state.day}-${mailNo}`,
      from: item.from,
      initials: item.initials,
      subject: language === 'es' ? [
        'Cifras semanales', 'Actualización de la sala', 'Información del personal', 'Estado de la impresora',
        'Referencia de factura', 'Mantenimiento de mesa', 'Actualización del proyecto', 'Aviso del viernes'
      ][(mailNo - 1) % people.length] : item.subject,
      time: baseTime,
      body: localBodies ? localBodies[(mailNo - 1) % people.length] : item.body,
      unread: true,
      replied: false,
      archived: false,
      dailyTaskId: task ? task.id : null,
      mandatory,
      autoReply: translate('autoReply'),
    };
  }

  function releaseTask(task) {
    if (task.released) return;
    task.released = true;
    if (task.type === 'math') {
      window.dispatchEvent(new CustomEvent('bossbuffer:math-task-released', { detail: { task } }));
    } else {
      const email = makeEmail(task);
      if (window.BossBufferOfficeOS) window.BossBufferOfficeOS.receiveEmail(email);
      window.dispatchEvent(new CustomEvent('bossbuffer:email-arrived', { detail: { email } }));
    }
    renderHud();
  }

  const optionalMailSchedule = [330000, 405000, 480000, 555000];
  const optionalMailFlags = new Set();

  function releaseOptionalEmails() {
    optionalMailSchedule.forEach((time, index) => {
      if (state.elapsed >= time && !optionalMailFlags.has(index)) {
        optionalMailFlags.add(index);
        const email = makeEmail(null);
        if (window.BossBufferOfficeOS) window.BossBufferOfficeOS.receiveEmail(email);
        window.dispatchEvent(new CustomEvent('bossbuffer:email-arrived', { detail: { email } }));
      }
    });
  }

  function flushAppTime(now = performance.now()) {
    if (!state.started || state.finished || !state.lastAppChange) return;
    const delta = Math.max(0, now - state.lastAppChange);
    state.appTimes[state.activeApp] = (state.appTimes[state.activeApp] || 0) + delta;
    state.lastAppChange = now;
  }

  function setActiveApp(appId) {
    if (!state.started || state.finished) return;
    const next = appId || 'desktop';
    if (next === state.activeApp) return;
    flushAppTime();
    state.activeApp = next;
    state.lastAppChange = performance.now();
  }

  function completeTask(id) {
    const task = state.tasks.find(item => item.id === id);
    if (!task || !task.released || task.done || state.finished) return false;
    task.done = true;
    renderHud();
    window.dispatchEvent(new CustomEvent('bossbuffer:task-completed', { detail: { task, progress: getProgress() } }));
    return true;
  }

  function getAvailableMathTasks() {
    return state.tasks.filter(task => task.type === 'math' && task.released && !task.done).map(task => ({ id: task.id, ...task.payload, ordinal: task.ordinal }));
  }

  function getProgress() {
    const tasks = state.tasks;
    return {
      day: state.day,
      total: tasks.length,
      completed: tasks.filter(task => task.done).length,
      percentage: tasks.length ? Math.floor(tasks.filter(task => task.done).length / tasks.length * 100) : 0,
      mathTotal: tasks.filter(task => task.type === 'math').length,
      mathDone: tasks.filter(task => task.type === 'math' && task.done).length,
      mailTotal: tasks.filter(task => task.type === 'mail').length,
      mailDone: tasks.filter(task => task.type === 'mail' && task.done).length,
    };
  }

  function formatDuration(ms) {
    const seconds = Math.max(0, Math.round(ms / 1000));
    const minutes = Math.floor(seconds / 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function renderSummary() {
    const progress = getProgress();
    const total = progress.total;
    const done = progress.completed;
    const names = {
      office: translate('office'), desktop: translate('desktop'),
      worktasks: translate('worktasks'), mailbox: translate('mailbox'),
      browser: translate('browser'), securitycam: translate('securitycam'),
      myfiles: translate('myfiles'),
    };
    const appOrder = ['office', 'desktop', 'worktasks', 'mailbox', 'browser', 'securitycam', 'myfiles'];
    const entries = appOrder.map(app => [app, state.appTimes[app] || 0]).sort((a, b) => b[1] - a[1]);
    const appRows = entries.map(([app, ms]) => `<div class="summary-app-row"><span>${names[app]}</span><b>${formatDuration(ms)}</b></div>`).join('');
    const tasksLine = language === 'es'
      ? `${done} de ${total} tareas completadas`
      : `${done} of ${total} tasks completed`;
    const missedLine = language === 'es'
      ? `${total - done} tareas sin terminar`
      : `${total - done} tasks left unfinished`;
    const replyInfo = window.BossBufferOfficeOS?.getDailyMailStats?.() || { replied: 0, archived: progress.mailDone };
    const taskBreakdown = `
      <div class="summary-task-row"><span>${translate('archiveEmails')}</span><b>${progress.mailDone}/${progress.mailTotal}</b></div>
      <div class="summary-task-row"><span>${translate('solveMath')}</span><b>${progress.mathDone}/${progress.mathTotal}</b></div>`;
    summary.content.innerHTML = `
      <div class="summary-stats">
        <div><small>${translate('tasksCompleted')}</small><strong>${done}/${total}</strong><span>${tasksLine}</span></div>
        <div><small>${translate('tasksMissed')}</small><strong>${total - done}</strong><span>${missedLine}</span></div>
        <div><small>${translate('totalTime')}</small><strong>10:00</strong><span>09:15 — 14:20</span></div>
      </div>
      <div class="summary-section-title">${language === 'es' ? 'RESUMEN DE TAREAS' : 'TASK BREAKDOWN'}</div>
      <div class="summary-task-list">${taskBreakdown}</div>
      <div class="summary-section-title">${translate('timeByApp')}</div>
      <div class="summary-app-list">${appRows || `<div class="summary-app-row"><span>${translate('office')}</span><b>10:00</b></div>`}</div>
      <div class="summary-mail-note">${language === 'es' ? 'Correos respondidos' : 'Emails replied'}: <b>${replyInfo.replied}</b> · ${language === 'es' ? 'Correos archivados' : 'Emails archived'}: <b>${replyInfo.archived}</b></div>
    `;
    document.getElementById('summary-eyebrow').textContent = translate('dailyReport');
    document.getElementById('summary-title').textContent = `${translate('dayComplete')} · ${translate('dayLabel')} ${state.day}`;
    document.getElementById('summary-subtitle').textContent = translate('shiftEnded');
    summary.next.textContent = state.day === 1
      ? (language === 'es' ? 'EMPEZAR DÍA 2' : 'START DAY 2')
      : `${translate('nextDay')} (${state.day + 1})`;
  }

  function finishDay() {
    if (!state.started || state.finished) return;
    state.elapsed = DAY_LENGTH_MS;
    flushAppTime();
    state.finished = true;
    state.started = false;
    renderHud();
    renderSummary();
    summary.root.classList.remove('hidden');
    window.dispatchEvent(new Event('bossbuffer:day-complete'));
  }

  function tick(now) {
    if (state.started && !state.finished) {
      state.elapsed = Math.min(DAY_LENGTH_MS, Math.max(0, now - state.startAt));
      // Release the mandatory assignments across the first five real-time minutes.
      for (const task of state.tasks) if (!task.released && state.elapsed >= task.releaseAt) releaseTask(task);
      // Additional incoming messages continue during the free-time half of the shift.
      releaseOptionalEmails();
      const clockValue = getClock();
      const clockEl = document.getElementById('os-clock');
      if (clockEl) clockEl.textContent = clockValue;
      if (hud.clock) hud.clock.textContent = clockValue;
      if (now - state.lastHudUpdate > 350) {
        renderHud();
        state.lastHudUpdate = now;
      }
      if (state.elapsed >= DAY_LENGTH_MS) finishDay();
    }
    requestAnimationFrame(tick);
  }

  function startDay(dayNumber = state.day) {
    state.day = Math.max(1, Number(dayNumber) || 1);
    state.started = true;
    state.finished = false;
    state.elapsed = 0;
    state.startAt = performance.now();
    state.lastAppChange = state.startAt;
    state.activeApp = 'office';
    state.appTimes = Object.create(null);
    state.emailCounter = 0;
    state.workPoints = 0;
    state.lastHudUpdate = 0;
    optionalMailFlags.clear();
    buildTasks();
    summary.root.classList.add('hidden');
    if (window.BossBufferOfficeOS) window.BossBufferOfficeOS.resetForDay();
    renderHud();
    window.dispatchEvent(new CustomEvent('bossbuffer:day-started', { detail: { day: state.day } }));
  }

  function nextDay() {
    summary.root.classList.add('hidden');
    startDay(state.day + 1);
    window.dispatchEvent(new Event('bossbuffer:new-day'));
  }

  hud.toggle?.addEventListener('click', () => {
    hud.root.classList.toggle('collapsed');
    hud.toggle.textContent = hud.root.classList.contains('collapsed') ? '+' : '−';
  });
  summary.next?.addEventListener('click', nextDay);

  window.addEventListener('bossbuffer:officeos-visible', () => setActiveApp('desktop'));
  window.addEventListener('bossbuffer:officeos-hidden', () => setActiveApp('office'));

  // A test-only clock accelerator is available only when explicitly adding ?test=1.
  if (new URLSearchParams(location.search).has('test')) {
    window.BossBufferDayTest = Object.freeze({
      advance(ms) {
        if (!state.started) return;
        state.elapsed = Math.min(DAY_LENGTH_MS, state.elapsed + ms);
        state.startAt = performance.now() - state.elapsed;
        const now = performance.now();
        for (const task of state.tasks) if (!task.released && state.elapsed >= task.releaseAt) releaseTask(task);
        releaseOptionalEmails();
        if (state.elapsed >= DAY_LENGTH_MS) finishDay();
        else renderHud();
        const clockEl = document.getElementById('os-clock');
        if (clockEl) clockEl.textContent = getClock();
        if (hud.clock) hud.clock.textContent = getClock();
      },
      getState: () => ({ day: state.day, elapsed: state.elapsed, active: state.started, finished: state.finished, progress: getProgress(), clock: getClock() })
    });
  }

  window.BossBufferI18n = Object.freeze({ t: translate, setLanguage, getLanguage: () => language, applyLanguage });
  window.BossBufferDay = Object.freeze({
    startDay, completeTask, getAvailableMathTasks, getProgress, setActiveApp,
    getClock, getDay: () => state.day, getElapsed: () => state.elapsed,
    getDuration: () => DAY_LENGTH_MS, getLanguage: () => language,
    isActive: () => state.started && !state.finished,
  });

  applyLanguage();
  requestAnimationFrame(tick);
})();
