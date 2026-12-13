(() => {
  'use strict';
  const {languageDisplay, interfaceLabels, paired, displayText, captionTitle, englishNames, interfaceText, languageName} = globalThis.bilingualListeningInterface;

  let languages = new Intl.DisplayNames(['uk'], { type: 'language' });
  const english = ['Stereo Tracks', 'Left Channel', 'Right Channel'];
  const translations = {
    ar: ['مسارات الاستيريو', 'القناة اليسرى', 'القناة اليمنى'],
    bg: ['Стерео писти', 'Ляв канал', 'Десен канал'],
    bn: ['স্টেরিও ট্র্যাক', 'বাম চ্যানেল', 'ডান চ্যানেল'],
    ca: ['Pistes estèreo', 'Canal esquerre', 'Canal dret'],
    cs: ['Stereofonní stopy', 'Levý kanál', 'Pravý kanál'],
    da: ['Stereospor', 'Venstre kanal', 'Højre kanal'],
    de: ['Stereospuren', 'Linker Kanal', 'Rechter Kanal'],
    el: ['Στερεοφωνικά κομμάτια', 'Αριστερό κανάλι', 'Δεξί κανάλι'],
    es: ['Pistas estéreo', 'Canal izquierdo', 'Canal derecho'],
    fa: ['ترک‌های استریو', 'کانال چپ', 'کانال راست'],
    fi: ['Stereoraidat', 'Vasen kanava', 'Oikea kanava'],
    fr: ['Pistes stéréo', 'Canal gauche', 'Canal droit'],
    gu: ['સ્ટીરિયો ટ્રૅક્સ', 'ડાબી ચેનલ', 'જમણી ચેનલ'],
    he: ['רצועות סטריאו', 'ערוץ שמאלי', 'ערוץ ימני'],
    hi: ['स्टीरियो ट्रैक', 'बायाँ चैनल', 'दायाँ चैनल'],
    hr: ['Stereo zapisi', 'Lijevi kanal', 'Desni kanal'],
    hu: ['Sztereó hangsávok', 'Bal csatorna', 'Jobb csatorna'],
    id: ['Trek stereo', 'Kanal kiri', 'Kanal kanan'],
    it: ['Tracce stereo', 'Canale sinistro', 'Canale destro'],
    ja: ['ステレオトラック', '左チャンネル', '右チャンネル'],
    kn: ['ಸ್ಟೀರಿಯೋ ಟ್ರ್ಯಾಕ್‌ಗಳು', 'ಎಡ ಚಾನೆಲ್', 'ಬಲ ಚಾನೆಲ್'],
    ko: ['스테레오 트랙', '왼쪽 채널', '오른쪽 채널'],
    lt: ['Stereofoniniai takeliai', 'Kairysis kanalas', 'Dešinysis kanalas'],
    ml: ['സ്റ്റീരിയോ ട്രാക്കുകൾ', 'ഇടത് ചാനൽ', 'വലത് ചാനൽ'],
    mr: ['स्टिरिओ ट्रॅक', 'डावे चॅनेल', 'उजवे चॅनेल'],
    ms: ['Trek stereo', 'Saluran kiri', 'Saluran kanan'],
    nl: ['Stereosporen', 'Linkerkanaal', 'Rechterkanaal'],
    no: ['Stereospor', 'Venstre kanal', 'Høyre kanal'],
    pa: ['ਸਟੀਰੀਓ ਟਰੈਕ', 'ਖੱਬਾ ਚੈਨਲ', 'ਸੱਜਾ ਚੈਨਲ'],
    pl: ['Ścieżki stereo', 'Lewy kanał', 'Prawy kanał'],
    pt: ['Faixas estéreo', 'Canal esquerdo', 'Canal direito'],
    ro: ['Piste stereo', 'Canalul stâng', 'Canalul drept'],
    ru: ['Стереодорожки', 'Левый канал', 'Правый канал'],
    sk: ['Stereofónne stopy', 'Ľavý kanál', 'Pravý kanál'],
    sl: ['Stereo steze', 'Levi kanal', 'Desni kanal'],
    sv: ['Stereospår', 'Vänster kanal', 'Höger kanal'],
    ta: ['ஸ்டீரியோ தடங்கள்', 'இடது சேனல்', 'வலது சேனல்'],
    te: ['స్టీరియో ట్రాక్‌లు', 'ఎడమ ఛానల్', 'కుడి ఛానల్'],
    th: ['แทร็กสเตอริโอ', 'ช่องซ้าย', 'ช่องขวา'],
    tr: ['Stereo ses parçaları', 'Sol kanal', 'Sağ kanal'],
    uk: ['Стереодоріжки', 'Лівий канал', 'Правий канал'],
    ur: ['اسٹیریو ٹریکس', 'بایاں چینل', 'دایاں چینل'],
    vi: ['Rãnh âm thanh nổi', 'Kênh trái', 'Kênh phải'],
    zh: ['立体声音轨', '左声道', '右声道'],
    'zh-hant': ['立體聲音軌', '左聲道', '右聲道']
  };
  const pendingTranslations = new Map();
  const sourceTimeout = 25000;
  // Steps and failures go to the console with this prefix, so that a problem on someone
  // else's computer can be found from a copy of the console.
  const log = (...details) => console.info('[Bilingual Listening]', ...details);
  let preferences = globalThis.bilingualListeningDefaults;
  const ui = key => displayText(key, preferences);
  let preferencesReady = false;
  let page;
  let session;
  const mainRoutes = new WeakMap();
  // A select value for "whatever track the player plays": a video whose player lists no
  // audio tracks, or the default track of another video.
  const ANY = '*';
  const { parseVideoLink, searchResults, initialDataFromHtml } = globalThis.bilingualVideoLink;
  const mixer = globalThis.bilingualMix;

  function describe(track) {
    if (!track || typeof track !== 'object') return null;
    const data = [track, ...Object.values(track)].find(item =>
      typeof item?.id === 'string' && (item.name || item.displayName));
    const id = data?.id ?? track.getId?.() ?? track.id;
    if (typeof id !== 'string' || !id) return null;
    const language = id.split('.')[0];
    const name = data?.name ?? data?.displayName ?? track.getName?.();
    let localized;
    try { localized = languageName(language, languages, preferences.interfacePack); } catch {}
    const label = typeof name === 'string' ? name : name?.simpleText ?? name?.runs?.map(run => run.text).join('');
    const original = [track, data].some(item => item?.isOriginal === true || item?.audioIsOriginal === true ||
      item?.audioTrackType === 'AUDIO_TRACK_TYPE_ORIGINAL') ||
      /[(（]\s*(?:оригінал|оригинал|original|originale|originalton|oryginał|原声|原音|원본)\s*[)）]/iu.test(label ?? '');
    return { id, language, original, label: label || localized || id, track };
  }

  function tracks(player) {
    try {
      const list = player?.getAvailableAudioTracks?.() ?? [];
      return [...new Map(list.map(describe).filter(Boolean).map(track => [track.id, track])).values()];
    } catch {
      return [];
    }
  }

  function currentTrack(player) {
    const track = player?.getAudioTrack?.();
    return typeof track === 'string' ? track : describe(track)?.id;
  }

  function setTrack(player, id) {
    if (id === ANY) return true;
    const choice = tracks(player).find(track => track.id === id);
    if (!choice) return false;
    if (currentTrack(player) !== id) player.setAudioTrack(choice.track);
    return true;
  }

  function onTrack(player, id) {
    return id === ANY || currentTrack(player) === id;
  }

  function languageTag(value) {
    const tag = value.split('.')[0].replaceAll('_', '-').toLowerCase();
    if (/^zh-(tw|hk|mo)(-|$)/.test(tag)) return 'zh-hant';
    return /^zh-(cn|sg)(-|$)/.test(tag) ? 'zh-hans' : tag;
  }

  function translationFor(tag) {
    const pieces = tag.split('-');
    const offline = globalThis.bilingualTrackLabels || {};
    while (pieces.length) {
      const code = pieces.join('-');
      if (Object.hasOwn(translations, code)) return translations[code];
      if (Object.hasOwn(offline, code)) return offline[code];
      pieces.pop();
    }
    return null;
  }

  function requestTranslation(tag, panel) {
    if (!globalThis.Translator || !tag || tag.split('-')[0] === 'en' ||
        translationFor(tag)?.every(Boolean) || pendingTranslations.has(tag)) return;
    const targetLanguage = tag.split('-')[0];
    const task = (async () => {
      const options = { sourceLanguage: 'en', targetLanguage };
      if (await Translator.availability(options) === 'unavailable') return;
      const translator = await Translator.create(options);
      try {
        const existing = translationFor(tag);
        translations[tag] = await Promise.all(english.map((text,index) => existing?.[index] || translator.translate(text)));
      } finally {
        translator.destroy();
      }
    })();
    pendingTranslations.set(tag, task);
    void task.then(() => updateLabels(panel), () => pendingTranslations.delete(tag));
  }

  function bilingualLabel(node, title, tags, index) {
    const local = translationFor((preferences.locale || 'uk').toLowerCase())?.[index] || title;
    node.textContent = paired(local, title);
    const displayed = new Set([title, local]);
    for (const tag of tags) {
      const translated = translationFor(tag)?.[index];
      if (!translated || displayed.has(translated)) continue;
      displayed.add(translated);
      const localized = document.createElement('bdi');
      localized.lang = tag;
      localized.textContent = translated;
      node.append(' · ', localized);
    }
  }

  function updateLabels(panel, interactive = false) {
    panel.refreshLabels?.forEach(refresh => refresh());
    const tags = panel.selects.map(select => select.value === ANY ? '' : languageTag(select.value || ''));
    bilingualLabel(panel.heading, english[0], tags, 0);
    panel.channelLabels.forEach((node, index) => {
      const side = panel.swapped ? 1 - index : index;
      bilingualLabel(node, english[side + 1], tags, side + 1);
      panel.channelAdjustments?.[index].relabel();
    });
    if (interactive) for (const tag of tags) requestTranslation(tag, panel);
  }

  // Build complete phrases in each language before joining them.
  function phrase(format) {
    const locale = preferences.locale || 'uk';
    const render = (tag, pack) => format(key => interfaceText(key, tag, pack),
      side => translationFor(tag.toLowerCase())?.[side + 1] || english[side + 1]);
    return paired(render(locale, preferences.interfacePack), render('en'));
  }

  function channelVolume(panel, index, masterVolume) {
    return masterVolume * Number(panel.volumes[index].value) / 100;
  }

  function adjustment(format, icon, min, max, step, initial, suffix, change) {
    const row = document.createElement('div');
    row.className = 'volume';
    const symbol = document.createElement('span');
    symbol.textContent = icon;

    symbol.setAttribute('aria-hidden', 'true');
    const slider = document.createElement('input');
    Object.assign(slider, {type: 'range', min, max, step, value: initial});

    const value = document.createElement('output');
    function display(number) {
      const formatted = typeof suffix === 'function' ? suffix(number) : number + suffix;
      if (Number(slider.value) !== number) slider.value = number;
      if (value.textContent !== formatted) {
        value.textContent = formatted;
        slider.setAttribute('aria-valuetext', formatted);
      }
    }
    function apply() {
      const number = Number(slider.value);
      display(number);
      change?.(number);
    }
    slider.addEventListener('input', apply);
    const keys = [-1, 1].map(direction => {
      const key = document.createElement('button');
      key.type = 'button';
      key.textContent = direction < 0 ? '−' : '+';

      key.addEventListener('click', () => {
        if (direction < 0) slider.stepDown();
        else slider.stepUp();
        apply();
      });
      return key;
    });
    const prefix = document.createElement('div');
    prefix.className = 'adjustment-prefix';
    prefix.append(symbol);
    row.append(prefix, keys[0], slider, keys[1], value);
    display(initial);
    function relabel() {
      symbol.title = phrase(format);
      slider.setAttribute('aria-label', symbol.title);
      keys.forEach((key, i) => {
        key.title = phrase((t, channel) => t(i ? 'Збільшити · ' : 'Зменшити · ') + format(t, channel));
        key.setAttribute('aria-label', key.title);
      });
    }
    relabel();
    return {row, slider, display, prefix, symbol, relabel};
  }

  // Each slot owns its dismissal condition. A newer message replaces it.
  const dismissals = new WeakMap();
  function notice(slot, message, obsolete) {
    if (slot.textContent !== message) slot.textContent = message;
    if (obsolete) dismissals.set(slot, obsolete);
    else dismissals.delete(slot);
  }

  function briefNotice(slot, message) {
    const until = performance.now() + 8000;
    notice(slot, message, () => performance.now() >= until);
  }

  function refreshNotice(slot) {
    if (dismissals.get(slot)?.()) notice(slot, '');
  }

  function makePanel() {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'closed' });
    // YouTube's shortcuts see a key pressed in the panel as pressed on this host, not in a
    // slider or a text field: up and down would change the volume by 5 % (and cancel the
    // slider's own 1 % step), left and right would seek, letters would play or pause.
    // Keys pressed in the panel belong to the panel only.
    for (const type of ['keydown', 'keypress', 'keyup']) host.addEventListener(type, event => event.stopPropagation());
    const style = document.createElement('style');
    style.textContent = `
      :host{display:block;margin:12px 0;color:var(--yt-spec-text-primary,#0f0f0f);font:14px Roboto,Arial,sans-serif}
      section{border:1px solid var(--yt-spec-10-percent-layer,#ccc);border-radius:12px;padding:12px}
      header{display:grid;grid-template-columns:minmax(0,1fr) fit-content(38%) minmax(0,1fr);align-items:center;gap:8px;overflow-wrap:anywhere;font-weight:600;margin-bottom:10px}
      :host(.captions-only) section[data-expanded="true"] .controls > :not(.captions){display:none}
      .dual-lines{width:100%;box-sizing:border-box;margin-bottom:10px;padding:6px 0;background:var(--yt-spec-10-percent-layer,#eee);border-radius:8px;text-align:center}
      .subtitle-row{width:100%;min-height:1.5em;overflow-wrap:anywhere;font-size:18px;line-height:1.5}
      .dual-lines{padding:0;overflow:hidden}
      .subtitle-row{box-sizing:border-box;padding:3px 8px}
      .subtitle-row:first-child{color:#000;background:#ffcccc}
      .subtitle-row:nth-child(2){color:#ffeb3b;background:#153d89}
      .subtitle-row span{white-space:pre-line;font-weight:600}
      header :is(.brand,.uk-cc){font:inherit;background:#153d89;color:#ffeb3b}
      header .brand{font-size:20px}
      header .uk-cc[aria-pressed="false"]{background:#fff;color:#000}
      header .uk-cc{justify-self:center;min-width:0;max-width:100%}
      header :is(.brand,.uk-cc)[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #ffeb3b}
      .swap[aria-pressed="true"]{background:#176139;color:white}
      .pick{display:flex;gap:3px}
      .pick button{font:600 12px/1 system-ui;min-height:24px;min-width:26px;padding:2px 5px}
      .pick button[aria-pressed="true"]{background:#176139;color:white}
      section[data-expanded="false"]>:not(header):not(.controls),
      section[data-expanded="false"] header>:not(.brand),
      section[data-expanded="false"] .controls>:not(.playback){display:none}
      section[data-expanded="false"] header{display:flex;justify-content:flex-end;margin:0 0 6px}
      section[data-expanded="false"]{border:0;padding:0}
      .brand{grid-column:3;justify-self:end;max-width:100%;min-width:0;text-align:right}
      :host{container-type:inline-size}
      .language-pair,.playback{flex:1 0 100%;display:grid;grid-template-columns:minmax(0,1fr) 40px minmax(0,1fr);gap:8px;align-items:end}
      .language-pair .swap{align-self:start;width:40px;font-size:18px}
      .playback>:last-child{grid-column:3}
      .channel select{width:100%}
      .channel{display:grid;gap:7px;min-width:0}
      .volume{display:grid;grid-template-columns:58px 26px minmax(0,1fr) 26px 5ch;align-items:center;gap:4px;min-width:0}
      .adjustment-prefix{display:flex;align-items:center;justify-content:flex-end;gap:3px;min-height:30px}
      .speed-preset{-webkit-user-select:none;user-select:none}
      .volume .speed-preset:active{background:#b91c1c;color:#fff}
      .volume button{min-height:26px;min-width:26px;padding:0 3px}
      .volume input{width:100%;min-width:0;margin:0}
      .volume output{text-align:end;font-variant-numeric:tabular-nums}
      .playback .adjustment-prefix span{position:relative;flex:0 0 28px;height:28px;color:#086bbb}
      .speed .adjustment-prefix{justify-content:space-between}
      .speed .adjustment-prefix span{background:linear-gradient(currentColor,currentColor) center 1px/8px 3px no-repeat}
      .speed .adjustment-prefix span::before{content:"";position:absolute;inset:4px 3px 1px;border:2px solid currentColor;border-radius:50%}
      .speed .adjustment-prefix span::after{content:"";position:absolute;left:13px;top:8px;width:2px;height:8px;background:currentColor;transform-origin:bottom;transform:rotate(38deg)}
      .volume .speaker-toggle{display:flex;align-items:center;justify-content:center;position:relative;width:30px;height:30px;padding:0;border:0;background:transparent}
      .speaker-toggle[aria-pressed="true"]::after{content:"";position:absolute;width:28px;height:3px;background:#c32e39;transform:rotate(-45deg);border-radius:2px}
      .master-volume .adjustment-prefix span::before{content:"";position:absolute;inset:4px 11px 4px 1px;background:currentColor;clip-path:polygon(0 30%,35% 30%,100% 0,100% 100%,35% 70%,0 70%)}
      .master-volume .adjustment-prefix span::after{content:"";position:absolute;inset:3px 2px 3px 11px;border-right:5px double currentColor;border-radius:50%}
      @media(prefers-color-scheme:dark){.playback .adjustment-prefix span{color:#72c4ff}}
      /* Touch screens (Firefox for Android): finger-sized controls. */
      @media(pointer:coarse){
        section :is(select,button){min-height:44px}
        .pick button,.volume button{min-height:40px;min-width:40px;font-size:16px}
        .volume{grid-template-columns:44px 40px minmax(0,1fr) 40px 5ch}
        .playback .volume{grid-template-columns:72px 40px minmax(0,1fr) 40px 5ch}
        .volume input{height:32px}
        .controls{gap:8px}
        .controls>button{flex:1 1 calc(50% - 8px)}
      }
      @container(max-width:620px){
        .language-pair,.playback{grid-template-columns:minmax(0,1fr)}
        .playback>:last-child{grid-column:1}
      }
      .controls{display:flex;align-items:end;gap:10px;flex-wrap:wrap}
      label{display:grid;gap:5px}
      select,button{box-sizing:border-box;min-height:34px;border:1px solid var(--yt-spec-10-percent-layer,#888);
        border-radius:7px;padding:4px 8px;background:var(--yt-spec-base-background,#fff);color:inherit;font:inherit}
      button{cursor:pointer;user-select:none;-webkit-user-select:none}button:disabled,select:disabled{opacity:.6;cursor:default}
      p{margin:8px 0 0;color:var(--yt-spec-text-secondary,#555)} p:empty{display:none}
      .other{flex:1 0 100%;display:grid;gap:7px}
      .other [hidden]{display:none!important}
      .other-pick{display:flex;gap:6px;align-items:center}
      .other-pick input{flex:1;min-width:0;box-sizing:border-box;min-height:34px;border:1px solid var(--yt-spec-10-percent-layer,#888);
        border-radius:7px;padding:4px 8px;background:var(--yt-spec-base-background,#fff);color:inherit;font:inherit}
      .other-title{overflow-wrap:anywhere;color:var(--yt-spec-text-secondary,#555)}
      .other-offset,.other-speed{grid-template-columns:58px 26px minmax(0,1fr) 26px 7ch}
      .search-results{display:grid;gap:4px;max-height:360px;overflow:auto}
      .search-results button{display:grid;grid-template-columns:96px minmax(0,1fr);gap:8px;align-items:center;text-align:start;padding:4px}
      .search-results img{width:96px;height:54px;object-fit:cover;border-radius:4px;background:#0002}
      .search-results small{display:block;color:var(--yt-spec-text-secondary,#555)}
      .transport{flex:1 0 100%;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
      .transport [aria-pressed="true"],.mixer [aria-pressed="true"]{background:#176139;color:white}
      .transport output{font-variant-numeric:tabular-nums;color:var(--yt-spec-text-secondary,#555)}
      .mixer{flex:1 0 100%}
      .mixer summary{cursor:pointer;font-weight:600;padding:4px 0}
      .mixer-body{display:grid;gap:8px;padding-top:6px}
      .mixer-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
      .mixer .volume{grid-template-columns:auto 26px minmax(0,1fr) 26px 5ch}
      .mixer .track-name{font-size:12px;color:var(--yt-spec-text-secondary,#555);overflow-wrap:anywhere}
      .meters{display:grid;grid-template-columns:auto minmax(0,1fr) auto minmax(0,1fr);gap:6px;align-items:center}
      .meters meter{width:100%}
      @media(pointer:coarse){.other-pick input{min-height:44px}.mixer .volume{grid-template-columns:auto 40px minmax(0,1fr) 40px 5ch}.other-offset,.other-speed{grid-template-columns:44px 40px minmax(0,1fr) 40px 7ch}}
    `;
    const section = document.createElement('section');
    section.setAttribute('aria-label', ui('Стереодоріжки YouTube'));
    const header = document.createElement('header');
    const heading = document.createElement('span');
    heading.textContent = english[0];
    const brand = document.createElement('button');
    brand.type = 'button';
    brand.disabled = !preferencesReady;
    brand.setAttribute('aria-pressed', String(preferences.panelEnabled));
    section.setAttribute('data-expanded', String(preferences.panelEnabled));
    brand.className = 'brand';
    brand.lang = preferences.locale || 'en';
    brand.textContent = ui('Bilingual Listening');
    const controls = document.createElement('div');
    controls.className = 'controls';
    const volumes = [];
    const channelAdjustments = [];
    const refreshLabels = [];
    let panel;
    const inputs = [0, 0];
    const channelLabels = [];
    const channelBlocks = [];
    const edButtons = [];
    const modes = [preferences.firstListMode, preferences.secondListMode];
    const selects = english.slice(1).map((name, index) => {
      const channel = document.createElement('div');
      channel.className = 'channel';
      const label = document.createElement('label');
      const channelLabel = document.createElement('span');
      channelLabel.textContent = name;
      channelLabels.push(channelLabel);
      const select = document.createElement('select');
      select.disabled = true;
      label.append(channelLabel, select);
      const volume = adjustment((t, channel) => channel(panel?.swapped ? 1 - index : index) + ' 🔉', '🔉', 0, 100, 1, 100, '%');
      channelAdjustments.push(volume);
      volumes.push(volume.slider);
      const pick = document.createElement('div');
      pick.className = 'pick';
      pick.setAttribute('role', 'group');
      const sides = [0, 1, 'stereo'];
      const buttons = ['L', 'R', 'LR'].map((letter, n) => {
        const side = sides[n];
        const key = document.createElement('button');
        key.type = 'button';
        key.textContent = letter;
        key.setAttribute('aria-pressed', String(side === inputs[index]));
        key.addEventListener('click', () => {
          if (inputs[index] === side) return;
          inputs[index] = side;
          buttons.forEach((item, i) => item.setAttribute('aria-pressed', String(inputs[index] === sides[i])));
          if (session) routeInput(session, session.channels[index], inputs[index]);
        });
        return key;
      });
      const ed = document.createElement('button');
      ed.type = 'button';
      ed.textContent = 'Ed';
      ed.setAttribute('aria-pressed', String(modes[index]));
      edButtons.push(ed);
      ed.addEventListener('click', () => {
        modes[index] = !modes[index];
        ed.setAttribute('aria-pressed', String(modes[index]));
        delete select.dataset.userSelected;
        applyPriorities(panel, [index]);
      });
      refreshLabels.push(() => {
        const side = panel?.swapped ? 1 - index : index;
        pick.setAttribute('aria-label', phrase((t, channel) => channel(side) + t(' — канал вихідної аудіодоріжки')));
        ed.title = phrase((t, channel) => t('Список пріоритетів · ') + channel(side));
        ed.setAttribute('aria-label', ed.title);
        buttons.forEach((key, source) => {
          key.title = source === 2 ? phrase(t => t('Обидва канали доріжки (стерео)'))
            : phrase(t => t(source === 0 ? 'Лівий' : 'Правий') + t(' канал цієї аудіодоріжки'));
          key.setAttribute('aria-label', key.title);
        });
      });
      pick.append(ed, ...buttons);
      channel.append(label, pick, volume.row);
      channelBlocks.push(channel);
      return select;
    });
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = ui('Увімкнути стерео');
    button.disabled = true;
    const mute = document.createElement('button');
    mute.type = 'button';
    mute.textContent = ui('Вимкнути звук');
    mute.hidden = true;
    const showPlayer = document.createElement('button');
    showPlayer.type = 'button';
    showPlayer.hidden = true;
    showPlayer.textContent = ui('Показати другий програвач');
    showPlayer.addEventListener('click', () => {
      if (session?.frame) setFrameVisible(session, !session.frameVisible);
    });
    const captions = document.createElement('button');
    captions.type = 'button';
    captions.className = 'captions';
    captions.disabled = true;
    captions.addEventListener('click', () => {
      const player = document.querySelector('#movie_player');
      const native = refreshCaptions(captions, player);
      if (native) native.click();
      refreshCaptions(captions, player);
    });
    const dual = document.createElement('button');
    dual.type = 'button';
    dual.className = 'captions';
    dual.textContent = ui('Двомовні субтитри');
    dual.setAttribute('aria-pressed', 'true');
    const subtitles = document.createElement('div');
    subtitles.className = 'dual-lines';
    subtitles.hidden = false;
    const rows = [0, 1].map(() => {
      const row = document.createElement('div');
      row.className = 'subtitle-row';
      const line = document.createElement('span');
      line.dir = 'auto';
      row.append(line);
      subtitles.append(row);
      return { line };
    });
    dual.addEventListener('click', () => {
      subtitles.hidden = !subtitles.hidden;
      dual.setAttribute('aria-pressed', String(!subtitles.hidden));
      panel.captionRequest?.abort();
      clearLiveCaptions(panel);
      panel.captionKey = '';
      renderSubtitles(panel, document.querySelector('#movie_player'));
    });
    const swap = document.createElement('button');
    swap.type = 'button';
    swap.className = 'swap';
    swap.textContent = '⇄';
    swap.title = ui('Обміняти канали');
    swap.setAttribute('aria-label', swap.title);
    swap.setAttribute('aria-pressed', 'false');
    swap.addEventListener('click', () => {
      panel.swapped = !panel.swapped;
      swap.setAttribute('aria-pressed', String(panel.swapped));
      if (session) applyMix(session);
      updateLabels(panel);
    });
    const pair = document.createElement('div');
    pair.className = 'language-pair';
    pair.append(channelBlocks[0], swap, channelBlocks[1]);
    // The second track can come from another YouTube video: a pasted link, with an
    // offset between the two videos (the link's time code to start with).
    const other = document.createElement('div');
    other.className = 'other captions';
    const otherLabel = document.createElement('label');
    const otherCaption = document.createElement('span');
    otherCaption.textContent = ui('Друга доріжка з іншого відео YouTube');
    const otherPick = document.createElement('div');
    otherPick.className = 'other-pick';
    const otherInput = document.createElement('input');
    Object.assign(otherInput, {type: 'url', className: 'other-video', placeholder: ui('Посилання на відео YouTube'),
      autocomplete: 'off', spellcheck: false});
    otherInput.setAttribute('aria-label', otherCaption.textContent);
    const otherApply = document.createElement('button');
    otherApply.type = 'button';
    otherApply.className = 'other-video-apply';
    otherApply.textContent = ui('Вибрати');
    const otherClear = document.createElement('button');
    otherClear.type = 'button';
    otherClear.className = 'other-video-clear';
    otherClear.textContent = '✕';
    otherClear.title = ui('Прибрати інше відео');
    otherClear.setAttribute('aria-label', otherClear.title);
    otherClear.hidden = true;
    const otherSearch = document.createElement('button');
    otherSearch.type = 'button';
    otherSearch.className = 'other-video-search';
    otherSearch.textContent = '🔍';
    otherSearch.title = ui('Шукати на YouTube');
    otherSearch.setAttribute('aria-label', otherSearch.title);
    const results = document.createElement('div');
    results.className = 'search-results';
    results.setAttribute('role', 'list');
    results.hidden = true;
    otherPick.append(otherInput, otherApply, otherSearch, otherClear);
    let searchRequest;
    async function searchOther() {
      searchRequest?.abort();
      const controller = new AbortController();
      searchRequest = controller;
      let query = otherInput.value.trim();
      if (!query || parseVideoLink(query)) {
        // Without words to look for, look for this video's title (e.g. another dub of it).
        const data = document.querySelector('#movie_player')?.getVideoData?.();
        query = data?.title || document.title.replace(/ - YouTube$/, '');
      }
      results.hidden = false;
      results.replaceChildren(Object.assign(document.createElement('p'), {textContent: ui('Шукаємо…')}));
      let list;
      try {
        list = (await searchYouTube(query, controller.signal)).filter(item => item.id !== page?.id);
      } catch {
        if (controller.signal.aborted) return;
        list = null;
      }
      if (searchRequest !== controller) return;
      if (!list?.length) {
        results.replaceChildren(Object.assign(document.createElement('p'),
          {textContent: list ? ui('Нічого не знайдено.') : ui('Пошук не вдався.')}));
        return;
      }
      results.replaceChildren(...list.map(item => {
        const choice = document.createElement('button');
        choice.type = 'button';
        choice.dataset.id = item.id;
        choice.setAttribute('role', 'listitem');
        const picture = document.createElement('img');
        picture.alt = '';
        picture.loading = 'lazy';
        picture.referrerPolicy = 'no-referrer';
        if (item.thumbnail) picture.src = item.thumbnail;
        const words = document.createElement('span');
        const title = document.createElement('bdi');
        title.textContent = item.title;
        const details = document.createElement('small');
        details.textContent = [item.channel, item.length].filter(Boolean).join(' · ');
        words.append(title, details);
        choice.append(picture, words);
        choice.addEventListener('click', () => {
          otherInput.value = 'https://youtu.be/' + item.id;
          results.hidden = true;
          results.replaceChildren();
          notice(panel.status, '');
          setExternal(panel, { id: item.id, start: 0 });
        });
        return choice;
      }));
    }
    otherSearch.addEventListener('click', () => { void searchOther(); });
    otherLabel.append(otherCaption);
    const otherTitle = document.createElement('span');
    otherTitle.className = 'other-title';
    otherTitle.hidden = true;
    const offset = adjustment(t => t('Зсув іншого відео, с'), '⏱', -120, 120, 0.5, 0, 's', value => {
      if (panel.external) panel.external.offset = value;
    });
    offset.row.classList.add('other-offset');
    offset.row.hidden = true;
    const otherSpeed = adjustment(t => t('Власна швидкість іншого відео'), '×', 0.5, 2, 0.001, 1, 'x', value => {
      if (panel.external) panel.external.speed = value;
    });
    otherSpeed.row.classList.add('other-speed');
    otherSpeed.row.hidden = true;
    other.append(otherLabel, otherPick, results, otherTitle, offset.row, otherSpeed.row);
    function chooseOther() {
      const link = parseVideoLink(otherInput.value);
      if (!link) {
        briefNotice(panel.status, ui('Це не посилання на відео YouTube.'));
        return;
      }
      notice(panel.status, '');
      setExternal(panel, link);
    }
    otherApply.addEventListener('click', chooseOther);
    otherInput.addEventListener('keydown', event => {
      if (event.key === 'Enter') chooseOther();
    });
    otherClear.addEventListener('click', () => {
      otherInput.value = '';
      setExternal(panel, null);
    });
    function showExternal() {
      const external = panel.external;
      otherClear.hidden = offset.row.hidden = otherSpeed.row.hidden = !external;
      otherTitle.hidden = !external;
      // Priority lists choose among this video's tracks only.
      edButtons[1].hidden = Boolean(external);
      otherTitle.textContent = external ? '▶ ' + (panel.externalTitle || external.id) : '';
      if (!external) return;
      const reach = Math.max(120, Math.ceil(Math.abs(external.offset)));
      offset.slider.min = -reach;
      offset.slider.max = reach;
      offset.display(external.offset);
      otherSpeed.display(external.speed ?? 1);
    }
    const ukButton = document.createElement('button');
    ukButton.type = 'button';
    ukButton.hidden = true;
    ukButton.className = 'captions uk-cc';
    ukButton.textContent = captionTitle(preferences);
    ukButton.title = captionTitle(preferences);
    ukButton.setAttribute('aria-pressed', String(preferences.ukrainianSubtitles));
    ukButton.addEventListener('click', () => {
      panel.ukrainianSubtitles = !panel.ukrainianSubtitles;
      ukButton.setAttribute('aria-pressed', String(panel.ukrainianSubtitles));
      if (panel.ukrainianSubtitles) {
        subtitles.hidden = false;
        dual.setAttribute('aria-pressed', 'true');
      }
      renderSubtitles(panel, document.querySelector('#movie_player'));
    });
    const mp3 = document.createElement('button');
    mp3.type = 'button';
    mp3.id = 'bl-export-mp3';
    mp3.className = 'captions';
    mp3.textContent = ui('MP3 із субтитрами');
    host.setAttribute('data-bl-panel', '');
    const mp3Status = document.createElement('p');
    mp3Status.id = 'bl-mp3-status';
    mp3Status.setAttribute('role', 'status');
    // Subtitles for both lines: reuse what the panel loaded, otherwise ask YouTube.
    // Cues the panel already has for a row: a subtitle file or a file the player fetched.
    const panelCues = row => row.fileCues?.length ? row.fileCues : row.cues?.length ? row.cues : null;
    async function fetchMp3Captions(player, signal) {
      const ready = rows.map(panelCues);
      if (ready.every(cues => cues?.length)) return ready;
      // Subtitle files the YouTube players already requested (they carry YouTube's access tokens).
      const entries = performance.getEntriesByType('resource');
      for (const frame of [session?.frame, panel.subtitleFrame]) {
        try {
          if (frame?.contentWindow) entries.push(...frame.contentWindow.performance.getEntriesByType('resource'));
        } catch { /* A frame from another origin has no readable entries. */ }
      }
      const response = [player.getPlayerResponse?.(), window.ytInitialPlayerResponse]
        .find(item => item?.videoDetails?.videoId === page.id && item.captions?.playerCaptionsTracklistRenderer);
      const catalog = response?.captions.playerCaptionsTracklistRenderer;
      const tags = panel.captionTags ||
        subtitleLanguages(selects.map(select => select.value), panel.availableAudio || [], panel.ukrainianSubtitles, modes);
      const download = url => fetch(url, { signal }).then(result => {
        if (!result.ok) throw new Error();
        return result.text();
      }).then(parseCaptionFile).then(cues => {
        if (!cues.length) throw new Error();
        return cues;
      });
      return Promise.all(tags.map(async (tag, index) => {
        if (ready[index]?.length) return ready[index];
        if (tag === 'und') return [];
        for (const url of playerFileCandidates(entries, location.origin, page.id, tag)) {
          try { return await download(url); } catch { /* Try the next file. */ }
        }
        const plan = catalog && captionPlan(catalog, tag);
        if (!plan) return [];
        try { return (await loadCaptionPlan(plan, download, signal)) || []; } catch { return []; }
      }));
    }
    mp3.addEventListener('click', async () => {
      if (panel.pendingSave) { void panel.pendingSave(); return; }
      // Open the folder dialog now, while the click still counts as a user action.
      if (panel.stopMp3) {
        let folder = null;
        try { folder = globalThis.bilingualMp3Export?.pickFolder?.() || null; } catch {}
        folder?.catch(() => {});
        panel.stopMp3(folder);
        return;
      }
      const player = document.querySelector('#movie_player');
      const video = player?.querySelector('video.html5-main-video');
      if (!video || isAd(player)) {
        notice(mp3Status, ui('Дочекайтеся початку відео.'), () => {
          const current = document.querySelector('#movie_player');
          return current?.querySelector('video.html5-main-video') && !isAd(current);
        });
        return;
      }
      const data = player.getVideoData?.() || {};
      const meta = { title: data.title || document.title.replace(/ - YouTube$/, ''), author: data.author || '', id: page.id };
      const exporter = globalThis.bilingualMp3Export;
      const controller = new AbortController();
      panel.exportRequest = controller;
      let fetched = [[], []];
      void fetchMp3Captions(player, controller.signal).then(cues => { fetched = cues; }, () => {});
      // When YouTube subtitle files cannot be read, keep what the panel shows during recording.
      const live = [[], []];
      const mp3Captions = () => rows.map((row, index) =>
        panelCues(row) || (fetched[index]?.length ? fetched[index] : Object.assign([...live[index]], { live: true })));
      // Record the mix that is playing now.
      if (session && !session.active) {
        notice(mp3Status, ui('Дочекайтеся підключення стерео.'), () => !session || session.active);
        return;
      }
      let timer;
      try {
        const placeholders = new Set(['Завантаження…', 'Завантажуємо субтитри YouTube…',
          'YouTube поки не надав субтитри цією мовою.'].map(key => ui(key)));
        const sampleLive = () => {
          if (video.paused || video.seeking) return;
          const now = Math.round(video.currentTime * 1000);
          rows.forEach((row, index) => {
            const text = row.line.textContent.trim();
            const log = live[index];
            const last = log.at(-1);
            if (last && last.open) {
              if (last.text === text && now >= last.start && now - last.end < 1000) { last.end = now + 100; return; }
              last.open = false;
            }
            if (text && !placeholders.has(text)) log.push({ start: now, end: now + 100, text, open: true });
          });
        };
        const ab = panel.ab;
        const abOnly = ab.mp3 && Number.isFinite(ab.a) && Number.isFinite(ab.b) && ab.b > ab.a;
        if (abOnly) seekMain(player, video, ab.a);
        mp3.disabled = true;
        let recorder;
        try {
          const fileList = files => files.join(', ');
          recorder = await exporter.record({ video, session, meta, captions: mp3Captions,
            hooks: {
              saving: files => { mp3Status.textContent = ui('Зберігаються файли:') + ' ' + fileList(files); },
              // One question for both files.
              confirmOverwrite: files => window.confirm(ui('Ці файли вже існують. Перезаписати?') + '\n\n' + files.join('\n'))
            },
            finished: (success, seconds, saved) => {
          panel.stopMp3 = null;
          panel.abRecording = false;
          clearInterval(timer);
          mp3.textContent = ui('MP3 із субтитрами');
          if (!success) { briefNotice(mp3Status, ui('Запис не містить звуку.')); return; }
          const show = saved => {
            if (saved?.pending) {
              // The folder dialog needs a click: keep the recording until the user chooses a folder.
              panel.pendingSave = async () => {
                panel.pendingSave = null;
                try { show(await saved.pending()); }
                catch (error) { briefNotice(mp3Status, error.message); }
              };
              mp3.textContent = ui('Зберегти MP3');
              notice(mp3Status, ui('Запис готовий. Натисніть «Зберегти MP3» і виберіть папку.'), () => !panel.pendingSave);
              return;
            }
            mp3.textContent = ui('MP3 із субтитрами');
            const done = saved?.rows ? ui('MP3 готовий.') : ui('MP3 готовий. Субтитрів немає.');
            const until = performance.now() + 20000;
            notice(mp3Status, done + (saved?.files?.length ? ' ' + ui('Збережено:') + ' ' + fileList(saved.files) : ''),
              () => performance.now() >= until);
          };
          show(saved);
          } });
        } finally {
          mp3.disabled = false;
        }
        panel.stopMp3 = recorder.stop;
        panel.abRecording = abOnly;
        mp3.textContent = ui('Зберегти MP3');
        const describe = () => {
          const total = Math.round(recorder.seconds);
          mp3Status.textContent = ui('Записуємо MP3 під час відтворення. Натисніть ще раз, щоб зберегти.') +
            ' ' + Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
        };
        let ticks = 0;
        timer = setInterval(() => {
          if (panel.stopMp3 !== recorder.stop) return;
          sampleLive();
          if (++ticks % 10 === 0) describe();
        }, 100);
        describe();
        if (video.paused) void video.play().catch(() => {});
      } catch (error) {
        briefNotice(mp3Status, error.message === 'no-audio' ? ui('Програвач ще не надав звук.') : error.message);
      }
    });
    const globals = document.createElement('div');
    globals.className = 'playback captions';
    const speed = adjustment(t => t('Швидкість відтворення'), '', 0.25, 4, 0.05, 1, 'x', rate => {
      const player = document.querySelector('#movie_player');
      const video = player?.querySelector('video.html5-main-video');
      if (video) {
        setSpeed(player, video, rate);
        panel.speedInitialized = true;
      }
    });
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'speed-preset';
    const seriesWindowMs = 900;
    let lastClick = -Infinity;
    let resetTimer;
    let nextRate = 1;
    function labelNextRate() {
      reset.textContent = nextRate + 'x';
      reset.title = phrase(t => t('Встановити швидкість ') + reset.textContent);
      reset.setAttribute('aria-label', reset.title);
    }
    labelNextRate();
    reset.addEventListener('click', event => {
      clearTimeout(resetTimer);
      if (event.timeStamp - lastClick > seriesWindowMs) nextRate = 1;
      lastClick = event.timeStamp;
      speed.slider.value = nextRate;
      speed.slider.dispatchEvent(new Event('input'));
      nextRate = nextRate === 4 ? 1 : nextRate + 1;
      labelNextRate();
      resetTimer = setTimeout(() => {
        nextRate = 1;
        labelNextRate();
      }, seriesWindowMs + 1);
    });
    speed.row.className += ' speed';
    speed.prefix.prepend(reset);
    const master = adjustment(t => t('Загальна гучність'), '', 0, 100, 1, 100, '%', level => {
      const player = document.querySelector('#movie_player');
      const video = player?.querySelector('video.html5-main-video');
      if (!video) return;
      // YouTube's unMute() raises a volume below 5 % to 5 %, even when the player is not
      // muted: unmute only when muted, and set the volume after it.
      if (level > 0) {
        if (playerMuted(player, video)) player.unMute?.();
        video.muted = false;
      }
      if (player.setVolume) player.setVolume(level);
      else video.volume = level / 100;
    });
    master.row.className += ' master-volume';
    const speaker = document.createElement('button');
    speaker.type = 'button';
    speaker.className = 'speaker-toggle';
    speaker.setAttribute('aria-label', ui('Вимкнення загального звуку'));
    speaker.append(master.symbol);
    master.prefix.append(speaker);
    function displayMute(muted) {
      const label = muted ? ui('Увімкнути звук') : ui('Вимкнути звук');
      if (speaker.title === label) return;
      speaker.title = label;
      speaker.setAttribute('aria-pressed', String(muted));
      speaker.setAttribute('aria-label', label);
      mute.setAttribute('aria-pressed', String(muted));
      mute.textContent = label;
    }
    displayMute(false);
    globals.append(master.row, speed.row);
    const adHint = document.createElement('p');
    adHint.setAttribute('role', 'status');
    const tools = dualTools(panel_ => panel_, () => panel);
    controls.append(pair, other, tools.transport, tools.mixer, globals, button, mute, showPlayer, captions, dual, mp3);
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    header.append(heading, ukButton, brand);
    section.append(subtitles, header, controls, status, mp3Status, adHint);
    root.append(style, section);
    function toggleMute() {
      const player = document.querySelector('#movie_player');
      const video = player?.querySelector('video.html5-main-video');
      if (!video) return;
      const muted = !playerMuted(player, video);
      if (muted) player.mute?.();
      else {
        // unMute() raises a volume below 5 % to 5 %: set the volume again after it.
        const level = masterVolume(player, video) || panel.lastAudibleLevel || 1;
        player.unMute?.();
        if (player.setVolume) player.setVolume(level * 100);
        else video.volume = level;
      }
      video.muted = muted;
      if (session) session.volumeChanged();
      displayMute(muted);
    }
    speaker.addEventListener('click', toggleMute);
    mute.addEventListener('click', toggleMute);
    refreshLabels.push(labelNextRate, speed.relabel, master.relabel);
    panel = { refreshLabels, channelAdjustments, host, section, speaker, displayMute, brand, enabled: preferences.panelEnabled, speed, master, adHint, ukButton, ukrainianSubtitles: preferences.ukrainianSubtitles, swapped: false, external: null, showExternal, mix: mixer.defaults(), ab: { a: null, b: null, loop: false, mp3: false },
      tools, mp3Button: mp3, modes, edButtons, heading, channelLabels, selects, volumes, inputs, button, mute, showPlayer, captions, subtitles, rows, status, signature: '' };
    brand.addEventListener('click', () => {
      if (!preferencesReady || page?.panel !== panel) return;
      const enabled = !panel.enabled;
      page.panelChoice = enabled;
      preferences = {...preferences, panelEnabled: enabled};
      setPanelEnabled(panel, enabled);
      if (enabled) {
        page.startOnOpen = true;
        update();
      }
    });
    button.addEventListener('click', () => {
      page.stereoAttempted = true;
      updateLabels(panel, true);
      if (session) {
        const {mainVideo, startupHold} = session;
        stop();
        if (startupHold && mainVideo.paused && !mainVideo.ended) {
          void mainVideo.play().catch(() => {});
        }
      } else start(selects.map(select => select.value));
    });
    refreshLabels.push(offset.relabel, otherSpeed.relabel, ...tools.relabel);
    for (const select of selects) select.addEventListener('change', () => {
      notice(panel.status, '');
      select.dataset.userSelected = 'true';
      updateLabels(panel, true);
      if (session) {
        const selected = selects.map(input => input.value);
        stop();
        start(selected);
      }
    });
    updateLabels(panel);
    return panel;
  }

  function setPanelEnabled(panel, enabled) {
    panel.brand.disabled = !preferencesReady;
    if (panel.enabled === enabled) return;
    panel.enabled = enabled;
    panel.host.hidden = false;
    panel.brand.setAttribute('aria-pressed', String(enabled));
    panel.section.setAttribute('data-expanded', String(enabled));
    page.stereoAttempted = false;
    page.startOnOpen = false;
    if (enabled) return;
    const held = session?.startupHold && session.mainVideo;
    stop();
    panel.exportRequest?.abort();
    panel.stopMp3?.();
    panel.captionRequest?.abort();
    panel.captionKey = '';
    clearLiveCaptions(panel);
    if (held && held.paused && !held.ended) void held.play().catch(() => {});
  }

  function seekMain(player, video, time) {
    const end = Number.isFinite(video.duration) && video.duration > 0 ? video.duration - 0.1 : Infinity;
    const target = Math.max(0, Math.min(end, time));
    if (typeof player?.seekTo === 'function') {
      try { player.seekTo(target, true); return; } catch { /* Use the element. */ }
    }
    video.currentTime = target;
  }

  function mainMedia() {
    const player = document.querySelector('#movie_player');
    return { player, video: player?.querySelector('video.html5-main-video') };
  }

  // YouTube's own search, as the page itself asks it; the results page as a fallback.
  async function searchYouTube(query, signal) {
    const config = window.ytcfg;
    const get = key => {
      try { return config?.get?.(key) ?? config?.data_?.[key]; } catch { return undefined; }
    };
    const mobile = location.hostname === 'm.youtube.com';
    const context = get('INNERTUBE_CONTEXT') ?? { client: { clientName: mobile ? 'MWEB' : 'WEB',
      clientVersion: get('INNERTUBE_CLIENT_VERSION') ?? '2.20251201.00.00', hl: (preferences.locale || 'en').split('-')[0] } };
    try {
      const url = new URL('/youtubei/v1/search', location.origin);
      url.searchParams.set('prettyPrint', 'false');
      const key = get('INNERTUBE_API_KEY');
      if (typeof key === 'string' && key) url.searchParams.set('key', key);
      const answer = await fetch(url, { method: 'POST', credentials: 'same-origin', signal,
        headers: { 'content-type': 'application/json' }, body: JSON.stringify({ context, query, params: 'EgIQAQ==' }) });
      if (answer.ok) {
        const list = searchResults(await answer.json());
        if (list.length) return list;
      }
    } catch (error) {
      if (signal.aborted) throw error;
    }
    const page = await fetch('/results?search_query=' + encodeURIComponent(query), { credentials: 'same-origin', signal });
    if (!page.ok) throw new Error('search ' + page.status);
    return searchResults(initialDataFromHtml(await page.text()));
  }

  // The Dual Listening player's tools for the YouTube video: skip buttons, A–B repeat
  // and MP3 of A–B only (transport), and the mixer.
  function dualTools(_, current) {
    const button = (text, className, title) => {
      const key = document.createElement('button');
      key.type = 'button';
      key.textContent = text;
      if (className) key.className = className;
      if (title) {
        key.title = ui(title);
        key.setAttribute('aria-label', key.title);
      }
      return key;
    };
    const toggle = (key, on) => key.setAttribute('aria-pressed', String(Boolean(on)));
    const transport = document.createElement('div');
    transport.className = 'transport captions';
    const skips = [[-30, '−30 с', 'Назад 30 с'], [-5, '−5 с', 'Назад 5 с'], [5, '+5 с', 'Вперед 5 с'], [30, '+30 с', 'Вперед 30 с']]
      .map(([seconds, text, title]) => {
        const key = button(text.replace('с', 's'), '', title);
        key.dataset.skip = String(seconds);
        key.addEventListener('click', () => {
          const { player, video } = mainMedia();
          if (video) seekMain(player, video, video.currentTime + seconds);
        });
        return key;
      });
    const markA = button('A', 'mark-a', 'Точка A');
    const markB = button('B', 'mark-b', 'Точка B');
    const clearAB = button('A–B ✕', 'clear-ab', 'Скинути A–B');
    const loop = button('🔁', 'loop', 'Повтор');
    const mp3AB = button('MP3 A–B', 'mp3-ab', 'MP3 лише A–B');
    const info = document.createElement('output');
    info.className = 'ab-info';
    function showAB() {
      const { ab } = current();
      const parts = [];
      if (Number.isFinite(ab.a)) parts.push('A ' + mixer.formatTime(ab.a));
      if (Number.isFinite(ab.b)) parts.push('B ' + mixer.formatTime(ab.b));
      info.textContent = parts.join(' – ');
      toggle(loop, ab.loop);
      toggle(mp3AB, ab.mp3);
      toggle(markA, Number.isFinite(ab.a));
      toggle(markB, Number.isFinite(ab.b));
    }
    markA.addEventListener('click', () => {
      const { ab, status } = current();
      const { video } = mainMedia();
      if (!video) return;
      ab.a = video.currentTime;
      if (Number.isFinite(ab.b) && ab.b <= ab.a) ab.b = null;
      notice(status, '');
      showAB();
    });
    markB.addEventListener('click', () => {
      const { ab, status } = current();
      const { video } = mainMedia();
      if (!video) return;
      const start = Number.isFinite(ab.a) ? ab.a : 0;
      if (video.currentTime <= start + 0.2) {
        briefNotice(status, ui('Точка B має бути після точки A.'));
        return;
      }
      ab.a = start;
      ab.b = video.currentTime;
      ab.loop = true;
      showAB();
    });
    clearAB.addEventListener('click', () => {
      Object.assign(current().ab, { a: null, b: null, loop: false });
      showAB();
    });
    loop.addEventListener('click', () => {
      const { ab } = current();
      ab.loop = !ab.loop;
      showAB();
    });
    mp3AB.addEventListener('click', () => {
      const { ab } = current();
      ab.mp3 = !ab.mp3;
      showAB();
    });
    transport.append(...skips, markA, markB, clearAB, loop, info, mp3AB);

    // Mixer.
    const details = document.createElement('details');
    details.className = 'mixer captions';
    const summary = document.createElement('summary');
    summary.textContent = ui('Мікшер');
    const body = document.createElement('div');
    body.className = 'mixer-body';
    const panText = value => value === 0 ? 'C' : value <= -100 ? 'L' : value >= 100 ? 'R' : (value < 0 ? 'L' : 'R') + Math.abs(value);
    const changed = () => {
      const panel = current();
      if (session?.panel === panel) applyMix(session);
      showMix();
    };
    const channels = [0, 1].map(index => {
      const pan = adjustment((t, channel) => channel(current()?.swapped ? 1 - index : index) + ' ↔', '↔', -100, 100, 5,
        index ? 100 : -100, panText, value => {
          current().mix.pans[index] = value / 100;
          changed();
        });
      pan.row.classList.add('pan-' + index);
      const mute = button('🔇', 'mute-' + index, 'Без звуку');
      const solo = button('S', 'solo-' + index, 'Соло');
      mute.addEventListener('click', () => {
        const { mix } = current();
        mix.muted[index] = !mix.muted[index];
        changed();
      });
      solo.addEventListener('click', () => {
        const { mix } = current();
        mix.solo[index] = !mix.solo[index];
        changed();
      });
      pan.prefix.prepend(mute, solo);
      // The track this row places, by its name in the list above.
      const name = document.createElement('div');
      name.className = 'track-name';
      return { pan, mute, solo, name };
    });
    const balance = adjustment(t => t('Баланс'), '⚖', -100, 100, 5, 0, panText, value => {
      current().mix.balance = value / 100;
      changed();
    });
    balance.row.classList.add('balance');
    const mono = button(ui('Моно'), 'mono');
    mono.addEventListener('click', () => {
      const { mix } = current();
      mix.mono = !mix.mono;
      changed();
    });
    const pitch = button(ui('Зберігати висоту голосу'), 'pitch');
    pitch.addEventListener('click', () => {
      const { mix } = current();
      mix.preservePitch = !mix.preservePitch;
      changed();
    });
    const presets = [['split', 'Розділено'], ['soft', 'М’яко'], ['together', 'Разом'], ['mainLeft', 'Головний лівий'],
      ['mainRight', 'Головний правий']].map(([name, label]) => {
      const key = button(ui(label));
      key.dataset.preset = name;
      key.addEventListener('click', () => {
        const panel = current();
        const result = mixer.applyPreset(panel.mix, name);
        panel.mix = result.mix;
        result.volumes?.forEach((value, i) => {
          panel.volumes[i].value = value;
          panel.channelAdjustments[i].display(value);
        });
        changed();
      });
      return key;
    });
    const reset = button(ui('Скинути мікшер'), 'mixer-reset');
    reset.addEventListener('click', () => {
      const panel = current();
      panel.mix = mixer.defaults();
      panel.volumes.forEach((slider, i) => {
        slider.value = 100;
        panel.channelAdjustments[i].display(100);
      });
      changed();
    });
    const meterRow = document.createElement('div');
    meterRow.className = 'meters';
    meterRow.title = ui('Рівень виходу');
    const meters = ['left', 'right'].map(side => {
      const meter = document.createElement('meter');
      Object.assign(meter, { min: 0, max: 1, value: 0, className: 'meter-' + side });
      return meter;
    });
    meterRow.append('L', meters[0], 'R', meters[1]);
    const switches = document.createElement('div');
    switches.className = 'mixer-row';
    switches.append(mono, pitch, reset);
    const presetRow = document.createElement('div');
    presetRow.className = 'mixer-row';
    presetRow.append(...presets);
    body.append(...channels.flatMap(item => [item.name, item.pan.row]), balance.row, switches, presetRow, meterRow);
    details.append(summary, body);
    function showMix() {
      const { mix } = current();
      channels.forEach(({ pan, mute, solo }, index) => {
        pan.display(Math.round(mix.pans[index] * 100));
        toggle(mute, mix.muted[index]);
        toggle(solo, mix.solo[index]);
      });
      balance.display(Math.round(mix.balance * 100));
      toggle(mono, mix.mono);
      toggle(pitch, mix.preservePitch);
      showNames();
    }
    function showNames() {
      const panel = current();
      channels.forEach(({ name }, index) => {
        const text = panel.selects[index].selectedOptions[0]?.textContent.split(' / ')[0] ?? '';
        if (name.textContent !== text) name.textContent = text;
      });
    }
    function showLevels(values) {
      meters.forEach((meter, i) => {
        const value = Math.round((values?.[i] ?? 0) * 1000) / 1000;
        if (meter.value !== value) meter.value = value;
      });
    }
    // The panel object is made after these controls; fill them in once it exists.
    queueMicrotask(() => { if (current()) { showMix(); showAB(); } });
    return { transport, mixer: details, showAB, showMix, showLevels, showNames,
      relabel: [...channels.map(item => item.pan.relabel), balance.relabel] };
  }

  // Places both channels in the output (mixer matrix: position, mute, solo, swap, mono, balance).
  function applyMix(running) {
    const { panel } = running;
    running.channels.forEach((channel, index) => {
      const rows = mixer.channelMatrix(panel.mix, index, channel.side, panel.swapped);
      channel.matrix.forEach((row, out) => row.forEach((node, input) => { node.gain.value = rows[out][input]; }));
    });
  }

  // Peak level of each side of the output since the last call.
  function outputLevels(running) {
    if (!running.analysers) return [0, 0];
    return running.analysers.map(analyser => {
      const data = running.levelBuffer ??= new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(data);
      let peak = 0;
      for (const sample of data) peak = Math.max(peak, Math.abs(sample));
      return Math.min(1, peak);
    });
  }

  // A–B repeat and the end of an A–B recording, checked on every time update.
  function checkLoop(panel, player, video) {
    const ab = panel.ab;
    if (!video || isAd(player) || video.seeking) return;
    const t = video.currentTime;
    if (panel.abRecording && Number.isFinite(ab.b) && t >= ab.b) {
      panel.abRecording = false;
      panel.stopMp3?.(null);
    }
    if (!ab.loop) return;
    const target = mixer.loopTarget(t, ab.a, ab.b, video.ended);
    if (target === null) return;
    seekMain(player, video, target);
    if (video.paused && video.ended) void video.play().catch(() => {});
  }

  // Use another video (link: {id, start}) or, with null, this video again for the second track.
  function setExternal(panel, link) {
    const held = session?.startupHold;
    const running = Boolean(session);
    stop();
    panel.external = link ? { id: link.id, offset: link.start, speed: 1 } : null;
    panel.externalTracks = null;
    panel.externalTitle = '';
    delete panel.selects[1].dataset.userSelected;
    panel.showExternal();
    panel.signature = '';
    refreshPanel(document.querySelector('#movie_player'));
    if (!link && !running) return;
    page.stereoAttempted = true;
    if (start(panel.selects.map(select => select.value)) && held) session.startupHold = true;
  }

  function rankedTrack(list, codes) {
    for (const code of codes) {
      const tag = languageTag(code);
      const match = list.find(track => languageTag(track.id) === tag)
        ?? list.find(track => {
          const candidate = languageTag(track.id);
          if (tag.startsWith('zh-') && candidate.startsWith('zh-')) return false;
          return candidate.split('-')[0] === tag.split('-')[0];
        });
      if (match) return match;
    }
  }

  function defaultTracks(list, activeId, primaryLanguage, modes = [false,false], prefs = preferences) {
    const original = list.find(track => track.original)
      ?? rankedTrack(list, primaryLanguage ? [primaryLanguage] : [])
      ?? list.find(track => track.id === activeId) ?? list[0];
    const left = (modes[0] && rankedTrack(list, prefs.firstList)) || original;
    if (!left) return [];
    const baseLanguage = track => languageTag(track.id).split('-')[0];
    const alternatives = list.filter(track => baseLanguage(track) !== baseLanguage(left));
    const right = (!modes[1] && rankedTrack(alternatives, [prefs.secondLanguage]))
      || rankedTrack(alternatives, prefs.secondList) || rankedTrack(alternatives, prefs.firstList)
      || alternatives[0] || list.find(track => track !== left) || left;
    return [left, right];
  }

  function applyPriorities(panel, indices) {
    const player = document.querySelector('#movie_player');
    const list = tracks(player);
    if (list.length < 2) return;
    const choices = defaultTracks(list, panel.initialTrack, panel.primaryLanguage, panel.modes);
    let changed = false;
    // The track of another video is the user's own choice.
    for (const i of indices.filter(index => !(index === 1 && panel.external))) {
      const select = panel.selects[i];
      if (select.value === choices[i].id) continue;
      select.value = choices[i].id;
      changed = true;
    }
    updateLabels(panel);
    if (changed && session) {
      const held = session.startupHold;
      stop();
      start(panel.selects.map(select => select.value));
      if (held && session) session.startupHold = true;
    }
  }

  // The mobile player has no ".ytp-subtitles-button"; switch its captions through the
  // player API instead, in the same shape as the desktop button.
  function apiCaptions(player) {
    if (typeof player?.setOption !== 'function' || typeof player.getOption !== 'function') return null;
    let list, track;
    try {
      const listed = player.getOption('captions', 'tracklist', { includeAsr: true });
      list = Array.isArray(listed) && listed.length ? listed
        : player.getPlayerResponse?.()?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
      track = player.getOption('captions', 'track');
    } catch { return null; }
    if (!list.length) return null;
    // The player can report a default (even unservable) track while captions are off,
    // so prefer its own on/off state where it has one.
    let shown;
    try { shown = player.isSubtitlesOn?.(); } catch {}
    const on = typeof shown === 'boolean' ? shown : Boolean(track?.languageCode && track.is_servable !== false);
    return {
      on,
      click() {
        try {
          if (typeof player.toggleSubtitles === 'function') {
            player.toggleSubtitles();
            if (on || !player.isSubtitlesOn || player.isSubtitlesOn()) return;
          }
          if (on) {
            player.setOption('captions', 'track', {});
            player.unloadModule?.('captions');
          } else {
            player.loadModule?.('captions');
            const choice = list.find(item => item.kind !== 'asr') ?? list[0];
            player.setOption('captions', 'track', choice.kind ? choice : { languageCode: choice.languageCode });
          }
        } catch { /* The player can refuse while it is still loading. */ }
      }
    };
  }

  function refreshCaptions(button, player) {
    const ccButton = player?.querySelector('.ytp-subtitles-button');
    const native = ccButton ?? apiCaptions(player);
    const available = ccButton
      ? !ccButton.disabled && !ccButton.hidden && ccButton.style.display !== 'none' && ccButton.getAttribute('aria-disabled') !== 'true'
      : Boolean(native);
    const active = Boolean(available && (ccButton ? ccButton.getAttribute('aria-pressed') === 'true' : native.on));
    const label = available
      ? (active ? ui('Вимкнути субтитри') : ui('Увімкнути субтитри'))
      : ui('Субтитри недоступні');
    if (button.textContent !== label) button.textContent = label;
    button.disabled = !available;
    button.setAttribute('aria-pressed', String(active));
    return available ? native : null;
  }

  function captionPlan(catalog, tag) {
    const tracks = catalog.captionTracks ?? [];
    const code = value => value.toLowerCase().replaceAll('_', '-');
    const candidates = [...tracks].sort((a, b) => Number(a.kind === 'asr') - Number(b.kind === 'asr'));
    const direct = candidates.find(track => code(track.languageCode) === tag) ??
      candidates.find(track => code(track.languageCode).split('-')[0] === tag.split('-')[0]);
    const defaultAudio = catalog.audioTracks?.[catalog.defaultAudioTrackIndex ?? 0];
    const primary = tracks[defaultAudio?.defaultCaptionTrackIndex ?? defaultAudio?.captionTrackIndices?.[0]]
      ?? tracks.find(track => track.isDefault) ?? tracks[0];
    const source = direct ?? primary;
    if (!source?.baseUrl) return null;
    const url = new URL(source.baseUrl, location.origin);
    if (url.origin !== location.origin || url.pathname !== '/api/timedtext') return null;
    const original = url.href;
    url.searchParams.set('fmt', 'json3');
    const plan = { original, url: url.href, language: code(source.languageCode), direct: Boolean(direct) };
    const alternate = track => track?.baseUrl && track.isTranslatable !== false &&
      code(track.languageCode).split('-')[0] !== tag.split('-')[0];
    const base = alternate(primary) ? primary : candidates.find(alternate);
    if (base) {
      const target = (catalog.translationLanguages ?? []).map(item => item.languageCode)
        .find(value => code(value) === tag || code(value) === tag.split('-')[0]);
      if (!target && catalog.translationLanguages?.length) return plan;
      const translated = new URL(base.baseUrl, location.origin);
      if (translated.origin !== location.origin || translated.pathname !== '/api/timedtext') return plan;
      translated.searchParams.set('tlang', target ?? tag);
      plan.translatedOriginal = translated.href;
      translated.searchParams.set('fmt', 'json3');
      plan.translation = translated.href;
    }
    return plan;
  }

  function captionCues(data) {
    const events = (data.events ?? []).filter(event => Number.isFinite(event.tStartMs) && event.segs?.length);
    return events.map((event, index) => ({
      start: event.tStartMs,
      end: event.tStartMs + (event.dDurationMs ?? ((events[index + 1]?.tStartMs ?? event.tStartMs + 3000) - event.tStartMs)),
      text: event.segs.map(segment => segment.utf8 ?? '').join('').trim()
    })).filter(cue => cue.text).sort((a, b) => a.start - b.start);
  }

  function parseCaptionFile(payload) {
    const text = payload.trim();
    if (text.startsWith('{')) return captionCues(JSON.parse(text));
    // YouTube timed-text XML can contain either <text start="seconds"> or <p t="ms">.
    const cues = [];
    const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    for (const match of text.matchAll(/<(text|p)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
      const seconds = match[1] === 'text';
      const attributes = Object.fromEntries(Array.from(match[2].matchAll(/([\w:-]+)="([^"]*)"/g), m => [m[1], m[2]]));
      const start = seconds ? Number(attributes.start) * 1000 : Number(attributes.t);
      const duration = seconds ? Number(attributes.dur) * 1000 : Number(attributes.d);
      const line = match[3].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
        .replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi, (raw, entity) => {
          if (entity in entities) return entities[entity];
          const n = entity.startsWith('#x') ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
          return Number.isInteger(n) && n <= 0x10ffff ? String.fromCodePoint(n) : raw;
        }).trim();
      if (line && Number.isFinite(start)) cues.push({ start, end: start + (duration || 3000), text: line });
    }
    return cues.sort((a, b) => a.start - b.start);
  }

  // The caption list in the player response can lack the proof-of-origin token ("pot")
  // that YouTube now requires; without it the server answers with an empty body. The
  // player's own subtitle requests carry it, so borrow it from those for the same video.
  const tokenParams = ['pot', 'potc', 'c', 'cver', 'cplayer', 'cmodel', 'cos', 'cosver', 'cplatform', 'cbrand', 'cbr', 'cbrver'];
  function withPlayerToken(href, entries = performance.getEntriesByType('resource')) {
    const url = new URL(href);
    if (url.searchParams.has('pot')) return href;
    for (let i = entries.length - 1; i >= 0; i--) {
      const name = entries[i].name;
      if (!name.startsWith(url.origin + '/api/timedtext?')) continue;
      const seen = new URL(name);
      if (seen.searchParams.get('v') !== url.searchParams.get('v') || !seen.searchParams.get('pot')) continue;
      for (const key of tokenParams) {
        const value = seen.searchParams.get(key);
        if (value !== null && !url.searchParams.has(key)) url.searchParams.set(key, value);
      }
      return url.href;
    }
    return href;
  }

  async function loadCaptionPlan(plan, download, signal) {
    const plain = [...(plan.direct ? [plan.original, plan.url] : []), plan.translation, plan.translatedOriginal].filter(Boolean);
    const urls = [...new Set(plain.flatMap(url => [withPlayerToken(url), url]))];
    for (const url of urls) {
      if (signal.aborted) return null;
      try {
        const cues = await download(url);
        // An empty answer usually means a missing token; try the next address.
        if (cues?.length) return cues;
      } catch {
        // The native and JSON versions can be served independently.
      }
    }
    throw new Error('caption download');
  }

  function subtitleAt(cues, time) {
    let lo = 0, hi = cues.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (cues[mid].start <= time) lo = mid + 1;
      else hi = mid;
    }
    const cue = cues[lo - 1];
    return cue && time < cue.end ? cue.text : '';
  }

  function clearLiveCaptions(panel) {
    panel.subtitleFrame?.remove();
    panel.subtitleFrame = null;
    for (const [player, state] of panel.captionPlayers ?? []) {
      if (!player.isConnected) continue;
      if (state.changed && state.original?.languageCode) {
        try { player.setOption('captions', 'track', state.original); } catch {}
      }
      if (state.enabled && state.cc.getAttribute('aria-pressed') === 'true') state.cc.click();
    }
    panel.captionPlayers = new Map();
  }

  function playerCaption(panel, player, tag, video) {
    const cc = player.querySelector('.ytp-subtitles-button');
    let state = panel.captionPlayers.get(player);
    if (!state) {
      state = { cc, original: player.getOption?.('captions', 'track'), attempts: 0, retryAt: 0 };
      panel.captionPlayers.set(player, state);
    }
    if (cc && !state.enabled && !cc.disabled && cc.style.display !== 'none' &&
        cc.getAttribute('aria-pressed') === 'false') {
      state.cc = cc;
      state.enabled = true;
      cc.click();
    }
    if (state.tag !== tag) {
      state.tag = tag;
      state.attempts = 0;
      state.retryAt = 0;
    }
    const caption = visibleCaption(player);
    const same = code => code && languageTag(code).split('-')[0] === tag.split('-')[0];
    const now = performance.now();
    if (tag !== 'und' && !same(caption.language) && state.attempts < 3 && now >= state.retryAt && player.setOption) {
      const catalog = player.getPlayerResponse?.()?.captions?.playerCaptionsTracklistRenderer;
      const listed = player.getOption?.('captions', 'tracklist', { includeAsr: true });
      const available = Array.isArray(listed) && listed.length ? listed : catalog?.captionTracks ?? [];
      let choice = available.find(t => languageTag(t.languageCode || '') === tag)
        ?? available.find(t => same(t.languageCode));
      if (!choice) {
        const base = available.find(track => track.isTranslatable === true)
          ?? available.find(track => track.languageCode && track.isTranslatable !== false);
        const listedTargets = player.getOption?.('captions', 'translationLanguages');
        const targets = Array.isArray(listedTargets) && listedTargets.length
          ? listedTargets : catalog?.translationLanguages ?? [];
        const target = targets.find(item => same(item.languageCode))
          ?? (!targets.length && { languageCode: tag });
        if (base && target) choice = { ...base, translationLanguage: target };
      }
      if (choice) {
        state.original ??= player.getOption?.('captions', 'track');
        state.attempts++;
        state.retryAt = now + 3000;
        try {
          player.setOption('captions', 'track', choice);
          state.changed = true;
        } catch {}
      }
    }
    const media = player.querySelector('video.html5-main-video');
    if (!media || !video || media.seeking || video.seeking || isAd(player) ||
        Math.abs(media.currentTime - video.currentTime) > 0.85) caption.text = '';
    return caption;
  }

  function visibleCaption(player) {
    const track = player.getOption?.('captions', 'track');
    const native = Array.from(player.querySelector('video')?.textTracks ?? [])
      .find(item => item.mode === 'showing' && ['captions', 'subtitles'].includes(item.kind));
    const language = track?.translationLanguage?.languageCode || track?.languageCode || native?.language;
    const lines = Array.from(player.querySelectorAll('.caption-visual-line'),
      line => line.textContent.trim()).filter(Boolean);
    const text = lines.join('\n') || Array.from(native?.activeCues ?? [], cue => cue.text).join('\n');
    return { language: language ? languageTag(language) : '', text };
  }

  function secondaryCaptionPlayer(panel, tag, video, dedicated = false) {
    const stereoPlayer = session?.frame?.contentDocument?.querySelector('#movie_player');
    if (stereoPlayer && !dedicated) {
      panel.subtitleFrame?.remove();
      panel.subtitleFrame = null;
      return stereoPlayer;
    }
    if (!panel.subtitleFrame) {
      const frame = document.createElement('iframe');
      const url = new URL('/embed/' + encodeURIComponent(page.id), location.origin);
      url.search = new URLSearchParams({autoplay:'1', mute:'1', playsinline:'1',
        cc_load_policy:'1', cc_lang_pref:tag, start:String(Math.floor(video?.currentTime || 0))});
      frame.title = ui('Джерело субтитрів YouTube');
      frame.allow = 'autoplay';
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden','true');
      frame.style.cssText = 'position:fixed;left:-10000px;width:240px;height:200px;border:0;pointer-events:none';
      frame.src = url.href;
      panel.subtitleFrame = frame;
      panel.subtitleSync = {};
      panel.host.after(frame);
    }
    const player = panel.subtitleFrame.contentDocument?.querySelector('#movie_player');
    const media = player?.querySelector('video.html5-main-video');
    if (media) {
      media.muted = true;
      if (video && !isAd(player)) {
        if (video.paused && media.readyState >= 1 && !media.seeking &&
            Math.abs(video.currentTime - media.currentTime) > 0.3) media.currentTime = video.currentTime;
        align(video, media, panel.subtitleSync, performance.now());
      }
    }
    return player;
  }

  function playerFileCandidates(entries, origin, videoId, tag) {
    const native = new Set();
    const translated = new Set();
    for (let i = entries.length - 1; i >= 0; i--) {
      const name = entries[i].name;
      if (!name.startsWith(origin + '/api/timedtext?')) continue;
      const url = new URL(name);
      if (url.searchParams.get('v') !== videoId || !url.searchParams.get('lang')) continue;
      const target = url.searchParams.get('tlang');
      const language = languageTag(target || url.searchParams.get('lang'));
      if (language.split('-')[0] === tag.split('-')[0]) native.add(name);
      else if (!target && tag !== 'und') {
        url.searchParams.set('tlang', tag);
        translated.add(url.href);
      }
    }
    return [...native, ...translated];
  }

  function retryPlayerFile(panel, row, tag) {
    if (performance.now() < row.nextFileCheck || row.readingPlayerFile) return;
    row.nextFileCheck = performance.now() + 2500;
    const entries = performance.getEntriesByType('resource');
    for (const frame of [session?.frame, panel.subtitleFrame]) {
      if (frame?.contentDocument && frame.contentWindow) {
        entries.push(...frame.contentWindow.performance.getEntriesByType('resource'));
      }
    }
    for (const url of playerFileCandidates(entries, location.origin, page.id, tag)) {
      if (row.triedFiles.has(url)) continue;
      row.triedFiles.add(url);
      const signal = panel.captionRequest.signal;
      row.readingPlayerFile = true;
      fetch(url, { signal }).then(async result => {
        if (!result.ok) return;
        const cues = parseCaptionFile(await result.text());
        if (signal.aborted || !cues.length) return;
        row.cues = cues;
        row.fallback = false;
        row.gapSince = null;
      }).catch(() => {}).finally(() => {
        if (!signal.aborted) row.readingPlayerFile = false;
      });
      return;
    }
  }

  function captionStarved(row, caption, tag, speaking, now) {
    const matching = caption?.language && caption.language.split('-')[0] === tag.split('-')[0];
    if (!speaking || (matching && caption.text.trim())) {
      row.emptySince = null;
      return false;
    }
    row.emptySince ??= now;
    return now - row.emptySince >= 4000;
  }

  function youtubeLine(caption, tag, elapsed) {
    if (tag === 'und' && caption?.text) return caption.text;
    if (caption?.language && caption.language.split('-')[0] === tag.split('-')[0]) return caption.text;
    return elapsed < 15000 ? ui('Завантажуємо субтитри YouTube…') : ui('YouTube поки не надав субтитри цією мовою.');
  }

  function subtitleLanguages(selected, available, ukrainian, modes = [false,false]) {
    const first = languageTag(selected[0] || available[0]?.id || 'und');
    const fallback = modes[1] ? preferences.secondList[0] : preferences.secondLanguage;
    const tags = [first, languageTag(selected[1] || fallback || preferences.secondLanguage)];
    if (ukrainian && needsHintButton(tags)) tags[1] = languageTag(preferences.hintLanguage || 'uk');
    return tags;
  }

  function needsHintButton(tags) {
    const hint = languageTag(preferences.hintLanguage || 'uk');
    return !tags.some(value => {
      const tag = languageTag(value);
      if (tag === hint) return true;
      if (tag.split('-')[0] !== hint.split('-')[0]) return false;
      const script = code => code.split('-').find(part => /^[a-z]{4}$/.test(part));
      return !script(tag) || !script(hint) || script(tag) === script(hint);
    });
  }

  function renderSubtitles(panel, player) {
    if (!player) return;
    const audio = panel.availableAudio ?? [];
    const selected = audio.length > 1 ? panel.selects.map(select => select.value === ANY ? '' : select.value) : [];
    const video = player.querySelector('video.html5-main-video');
    const response = [player.getPlayerResponse?.(), window.ytInitialPlayerResponse]
      .find(item => item?.videoDetails?.videoId === page.id && item.captions?.playerCaptionsTracklistRenderer);
    const catalog = response?.captions.playerCaptionsTracklistRenderer;
    if (audio.length < 2) {
      const captionTracks = catalog?.captionTracks ?? [];
      const activeCaption = player.getOption?.('captions', 'track');
      const sourceLanguage = captionTracks.find(track => track.kind === 'asr')?.languageCode
        ?? activeCaption?.languageCode;
      if (sourceLanguage && !panel.originalCaptionLanguage) panel.originalCaptionLanguage = sourceLanguage;
      const audioTag = languageTag(audio[0]?.id || '');
      selected[0] = panel.primaryLanguage ||
        (/^[a-z]{2,3}(-|$)/.test(audioTag) && audioTag !== 'und' ? audioTag : '') ||
        panel.originalCaptionLanguage || 'und';
    }
    const tags = subtitleLanguages(selected, audio, false, panel.modes);
    for (const [i, list] of [preferences.firstList, preferences.secondList].entries()) {
      // The audio selectors already applied Ed priorities and the distinct-language fallback.
      if (audio.length > 1 && selected[i] && tags[i] !== 'und') continue;
      if (!panel.modes[i] || !list.length || panel.selects[i].dataset.userSelected) continue;
      const ranked = rankedTrack(audio, list);
      if (ranked) {
        tags[i] = languageTag(ranked.id);
      } else {
        const offered = [...(catalog?.captionTracks ?? []), ...(catalog?.translationLanguages ?? [])]
          .filter(item => item.languageCode).map(item => ({id:item.languageCode}));
        tags[i] = languageTag(rankedTrack(offered, list)?.id || list[0]);
      }
    }
    const offerHint = needsHintButton(tags);
    panel.ukButton.hidden = !offerHint;
    if (offerHint && panel.ukrainianSubtitles) tags[1] = languageTag(preferences.hintLanguage || 'uk');
    panel.captionTags = tags;
    if (panel.subtitles.hidden) return;
    const key = JSON.stringify([page.id, tags, catalog?.captionTracks?.map(track => track.baseUrl)]);
    if (key !== panel.captionKey) {
      panel.captionRequest?.abort();
      clearLiveCaptions(panel);
      const controller = new AbortController();
      panel.captionRequest = controller;
      panel.captionKey = key;
      const requests = new Map();
      function download(url) {
        if (!requests.has(url)) requests.set(url, fetch(url, { signal: controller.signal })
          .then(result => {
            if (!result.ok) throw new Error();
            return result.text();
          }).then(parseCaptionFile).then(cues => {
            if (!cues.length) throw new Error();
            return cues;
          }));
        return requests.get(url);
      }
      panel.rows.forEach(async (row, index) => {
        row.gapSince = null;
        row.emptySince = null;
        row.dedicated = false;
        row.cues = null;
        row.fileCues = null;
        row.fallback = false;
        const tag = tags[index];
        row.started = performance.now();
        row.nextFileCheck = 0;
        row.triedFiles = new Set();
        row.readingPlayerFile = false;
        row.line.lang = tag;
        row.line.textContent = ui('Завантаження…');
        try {
          const plan = tag !== 'und' && catalog && captionPlan(catalog, tag);
          if (!plan) {
            row.fallback = true;
            return;
          }
          const loaded = await loadCaptionPlan(plan, download, controller.signal);
          if (controller.signal.aborted || !loaded) return;
          row.cues = loaded;
          row.fileCues = loaded;
        } catch {
          if (!controller.signal.aborted) row.fallback = true;
        }
      });
    }
    // A timed-text response can cover only an earlier part of a rolling transcript.
    const now = performance.now();
    const time = (video?.currentTime ?? 0) * 1000;
    const speaking = video && !video.paused && !isAd(player) && Boolean(visibleCaption(player).text);
    for (const row of panel.rows) {
      if (!row.cues || row.fallback) continue;
      if (!speaking || subtitleAt(row.cues, time)) row.gapSince = null;
      else {
        row.gapSince ??= now;
        if (now - row.gapSince > 2500) row.fallback = true;
      }
    }
    if (panel.rows.some(row => row.fallback)) {
      const failed = panel.rows.map((row, index) => row.fallback ? index : -1).filter(index => index >= 0);
      const first = failed[0];
      const primary = playerCaption(panel, player, tags[first], video);
      for (const index of failed) {
        const row = panel.rows[index];
        retryPlayerFile(panel, row, tags[index]);
        let caption = primary;
        if (row.dedicated || (index !== first && tags[first] !== tags[index])) {
          const secondary = secondaryCaptionPlayer(panel, tags[index], video, row.dedicated);
          caption = secondary && playerCaption(panel, secondary, tags[index], video);
        }
        const now = performance.now();
        const other = panel.rows[1 - index];
        const otherHasCue = Boolean(other.cues && subtitleAt(other.cues, time));
        const starved = captionStarved(row, caption, tags[index],
          Boolean(video && !video.paused && !video.seeking && !isAd(player) && (speaking || otherHasCue)), now);
        if (index === 1 && starved) row.dedicated = true;
        const text = youtubeLine(starved ? null : caption, tags[index], now - row.started);
        if (row.line.textContent !== text) row.line.textContent = text;
      }
    }
    for (const row of panel.rows) {
      if (!row.cues) continue;
      const text = video && !isAd(player) ? subtitleAt(row.cues, video.currentTime * 1000) : '';
      if (row.fallback && !text) continue;
      if (text) row.fallback = false;
      if (row.line.textContent !== text) row.line.textContent = text;
    }
  }

  function setSpeed(player, video, rate) {
    const supported = player.getAvailablePlaybackRates?.();
    if (!Array.isArray(supported) || supported.includes(rate)) player.setPlaybackRate?.(rate);
    video.playbackRate = rate;
  }

  function refreshPanel(player) {
    const panel = page.panel;
    const video = player?.querySelector('video.html5-main-video');
    const list = panel.enabled || preferences.panelEnabled ? tracks(player) : [];
    if (preferencesReady && !session && page.panelChoice === undefined && list.length && !isAd(player)
        && player?.getVideoData?.()?.video_id === page.id) {
      panel.singleTrack = list.length === 1;
      setPanelEnabled(panel, !panel.singleTrack && preferences.panelEnabled === true);
    }
    if (video) {
      if (panel.enabled && !panel.speedInitialized && video.readyState >= 1 && !isAd(player) &&
          player.getVideoData?.()?.video_id === page.id) {
        setSpeed(player, video, 1);
        panel.speedInitialized = true;
      }
      panel.displayMute(playerMuted(player, video));
      const level = masterVolume(player, video);
      if (level > 0) panel.lastAudibleLevel = level;
      panel.speed.display(video.playbackRate);
      panel.master.display(Math.round(masterVolume(player, video) * 100));
    }
    if (!panel.enabled) return;
    refreshNotice(panel.status);
    refreshCaptions(panel.captions, player);
    panel.availableAudio = list;
    if (!panel.initialTrack && list.length) panel.initialTrack = currentTrack(player);
    const details = player?.getPlayerResponse?.()?.videoDetails;
    panel.primaryLanguage = details?.defaultAudioLanguage || player?.getVideoData?.()?.default_audio_language;
    const signature = JSON.stringify([panel.primaryLanguage, list.map(({ id, label, original }) => [id, label, original])]);
    const external = panel.external;
    panel.host.classList.toggle('captions-only', list.length < 2 && !session && !external);
    if (list.length < 2 && !session && !external) {
      panel.button.disabled = true;
      // The mobile player loads its media, and with it the audio tracks, only after the
      // first tap on play, so say that rather than leave a silently disabled button.
      if (location.hostname === 'm.youtube.com' && video?.paused && video.readyState === 0 &&
          !panel.status.textContent) {
        notice(panel.status, ui('Запустіть відео, щоб завантажити аудіодоріжки.'),
          () => !video.isConnected || !video.paused || video.readyState > 0);
      }
      panel.signature = '';
      panel.host.hidden = false;
      return;
    }
    panel.host.hidden = false;
    const externalSignature = external ? JSON.stringify([external.id, (panel.externalTracks ?? []).map(track => track.id)]) : '';
    if ((list.length < 2 && !external) || signature + externalSignature === panel.signature) return;
    panel.signature = signature + externalSignature;
    const [left, right] = defaultTracks(list, panel.initialTrack, panel.primaryLanguage, panel.modes);
    const option = ({ id, language, label }) => {
        try {
          const name = languageName(language, languages, preferences.interfacePack);
          const englishName = languageName(language, englishNames);
          const nameWithVariant = label.toLowerCase().startsWith(name.toLowerCase()) ? label : name;
          const englishWithVariant = label.toLowerCase().startsWith(englishName.toLowerCase()) ? label : englishName;
          const names = [nameWithVariant, englishWithVariant];
          if (label !== nameWithVariant && label !== englishWithVariant && label !== id) names.push(label);
          return new Option([...new Set(names)].join(' / '), id);
        } catch { return new Option(label, id); }
    };
    panel.selects.forEach((select, index) => {
      const selected = select.value;
      let options, fallback;
      if (index === 1 && external) {
        // The other video's tracks are known once its hidden player has loaded them.
        const others = panel.externalTracks ?? [];
        options = [new Option(ui('Доріжка іншого відео'), ANY), ...others.map(option)];
        fallback = ANY;
      } else if (list.length) {
        options = list.map(option);
        fallback = [left, right][index]?.id;
      } else {
        options = [new Option(ui('Звук цього відео'), ANY)];
        fallback = ANY;
      }
      select.replaceChildren(...options);
      select.value = (session || select.dataset.userSelected) && options.some(item => item.value === selected)
        ? selected : fallback;
      select.disabled = false;
    });
    panel.button.disabled = false;
    updateLabels(panel);
  }

  function clearAudio(channel) {
    channel.stream?.getTracks().forEach(track => track.stop());
    channel.mainSource?.disconnect(channel.input);
    channel.source?.disconnect();
    channel.input.disconnect();
    channel.splitter.disconnect();
    channel.gain.disconnect();
    channel.matrix.flat().forEach(node => node.disconnect());
  }

  function stop(message = '', keep = false) {
    if (!session) return;
    const running = session;
    session = null;
    if (message) log('stereo stopped:', message);
    running.merger.disconnect();
    running.panel.tools.showLevels(null);
    if (running.otherVideo && running.otherVideo !== running.mainVideo) running.otherVideo.pause();
    running.panel.stopMp3?.();
    running.frame?.remove();
    releaseDirectAudio(running);
    for (const channel of running.channels) clearAudio(channel);
    if (running.route) running.route.passthrough.gain.value = 1;
    else void running.context.close().catch(() => {});
    running.mainVideo.removeEventListener('ended', running.markEnded);
    running.mainVideo.removeEventListener('volumechange', running.volumeChanged);
    if (running.changedMainTrack && running.originalTrack) {
      try { setTrack(running.mainPlayer, running.originalTrack); } catch {}
    }
    running.panel.button.textContent = ui('Увімкнути стерео');
    running.panel.mute.hidden = true;
    running.panel.showPlayer.hidden = true;
    running.panel.adHint.textContent = '';
    if (message && keep) notice(running.panel.status, message);
    else if (message) briefNotice(running.panel.status, message);
    else notice(running.panel.status, '');
  }

  function routeInput(running, channel, side) {
    channel.side = side;
    applyMix(running);
  }

  // One channel: input → level (gain) → its two sides → a 2×2 matrix → the stereo output.
  function gainChannel(context, output, side = 0) {
    const stereo = node => Object.assign(node, { channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' });
    const gain = stereo(context.createGain());
    gain.gain.value = 0;
    const input = stereo(context.createGain());
    input.connect(gain);
    const splitter = context.createChannelSplitter(2);
    gain.connect(splitter);
    const matrix = [0, 1].map(out => [0, 1].map(source => {
      const node = context.createGain();
      node.gain.value = 0;
      splitter.connect(node, source);
      node.connect(output, 0, out);
      return node;
    }));
    return { gain, input, splitter, matrix, side };
  }

  function capture(channel, video, context) {
    if (channel.mainSource) {
      channel.mainSource.disconnect(channel.input);
      channel.mainSource = null;
    }
    if (channel.video !== video || channel.renewCapture) {
      channel.stream?.getTracks().forEach(track => track.stop());
      channel.source?.disconnect();
      channel.source = null;
      channel.track = null;
      channel.video = video;
      channel.stream = video.captureStream();
      channel.renewCapture = false;
      for (const track of channel.stream.getVideoTracks()) track.stop();
      channel.stream.addEventListener('addtrack', event => {
        if (event.track.kind === 'video') event.track.stop();
      });
    }
    const track = channel.stream.getAudioTracks().find(track => track.readyState === 'live');
    if (track !== channel.track) {
      channel.source?.disconnect();
      channel.source = track
        ? context.createMediaStreamSource(new MediaStream([track]))
        : null;
      channel.source?.connect(channel.input);
      channel.track = track;
    }
    return Boolean(track && !track.muted);
  }

  // A media element can have only one Web Audio source. Retain its normal
  // output between sessions so YouTube keeps ownership of volume and mute.
  function captureForMix(running, channel, video) {
    if (video !== running.mainVideo) return capture(channel, video, running.context);
    if (!running.route) {
      const source = running.context.createMediaElementSource(video);
      const passthrough = running.context.createGain();
      source.connect(passthrough);
      passthrough.connect(running.context.destination);
      running.route = {source, passthrough};
      mainRoutes.set(video, running.route);
    }
    if (channel.mainSource !== running.route.source) {
      channel.source?.disconnect();
      channel.stream?.getTracks().forEach(track => track.stop());
      channel.source = channel.stream = channel.track = null;
      channel.video = video;
      channel.mainSource = running.route.source;
      channel.mainSource.connect(channel.input);
    }
    return video.readyState >= 2;
  }

  function playerMuted(player, video) {
    return Boolean(video.muted || player.isMuted?.() || masterVolume(player, video) === 0);
  }

  function isAd(player) {
    return player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting');
  }

  function start(selected) {
    if (!page?.panel.enabled || session) return false;
    const panel = page.panel;
    const player = document.querySelector('#movie_player');
    const video = player?.querySelector('video.html5-main-video');
    if (!video || typeof video.captureStream !== 'function' || typeof player.setAudioTrack !== 'function') {
      briefNotice(panel.status, ui('Стерео недоступне для цього програвача.'));
      return false;
    }
    if (isAd(player)) {
      notice(panel.status, ui('Дочекайтеся завершення реклами та увімкніть стерео.'), () => !player.isConnected || !isAd(player));
      return false;
    }
    const route = mainRoutes.get(video);
    const context = route?.source.context || new AudioContext();
    const merger = context.createChannelMerger(2);
    merger.connect(context.destination);
    const running = {
      panel, context, selected, mainIndex: 0, mainPlayer: player, mainVideo: video,
      route, originalTrack: currentTrack(player),
      external: panel.external,
      merger,
      channels: panel.inputs.map(side => gainChannel(context, merger, side)),
      deadline: performance.now() + sourceTimeout,
      sync: {}
    };
    applyMix(running);
    // Level meters of the two output sides.
    const meterSplit = context.createChannelSplitter(2);
    merger.connect(meterSplit);
    running.analysers = [0, 1].map(side => {
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      meterSplit.connect(analyser, side);
      return analyser;
    });
    running.volumeChanged = () => {
      if (session !== running) return;
      const muted = playerMuted(player, video);
      panel.displayMute(muted);
      if (muted) running.channels.forEach(channel => { channel.gain.gain.value = 0; });
      else {
        try { updateStereo(running); } catch (error) { failed(running, error); }
      }
    };
    running.markEnded = () => { running.reachedEnd = true; };
    video.addEventListener('ended', running.markEnded);
    video.addEventListener('volumechange', running.volumeChanged);
    session = running;
    running.awaitingFirstPlay = video.paused && !page.resumeStartup;
    running.startupHold = !running.awaitingFirstPlay;
    page.resumeStartup = false;
    if (running.startupHold) video.pause();
    panel.button.textContent = ui('Вимкнути стерео');
    notice(panel.status, ui('Підключаємо аудіодоріжки…'));
    void context.resume().catch(() => {
      if (session === running) stop(ui('Chrome заблокував відтворення звуку.'));
    });
    log('stereo on:', selected.join(' + '));
    if (selected[0] !== selected[1] || running.external) loadFrame(running, firstMode());
    return true;
  }

  function setFrameVisible(running, visible) {
    running.frameVisible = visible;
    const { frame, panel } = running;
    panel.showPlayer.textContent = visible ? ui('Сховати другий програвач') : ui('Показати другий програвач');
    if (!frame) return;
    frame.tabIndex = visible ? 0 : -1;
    frame.setAttribute('aria-hidden', String(!visible));
    frame.style.cssText = visible
      ? 'display:block;width:100%;height:360px;margin-top:8px;border:0'
      : 'position:fixed;left:-10000px;top:0;width:240px;height:200px;pointer-events:none;border:0';
  }

  // YouTube refuses an /embed player framed in a www.youtube.com page (error 152), so
  // the desktop site plays the second track in a hidden watch page. On m.youtube.com
  // the embed opens the mobile watch page itself and starts more readily.
  function firstMode() {
    return location.hostname === 'm.youtube.com' ? 'embed' : 'watch';
  }

  // The video in the hidden player: this one, or another video the user chose.
  function sourceId(running) {
    return running.external?.id ?? page.id;
  }

  function externalOffset(running) {
    return running.external?.offset ?? 0;
  }

  function externalSpeed(running) {
    return running.external?.speed ?? 1;
  }

  function loadFrame(running, mode) {
    running.frame?.remove();
    running.otherAd = false;
    running.panel.adHint.textContent = '';
    running.mode = mode;
    running.sync = {};
    running.adProgress = null;
    running.deadline = performance.now() + sourceTimeout;
    const frame = document.createElement('iframe');
    const id = sourceId(running);
    const url = mode === 'embed'
      ? new URL('/embed/' + encodeURIComponent(id), location.origin)
      : new URL('/watch', location.origin);
    if (mode === 'watch') url.searchParams.set('v', id);
    else {
      url.searchParams.set('playsinline', '1');
    }
    frame.src = url.href;
    log('second track from', url.pathname, mode);
    frame.title = ui('Джерело другої аудіодоріжки');
    frame.allow = 'autoplay';
    running.frame = frame;
    running.panel.showPlayer.hidden = true;
    setFrameVisible(running, false);
    running.panel.host.after(frame);
  }

  function matchingTrack(player, id) {
    const available = tracks(player);
    const exact = available.find(track => track.id === id);
    if (exact) return exact;
    // Player variants can encode the same language-region with a different separator.
    const normalize = value => value.replaceAll('_', '-').toLowerCase();
    const equivalent = available.filter(track => normalize(track.id) === normalize(id));
    if (equivalent.length === 1) return equivalent[0];
    const active = currentTrack(player);
    if (!available.length && active && normalize(active) === normalize(id)) return { id: active };
    return null;
  }

  function directAudioUrl(player, videoId, trackId, audio, initialResponse) {
    const response = player.getPlayerResponse?.();
    for (const data of [response, initialResponse]) {
      if (data?.videoDetails?.videoId !== videoId) continue;
      const formats = data.streamingData?.adaptiveFormats ?? [];
      for (const format of formats) {
        if (format.audioTrack?.id !== trackId || !format.url ||
            !format.mimeType?.startsWith('audio/') || !audio.canPlayType(format.mimeType)) continue;
        let url;
        try { url = new URL(format.url); } catch { continue; }
        if (url?.protocol === 'https:' && url.hostname.endsWith('.googlevideo.com')) return url.href;
      }
    }
    return null;
  }

  function releaseDirectAudio(running) {
    if (!running.audio) return;
    running.audio.pause();
    running.audio.removeAttribute('src');
    running.audio.load();
    running.audio.remove();
  }

  function channelAssignments(selected, mainIndex) {
    const otherIndex = 1 - mainIndex;
    return { mainId: selected[mainIndex], otherId: selected[otherIndex], otherIndex };
  }

  // A short technical note on why a way of playing the second track failed. It is shown
  // with the final error so that a user can report it (there is no console on phones).
  function attemptNote(running) {
    const ids = player => tracks(player).map(track => track.id).join('+') || '-';
    const parts = [running.mode + (running.mainIndex ? '/swap' : '')];
    const frame = running.frame;
    if (frame) {
      let where;
      try { where = frame.contentWindow.location.host + frame.contentWindow.location.pathname.split('/').slice(0, 2).join('/'); }
      catch { where = 'cross-origin'; }
      const helper = frame.contentDocument?.querySelector('#movie_player');
      const video = helper?.querySelector('video');
      parts.push('frame ' + where, helper ? 'tracks ' + ids(helper) : 'no player',
        video ? 'video ' + video.readyState + (video.paused ? 'p' : '') : 'no video');
    }
    if (running.audio) parts.push('audio ' + (running.audio.error?.code ?? running.audio.readyState));
    return parts.join(', ');
  }

  function helperPlayer(running) {
    try { return running.frame?.contentDocument?.querySelector('#movie_player') ?? null; } catch { return null; }
  }

  // The helper has a player but has not loaded any media: it is cued (5), unstarted (-1)
  // or has no state yet, and its video element is empty.
  function helperIdle(helper) {
    if (!helper) return false;
    let state;
    try { state = helper.getPlayerState?.(); } catch {}
    if (state !== undefined && state !== 5 && state !== -1) return false;
    const video = helper.querySelector('video');
    // Our own play() calls can leave an empty element unpaused, so an element without a
    // source counts as idle as well.
    return !video || (video.readyState === 0 && (video.paused || !video.currentSrc));
  }

  // The embedded player refuses videos whose owner disabled embedding (YouTube error
  // 150/152): it shows an error screen and loads no media. Such a helper never starts.
  function helperError(helper) {
    if (!helper) return false;
    let status;
    try { status = helper.getPlayerResponse?.()?.playabilityStatus?.status; } catch {}
    if (status && status !== 'OK') return true;
    const error = helper.querySelector('.ytp-error, .ytp-error-content, .ytp-error-content-wrap');
    if (error && error.style.display !== 'none' && !error.hidden && error.getClientRects().length) return true;
    return helper.classList.contains('ytp-embed-error') || helper.classList.contains('unstarted-mode') &&
      Boolean(helper.ownerDocument.querySelector('.ytp-error-content-wrap-reason'));
  }

  // YouTube can refuse the hidden player's media requests (HTTP 403) while the page itself
  // loads, as seen on a Mac: the player then keeps buffering and retrying for ever.
  function refusedMedia(running) {
    let entries = [];
    try { entries = running.frame?.contentWindow?.performance.getEntriesByType('resource') ?? []; } catch {}
    const refused = entries.filter(entry => /\/videoplayback\b/.test(entry.name) && entry.responseStatus >= 400);
    const video = helperPlayer(running)?.querySelector('video');
    if (refused.length < 2 && !video?.error) return null;
    const last = refused.at(-1);
    return last ? `videoplayback ${last.responseStatus} x${refused.length} (${new URL(last.name).searchParams.get('itag') ?? '-'})`
      : `media error ${video.error.code}`;
  }

  function kickHelper(running) {
    if (running.mode === 'audio') return false;
    const helper = helperPlayer(running);
    if (!helperIdle(helper)) return false;
    try {
      // The embed ignores mute=1 on some browsers, so mute explicitly before starting:
      // Firefox lets a muted element start without its own gesture.
      helper.mute?.();
      const video = helper.querySelector('video');
      if (video) video.muted = true;
      helper.playVideo?.();
      if (video?.currentSrc && video.paused) void video.play().catch(() => {});
    } catch {
      return false;
    }
    return true;
  }

  // An unexpected error: keep the message on screen with the error and the state, so
  // that it can be reported from a phone.
  function failed(running, error) {
    const where = String(error?.stack ?? '').split('\n').find(line => /stereo\.js/.test(line)) ?? '';
    let note = '';
    try { note = attemptNote(running); } catch { /* Report the original error alone. */ }
    const details = `${error?.name ?? 'Error'}: ${error?.message ?? error}; ${where.trim().slice(-60)}; ` +
      `${running.startupHold ? 'hold, ' : ''}${note}`;
    log('stereo error:', error);
    stop(ui('Це відео не вдалося відтворити у стереорежимі.') + ' [' + details + ']', true);
  }

  function nextSource(running) {
    (running.attempts ||= []).push(attemptNote(running) + (helperError(helperPlayer(running)) ? ', error' : ''));
    log('second source failed:', running.attempts.at(-1));
    running.idleSince = null;
    if (running.revealedForStart) {
      running.revealedForStart = false;
      running.frameVisible = false;
    }
    if (running.mode === 'embed') {
      loadFrame(running, 'watch');
      running.panel.status.textContent = ui('Шукаємо другу доріжку в програвачі YouTube…');
      return;
    }
    if (running.mode === 'watch' && !running.external) {
      const audio = document.createElement('audio');
      const { otherId } = channelAssignments(running.selected, running.mainIndex);
      const url = directAudioUrl(running.mainPlayer, page.id, otherId, audio,
        window.ytInitialPlayerResponse);
      if (url) {
        running.frame.remove();
        running.frame = null;
        running.panel.showPlayer.hidden = true;
        running.mode = 'audio';
        running.sync = {};
        running.audio = audio;
        running.deadline = performance.now() + sourceTimeout;
        audio.muted = true;
        audio.crossOrigin = 'anonymous';
        audio.preload = 'auto';
        audio.hidden = true;
        audio.src = url;
        document.body.append(audio);
        return;
      }
    }
    if (running.mainIndex === 0 && !running.external && !running.refused) {
      releaseDirectAudio(running);
      running.audio = null;
      running.mainIndex = 1;
      running.configured = false;
      running.active = false;
      if (running.route) running.route.passthrough.gain.value = 1;
      running.channels.forEach(channel => { channel.gain.gain.value = 0; });
      loadFrame(running, firstMode());
      running.panel.status.textContent = ui('Пробуємо інший спосіб підключити вибрані доріжки…');
      return;
    }
    const details = `${location.host}; main ${tracks(running.mainPlayer).map(track => track.id).join('+') || '-'}; ` +
      `want ${running.selected.join(' + ')}; ${running.attempts.join(' | ')}`;
    log('no second source:', details);
    if (running.refused) {
      // Stereo held the video at the start; without stereo it plays on as the user asked.
      const held = running.startupHold && running.mainVideo;
      if (held && held.paused && !held.ended) void held.play().catch(() => {});
      stop(ui('YouTube відмовив прихованому програвачу у звуку другої доріжки (помилка 403). Відео грає як звичайно, без стерео.') +
        ' [' + running.refused + ']', true);
      return;
    }
    if (running.external) {
      stop(ui('Не вдалося відкрити інше відео.') + ' [' + sourceId(running) + '; ' + running.attempts.join(' | ') + ']', true);
      return;
    }
    stop(ui('YouTube не надав джерела для одночасного відтворення цієї пари доріжок.') + ' [' + details + ']', true);
  }

  // After the end of a video the helper YouTube player stays in its "ended" state
  // and ignores a plain currentTime change, so seek through its player API.
  function seekOther(other, time) {
    const helper = other.ownerDocument !== document ? other.ownerDocument?.querySelector('#movie_player') : null;
    if ((other.ended || other.readyState < 1) && typeof helper?.seekTo === 'function') {
      try {
        helper.seekTo(time, true);
        return;
      } catch { /* Fall back to the media element. */ }
    }
    if (other.readyState >= 1 && !other.seeking) other.currentTime = time;
  }

  function mediaDuration(media) {
    return Number.isFinite(media.duration) && media.duration > 0 ? media.duration : Infinity;
  }

  // Keeps the other element at the main time plus offset (another video can be shifted).
  // While that time falls before the start or after the end of the other video, the other
  // element waits silently (state.outside) and counts as aligned.
  function align(main, other, state, now, offset = 0, speed = 1) {
    if (main.paused || main.ended || main.seeking || main.readyState < 2) {
      state.locked = false;
      state.outside = '';
      other.pause();
      return false;
    }
    if (state.media !== other) {
      state.media = other;
      state.locked = false;
      state.nextSeek = 0;
    }
    const target = mixer.otherTime(main.currentTime, offset, speed);
    state.outside = target < 0 ? 'before' : other.readyState >= 1 && target >= mediaDuration(other) - 0.05 ? 'after' : '';
    if (state.outside) {
      state.locked = false;
      if (!other.paused) other.pause();
      if (state.outside === 'before' && other.readyState >= 1 && !other.seeking && other.currentTime > 0.3 &&
          now >= (state.nextSeek ?? 0)) {
        seekOther(other, 0);
        state.nextSeek = now + 900;
      }
      return true;
    }
    if (other.ended && !main.ended && target < other.currentTime - 0.5) {
      // The main video was restarted or rewound after the helper reached the end.
      if (now >= (state.nextSeek ?? 0)) {
        seekOther(other, target);
        state.nextSeek = now + 900;
      }
      return false;
    }
    if (other.readyState < 1 || other.seeking) return false;

    const drift = target - other.currentTime;
    const distance = Math.abs(drift);
    const hardSeek = state.locked ? 0.85 : 0.45;
    if (distance > hardSeek) {
      state.locked = false;
      if (now >= state.nextSeek) {
        seekOther(other, target);
        other.playbackRate = Math.min(4, Math.max(0.25, main.playbackRate * speed));
        state.nextSeek = now + 900;
      }
      if (other.paused) void other.play().catch(() => {});
      return false;
    }

    const correction = distance > 0.06 ? Math.max(-0.12, Math.min(0.12, drift * 0.3)) : 0;
    other.playbackRate = Math.min(4, Math.max(0.25, main.playbackRate * speed + correction));
    if (other.paused) void other.play().catch(() => {});
    if (other.paused || other.readyState < 2) return false;
    if (distance <= 0.32) state.locked = true;
    return Boolean(state.locked || distance <= 0.45);
  }

  function masterVolume(player, video) {
    const level = player.getVolume?.();
    return Number.isFinite(level) ? Math.max(0, Math.min(1, level / 100)) : video.volume;
  }

  function adStalled(running, video, now) {
    const time = video?.currentTime;
    const previous = running.adProgress;
    if (!previous || previous.video !== video ||
        (Number.isFinite(time) && Math.abs(time - previous.time) > 0.15)) {
      running.adProgress = { video, time, at: now };
      return false;
    }
    return now - previous.at >= sourceTimeout;
  }

  function connectionStatus(video, online) {
    if (!online) return ui('Очікуємо відновлення інтернет-з’єднання…');
    if (video.paused || video.ended) return ui('Запустіть відео, щоб продовжити стерео.');
    if (video.seeking || video.readyState < 2) return ui('YouTube буферизує відео. Стерео відновиться після завантаження.');
    return '';
  }

  function prepareReplay(running, now) {
    const main = running.mainVideo;
    if (main.ended) running.reachedEnd = true;
    if (!running.reachedEnd || main.ended || main.seeking) return false;
    running.reachedEnd = false;
    running.active = false;
    running.sync = {};
    running.configured = false;
    running.deadline = now + sourceTimeout;
    for (const channel of running.channels) {
      channel.gain.gain.value = 0;
      channel.renewCapture = true;
    }
    const other = running.otherVideo;
    if (other && !running.otherAd) {
      other.pause();
      seekOther(other, Math.max(0, mixer.otherTime(main.currentTime, externalOffset(running), externalSpeed(running))));
    }
    return true;
  }

  function updateStereo(running) {
    const { mainPlayer, mainVideo, selected, channels, frame, context, panel } = running;
    if (!mainVideo.isConnected || mainPlayer.querySelector('video.html5-main-video') !== mainVideo) {
      const resume = running.startupHold;
      stop();
      if (page && preferences.autoStereo !== false) {
        page.stereoAttempted = false;
        page.resumeStartup = resume;
      }
      return;
    }
    const mainAd = isAd(mainPlayer);
    if (running.mainAd && !mainAd) {
      // YouTube can reuse the video element while replacing its underlying stream.
      channels[running.mainIndex].renewCapture = true;
      if (selected[0] === selected[1]) channels[1 - running.mainIndex].renewCapture = true;
      running.sync = {};
      running.deadline = performance.now() + sourceTimeout;
    }
    running.mainAd = mainAd;
    const otherPlayer = frame?.contentDocument?.querySelector('#movie_player');
    // The helper only feeds the mix. Its ads can play in another video element, so mute
    // every one of them, also while the main video waits.
    for (const media of frame?.contentDocument?.querySelectorAll('video, audio') ?? []) {
      if (!media.muted) media.muted = true;
    }
    const otherAd = Boolean(otherPlayer && isAd(otherPlayer));
    if (otherAd !== Boolean(running.otherAd)) {
      running.otherAd = otherAd;
      if (!otherAd) {
        running.channels[1 - running.mainIndex].renewCapture = true;
        running.sync = {};
        running.deadline = performance.now() + sourceTimeout;
      }
      setFrameVisible(running, otherAd);
      panel.showPlayer.hidden = !otherAd;
      panel.adHint.textContent = otherAd
        ? ui('У другому програвачі йде реклама. Натисніть «Пропустити», коли кнопка стане доступною.')
        : '';
    }
    if (prepareReplay(running, performance.now()) && frame) {
      const helper = frame.contentDocument?.querySelector('#movie_player');
      const helperId = helper?.getVideoData?.()?.video_id;
      if (helperId && helperId !== sourceId(running)) {
        loadFrame(running, running.mode);
        return;
      }
    }
    if (running.awaitingFirstPlay && !mainVideo.paused && !mainAd) {
      running.awaitingFirstPlay = false;
      running.startupHold = true;
    }
    if (running.startupHold && !mainVideo.paused && !mainAd) mainVideo.pause();
    if (context?.state === 'suspended') {
      if (running.active) {
        running.active = false;
        if (running.route) running.route.passthrough.gain.value = 1;
      }
      running.deadline = performance.now() + sourceTimeout;
      panel.status.textContent = ui('Браузер очікує взаємодії. Торкніться сторінки або клацніть на ній, щоб запустити стерео.');
      return;
    }
    if (mainAd) {
      channels.forEach(channel => { channel.gain.gain.value = 0; });
      if (running.otherVideo && !running.otherAd) running.otherVideo.pause();
      if (running.route) running.route.passthrough.gain.value = 1;
      running.adProgress = null;
      running.deadline = performance.now() + sourceTimeout;
      panel.status.textContent = ui('Після реклами стерео відновиться.');
      return;
    }
    const online = navigator.onLine;
    const waiting = running.startupHold && online ? '' : connectionStatus(mainVideo, online);
    if (waiting) {
      running.deadline = performance.now() + sourceTimeout;
      if (!online) {
        running.wasOffline = true;
        running.adProgress = null;
      }
      // Play buffered audio during an outage while the main video can still advance.
      if (mainVideo.paused || mainVideo.ended || mainVideo.seeking || mainVideo.readyState < 2) {
        channels.forEach(channel => { channel.gain.gain.value = 0; });
        running.adProgress = null;
        if (running.sync) running.sync.locked = false;
        // The hidden watch page starts playing on its own; hold it until the main video plays,
        // also before the first play, when running.otherVideo is not known yet.
        const helperVideo = running.otherVideo ?? running.audio ?? otherPlayer?.querySelector('video.html5-main-video');
        if (helperVideo && helperVideo !== mainVideo && !running.otherAd && !helperVideo.paused) {
          helperVideo.pause();
          try { otherPlayer?.pauseVideo?.(); } catch { /* The element is paused anyway. */ }
        }
        panel.status.textContent = waiting;
        return;
      }
    }
    if (online && running.wasOffline) {
      running.wasOffline = false;
      if (!running.active && frame && !frame.contentDocument?.querySelector('#movie_player')) {
        loadFrame(running, running.mode);
        panel.status.textContent = ui('З’єднання відновлено. Підключаємо доріжку знову…');
        return;
      }
    }
    const { mainId, otherId, otherIndex } = channelAssignments(selected, running.mainIndex);
    const mainChannel = channels[running.mainIndex];
    const otherChannel = channels[otherIndex];
    const needsSecond = mainId !== otherId || Boolean(running.external);
    const otherVideo = needsSecond
      ? running.audio ?? otherPlayer?.querySelector('video.html5-main-video')
      : mainVideo;
    // The default track of another video is ready once its player has loaded media.
    const otherTrack = otherId === ANY
      ? (otherPlayer && !helperIdle(otherPlayer) && !helperError(otherPlayer) ? { id: ANY } : null)
      : matchingTrack(otherPlayer, otherId);
    if (running.external && otherPlayer) describeExternal(running, otherPlayer);
    if (running.revealedForStart && !otherAd && !helperIdle(otherPlayer)) {
      running.revealedForStart = false;
      running.idleSince = null;
      setFrameVisible(running, false);
    }
    running.otherVideo = needsSecond ? otherVideo : null;
    if (needsSecond && otherVideo) otherVideo.muted = true;
    if (!otherAd) running.adProgress = null;
    panel.showPlayer.hidden = !frame;

    const refused = needsSecond && !running.audio && frame && online ? refusedMedia(running) : null;
    if (refused) {
      log('YouTube refused the hidden player\'s media:', refused, attemptNote(running));
      running.refused = refused;
      nextSource(running);
      return;
    }
    const sourceReady = !needsSecond || (running.audio ? !running.audio.error : otherTrack);
    if (!otherVideo || !sourceReady || otherAd) {
      // A pause or seek can zero both gains before the helper finishes its ad.
      if (running.active) {
        if (!onTrack(mainPlayer, mainId)) setTrack(mainPlayer, mainId);
        const mainReady = onTrack(mainPlayer, mainId) && captureForMix(running, mainChannel, mainVideo);
        running.route.passthrough.gain.value = 0;
        mainChannel.gain.gain.value = mainReady && !playerMuted(mainPlayer, mainVideo) && !mainVideo.paused &&
          !mainVideo.seeking && mainVideo.readyState >= 2
          ? channelVolume(panel, running.mainIndex, 1) : 0;
      }
      otherChannel.gain.gain.value = 0;
      if (otherVideo?.paused && (running.startupHold || !mainVideo.paused)) void otherVideo.play().catch(() => {});
      if (otherAd) {
        const now = performance.now();
        running.deadline = now + sourceTimeout;
        if (online && !running.frameVisible && adStalled(running, otherVideo, now)) {
          nextSource(running);
        } else {
          panel.status.textContent = waiting;
        }
      } else if (online && needsSecond && !running.audio && helperError(otherPlayer)) {
        nextSource(running);
      } else if (online && needsSecond && !running.audio && helperIdle(otherPlayer)) {
        // The helper waits for a page gesture. Try to start it, then ask for a tap
        // instead of giving up on this source.
        const now = performance.now();
        if (now >= (running.nextKick ?? 0)) {
          kickHelper(running);
          running.nextKick = now + 3000;
          running.idleSince ??= now;
        }
        if (running.mode === 'embed' && now - running.idleSince >= 8000) {
          // An embedded player that loads nothing even after being started is usually
          // refused by YouTube in a way the page does not expose; use the watch page.
          nextSource(running);
        } else if (now - running.idleSince >= 6000) {
          running.deadline = now + sourceTimeout;
          // Some browsers start the hidden player only from a press inside it, so show it
          // under the panel for the user to start; it is hidden again once it plays.
          if (!running.frameVisible) {
            setFrameVisible(running, true);
            running.revealedForStart = true;
          }
          let state;
          try { state = otherPlayer.getPlayerState?.(); } catch {}
          panel.status.textContent = (ui('Натисніть ▶ у другому програвачі під панеллю, щоб запустити другу доріжку.') +
            ` [${state ?? '-'}; ${attemptNote(running)}]`);
        } else {
          panel.status.textContent = waiting || ui('Очікуємо завантаження другої доріжки…');
        }
      } else if (online && (running.audio?.error || performance.now() > running.deadline)) {
        nextSource(running);
      } else {
        panel.status.textContent = waiting || ui('Очікуємо завантаження другої доріжки…');
      }
      return;
    }
    if (!running.configured) {
      if (!setTrack(mainPlayer, mainId)) {
        panel.status.textContent = ui('Очікуємо вибрану аудіодоріжку…');
        return;
      }
      running.changedMainTrack ||= mainId !== running.originalTrack;
      running.configured = true;
    }

    const mainSelected = onTrack(mainPlayer, mainId);
    const otherSelected = !needsSecond || Boolean(running.audio) || onTrack(otherPlayer, otherTrack.id);
    if (!mainSelected) setTrack(mainPlayer, mainId);
    if (!otherSelected) setTrack(otherPlayer, otherTrack.id);
    if (running.startupHold) {
      panel.status.textContent = ui('Початкова пауза. Завантажуємо обидві аудіодоріжки…');
      if (!mainSelected || !otherSelected || !prepareStartup(mainVideo, otherVideo, externalOffset(running), externalSpeed(running))) {
        if (online && performance.now() > running.deadline) {
          if (needsSecond) nextSource(running);
          else stop(ui('Не вдалося підготувати звук. Відео на паузі.'));
        }
        return;
      }
      const mainReady = captureForMix(running, mainChannel, mainVideo);
      // Firefox gives a capture of a paused element no live audio track until it plays,
      // so the second track cannot be required here: it is captured once both play, and
      // its channel stays silent until then.
      captureForMix(running, otherChannel, otherVideo);
      if (!mainReady) {
        if (online && performance.now() > running.deadline) {
          if (needsSecond) nextSource(running);
          else stop(ui('Не вдалося підключити звук. Відео на паузі.'));
        }
        return;
      }
      running.startupHold = false;
      running.route.passthrough.gain.value = 0;
      void mainVideo.play().catch(() => {
        if (session === running) stop(ui('Chrome призупинив запуск. Натисніть відтворення ще раз.'));
      });
      if (needsSecond) void otherVideo.play().catch(() => {});
      running.deadline = performance.now() + sourceTimeout;
      return;
    }
    const aligned = !needsSecond || align(mainVideo, otherVideo, running.sync, performance.now(), externalOffset(running), externalSpeed(running));
    const mainReady = captureForMix(running, mainChannel, mainVideo);
    // A paused element may give no audio to capture (Firefox): one that waits outside the
    // other video's time span is silent anyway.
    const outside = needsSecond && running.sync.outside;
    const otherReady = !otherAd && (captureForMix(running, otherChannel, otherVideo) || Boolean(outside));

    if (!running.active && mainSelected && otherSelected && mainReady && otherReady && aligned) {
      running.active = true;
      panel.mute.hidden = false;
      panel.mute.textContent = playerMuted(mainPlayer, mainVideo) ? ui('Увімкнути звук') : ui('Вимкнути звук');
    }
    const stereoReady = mainSelected && otherSelected && mainReady && otherReady && aligned;
    if (stereoReady) running.deadline = performance.now() + sourceTimeout;
    if (online && !stereoReady && performance.now() > running.deadline) {
      if (needsSecond && (!otherReady || !otherSelected || !aligned)) nextSource(running);
      else stop(ui('Не вдалося захопити звук основного програвача.'));
      return;
    }
    const playing = running.active && !mainVideo.paused && !mainVideo.seeking && mainVideo.readyState >= 2;
    if (running.active) running.route.passthrough.gain.value = 0;
    const level = masterVolume(mainPlayer, mainVideo);
    const audible = !playerMuted(mainPlayer, mainVideo);
    mainChannel.gain.gain.value = playing && audible && mainSelected && mainReady ? channelVolume(panel, running.mainIndex, 1) : 0;
    otherChannel.gain.gain.value = playing && audible && otherSelected && aligned && otherReady && !outside ? channelVolume(panel, otherIndex, needsSecond ? level : 1) : 0;
    panel.status.textContent = waiting || (stereoReady
      ? (outside === 'before' ? ui('Інше відео ще не почалося.') : outside === 'after' ? ui('Інше відео вже закінчилося.') : '')
      : ui('Очікуємо завантаження та синхронізації доріжок…'));
  }

  function prepareStartup(main, other, offset = 0, speed = 1) {
    let outside = false;
    if (other !== main) {
      if (!other.paused) other.pause();
      if (other.readyState < 1 || other.seeking) return false;
      const wanted = mixer.otherTime(main.currentTime, offset, speed);
      const target = Math.min(Math.max(wanted, 0), mediaDuration(other));
      outside = target !== wanted;
      if (Math.abs(target - other.currentTime) > 0.12) {
        other.currentTime = target;
        return false;
      }
    }
    return !main.seeking && main.readyState >= 3 && (other.readyState >= 3 || outside);
  }

  // Lists the other video's tracks in the right channel and names the video.
  function describeExternal(running, helper) {
    let data;
    try { data = helper.getVideoData?.(); } catch { return; }
    if (data?.video_id !== running.external.id) return;
    const panel = running.panel;
    const list = tracks(helper);
    if (list.length && list.map(track => track.id).join() !== (panel.externalTracks ?? []).map(track => track.id).join()) {
      // The next refresh of the panel lists them (its signature includes them).
      panel.externalTracks = list;
    }
    if (data.title && data.title !== panel.externalTitle) {
      panel.externalTitle = data.title;
      panel.showExternal();
    }
  }

  function autoStartStereo(currentPage, player, begin) {
    if (currentPage.panel.enabled === false || (!currentPage.startOnOpen && preferences.autoStereo === false) || currentPage.stereoAttempted || !player || currentPage.panel.button.disabled ||
        !currentPage.panel.host.isConnected || currentPage.panel.host.hidden || isAd(player)) return;
    const video = player.querySelector('video.html5-main-video');
    const loadedId = player.getVideoData?.()?.video_id;
    if (!video || video.ended || typeof player.setAudioTrack !== 'function' ||
        typeof video.captureStream !== 'function' ||
        (loadedId && loadedId !== currentPage.id)) return;
    const selected = currentPage.panel.selects.map(select => select.value);
    if (selected.some(id => !id)) return;
    currentPage.stereoAttempted = Boolean(begin(selected));
    if (currentPage.stereoAttempted) currentPage.startOnOpen = false;
  }

  function resumeStereoAfterGesture(event) {
    if (!event.isTrusted || !session) return;
    if (session.context.state === 'suspended') void session.context.resume().catch(() => {});
    // Firefox for Android can keep the hidden helper player cued until it is started
    // from a user gesture; the page's activation also covers the same-origin frame.
    if (kickHelper(session)) session.kickedByGesture = true;
  }

  // Desktop site: the column under the player. Mobile site (m.youtube.com): the list
  // under the player, or a box placed right after the player when that list is missing.
  function panelMount() {
    const desktop = document.querySelector('ytd-watch-flexy #below') ?? document.querySelector('#below');
    if (desktop) return desktop;
    const mobile = document.querySelector('ytm-single-column-watch-next-results-renderer') ??
      document.querySelector('.watch-below-the-player');
    if (mobile) return mobile;
    const player = document.querySelector('#player-container-id') ?? document.querySelector('#movie_player')?.closest('.player-container');
    if (!player?.parentElement) return null;
    let box = document.getElementById('bl-mobile-mount');
    if (!box) {
      box = document.createElement('div');
      box.id = 'bl-mobile-mount';
    }
    if (box.previousElementSibling !== player) player.after(box);
    return box;
  }

  // Ad blockers that block YouTube's own requests break the hidden second player, so the
  // panel is not offered while one is active. The probes are same-origin requests without
  // cookies to addresses that blockers filter; a rejected fetch means a blocked request.
  const adBlock = { state: 'unknown', host: null };
  const adBlockProbes = ['/youtubei/v1/log_event?alt=json', '/pagead/id', '/api/stats/ads'];

  async function reachable(path) {
    try {
      (await fetch(location.origin + path, { credentials: 'omit', cache: 'no-store', redirect: 'manual' })).body?.cancel();
      return true;
    } catch {
      return false;
    }
  }

  async function detectAdBlock() {
    adBlock.state = 'checking';
    const [control, ...probes] = await Promise.all(['/generate_204', ...adBlockProbes].map(reachable));
    // When even the control request fails the network is down; do not blame a blocker.
    adBlock.state = control && probes.includes(false) ? 'blocked' : 'clear';
    update();
  }

  function adBlockWarning() {
    if (adBlock.host) return adBlock.host;
    const host = document.createElement('div');
    host.setAttribute('data-bl-adblock', '');
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = `:host{display:block;margin:12px 0;font:14px Roboto,Arial,sans-serif;color:var(--yt-spec-text-primary,#0f0f0f)}
      p{margin:0 0 8px}section{border:1px solid #d93025;border-radius:12px;padding:12px}
      button{font:inherit;min-height:36px;padding:0 12px;border-radius:18px;border:1px solid var(--yt-spec-10-percent-layer,#ccc);background:transparent;color:inherit;cursor:pointer}
      @media(pointer:coarse){button{min-height:44px}}`;
    const section = document.createElement('section');
    const text = document.createElement('p');
    text.setAttribute('role', 'alert');
    text.textContent = ui('Блокувальник реклами заважає Bilingual Listening. Вимкніть його для youtube.com і оновіть сторінку.');
    const again = document.createElement('button');
    again.type = 'button';
    again.textContent = ui('Перевірити ще раз');
    again.addEventListener('click', () => { if (adBlock.state !== 'checking') void detectAdBlock(); });
    section.append(text, again);
    root.append(style, section);
    adBlock.host = host;
    return host;
  }

  function update() {
    if (adBlock.state === 'unknown') void detectAdBlock();
    if (adBlock.state !== 'clear') {
      const watching = location.pathname === '/watch';
      if (adBlock.state === 'blocked' && watching) {
        const mount = panelMount();
        const warning = adBlockWarning();
        if (mount && warning.parentElement !== mount) mount.prepend(warning);
      } else if (!watching) adBlock.host?.remove();
      return;
    }
    adBlock.host?.remove();
    const id = location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;
    if (page?.id !== id) {
      stop();
      page?.panel.exportRequest?.abort();
      page?.panel.stopMp3?.();
      page?.panel.captionRequest?.abort();
      if (page) clearLiveCaptions(page.panel);
      page?.panel.host.remove();
      page = id ? { id, panel: makePanel() } : undefined;
    }
    if (!page) return;
    const mount = panelMount();
    if (mount && page.panel.host.parentElement !== mount) {
      mount.prepend(page.panel.host);
      document.dispatchEvent(new Event('bl-panel-mounted'));
    }
    const player = document.querySelector('#movie_player');
    refreshPanel(player);
    if (!page.panel.enabled) return;
    const mainVideo = player?.querySelector('video.html5-main-video');
    checkLoop(page.panel, player, mainVideo);
    const pitch = page.panel.mix.preservePitch;
    for (const media of [mainVideo, session?.otherVideo]) {
      if (media && media.preservesPitch !== pitch) media.preservesPitch = pitch;
    }
    if (page.panel.section.querySelector('details.mixer[open]')) {
      page.panel.tools.showLevels(session ? outputLevels(session) : null);
      page.panel.tools.showNames();
    }
    if (!session && preferencesReady) autoStartStereo(page, player, start);
    renderSubtitles(page.panel, player);
    if (session) {
      try { updateStereo(session); } catch (error) { failed(session, error); }
    }
  }

  document.addEventListener('play', event => {
    if (!page?.panel.enabled || location.pathname !== '/watch' ||
        new URLSearchParams(location.search).get('v') !== page.id) return;
    const player = document.querySelector('#movie_player');
    if (event.target !== player?.querySelector('video.html5-main-video') || isAd(player)) return;
    if (session?.awaitingFirstPlay) {
      session.awaitingFirstPlay = false;
      session.startupHold = true;
    }
    if (session?.startupHold) event.target.pause();
    else if (!session && preferencesReady && !page.stereoAttempted) {
      refreshPanel(player);
      autoStartStereo(page, player, start);
    }
  }, true);
  document.addEventListener('timeupdate', event => {
    if (!page?.panel.enabled) return;
    const { player, video } = mainMedia();
    if (event.target === video) checkLoop(page.panel, player, video);
  }, true);
  document.addEventListener('volumechange', event => {
    if (!page || session) return;
    const player = document.querySelector('#movie_player');
    if (event.target === player?.querySelector('video.html5-main-video')) {
      page.panel.displayMute(playerMuted(player, event.target));
    }
  }, true);
  document.addEventListener('bl-settings', event => {
    let saved;
    try { saved = JSON.parse(event.detail); } catch { return; }
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return;
    saved = { ...globalThis.bilingualListeningDefaults, ...saved };
    if (![saved.firstList, saved.secondList].every(list =>
      Array.isArray(list) && list.every(tag => typeof tag === 'string')) ||
      typeof saved.secondLanguage !== 'string') return;
    try {
      if (saved.locale) saved.locale = Intl.getCanonicalLocales(saved.locale)[0];
      if (saved.hintLanguage) saved.hintLanguage = Intl.getCanonicalLocales(saved.hintLanguage)[0];
    } catch { return; }
    const previous = preferences;
    const profileChanged = previous.languageProfile !== saved.languageProfile || previous.locale !== saved.locale;
    preferences = saved;
    if (previous.locale !== saved.locale) languages = languageDisplay(saved.locale || 'uk');
    preferencesReady = true;
    if (!page) return;
    const panel = page.panel;
    setPanelEnabled(panel, page.panelChoice ?? (!panel.singleTrack && saved.panelEnabled === true));
    if (previous.locale !== saved.locale || previous.hintLanguage !== saved.hintLanguage) {
      const previousLabels = new Map(Object.keys(interfaceLabels).map(key => [displayText(key, previous), key]));
      function relabel(value) {
        if (previousLabels.has(value)) return ui(previousLabels.get(value));
        return value.split(' · ').map(part => previousLabels.has(part) ? ui(previousLabels.get(part)) : part).join(' · ');
      }
      for (const control of panel.section.querySelectorAll?.('button,[aria-label],[title]') || []) {
        const key = previousLabels.get(control.textContent);
        if (key && control.tagName === 'BUTTON' && !control.childElementCount) control.textContent = ui(key);
        if (control.title) control.title = relabel(control.title);
        const aria = control.getAttribute('aria-label');
        if (aria) control.setAttribute('aria-label', relabel(aria));
      }
      panel.brand.lang = saved.locale || 'en';
      panel.brand.textContent = ui('Bilingual Listening');
      panel.ukButton.textContent = panel.ukButton.title = captionTitle(saved);
      panel.signature = '';
      updateLabels(panel);
      panel.captionTags = null;
    }
    if (profileChanged || previous.ukrainianSubtitles !== saved.ukrainianSubtitles) {
      panel.ukrainianSubtitles = saved.ukrainianSubtitles;
      panel.ukButton.setAttribute('aria-pressed', String(panel.ukrainianSubtitles));
    }
    const indices = [];
    for (const [i, prefix] of ['first','second'].entries()) {
      const mode = prefix + 'ListMode';
      if (profileChanged || previous[mode] !== saved[mode]) panel.modes[i] = Boolean(saved[mode]);
      const changed = profileChanged || previous[mode] !== saved[mode] ||
        JSON.stringify(previous[prefix+'List']) !== JSON.stringify(saved[prefix+'List']) ||
        (i === 1 && previous.secondLanguage !== saved.secondLanguage);
      panel.edButtons[i].setAttribute('aria-pressed', String(panel.modes[i]));
      if (changed) {
        delete panel.selects[i].dataset.userSelected;
        indices.push(i);
      }
    }
    if (panel.enabled && indices.length) applyPriorities(panel, indices);
  });
  document.dispatchEvent(new Event('bl-request-settings'));
  // yt-navigate-start on the desktop site, state-navigatestart on m.youtube.com.
  for (const type of ['yt-navigate-start', 'state-navigatestart']) document.addEventListener(type, () => {
    if (session && page) {
      page.resumeStartup = session.startupHold;
      page.stereoAttempted = false;
      stop();
    }
  });
  document.addEventListener('click', resumeStereoAfterGesture, true);
  document.addEventListener('keydown', resumeStereoAfterGesture, true);
  window.addEventListener('pagehide', () => stop());
  // An error in one step must not stop the panel for good: log it (once per message) and
  // go on with the next tick.
  const loggedErrors = new Set();
  let loggedStatus = '';
  setInterval(() => {
    try {
      update();
    } catch (error) {
      const key = String(error?.message ?? error);
      if (!loggedErrors.has(key)) {
        loggedErrors.add(key);
        console.error('[Bilingual Listening] update failed:', error);
      }
    }
    const status = page?.panel.status.textContent ?? '';
    if (status !== loggedStatus) {
      loggedStatus = status;
      if (status) log('status:', status);
    }
  }, 200);
  update();
})();
