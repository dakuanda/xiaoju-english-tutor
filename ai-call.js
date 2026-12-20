/* 小橘英语角 · AI 自由聊（DeepSeek 实时语音对话）
   语音链路：浏览器录音(WAV) -> 本机 /api/ai/turn -> DeepSeek ASR -> deepseek-flash -> DeepSeek TTS -> 浏览器播放。
   设计成“说完自动停、回答自动读、读完自动继续听”的简单语音通话；也可以直接打字。 */

(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const GREETING = "Hi! I'm Xiaoju. I'm happy to talk with you. What would you like to talk about?";
  const GREETING_ZH = "嗨！我是小橘。很高兴和你聊天。你想聊什么？";
  const OUT_RATE = 16000;          // 上传给 ASR 的采样率
  const MAX_RECORD_MS = 15000;     // 单句最长录 15 秒
  const NO_SPEECH_MS = 10000;      // 开麦后 10 秒没听到说话就停下
  const SILENCE_MS = 1050;         // 说完后安静约 1 秒自动结束
  const AUTO_LISTEN_DELAY = 260;
  const AI_SPEECH_RATE = 0.88;      // 小橘说话比正常稍慢一点（浏览器端变速，保持音调）
  const MAX_HISTORY = 14;
  const MIC_NOT_CONFIGURED = '还没有配置 DeepSeek API Key。';

  const els = {};
  const state = {
    statusLoaded: false,
    serverAvailable: false,
    serverError: '',
    status: { configured: false, keyHint: '', voiceId: 'stella', model: 'deepseek-flash' },
    viewing: false,
    callActive: false,
    phase: 'idle',                 // idle | starting | listening | thinking | speaking
    gradeId: 'g4',
    history: [],
    turnSeq: 0,
    rec: null,
    audioCtx: null,
    micStream: null,
    micError: '',
    thinkingEl: null,
    currentAudio: null,
    audioUrl: '',
    audioFinish: null,
    browserTtsCancel: null,
    autoListenTimer: 0,
    configBusy: false
  };

  function cacheEls() {
    [
      'aiBanner', 'aiEntryBtn', 'aiHomeStatus', 'aiView', 'aiBackBtn', 'aiGradeTabs', 'aiOrb',
      'aiStage', 'aiStatusPill', 'aiStatusText', 'aiError', 'aiSetupCard', 'aiSetupBtn',
      'aiTranscript', 'aiMicBtn', 'aiMicEmoji', 'aiMicLabel', 'aiMicSub', 'aiInterruptBtn',
      'aiEndBtn', 'aiTextInput', 'aiSendBtn', 'settingsBtn', 'settingsModal', 'aiConfigGroup',
      'aiConfigStatus', 'aiKeyInput', 'aiVoiceSelect', 'aiSaveBtn', 'aiConfigMsg', 'aiClearBtn',
      'homeView', 'chatView', 'summaryView', 'toast'
    ].forEach((id) => { els[id] = document.getElementById(id); });
  }

  function showToast(text, duration = 2600) {
    if (!els.toast) return;
    els.toast.textContent = text;
    els.toast.classList.add('show');
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => els.toast.classList.remove('show'), duration);
  }

  function setError(text, { quiet = false } = {}) {
    if (!els.aiError) return;
    if (!text) {
      els.aiError.hidden = true;
      els.aiError.textContent = '';
      return;
    }
    els.aiError.textContent = text;
    els.aiError.hidden = false;
    if (!quiet) scrollTranscript();
  }

  function clearError() {
    setError('');
  }

  function scrollTranscript() {
    if (!els.aiTranscript) return;
    const doScroll = () => { els.aiTranscript.scrollTop = els.aiTranscript.scrollHeight; };
    window.requestAnimationFrame(doScroll);
    window.setTimeout(doScroll, 60);
  }

  // -------------------------------------------------------------------------
  // 状态与界面
  // -------------------------------------------------------------------------
  async function refreshStatus() {
    try {
      const res = await fetch('/api/ai/status', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !data.ok) throw new Error('bad status');
      state.status = {
        configured: Boolean(data.configured),
        keyHint: data.keyHint || '',
        voiceId: data.voiceId || 'stella',
        model: data.model || 'deepseek-flash'
      };
      state.serverAvailable = true;
      state.serverError = '';
    } catch (err) {
      state.serverAvailable = false;
      state.serverError = err && err.message ? err.message : 'unknown';
      // 没连上时不要臆造一个“已配置”的状态。
      state.status.configured = false;
    }
    state.statusLoaded = true;
    syncStatusUi();
    updateAiUi();
    return state.status;
  }

  function syncStatusUi() {
    // 首页横幅
    if (els.aiEntryBtn && els.aiHomeStatus) {
      els.aiEntryBtn.disabled = !state.statusLoaded;
      if (!state.statusLoaded) {
        els.aiEntryBtn.innerHTML = '正在检查 <span aria-hidden="true">…</span>';
        els.aiHomeStatus.textContent = '正在检查 AI 服务…';
        els.aiHomeStatus.className = 'ai-banner-status';
      } else if (!state.serverAvailable) {
        els.aiEntryBtn.innerHTML = '检查 AI 设置 <span aria-hidden="true">→</span>';
        els.aiHomeStatus.textContent = 'AI 服务未连接：请用桌面“打开小橘英语角”启动';
        els.aiHomeStatus.className = 'ai-banner-status warn';
      } else if (state.status.configured) {
        els.aiEntryBtn.innerHTML = '开始语音对话 <span aria-hidden="true">→</span>';
        els.aiHomeStatus.textContent = '已连接 DeepSeek · 语音对话就绪 · 按量计费';
        els.aiHomeStatus.className = 'ai-banner-status ready';
      } else {
        els.aiEntryBtn.innerHTML = '先填 API Key <span aria-hidden="true">→</span>';
        els.aiHomeStatus.textContent = '首次使用需填写 DeepSeek API Key（按量计费）';
        els.aiHomeStatus.className = 'ai-banner-status';
      }
    }

    // 设置面板
    if (els.aiConfigStatus) {
      els.aiConfigStatus.classList.remove('ok', 'err');
      if (!state.statusLoaded) {
        els.aiConfigStatus.textContent = '正在检查…';
      } else if (!state.serverAvailable) {
        els.aiConfigStatus.textContent = '本机 AI 服务未连接';
        els.aiConfigStatus.classList.add('err');
      } else if (state.status.configured) {
        els.aiConfigStatus.textContent = '已配置 ' + (state.status.keyHint || '');
        els.aiConfigStatus.classList.add('ok');
      } else {
        els.aiConfigStatus.textContent = '未配置';
      }
    }
    if (els.aiKeyInput) {
      if (state.status.configured) {
        els.aiKeyInput.placeholder = '已保存 ' + (state.status.keyHint || '') + '，留空表示不修改';
      } else {
        els.aiKeyInput.placeholder = '粘贴 DeepSeek API Key（sk-...）';
      }
    }
    if (els.aiVoiceSelect && state.status.voiceId) {
      els.aiVoiceSelect.value = state.status.voiceId;
    }
    if (els.aiClearBtn) {
      els.aiClearBtn.hidden = !state.status.configured;
    }
    // AI 页面内的“先配置”卡片
    if (els.aiSetupCard) {
      const show = state.statusLoaded && (state.serverAvailable ? !state.status.configured : true);
      els.aiSetupCard.hidden = !show;
      if (show) {
        const strong = els.aiSetupCard.querySelector('strong');
        const p = els.aiSetupCard.querySelector('p');
        if (strong) strong.textContent = state.serverAvailable ? '先连接 DeepSeek API' : 'AI 服务没有响应';
        if (p) p.textContent = state.serverAvailable
          ? 'AI 自由聊需要你的 DeepSeek API Key；语音识别、对话和朗读都会通过 DeepSeek 完成。填写 Key 后就能开始。'
          : '没有连上本机的 AI 服务。请用桌面上的“打开小橘英语角”启动器重新打开，再去设置里检查 API Key。';
        if (els.aiSetupBtn) els.aiSetupBtn.textContent = state.serverAvailable ? '去填写 API Key →' : '去检查设置 →';
      }
    }
    if (els.aiTranscript) {
      if (els.aiSetupCard && !els.aiSetupCard.hidden && state.viewing) els.aiTranscript.hidden = true;
      else els.aiTranscript.hidden = false;
    }
  }

  function currentGradeId() {
    if (window.__tutor && window.__tutor.state && ['g4', 'g5', 'g6'].includes(window.__tutor.state.gradeId)) {
      return window.__tutor.state.gradeId;
    }
    return ['g4', 'g5', 'g6'].includes(state.gradeId) ? state.gradeId : 'g4';
  }

  function gradeName(id) {
    return { g4: '四年级', g5: '五年级', g6: '六年级' }[id] || '四年级';
  }

  function renderGradeTabs() {
    if (!els.aiGradeTabs) return;
    const grades = [{ id: 'g4', name: '四年级' }, { id: 'g5', name: '五年级' }, { id: 'g6', name: '六年级' }];
    els.aiGradeTabs.innerHTML = '';
    grades.forEach((g) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = g.name;
      btn.className = g.id === state.gradeId ? 'active' : '';
      btn.setAttribute('aria-pressed', String(g.id === state.gradeId));
      btn.addEventListener('click', () => {
        if (state.gradeId === g.id) return;
        state.gradeId = g.id;
        if (window.__tutor && typeof window.__tutor.selectGrade === 'function') {
          window.__tutor.selectGrade(g.id);
        }
        renderGradeTabs();
        if (state.viewing) addSysNote('难度已切换到 ' + g.name + '，下一句开始生效。');
      });
      els.aiGradeTabs.appendChild(btn);
    });
  }

  function setPhase(phase) {
    state.phase = phase;
    if (els.aiView) els.aiView.dataset.phase = phase;
    updateAiUi();
  }

  function updateAiUi() {
    if (!els.aiView) return;
    els.aiView.dataset.phase = state.phase;
    const configured = state.status.configured && state.serverAvailable;
    const phase = state.phase;

    // 顶部状态胶囊
    let statusText = '准备好了';
    if (!state.statusLoaded) statusText = '正在检查 AI 服务…';
    else if (!state.serverAvailable) statusText = 'AI 服务未连接';
    else if (!configured) statusText = '先填写 API Key';
    else if (phase === 'starting') statusText = '正在打开麦克风…';
    else if (phase === 'listening') statusText = '正在听你说…';
    else if (phase === 'thinking') statusText = '小橘在想…';
    else if (phase === 'speaking') statusText = '小橘在说…';
    else if (state.micError) statusText = '麦克风不可用，可以打字';
    else if (state.callActive) statusText = '准备好了，点一下开始说';
    else statusText = '准备好了';
    if (els.aiStatusText) els.aiStatusText.textContent = statusText;

    // 大麦克风按钮
    let label = '点一下，开始说英语';
    let sub = '说完会自动停下，小橘接着聊';
    let emoji = '🎙️';
    let disabled = false;
    let cls = '';
    if (!state.statusLoaded) {
      label = '正在检查 AI 服务…';
      sub = '稍等一下';
      disabled = true;
      cls = 'is-idle';
    } else if (!state.serverAvailable) {
      label = 'AI 服务未连接';
      sub = '请用桌面启动器重新打开';
      disabled = true;
      cls = 'is-idle';
    } else if (!configured) {
      label = '先填写 API Key';
      sub = '点右上角 ⚙️ 家长设置';
      disabled = true;
      cls = 'is-idle';
    } else if (phase === 'starting') {
      label = '正在打开麦克风…';
      sub = '第一次会弹出权限提示';
      disabled = true;
      cls = 'is-thinking';
    } else if (phase === 'listening') {
      label = '正在听… 点一下结束';
      sub = '说完停一下，小橘就接话';
      emoji = '🎧';
      cls = 'is-listening';
    } else if (phase === 'thinking') {
      label = '小橘在想…';
      sub = '马上就好';
      disabled = true;
      emoji = '🤔';
      cls = 'is-thinking';
    } else if (phase === 'speaking') {
      label = '小橘在说…';
      sub = '可以点“打断小橘”';
      disabled = true;
      emoji = '🔊';
      cls = 'is-speaking';
    } else if (state.micError) {
      label = '再试一次麦克风';
      sub = '也可以直接打字';
      cls = 'is-idle';
    } else {
      cls = 'is-idle';
    }
    if (els.aiMicLabel) els.aiMicLabel.textContent = label;
    if (els.aiMicSub) els.aiMicSub.textContent = sub;
    if (els.aiMicEmoji) els.aiMicEmoji.textContent = emoji;
    if (els.aiMicBtn) {
      els.aiMicBtn.disabled = disabled;
      els.aiMicBtn.className = 'ai-mic-btn ' + cls;
      els.aiMicBtn.setAttribute('aria-label', label);
    }
    if (els.aiInterruptBtn) els.aiInterruptBtn.hidden = phase !== 'speaking';
    if (els.aiEndBtn) els.aiEndBtn.disabled = false;

    // 文字输入框：thinking/starting 时禁用；打字可以打断说话或聆听。
    const textDisabled = !configured || phase === 'starting' || phase === 'thinking';
    if (els.aiTextInput) els.aiTextInput.disabled = textDisabled;
    if (els.aiSendBtn) {
      const can = configured && !textDisabled && Boolean(els.aiTextInput && els.aiTextInput.value.trim());
      els.aiSendBtn.disabled = !can;
    }
    if (els.aiSetupCard && state.statusLoaded && state.viewing) {
      els.aiTranscript.hidden = !els.aiSetupCard.hidden;
    }
  }

  // -------------------------------------------------------------------------
  // 消息渲染
  // -------------------------------------------------------------------------
  function makeAvatar(role) {
    const avatar = document.createElement('div');
    avatar.className = 'ai-avatar' + (role === 'user' ? ' user' : '');
    if (role === 'user') {
      avatar.textContent = '我';
    } else {
      avatar.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#catFace"></use></svg>';
    }
    return avatar;
  }

  function addAiMessage(role, text, translation) {
    if (!els.aiTranscript) return null;
    const row = document.createElement('div');
    row.className = 'ai-msg ' + role;
    const body = document.createElement('div');
    body.className = 'ai-msg-body';
    const bubble = document.createElement('div');
    bubble.className = 'ai-bubble';
    bubble.textContent = text;
    body.appendChild(bubble);
    const zhText = translation ? String(translation).trim() : '';
    if (zhText) {
      const zhEl = document.createElement('div');
      zhEl.className = 'ai-zh';
      zhEl.textContent = zhText;
      body.appendChild(zhEl);
    }
    row.appendChild(makeAvatar(role));
    row.appendChild(body);
    els.aiTranscript.appendChild(row);
    scrollTranscript();
    return row;
  }

  function userTranslation(userText, zhText) {
    const zh = String(zhText || '').trim();
    const text = String(userText || '').trim();
    if (!zh || !text) return '';
    if (zh === text) return '';
    // 孩子本来就说中文时，不再重复显示“中文翻译”。
    if (/[\u4e00-\u9fff]/.test(text)) return '';
    return zh;
  }

  function addSysNote(text) {
    if (!els.aiTranscript) return;
    const el = document.createElement('div');
    el.className = 'ai-sysnote';
    el.textContent = text;
    els.aiTranscript.appendChild(el);
    scrollTranscript();
  }

  function showThinkingBubble() {
    removeThinkingBubble();
    if (!els.aiTranscript) return;
    const row = document.createElement('div');
    row.className = 'ai-msg tutor';
    const body = document.createElement('div');
    body.className = 'ai-msg-body';
    const bubble = document.createElement('div');
    bubble.className = 'ai-bubble thinking';
    bubble.innerHTML = '<i></i><i></i><i></i>';
    body.appendChild(bubble);
    row.appendChild(makeAvatar('tutor'));
    row.appendChild(body);
    els.aiTranscript.appendChild(row);
    state.thinkingEl = row;
    scrollTranscript();
  }

  function removeThinkingBubble() {
    if (state.thinkingEl && state.thinkingEl.parentNode) state.thinkingEl.parentNode.removeChild(state.thinkingEl);
    state.thinkingEl = null;
  }

  function resetConversation() {
    clearAutoListen();
    state.turnSeq += 1;
    discardRecording();
    stopAudioPlayback();
    stopBrowserTts();
    removeThinkingBubble();
    // 问候语只用于界面展示，不放进 API 历史：DeepSeek 要求第一条非 system 消息必须是 user。
    state.history = [];
    els.aiTranscript.innerHTML = '';
    addAiMessage('tutor', GREETING, GREETING_ZH);
    addSysNote('点一下麦克风，用英语回答小橘；也可以打字。');
    setError('');
  }

  // -------------------------------------------------------------------------
  // 打开 / 离开 AI 视图
  // -------------------------------------------------------------------------
  function hideOtherViews() {
    ['homeView', 'chatView', 'summaryView'].forEach((id) => {
      const v = document.getElementById(id);
      if (v) v.hidden = true;
    });
  }

  function openAiView(autoStart = false) {
    if (state.viewing) return;
    if (!state.statusLoaded || !state.status.configured || !state.serverAvailable) {
      openSettingsForAi(!state.status.configured);
      return;
    }
    hideOtherViews();
    els.aiView.hidden = false;
    state.viewing = true;
    if (window.__tutor && window.__tutor.state) window.__tutor.state.view = 'ai';
    document.body.dataset.view = 'ai';
    document.title = 'AI 自由聊 · 小橘英语角';
    state.gradeId = currentGradeId();
    state.micError = '';
    state.callActive = false;
    state.phase = 'idle';
    state.turnSeq += 1;
    renderGradeTabs();
    resetConversation();
    clearError();
    syncStatusUi();
    updateAiUi();
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (autoStart) beginCall();
  }

  function stopCallMedia() {
    clearAutoListen();
    discardRecording();
    stopAudioPlayback();
    stopBrowserTts();
    if (state.micStream) {
      try { state.micStream.getTracks().forEach((t) => t.stop()); } catch (err) {}
      state.micStream = null;
    }
    if (state.audioCtx) {
      try { state.audioCtx.close(); } catch (err) {}
      state.audioCtx = null;
    }
    state.callActive = false;
  }

  function stopCallInternal({ hide = true, keepError = false } = {}) {
    state.turnSeq += 1;
    removeThinkingBubble();
    stopCallMedia();
    state.phase = 'idle';
    state.micError = '';
    if (!keepError) setError('');
    if (hide) {
      state.viewing = false;
      if (els.aiView) els.aiView.hidden = true;
    } else {
      updateAiUi();
    }
  }

  function stopForNavigation() {
    if (!state.viewing && !state.callActive && !state.rec) return;
    stopCallInternal({ hide: true });
  }

  function leaveAiView() {
    stopCallInternal({ hide: true });
    if (window.__tutor && typeof window.__tutor.goHome === 'function') {
      window.__tutor.goHome();
    } else {
      hideOtherViews();
      if (els.aiView) els.aiView.hidden = true;
      const home = document.getElementById('homeView');
      if (home) home.hidden = false;
    }
  }

  function openSettingsForAi(focusKey = true) {
    const modal = els.settingsModal;
    if (!modal) return;
    if (modal.hidden) els.settingsBtn.click();
    window.setTimeout(() => {
      if (els.aiConfigGroup) {
        try { els.aiConfigGroup.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) {}
      }
      if (focusKey && els.aiKeyInput) {
        window.setTimeout(() => { try { els.aiKeyInput.focus(); } catch (err) {} }, 260);
      }
    }, 100);
  }

  // -------------------------------------------------------------------------
  // 录音
  // -------------------------------------------------------------------------
  function micErrorText(err) {
    const name = err && err.name ? err.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
      return '没有麦克风权限。请在浏览器地址栏允许麦克风；也可以直接打字聊天。';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return '没找到麦克风，请检查一下设备；也可以直接打字聊天。';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return '麦克风被其他程序占用了，关掉占用的程序后再试；也可以直接打字。';
    }
    return '麦克风没能打开，可以再试一次，或者直接打字聊天。';
  }

  async function beginCall() {
    if (!state.status.configured || !state.serverAvailable) {
      openSettingsForAi(true);
      return;
    }
    if (state.callActive || state.phase === 'starting') return;
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      state.micError = '这个浏览器不支持麦克风录音，请直接用 Chrome 或打字聊天。';
      state.phase = 'idle';
      updateAiUi();
      setError(state.micError);
      return;
    }
    clearError();
    state.micError = '';
    setPhase('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      if (!state.viewing) {
        try { stream.getTracks().forEach((t) => t.stop()); } catch (err) {}
        return;
      }
      state.micStream = stream;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) throw new Error('no AudioContext');
      state.audioCtx = new Ctx();
      if (state.audioCtx.state === 'suspended') {
        try { await state.audioCtx.resume(); } catch (err) {}
      }
      state.callActive = true;
      state.phase = 'idle';
      updateAiUi();
      await startListening();
    } catch (err) {
      stopCallMedia();
      state.micError = micErrorText(err);
      state.phase = 'idle';
      updateAiUi();
      setError(state.micError);
      if (els.aiTextInput) { try { els.aiTextInput.focus(); } catch (e) {} }
    }
  }

  function disconnectRec(rec) {
    if (!rec) return;
    window.clearTimeout(rec.noSpeechTimer);
    window.clearTimeout(rec.maxTimer);
    try { if (rec.processor) { rec.processor.onaudioprocess = null; rec.processor.disconnect(); } } catch (err) {}
    try { if (rec.source) rec.source.disconnect(); } catch (err) {}
    try { if (rec.mute) rec.mute.disconnect(); } catch (err) {}
  }

  function discardRecording() {
    const rec = state.rec;
    if (!rec) return;
    state.rec = null;
    disconnectRec(rec);
  }

  function cancelNoSpeech(message) {
    discardRecording();
    stopCallMedia();
    state.phase = 'idle';
    state.micError = '';
    updateAiUi();
    setError(message);
  }

  async function startListening() {
    if (!state.callActive || !state.audioCtx || !state.micStream) {
      if (!state.callActive) await beginCall();
      return;
    }
    if (state.rec) return;
    if (state.phase !== 'idle' && state.phase !== 'ready') return;
    clearTimeout(state.autoListenTimer);
    clearError();
    state.micError = '';
    try {
      if (state.audioCtx.state === 'suspended') await state.audioCtx.resume();
      if (state.audioCtx.state !== 'running') {
        cancelNoSpeech('麦克风没有正常启动，请点一下再试，或者直接打字。');
        return;
      }
    } catch (err) {
      cancelNoSpeech('麦克风没有正常启动，请点一下再试，或者直接打字。');
      return;
    }

    const ac = state.audioCtx;
    let source, processor, mute;
    try {
      source = ac.createMediaStreamSource(state.micStream);
      processor = ac.createScriptProcessor(4096, 1, 1);
      mute = ac.createGain();
      mute.gain.value = 0;
      source.connect(processor);
      processor.connect(mute);
      mute.connect(ac.destination);
    } catch (err) {
      cancelNoSpeech('录音启动失败，请点一下再试，或者直接打字。');
      return;
    }

    const rec = {
      source, processor, mute,
      chunks: [],
      sampleRate: ac.sampleRate,
      startTime: performance.now(),
      speechFrames: 0,
      speechDetected: false,
      silenceSince: 0,
      calibrated: false,
      noiseSum: 0,
      noiseCount: 0,
      threshold: 0.02,
      peakRms: 0,
      noSpeechTimer: 0,
      maxTimer: 0
    };
    state.rec = rec;

    processor.onaudioprocess = (event) => {
      if (state.rec !== rec) return;
      const input = event.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input.length);
      copy.set(input);
      rec.chunks.push(copy);
      handleVad(rec, copy);
    };

    rec.noSpeechTimer = window.setTimeout(() => {
      if (state.rec === rec && !rec.speechDetected) {
        cancelNoSpeech('没听到你的声音，点一下麦克风再试一次。');
      }
    }, NO_SPEECH_MS);
    rec.maxTimer = window.setTimeout(() => {
      if (state.rec === rec) stopRecordingAndSend(rec);
    }, MAX_RECORD_MS);

    setPhase('listening');
  }

  function handleVad(rec, samples) {
    const n = samples.length || 1;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += samples[i] * samples[i];
    const rms = Math.sqrt(sum / n);
    if (rms > rec.peakRms) rec.peakRms = rms;
    const now = performance.now();
    const elapsed = (now - rec.startTime) / 1000;

    if (elapsed < 0.35) {
      rec.noiseSum += rms;
      rec.noiseCount += 1;
      return;
    }
    if (!rec.calibrated) {
      rec.calibrated = true;
      const avg = rec.noiseCount ? rec.noiseSum / rec.noiseCount : 0.01;
      rec.threshold = Math.max(0.011, Math.min(0.032, avg * 2.6 + 0.006));
    }
    if (rms > rec.threshold) {
      rec.speechFrames = Math.min(6, rec.speechFrames + 1);
      if (rec.speechFrames >= 2) rec.speechDetected = true;
      rec.silenceSince = 0;
    } else {
      rec.speechFrames = Math.max(0, rec.speechFrames - 1);
      if (rec.speechDetected) {
        if (!rec.silenceSince) {
          rec.silenceSince = now;
        } else if (now - rec.silenceSince >= SILENCE_MS) {
          stopRecordingAndSend(rec);
        }
      }
    }
  }

  function floatToPcm16(samples) {
    const out = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      let s = samples[i];
      if (s > 1) s = 1; else if (s < -1) s = -1;
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  function downmix(chunks) {
    let total = 0;
    for (const c of chunks) total += c.length;
    const all = new Float32Array(total);
    let offset = 0;
    for (const c of chunks) { all.set(c, offset); offset += c.length; }
    return all;
  }

  function downsampleTo16k(samples, inputRate) {
    if (inputRate === OUT_RATE) return samples;
    const ratio = inputRate / OUT_RATE;
    const outLen = Math.max(1, Math.round(samples.length / ratio));
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(samples.length, Math.floor((i + 1) * ratio));
      let acc = 0, count = 0;
      for (let j = start; j < end; j++) { acc += samples[j]; count++; }
      out[i] = count ? acc / count : 0;
    }
    return out;
  }

  function encodeWav(samples, sampleRate) {
    const pcm = floatToPcm16(samples);
    const dataSize = pcm.length * 2;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);
    const writeStr = (offset, str) => { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);
    for (let i = 0; i < pcm.length; i++) view.setInt16(44 + i * 2, pcm[i], true);
    return new Blob([buffer], { type: 'audio/wav' });
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : '');
      };
      reader.onerror = () => reject(new Error('audio read failed'));
      reader.readAsDataURL(blob);
    });
  }

  function stopRecordingAndSend(rec) {
    if (!rec || state.rec !== rec) return;
    state.rec = null;
    disconnectRec(rec);
    const total = rec.chunks.reduce((acc, c) => acc + c.length, 0);
    const durationSec = total / rec.sampleRate;
    const sounded = rec.speechDetected || (rec.peakRms > 0.022 && durationSec > 0.8);
    if (!sounded || durationSec < 0.55) {
      cancelNoSpeech(rec.speechDetected || rec.peakRms > 0.022 ? '说得有点短，再试一次吧。' : '没听到你的声音，点一下麦克风再试一次。');
      return;
    }
    const all = downmix(rec.chunks);
    const down = downsampleTo16k(all, rec.sampleRate);
    const wav = encodeWav(down, OUT_RATE);
    setPhase('thinking');
    blobToBase64(wav).then((b64) => {
      state.history = state.history.slice(-MAX_HISTORY);
      sendTurn({ audioBase64: b64 }, 'voice');
    }).catch(() => {
      cancelNoSpeech('录音处理失败，请再试一次，或者直接打字。');
    });
  }

  function interruptForTyping() {
    clearAutoListen();
    state.turnSeq += 1;
    discardRecording();
    stopAudioPlayback();
    stopBrowserTts();
    state.phase = 'idle';
    updateAiUi();
  }

  // -------------------------------------------------------------------------
  // 语音播放与浏览器兜底
  // -------------------------------------------------------------------------
  function chooseBrowserVoice() {
    if (!window.speechSynthesis) return null;
    let voices = [];
    try { voices = window.speechSynthesis.getVoices() || []; } catch (err) {}
    const en = voices.filter((v) => /^en[-_]/i.test(v.lang || ''));
    const names = ['Samantha', 'Google US English', 'Karen', 'Daniel', 'Moira', 'Tessa', 'Alex'];
    for (const name of names) {
      const hit = en.find((v) => String(v.name || '').toLowerCase().includes(name.toLowerCase()));
      if (hit) return hit;
    }
    return en.find((v) => /^en[-_]US/i.test(v.lang || '')) || en[0] || null;
  }

  function stopAudioPlayback() {
    if (state.currentAudio) {
      try { state.currentAudio.pause(); } catch (err) {}
    }
    const finish = state.audioFinish;
    state.audioFinish = null;
    state.currentAudio = null;
    if (state.audioUrl) {
      try { URL.revokeObjectURL(state.audioUrl); } catch (err) {}
      state.audioUrl = '';
    }
    if (finish) { try { finish(false); } catch (err) {} }
  }

  function playAudioBase64(b64, mime) {
    return new Promise((resolve) => {
      let bytes;
      try {
        const bin = atob(b64);
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } catch (err) {
        resolve(false);
        return;
      }
      let url;
      try { url = URL.createObjectURL(new Blob([bytes], { type: mime || 'audio/wav' })); }
      catch (err) { resolve(false); return; }
      const audio = new Audio(url);
      // 稍微放慢语速；preservesPitch 让声音只变慢、不变低沉。
      try {
        audio.playbackRate = AI_SPEECH_RATE;
        audio.preservesPitch = true;
        audio.webkitPreservesPitch = true;
      } catch (err) {}
      state.currentAudio = audio;
      state.audioUrl = url;
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        if (state.currentAudio === audio) state.currentAudio = null;
        if (state.audioUrl === url) state.audioUrl = '';
        if (state.audioFinish === finish) state.audioFinish = null;
        try { audio.pause(); } catch (err) {}
        try { URL.revokeObjectURL(url); } catch (err) {}
        resolve(ok);
      };
      state.audioFinish = finish;
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      try {
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => finish(false));
      } catch (err) {
        finish(false);
      }
    });
  }

  function stopBrowserTts() {
    const cancel = state.browserTtsCancel;
    state.browserTtsCancel = null;
    if (cancel) {
      try { cancel(); } catch (err) {}
    } else if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (err) {}
    }
  }

  function speakBrowserTts(text) {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { resolve(false); return; }
      stopBrowserTts();
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        if (state.browserTtsCancel === cancel) state.browserTtsCancel = null;
        resolve(ok);
      };
      const cancel = () => {
        try { window.speechSynthesis.cancel(); } catch (err) {}
        finish(false);
      };
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      const voice = chooseBrowserVoice();
      if (voice) { utter.voice = voice; utter.lang = voice.lang || 'en-US'; }
      utter.rate = 0.84;
      utter.pitch = 1.03;
      utter.onend = () => finish(true);
      utter.onerror = () => finish(false);
      state.browserTtsCancel = cancel;
      try { window.speechSynthesis.speak(utter); } catch (err) { finish(false); return; }
      const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
      window.setTimeout(() => { if (state.browserTtsCancel === cancel) finish(true); }, Math.min(30000, 3000 + words * 650));
    });
  }

  // -------------------------------------------------------------------------
  // 与后端对话
  // -------------------------------------------------------------------------
  function scheduleAutoListen(delay = AUTO_LISTEN_DELAY) {
    clearAutoListen();
    state.autoListenTimer = window.setTimeout(() => {
      state.autoListenTimer = 0;
      if (state.viewing && state.callActive && state.phase === 'idle' && state.audioCtx) {
        startListening();
      }
    }, delay);
  }

  function clearAutoListen() {
    if (state.autoListenTimer) {
      window.clearTimeout(state.autoListenTimer);
      state.autoListenTimer = 0;
    }
  }

  async function parseJsonResponse(res) {
    let data = null;
    try { data = await res.json(); } catch (err) { data = null; }
    if (!res.ok || !data || data.ok === false) {
      const info = data && data.error ? data.error : {};
      const err = new Error(info.message || ('请求失败（HTTP ' + res.status + '）'));
      err.code = info.code || 'request_failed';
      err.stage = info.stage || 'request';
      throw err;
    }
    return data;
  }

  async function sendTurn(payload, kind) {
    if (!state.status.configured || !state.serverAvailable) {
      setPhase('idle');
      setError(MIC_NOT_CONFIGURED + '请打开右上角 ⚙️ 家长设置填写 DeepSeek API Key。');
      return;
    }
    const seq = ++state.turnSeq;
    clearAutoListen();
    clearError();
    removeThinkingBubble();
    setPhase('thinking');
    showThinkingBubble();
    if (els.aiTextInput) els.aiTextInput.disabled = true;
    if (els.aiSendBtn) els.aiSendBtn.disabled = true;

    const body = {
      history: state.history.slice(-MAX_HISTORY),
      grade: state.gradeId,
      voiceId: state.status.voiceId || 'stella',
      ...payload
    };

    try {
      const res = await fetch('/api/ai/turn', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await parseJsonResponse(res);
      if (seq !== state.turnSeq) return;
      removeThinkingBubble();
      const userText = data.transcript || payload.text || '';
      const reply = data.reply || '';
      addAiMessage('user', userText, userTranslation(userText, data.transcriptZh));
      addAiMessage('tutor', reply, data.replyZh || '');
      // 翻译也一起带回历史：服务端会把 assistant 历史写成带中文的 JSON，
      // 否则模型看到空翻译就会学着不写，导致“中文有时候不显示”。
      state.history.push({
        role: 'user',
        content: userText,
        zh: data.transcriptZh || ''
      });
      state.history.push({
        role: 'assistant',
        content: reply,
        replyZh: data.replyZh || '',
        userZh: data.transcriptZh || ''
      });
      state.history = state.history.slice(-MAX_HISTORY);

      if (data.ttsError) {
        setError('语音合成没成功，先用系统声音读给你听。' + data.ttsError);
        if (els.aiSendBtn) els.aiSendBtn.disabled = true;
      }

      setPhase('speaking');
      let played = false;
      if (data.audioBase64) {
        played = await playAudioBase64(data.audioBase64, data.audioMime || 'audio/wav');
      }
      if (seq !== state.turnSeq) return;
      if (!played) {
        const spoke = await speakBrowserTts(reply);
        if (seq !== state.turnSeq) return;
        if (!spoke) {
          stopCallMedia();
          state.phase = 'idle';
          updateAiUi();
          setError('小橘的声音没播放出来。文字已经显示在上面；可以再点麦克风，或直接打字继续。');
          return;
        }
      }
      if (seq !== state.turnSeq) return;
      state.phase = 'idle';
      updateAiUi();
      if (state.viewing && state.callActive) scheduleAutoListen(AUTO_LISTEN_DELAY);
    } catch (err) {
      if (seq !== state.turnSeq) return;
      removeThinkingBubble();
      stopCallMedia();
      state.phase = 'idle';
      state.micError = '';
      updateAiUi();
      setError(err.message || '小橘刚才没接上，请再试一次。');
    }
  }

  function sendTextTurn() {
    if (!state.status.configured) {
      openSettingsForAi(true);
      return;
    }
    if (!els.aiTextInput) return;
    const text = els.aiTextInput.value.trim();
    if (!text) return;
    if (state.phase === 'thinking' || state.phase === 'starting') return;
    // 打字会打断正在播放/正在听的这一轮。
    interruptForTyping();
    els.aiTextInput.value = '';
    if (els.aiSendBtn) els.aiSendBtn.disabled = true;
    sendTurn({ text }, 'text');
  }

  function interruptSpeaking() {
    if (state.phase !== 'speaking') return;
    state.turnSeq += 1;
    stopAudioPlayback();
    stopBrowserTts();
    state.phase = 'idle';
    updateAiUi();
    if (state.callActive && state.audioCtx) {
      window.setTimeout(() => {
        if (state.viewing && state.callActive && state.phase === 'idle') startListening();
      }, 160);
    }
  }

  function onMicClick() {
    if (!state.status.configured) { openSettingsForAi(true); return; }
    if (state.phase === 'starting' || state.phase === 'thinking' || state.phase === 'speaking') return;
    if (state.phase === 'listening') {
      if (state.rec) stopRecordingAndSend(state.rec);
      return;
    }
    // idle
    if (state.callActive && state.audioCtx) { startListening(); }
    else { beginCall(); }
  }

  // -------------------------------------------------------------------------
  // 设置：保存/清除 API Key
  // -------------------------------------------------------------------------
  function setConfigMsg(text, cls = '') {
    if (!els.aiConfigMsg) return;
    els.aiConfigMsg.textContent = text || '';
    els.aiConfigMsg.className = 'ai-config-msg' + (cls ? ' ' + cls : '');
  }

  function setConfigBusy(busy, label) {
    state.configBusy = busy;
    if (!els.aiSaveBtn) return;
    els.aiSaveBtn.disabled = busy;
    els.aiSaveBtn.textContent = busy ? (label || '请稍等…') : '保存并测试';
  }

  async function saveAiConfig() {
    if (state.configBusy) return;
    const key = els.aiKeyInput ? els.aiKeyInput.value.trim() : '';
    const voiceId = els.aiVoiceSelect ? els.aiVoiceSelect.value : 'stella';
    if (!key && !state.status.configured) {
      setConfigMsg('请先粘贴 DeepSeek API Key。', 'err');
      if (els.aiKeyInput) els.aiKeyInput.focus();
      return;
    }
    setConfigBusy(true, '正在保存并测试…');
    setConfigMsg('正在保存并测试连接…', '');
    try {
      const payload = { voiceId };
      if (key) payload.apiKey = key;
      const res = await fetch('/api/ai/config', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await parseJsonResponse(res);
      if (data.status) {
        state.status = {
          configured: Boolean(data.status.configured),
          keyHint: data.status.keyHint || '',
          voiceId: data.status.voiceId || voiceId,
          model: data.status.model || 'deepseek-flash'
        };
        state.serverAvailable = true;
        state.serverError = '';
        state.statusLoaded = true;
      }
      if (els.aiKeyInput) els.aiKeyInput.value = '';
      syncStatusUi();
      updateAiUi();
      // 再测试一次 Chat + TTS
      setConfigMsg('Key 已保存，正在测试对话和语音…', '');
      const testRes = await fetch('/api/ai/test', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      });
      let testData = null;
      try { testData = await testRes.json(); } catch (err) { testData = null; }
      if (!testRes.ok || !testData || testData.ok === false) {
        const info = testData && testData.error ? testData.error : {};
        setConfigMsg('Key 已保存，但测试没通过：' + (info.message || '请检查网络、余额或权限后再试。'), 'err');
      } else {
        setConfigMsg('保存成功，连接正常：DeepSeek 对话和语音都可以用了。', 'ok');
        showToast('DeepSeek 连接成功，可以开始 AI 自由聊了。');
      }
      await refreshStatus();
    } catch (err) {
      setConfigMsg('保存/测试失败：' + (err.message || '请检查本机服务和网络后重试。'), 'err');
    } finally {
      setConfigBusy(false);
    }
  }

  async function clearAiKey() {
    if (state.configBusy) return;
    if (!window.confirm('确定要清除已保存的 DeepSeek API Key 吗？清除后 AI 自由聊会暂停使用。')) return;
    setConfigBusy(true, '正在清除…');
    try {
      const res = await fetch('/api/ai/config', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clearKey: true })
      });
      const data = await parseJsonResponse(res);
      if (data.status) {
        state.status = {
          configured: Boolean(data.status.configured),
          keyHint: data.status.keyHint || '',
          voiceId: data.status.voiceId || 'stella',
          model: data.status.model || 'deepseek-flash'
        };
      }
      if (els.aiKeyInput) els.aiKeyInput.value = '';
      setConfigMsg('已清除本机保存的 API Key。', 'ok');
      await refreshStatus();
    } catch (err) {
      setConfigMsg('清除失败：' + (err.message || '请重试。'), 'err');
    } finally {
      setConfigBusy(false);
    }
  }

  function pauseForSettings() {
    if (!state.viewing) return;
    if (!state.callActive && !state.rec && !state.currentAudio && state.phase === 'idle') return;
    state.turnSeq += 1;
    stopCallInternal({ hide: false, keepError: true });
    state.phase = 'idle';
    state.micError = '';
    updateAiUi();
    setError('已暂停。关闭设置后，点一下麦克风继续聊。', { quiet: true });
  }

  // -------------------------------------------------------------------------
  // 事件绑定
  // -------------------------------------------------------------------------
  function bindEvents() {
    if (els.aiEntryBtn) {
      els.aiEntryBtn.addEventListener('click', () => {
        if (!state.statusLoaded) return;
        if (!state.serverAvailable) { openSettingsForAi(false); setConfigMsg('AI 服务未连接：请用桌面启动器打开小橘英语角，再检查设置。', 'err'); return; }
        if (!state.status.configured) {
          openSettingsForAi(true);
          setConfigMsg('先粘贴 DeepSeek API Key，保存并测试后就能开始语音对话。', '');
          return;
        }
        openAiView(true);
      });
    }
    if (els.aiSetupBtn) els.aiSetupBtn.addEventListener('click', () => openSettingsForAi(true));
    if (els.aiBackBtn) els.aiBackBtn.addEventListener('click', leaveAiView);
    if (els.aiEndBtn) els.aiEndBtn.addEventListener('click', leaveAiView);
    if (els.aiMicBtn) els.aiMicBtn.addEventListener('click', onMicClick);
    if (els.aiInterruptBtn) els.aiInterruptBtn.addEventListener('click', interruptSpeaking);
    if (els.aiSendBtn) els.aiSendBtn.addEventListener('click', sendTextTurn);
    if (els.aiTextInput) {
      els.aiTextInput.addEventListener('input', () => {
        if (els.aiSendBtn) {
          const configured = state.status.configured && state.serverAvailable;
          const phaseOk = state.phase !== 'starting' && state.phase !== 'thinking';
          els.aiSendBtn.disabled = !(configured && phaseOk && els.aiTextInput.value.trim());
        }
      });
      els.aiTextInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          sendTextTurn();
        }
      });
    }
    if (els.settingsBtn) {
      els.settingsBtn.addEventListener('click', () => {
        pauseForSettings();
        window.setTimeout(() => { refreshStatus(); }, 60);
      });
    }
    if (els.aiSaveBtn) els.aiSaveBtn.addEventListener('click', saveAiConfig);
    if (els.aiClearBtn) els.aiClearBtn.addEventListener('click', clearAiKey);
    if (els.aiKeyInput) {
      els.aiKeyInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') { event.preventDefault(); saveAiConfig(); }
      });
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state.viewing) {
        if (state.callActive || state.rec || state.currentAudio || state.browserTtsCancel || state.phase === 'thinking' || state.phase === 'speaking') {
          state.turnSeq += 1;
          stopCallInternal({ hide: false, keepError: true });
          state.phase = 'idle';
          updateAiUi();
          setError('页面切到后台了，已暂停。回来后点一下麦克风继续。', { quiet: true });
        }
      }
    });
    window.addEventListener('pagehide', () => {
      try { stopCallInternal({ hide: true }); } catch (err) {}
    });
  }

  function init() {
    cacheEls();
    bindEvents();
    state.gradeId = currentGradeId();
    renderGradeTabs();
    state.statusLoaded = false;
    updateAiUi();
    refreshStatus();

    window.__aiCall = {
      open: openAiView,
      stopForNavigation: stopForNavigation,
      leave: leaveAiView,
      refreshStatus: refreshStatus,
      getState: () => state
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
