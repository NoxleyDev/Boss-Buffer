/* BOSS BUFFER 0.3.2 — interactive OfficeOS, daily assignments and mail. */
(() => {
  'use strict';

  const desktop = document.getElementById('os-desktop');
  const windowLayer = document.getElementById('os-window-layer');
  const taskbarApps = document.getElementById('os-taskbar-apps');
  const welcome = document.getElementById('os-welcome-card');
  const startButton = document.getElementById('os-start-button');
  const startMenu = document.getElementById('os-start-menu');
  const notifications = document.getElementById('os-notifications');
  if (!desktop || !windowLayer || !taskbarApps) return;

  const i18n = () => window.BossBufferI18n;
  const t = key => i18n()?.t(key) || key;
  const lang = () => i18n()?.getLanguage() || 'en';
  const meta = {
    worktasks: { title: 'WorkTasks', icon: '▦', color: '#4d91c5', width: 520, height: 410 },
    mailbox: { title: 'MailBox', icon: '✉', color: '#bd8058', width: 650, height: 440 },
    browser: { title: 'WebBrowser', icon: '◎', color: '#269b91', width: 700, height: 470 },
    securitycam: { title: 'SecurityCam', icon: '◉', color: '#657f99', width: 520, height: 360 },
    myfiles: { title: lang() === 'es' ? 'Mis archivos' : 'My Files', icon: '▤', color: '#b28a38', width: 500, height: 360 },
  };
  const appTitle = appId => appId === 'myfiles' ? (lang() === 'es' ? 'Mis archivos' : 'My Files') : meta[appId].title;
  const windows = new Map();
  let highestZ = 20;
  let dragState = null;
  let mailItems = [];
  let selectedMailId = null;
  let workScore = 0;
  let workCorrect = 0;
  let workAttempts = 0;
  let currentBrowserRoute = 'home';
  let mailStats = { replied: 0, archived: 0 };

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  }
  function notify(title, message, tone = 'normal') {
    const host = notifications;
    if (!host) return;
    const item = document.createElement('div');
    item.className = `os-notification ${tone}`;
    item.innerHTML = `<span class="notification-led"></span><div><strong>${esc(title)}</strong><p>${esc(message)}</p></div><button type="button" aria-label="Dismiss notification">×</button>`;
    host.appendChild(item);
    requestAnimationFrame(() => item.classList.add('show'));
    const remove = () => { item.classList.remove('show'); window.setTimeout(() => item.remove(), 220); };
    item.querySelector('button').addEventListener('click', remove);
    window.setTimeout(remove, 4200);
  }

  function localizedMailText(mail) {
    if (lang() === 'es') return {
      from: mail.from,
      subject: mail.subject,
      body: mail.body,
    };
    return { from: mail.from, subject: mail.subject, body: mail.body };
  }

  function workTasksBody() {
    const queue = window.BossBufferDay?.getAvailableMathTasks?.() || [];
    const task = queue[0] || null;
    const progress = window.BossBufferDay?.getProgress?.() || { mathDone: 0, mathTotal: 0 };
    const accuracy = workAttempts ? `${Math.round(workCorrect / workAttempts * 100)}%` : '—';
    const isEs = lang() === 'es';
    if (!task) {
      const remaining = Math.max(0, progress.mathTotal - progress.mathDone);
      return `<div class="work-app"><div class="app-intro"><div><div class="app-kicker">${isEs ? 'LISTA DE TRABAJO DIARIA' : 'DAILY WORK QUEUE'}</div><h2>${isEs ? 'Operaciones rápidas' : 'Quick calculations'}</h2><p>${isEs ? 'Las nuevas operaciones aparecerán durante la jornada.' : 'New calculations will arrive during the shift.'}</p></div><div class="work-badge">${progress.mathDone}/${progress.mathTotal}</div></div><div class="work-stats"><div><small>${t('completed')}</small><strong>${progress.mathDone}</strong></div><div><small>${t('workPoints')}</small><strong>${workScore}</strong></div><div><small>${t('accuracy')}</small><strong>${accuracy}</strong></div></div><div class="task-card task-waiting"><div class="waiting-icon">✓</div><h3>${remaining ? t('waiting') : t('allMathDone')}</h3><p>${isEs ? 'Puedes consultar el resto de OfficeOS mientras tanto.' : 'You can use the rest of OfficeOS in the meantime.'}</p></div></div>`;
    }
    return `<div class="work-app">
      <div class="app-intro"><div><div class="app-kicker">${isEs ? 'LISTA DE TRABAJO DIARIA' : 'DAILY WORK QUEUE'}</div><h2>${isEs ? 'Operaciones rápidas' : 'Quick calculations'}</h2><p>${isEs ? 'Introduce el resultado correcto para completar la tarea.' : 'Enter the correct result to complete your assigned task.'}</p></div><div class="work-badge">${isEs ? 'TAREA' : 'TASK'} #${task.ordinal}</div></div>
      <div class="work-stats"><div><small>${t('completed')}</small><strong>${progress.mathDone}</strong></div><div><small>${t('workPoints')}</small><strong>${workScore}</strong></div><div><small>${t('accuracy')}</small><strong>${accuracy}</strong></div></div>
      <form id="work-task-form" class="task-card" data-math-task-id="${esc(task.id)}">
        <div class="task-card-top"><span>${t('calculation')}</span><span class="task-difficulty">${t('easy')}</span></div>
        <div class="task-equation">${task.a} <span>${esc(task.operator)}</span> ${task.b} <span>=</span> <b>?</b></div>
        <label for="task-answer">${t('yourAnswer')}</label>
        <div class="answer-row"><input id="task-answer" name="answer" type="number" inputmode="numeric" autocomplete="off" placeholder="${esc(t('typeResult'))}" required><button class="primary-action" type="submit">${t('submit')}</button></div>
        <div id="task-feedback" class="task-feedback" aria-live="polite">${isEs ? 'Resuelve la operación para completar una tarea.' : 'Solve the calculation to complete an assignment.'}</div>
      </form>
      <div class="work-footer"><span>▣ WorkTasks assignment</span><span>${isEs ? 'Operaciones asignadas' : 'Assigned calculations'}: ${progress.mathTotal}</span></div>
    </div>`;
  }

  function mailboxBody() {
    const unread = mailItems.filter(mail => mail.unread).length;
    const selected = mailItems.find(mail => mail.id === selectedMailId) || mailItems[0] || null;
    const isEs = lang() === 'es';
    if (!selected) return `<div class="mail-app mail-empty"><div class="mail-toolbar"><b>${t('inbox')}</b><span class="mail-count">0 ${isEs ? 'mensajes' : 'messages'}</span></div><div class="mail-empty-message">✉<h2>${t('emptyInbox')}</h2><p>${t('noMessages')}</p></div></div>`;
    const list = mailItems.slice().reverse();
    return `<div class="mail-app">
      <div class="mail-toolbar"><div><b>${t('inbox')}</b><span class="mail-count">${unread} ${t('unread')}</span></div><button type="button" class="subtle-button" data-action="mail-refresh">↻ ${t('refresh')}</button></div>
      <div class="mail-layout"><div class="mail-list">${list.map(mail => `<button type="button" class="mail-row ${mail.id === selected.id ? 'selected' : ''} ${mail.unread ? 'unread' : ''}" data-mail-id="${esc(mail.id)}"><span class="mail-avatar">${esc(mail.initials)}</span><span class="mail-row-copy"><b>${esc(mail.from)}</b><strong>${esc(mail.subject)}</strong><small>${esc(mail.time)}</small></span></button>`).join('')}</div>
      <article class="mail-reading"><div class="mail-subject">${esc(selected.subject)}</div><div class="mail-sender">${t('from')} <b>${esc(selected.from)}</b> <span>${esc(selected.time)}</span></div><div class="mail-body-text">${esc(selected.body)}</div>
      ${selected.replied ? `<div class="mail-auto-reply"><small>${isEs ? 'RESPUESTA AUTOMÁTICA ENVIADA' : 'AUTOMATIC REPLY SENT'}</small><p>${esc(selected.autoReply || t('autoReply'))}</p></div>` : ''}
      <div class="mail-reading-actions"><button class="subtle-button" type="button" data-action="mail-reply" ${selected.replied ? 'disabled' : ''}>↶ ${selected.replied ? t('replied') : t('reply')}</button><button class="subtle-button" type="button" data-action="mail-archive">▣ ${t('archive')}</button></div></article></div>
    </div>`;
  }

  const browserRoutes = ['home', 'intranet', 'gamezone', 'videotube', 'news', 'memes'];
  function browserContent(route) {
    const isEs = lang() === 'es';
    const labels = isEs
      ? { intranet:'Intranet de la empresa', gamezone:'GameZone', videotube:'VideoTube', news:'Noticias', memes:'MemeSpace' }
      : { intranet:'Company Intranet', gamezone:'GameZone', videotube:'VideoTube', news:'NewsNow', memes:'MemeSpace' };
    const links = `<div class="browser-shortcuts">${browserRoutes.slice(1).map(key => `<button type="button" data-browser-route="${key}">${labels[key]}</button>`).join('')}</div>`;
    if (route === 'gamezone') {
      const records = window.BossBufferMiniGames?.getRecords?.() || { rush: 0, snake: 0, traffic: 0 };
      const sound = window.BossBufferAudio?.getState?.() || { musicEnabled: true, effectsEnabled: true };
      const bestLabel = isEs ? 'RÉCORD' : 'BEST';
      const playLabel = isEs ? 'JUGAR' : 'PLAY';
      return `<div class="web-page gamezone-page">
        <div class="web-hero gamezone-hero"><span>FUNBOX ARCADE</span><h2>${isEs ? 'Tómate un pequeño descanso.' : 'Take a tiny break.'}</h2><p>${isEs ? 'Tres juegos rápidos. ¿Puedes superar tu récord?' : 'Three quick games. Can you beat your personal best?'}</p></div>
        <div class="game-audio-toolbar"><span>${isEs ? 'AMBIENTE ARCADE' : 'ARCADE SOUND'}</span><div><button type="button" data-action="toggle-music">♫ ${isEs ? 'Música' : 'Music'}: <b data-audio-music>${sound.musicEnabled ? 'ON' : 'OFF'}</b></button><button type="button" data-action="toggle-sfx">♪ ${isEs ? 'Efectos' : 'SFX'}: <b data-audio-sfx>${sound.effectsEnabled ? 'ON' : 'OFF'}</b></button></div></div>
        <div class="web-card-grid game-catalog-grid">
          <article class="web-card game-card"><span class="web-game-art clickrush-art"><b>CLICK!</b><i>✦</i></span><b>Click Rush</b><small>${isEs ? '15 segundos para conseguir el mayor número de clics.' : '15 seconds to score as many clicks as possible.'}</small><div class="game-card-record">${bestLabel}: <b data-game-record="rush">${records.rush}</b></div><button class="web-primary" data-game="rush">${playLabel}</button></article>
          <article class="web-card game-card"><span class="web-game-art snake-game-art"><i>● ● ●</i><b>↗</b></span><b>Snake</b><small>${isEs ? 'Come, crece y evita chocarte. Tres vidas.' : 'Eat, grow and avoid crashing. Three lives.'}</small><div class="game-card-record">${bestLabel}: <b data-game-record="snake">${records.snake}</b></div><button class="web-primary" data-game="snake">${playLabel}</button></article>
          <article class="web-card game-card"><span class="web-game-art traffic-game-art"><i class="traffic-mini-lights"><b></b><b></b><b></b></i><strong>WAIT / GO</strong></span><b>${isEs ? 'Semáforo' : 'Traffic Light'}</b><small>${isEs ? 'Pulsa solo cuando esté verde. Tres vidas.' : 'Tap only when it is green. Three lives.'}</small><div class="game-card-record">${bestLabel}: <b data-game-record="traffic">${records.traffic}</b></div><button class="web-primary" data-game="traffic">${playLabel}</button></article>
        </div>
        <div id="mini-game-stage" class="mini-game-stage"><div class="mini-stage-placeholder"><span>✦</span><b>${isEs ? 'Elige tu juego' : 'Choose your game'}</b><small>${isEs ? 'Tus récords se guardan en este dispositivo.' : 'Your personal bests are saved on this device.'}</small></div></div>${links}</div>`;
    }
    if (route === 'videotube') return `<div class="web-page"><div class="web-brand-line"><span class="video-mark">▶</span><b>VideoTube</b><span class="web-muted">${isEs ? 'vídeos para tu descanso' : 'videos for your break'}</span></div><div class="video-feature"><div class="video-screen"><span>▶</span><small>${isEs ? 'VISTA PREVIA' : 'NOW PLAYING PREVIEW'}</small></div><div><span class="web-label">${isEs ? 'TENDENCIAS EN LA OFICINA' : 'TRENDING AT THE OFFICE'}</span><h2>${isEs ? 'Cuando la impresora por fin funciona' : 'When the printer finally works'}</h2><p>${isEs ? 'Un breve documental sobre un acontecimiento muy poco frecuente.' : 'A very short documentary about a very rare event.'}</p><button class="web-primary" data-action="video-play">▶ ${isEs ? 'Reproducir vista previa' : 'Play preview'}</button><div id="video-play-status" class="web-feedback">${isEs ? 'Vista previa detenida' : 'Preview not playing'}</div></div></div>${links}</div>`;
    if (route === 'news') return `<div class="web-page news-page"><span class="web-label">OFFICENET DAILY</span><h2>${isEs ? 'Últimas noticias' : 'Latest office news'}</h2><article class="news-story"><small>${isEs ? 'OFICINA · HACE 12 MIN' : 'OFFICE · 12 MIN AGO'}</small><b>${isEs ? 'La máquina de café vuelve a funcionar' : 'Coffee machine is back online'}</b><p>${isEs ? 'Los empleados celebran este importante avance.' : 'Employees celebrate this important development.'}</p></article><article class="news-story"><small>${isEs ? 'TECNOLOGÍA · HOY' : 'TECH · TODAY'}</small><b>${isEs ? 'El ratón desaparecido aparece junto a la fotocopiadora' : 'Missing mouse found beside the copier'}</b><p>${isEs ? 'El misterio de la oficina queda resuelto.' : 'The office mystery has been solved.'}</p></article>${links}</div>`;
    if (route === 'memes') return `<div class="web-page memes-page"><span class="web-label">FUNBOX SOCIAL</span><h2>${isEs ? 'MemeSpace' : 'MemeSpace'}</h2><article class="meme-post"><div class="meme-picture">MONDAY<strong>${isEs ? '¿OTRA REUNIÓN?' : 'ANOTHER MEETING?'}</strong></div><b>${isEs ? 'Publicado por DeskPotato' : 'Posted by DeskPotato'}</b><p>${isEs ? '12 comentarios · 48 me gusta' : '12 comments · 48 likes'}</p></article>${links}</div>`;
    if (route === 'intranet') return `<div class="web-page"><div class="web-hero"><span>INTERNAL PORTAL</span><h2>${labels.intranet}</h2><p>${isEs ? 'Herramientas y recursos para el personal.' : 'Staff tools and resources.'}</p></div><div class="intranet-tiles"><div><b>${isEs ? 'Directorio' : 'Directory'}</b><small>${isEs ? 'Contactos del personal' : 'Staff contacts'}</small></div><div><b>${isEs ? 'Documentos' : 'Documents'}</b><small>${isEs ? 'Plantillas compartidas' : 'Shared templates'}</small></div><div><b>${isEs ? 'Calendario' : 'Calendar'}</b><small>${isEs ? 'Eventos de oficina' : 'Office events'}</small></div></div>${links}</div>`;
    return `<div class="web-page"><div class="web-hero"><span>OFFICENET · PERSONAL START PAGE</span><h2>${isEs ? 'Bienvenido a OfficeNet' : 'Welcome to OfficeNet'}</h2><p>${isEs ? 'Tu pequeño rincón de Internet en el trabajo.' : 'Your little corner of the Internet at work.'}</p></div>${links}<div class="browser-note">${isEs ? 'Esta red es ficticia y solo funciona dentro de BOSS BUFFER.' : 'This network is fictional and only works inside BOSS BUFFER.'}</div></div>`;
  }

  function appBody(appId) {
    if (appId === 'worktasks') return workTasksBody();
    if (appId === 'mailbox') return mailboxBody();
    if (appId === 'browser') return browserBody(currentBrowserRoute);
    if (appId === 'securitycam') return `<div class="placeholder-app camera-placeholder"><div class="placeholder-icon">◉</div><h2>SecurityCam</h2><p>${lang() === 'es' ? 'La red de cámaras de la oficina aún no está conectada.' : 'The office camera network is not connected yet.'}</p><div class="camera-preview"><span class="camera-rec">● REC</span><span class="camera-crosshair">+</span><b>CAM 01 · OUTSIDE OFFICE</b></div><small>${lang() === 'es' ? 'La cámara de seguridad se conectará con el sistema de inspecciones.' : 'The camera will connect with the boss inspection system.'}</small></div>`;
    return `<div class="files-app"><div class="files-toolbar"><span>▤</span> ${lang() === 'es' ? 'Mis archivos' : 'My Files'} <span class="files-path">Computer / My Documents</span></div><div class="file-grid"><div class="file-item"><span>📁</span><b>Reports</b><small>Folder</small></div><div class="file-item"><span>📁</span><b>Invoices</b><small>Folder</small></div><div class="file-item"><span>📄</span><b>weekly-summary.txt</b><small>Text document</small></div><div class="file-item"><span>📄</span><b>readme.txt</b><small>Text document</small></div></div><div class="files-status">4 items · Local workstation</div></div>`;
  }

  function browserBody(route = 'home') {
    currentBrowserRoute = route;
    const isEs = lang() === 'es';
    const urlByRoute = { home:'office://home', intranet:'office://intranet', gamezone:'funbox://gamezone', videotube:'funbox://videotube', news:'office://news', memes:'funbox://memes' };
    return `<div class="browser-app"><div class="browser-toolbar"><button class="browser-nav" type="button" data-browser-route="home" title="Home">⌂</button><button class="browser-nav" type="button" data-action="browser-back" title="Back">‹</button><form class="browser-address-form" data-form="browser"><span>🔒</span><input id="browser-address" name="url" value="${urlByRoute[route] || urlByRoute.home}" aria-label="Address"><button type="submit">GO</button></form></div><div class="browser-page-wrap" data-browser-current="${route}">${browserContent(route)}</div><div class="browser-status"><span>●</span> ${isEs ? 'OfficeNet ficticia · Lista' : 'Fictional OfficeNet · Ready'}</div></div>`;
  }

  function createWindow(appId) {
    const app = meta[appId];
    const win = document.createElement('section');
    win.className = 'app-window';
    win.dataset.app = appId;
    win.style.setProperty('--app-color', app.color);
    const maxW = Math.min(app.width, Math.max(300, desktop.clientWidth - 30));
    const maxH = Math.min(app.height, Math.max(240, desktop.clientHeight - 28));
    win.style.width = `${maxW}px`;
    win.style.height = `${maxH}px`;
    win.style.left = `${Math.max(8, (desktop.clientWidth - maxW) / 2 + (windows.size % 4) * 18)}px`;
    win.style.top = `${Math.max(8, (desktop.clientHeight - maxH) / 2 + (windows.size % 4) * 15)}px`;
    win.innerHTML = `<header class="window-titlebar"><div class="window-title"><span class="window-app-icon">${app.icon}</span><strong>${appTitle(appId)}</strong></div><div class="window-controls"><button type="button" data-window-action="minimize" aria-label="Minimize">−</button><button type="button" data-window-action="maximize" aria-label="Maximize">□</button><button type="button" data-window-action="close" aria-label="Close">×</button></div></header><div class="window-content">${appBody(appId)}</div>`;
    windowLayer.appendChild(win);
    const task = document.createElement('button');
    task.type = 'button'; task.className = 'taskbar-app'; task.dataset.taskWindow = appId;
    task.innerHTML = `<span class="tiny-app-icon" style="color:${app.color}">${app.icon}</span><span>${appTitle(appId)}</span>`;
    taskbarApps.appendChild(task);
    const item = { el: win, task, minimized: false, maximized: false, restore: null };
    windows.set(appId, item);
    welcome.classList.add('welcome-hidden');
    focusWindow(appId);
    return item;
  }

  function focusWindow(appId) {
    if (appId !== 'browser') window.BossBufferMiniGames?.stop();
    const item = windows.get(appId);
    if (!item) return;
    if (item.minimized) { item.minimized = false; item.el.classList.remove('window-minimized'); }
    highestZ += 1; item.el.style.zIndex = highestZ;
    windows.forEach((other, id) => {
      other.el.classList.toggle('window-focused', id === appId);
      other.task.classList.toggle('taskbar-app-active', id === appId);
    });
    window.BossBufferDay?.setActiveApp(appId);
  }

  function openApp(appId) {
    if (!meta[appId]) return;
    startMenu.classList.add('hidden');
    let item = windows.get(appId);
    if (!item) item = createWindow(appId); else focusWindow(appId);
    if (appId === 'worktasks') renderApp('worktasks', workTasksBody());
    if (appId === 'mailbox') renderApp('mailbox', mailboxBody());
    notify(appTitle(appId), appId === 'worktasks' ? t('workQueue') : `${appTitle(appId)} ${t('appReady')}`);
  }

  function focusTopWindow() {
    const top = [...windows.entries()].filter(([, item]) => !item.minimized).sort((a, b) => Number(b[1].el.style.zIndex) - Number(a[1].el.style.zIndex))[0];
    if (top) focusWindow(top[0]);
    else { if (!windows.size) welcome.classList.remove('welcome-hidden'); window.BossBufferDay?.setActiveApp('desktop'); }
  }
  function closeWindow(appId) {
    const item = windows.get(appId); if (!item) return;
    if (appId === 'browser') window.BossBufferMiniGames?.stop();
    item.el.remove(); item.task.remove(); windows.delete(appId); focusTopWindow();
  }
  function minimizeWindow(appId) {
    const item = windows.get(appId); if (!item) return;
    if (appId === 'browser') window.BossBufferMiniGames?.stop();
    item.minimized = true; item.el.classList.add('window-minimized'); item.task.classList.remove('taskbar-app-active'); focusTopWindow();
  }
  function toggleMaximize(appId) {
    const item = windows.get(appId); if (!item) return;
    if (!item.maximized) {
      item.restore = { left:item.el.style.left, top:item.el.style.top, width:item.el.style.width, height:item.el.style.height };
      item.maximized = true; item.el.classList.add('window-maximized');
    } else {
      item.maximized = false; item.el.classList.remove('window-maximized');
      if (item.restore) Object.assign(item.el.style, item.restore);
    }
    focusWindow(appId);
  }
  function renderApp(appId, body) {
    const item = windows.get(appId); if (!item) return;
    const content = item.el.querySelector('.window-content');
    content.innerHTML = body;
  }

  function handleWorkSubmit(form) {
    const input = form.elements.answer;
    const taskId = form.dataset.mathTaskId;
    const task = (window.BossBufferDay?.getAvailableMathTasks?.() || []).find(item => item.id === taskId);
    const feedback = form.querySelector('#task-feedback');
    if (!task || !input.value.trim()) return;
    workAttempts++;
    if (Number(input.value) === task.answer) {
      workCorrect++; workScore += 10;
      window.BossBufferDay?.completeTask(task.id);
      notify(t('completed'), '+10 ' + t('workPoints'), 'success');
      renderApp('worktasks', workTasksBody());
    } else {
      feedback.textContent = t('incorrect'); feedback.classList.add('incorrect'); input.select();
      const stats = windows.get('worktasks')?.el.querySelector('.work-stats > div:nth-child(3) strong');
      if (stats) stats.textContent = `${Math.round(workCorrect / workAttempts * 100)}%`;
    }
  }


  function navigateBrowser(route) {
    if (!browserRoutes.includes(route)) route = 'home';
    window.BossBufferMiniGames?.stop();
    currentBrowserRoute = route;
    renderApp('browser', browserBody(route));
    focusWindow('browser');
  }

  function selectMail(mailId) {
    const mail = mailItems.find(item => item.id === mailId);
    if (!mail) return;
    selectedMailId = mail.id; mail.unread = false;
    renderApp('mailbox', mailboxBody());
  }
  function replySelected() {
    const mail = mailItems.find(item => item.id === selectedMailId);
    if (!mail || mail.replied) return;
    mail.replied = true; mail.autoReply = t('autoReply'); mailStats.replied++;
    notify('MailBox', t('replySent'), 'success');
    renderApp('mailbox', mailboxBody());
  }
  function archiveSelected() {
    const index = mailItems.findIndex(item => item.id === selectedMailId);
    if (index < 0) return;
    const [mail] = mailItems.splice(index, 1);
    if (mail.dailyTaskId) window.BossBufferDay?.completeTask(mail.dailyTaskId);
    // Count every archived message in the daily report, including optional mail.
    mailStats.archived++;
    selectedMailId = mailItems[Math.max(0, index - 1)]?.id || mailItems[0]?.id || null;
    notify('MailBox', t('archived'), 'success');
    renderApp('mailbox', mailboxBody());
  }

  function handleWindowClick(event) {
    const taskBtn = event.target.closest('[data-task-window]');
    if (taskBtn) { focusWindow(taskBtn.dataset.taskWindow); return; }
    if (event.target.closest('#os-start-button')) { startMenu.classList.toggle('hidden'); return; }
    const menuApp = event.target.closest('#os-start-menu [data-app]');
    if (menuApp) { openApp(menuApp.dataset.app); return; }
    const icon = event.target.closest('.desktop-icon[data-app]');
    if (icon) { desktop.querySelectorAll('.desktop-icon').forEach(button => button.classList.toggle('icon-selected', button === icon)); openApp(icon.dataset.app); return; }
    const win = event.target.closest('.app-window');
    if (!win) { if (!event.target.closest('#os-start-menu')) startMenu.classList.add('hidden'); return; }
    const appId = win.dataset.app; focusWindow(appId);
    const control = event.target.closest('[data-window-action]');
    if (control) {
      const action = control.dataset.windowAction;
      if (action === 'close') closeWindow(appId);
      if (action === 'minimize') minimizeWindow(appId);
      if (action === 'maximize') toggleMaximize(appId);
      return;
    }
    const mailRow = event.target.closest('[data-mail-id]');
    if (mailRow) { selectMail(mailRow.dataset.mailId); return; }
    const route = event.target.closest('[data-browser-route]');
    if (route) { navigateBrowser(route.dataset.browserRoute); return; }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'mail-refresh') { renderApp('mailbox', mailboxBody()); notify('MailBox', lang() === 'es' ? 'La bandeja está actualizada.' : 'Inbox is up to date.'); }
    if (action === 'mail-reply') replySelected();
    if (action === 'mail-archive') archiveSelected();
    const gameButton = event.target.closest('[data-game]');
    if (gameButton) {
      const stage = win.querySelector('#mini-game-stage');
      window.BossBufferMiniGames?.start(gameButton.dataset.game, stage, lang());
      stage?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    if (event.target.closest('[data-mini-action]')) return; // handled by the dedicated mini-game stage listener
    if (action === 'toggle-music') {
      window.BossBufferAudio?.toggleMusic();
      updateGameAudioControls(win);
      return;
    }
    if (action === 'toggle-sfx') {
      window.BossBufferAudio?.toggleEffects();
      updateGameAudioControls(win);
      return;
    }
    if (action === 'video-play') {
      const status = win.querySelector('#video-play-status');
      if (status) { status.textContent = lang() === 'es' ? '▶ Reproduciendo un vídeo ficticio de oficina…' : '▶ Playing a pretend office video…'; status.classList.add('playing'); }
    }
  }

  desktop.addEventListener('click', handleWindowClick);
  taskbarApps.addEventListener('click', handleWindowClick);
  startButton.addEventListener('click', handleWindowClick);

  windowLayer.addEventListener('submit', event => {
    const form = event.target;
    if (form.id === 'work-task-form') { event.preventDefault(); handleWorkSubmit(form); }
    if (form.matches('[data-form="browser"]')) {
      event.preventDefault();
      const value = form.elements.url.value.trim().toLowerCase();
      const route = browserRoutes.find(key => ({ home:'office://home', intranet:'office://intranet', gamezone:'funbox://gamezone', videotube:'funbox://videotube', news:'office://news', memes:'funbox://memes' })[key] === value) ||
        (value.includes('gamezone') ? 'gamezone' : value.includes('video') ? 'videotube' : value.includes('news') ? 'news' : value.includes('meme') ? 'memes' : value.includes('intranet') ? 'intranet' : 'home');
      navigateBrowser(route);
    }
  });

  windowLayer.addEventListener('pointerdown', event => {
    const titlebar = event.target.closest('.window-titlebar');
    if (!titlebar || event.target.closest('.window-controls')) return;
    const win = titlebar.closest('.app-window');
    const item = windows.get(win?.dataset.app);
    if (!item || item.maximized) return;
    focusWindow(win.dataset.app);
    const bounds = win.getBoundingClientRect();
    const deskBounds = desktop.getBoundingClientRect();
    dragState = { appId: win.dataset.app, startX:event.clientX, startY:event.clientY, left:bounds.left-deskBounds.left, top:bounds.top-deskBounds.top };
    titlebar.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  window.addEventListener('pointermove', event => {
    if (!dragState) return;
    const item = windows.get(dragState.appId); if (!item) return;
    const maxLeft = Math.max(0, desktop.clientWidth - item.el.offsetWidth);
    const maxTop = Math.max(0, desktop.clientHeight - 44);
    item.el.style.left = `${Math.min(maxLeft, Math.max(0, dragState.left + event.clientX - dragState.startX))}px`;
    item.el.style.top = `${Math.min(maxTop, Math.max(0, dragState.top + event.clientY - dragState.startY))}px`;
  });
  window.addEventListener('pointerup', () => { dragState = null; });
  window.addEventListener('pointercancel', () => { dragState = null; });

  document.addEventListener('keydown', event => { if (event.key === 'Escape') startMenu.classList.add('hidden'); });


  function updateGameAudioControls(win) {
    const sound = window.BossBufferAudio?.getState?.();
    if (!sound || !win) return;
    const music = win.querySelector('[data-audio-music]');
    const sfx = win.querySelector('[data-audio-sfx]');
    if (music) music.textContent = sound.musicEnabled ? 'ON' : 'OFF';
    if (sfx) sfx.textContent = sound.effectsEnabled ? 'ON' : 'OFF';
  }

  window.addEventListener('bossbuffer:audio-changed', () => {
    const browser = windows.get('browser');
    if (browser) updateGameAudioControls(browser.el);
  });

  window.addEventListener('bossbuffer:minigame-record-updated', event => {
    const browser = windows.get('browser');
    if (!browser) return;
    const target = browser.el.querySelector(`[data-game-record="${event.detail?.kind}"]`);
    if (target) target.textContent = String(event.detail.score);
  });

  function receiveEmail(email) {
    mailItems.push({ ...email });
    selectedMailId = email.id;
    notify(t('mailArrived'), `${email.from}: ${email.subject}`, 'success');
    if (windows.has('mailbox')) renderApp('mailbox', mailboxBody());
  }
  function resetForDay() {
    window.BossBufferMiniGames?.stop();
    mailItems = []; selectedMailId = null; workScore = 0; workCorrect = 0; workAttempts = 0; mailStats = { replied:0, archived:0 };
    for (const [id] of windows) {
      if (id === 'mailbox' || id === 'worktasks') renderApp(id, appBody(id));
    }
    const visibleTop = [...windows.entries()].filter(([, item]) => !item.minimized).sort((a, b) => Number(b[1].el.style.zIndex) - Number(a[1].el.style.zIndex))[0];
    const osView = document.getElementById('os-view');
    if (osView?.classList.contains('visible')) window.BossBufferDay?.setActiveApp(visibleTop ? visibleTop[0] : 'desktop');
  }

  window.addEventListener('bossbuffer:email-arrived', event => {
    // DaySystem already calls receiveEmail directly when available; the event
    // listener is a fallback and ignores duplicate IDs.
    const email = event.detail?.email;
    if (email && !mailItems.some(item => item.id === email.id)) receiveEmail(email);
  });
  window.addEventListener('bossbuffer:math-task-released', event => {
    if (windows.has('worktasks')) renderApp('worktasks', workTasksBody());
    const task = event.detail?.task;
    notify(lang() === 'es' ? 'Nueva operación' : 'New calculation', task?.payload ? `${task.payload.a} ${task.payload.operator} ${task.payload.b} = ?` : (lang() === 'es' ? 'Hay una operación pendiente.' : 'A new task is waiting.'), 'success');
  });
  window.addEventListener('bossbuffer:task-completed', () => {
    if (windows.has('worktasks')) renderApp('worktasks', workTasksBody());
  });
  window.addEventListener('bossbuffer:officeos-hidden', () => window.BossBufferMiniGames?.stop());
  window.addEventListener('bossbuffer:officeos-visible', () => {
    window.BossBufferDay?.setActiveApp('desktop');
    notify('OfficeOS', t('allSystems'));
  });
  window.addEventListener('bossbuffer:language-changed', () => {
    // Re-render all open windows in the selected language without losing app state.
    windows.forEach((item, appId) => {
      if (appId === 'browser') { window.BossBufferMiniGames?.stop(); renderApp(appId, browserBody(currentBrowserRoute)); }
      else renderApp(appId, appBody(appId));
    });
  });

  // App timers stop/start as windows gain focus, including when minimized/restored.
  window.BossBufferOfficeOS = Object.freeze({
    openApp, notify, receiveEmail, resetForDay,
    getDailyMailStats: () => ({ ...mailStats, archived: mailStats.archived }),
  });
})();
