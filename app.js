/* 小橘英语角 · 交互逻辑
   原则：一次只问一个问题；先听 → 留思考时间 → 孩子回答 → 小橘回应。
   当前版本使用本地脚本对话，不调用外部大模型。 */

(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const synth = window.speechSynthesis || null;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const params = new URLSearchParams(location.search);
  const SILENT = params.get('silent') === '1';
  const THINK_OVERRIDE = Number(params.get('think')) > 0 ? Number(params.get('think')) : null;

  const STORAGE_KEYS = { settings: 'xiaoju_english_settings_v1', progress: 'xiaoju_english_progress_v1' };
  const DEFAULT_SETTINGS = { thinkTime: 8, rate: 0.85, grade: 'g4' };
  const BASE_TITLE = '小橘英语角 · 四到六年级英语口语陪练';
  const AVATAR_SVG = '<svg class="avatar-svg" viewBox="0 0 64 64" aria-hidden="true"><use href="#catFace"></use></svg>';
  const THINK_CHOICES = [5, 8, 12];
  const RATE_CHOICES = [0.85, 1];

  const el = {};
  let settings = loadSettings();
  let progress = loadProgress();

  const state = {
    gradeId: GRADE_BOOKS.some((g) => g.id === settings.grade) ? settings.grade : 'g4',
    view: 'home',
    unit: null,
    unitNo: null,
    qIndex: 0,
    slots: {},
    answers: [],
    current: null,
    phase: 'home',
    askSeq: 0,
    sessionStars: 0
  };

  let timerRaf = 0;
  let thinkTimeout = 0;
  let timerStart = 0;
  let timerSeconds = 8;
  let speechSeq = 0;
  let voices = [];
  let isListening = false;
  let recognizer = null;
  let stopRequested = false;
  let recognitionFallbackTimer = 0;
  let toastTimer = 0;
  let micIsBusy = false;

  /* ---------------- 存储 ---------------- */
  function loadSettings() {
    const next = { ...DEFAULT_SETTINGS };
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || 'null');
      if (raw && typeof raw === 'object') {
        if (THINK_CHOICES.includes(Number(raw.thinkTime))) next.thinkTime = Number(raw.thinkTime);
        if (RATE_CHOICES.includes(Number(raw.rate))) next.rate = Number(raw.rate);
        if (GRADE_BOOKS.some((g) => g.id === raw.grade)) next.grade = raw.grade;
      }
    } catch (err) { /* 本地存储不可用时使用默认值 */ }
    return next;
  }

  function saveSettings() {
    try { localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings)); } catch (err) {}
  }

  function loadProgress() {
    const next = { stars: 0, completed: [] };
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.progress) || 'null');
      if (raw && typeof raw === 'object') {
        next.stars = Math.max(0, Number(raw.stars) || 0);
        next.completed = Array.isArray(raw.completed) ? raw.completed.filter((x) => typeof x === 'string') : [];
      }
    } catch (err) {}
    return next;
  }

  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progress)); } catch (err) {}
  }

  /* ---------------- 通用工具 ---------------- */
  function cacheEls() {
    const ids = [
      'homeView', 'chatView', 'summaryView', 'gradeTabs', 'topicGrid', 'bookLine',
      'starBank', 'totalStars', 'settingsBtn', 'settingsModal', 'thinkOptions', 'rateOptions',
      'resetProgressBtn', 'closeSettings', 'doneSettings', 'backBtn', 'chatEmoji', 'chatTopic',
      'chatSub', 'progressText', 'progressDots', 'messages', 'thinkPanel', 'thinkRing', 'thinkNum',
      'thinkUnit', 'thinkTitle', 'thinkSub', 'readyBanner', 'readyText', 'answerDock', 'micBtn',
      'micEmoji', 'micLabel', 'micHint', 'answerInput', 'sendBtn', 'hintRow', 'replayBtn', 'zhBtn',
      'hintBtn', 'skipBtn', 'hintCard', 'nextRow', 'retryBtn', 'nextBtn', 'summaryTitle', 'summarySub',
      'summaryStars', 'summaryLine', 'summaryRecap', 'againBtn', 'homeBtn', 'settingsProgress',
      'brandBtn', 'startRandomBtn', 'toast'
    ];
    ids.forEach((id) => { el[id] = document.getElementById(id); });
  }

  function currentGrade() {
    return GRADE_BOOKS.find((g) => g.id === state.gradeId) || GRADE_BOOKS[0];
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function normalize(value) {
    return String(value || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
  }

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function resolveValue(value, slots) {
    return typeof value === 'function' ? value(slots || {}) : value;
  }

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  /* ---------------- 匹配与回应 ---------------- */
  function findMatches(answer, keywords) {
    const text = normalize(answer);
    const found = [];
    for (const rawKeyword of keywords || []) {
      const keyword = normalize(rawKeyword);
      if (!keyword) continue;
      let index = -1;
      if (/^[a-z0-9]+(?:'[a-z]+)?$/.test(keyword)) {
        const re = new RegExp('\\b' + escapeRegExp(keyword) + '\\b', 'i');
        const m = re.exec(text);
        if (m) index = m.index;
      } else {
        index = text.indexOf(keyword);
      }
      if (index >= 0) found.push({ keyword: rawKeyword, index });
    }
    found.sort((a, b) => (a.index - b.index) || (String(b.keyword).length - String(a.keyword).length));
    return found.map((item) => item.keyword);
  }

  function applyExtraction(q, matches) {
    if (!q || !q.extract || !q.extract.map) return;
    for (const rawKeyword of matches) {
      const key = normalize(rawKeyword);
      const mapped = q.extract.map[key];
      if (mapped) {
        state.slots[q.extract.slot] = mapped;
        return;
      }
    }
  }

  function evaluateAnswer(q, rawAnswer) {
    const answer = String(rawAnswer || '').trim();
    const lower = normalize(answer);
    const dontKnow = /(i\s*(?:'|’)?m\s+not\s+sure|i\s+don'?t\s+know|i\s+do\s+not\s+know|no\s+idea|not\s+sure|不知道|不会|没想好|想不出来|不晓得)/i.test(lower);
    const hasEnglish = /[a-zA-Z]/.test(answer);
    const hasDigit = /\d/.test(answer);
    if (dontKnow || (!hasEnglish && !hasDigit)) return { kind: 'help' };

    const matches = findMatches(answer, q.keywords || []);
    let response = null;
    if (q.responses) {
      for (const keyword of matches) {
        const key = normalize(keyword);
        if (q.responses[key]) { response = q.responses[key]; break; }
      }
    }
    if (!response) response = q.ack || 'Great! That is a good answer.';
    return { kind: 'ok', matches, response };
  }

  /* ---------------- 语音朗读 ---------------- */
  function refreshVoices() {
    if (!synth) return;
    try { voices = synth.getVoices() || []; } catch (err) { voices = []; }
  }

  function chooseVoice() {
    if (!voices.length) refreshVoices();
    const english = voices.filter((v) => /^en[-_]/i.test(v.lang || ''));
    const preferred = ['Samantha', 'Google US English', 'Karen', 'Daniel', 'Moira', 'Tessa', 'Alex', 'Microsoft Aria Online (Natural)', 'Microsoft Jenny Online (Natural)'];
    for (const name of preferred) {
      const hit = english.find((v) => String(v.name).toLowerCase().includes(name.toLowerCase()));
      if (hit) return hit;
    }
    return english.find((v) => /^en[-_]US/i.test(v.lang || '')) || english[0] || null;
  }

  function stopSpeech() {
    speechSeq += 1;
    if (synth) { try { synth.cancel(); } catch (err) {} }
  }

  function speak(text, options = {}) {
    const seq = ++speechSeq;
    const onend = typeof options.onend === 'function' ? options.onend : null;
    let finished = false;
    const finish = () => {
      if (finished || seq !== speechSeq) return;
      finished = true;
      if (onend) onend();
    };
    if (SILENT || !synth || !text) {
      window.setTimeout(finish, SILENT ? 90 : 180);
      return seq;
    }
    try { synth.cancel(); } catch (err) {}
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = 'en-US';
    const voice = chooseVoice();
    if (voice) { utter.voice = voice; utter.lang = voice.lang || 'en-US'; }
    utter.rate = settings.rate;
    utter.pitch = 1.04;
    utter.volume = 1;
    utter.onend = finish;
    utter.onerror = finish;
    const words = String(text).trim().split(/\s+/).filter(Boolean).length;
    // 极少数浏览器不触发 onend，用兜底计时避免卡住。
    window.setTimeout(finish, Math.min(30000, 3200 + words * 680));
    try { synth.speak(utter); } catch (err) { window.setTimeout(finish, 120); }
    return seq;
  }

  /* ---------------- 思考时间 ---------------- */
  function clearTimer() {
    if (timerRaf) { cancelAnimationFrame(timerRaf); timerRaf = 0; }
    if (thinkTimeout) { window.clearTimeout(thinkTimeout); thinkTimeout = 0; }
  }

  function showAskState() {
    clearTimer();
    el.readyBanner.hidden = true;
    el.answerDock.hidden = true;
    el.nextRow.hidden = true;
    el.retryBtn.hidden = true;
    el.hintCard.hidden = true;
    el.hintRow.hidden = false;
    el.thinkPanel.hidden = false;
    el.thinkPanel.classList.add('is-listening');
    el.thinkRing.style.setProperty('--p', '0');
    el.thinkNum.textContent = '🎧';
    el.thinkUnit.textContent = '';
    el.thinkUnit.style.display = 'none';
    el.thinkTitle.textContent = '先听小橘问问题';
    el.thinkSub.textContent = '听完，再留一点时间想一想';
    el.answerInput.value = '';
    el.answerInput.disabled = true;
    el.answerInput.placeholder = '也可以打字回答，比如：I like English.';
    el.sendBtn.disabled = true;
    el.micBtn.classList.remove('is-listening');
    el.micEmoji.textContent = '🎤';
    setMicIdleText();
    updateZhButton(false);
    el.hintBtn.textContent = '💡 给点提示';
  }

  function beginThinkTimer(seq) {
    if (seq !== state.askSeq || state.phase !== 'asking') return;
    state.phase = 'thinking';
    el.thinkPanel.classList.remove('is-listening');
    const seconds = THINK_OVERRIDE || settings.thinkTime;
    timerSeconds = seconds;
    timerStart = performance.now();
    el.thinkNum.textContent = String(seconds);
    el.thinkUnit.textContent = '秒';
    el.thinkUnit.style.display = '';
    el.thinkTitle.textContent = '先想一想';
    el.thinkSub.textContent = '小橘在等你，不用急';
    el.thinkRing.style.setProperty('--p', '0');

    const tick = (now) => {
      if (seq !== state.askSeq || state.phase !== 'thinking') return;
      const elapsed = Math.max(0, (now - timerStart) / 1000);
      const remain = Math.max(0, timerSeconds - elapsed);
      el.thinkNum.textContent = String(Math.ceil(remain));
      el.thinkRing.style.setProperty('--p', String(Math.min(100, (elapsed / timerSeconds) * 100)));
      if (elapsed >= timerSeconds) {
        timerRaf = 0;
        unlockAnswer(seq);
        return;
      }
      timerRaf = requestAnimationFrame(tick);
    };
    timerRaf = requestAnimationFrame(tick);
    // 标签页切到后台时 requestAnimationFrame 会暂停，用计时器兜底解锁。
    thinkTimeout = window.setTimeout(() => {
      if (seq === state.askSeq && state.phase === 'thinking') unlockAnswer(seq);
    }, Math.max(0, seconds * 1000 - (performance.now() - timerStart)) + 60);
  }

  function unlockAnswer(seq) {
    if (seq !== state.askSeq || state.phase !== 'thinking') return;
    clearTimer();
    state.phase = 'ready';
    el.thinkPanel.hidden = true;
    el.readyBanner.hidden = false;
    el.readyText.textContent = '想好了就开口，小橘听着呢';
    el.answerDock.hidden = false;
    el.micBtn.disabled = false;
    el.answerInput.disabled = false;
    el.hintRow.hidden = false;
    setMicIdleText();
    updateSendState();
    scrollMessages();
  }

  /* ---------------- 界面渲染 ---------------- */
  function showView(name) {
    // 离开 AI 自由聊时，先把麦克风、朗读和未完成的请求停掉。
    if (name !== 'ai' && window.__aiCall && typeof window.__aiCall.stopForNavigation === 'function') {
      window.__aiCall.stopForNavigation();
    }
    state.view = name;
    document.body.dataset.view = name;
    el.homeView.hidden = name !== 'home';
    el.chatView.hidden = name !== 'chat';
    el.summaryView.hidden = name !== 'summary';
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function updateStarBank() {
    el.totalStars.textContent = String(progress.stars || 0);
  }

  function updateBookLine() {
    const grade = currentGrade();
    el.bookLine.textContent = `${grade.book} · 冀教版（三起）新教材 · Unit 1–6 + 轻松聊`;
  }

  function renderGradeTabs() {
    el.gradeTabs.innerHTML = '';
    for (const grade of GRADE_BOOKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'grade-tab' + (grade.id === state.gradeId ? ' active' : '');
      btn.dataset.grade = grade.id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(grade.id === state.gradeId));
      const volume = grade.book.replace(grade.label, '');
      btn.innerHTML = `${escapeHtml(grade.label)}<small>${escapeHtml(volume)}</small>`;
      btn.addEventListener('click', () => selectGrade(grade.id));
      el.gradeTabs.appendChild(btn);
    }
  }

  function selectGrade(id) {
    if (!GRADE_BOOKS.some((g) => g.id === id) || id === state.gradeId) return;
    state.gradeId = id;
    settings.grade = id;
    saveSettings();
    renderGradeTabs();
    updateBookLine();
    renderTopics();
  }

  function renderTopics() {
    const grade = currentGrade();
    el.topicGrid.innerHTML = '';
    grade.units.forEach((unit, index) => {
      const done = progress.completed.includes(unit.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'topic-card';
      btn.dataset.unit = unit.id;
      btn.style.setProperty('--tint', unit.tint);
      btn.style.setProperty('--accent', unit.accent);
      btn.style.setProperty('--i', String(index));
      btn.setAttribute('aria-label', `开始 ${unit.en}，${unit.zh}`);
      btn.innerHTML = `
        <span class="unit-top">
          <span class="unit-no">Unit ${index + 1}</span>
          ${done ? '<span class="done-badge">聊过啦 ✓</span>' : ''}
        </span>
        <span class="topic-icon">${unit.emoji}</span>
        <span class="topic-en">${escapeHtml(unit.en)}</span>
        <span class="topic-zh">${escapeHtml(unit.zh)}</span>
        <span class="topic-foot"><span>${unit.questions.length} 句对话</span><span class="start-arrow">开始聊 →</span></span>
      `;
      btn.addEventListener('click', () => startUnit(unit.id));
      el.topicGrid.appendChild(btn);
    });

    // 所有年级共用的热身话题
    const free = FREE_TALK;
    const freeDone = progress.completed.includes(free.id);
    const freeBtn = document.createElement('button');
    freeBtn.type = 'button';
    freeBtn.className = 'topic-card free-card';
    freeBtn.dataset.unit = free.id;
    freeBtn.style.setProperty('--tint', free.tint);
    freeBtn.style.setProperty('--accent', free.accent);
    freeBtn.style.setProperty('--i', String(grade.units.length));
    freeBtn.setAttribute('aria-label', `开始 ${free.en}，${free.zh}`);
    freeBtn.innerHTML = `
      <span class="free-icon">${free.emoji}</span>
      <span class="free-text">
        <span class="free-kicker">WARM-UP · 不限年级 ${freeDone ? '<span class="done-badge">聊过啦 ✓</span>' : ''}</span>
        <span class="topic-en">${escapeHtml(free.en)}</span>
        <span class="topic-zh">${escapeHtml(free.zh)} · 聊 4 个日常小问题，先热热身</span>
      </span>
      <span class="free-cta">开始聊 →</span>
    `;
    freeBtn.addEventListener('click', () => startUnit(free.id));
    el.topicGrid.appendChild(freeBtn);
  }

  function setChatHeader() {
    const grade = currentGrade();
    const unit = state.unit;
    el.chatEmoji.textContent = unit.emoji;
    el.chatTopic.textContent = unit.en;
    el.chatSub.textContent = unit.free ? `${grade.book} · 热身聊` : `${grade.book} · Unit ${state.unitNo}`;
    el.chatView.style.setProperty('--unit-tint', unit.tint);
    el.chatView.style.setProperty('--unit-accent', unit.accent);
    el.chatView.style.setProperty('--unit', unit.accent);
    updateProgressDots();
    document.title = `${unit.en} · 小橘英语角`;
  }

  function updateProgressDots() {
    if (!state.unit) return;
    const count = state.unit.questions.length;
    const current = Math.min(state.qIndex + 1, count);
    el.progressText.textContent = `${current} / ${count}`;
    el.progressDots.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('i');
      if (i < state.qIndex) dot.className = 'done';
      else if (i === state.qIndex) dot.className = 'active';
      el.progressDots.appendChild(dot);
    }
  }

  /* ---------------- 对话流程 ---------------- */
  function addMessageRow(role, innerHtml) {
    const row = document.createElement('div');
    row.className = 'msg-row ' + role;
    row.innerHTML = innerHtml;
    el.messages.appendChild(row);
    scrollMessages();
    return row;
  }

  function addQuestionMessage(text, zh) {
    const row = addMessageRow('tutor', `
      <div class="avatar tutor-avatar">${AVATAR_SVG}</div>
      <div class="msg-body">
        <span class="msg-name">小橘老师</span>
        <div class="bubble q-bubble"></div>
        <div class="q-zh" hidden></div>
      </div>
    `);
    row.querySelector('.q-bubble').textContent = text;
    const zhEl = row.querySelector('.q-zh');
    zhEl.textContent = zh || '';
    return { row, zhEl };
  }

  function addUserMessage(text) {
    const row = addMessageRow('user', `
      <div class="msg-body"><div class="bubble user-bubble"></div></div>
      <div class="avatar user-avatar">我</div>
    `);
    row.querySelector('.user-bubble').textContent = text;
    return row;
  }

  function addFeedbackMessage(text, awarded) {
    const row = addMessageRow('tutor', `
      <div class="avatar tutor-avatar">${AVATAR_SVG}</div>
      <div class="msg-body">
        <span class="msg-name">小橘老师</span>
        <div class="bubble feedback-bubble">
          <div class="feedback-text"></div>
          ${awarded ? '<span class="feedback-meta">+1 ⭐</span>' : ''}
        </div>
      </div>
    `);
    row.querySelector('.feedback-text').textContent = text;
    return row;
  }

  function addHelpMessage(sample) {
    const row = addMessageRow('tutor', `
      <div class="avatar tutor-avatar">${AVATAR_SVG}</div>
      <div class="msg-body">
        <span class="msg-name">小橘老师</span>
        <div class="bubble help-bubble">
          <div class="help-intro">没关系，跟着小橘说一说：</div>
          <div class="try-line"></div>
          <div class="help-sub">No problem! Let's try it together.</div>
        </div>
      </div>
    `);
    row.querySelector('.try-line').textContent = sample;
    return row;
  }

  function addSystemNote(text) {
    const row = document.createElement('div');
    row.className = 'sys-note';
    const span = document.createElement('span');
    span.textContent = text;
    row.appendChild(span);
    el.messages.appendChild(row);
    scrollMessages();
  }

  function scrollMessages() {
    const doScroll = () => { if (el.messages) el.messages.scrollTop = el.messages.scrollHeight; };
    window.requestAnimationFrame(doScroll);
    window.setTimeout(doScroll, 60);
  }

  function clearMessages() {
    el.messages.innerHTML = '';
  }

  function startUnit(unitId) {
    const grade = currentGrade();
    const all = [...grade.units, FREE_TALK];
    const unit = all.find((u) => u.id === unitId);
    if (!unit) return;
    stopSpeech();
    clearTimer();
    abortRecognition();
    state.askSeq += 1;

    state.unit = unit;
    state.freeTalk = Boolean(unit.free);
    state.unitNo = unit.free ? null : (grade.units.findIndex((u) => u.id === unit.id) + 1);
    state.qIndex = 0;
    state.slots = {};
    state.answers = [];
    state.sessionStars = 0;
    state.current = null;
    state.phase = 'asking';

    el.messages.innerHTML = '';
    el.nextRow.hidden = true;
    el.retryBtn.hidden = true;
    el.hintCard.hidden = true;
    showView('chat');
    setChatHeader();
    askQuestion(0);
  }

  function askQuestion(index) {
    if (!state.unit) return;
    const seq = ++state.askSeq;
    stopSpeech();
    clearTimer();
    abortRecognition();
    state.qIndex = index;
    state.phase = 'asking';
    const q = state.unit.questions[index];
    const qText = resolveValue(q.q, state.slots);
    const qZh = resolveValue(q.zh, state.slots);
    state.current = {
      q, qText, qZh, attempts: 0, awarded: false, answered: false,
      msgEl: null, zhEl: null
    };
    showAskState();
    updateProgressDots();
    const msg = addQuestionMessage(qText, qZh);
    state.current.msgEl = msg.row;
    state.current.zhEl = msg.zhEl;
    // 按用户要求：英文问题下面默认显示汉译，仍可点“隐藏中文”收起。
    if (qZh) {
      msg.zhEl.hidden = false;
      updateZhButton(true);
    }
    speak(qText, { onend: () => beginThinkTimer(seq) });
  }

  function updateZhButton(show) {
    if (!el.zhBtn) return;
    el.zhBtn.setAttribute('aria-pressed', String(Boolean(show)));
    el.zhBtn.textContent = show ? '🀄 隐藏中文' : '🀄 中文意思';
  }

  function toggleZh() {
    if (!state.current || !state.current.zhEl) return;
    const willShow = state.current.zhEl.hidden;
    state.current.zhEl.hidden = !willShow;
    updateZhButton(willShow);
  }

  function replayQuestion() {
    if (!state.current) return;
    if (!['asking', 'thinking', 'ready'].includes(state.phase)) return;
    if (state.phase === 'asking') {
      const seq = state.askSeq;
      speak(state.current.qText, { onend: () => beginThinkTimer(seq) });
    } else {
      speak(state.current.qText);
    }
  }

  function toggleHint(force) {
    if (!state.current) return;
    if (state.phase === 'listening') return;
    const shouldShow = typeof force === 'boolean' ? force : el.hintCard.hidden;
    if (!shouldShow) {
      el.hintCard.hidden = true;
      el.hintBtn.textContent = '💡 给点提示';
      scrollMessages();
      return;
    }
    const q = state.current.q;
    const hint = resolveValue(q.hint, state.slots) || '试着用一句简单的英语回答。';
    const sample = resolveValue(q.sample, state.slots) || 'I like English.';
    el.hintCard.innerHTML = `
      <div class="hint-head">
        <span>💡 小橘的小提示</span>
        <button type="button" class="hint-close" id="hintCloseBtn">收起</button>
      </div>
      <div class="hint-line">
        <span class="hint-tag">句型</span>
        <span class="hint-text">${escapeHtml(hint)}</span>
      </div>
      <div class="hint-line">
        <span class="hint-tag">示范</span>
        <span class="hint-text hint-sample">${escapeHtml(sample)}</span>
        <button type="button" class="mini-play" id="hintPlayBtn">🔊 听示范</button>
      </div>
      ${q.skipNote ? `<div class="hint-note">${escapeHtml(q.skipNote)}</div>` : ''}
    `;
    el.hintCard.hidden = false;
    el.hintBtn.textContent = '💡 收起提示';
    const closeBtn = el.hintCard.querySelector('#hintCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => toggleHint(false));
    const playBtn = el.hintCard.querySelector('#hintPlayBtn');
    if (playBtn) playBtn.addEventListener('click', () => playSample(sample));
    scrollMessages();
  }

  function playSample(sample) {
    if (!sample) return;
    if (state.phase === 'asking') {
      const seq = state.askSeq;
      speak(sample, { onend: () => beginThinkTimer(seq) });
    } else {
      speak(sample);
    }
  }

  function setMicIdleText() {
    if (!SpeechRecognition) {
      el.micLabel.textContent = '语音识别不可用';
      el.micHint.textContent = '请直接打字回答';
      el.micBtn.classList.add('is-unsupported');
      el.micBtn.setAttribute('aria-label', '语音识别不可用，请直接打字回答');
      return;
    }
    el.micLabel.textContent = '点一下，开始说';
    el.micHint.textContent = '说完再点一下结束';
    el.micBtn.classList.remove('is-unsupported');
    el.micBtn.setAttribute('aria-label', '点一下开始说英语');
  }

  function updateSendState() {
    const hasText = Boolean(el.answerInput.value.trim());
    el.sendBtn.disabled = !(state.phase === 'ready' && hasText && !isListening);
  }

  function stopForFeedback() {
    clearTimer();
    el.thinkPanel.hidden = true;
    el.readyBanner.hidden = true;
    el.answerDock.hidden = true;
    el.hintRow.hidden = true;
    el.hintCard.hidden = true;
    el.micBtn.classList.remove('is-listening');
    el.micEmoji.textContent = '🎤';
    isListening = false;
    stopRequested = false;
    updateSendState();
  }

  function showNextRow({ retry = false, last = false, skipped = false } = {}) {
    el.nextRow.hidden = false;
    el.retryBtn.hidden = !retry;
    el.nextRow.dataset.retry = retry ? '1' : '0';
    if (last) {
      el.nextBtn.textContent = retry || skipped ? '跳过，看看小结 →' : '看看今天的小结 ✨';
    } else {
      el.nextBtn.textContent = retry || skipped ? '先跳过 →' : '下一句 →';
    }
    scrollMessages();
  }

  function markCurrentSkipped(note = true) {
    if (!state.current) return;
    const existing = state.answers[state.qIndex];
    if (existing && existing.status === 'answered') return;
    state.answers[state.qIndex] = {
      qText: state.current.qText,
      qZh: state.current.qZh,
      answer: '',
      status: 'skipped'
    };
    if (note) addSystemNote('跳过这一题，没关系～');
  }

  function submitTyped() {
    if (state.phase !== 'ready') return;
    const text = el.answerInput.value.trim();
    if (!text) return;
    submitAnswer(text);
  }

  function submitAnswer(rawText) {
    if (state.phase !== 'ready') return;
    const answer = String(rawText || '').trim();
    if (!answer) return;
    stopSpeech();
    clearTimer();
    abortRecognition();
    state.phase = 'processing';
    el.answerInput.value = '';
    el.answerInput.disabled = true;
    el.sendBtn.disabled = true;
    stopForFeedback();
    addUserMessage(answer);

    const q = state.current.q;
    const result = evaluateAnswer(q, answer);
    const last = state.qIndex === state.unit.questions.length - 1;

    if (result.kind === 'help') {
      state.current.attempts += 1;
      state.phase = 'help';
      const sample = resolveValue(q.sample, state.slots) || 'Let me show you.';
      addHelpMessage(sample);
      showNextRow({ retry: true, last, skipped: !last });
      const spoken = `No problem. Let's try it together. ${sample}`;
      speak(spoken);
      return;
    }

    applyExtraction(q, result.matches);
    state.answers[state.qIndex] = {
      qText: state.current.qText,
      qZh: state.current.qZh,
      answer,
      status: 'answered'
    };
    state.current.answered = true;
    let awarded = false;
    if (!state.current.awarded) {
      state.current.awarded = true;
      awardStar();
      awarded = true;
    }
    state.phase = 'feedback';
    addFeedbackMessage(result.response, awarded);
    showNextRow({ retry: false, last });
    speak(result.response);
  }

  function retryCurrentQuestion() {
    if (state.phase !== 'help' || !state.current) return;
    stopSpeech();
    el.nextRow.hidden = true;
    el.retryBtn.hidden = true;
    state.phase = 'ready';
    el.thinkPanel.hidden = true;
    setMicIdleText();
    el.answerDock.hidden = false;
    el.micBtn.disabled = false;
    el.answerInput.disabled = false;
    el.answerInput.value = '';
    el.answerInput.placeholder = '用英语说一说，或者打字：...';
    el.readyBanner.hidden = false;
    el.readyText.textContent = '再试一次，你可以的！';
    el.hintRow.hidden = false;
    el.hintBtn.textContent = '💡 给点提示';
    el.hintCard.hidden = true;
    updateSendState();
    scrollMessages();
  }

  function skipCurrentQuestion() {
    if (!state.current) return;
    if (['feedback', 'processing', 'summary', 'home'].includes(state.phase)) return;
    stopSpeech();
    clearTimer();
    abortRecognition();
    el.thinkPanel.hidden = true;
    el.readyBanner.hidden = true;
    el.answerDock.hidden = true;
    el.hintRow.hidden = true;
    el.hintCard.hidden = true;
    el.micBtn.classList.remove('is-listening');
    el.micEmoji.textContent = '🎤';
    isListening = false;
    markCurrentSkipped(true);
    state.phase = 'skipping';
    advanceQuestion();
  }

  function onNextClick() {
    if (state.phase === 'help') {
      markCurrentSkipped(true);
      advanceQuestion();
    } else if (state.phase === 'feedback') {
      advanceQuestion();
    } else if (state.phase === 'skipping') {
      // 跳过后已经自动推进
    }
  }

  function advanceQuestion() {
    if (!state.unit) return;
    stopSpeech();
    clearTimer();
    abortRecognition();
    const nextIndex = state.qIndex + 1;
    if (nextIndex < state.unit.questions.length) {
      askQuestion(nextIndex);
    } else {
      finishUnit();
    }
  }

  function awardStar() {
    state.sessionStars += 1;
    progress.stars = (Number(progress.stars) || 0) + 1;
    saveProgress();
    updateStarBank();
    el.starBank.classList.remove('bump');
    void el.starBank.offsetWidth;
    el.starBank.classList.add('bump');
    window.setTimeout(() => el.starBank.classList.remove('bump'), 550);
  }

  function finishUnit() {
    stopSpeech();
    clearTimer();
    abortRecognition();
    if (!state.unit) return;
    for (let i = 0; i < state.unit.questions.length; i++) {
      if (!state.answers[i]) {
        state.answers[i] = {
          qText: resolveValue(state.unit.questions[i].q, state.slots),
          qZh: resolveValue(state.unit.questions[i].zh, state.slots),
          answer: '',
          status: 'skipped'
        };
      }
    }
    const answeredCount = state.answers.filter((a) => a && a.status === 'answered').length;
    if (answeredCount > 0 && !progress.completed.includes(state.unit.id)) {
      progress.completed.push(state.unit.id);
      saveProgress();
    }
    state.phase = 'summary';
    state.current = null;
    renderSummary();
    showView('summary');
    document.title = '今天的小结 · 小橘英语角';
    updateStarBank();
  }

  function renderSummary() {
    const grade = currentGrade();
    const unit = state.unit;
    if (!unit) return;
    const total = unit.questions.length;
    const answered = state.answers.filter((a) => a && a.status === 'answered').length;
    el.summarySub.textContent = unit.free
      ? `${grade.book} · ${unit.en} · ${unit.zh}`
      : `${grade.book} · Unit ${state.unitNo} · ${unit.en} · ${unit.zh}`;
    let title = '今天聊得真不错！';
    let line = '';
    if (answered === 0) {
      title = '没关系，先听一听也是学习。';
      line = '今天没有开口也没关系。下次想聊了再来，小橘一直都在。';
    } else if (answered === total) {
      title = '太棒了，全部聊完！';
      line = `你回答了 ${total} 句，拿到 ${state.sessionStars} 颗小星星。今天开口说得真好！`;
    } else if (answered >= Math.ceil(total / 2)) {
      title = '今天聊得真不错！';
      line = `今天开口了 ${answered} 句，拿到 ${state.sessionStars} 颗小星星。能开口，就已经很棒了。`;
    } else {
      title = '开口就是进步！';
      line = `今天开口了 ${answered} 句，拿到 ${state.sessionStars} 颗小星星。下次我们再多聊一句。`;
    }
    el.summaryTitle.textContent = title;
    el.summaryLine.textContent = line;

    el.summaryStars.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const star = document.createElement('span');
      star.textContent = '★';
      star.className = i < state.sessionStars ? 'filled' : 'empty';
      el.summaryStars.appendChild(star);
    }
    el.summaryStars.setAttribute('aria-label', `获得 ${state.sessionStars} 颗星，共 ${total} 颗`);

    el.summaryRecap.innerHTML = '';
    state.answers.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'recap-item';
      const icon = document.createElement('span');
      icon.className = 'recap-icon';
      icon.textContent = String(index + 1);
      const body = document.createElement('div');
      body.className = 'recap-body';
      const qEl = document.createElement('div');
      qEl.className = 'recap-q';
      qEl.textContent = item.qText || resolveValue(unit.questions[index].q, state.slots);
      const aEl = document.createElement('div');
      aEl.className = 'recap-a' + (item.status === 'answered' ? '' : ' skip');
      if (item.status === 'answered') {
        aEl.textContent = '你说：' + item.answer;
      } else {
        aEl.textContent = '先跳过啦，下次再聊。';
      }
      body.appendChild(qEl);
      body.appendChild(aEl);
      row.appendChild(icon);
      row.appendChild(body);
      el.summaryRecap.appendChild(row);
    });
  }

  function goHome() {
    stopSpeech();
    clearTimer();
    abortRecognition();
    state.askSeq += 1;
    state.phase = 'home';
    state.unit = null;
    state.current = null;
    state.answers = [];
    state.slots = {};
    state.qIndex = 0;
    el.messages.innerHTML = '';
    document.title = BASE_TITLE;
    showView('home');
    renderTopics();
    updateStarBank();
  }

  function startRandomUnit() {
    const grade = currentGrade();
    const unfinished = grade.units.filter((u) => !progress.completed.includes(u.id));
    const pool = unfinished.length ? unfinished : grade.units;
    const unit = pickRandom(pool);
    if (unit) startUnit(unit.id);
  }

  /* ---------------- 语音识别 ---------------- */
  function mapRecognitionError(code) {
    switch (code) {
      case 'not-allowed':
      case 'service-not-allowed':
        return '没有麦克风权限。请在浏览器地址栏允许使用麦克风，或直接打字回答。';
      case 'audio-capture':
        return '找不到麦克风，请检查一下设备；也可以直接打字回答。';
      case 'network':
        return '语音识别需要联网，现在没连上。可以再试一次，或者直接打字回答。';
      case 'no-speech':
        return '没听清，可以再说一次，或者直接打字回答。';
      case 'language-not-supported':
        return '浏览器不支持英语语音识别，请直接打字回答。';
      default:
        return '语音识别出了点小问题，可以再试一次，或者直接打字回答。';
    }
  }

  function setMicListeningUI() {
    el.micBtn.classList.add('is-listening');
    el.micEmoji.textContent = '🎙️';
    el.micLabel.textContent = '正在听…';
    el.micHint.textContent = '说完再点一下结束';
  }

  function resetMicAfterListen() {
    window.clearTimeout(recognitionFallbackTimer);
    isListening = false;
    stopRequested = false;
    el.micBtn.classList.remove('is-listening');
    el.micEmoji.textContent = '🎤';
    setMicIdleText();
    if (state.phase === 'listening') state.phase = 'ready';
    el.answerInput.disabled = false;
    el.hintRow.hidden = false;
    el.answerInput.placeholder = '也可以打字回答，比如：I like English.';
    updateSendState();
  }

  function hardAbortRecognition() {
    const rec = recognizer;
    recognizer = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try { rec.abort(); } catch (err) {}
    }
    window.clearTimeout(recognitionFallbackTimer);
    isListening = false;
    stopRequested = false;
    el.micBtn.classList.remove('is-listening');
    el.micEmoji.textContent = '🎤';
    setMicIdleText();
    el.answerInput.placeholder = '也可以打字回答，比如：I like English.';
    updateSendState();
  }

  function abortRecognition() {
    if (!recognizer && !isListening) return;
    hardAbortRecognition();
    if (state.phase === 'listening') state.phase = 'ready';
  }

  function finishRecognition(rec) {
    if (recognizer === rec) {
      recognizer = null;
      resetMicAfterListen();
    }
  }

  function startListening() {
    if (state.phase !== 'ready' || isListening) return;
    if (!SpeechRecognition) {
      showToast('这个浏览器不支持语音识别，可以直接打字回答。');
      el.answerInput.focus();
      return;
    }
    stopSpeech();
    el.answerInput.value = '';
    el.answerInput.disabled = true;
    el.hintRow.hidden = true;
    el.hintCard.hidden = true;
    updateSendState();
    state.phase = 'listening';
    isListening = true;
    stopRequested = false;
    micIsBusy = true;

    const rec = new SpeechRecognition();
    recognizer = rec;
    rec.lang = 'en-US';
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    let gotResult = false;
    let gotError = false;

    rec.onresult = (event) => {
      if (recognizer !== rec) return;
      gotResult = true;
      let text = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }
      text = text.trim();
      if (text) {
        el.answerInput.value = text;
        state.phase = 'ready';
        finishRecognition(rec);
        showToast('听到啦！确认一下，再点“发送”。');
      } else {
        finishRecognition(rec);
        showToast('没听清，可以再试一次，或者直接打字回答。');
      }
    };

    rec.onerror = (event) => {
      if (recognizer !== rec) return;
      gotError = true;
      const message = mapRecognitionError(event.error);
      finishRecognition(rec);
      showToast(message, 3600);
    };

    rec.onend = () => {
      if (recognizer !== rec) return;
      finishRecognition(rec);
      if (!gotResult && !gotError) {
        showToast('没听清，可以再试一次，或者直接打字回答。');
      }
    };

    setMicListeningUI();
    el.answerInput.placeholder = '正在听你说英语…';
    window.clearTimeout(recognitionFallbackTimer);
    recognitionFallbackTimer = window.setTimeout(() => {
      if (recognizer === rec && isListening) {
        hardAbortRecognition();
        if (state.phase === 'listening') state.phase = 'ready';
        showToast('语音识别等太久了，可以再试一次，或者直接打字回答。');
      }
    }, 18000);

    try {
      rec.start();
    } catch (err) {
      micIsBusy = false;
      finishRecognition(rec);
      showToast('麦克风没能打开，可以直接打字回答。');
    }
  }

  function stopListeningRequest() {
    if (!isListening || !recognizer) return;
    if (stopRequested) return;
    stopRequested = true;
    el.micLabel.textContent = '正在识别…';
    el.micHint.textContent = '马上就好';
    try { recognizer.stop(); } catch (err) {
      hardAbortRecognition();
      if (state.phase === 'listening') state.phase = 'ready';
    }
    window.setTimeout(() => {
      if (recognizer && isListening && stopRequested) {
        hardAbortRecognition();
        if (state.phase === 'listening') state.phase = 'ready';
        showToast('没听清，可以再试一次，或者直接打字回答。');
      }
    }, 5000);
  }

  function onMicClick() {
    if (isListening) {
      stopListeningRequest();
      return;
    }
    if (state.phase !== 'ready') return;
    startListening();
  }

  /* ---------------- 弹窗与提示 ---------------- */
  function showToast(message, duration = 2600) {
    window.clearTimeout(toastTimer);
    el.toast.textContent = message;
    el.toast.classList.add('show');
    toastTimer = window.setTimeout(() => el.toast.classList.remove('show'), duration);
  }

  function updateSettingsUI() {
    $$('#thinkOptions button').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.think) === settings.thinkTime);
    });
    $$('#rateOptions button').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.rate) === settings.rate);
    });
    if (el.settingsProgress) {
      const doneCount = progress.completed.length;
      el.settingsProgress.textContent = `⭐ 已获得 ${progress.stars || 0} 颗小星星 · 聊过 ${doneCount} 个话题`;
    }
  }

  function openSettings() {
    updateSettingsUI();
    el.settingsModal.hidden = false;
    document.body.classList.add('modal-open');
    window.setTimeout(() => { if (el.closeSettings) el.closeSettings.focus(); }, 30);
  }

  function closeSettings() {
    if (el.settingsModal.hidden) return;
    el.settingsModal.hidden = true;
    document.body.classList.remove('modal-open');
    if (el.settingsBtn) el.settingsBtn.focus();
  }

  function resetProgress() {
    if (!window.confirm('确定要清空小星星和聊过的记录吗？这个操作不能撤销。')) return;
    progress.stars = 0;
    progress.completed.length = 0;
    saveProgress();
    updateStarBank();
    updateSettingsUI();
    if (state.view === 'home') renderTopics();
    showToast('学习进度已经清空啦。');
  }

  /* ---------------- 事件 ---------------- */
  function bindEvents() {
    el.brandBtn.addEventListener('click', () => {
      if (state.view === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
      else goHome();
    });
    el.startRandomBtn.addEventListener('click', startRandomUnit);
    el.settingsBtn.addEventListener('click', openSettings);
    el.closeSettings.addEventListener('click', closeSettings);
    el.doneSettings.addEventListener('click', closeSettings);
    el.settingsModal.querySelector('.modal-backdrop').addEventListener('click', closeSettings);
    el.resetProgressBtn.addEventListener('click', resetProgress);

    el.thinkOptions.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-think]');
      if (!btn) return;
      const value = Number(btn.dataset.think);
      if (!THINK_CHOICES.includes(value)) return;
      settings.thinkTime = value;
      saveSettings();
      updateSettingsUI();
      showToast(`思考时间已改为 ${value} 秒，下一题生效。`);
    });
    el.rateOptions.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-rate]');
      if (!btn) return;
      const value = Number(btn.dataset.rate);
      if (!RATE_CHOICES.includes(value)) return;
      settings.rate = value;
      saveSettings();
      updateSettingsUI();
      showToast(value < 1 ? '老师会说得慢一点。' : '老师会用正常语速。');
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !el.settingsModal.hidden) closeSettings();
    });

    el.backBtn.addEventListener('click', goHome);
    el.replayBtn.addEventListener('click', replayQuestion);
    el.zhBtn.addEventListener('click', toggleZh);
    el.hintBtn.addEventListener('click', () => toggleHint());
    el.skipBtn.addEventListener('click', skipCurrentQuestion);
    el.micBtn.addEventListener('click', onMicClick);
    el.sendBtn.addEventListener('click', submitTyped);
    el.answerInput.addEventListener('input', updateSendState);
    el.answerInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitTyped();
      }
    });
    el.nextBtn.addEventListener('click', onNextClick);
    el.retryBtn.addEventListener('click', retryCurrentQuestion);
    el.againBtn.addEventListener('click', () => { if (state.unit) startUnit(state.unit.id); });
    el.homeBtn.addEventListener('click', goHome);
  }

  function init() {
    cacheEls();
    refreshVoices();
    if (synth && typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', refreshVoices);
    }
    // Safari 旧版使用 onvoiceschanged
    if (synth && !synth.addEventListener) synth.onvoiceschanged = refreshVoices;

    state.gradeId = GRADE_BOOKS.some((g) => g.id === settings.grade) ? settings.grade : 'g4';
    updateStarBank();
    renderGradeTabs();
    updateBookLine();
    renderTopics();
    updateSettingsUI();
    setMicIdleText();
    bindEvents();
    showView('home');
    document.title = BASE_TITLE;

    // 供内部调试 / 自动测试使用，不影响界面。
    window.__tutor = {
      state, settings, progress,
      startUnit, goHome, askQuestion, submitAnswer, skipCurrentQuestion,
      startRandomUnit, selectGrade, finishUnit, toggleHint, replayQuestion,
      getGrade: currentGrade, getVoices: () => voices
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
