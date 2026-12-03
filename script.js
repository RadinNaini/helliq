/* HelliQ Full */
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const FA = '۰۱۲۳۴۵۶۷۸۹';
const toFa = n => String(n).replace(/\d/g, d => FA[d]);
const shuffle = a => { const x=[...a]; for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];} return x; };
const showToast = (msg, ms=2500) => { const t=$('#toast'); t.textContent=msg; t.classList.remove('hidden'); clearTimeout(t._t); t._t=setTimeout(()=>t.classList.add('hidden'),ms); };
const showAchToast = (msg) => { const t=$('#achToast'); t.textContent=msg; t.classList.remove('hidden'); setTimeout(()=>t.classList.add('hidden'), 3200); };

const state = {
  mode: 'solo', practiceSub: 'drill', examTimed: true, useLives: true, useTimer: true, examType: 'عادی', examCount: 15, examChapters: [],
  grade: '7', subject: 'math',
  score: 0, lives: 3, round: 1, qIndex: 0,
  currentQs: [], currentQ: null, answered: null,
  timer: null, timeLeft: 20, maxTime: 20,
  soundOn: true, musicOn: true,
  theme: localStorage.getItem('helliq_theme')||'dark',
  skin: localStorage.getItem('helliq_skin')||'default',
  bankPoints: parseInt(localStorage.getItem('helliq_bank')||'0',10),
  usedIds: JSON.parse(localStorage.getItem('helliq_used')||'{}'),
  best: JSON.parse(localStorage.getItem('helliq_best')||'{}'),
  rankPoints: parseInt(localStorage.getItem('helliq_rank')||'0',10),
  wrongLog: JSON.parse(localStorage.getItem('helliq_wrongs')||'[]'),
  achievements: JSON.parse(localStorage.getItem('helliq_ach')||'{}'),
  weekly: JSON.parse(localStorage.getItem('helliq_weekly')||'{}'),
  lb: JSON.parse(localStorage.getItem('helliq_lb')||'{"solo":[],"practice":[],"duo":[]}'),
  roundStats: {correct:0,wrong:0,skip:0,skills:{}},
  helpsUsed: {}, streak: 0, totalCorrect: parseInt(localStorage.getItem('helliq_totalC')||'0',10),
  // duo
  duo: { score1:0, score2:0, lives1:3, lives2:3, q1:null, q2:null, ans1:null, ans2:null, done1:false, done2:false, t1:null, t2:null, time1:20, time2:20 },
  dynamicHard: false,
  username: localStorage.getItem('helliq_user') || '',
  avatar: localStorage.getItem('helliq_avatar') || '😎',
  duoNames: { p1: '', p2: '' },
  duoAvatars: { p1: '😎', p2: '🦊' },
  duoControls: { left: 'keyboard', right: 'mouse' }, // left=p1 side in RTL display careful

  lifeCost: 15,
};

const ACHIEVEMENTS = [
  {id:'streak_3', name:'سه روز پشت‌سرهم', desc:'۳ روز پیاپی بازی کن', icon:'🔥'},
  {id:'streak_7', name:'یک هفته تمام', desc:'۷ روز پیاپی بازی کن', icon:'🌟'},
  {id:'streak_14', name:'دو هفته مداوم', desc:'۱۴ روز پیاپی بازی کن', icon:'💎'},
  {id:'streak_30', name:'یک ماه بی‌وقفه', desc:'۳۰ روز پیاپی بازی کن', icon:'👑'},
  {id:'story_end', name:'نجات‌دهندهٔ مدرسه', desc:'پایان ماجرای مدرسهٔ شناور را بخوان', icon:'🏫'},
  {id:'first_win', name:'اولین پیروزی', desc:'یک دور با حداقل ۴ درست تمام کن', icon:'🥇'},
  {id:'streak5', name:'آتشین', desc:'۵ جواب درست پشت‌سرهم', icon:'🔥'},
  {id:'math_master', name:'استاد ریاضی', desc:'۲۰ سوال ریاضی درست', icon:'📐'},
  {id:'no_life_lost', name:'شکست‌ناپذیر', desc:'یک دور بدون از دست دادن جان', icon:'🛡️'},
  {id:'bank_50', name:'پس‌انداز', desc:'۵۰ امتیاز در بانک داشته باش', icon:'💰'},
  {id:'exam_pass', name:'قبولی امتحان', desc:'امتحان را با حداقل ۶۰٪ تمام کن', icon:'📜'},
  {id:'duo_win', name:'رقیب‌شکن', desc:'در دو نفره برنده شو', icon:'⚔️'},
  {id:'explorer', name:'کاوشگر', desc:'هر ۷ درس را حداقل یک‌بار بازی کن', icon:'🧭'},
  {id:'perfect_round', name:'کامل', desc:'هر ۶ سوال یک دور را درست بزن', icon:'💎'},
  {id:'night_owl', name:'شب‌زنده‌دار', desc:'۱۰ دور بازی کن', icon:'🦉'},
];

const SUBJECT_LABELS = {"math": "📐 ریاضی", "science": "🔬 تجربی", "literature": "📖 ادبیات", "social": "🏛️ مطالعات", "english": "🔤 انگلیسی", "religious": "🕌 دینی", "geo": "🌍 جغرافیا"};
const GRADE_LABELS = {"7":"هفتم","8":"هشتم","9":"نهم"};
let roundsPlayed = parseInt(localStorage.getItem('helliq_rounds')||'0',10);
let subjectsPlayed = JSON.parse(localStorage.getItem('helliq_subj_played')||'[]');
let mathCorrect = parseInt(localStorage.getItem('helliq_mathC')||'0',10);

// ===== Question bank (loaded from questions.json) =====
let BANK = [];
let DESC = [];
function normalizeBank(list){
  const out = []; DESC = [];
  (Array.isArray(list) ? list : []).forEach(q => {
    if (q && q.type === 'desc' && typeof q.q === 'string' && typeof q.answer === 'string') { q.grade = String(q.grade); q.chapterKey = String(q.chapterKey || '0'); if (!Array.isArray(q.keys)) q.keys = []; if (!Array.isArray(q.tags)) q.tags = ['عادی']; DESC.push(q); return; }
    if (!q || !Array.isArray(q.options) || q.options.length < 2 || typeof q.q !== 'string') return;
    if (q.subject === 'physics' || q.subject === 'chemistry' || q.subject === 'biology') q.subject = 'science';
    q.grade = String(q.grade);
    if (!Array.isArray(q.tags)) q.tags = [];
    if (!q.tags.includes('عادی')) q.tags.push('عادی');
    if (!q.explain) q.explain = 'پاسخ صحیح «' + (q.options[q.correct] || '') + '» است. این موضوع مربوط به «' + (q.skill || '') + '» در ' + (q.chapter || '') + ' است. با مرور دوبارهٔ همان بخش کتاب، مفهوم را تثبیت کن.';
    if (!q.chapterKey) {
      const m = String(q.chapter || '').match(/([0-9۰-۹]+)/);
      q.chapterKey = m ? m[1].replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)) : '0';
    }
    q.chapterKey = String(q.chapterKey);
    out.push(q);
  });
  return out;
}
async function loadBank(){
  try {
    const r = await fetch('questions.json?v=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    BANK = normalizeBank(await r.json());
    if (!BANK.length) throw new Error('questions.json خالی است');
    window.__bankSource = 'questions.json';
  } catch (e) {
    // never bother the player: the same questions are also built into script.js
    console.info('questions.json could not be read (' + e.message + '); using the built-in copy.');
    window.__bankSource = 'built-in';
    BANK = normalizeBank(JSON.parse(JSON.stringify(typeof BANK_FALLBACK !== 'undefined' ? BANK_FALLBACK : [])));
    if (!BANK.length) { const el = document.getElementById('loadError'); if (el) el.classList.remove('hidden'); }
  }
}
// ===== Text / math formatting =====
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
// old-style data ("۸−") is converted to the normal form ("−۸")
function prepMath(src){
  let s = String(src || '');
  s = s.replace(/([0-9۰-۹])[−\-–]([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, '$1⁻$2');
  s = s.replace(/([0-9۰-۹]+(?:٫[0-9۰-۹]+)?)−(?![0-9۰-۹A-Za-z(√⁰¹²³⁴⁵⁶⁷⁸⁹])/g, '−$1');
  return s;
}
// Persian letters (not digits, not the Persian comma) — used to keep sets/tuples free of words
const NP = '\\u0600-\\u060B\\u060D-\\u066A\\u066C-\\u06EF\\u06FA-\\u06FF';
const MATH_RE = new RegExp(
  '(?:\\{[^{}' + NP + ']*\\}|\\|[^|\\n' + NP + ']+\\||\\([^()' + NP + ']*[،,][^()' + NP + ']*\\)|[0-9۰-۹a-zA-Z⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺()\\[\\]√π∞^×÷·+\\-−=*/.%٫°<>≤≥≈≠∩∪∅∈∉⊂⊆\\s])+', 'g');
const MATH_OPS = /[+\-−×÷*/=^√<>≤≥≈≠∩∪∈∉⊂⊆{}|%°⁰¹²³⁴⁵⁶⁷⁸⁹⁻()]/;
// splits a string into [{s, math}] — math parts must always be shown left-to-right
function splitMath(text){
  const src = String(text || '');
  const out = [];
  let last = 0, m;
  MATH_RE.lastIndex = 0;
  while ((m = MATH_RE.exec(src))) {
    const chunk = m[0];
    if (!chunk) { MATH_RE.lastIndex++; continue; }
    const t1 = chunk.trimEnd();
    const body = t1.trimStart();
    const lead = t1.length - body.length;
    const core = body.replace(/\.+$/, '');
    if (!core) continue;
    const hasDigit = /[0-9۰-۹]/.test(core), hasLatin = /[a-zA-Z]/.test(core);
    const isStruct = /[{|]/.test(core) || (/\(/.test(core) && /[،,]/.test(core));
    if (!(hasDigit || hasLatin || isStruct)) continue;
    if (!MATH_OPS.test(core) || /^[()\s]+$/.test(core)) continue;
    out.push({ s: src.slice(last, m.index + lead), math: false });
    out.push({ s: core, math: true });
    last = m.index + lead + core.length;
  }
  out.push({ s: src.slice(last), math: false });
  return out.filter(x => x.s !== '');
}
function formatQText(text){
  const src = prepMath(text);
  // English sentences (English lesson): show the whole text left-to-right
  if (!/[\u0621-\u064A\u0671-\u06D3]/.test(src) && /[A-Za-z]{2,}/.test(src)) {
    return '<span class="ltr-text" dir="ltr">' + esc(src) + '</span>';
  }
  return splitMath(src).map(sg => sg.math ? '<span class="math-ltr" dir="ltr">' + esc(sg.s) + '</span>' : esc(sg.s)).join('');
}
function setQuestionHTML(el, text){
  if(!el) return;
  el.innerHTML = formatQText(text);
}

// ===== Audio engine (Web Audio: effects play instantly, music is generated live) =====
let audioCtx, sfxBus, musicBus, musicSrc, masterComp;
const VOL = { sfx: parseFloat(localStorage.getItem('helliq_vol_sfx') || '0.9'), music: parseFloat(localStorage.getItem('helliq_vol_music') || '0.85') };
function makeImpulse(ctx, secs, decay){
  const len = Math.floor(ctx.sampleRate * secs), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * Math.pow(1 - i / len, decay); }
  }
  return buf;
}
function getCtx(){
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { audioCtx = new AC({ latencyHint: 'interactive' }); } catch (e) { audioCtx = new AC(); }
    masterComp = audioCtx.createDynamicsCompressor();
    masterComp.threshold.value = -16; masterComp.knee.value = 24; masterComp.ratio.value = 3; masterComp.attack.value = 0.005; masterComp.release.value = 0.25;
    masterComp.connect(audioCtx.destination);
    sfxBus = audioCtx.createGain(); sfxBus.gain.value = VOL.sfx; sfxBus.connect(masterComp);
    musicBus = audioCtx.createGain(); musicBus.gain.value = VOL.music;
    const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4800; lp.Q.value = 0.4;
    musicBus.connect(lp); lp.connect(masterComp);
    musicSrc = audioCtx.createGain(); musicSrc.gain.value = 1;
    const conv = audioCtx.createConvolver(); conv.buffer = makeImpulse(audioCtx, 3.2, 2.6);
    const wet = audioCtx.createGain(); wet.gain.value = 0.55;
    musicSrc.connect(musicBus); musicSrc.connect(conv); conv.connect(wet); wet.connect(musicBus);
  }
  return audioCtx;
}
function setVolumes(){
  if (sfxBus) sfxBus.gain.value = VOL.sfx;
  if (musicBus) musicBus.gain.value = VOL.music;
  if (customAudio) customAudio.volume = Math.min(1, 0.25 + VOL.music * 0.6);
}
// one soft note: sine + optional bright partial, quick attack, smooth decay
function noiseBurst(t, dur, o){
  const ctx = audioCtx, len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f0, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur); f.Q.value = o.q || 1;
  const g = ctx.createGain(); g.gain.value = o.vol || 0.12; src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t);
}
function wobble(t, f, dur, o){
  const ctx = audioCtx, osc = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), v = o.vol || 0.2;
  osc.type = o.type || 'triangle'; osc.frequency.setValueAtTime(f, t); if (o.bend) osc.frequency.exponentialRampToValueAtTime(f * o.bend, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.setValueAtTime(v, t + dur * 0.65); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  lfo.frequency.value = o.rate || 26; lg.gain.value = v * 0.8; lfo.connect(lg); lg.connect(g.gain);
  osc.connect(g); g.connect(sfxBus); osc.start(t); lfo.start(t); osc.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
}
function tone(t, f, dur, o){
  o = o || {};
  const ctx = audioCtx, g = ctx.createGain(), osc = ctx.createOscillator();
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
  if (o.bend) osc.frequency.exponentialRampToValueAtTime(f * o.bend, t + dur * 0.9);
  const v = o.vol == null ? 0.2 : o.vol;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.attack || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(o.dest || sfxBus);
  osc.start(t); osc.stop(t + dur + 0.05);
  if (o.harm) {
    const g2 = ctx.createGain(), o2 = ctx.createOscillator();
    o2.type = 'sine'; o2.frequency.setValueAtTime(f * (o.ratio || 2), t);
    g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(v * o.harm, t + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.55);
    o2.connect(g2); g2.connect(o.dest || sfxBus); o2.start(t); o2.stop(t + dur);
  }
}
const SFX = {
  click:  t => { tone(t, 820, 0.07, { vol: 0.17, bend: 1.5, harm: 0.25 }); },
  select: t => { tone(t, 660, 0.08, { vol: 0.15, harm: 0.3 }); tone(t + 0.055, 990, 0.1, { vol: 0.15, harm: 0.3 }); },
  mode:   t => { tone(t, 523, 0.14, { vol: 0.14, harm: 0.4 }); tone(t + 0.03, 784, 0.16, { vol: 0.12, harm: 0.4 }); },
  theme:  t => { tone(t, 392, 0.22, { vol: 0.15, bend: 1.7, harm: 0.3 }); },
  toggle: t => { tone(t, 700, 0.07, { vol: 0.14, bend: 1.25 }); },
  info:   t => { tone(t, 880, 0.12, { vol: 0.14, harm: 0.5, ratio: 2.76 }); },
  page:   t => { tone(t, 330, 0.12, { vol: 0.1, bend: 1.9 }); tone(t + 0.05, 740, 0.12, { vol: 0.1, harm: 0.4 }); },
  close:  t => { tone(t, 700, 0.12, { vol: 0.14, bend: 0.62, harm: 0.2 }); },
  exit:   t => { tone(t, 520, 0.16, { vol: 0.14, bend: 0.55 }); },
  locked: t => { tone(t, 196, 0.12, { vol: 0.2, type: 'triangle', bend: 0.9 }); tone(t + 0.11, 175, 0.16, { vol: 0.2, type: 'triangle', bend: 0.9 }); },
  next:   t => { tone(t, 740, 0.08, { vol: 0.14, harm: 0.3 }); },
  start:  t => { [523.25, 659.25, 783.99].forEach((f, i) => tone(t + i * 0.065, f, 0.2, { vol: 0.15, harm: 0.5, ratio: 2 })); },
  help:   t => { tone(t, 600, 0.1, { vol: 0.13, bend: 1.5, harm: 0.4 }); tone(t + 0.07, 1200, 0.16, { vol: 0.11, harm: 0.4 }); },
  tick:   t => { tone(t, 1000, 0.035, { vol: 0.07 }); },
  correct:t => { tone(t, 1046.5, 0.45, { vol: 0.16, harm: 0.45, ratio: 2.01 }); tone(t + 0.085, 1318.5, 0.5, { vol: 0.15, harm: 0.45 }); tone(t + 0.17, 1568, 0.6, { vol: 0.13, harm: 0.4 }); tone(t + 0.26, 2093, 0.7, { vol: 0.07, harm: 0.3 }); },
  wrong:  t => { wobble(t, 195, 0.34, { rate: 22, vol: 0.22, bend: 0.68 }); },
  win:    t => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(t + i * 0.11, f, 0.55, { vol: 0.15, harm: 0.5 })); tone(t + 0.5, 1318.5, 0.9, { vol: 0.13, harm: 0.5 }); },
  ach:    t => { [783.99, 987.77, 1174.66].forEach((f, i) => tone(t + i * 0.09, f, 0.6, { vol: 0.14, harm: 0.5, ratio: 2.4 })); },
  coin:   t => { tone(t, 1568, 0.1, { vol: 0.12, harm: 0.5 }); tone(t + 0.07, 2093, 0.3, { vol: 0.12, harm: 0.5 }); },
  streak: t => { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(t + i * 0.08, f, 0.5, { vol: 0.14, harm: 0.5 })); },
  buzz:   t => { wobble(t, 150, 0.17, { rate: 30, vol: 0.2 }); wobble(t + 0.21, 125, 0.22, { rate: 30, vol: 0.2, bend: 0.8 }); },
  tab:    t => { tone(t, 587, 0.09, { vol: 0.14, harm: 0.5, ratio: 2.01 }); tone(t + 0.04, 880, 0.12, { vol: 0.11, harm: 0.4 }); },
  open:   t => { noiseBurst(t, 0.2, { f0: 500, f1: 2400, vol: 0.06, q: 0.8 }); tone(t + 0.05, 740, 0.14, { vol: 0.12, harm: 0.4 }); },
  menu:   t => { noiseBurst(t, 0.22, { f0: 300, f1: 1500, vol: 0.06, q: 0.7 }); tone(t + 0.04, 523, 0.16, { vol: 0.12, harm: 0.4 }); tone(t + 0.1, 784, 0.16, { vol: 0.1, harm: 0.4 }); },
  tool:   t => { tone(t, 1000, 0.05, { vol: 0.1 }); tone(t + 0.055, 1500, 0.08, { vol: 0.1, harm: 0.3 }); },
  chip:   t => { tone(t, 480, 0.1, { vol: 0.14, bend: 1.9 }); tone(t + 0.06, 1100, 0.07, { vol: 0.07 }); },
  note:   t => { tone(t, 659, 0.2, { vol: 0.12, harm: 0.6, ratio: 2.4 }); tone(t + 0.09, 988, 0.28, { vol: 0.11, harm: 0.6, ratio: 2.4 }); },
  avatar: t => { tone(t, 440, 0.11, { vol: 0.13, bend: 1.4, harm: 0.3 }); tone(t + 0.07, 660, 0.13, { vol: 0.11 }); },
  trash:  t => { noiseBurst(t, 0.2, { type: 'lowpass', f0: 1800, f1: 300, vol: 0.14, q: 0.5 }); },
  upload: t => { tone(t, 600, 0.12, { vol: 0.12, bend: 1.5, harm: 0.3 }); tone(t + 0.08, 900, 0.14, { vol: 0.11, harm: 0.3 }); },
  download: t => { tone(t, 900, 0.12, { vol: 0.12, bend: 0.67, harm: 0.3 }); tone(t + 0.08, 600, 0.16, { vol: 0.11, harm: 0.3 }); },
  key:    t => { tone(t, 880 + Math.random() * 160, 0.045, { vol: 0.09 }); },
  keyop:  t => { tone(t, 520, 0.07, { vol: 0.12, harm: 0.4 }); },
  equals: t => { tone(t, 1175, 0.26, { vol: 0.14, harm: 0.5 }); tone(t + 0.07, 1568, 0.32, { vol: 0.12, harm: 0.5 }); },
  timer:  t => { tone(t, 880, 0.3, { vol: 0.15, harm: 0.4 }); tone(t + 0.28, 880, 0.3, { vol: 0.15, harm: 0.4 }); tone(t + 0.56, 1174.7, 0.7, { vol: 0.15, harm: 0.4 }); },
};
const UI_TYPES = new Set(['click','select','mode','theme','toggle','info','page','close','exit','locked','next','start','help','tab','open','menu','tool','chip','note','avatar','trash','upload','download','key','keyop','equals','buzz']);
const VIBE = { wrong: [130], buzz: [70, 50, 70], locked: [35], correct: [22], ach: [30, 40, 30] };
function playSoundRaw(type){
  const ctx = getCtx(); if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const fn = SFX[type] || SFX.click;
  try { fn(ctx.currentTime + 0.002); } catch (e) {}
  if (VIBE[type] && PREF && PREF.get('vibrate', '1') === '1' && navigator.vibrate) { try { navigator.vibrate(VIBE[type]); } catch (e) {} }
}
function playSound(type){
  if (!state.soundOn) return;
  // the sound for this tap already played on pointer-down — don't double it on click
  if (UI_TYPES.has(type) && performance.now() - (window.__uiSfxAt || 0) < 650) return;
  playSoundRaw(type);
}
const TOOL_IDS = new Set(['calcBtn', 'pomoBtn', 'formulaBtn', 'convBtn', 'tableBtn', 'dictBtn']);
function sfxFor(el){
  if (el.matches('.option-btn')) return null;
  if (el.matches('.ck')) { const k = el.dataset.k || ''; return /^[0-9.]$/.test(k) ? 'key' : k === '=' ? 'equals' : (k === 'C' || k === '⌫') ? 'trash' : 'keyop'; }
  if (el.matches('.modal-close, .n-x, [id^="close"], .exit-btn, .viewer-close')) return 'close';
  if (el.matches('.mode-btn')) return el.dataset.mode === 'compete' ? 'buzz' : 'tab';
  if (el.matches('#themeBtn')) return 'theme';
  if (el.matches('#musicBtn')) return 'note';
  if (el.matches('#soundBtn')) return 'toggle';
  if (el.matches('#moreBtn')) return 'menu';
  if (el.matches('#profileBtn')) return 'avatar';
  if (el.matches('.quick-chip')) return 'chip';
  if (el.matches('.hub-tile')) return 'tool';
  if (el.matches('.more-item')) return el.id === 'toolsBtn' ? 'menu' : 'open';
  if (el.matches('#startBtn, #duoStartBtn, #nextRoundBtn, #restartBtn, #dailyBtn, #pomoGo')) return 'start';
  if (el.matches('#nextBtn, #duoNextBtn')) return 'next';
  if (el.matches('.help-chip, .help-btn')) return 'help';
  if (el.matches('.map-cell.locked, .locked, .avatar-opt.locked')) return 'locked';
  if (el.matches('.n-del, .pdf-del, .song-del')) return 'trash';
  if (el.matches('.n-open, .ep-card, .back')) return 'page';
  if (el.matches('#repPdf, #reviewPdfBtn, .pdf-dl, #autoPdf, #viewerDl')) return 'download';
  if (el.matches('.note-upload, .music-upload')) return 'upload';
  if (el.matches('.seg-btn, .story-tab, .chip, .lb-tab, .sub-btn, .tab')) return 'tab';
  if (el.matches('.chk, input[type=checkbox], .switch-row')) return 'toggle';
  if (el.matches('.music-item, .avatar-opt, .pick-card, .chapter-chip, .exam-type, .picker-opt, .pt-el')) return 'select';
  if (el.matches('.icon-btn')) return 'info';
  return 'click';
}
document.addEventListener('pointerdown', function (e) {
  const c = getCtx(); if (c && c.state === 'suspended') c.resume();
  if (!state.soundOn) return;
  const el = e.target.closest && e.target.closest('button, a, label.chk, .music-item, .option-btn, .pick-card, [role="button"]');
  if (!el || el.disabled) return;
  const type = sfxFor(el); if (!type) return;
  window.__uiSfxAt = performance.now();
  playSoundRaw(type);
}, { capture: true, passive: true });

// ===== Generative calm music =====
// Every note is a short soft pluck or a slow swell — no constant drone, no low rumble.
const MUSIC = {
  calm:   { name:'مه آرام',      bpm:58, root:60, pent:[0,2,4,7,9],  prog:[[0,'M'],[9,'m'],[5,'M'],[7,'M']],  pad:1, arp:'piano',   arpP:0.7, lead:'bell',    leadP:0.22, bass:1 },
  forest: { name:'نسیم',         bpm:66, root:62, pent:[0,2,4,7,9],  prog:[[0,'M'],[10,'M'],[7,'M'],[0,'M']], pad:1, arp:'kalimba', arpP:0.75, lead:'kalimba', leadP:0.28, bass:0 },
  night:  { name:'شب آرام',      bpm:52, root:57, pent:[0,3,5,7,10], prog:[[0,'m'],[8,'M'],[3,'M'],[10,'M']], pad:1, arp:'piano',   arpP:0.5,  lead:'piano',   leadP:0.2,  bass:1 },
  focus:  { name:'تمرکز نرم',    bpm:76, root:63, pent:[0,2,4,7,9],  prog:[[0,'M'],[9,'m'],[5,'M'],[7,'M']],  pad:1, arp:'kalimba', arpP:0.85, lead:'bell',    leadP:0.08, bass:0 },
  soft:   { name:'پیانوی ملایم', bpm:62, root:65, pent:[0,2,4,7,9],  prog:[[0,'M'],[2,'m'],[10,'M'],[7,'M']], pad:0, arp:'piano',   arpP:0.8,  lead:'piano',   leadP:0.3,  bass:1 },
  energy: { name:'رود آرام',     bpm:84, root:67, pent:[0,2,4,7,9],  prog:[[0,'M'],[9,'m'],[5,'M'],[7,'M']],  pad:1, arp:'piano',   arpP:0.9,  lead:'kalimba', leadP:0.2,  bass:0 },
  pulse:  { name:'مهتاب',        bpm:56, root:62, pent:[0,3,5,7,10], prog:[[0,'m'],[10,'M'],[5,'M'],[7,'M']], pad:1, arp:'bell',    arpP:0.55, lead:'bell',    leadP:0.25, bass:0 },
};
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function voicePluck(t, f, vel, kind){
  const ctx = audioCtx, dest = (window.__musicDest || musicSrc);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(5000, f * 7); lp.connect(dest);
  if (kind === 'piano') {
    tone(t, f, 2.4, { vol: vel, attack: 0.01, harm: 0.28, ratio: 2, dest: lp });
    tone(t, f * 3, 0.7, { vol: vel * 0.07, attack: 0.005, dest: lp });
  } else if (kind === 'kalimba') {
    tone(t, f, 1.5, { vol: vel * 0.95, attack: 0.004, harm: 0.18, ratio: 2.76, dest: lp });
  } else { // bell
    tone(t, f, 3.2, { vol: vel * 0.8, attack: 0.004, harm: 0.12, ratio: 2.4, dest: lp });
    tone(t, f * 5.4, 0.9, { vol: vel * 0.03, attack: 0.003, dest: lp });
  }
}
function voicePad(t, freqs, dur){
  const ctx = audioCtx, dest = (window.__musicDest || musicSrc);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.connect(dest);
  freqs.forEach(f => [-3, 3].forEach(det => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.03, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.2);
    o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + 1.4);
  }));
}
let gen = null;
function stopGenerative(fast){
  if (!gen) return;
  const g = gen; gen = null;
  clearInterval(g.timer);
  try { const now = audioCtx.currentTime; g.out.gain.cancelScheduledValues(now); g.out.gain.setValueAtTime(Math.max(0.0001, g.out.gain.value), now); g.out.gain.exponentialRampToValueAtTime(0.0001, now + (fast ? 0.25 : 1.2)); } catch (e) {}
  setTimeout(() => { try { g.out.disconnect(); } catch (e) {} }, fast ? 400 : 1600);
}
function startGenerative(id){
  const ctx = getCtx(); if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  stopGenerative(true);
  const cfg = MUSIC[id] || MUSIC.calm, stepDur = 60 / cfg.bpm / 2;
  const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, ctx.currentTime);
  out.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 2.2); out.connect(musicSrc);
  window.__musicDest = out;
  const st = { id, cfg, out, step: 0, next: ctx.currentTime + 0.25, mel: 2, last: -1 };
  const penta = []; for (let o = -1; o <= 1; o++) cfg.pent.forEach(p => penta.push(cfg.root + 12 + p + 12 * o));
  penta.sort((a, b) => a - b);
  const chordNotes = (deg, q, oct) => { const r = cfg.root + deg + oct; return (q === 'm' ? [0, 3, 7] : [0, 4, 7]).map(i => r + i); };
  const schedule = (step, t) => {
    const pos = step % 8, bar = Math.floor(step / 8), [deg, q] = cfg.prog[bar % cfg.prog.length];
    const human = () => (Math.random() - 0.5) * 0.016;
    if (pos === 0) {
      if (cfg.pad) voicePad(t, chordNotes(deg, q, 0).map(mtof), stepDur * 8);
      if (cfg.bass) voicePluck(t, mtof(cfg.root + deg - 12), 0.2, 'piano');
    }
    if (pos === 4 && cfg.bass && Math.random() < 0.5) voicePluck(t, mtof(cfg.root + deg - 5), 0.1, 'piano');
    if (Math.random() < cfg.arpP) {
      const notes = chordNotes(deg, q, 12), seq = [0, 1, 2, 1, 0, 2, 1, 2][pos];
      voicePluck(t + human(), mtof(notes[seq] + (pos % 4 === 3 ? 12 : 0)), 0.1 + Math.random() * 0.05, cfg.arp);
    }
    if (pos % 2 === 0 && Math.random() < cfg.leadP) {
      st.mel = Math.max(0, Math.min(penta.length - 1, st.mel + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.7 ? 1 : 2)));
      if (st.mel === st.last) st.mel = Math.min(penta.length - 1, st.mel + 1);
      st.last = st.mel;
      voicePluck(t + human(), mtof(penta[st.mel]), 0.16 + Math.random() * 0.05, cfg.lead);
    }
  };
  const tick = () => { while (st.next < ctx.currentTime + 2.2) { schedule(st.step, st.next); st.next += stepDur; st.step++; } };
  tick(); st.timer = setInterval(tick, 250);
  gen = st;
}
function nextTrackAuto(){
  if (!state.musicOn || !state.soundOn) return;
  const order = (typeof albumOrder === 'function') ? albumOrder() : TRACK_ORDER.slice();
  let idx = order.indexOf(currentTrackId); if (idx < 0) idx = 0;
  startAmbient(order[(idx + 1) % order.length]);
}
const TRACK_ORDER = ['calm', 'forest', 'night', 'focus', 'soft', 'energy', 'pulse'];
const TRACKS = MUSIC;
const TRACK_DURATION = 170;
let trackTimer = null, currentTrackId = localStorage.getItem('helliq_track') || 'calm', musicPlaying = false, customAudio = null;
if (!MUSIC[currentTrackId] && !String(currentTrackId).startsWith('song:')) currentTrackId = 'calm';
function stopAmbient(){
  if (trackTimer) { clearTimeout(trackTimer); trackTimer = null; }
  if (customAudio) { try { customAudio.pause(); customAudio.currentTime = 0; } catch (_) {} }
  stopGenerative(false);
  musicPlaying = false; updateMusicUI();
}
function startAmbient(trackId){
  if (!state.soundOn || !state.musicOn) return;
  getCtx();
  if (trackTimer) { clearTimeout(trackTimer); trackTimer = null; }
  if (trackId === 'upload') trackId = (typeof SONGS !== 'undefined' && SONGS[0]) ? 'song:' + SONGS[0].id : 'calm';
  if (String(trackId).startsWith('song:')) { playSong(+String(trackId).slice(5)); return; }
  if (customAudio) { try { customAudio.pause(); } catch (_) {} }
  const id = MUSIC[trackId] ? trackId : 'calm';
  currentTrackId = id; localStorage.setItem('helliq_track', id);
  startGenerative(id);
  musicPlaying = true; updateMusicUI();
  trackTimer = setTimeout(() => { if (state.musicOn && state.soundOn) nextTrackAuto(); }, TRACK_DURATION * 1000);
}
function toggleMusic(){ if(state.musicOn&&state.soundOn) startAmbient(currentTrackId); else stopAmbient(); }
function updateMusicUI(){
  const hint=$('#musicHint'), playBtn=$('#musicPlayPause'), musicBtn=$('#musicBtn');
  const name=(typeof trackTitle==='function')?trackTitle(currentTrackId):((TRACKS[currentTrackId]||TRACKS.calm).name);
  if(hint) hint.textContent = musicPlaying&&state.musicOn ? ('در حال پخش: '+name) : 'متوقف';
  if(playBtn) playBtn.innerHTML = musicPlaying&&state.musicOn ? ic('pause')+' توقف' : ic('play')+' پخش';
  if(musicBtn) musicBtn.classList.toggle('active-music', musicPlaying&&state.musicOn);
  $$('.music-item[data-track]').forEach(el=>el.classList.toggle('active', el.dataset.track===currentTrackId));
}

// ===== Theme / Skin / Rank =====

function applyGlassLevel(v){
  let level = parseInt(v,10);
  if (isNaN(level)) level = 3;
  if (level > 10) level = Math.max(1, Math.min(10, Math.round(level / 1.8)));
  if (level < 1) level = 1;
  level = Math.max(1, Math.min(10, level));
  const t = (level - 1) / 9; // 1 least glass, 10 most glass
  const blur = (2 + t * 16).toFixed(1);
  const alpha = (0.06 + t * 0.20).toFixed(3);
  document.documentElement.style.setProperty('--glass-blur', blur + 'px');
  document.documentElement.style.setProperty('--glass-alpha', alpha);
  document.documentElement.style.setProperty('--glass-sat', (100 + t * 80).toFixed(0) + '%');
  localStorage.setItem('helliq_glass', String(level));
  const lab = document.getElementById('glassValLabel');
  if(lab) lab.textContent = toFa(level);
  const range = document.getElementById('glassRange');
  if(range) range.value = String(level);
}
applyGlassLevel(localStorage.getItem('helliq_glass2')||'10');

function applyTheme(){
  document.documentElement.setAttribute('data-theme', state.theme);
  const tb=document.getElementById('themeBtn'); if(tb && typeof setIc==='function') setIc(tb, state.theme==='dark'?'sun':'moon');
  localStorage.setItem('helliq_theme',state.theme);
}
function applySkin(){
  const app=document.getElementById('app'); if(app) app.setAttribute('data-skin', state.skin);
  localStorage.setItem('helliq_skin',state.skin);
}
function getRank(){ const p=state.rankPoints; if(p>=500)return'استاد 👑'; if(p>=300)return'حرفه‌ای 🔥'; if(p>=150)return'پیشرفته ⭐'; if(p>=50)return'متوسط 📘'; return'مبتدی 🌱'; }
function saveBank(){ localStorage.setItem('helliq_bank', String(state.bankPoints)); }
function updateHUD(){
  $('#bankPoints').textContent=toFa(state.bankPoints);
  const key=`${state.grade}_${state.subject}`;
  $('#bestScore').textContent=toFa(state.best[key]||0);
  $('#playerRank').textContent=getRank();
  try{ applyRankFrame(); updateStreakUI(); if(BG.cv && BG.subj!==state.subject){ BG.subj=state.subject; bgTheme(state.subject); } }catch(_){}
}
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  const el=document.getElementById(id);
  if(el) el.classList.add('active');
  const main=document.querySelector('.main');
  if(main) main.classList.toggle('duo-wide', id==='duoScreen');
}

// ===== Achievements =====
function unlockAch(id){
  if(state.achievements[id]) return;
  state.achievements[id]=true;
  localStorage.setItem('helliq_ach', JSON.stringify(state.achievements));
  const a=ACHIEVEMENTS.find(x=>x.id===id);
  if(a){ playSound('ach'); notify('🏅','دستاورد جدید: '+a.name,a.desc,'ach'); }
}
function checkAchievements(){
  if(state.roundStats.correct>=4) unlockAch('first_win');
  if(state.streak>=5) unlockAch('streak5');
  if(mathCorrect>=20) unlockAch('math_master');
  if(state.roundStats.wrong===0 && state.roundStats.skip===0 && state.roundStats.correct>=6 && !isExam()) unlockAch('perfect_round');
  if(state.roundStats.wrong===0 && state.lives===3 && state.mode==='solo') unlockAch('no_life_lost');
  if(state.bankPoints>=50) unlockAch('bank_50');
  if(roundsPlayed>=10) unlockAch('night_owl');
  if(subjectsPlayed.length>=7) unlockAch('explorer');
}
function renderAchList(){
  const el=$('#achList'); el.innerHTML='';
  ACHIEVEMENTS.forEach(a=>{
    const unlocked=!!state.achievements[a.id];
    el.innerHTML+=`<div class="ach-item ${unlocked?'unlocked':''}"><span class="medal">${a.icon}</span><div><div class="ach-name">${a.name}</div><div class="ach-desc">${a.desc}</div></div></div>`;
  });
}

// ===== Weekly stats =====
function logWeekly(correct, wrong){
  const day=new Date().toISOString().slice(0,10);
  if(!state.weekly[day]) state.weekly[day]={c:0,w:0};
  state.weekly[day].c+=correct; state.weekly[day].w+=wrong;
  localStorage.setItem('helliq_weekly', JSON.stringify(state.weekly));
}
function toJalaliSlash(iso){
  try {
    const g = new Date(iso + 'T12:00:00');
    let gy=g.getFullYear(), gm=g.getMonth()+1, gd=g.getDate();
    const g_d_m=[0,31,59,90,120,151,181,212,243,273,304,334];
    let gy2 = (gm > 2) ? (gy + 1) : gy;
    let days = 355666 + (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
    let jy = -1595 + (33 * Math.floor(days / 12053));
    days %= 12053;
    jy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    let jm, jd;
    if (days < 186) { jm = 1 + Math.floor(days / 31); jd = 1 + (days % 31); }
    else { jm = 7 + Math.floor((days - 186) / 30); jd = 1 + ((days - 186) % 30); }
    const mm = String(jm).padStart(2,'0');
    const dd = String(jd).padStart(2,'0');
    return toFa(mm) + '/' + toFa(dd);
  } catch(e) {
    try {
      const d = new Date(iso + 'T12:00:00');
      return toFa(String(d.getMonth()+1).padStart(2,'0')) + '/' + toFa(String(d.getDate()).padStart(2,'0'));
    } catch(_){ return iso; }
  }
}

function renderStats(){
  const el=$('#statsBody');
  const days=Object.keys(state.weekly).sort().slice(-7);
  if(!days.length){ el.innerHTML='<p style="color:var(--text-muted)">هنوز آماری نیست.</p>'; return; }
  let html='';
  days.forEach(d=>{
    const x=state.weekly[d]; const tot=x.c+x.w||1; const pct=Math.round(x.c/tot*100);
    html+=`<div class="skill-row"><span>${toJalaliSlash(d)}</span><span>${toFa(x.c)} درست / ${toFa(x.w)} غلط</span></div>
      <div class="skill-bar"><div class="skill-fill" style="width:${pct}%"></div></div>`;
  });
  el.innerHTML=html;
}

// ===== Leaderboard =====
function addLB(mode, entry){
  if(!state.lb[mode]) state.lb[mode]=[];
  state.lb[mode].unshift(entry);
  state.lb[mode]=state.lb[mode].slice(0,20);
  localStorage.setItem('helliq_lb', JSON.stringify(state.lb));
}
function renderLB(tab){
  const body=$('#lbBody');
  const refresh=$('#lbRefresh');
  if(refresh) refresh.classList.toggle('hidden', tab!=='duo');
  const list=state.lb[tab]||[];
  if(!list.length){ body.innerHTML='<p style="color:var(--text-muted)">هنوز رکوردی نیست.</p>'; return; }
  body.innerHTML=list.map((e,i)=>{
    if(tab==='duo'){
      const n1=e.n1||'بازیکن۱', n2=e.n2||'بازیکن۲';
      let win='';
      if(e.s1>e.s2) win=` <span class="lb-winner">🏆 ${n1}</span>`;
      else if(e.s2>e.s1) win=` <span class="lb-winner">🏆 ${n2}</span>`;
      else win=' <span class="lb-winner">🤝 مساوی</span>';
      return `<div class="lb-row"><span>${toFa(i+1)}. ${n1} ${toFa(e.s1)} — ${n2} ${toFa(e.s2)}${win}</span><span>${e.subj||''}</span></div>`;
    }
    const name=e.user||'مهمان';
    return `<div class="lb-row"><span>${toFa(i+1)}. ${name}: ${toFa(e.score)}</span><span>${e.grade||''} ${e.subj||''}</span></div>`;
  }).join('');
}

// ===== Question pick =====
function isExam(){ return state.mode==='practice' && state.practiceSub==='exam'; }
function getPool(){
  if(isSmart()) return smartPool();
  let pool=BANK.filter(q=>String(q.grade)===String(state.grade)&&q.subject===state.subject);
  if(!pool.length) pool=BANK.filter(q=>q.subject===state.subject);
  if(!pool.length) pool=[...BANK];
  if(state.isDaily){ const hard=pool.filter(q=>q.difficulty!=='آسان'); if(hard.length>=8) pool=hard; }
  if(isExam() && state.examType){
    const tagged=pool.filter(q=>(q.tags||[]).includes(state.examType));
    if(tagged.length >= Math.min(5, pool.length)) pool=tagged;
  }
  if(isExam() && state.examChapters && state.examChapters.length){
    const byCh=pool.filter(q=>state.examChapters.includes(String(q.chapterKey)));
    if(byCh.length>=3) pool=byCh;
  }
  if(state.dynamicHard || isExam()){
    const hard=pool.filter(q=>q.difficulty==='سخت');
    if(hard.length >= Math.min(8, pool.length/2)) pool = hard.concat(pool.filter(q=>q.difficulty!=='سخت'));
  }
  return pool;
}
function pickRoundQuestions(n=6){
  n = Math.max(1, parseInt(n,10)||6);
  const key=`${isSmart()?'smart':''}${state.grade}_${state.subject}_${isExam()?'exam':'n'}_${state.examType||'x'}_${(state.examChapters||[]).join('-')}`;
  let pool=getPool();
  let used=state.usedIds[key]||[];
  let unused=pool.filter(q=>!used.includes(q.id));
  if(unused.length < n){
    // reset used for this key and allow reuse to fulfill count
    used=[];
    unused=[...pool];
  }
  let selected=shuffle(unused).slice(0, Math.min(n, unused.length));
  // if still short (tiny bank), recycle with shuffle of full pool
  if(selected.length < n && pool.length){
    const need = n - selected.length;
    const extra = shuffle(pool).slice(0, need);
    const ids=new Set(selected.map(q=>q.id));
    extra.forEach(q=>{ if(!ids.has(q.id)){ selected.push(q); ids.add(q.id);} });
    // last resort: allow duplicates conceptually by cloning more from pool
    while(selected.length < n && pool.length){
      selected.push(pool[selected.length % pool.length]);
    }
  }
  selected.forEach(q=>{ if(!used.includes(q.id)) used.push(q.id); });
  state.usedIds[key]=used; localStorage.setItem('helliq_used',JSON.stringify(state.usedIds));
  return selected.slice(0,n);
}


// ===== Solo / Practice Game =====

const AVATARS_ALL = ['😎','🤓','🦊','🐼','🐯','🐸','🦄','🚀','⚡','🌟','🐱','🐶','🦁','🐵','🐙','🦋','🌈','🎯','🎮','📚','🔥','💎','🌙','☀️','🎵','🏆','👾','🤖','🧠','💡','🎪','🎨','⚽','🏀','🎓','🧿','👻','🎃','🍔','🍕','🌮','🍩','🍉','🍇','🌸','🍀','🪐','❄️'];
let duoAvatar1 = '😎';
let duoAvatar2 = '🦊';

function renderDuoAvatarPick(containerId, which){
  const box = document.getElementById(containerId);
  if(!box) return;
  const selected = which===1 ? duoAvatar1 : duoAvatar2;
  // show a subset for compact UI
  const list = AVATARS_ALL.slice(0, 16);
  box.innerHTML = list.map(a => `<button type="button" class="avatar-opt ${a===selected?'selected':''}" data-a="${a}">${avHTML(a)}</button>`).join('');
  box.querySelectorAll('.avatar-opt').forEach(b => {
    b.onclick = () => {
      if(which===1) duoAvatar1 = b.dataset.a; else duoAvatar2 = b.dataset.a;
      playSound('select');
      renderDuoAvatarPick(containerId, which);
    };
  });
}

function openDuoGate(){
  try {
    const gate = document.getElementById('duoGate');
    const u1 = document.getElementById('duoUser1');
    const u2 = document.getElementById('duoUser2');
    if (!gate) {
      state.duoNames = { p1: state.username || 'بازیکن ۱', p2: 'بازیکن ۲' };
      state.duoAvatars = { p1: duoAvatar1, p2: duoAvatar2 };
      startDuo();
      return;
    }
    if (u1) u1.value = state.username || '';
    if (u2) u2.value = '';
    duoAvatar1 = state.avatar || '😎';
    duoAvatar2 = '🦊';
    renderDuoAvatarPick('duoAvatarPick1', 1);
    renderDuoAvatarPick('duoAvatarPick2', 2);
    gate.classList.remove('hidden');
  } catch (err) {
    console.error('openDuoGate', err);
    state.duoNames = { p1: state.username || 'بازیکن ۱', p2: 'بازیکن ۲' };
    state.duoAvatars = { p1: '😎', p2: '🦊' };
    startDuo();
  }
}

window.openDuoGate = openDuoGate;


function readPlayOptions(){
  const timedEl = document.getElementById('optTimed') || document.getElementById('examTimed');
  const livesEl = document.getElementById('optLives');
  if (state.mode === 'solo') {
    state.useTimer = true;
    state.useLives = true;
  } else if (state.mode === 'practice') {
    if (state.practiceSub === 'exam') {
      state.useTimer = timedEl ? timedEl.checked : true;
      state.useLives = livesEl ? livesEl.checked : false;
    } else {
      state.useTimer = timedEl ? timedEl.checked : true;
      state.useLives = isSmart() ? false : (livesEl ? livesEl.checked : true);
    }
  } else if (state.mode === 'duo') {
    state.useTimer = true;
    state.useLives = true;
  }
}

function startGame(){
  state.isDaily=false;
  if(state.mode==='compete'){ playSound('locked'); openModeOverlay(); return; }
  if(state.mode==='duo'){ playSound('start'); openDuoGate(); return; }
  readPlayOptions();
  if(isSmart() && smartPool().length<3){ playSound('locked'); showToast('در این درس و پایه حداقل ۳ سوال غلط لازم است'); updateSmartHint(); return; }
  if(examKindIsDesc()){ if(!descPool().length){ playSound('locked'); showToast('برای این ترکیب سوال تشریحی نداریم'); return; } startDescExam(); return; }

  state.score=0; state.round=1; state.roundLog=[];
  state.lives = state.useLives ? 3 : 99;
  state.helpsUsed={}; state.roundStats={correct:0,wrong:0,skip:0,skills:{}};
  state.currentQs = isSmart() ? smartSelect(Math.max(1, Math.min(parseInt(state.smartCount,10)||10, smartPool().length))) : pickRoundQuestions(isExam()?Math.max(1,Math.min(parseInt(state.examCount,10)||15, getPool().length)):6);
  state.qIndex=0; state.streak=0;
  wkAddUnique('subjects', state.subject);
  if(!subjectsPlayed.includes(state.subject)){ subjectsPlayed.push(state.subject); localStorage.setItem('helliq_subj_played',JSON.stringify(subjectsPlayed)); }
  updateHUD(); showScreen('gameScreen');
  const showLives = state.useLives;
  const livesRow = document.getElementById('livesRow');
  if(livesRow){
    livesRow.style.display = showLives ? '' : 'none';
    if(showLives) livesRow.textContent = '❤️❤️❤️';
  }
  const helpsBar = document.getElementById('helpsBar');
  if(helpsBar) helpsBar.style.display = (isExam()) ? 'none' : 'flex';
  loadQuestion(); toggleMusic();
}

function loadQuestion(){
  if(state.qIndex>=state.currentQs.length){ endRound(); return; }
  if(state.qIndex===0){ state.roundLog=[]; state.smartMastered=0; state.wasDaily=false; }
  const q=state.currentQs[state.qIndex];
  state.answered=null;
  const indices=shuffle([0,1,2,3]);
  const newOptions=indices.map(i=>q.options[i]);
  const newCorrect=indices.indexOf(q.correct);
  state.currentQ={...q, options:newOptions, correct:newCorrect, _origCorrect:q.correct};
  setQuestionHTML(document.getElementById('questionText'), q.q);
  $('#qChapter').textContent=q.chapter; $('#qSkill').textContent=q.skill; $('#qDiff').textContent=q.difficulty;
  const srcEl=document.getElementById('qSource');
  if(srcEl){
    if(q.source){ srcEl.textContent=q.source; srcEl.classList.remove('hidden'); }
    else { srcEl.textContent=''; srcEl.classList.add('hidden'); }
  }
  $('#feedback').textContent=''; $('#feedback').className='feedback';
  $('#explainBox').classList.add('hidden'); $('#nextBtn').classList.add('hidden');
  $('#score').textContent=toFa(state.score); $('#roundNum').textContent=toFa(state.round);
  { const rs=$('#roundNum').parentElement; if(rs) rs.style.display = isExam()?'none':''; } $('#qNum').textContent=toFa(state.qIndex+1);
  const qt=document.getElementById('qTotal'); if(qt) qt.textContent=toFa(state.currentQs.length);
  const lrLive=document.getElementById('livesRow');
  if(state.isDaily){ state.useLives=false; if(lrLive) lrLive.style.display='none'; }
  else if(state.useLives){ if(lrLive){ lrLive.style.display=''; lrLive.textContent='❤️'.repeat(Math.min(3,state.lives))+'🖤'.repeat(Math.max(0,3-state.lives)); } }
  else if(lrLive){ lrLive.style.display='none'; }
  const img=$('#qImage');
  if(q.image){ img.innerHTML=q.image; img.classList.remove('hidden'); } else { img.classList.add('hidden'); img.innerHTML=''; }
  const optsEl=$('#options'); optsEl.innerHTML='';
  newOptions.forEach((opt,i)=>{
    const btn=document.createElement('button'); btn.className='option-btn';
    btn.innerHTML=`<span class="opt-num">${toFa(i+1)}</span><span>${formatQText(opt)}</span>`;
    btn.onclick=()=>selectOption(i); optsEl.appendChild(btn);
  });
  // reset helps visibility
  $$('.help-chip').forEach(h=>{ h.disabled=!!state.helpsUsed[h.dataset.help]; h.style.visibility='visible'; });
  if (!state.useTimer) state.maxTime = 999;
  else state.maxTime = q.difficulty==='سخت' ? 25 : (q.difficulty==='آسان' ? 15 : 20);
  state.timeLeft=state.maxTime; updateTimerUI();
  clearInterval(state.timer);
  if(state.maxTime<900){
    state.timer=setInterval(()=>{
      state.timeLeft--; updateTimerUI();
      if(state.timeLeft<=5&&state.timeLeft>0) playSound('tick');
      if(state.timeLeft<=0){ clearInterval(state.timer); handleTimeout(); }
    },1000);
  } else { $('#timerText').textContent='∞'; $('#timerBar').style.width='100%'; }
}

function updateTimerUI(){ $('#timerBar').style.width=Math.max(0,state.timeLeft/state.maxTime*100)+'%'; $('#timerText').textContent=toFa(Math.max(0,state.timeLeft)); }

function selectOption(idx){
  if(state.answered!==null) return;
  state.answered=idx; clearInterval(state.timer);
  const q=state.currentQ; const btns=$$('#options .option-btn'); btns.forEach(b=>b.disabled=true);
  const skill=q.skill; if(!state.roundStats.skills[skill]) state.roundStats.skills[skill]={correct:0,total:0};
  state.roundStats.skills[skill].total++;
  recordAnswer(q, idx===q.correct);
  const explain=$('#explainBox');
  if(idx===q.correct){
    btns[idx].classList.add('correct'); { const r=btns[idx].getBoundingClientRect(); confetti(r.left+r.width/2, r.top+r.height/2, 22, 5); const sc=$('#score'); sc.classList.remove('pop'); void sc.offsetWidth; sc.classList.add('pop'); }
    if(isSmart()) smartMark(q);
    $('#feedback').textContent='آفرین! درست ✅'; $('#feedback').className='feedback ok';
    playSound('correct'); state.streak++;
    const pts=q.difficulty==='سخت'?15:10;
    state.score+=pts; state.rankPoints+=pts; state.bankPoints+=pts; state.totalCorrect++;
    if(state.subject==='math'){ mathCorrect++; localStorage.setItem('helliq_mathC',String(mathCorrect)); }
    state.roundStats.correct++; state.roundStats.skills[skill].correct++; try{ markDailySubjectCorrect(); }catch(_){}
    wkInc('correct');
    explain.innerHTML='✅ عالی. '+formatQText(q.explain); explain.classList.remove('hidden');
  } else {
    btns[idx].classList.add('wrong'); btns[q.correct].classList.add('correct'); rankPenalty(isSmart()?1:3);
    { const qc=document.querySelector('.question-card'); if(qc){ qc.classList.remove('shake'); void qc.offsetWidth; qc.classList.add('shake'); } }
    $('#feedback').textContent='اشتباه ❌'; $('#feedback').className='feedback bad';
    playSound('wrong'); state.streak=0;
    state.roundStats.wrong++;
    state.wrongLog=state.wrongLog.filter(w=>w.q!==q.q);
    state.wrongLog.unshift({q:q.q, id:q.id, t:Date.now(), correct:q.options[q.correct], correctOpt:q.correct, chosen:q.options[idx], explain:q.explain, chapter:q.chapter, source:q.source||'', subject:state.subject, grade:state.grade, mode: state.isDaily?'daily':(isExam()?'exam':state.mode), skill:q.skill});
    state.wrongLog=state.wrongLog.slice(0,50); localStorage.setItem('helliq_wrongs',JSON.stringify(state.wrongLog));
    explain.innerHTML='❌ پاسخ درست: <b>'+formatQText(q.options[q.correct])+'</b><br>'+formatQText(q.explain); explain.classList.remove('hidden');
    if(state.useLives && !state.isDaily){
      state.score=Math.max(0,state.score-10); state.lives=Math.max(0,state.lives-1);
      const lr=document.getElementById('livesRow');
      if(lr) lr.textContent='❤️'.repeat(Math.min(3,state.lives))+'🖤'.repeat(Math.max(0,3-state.lives));
      if(state.lives<=0){ setTimeout(()=>offerLifeOrEnd(), 600); return; }
    } else {
      state.score=Math.max(0,state.score-10);
    }
  }
  saveBank(); localStorage.setItem('helliq_rank',String(state.rankPoints)); localStorage.setItem('helliq_totalC',String(state.totalCorrect));
  $('#score').textContent=toFa(state.score); $('#nextBtn').classList.remove('hidden');
  if(state.streak>=5) unlockAch('streak5');
  runTaskCheck();
  // dynamic difficulty
  if(state.roundStats.correct>=4 && state.roundStats.wrong===0) state.dynamicHard=true;
}

function handleTimeout(){
  if(state.answered!==null) return;
  state.answered=-1; const q=state.currentQ;
  $$('#options .option-btn').forEach(b=>b.disabled=true);
  $$('#options .option-btn')[q.correct].classList.add('correct');
  $('#feedback').textContent='زمان تمام ⏰'; $('#feedback').className='feedback bad'; playSound('wrong');
  state.roundStats.skip++; state.streak=0; recordAnswer(q,false); rankPenalty(2);
  const explain=$('#explainBox');
  explain.innerHTML='⏰ پاسخ درست: <b>'+formatQText(q.options[q.correct])+'</b><br>'+formatQText(q.explain); explain.classList.remove('hidden');
  if(state.useLives && !state.isDaily){ state.lives=Math.max(0,state.lives-1);
    const lr=document.getElementById('livesRow');
    if(lr) lr.textContent='❤️'.repeat(Math.min(3,state.lives))+'🖤'.repeat(Math.max(0,3-state.lives));
    if(state.lives<=0){ setTimeout(()=>offerLifeOrEnd(),600); return; } }
  $('#nextBtn').classList.remove('hidden');
}

function offerLifeOrEnd(){
  if (state.isDaily) { const nb=document.getElementById('nextBtn'); if(nb) nb.classList.remove('hidden'); return; }
  if (!state.useLives) { endRound(true); return; }
  const cost = 15;
  state.lifeCost = cost;
  const costEl = document.getElementById('lifeCostShow');
  const bankEl = document.getElementById('lifeBankShow');
  const buyBtn = document.getElementById('buyLifeBtn');
  const modal = document.getElementById('lifeModal');
  const timerText = document.getElementById('lifeTimerText');
  const timerBar = document.getElementById('lifeTimerBar');
  if (costEl) costEl.textContent = toFa(cost);
  if (bankEl) bankEl.textContent = toFa(state.bankPoints);
  if (buyBtn) buyBtn.style.display = '';
  if (!modal) { endRound(true); return; }
  modal.classList.remove('hidden');
  let left = 15;
  if (timerText) timerText.textContent = toFa(left);
  if (timerBar) timerBar.style.width = '100%';
  clearInterval(modal._iv);
  modal._iv = setInterval(() => {
    left--;
    if (timerText) timerText.textContent = toFa(Math.max(0, left));
    if (timerBar) timerBar.style.width = (Math.max(0, left) / 15 * 100) + '%';
    if (left <= 0) {
      clearInterval(modal._iv);
      modal.classList.add('hidden');
      endRound(true);
    }
  }, 1000);
}


function useHelp(type){
  if(isExam() || state.answered!==null) return;
  if(state.helpsUsed[type]) return;
  if(state.bankPoints<5){ showToast('امتیاز بانک کافی نیست'); return; }
  state.bankPoints-=5; saveBank(); updateHUD(); state.helpsUsed[type]=true; playSound('help');
  const q=state.currentQ;
  if(type==='5050'){
    const wrongs=shuffle([0,1,2,3].filter(i=>i!==q.correct)).slice(0,2);
    $$('#options .option-btn').forEach((b,i)=>{ if(wrongs.includes(i)){ b.style.visibility='hidden'; b.disabled=true; } });
  } else if(type==='hint'){
    $('#explainBox').innerHTML='💡 راهنما: مهارت این سوال «'+q.skill+'» است از '+q.chapter; $('#explainBox').classList.remove('hidden');
  } else if(type==='skip'){
    clearInterval(state.timer); state.answered=-2; state.roundStats.skip++;
    $$('#options .option-btn').forEach(b=>b.disabled=true);
    $$('#options .option-btn')[q.correct].classList.add('correct');
    $('#feedback').textContent='رد شد'; $('#explainBox').innerHTML='پاسخ: <b>'+formatQText(q.options[q.correct])+'</b><br>'+formatQText(q.explain); $('#explainBox').classList.remove('hidden');
    $('#nextBtn').classList.remove('hidden');
  }
  $$('.help-chip').forEach(h=>{ if(h.dataset.help===type) h.disabled=true; });
}


function buildSummaryCard(){
  const el=document.getElementById('summaryCard');
  if(!el) return;
  const skills=state.roundStats.skills||{};
  const weak=Object.keys(skills).filter(sk=>{
    const s=skills[sk]; return s.total && (s.correct/s.total)<0.7;
  });
  const sub=SUBJECT_LABELS[state.subject]||state.subject;
  let html='<div style="font-weight:800;margin-bottom:8px">📋 جمع‌بندی '+(isExam()?'این امتحان':'این دور')+'</div>';
  html+=`<div>📚 درس: <b>${sub}</b> — پایه ${GRADE_LABELS[state.grade]||state.grade}</div>`;
  if(weak.length){
    html+=`<div style="margin-top:6px">💪 برای پیشرفت روی این موضوع‌ها کار کن:</div><ul style="margin:6px 0 8px 0;padding-right:18px">`;
    weak.slice(0,4).forEach(w=>{ html+=`<li>${w}</li>`; });
    html+='</ul>';
  } else {
    html+='<div style="margin-top:6px">🎉 در مهارت‌های این دور عملکرد خوبی داشتی!</div>';
  }
  // real educational playlist/search links
  const skillHint = (Object.keys(state.roundStats.skills||{})[0]||'');
  const qFa = encodeURIComponent((SUBJECT_LABELS[state.subject]||'') + ' پایه ' + (GRADE_LABELS[state.grade]||state.grade) + ' ' + skillHint + ' آموزش');
  const link = 'https://www.youtube.com/results?search_query=' + qFa;
  // legacy maps unused
  const ytMap={}; void ytMap;
  //
  html+=`<div style="margin-top:8px">🎬 ویدیوهای کمکی: <a href="${link}" target="_blank" rel="noopener">جستجوی یوتیوب مرتبط با این درس</a></div>`;
  html+=`<div style="margin-top:4px;font-size:.8rem;color:var(--text-muted)">📖 کتاب درسی همان پایه و فصل‌های علامت‌خورده را دوباره مرور کن.</div>`;
  el.innerHTML=html;
  el.classList.remove('hidden');
}

function todayKey(){
  const d = new Date();
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function lockDailyDone(){
  const k = todayKey();
  const st = JSON.parse(localStorage.getItem('helliq_daily')||'{}');
  st[k] = {done:true, score: state.score||0};
  localStorage.setItem('helliq_daily', JSON.stringify(st));
  localStorage.setItem('helliq_daily_done_'+k, '1');
  const chip=document.getElementById('dailyChallengeBtn');
  if(chip) chip.classList.add('done');
}
function endRound(force){
  state.wasDaily = !!state.isDaily;
  clearInterval(state.timer); $('#lifeModal').classList.add('hidden');
  if(state.isDaily){
    try { lockDailyDone(); } catch(e){}
    state.dailyDoneNow=true;
  }
  roundsPlayed++; localStorage.setItem('helliq_rounds',String(roundsPlayed));
  logWeekly(state.roundStats.correct, state.roundStats.wrong);
  const key=`${state.grade}_${state.subject}`;
  if(!state.isDaily && (state.mode==='solo'||state.mode==='practice') && state.score>(state.best[key]||0)){
    if(state.best[key]) notify('🎯','رکورد جدید!','بهترین امتیاز تو در این درس و پایه به '+toFa(state.score)+' رسید.','best');
    state.best[key]=state.score; localStorage.setItem('helliq_best',JSON.stringify(state.best));
  }
  if(!state.isDaily) addLB(state.mode==='practice'?'practice':'solo', {score:state.score, grade:state.grade, subj:state.subject, user:state.username||'مهمان', t:Date.now(), exam:isExam()});
  if(isExam()){
    const tot=state.roundStats.correct+state.roundStats.wrong+state.roundStats.skip;
    const pct=tot?Math.round(state.roundStats.correct/tot*100):0;
    if(pct>=60) unlockAch('exam_pass');
  }
  checkAchievements();
  $('#finalScore').textContent=toFa(state.score);
  $('#sumCorrect').textContent=toFa(state.roundStats.correct);
  $('#sumWrong').textContent=toFa(state.roundStats.wrong);
  $('#sumSkip').textContent=toFa(state.roundStats.skip);
  { const tot=state.roundStats.correct+state.roundStats.wrong+state.roundStats.skip; const pct=tot?Math.round(state.roundStats.correct/tot*100):0;
    $('#resultTitle').textContent = state.isDaily ? 'چالش روزانه تمام شد' : (isExam() ? 'امتحان تمام شد' : (isSmart() ? 'مرور هوشمند تمام شد' : 'دور تمام شد!'));
    $('#resultMessage').textContent = (pct>=80?'عالی 🌟':pct>=50?'خوب 💪':'تمرین بیشتر 📚') + (isExam() ? ('  —  نمره: '+toFa(pct)+'٪') : '');
    $('#resultIcon').textContent = pct>=70?'🏆':'📖'; }
  $('#duoResultBox').classList.add('hidden');
  // skill analysis
  const sa=$('#skillAnalysis'); let html='<h4>📊 تحلیل و ارزیابی</h4>';
  const skills=state.roundStats.skills; const weak=[];
  Object.keys(skills).forEach(sk=>{
    const s=skills[sk]; const pct=s.total?Math.round(s.correct/s.total*100):0;
    html+=`<div class="skill-row"><span>${sk}</span><span>${toFa(s.correct)} از ${toFa(s.total)}</span></div><div class="skill-bar"><div class="skill-fill" style="width:${pct}%"></div></div>`;
    if(pct<70) weak.push(sk);
  });
  html+=weak.length?`<p style="margin-top:8px">💡 بیشتر تمرین کن: <b>${weak.join('، ')}</b></p>`:`<p style="margin-top:8px">🎉 در مهارت‌های این دور عالی بودی!</p>`;
  sa.innerHTML=html; sa.classList.remove('hidden');
  if(state.isDaily){
    try {
      const k = todayKey();
      const st = JSON.parse(localStorage.getItem('helliq_daily')||'{}');
      st[k] = {done:true, score:state.score};
      localStorage.setItem('helliq_daily', JSON.stringify(st));
    } catch(e){}
    state.isDaily=false;
    state.dailyDoneNow=true;
    const nrb=document.getElementById('nextRoundBtn');
    if(nrb) nrb.classList.add('hidden');
    showToast('چالش روزانه تمام شد. امتیاز: '+toFa(state.score));
  } else {
    state.dailyDoneNow=false;
    const nrb=document.getElementById('nextRoundBtn');
    if(nrb){ nrb.classList.remove('hidden'); nrb.textContent = isExam() ? 'امتحان بعدی 📝' : (isSmart() ? 'مرور بعدی 🎯' : 'دور بعدی 🔥'); }
  }
  if(isExam()) wkInc('exam');
  if(state.useLives && state.lives===3 && state.roundStats.wrong===0) { const d=dayc(); d.noloss=true; saveDayc(d); }
  buildSummaryCard(); playSound('win'); showScreen('resultScreen'); updateHUD(); rankWatch(); { const t0=state.roundStats.correct+state.roundStats.wrong+state.roundStats.skip; taskEvent('round',{correct:state.roundStats.correct,wrong:state.roundStats.wrong,pct:t0?Math.round(state.roundStats.correct/t0*100):0,smart:isSmart(),exam:isExam()}); const pr=document.getElementById('examPdfRow'); if(pr) pr.classList.toggle('hidden', !(isExam()&&state.examKind!=='desc')); }
  { const tt=state.roundStats.correct+state.roundStats.wrong+state.roundStats.skip; if(tt && state.roundStats.correct/tt>=0.7) setTimeout(bigConfetti,250); touchStreak(); if(!isSmart()) storyRound(state.subject, state.roundStats.correct, tt); updateSmartHint(); }
}

// ===== DUO =====
function startDuo(){
  if(!state.duoRound) state.duoRound = 0;
  const labs=document.querySelectorAll('.duo-label');
  if(labs[0]) labs[0].innerHTML = avHTML((state.duoAvatars&&state.duoAvatars.p1)||'😎') + ' ' + esc(state.duoNames.p1||'بازیکن ۱');
  if(labs[1]) labs[1].innerHTML = avHTML((state.duoAvatars&&state.duoAvatars.p2)||'🦊') + ' ' + esc(state.duoNames.p2||'بازیکن ۲');
  state.duo={score1:0,score2:0,lives1:3,lives2:3,q1:null,q2:null,ans1:null,ans2:null,done1:false,done2:false,t1:null,t2:null,time1:16,time2:16,max1:16,max2:16};
  // 12 unique questions -> 6 each player, never the same pair
  const twelve = pickRoundQuestions(12);
  const uniq = [];
  const seen = new Set();
  twelve.forEach(q=>{ if(!seen.has(q.id)){ seen.add(q.id); uniq.push(q); }});
  while(uniq.length < 12){
    const more = shuffle(getPool()).find(q=>!seen.has(q.id));
    if(!more) break;
    seen.add(more.id); uniq.push(more);
  }
  state.duoQs1 = uniq.slice(0,6);
  state.duoQs2 = uniq.slice(6,12);
  if(state.duoQs2.length < 6){
    const extra = shuffle(getPool().filter(q=>!seen.has(q.id)));
    state.duoQs2 = state.duoQs2.concat(extra).slice(0,6);
  }
  // if still short, pad from pool with different ids when possible
  while(state.duoQs1.length < 6) state.duoQs1.push(shuffle(getPool())[0]);
  while(state.duoQs2.length < 6) state.duoQs2.push(shuffle(getPool())[0]);
  state.currentQs = state.duoQs1;
  state.qIndex=0; showScreen('duoScreen'); loadDuoQuestion(); toggleMusic();
}
function loadDuoQuestion(){
  if(state.qIndex>=6){ endDuo(); return; }
  const qa=(state.duoQs1||[])[state.qIndex] || pickRoundQuestions(1)[0];
  let qb=(state.duoQs2||[])[state.qIndex];
  if(!qb || (qa && qb && qb.id===qa.id)){
    qb = shuffle(getPool()).find(q=>!qa || q.id!==qa.id) || qa;
  }
  const prep=q=>{
    const idx=shuffle([0,1,2,3]);
    return {...q, options:idx.map(i=>q.options[i]), correct:idx.indexOf(q.correct)};
  };
  state.duo.q1=prep(qa); state.duo.q2=prep(qb);
  state.duo.ans1=null; state.duo.ans2=null;
  $('#duoQNum').textContent=toFa(state.qIndex+1);
  $('#score1').textContent=toFa(state.duo.score1); $('#score2').textContent=toFa(state.duo.score2);
  $('#lives1').textContent='❤️'.repeat(state.duo.lives1)+'🖤'.repeat(3-state.duo.lives1);
  $('#lives2').textContent='❤️'.repeat(state.duo.lives2)+'🖤'.repeat(3-state.duo.lives2);
  $('#done1').classList.toggle('hidden', !state.duo.done1);
  $('#done2').classList.toggle('hidden', !state.duo.done2);
  $('#duoNextBtn').classList.add('hidden');
  renderDuoSide(1); renderDuoSide(2);
  if(!state.duo.done1) startDuoTimer(1); else clearInterval(state.duo.t1);
  if(!state.duo.done2) startDuoTimer(2); else clearInterval(state.duo.t2);
}
function renderDuoSide(p){
  const q=state.duo['q'+p]; const opts=$('#opts'+p); const fb=$('#fb'+p);
  setQuestionHTML(document.getElementById('qText'+p), q.q); fb.textContent=''; opts.innerHTML='';
  if(state.duo['done'+p]) return;
  q.options.forEach((opt,i)=>{
    const btn=document.createElement('button'); btn.className='option-btn';
    btn.innerHTML=`<span class="opt-num">${toFa(i+1)}</span><span>${formatQText(opt)}</span>`;
    const mouseSide = state.duoControls.left==='mouse' ? 1 : 2;
    if(p===mouseSide){ btn.onclick=()=>duoAnswer(p,i); }
    else { btn.style.cursor='not-allowed'; btn.title='این سمت با کیبورد پاسخ می‌دهد'; }
    opts.appendChild(btn);
  });
}
function duoMaxTime(q){
  if(!q) return 18;
  if(q.difficulty==='سخت') return 22;
  if(q.difficulty==='آسان') return 12;
  return 16;
}
function startDuoTimer(p){
  clearInterval(state.duo['t'+p]);
  const q=state.duo['q'+p];
  const maxT=duoMaxTime(q);
  state.duo['max'+p]=maxT;
  state.duo['time'+p]=maxT;
  $('#timer'+p).textContent=toFa(maxT);
  const bar=$('#timerBar'+p); if(bar) bar.style.width='100%';
  state.duo['t'+p]=setInterval(()=>{
    state.duo['time'+p]--;
    const t=Math.max(0,state.duo['time'+p]);
    $('#timer'+p).textContent=toFa(t);
    if(bar) bar.style.width=(t/state.duo['max'+p]*100)+'%';
    if(state.duo['time'+p]<=0){ clearInterval(state.duo['t'+p]); duoTimeout(p); }
  },1000);
}
function duoAnswer(p, idx){
  if(state.duo['ans'+p]!==null || state.duo['done'+p]) return;
  state.duo['ans'+p]=idx; clearInterval(state.duo['t'+p]);
  const q=state.duo['q'+p]; const btns=$$('#opts'+p+' .option-btn'); btns.forEach(b=>b.disabled=true);
  if(idx===q.correct){
    btns[idx].classList.add('correct'); $('#fb'+p).textContent='درست ✅'; $('#fb'+p).style.color='var(--success)';
    playSound('correct'); state.duo['score'+p]+=10;
  } else {
    btns[idx].classList.add('wrong'); btns[q.correct].classList.add('correct');
    $('#fb'+p).textContent='غلط ❌'; $('#fb'+p).style.color='var(--danger)'; playSound('wrong');
    state.duo['lives'+p]=Math.max(0,state.duo['lives'+p]-1);
    if(state.duo['lives'+p]<=0){ state.duo['done'+p]=true; $('#done'+p).classList.remove('hidden'); }
  }
  $('#score'+p).textContent=toFa(state.duo['score'+p]);
  $('#lives'+p).textContent='❤️'.repeat(state.duo['lives'+p])+'🖤'.repeat(3-state.duo['lives'+p]);
  checkDuoBothAnswered();
}
function duoTimeout(p){
  if(state.duo['ans'+p]!==null) return;
  state.duo['ans'+p]=-1;
  const q=state.duo['q'+p]; const btns=$$('#opts'+p+' .option-btn');
  if(btns[q.correct]) btns[q.correct].classList.add('correct');
  btns.forEach(b=>b.disabled=true);
  $('#fb'+p).textContent='زمان ⏰'; state.duo['lives'+p]=Math.max(0,state.duo['lives'+p]-1);
  if(state.duo['lives'+p]<=0){ state.duo['done'+p]=true; $('#done'+p).classList.remove('hidden'); }
  $('#lives'+p).textContent='❤️'.repeat(state.duo['lives'+p])+'🖤'.repeat(3-state.duo['lives'+p]);
  checkDuoBothAnswered();
}
function checkDuoBothAnswered(){
  const a1=state.duo.ans1!==null||state.duo.done1; const a2=state.duo.ans2!==null||state.duo.done2;
  if(a1&&a2){
    if(state.duo.done1&&state.duo.done2) endDuo();
    else $('#duoNextBtn').classList.remove('hidden');
  }
}
function endDuo(){
  wkInc('duo');

  clearInterval(state.duo.t1); clearInterval(state.duo.t2);
  const n1 = state.duoNames.p1 || 'بازیکن ۱';
  const n2 = state.duoNames.p2 || 'بازیکن ۲';
  const a1 = (state.duoAvatars && state.duoAvatars.p1) || '😎';
  const a2 = (state.duoAvatars && state.duoAvatars.p2) || '🦊';
  addLB('duo',{s1:state.duo.score1,s2:state.duo.score2,n1:n1,n2:n2,subj:state.subject,t:Date.now()});
  const w = state.duo.score1>state.duo.score2 ? 1 : (state.duo.score2>state.duo.score1 ? 2 : 0);
  if(w) unlockAch('duo_win');
  const winnerName = w===1 ? n1 : (w===2 ? n2 : '');
  state.duoRound = (state.duoRound||0) + 1;
  $('#resultTitle').textContent = 'پایان دور ' + toFa(state.duoRound);
  $('#finalScore').textContent = toFa(state.duo.score1) + ' — ' + toFa(state.duo.score2);
  $('#resultMessage').textContent = w ? ('🏆 برنده این دور: ' + winnerName) : '🤝 این دور مساوی شد!';
  $('#resultIcon').textContent = w ? '🏆' : '🤝';
  $('#sumCorrect').textContent='-'; $('#sumWrong').textContent='-'; $('#sumSkip').textContent='-';
  $('#skillAnalysis').classList.add('hidden');
  { const sc=document.getElementById('summaryCard'); if(sc) sc.classList.add('hidden'); }
  $('#duoResultBox').classList.remove('hidden');
  $('#duoResultBox').innerHTML = `<div style="line-height:1.8">
    <div>${a1} <b>${n1}</b>: ${toFa(state.duo.score1)} امتیاز</div>
    <div>${a2} <b>${n2}</b>: ${toFa(state.duo.score2)} امتیاز</div>
    <div style="margin-top:8px;font-weight:700">${w ? ('برنده: '+winnerName+' 🎉') : 'مساوی!'}</div>
  </div>`;
  const nrb = document.getElementById('nextRoundBtn');
  if(nrb){ nrb.classList.remove('hidden'); nrb.textContent = 'دور بعدی دو نفره 🔥'; }
  showScreen('resultScreen'); playSound('win'); runTaskCheck();
}

function openModeOverlay(){
  $('#modeOverlayIcon').textContent='⚔️';
  $('#modeOverlayTitle').textContent='رقابت آنلاین';
  $('#modeOverlayText').textContent='این بخش هنوز راه‌اندازی نشده است. به زودی!';
  $('#modeOverlay').classList.remove('hidden');
}

function shareResult(){
  try {
    playSound('click');
    const isDuo = state.mode === 'duo';
    const w = 720, h = isDuo ? 560 : 520;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');

    // background gradient
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#1a1a2e');
    g.addColorStop(0.5, '#16213e');
    g.addColorStop(1, '#0f3460');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // decorative circles
    ctx.fillStyle = 'rgba(124,92,252,0.15)';
    ctx.beginPath(); ctx.arc(80, 80, 120, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(34,197,94,0.12)';
    ctx.beginPath(); ctx.arc(w-60, h-60, 100, 0, Math.PI*2); ctx.fill();

    // card panel
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, 40, 40, w-80, h-80, 28);
    ctx.fill();

    // title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('⚡ HelliQ', w/2, 100);

    ctx.font = '28px Vazirmatn, Tahoma, sans-serif';
    ctx.fillStyle = '#c4b5fd';
    ctx.fillText('یادگیری هوشمند', w/2, 140);

    const subjectNames = {
      math:'ریاضی', science:'تجربی', literature:'ادبیات', social:'مطالعات',
      english:'انگلیسی', religious:'دینی', geo:'جغرافیا'
    };
    const subj = subjectNames[state.subject] || state.subject;
    const gradeFa = state.grade === '7' ? 'هفتم' : state.grade === '8' ? 'هشتم' : 'نهم';

    ctx.fillStyle = '#a0a0b8';
    ctx.font = '22px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('پایه ' + gradeFa + '  |  ' + subj, w/2, 180);

    if (isDuo) {
      const n1 = state.duoNames.p1 || 'بازیکن ۱';
      const n2 = state.duoNames.p2 || 'بازیکن ۲';
      const a1 = (state.duoAvatars && state.duoAvatars.p1) || '😎';
      const a2 = (state.duoAvatars && state.duoAvatars.p2) || '🦊';
      const s1 = state.duo.score1 || 0;
      const s2 = state.duo.score2 || 0;
      const winner = s1 > s2 ? 1 : s2 > s1 ? 2 : 0;

      ctx.font = 'bold 36px Vazirmatn, Tahoma, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(a1 + '  ' + n1, w/2, 250);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 48px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText(String(s1), w/2, 310);

      ctx.font = 'bold 28px Vazirmatn, Tahoma, sans-serif';
      ctx.fillStyle = '#a0a0b8';
      ctx.fillText('در برابر', w/2, 355);

      ctx.font = 'bold 36px Vazirmatn, Tahoma, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(a2 + '  ' + n2, w/2, 405);
      ctx.fillStyle = '#a78bfa';
      ctx.font = 'bold 48px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText(String(s2), w/2, 465);

      ctx.font = 'bold 26px Vazirmatn, Tahoma, sans-serif';
      if (winner === 1) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('🏆 برنده: ' + a1 + ' ' + n1, w/2, 510);
      } else if (winner === 2) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('🏆 برنده: ' + a2 + ' ' + n2, w/2, 510);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('🤝 مساوی!', w/2, 510);
      }
    } else {
      const user = state.username || 'بازیکن';
      const av = state.avatar || '😎';
      ctx.font = 'bold 32px Vazirmatn, Tahoma, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(user, w/2, 250);

      ctx.font = '22px Vazirmatn, Tahoma, sans-serif';
      ctx.fillStyle = '#a0a0b8';
      ctx.fillText('امتیاز این دور', w/2, 300);

      ctx.font = 'bold 72px Vazirmatn, Tahoma, sans-serif';
      ctx.fillStyle = '#22c55e';
      ctx.fillText(String(state.score || 0), w/2, 380);

      const c0 = state.roundStats ? state.roundStats.correct : 0;
      const w0 = state.roundStats ? state.roundStats.wrong : 0;
      const s0 = state.roundStats ? state.roundStats.skip : 0;
      ctx.font = '22px Vazirmatn, Tahoma, sans-serif';
      ctx.fillStyle = '#c4b5fd';
      ctx.fillText('درست ' + c0 + '   |   غلط ' + w0 + '   |   نزده ' + s0, w/2, 440);

      ctx.font = '20px Vazirmatn, Tahoma, sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText('HelliQ — یادگیری هوشمند', w/2, 490);
    }

    // download / share
    c.toBlob(async (blob) => {
      if (!blob) { showToast('ساخت تصویر ناموفق بود'); return; }
      const file = new File([blob], 'helliq-result.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'HelliQ',
            text: 'نتیجه بازی من در HelliQ'
          });
          showToast('اشتراک‌گذاری شد');
          return;
        } catch (e) {
          if (e && e.name === 'AbortError') return;
        }
      }
      // fallback download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'helliq-result.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('کارت نتیجه دانلود شد 📥');
    }, 'image/png');
  } catch (err) {
    console.error(err);
    showToast('خطا در ساخت کارت');
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}


// ===== Init =====
function init(){
  applyTheme(); applySkin(); updateHUD();
  $('#app').setAttribute('data-mode', state.mode);

  const themeBtnEl=document.getElementById('themeBtn');
  if(themeBtnEl) themeBtnEl.onclick=()=>{ state.theme=state.theme==='dark'?'light':'dark'; applyTheme(); playSound('theme'); };
  $('#soundBtn').onclick=()=>{
    state.soundOn=!state.soundOn; setIc($('#soundBtn'),state.soundOn?'volume':'mute');
    if(!state.soundOn) stopAmbient(); else if(state.musicOn) startAmbient(currentTrackId);
    if(state.soundOn) playSound('click'); updateMusicUI();
  };
  $('#musicBtn').onclick=()=>{ playSound('info'); updateMusicUI(); $('#musicModal').classList.remove('hidden'); };
  $('#closeMusic').onclick=()=>{ playSound('close'); $('#musicModal').classList.add('hidden'); };
  $('#musicModal').onclick=e=>{ if(e.target===$('#musicModal')){ playSound('close'); $('#musicModal').classList.add('hidden'); } };
  $('#musicPlayPause').onclick=()=>{
    if(musicPlaying&&state.musicOn){ state.musicOn=false; stopAmbient(); playSound('close'); }
    else { state.musicOn=true; state.soundOn=true; setIc($('#soundBtn'),'volume'); playSound('start'); startAmbient(currentTrackId); }
    updateMusicUI();
  };

  $('#infoBtn').onclick=()=>{ playSound('info'); const bs=document.getElementById('bankSrc'); if(bs) bs.textContent='منبع سوال‌ها: '+(window.__bankSource||'questions.json')+' — '+toFa(BANK.length)+' سوال'; $('#infoModal').classList.remove('hidden'); };
  $('#closeInfo').onclick=()=>{ playSound('close'); $('#infoModal').classList.add('hidden'); };
  $('#achBtn').onclick=()=>{ playSound('info'); renderAchList(); $('#achModal').classList.remove('hidden'); };
  $('#closeAch').onclick=()=>{ playSound('close'); $('#achModal').classList.add('hidden'); };
  $('#statsBtn').onclick=()=>{ playSound('info'); renderStats(); $('#statsModal').classList.remove('hidden'); };
  $('#closeStats').onclick=()=>{ playSound('close'); $('#statsModal').classList.add('hidden'); };
  $('#skinBtn').onclick=()=>{ playSound('info'); $('#skinModal').classList.remove('hidden'); };
  $('#closeSkin').onclick=()=>{ playSound('close'); $('#skinModal').classList.add('hidden'); };
  $$('.skin-btn').forEach(b=>b.onclick=()=>{ playSound('select'); state.skin=b.dataset.skin; applySkin(); });

  $$('.mode-btn').forEach(btn=>{
    btn.onclick=()=>{
      $$('.mode-btn').forEach(b=>b.classList.remove('active')); btn.classList.add('active');
      state.mode=btn.dataset.mode; $('#app').setAttribute('data-mode', state.mode);
      $('#practiceSub').classList.toggle('hidden', state.mode!=='practice');
      $('#examOpts').classList.toggle('hidden', state.mode!=='practice');
      if(state.mode==='compete'){ playSound('locked'); openModeOverlay(); }
      else playSound('mode');
    };
  });
  $$('.sub-btn').forEach(b=>{
    b.onclick=()=>{ $$('.sub-btn').forEach(x=>x.classList.remove('active')); b.classList.add('active'); state.practiceSub=b.dataset.sub; playSound('select');
      const opts=document.getElementById('examOpts');
      if(opts) opts.classList.toggle('hidden', state.mode!=='practice');
      const lw=document.getElementById('optLivesWrap');
      if(lw) lw.style.display = (isExam()) ? 'none' : '';
    };
  });
  const optTimed=document.getElementById('optTimed')||document.getElementById('examTimed');
  if(optTimed) optTimed.onchange=()=>{ state.useTimer=optTimed.checked; state.examTimed=optTimed.checked; };
  const optLives=document.getElementById('optLives');
  if(optLives) optLives.onchange=()=>{ state.useLives=optLives.checked; };

  $$('#gradeChips .chip').forEach(c=>{ c.onclick=()=>{ $$('#gradeChips .chip').forEach(x=>x.classList.remove('active')); c.classList.add('active'); state.grade=c.dataset.value; updateHUD(); playSound('select'); }; });
  $$('#subjectGrid .subject-btn').forEach(b=>{ b.onclick=()=>{ $$('#subjectGrid .subject-btn').forEach(x=>x.classList.remove('active')); b.classList.add('active'); state.subject=b.dataset.value; updateHUD(); playSound('select'); }; });

  $('#startBtn').onclick=()=>{ playSound('start'); startGame(); };
  $('#nextBtn').onclick=()=>{ playSound('next'); state.qIndex++; loadQuestion(); };
  $('#exitRoundBtn').onclick=()=>{ playSound('exit'); clearInterval(state.timer); state.isDaily=false; showScreen('setupScreen'); updateHUD(); };
  $('#nextRoundBtn').onclick=()=>{
    playSound('next');
    if(state.dailyDoneNow){
      state.dailyDoneNow=false;
      showToast('چالش امروز تمام شده');
      showScreen('setupScreen'); updateHUD();
      return;
    }
    if(state.mode==='duo'){ startDuo(); return; }
    state.round++; state.qIndex=0; state.helpsUsed={}; state.roundStats={correct:0,wrong:0,skip:0,skills:{}};
    state.currentQs=pickRoundQuestions(isExam()?(parseInt(state.examCount,10)||15):6);
    state.lives = state.useLives ? 3 : 99;
    const lr=document.getElementById('livesRow');
    if(lr && state.useLives){ lr.style.display=''; lr.textContent='❤️❤️❤️'; }
    showScreen('gameScreen'); loadQuestion();
  };
  $('#restartBtn').onclick=()=>{ playSound('click'); showScreen('setupScreen'); updateHUD(); };
  $('#shareBtn').onclick=shareResult;

  $$('.help-chip').forEach(h=>h.onclick=()=>useHelp(h.dataset.help));
  document.getElementById('buyLifeBtn').onclick = () => {
    const cost = 15;
    if (state.bankPoints >= cost) {
      state.bankPoints -= cost;
      state.lives = 3;
      saveBank();
      updateHUD();
      const modal = document.getElementById('lifeModal');
      if (modal) { clearInterval(modal._iv); modal.classList.add('hidden'); }
      playSound('start');
      const lr = document.getElementById('livesRow');
      if (lr) { lr.style.display = ''; lr.textContent = '❤️❤️❤️'; }
      const nb = document.getElementById('nextBtn');
      if (nb) nb.classList.remove('hidden');
      showToast('۳ جان خریداری شد');
    } else {
      playSound('wrong');
      showToast('امتیاز بانک کافی نیست (نیاز به ۱۵)');
    }
  };
  const closeLife = document.getElementById('closeLifeModal');
  if (closeLife) closeLife.onclick = () => {
    const modal = document.getElementById('lifeModal');
    if (modal) { clearInterval(modal._iv); modal.classList.add('hidden'); }
    endRound(true);
    playSound('close');
  };

  $('#closeModeOverlay').onclick=()=>{ playSound('close'); $('#modeOverlay').classList.add('hidden'); state.mode='solo'; $('#app').setAttribute('data-mode','solo'); $$('.mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode==='solo')); $('#practiceSub').classList.add('hidden'); };
  $('#modeOverlayBack').onclick=()=>$('#closeModeOverlay').click();

  $('#duoNextBtn').onclick=()=>{ playSound('next'); state.qIndex++; loadDuoQuestion(); };
  $('#duoExitBtn').onclick=()=>{ playSound('exit'); clearInterval(state.duo.t1); clearInterval(state.duo.t2); showScreen('setupScreen'); };

  $('#lbBtn').onclick=()=>{ playSound('info'); showScreen('lbScreen'); renderLB('solo'); };
  $('#lbBack').onclick=()=>{ playSound('click'); showScreen('setupScreen'); };
  $$('.lb-tab').forEach(t=>t.onclick=()=>{ $$('.lb-tab').forEach(x=>x.classList.remove('active')); t.classList.add('active'); playSound('select'); renderLB(t.dataset.lb); });
  $('#lbRefresh').onclick=()=>{ playSound('select'); state.lb.duo=[]; localStorage.setItem('helliq_lb',JSON.stringify(state.lb)); renderLB('duo'); showToast('جدول دو نفره پاک شد'); };

  $('#reviewBtn').onclick=()=>{ playSound('info'); showScreen('reviewScreen'); };
  $('#reviewBack').onclick=()=>{ playSound('click'); showScreen('setupScreen'); };

  document.addEventListener('keydown', e=>{
    const key=e.key;
    if(['TEXTAREA','INPUT','SELECT'].includes((e.target||{}).tagName)) return;
    if(document.querySelector('.modal:not(.hidden)')) return;
    // ESC exit
    if(key==='Escape'){
      if(document.getElementById('gameScreen')?.classList.contains('active')){
        e.preventDefault(); playSound('exit'); clearInterval(state.timer); state.isDaily=false; showScreen('setupScreen'); updateHUD(); return;
      }
      if(document.getElementById('duoScreen')?.classList.contains('active')){
        e.preventDefault(); playSound('exit'); clearInterval(state.duo.t1); clearInterval(state.duo.t2); showScreen('setupScreen'); return;
      }
    }
    // Duo keyboard for the player assigned keyboard
    if(document.getElementById('duoScreen')?.classList.contains('active')){
      const map={'1':0,'2':1,'3':2,'4':3,'۱':0,'۲':1,'۳':2,'۴':3};
      if(map[key]!==undefined){
        e.preventDefault();
        const kbSide = state.duoControls.left==='keyboard' ? 1 : (state.duoControls.right==='keyboard' ? 2 : 0);
        if(kbSide) duoAnswer(kbSide, map[key]);
      }
      return;
    }
    if(!document.getElementById('gameScreen')?.classList.contains('active')) return;
    if(state.answered!==null){
      if(key==='Enter'){ e.preventDefault(); playSound('next'); state.qIndex++; loadQuestion(); }
      return;
    }
    const map={'1':0,'2':1,'3':2,'4':3,'۱':0,'۲':1,'۳':2,'۴':3};
    if(map[key]!==undefined){ e.preventDefault(); selectOption(map[key]); }
  });

  
  // Profile
  const AVATARS = (typeof AVATARS_ALL!=='undefined'?AVATARS_ALL:['😎','🤓','🦊','🐼','🐯','🐸','🦄','🚀','⚡','🌟']);
  function renderAvatars(){
    const box=$('#avatarPick'); if(!box) return;
    const un=unlockedAvatars();
    { const pv0=document.getElementById('avatarPreview'); if(pv0) pv0.innerHTML=avHTML(state.avatar); }
    box.innerHTML=AVATARS.map((a,i)=> i<un ? `<button type="button" class="avatar-opt ${a===state.avatar?'selected':''}" data-a="${a}">${avHTML(a)}</button>` : `<button type="button" class="avatar-opt locked" data-lock="${i}" title="با ارتقای سطح باز می‌شود">${ic('lock')}</button>`).join('');
    box.querySelectorAll('.avatar-opt').forEach(b=>b.onclick=()=>{
      if(b.dataset.lock){ playSound('locked'); showToast('این آواتار با رسیدن به سطح «'+avatarNeedRank(+b.dataset.lock)+'» باز می‌شود'); return; }
      state.avatar=b.dataset.a; playSound('select'); updateProfileBtn();
      box.querySelectorAll('.avatar-opt').forEach(x=>x.classList.toggle('selected',x.dataset.a===state.avatar));
      const pv=document.getElementById('avatarPreview'); if(pv) pv.innerHTML=avHTML(state.avatar);
    });
  }
  function updateProfileBtn(){
    const b=$('#profileBtn');
    if(b) b.innerHTML = avHTML(state.avatar);
  }
  updateProfileBtn();
  $('#profileBtn').onclick=()=>{
    playSound('info'); renderAvatars();
    $('#usernameInput').value=state.username||'';
    $('#profileModal').classList.remove('hidden');
  };
  $('#closeProfile').onclick=()=>{ playSound('close'); $('#profileModal').classList.add('hidden'); };
  $('#saveProfileBtn').onclick=()=>{
    const name=($('#usernameInput').value||'').trim().slice(0,16);
    if(!name){ showToast('نام کاربری را وارد کن'); return; }
    state.username=name;
    localStorage.setItem('helliq_user', name);
    localStorage.setItem('helliq_avatar', state.avatar);
    updateProfileBtn(); playSound('start'); showToast('ثبت شد: '+name); $('#profileModal').classList.add('hidden');
  };

  window.openDuoGate = openDuoGate;
  const closeDuoGateBtn=document.getElementById('closeDuoGate');
  if(closeDuoGateBtn) closeDuoGateBtn.onclick=()=>{ playSound('close'); const g=document.getElementById('duoGate'); if(g) g.classList.add('hidden'); };
  const duoStartBtn=document.getElementById('duoStartBtn');
  if(duoStartBtn) duoStartBtn.onclick=()=>{
    const u1=document.getElementById('duoUser1');
    const u2=document.getElementById('duoUser2');
    const n1=((u1 && u1.value) || '').trim();
    const n2=((u2 && u2.value) || '').trim();
    if(!n1 || !n2){ showToast('نام هر دو بازیکن را وارد کنید'); playSound('wrong'); return; }
    state.duoNames.p1 = n1;
    state.duoNames.p2 = n2;
    state.duoAvatars = { p1: duoAvatar1, p2: duoAvatar2 };
    state.duoRound = 0;
    const g=document.getElementById('duoGate'); if(g) g.classList.add('hidden');
    const labs=document.querySelectorAll('.duo-label');
    if(labs[0]) labs[0].innerHTML = avHTML(state.duoAvatars.p1) + ' ' + esc(state.duoNames.p1);
    if(labs[1]) labs[1].innerHTML = avHTML(state.duoAvatars.p2) + ' ' + esc(state.duoNames.p2);
    startDuo();
  };

  $('#lbRefresh').classList.add('hidden');

  
  // ensure start always bound
  const sb = document.getElementById('startBtn');
  if (sb) sb.onclick = () => { try { playSound('start'); startGame(); } catch(err){ console.error(err); alert('خطا: '+err.message); } };
  const pb = document.getElementById('profileBtn');
  if (pb) pb.onclick = () => { try {
    playSound('info');
    if (typeof renderAvatars==='function') renderAvatars();
    const inp=document.getElementById('usernameInput'); if(inp) inp.value=state.username||'';
    const m=document.getElementById('profileModal'); if(m) m.classList.remove('hidden');
  } catch(e){ console.error(e); } };


  // More menu (mobile-friendly)
  function closeMoreMenu(){
    const s=document.getElementById('moreSheet');
    const b=document.getElementById('moreBackdrop');
    if(s) s.classList.add('hidden');
    if(b) b.classList.add('hidden');
  }
  function openMoreMenu(){
    const s=document.getElementById('moreSheet');
    const b=document.getElementById('moreBackdrop');
    if(s) s.classList.remove('hidden');
    if(b) b.classList.remove('hidden');
  }
  const moreBtn=document.getElementById('moreBtn');
  if(moreBtn) moreBtn.addEventListener('click', (e)=>{ e.preventDefault(); playSound('click'); openMoreMenu(); });
  const closeMore=document.getElementById('closeMore');
  if(closeMore) closeMore.addEventListener('click', ()=>{ playSound('close'); closeMoreMenu(); });
  const moreBackdrop=document.getElementById('moreBackdrop');
  if(moreBackdrop) moreBackdrop.addEventListener('click', closeMoreMenu);
  // close more when opening other modals
  ['skinBtn','achBtn','statsBtn','infoBtn'].forEach(id=>{
    const el=document.getElementById(id);
    if(!el) return;
    el.addEventListener('click', ()=> closeMoreMenu());
  });

  
  // Mode pill sliding glass
  function updateModePill(){
    const sw = document.getElementById('modeSwitch');
    const pill = document.getElementById('modePill');
    if(!sw || !pill) return;
    const btns = [...sw.querySelectorAll('.mode-btn')];
    const active = sw.querySelector('.mode-btn.active') || btns[0];
    const idx = Math.max(0, btns.indexOf(active));
    const w = 100 / Math.max(btns.length, 1);
    pill.style.width = `calc(${w}% - 4px)`;
    // RTL: index 0 is rightmost visually in flex row with dir rtl
    pill.style.transform = `translateX(${-(idx) * 100}%)`;
    pill.style.right = '4px';
    pill.style.left = 'auto';
    // better calc using offset
    try {
      const sr = sw.getBoundingClientRect();
      const ar = active.getBoundingClientRect();
      const left = ar.left - sr.left;
      pill.style.right = 'auto';
      pill.style.left = left + 'px';
      pill.style.width = ar.width + 'px';
      pill.style.transform = 'none';
    } catch(e){}
  }
  updateModePill();
  window.addEventListener('resize', updateModePill);

  // Re-bind mode buttons to also move pill
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setTimeout(updateModePill, 10));
  });

  // Grade / subject pickers
  function updatePickDisplays(){ state.smartTouched=false; setTimeout(()=>{ try{ refreshCounts(); updateSmartHint(); }catch(_){} },0);
    const gd = document.getElementById('gradeDisplay');
    const sd = document.getElementById('subjectDisplay');
    if(gd) gd.textContent = GRADE_LABELS[state.grade] || state.grade;
    if(sd) sd.textContent = SUBJECT_LABELS[state.subject] || state.subject;
  }
  updatePickDisplays();

  function openSheet(id){
    document.getElementById('pickerBackdrop')?.classList.remove('hidden');
    document.getElementById(id)?.classList.remove('hidden');
  }
  function closeSheets(){
    document.getElementById('pickerBackdrop')?.classList.add('hidden');
    document.getElementById('gradeSheet')?.classList.add('hidden');
    document.getElementById('subjectSheet')?.classList.add('hidden');
  }
  document.getElementById('openGradePick')?.addEventListener('click', ()=>{ playSound('select'); openSheet('gradeSheet'); });
  document.getElementById('openSubjectPick')?.addEventListener('click', ()=>{ playSound('select'); openSheet('subjectSheet'); });
  document.getElementById('closeGradePick')?.addEventListener('click', ()=>{ playSound('click'); closeSheets(); });
  document.getElementById('closeSubjectPick')?.addEventListener('click', ()=>{ playSound('click'); closeSheets(); });
  document.getElementById('pickerBackdrop')?.addEventListener('click', closeSheets);

  document.querySelectorAll('#gradePicker .picker-opt').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('#gradePicker .picker-opt').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      state.grade = btn.dataset.value;
      updatePickDisplays(); updateHUD(); playSound('select');
    });
  });
  document.querySelectorAll('#subjectPicker .picker-opt').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('#subjectPicker .picker-opt').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      state.subject = btn.dataset.value;
      updatePickDisplays(); updateHUD(); playSound('select');
    });
  });

  // Exam type buttons
  document.querySelectorAll('.exam-type').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('.exam-type').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      state.examType = btn.dataset.etype;
      playSound('select');
      fillChapterPick();
    });
  });
  function fillChapterPick(){
    const box=document.getElementById('chapterPick');
    if(!box) return;
    const chans=[...new Set(BANK.filter(q=>String(q.grade)===String(state.grade)&&q.subject===state.subject).map(q=>String(q.chapterKey||'0')))].filter(c=>c!=='0').sort((a,b)=>a-b);
    box.innerHTML = chans.map(c=>`<button type="button" class="chapter-chip ${state.examChapters.includes(c)?'on':''}" data-ch="${c}">فصل ${toFa(c)}</button>`).join('') || '<span style="font-size:.8rem;color:var(--text-muted)">فصل مشخصی نیست</span>';
    box.querySelectorAll('.chapter-chip').forEach(ch=>{
      ch.onclick=()=>{
        const v=ch.dataset.ch;
        if(state.examChapters.includes(v)) state.examChapters=state.examChapters.filter(x=>x!==v);
        else state.examChapters.push(v);
        ch.classList.toggle('on');
        playSound('select');
      };
    });
  }

  // show examExtra when exam sub
  document.querySelectorAll('.sub-btn').forEach(b=>{
    b.addEventListener('click', ()=>{
      const ex=document.getElementById('examExtra');
      if(ex) ex.classList.toggle('hidden', b.dataset.sub!=='exam');
      if(b.dataset.sub==='exam') fillChapterPick();
    });
  });

  // Duo control swap
  function updateDuoCtrlLabels(){
    const l1=document.getElementById('duoCtrlLabel1');
    const l2=document.getElementById('duoCtrlLabel2');
    const left = state.duoControls.left;
    const right = state.duoControls.right;
    if(l1) l1.textContent = 'بازیکن ۱: ' + (left==='keyboard'?'کیبورد ۱۲۳۴':'موس');
    if(l2) l2.textContent = 'بازیکن ۲: ' + (right==='keyboard'?'کیبورد ۱۲۳۴':'موس');
  }
  updateDuoCtrlLabels();
  document.getElementById('swapDuoCtrl')?.addEventListener('click', ()=>{
    const t=state.duoControls.left;
    state.duoControls.left=state.duoControls.right;
    state.duoControls.right=t;
    updateDuoCtrlLabels();
    playSound('select');
  });

  // Review filter + explain toggle
  function renderReview(){
    const list=document.getElementById('reviewList');
    if(!list) return;
    const modes=[...document.querySelectorAll('.rev-mode:checked')].map(x=>x.value);
    const showExp=document.getElementById('showExplainChk')?.checked!==false;
    let items=state.wrongLog||[];
    if(modes.length) items=items.filter(w=>modes.includes(w.mode||'solo'));
    else items=[];
    window.__reviewItems=items;
    { const pb=document.getElementById('reviewPdfBtn'); if(pb) pb.classList.toggle('hidden', !items.length); }
    if(!items.length){ list.innerHTML='<p class="muted-p">'+(state.wrongLog.length?'موردی برای فیلتر انتخاب‌شده نیست.':'هنوز غلطی ثبت نشده. 🎉')+'</p>'; return; }
    list.innerHTML=items.map(w=>{
      const opt = w.correctOpt != null ? ('گزینهٔ ' + toFa((w.correctOpt|0)+1) + ' — ') : '';
      return `<div class="review-item">
        <div class="rev-q">${formatQText(w.q)}</div>
        <div class="rev-ans">جواب: ${opt}${formatQText(w.correct||'')}</div>
        ${showExp?`<div class="rev-exp">${formatQText(w.explain||'')}</div>`:''}
        <div class="rev-ch">${w.chapter||''}${w.source?(' | '+w.source):''} ${w.mode?(' | '+(MODE_FA[w.mode]||w.mode)):''}</div>
      </div>`;
    }).join('');
  }
  document.querySelectorAll('.rev-mode').forEach(c=>c.addEventListener('change', renderReview));
  document.getElementById('showExplainChk')?.addEventListener('change', renderReview);
  // override review button to use renderReview
  const rb=document.getElementById('reviewBtn');
  if(rb){
    rb.addEventListener('click', ()=>{ renderReview(); });
  }

  // refill chapters when subject/grade changes
  document.querySelectorAll('#gradePicker .picker-opt, #subjectPicker .picker-opt').forEach(btn=>{
    btn.addEventListener('click', ()=> setTimeout(fillChapterPick, 50));
  });

  
  
function todayKey(){
  const d=new Date();
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}

function getDailyState(){
  try { return JSON.parse(localStorage.getItem('helliq_daily')||'{}'); } catch(e){ return {}; }
}
function setDailyState(obj){ localStorage.setItem('helliq_daily', JSON.stringify(obj)); }

function taskCatalog(){ return taskCatalog2(); }
function checkTasks(){ return checkTasks2(); }
function renderTasksModal(){ return renderTasksModal2(); }
function markDailySubjectCorrect(){ return markDailySubjectCorrect2(); }
  window.markDailySubjectCorrect = markDailySubjectCorrect;

function daySeed(){
    const d=new Date();
    return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
  }
  function seededShuffle(arr, seed){
    const a=[...arr];
    let s=seed;
    for(let i=a.length-1;i>0;i--){
      s=(s*1103515245+12345)&0x7fffffff;
      const j=s%(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  function refreshDailyChip(){
    const btn=document.getElementById('dailyChallengeBtn');
    if(!btn) return;
    let done=false;
    try {
      const st=JSON.parse(localStorage.getItem('helliq_daily')||'{}');
      done=!!(st[todayKey()]&&st[todayKey()].done) || localStorage.getItem('helliq_daily_done_'+todayKey())==='1';
    } catch(e){}
    btn.classList.toggle('done', done);
    btn.title = done ? 'چالش امروز تمام شده' : 'چالش روزانه';
  }
  refreshDailyChip();
  document.getElementById('dailyChallengeBtn')?.addEventListener('click', ()=>{
    const key = todayKey();
    let done=false, prevScore=0;
    try {
      const st = JSON.parse(localStorage.getItem('helliq_daily')||'{}');
      done = !!(st[key] && st[key].done) || localStorage.getItem('helliq_daily_done_'+key)==='1';
      prevScore = (st[key]&&st[key].score)||0;
    } catch(e){}
    if(done){
      playSound('info');
      showToast('چالش امروز را انجام دادی و تمام شده. امتیاز: ' + toFa(prevScore));
      refreshDailyChip();
      return;
    }
    playSound('start');
    state.mode='solo'; state.practiceSub='drill'; state.isDaily=true; state.dailyDoneNow=false; syncModeUI();
    const grade=String(state.grade), sub=state.subject;
    const same=BANK.filter(q=>String(q.grade)===grade && q.subject===sub);
    const hardTag=q=>q.difficulty==='سخت' || (q.tags||[]).some(t=>t==='سمپاد'||t==='نمونه دولتی'||t==='خرداد');
    let pool=same.filter(hardTag);
    if(pool.length<6) pool=same.filter(q=>q.difficulty!=='آسان');
    if(pool.length<6) pool=BANK.filter(q=>String(q.grade)===grade && q.difficulty==='سخت');
    const seed=daySeed();
    const ordered=seededShuffle(pool, seed);
    const seen=new Set(); const picked=[];
    ordered.forEach(q=>{ if(seen.has(q.q)) return; seen.add(q.q); picked.push(q); });
    state.currentQs=picked.slice(0,6);
    if(state.currentQs.length<6){
      seededShuffle(BANK.filter(q=>String(q.grade)===grade), seed+3).forEach(q=>{
        if(state.currentQs.length>=6 || seen.has(q.q)) return;
        seen.add(q.q); state.currentQs.push(q);
      });
    }
    state.score=0; state.round=1; state.lives=99; state.useLives=false; state.useTimer=true;
    state.qIndex=0; state.helpsUsed={}; state.roundStats={correct:0,wrong:0,skip:0,skills:{}};
    state.answered=null;
    showScreen('gameScreen');
    const lr=document.getElementById('livesRow'); if(lr) lr.style.display='none';
    loadQuestion();
    showToast('چالش روزانه — ۶ سؤال سخت، فقط زمان');
  });
  document.getElementById('weeklyTaskBtn')?.addEventListener('click', ()=>{
    playSound('info');
    renderTasksModal();
    document.getElementById('tasksModal')?.classList.remove('hidden');
  });

  
  // Glass modal
  document.getElementById('glassBtn')?.addEventListener('click', ()=>{ closeMoreMenu(); playSound('click'); document.getElementById('glassModal')?.classList.remove('hidden'); });
  document.getElementById('closeGlass')?.addEventListener('click', ()=>{ playSound('close'); document.getElementById('glassModal')?.classList.add('hidden'); });
  document.getElementById('glassRange')?.addEventListener('input', (e)=> applyGlassLevel(e.target.value));


  document.querySelectorAll('.quick-chip').forEach(btn=>{ btn.addEventListener('click', ()=>{ document.querySelectorAll('.quick-chip').forEach(c=>c.classList.remove('on')); btn.classList.add('on'); }); });
  document.getElementById('closeTasks')?.addEventListener('click', ()=>{ playSound('close'); document.getElementById('tasksModal')?.classList.add('hidden'); });

  // review marks daily task
  document.getElementById('reviewBtn')?.addEventListener('click', ()=>{
    { const d=dayc(); d.review=true; saveDayc(d); runTaskCheck(); }
  });

  try { renderTasksModal(); } catch(e){}

  
  initMusicAlbum();

  window.__checkTasks=checkTasks; window.__renderTasks=renderTasksModal; window.__updatePicks=updatePickDisplays;
  initExtras();
  runTaskCheck();
  const once=()=>{ if(state.soundOn&&state.musicOn) startAmbient(currentTrackId); };
  document.body.addEventListener('click', once, {once:true});
  document.body.addEventListener('touchstart', once, {once:true});
}
loadBank().then(()=>{ init(); });

// =====================================================================
//  Extras: day/week trackers, notifications, calculator, PDF export
// =====================================================================
const MODE_FA = { solo:'سولو', practice:'تمرین', exam:'امتحان', daily:'چالش روزانه', duo:'دو نفره' };

// ---- daily / weekly counters (reset automatically) ----
function dayc(){
  let d; try { d = JSON.parse(localStorage.getItem('helliq_dayc')||'{}'); } catch(e){ d = {}; }
  if (d.date !== todayKey()) d = { date: todayKey() };
  return d;
}
function saveDayc(d){ localStorage.setItem('helliq_dayc', JSON.stringify(d)); }
function weekKey(){
  const n = new Date();
  const days = Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000);
  return Math.floor((days + 5) / 7); // Iranian week starts on Saturday
}
function wk(){
  let w; try { w = JSON.parse(localStorage.getItem('helliq_wk')||'{}'); } catch(e){ w = {}; }
  if (w.key !== weekKey()) w = { key: weekKey(), correct:0, exam:0, duo:0, subjects:[], map:[] };
  return w;
}
function saveWk(w){ localStorage.setItem('helliq_wk', JSON.stringify(w)); }
function wkInc(field){ const w = wk(); w[field] = (w[field]||0) + 1; saveWk(w); }
function wkAddUnique(field, v){ const w = wk(); w[field] = w[field]||[]; if(!w[field].includes(v)){ w[field].push(v); saveWk(w); } }
function getNotified(){
  let n; try { n = JSON.parse(localStorage.getItem('helliq_notified')||'{}'); } catch(e){ n = {}; }
  if (n.day !== todayKey()) { n.day = todayKey(); n.d = []; }
  if (n.week !== weekKey()) { n.week = weekKey(); n.w = []; }
  n.d = n.d||[]; n.w = n.w||[];
  return n;
}
function saveNotified(n){ localStorage.setItem('helliq_notified', JSON.stringify(n)); }
function runTaskCheck(){ try { if (window.__checkTasks) window.__checkTasks(); } catch(e){ console.error(e); } }

// ---- top notification bar (queued) ----
const notifyQueue = []; let notifyBusy = false;
function notify(icon, title, desc, kind){
  notifyQueue.push({ icon, title, desc, kind });
  if (!notifyBusy) nextNotify();
}
function nextNotify(){
  const bar = document.getElementById('notifyBar');
  const n = notifyQueue.shift();
  if (!bar) return;
  if (!n) { notifyBusy = false; bar.classList.remove('show'); return; }
  notifyBusy = true;
  bar.className = 'notify-bar show ' + (n.kind || '');
  bar.innerHTML = '<span class="n-ico">' + n.icon + '</span><div class="n-txt"><b>' + esc(n.title) + '</b><span>' + esc(n.desc || '') + '</span></div><button type="button" class="n-x" aria-label="بستن">✕</button>';
  clearTimeout(bar._t);
  const done = () => { clearTimeout(bar._t); bar.classList.remove('show'); setTimeout(nextNotify, 380); };
  bar.querySelector('.n-x').onclick = done;
  bar._t = setTimeout(done, 5600);
}

// ---- keep the mode UI in sync when code changes the mode ----
function syncModeUI(){
  document.getElementById('app')?.setAttribute('data-mode', state.mode);
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
  document.getElementById('practiceSub')?.classList.toggle('hidden', state.mode !== 'practice');
  document.getElementById('examOpts')?.classList.toggle('hidden', state.mode !== 'practice');
  document.querySelectorAll('.sub-btn').forEach(b => b.classList.toggle('active', b.dataset.sub === state.practiceSub));
  document.getElementById('examExtra')?.classList.toggle('hidden', !isExam());
  document.getElementById('examOpts')?.classList.toggle('hidden', state.mode !== 'practice');
  const lw = document.getElementById('optLivesWrap'); if (lw) lw.style.display = isSmart() ? 'none' : '';
  document.getElementById('smartHint')?.classList.toggle('hidden', !isSmart());
  updateSmartHint();
  window.dispatchEvent(new Event('resize'));
}

// ---- Jalali date helpers ----
const JMONTHS = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
function g2j(gy, gm, gd){
  const gdm = [0,31,59,90,120,151,181,212,243,273,304,334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365*gy + Math.floor((gy2+3)/4) - Math.floor((gy2+99)/100) + Math.floor((gy2+399)/400) + gd + gdm[gm-1];
  let jy = -1595 + 33*Math.floor(days/12053); days %= 12053;
  jy += 4*Math.floor(days/1461); days %= 1461;
  if (days > 365) { jy += Math.floor((days-1)/365); days = (days-1) % 365; }
  let jm, jd;
  if (days < 186) { jm = 1 + Math.floor(days/31); jd = 1 + (days%31); }
  else { jm = 7 + Math.floor((days-186)/30); jd = 1 + ((days-186)%30); }
  return [jy, jm, jd];
}
function jalaliLong(ts){
  const d = new Date(ts); const [jy, jm, jd] = g2j(d.getFullYear(), d.getMonth()+1, d.getDate());
  return toFa(jd) + ' ' + JMONTHS[jm-1] + ' ' + toFa(jy);
}
function timeFa(ts){ const d = new Date(ts); return toFa(String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0')); }
function stampEn(ts){ const d = new Date(ts); const [jy,jm,jd] = g2j(d.getFullYear(), d.getMonth()+1, d.getDate()); return jy+'-'+String(jm).padStart(2,'0')+'-'+String(jd).padStart(2,'0')+'_'+String(d.getHours()).padStart(2,'0')+String(d.getMinutes()).padStart(2,'0'); }

// =====================================================================
//  Calculator
// =====================================================================
const CALC = { cur:'0', prev:null, op:null, fresh:true, expr:'', err:false, pct:false };
const OPSYM = { '+':'+', '-':'−', '*':'×', '/':'÷' };
function calcClean(n){
  if (!isFinite(n)) return null;
  const r = parseFloat(n.toPrecision(12));
  if (Math.abs(r) >= 1e15 || (r !== 0 && Math.abs(r) < 1e-9)) return r.toExponential(6).replace(/\.?0+e/, 'e');
  return String(r);
}
function calcShow(str){
  if (str === 'خطا') return str;
  const neg = str.startsWith('-'); const t = neg ? str.slice(1) : str;
  if (t.includes('e')) return (neg ? '−' : '') + toFa(t);
  let [i, d] = t.split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return (neg ? '−' : '') + toFa(i) + (d !== undefined ? '٫' + toFa(d) : '');
}
function calcApply(a, op, b){ return op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : (b === 0 ? NaN : a / b); }
function calcReset(){ Object.assign(CALC, { cur:'0', prev:null, op:null, fresh:true, expr:'', err:false, pct:false }); }
function calcResolve(){
  const c = calcClean(calcApply(CALC.prev, CALC.op, parseFloat(CALC.cur)));
  if (c === null) { CALC.err = true; CALC.cur = 'خطا'; CALC.expr = ''; CALC.op = null; CALC.prev = null; return false; }
  CALC.cur = c; return true;
}
function calcKey(k){
  if (CALC.err) { if (k === 'C' || /^[0-9.]$/.test(k)) calcReset(); else return; }
  if (/^[0-9]$/.test(k)) {
    if (CALC.op === null && CALC.fresh) CALC.expr = '';
    if (CALC.fresh) { CALC.cur = k; CALC.fresh = false; }
    else if (CALC.cur === '0') CALC.cur = k;
    else if (CALC.cur === '-0') CALC.cur = '-' + k;
    else if (CALC.cur.replace(/[-.]/g, '').length < 15) CALC.cur += k;
    CALC.pct = false;
  } else if (k === '.') {
    if (CALC.op === null && CALC.fresh) CALC.expr = '';
    if (CALC.fresh) { CALC.cur = '0.'; CALC.fresh = false; }
    else if (!CALC.cur.includes('.')) CALC.cur += '.';
  } else if ('+-*/'.includes(k)) {
    if (CALC.op !== null && (!CALC.fresh || CALC.pct)) { if (!calcResolve()) return calcRender(); }
    CALC.prev = parseFloat(CALC.cur); CALC.op = k; CALC.fresh = true; CALC.pct = false;
    CALC.expr = calcShow(CALC.cur) + ' ' + OPSYM[k];
  } else if (k === '=') {
    if (CALC.op !== null) {
      const a = CALC.prev, bStr = CALC.cur, op = CALC.op;
      if (calcResolve()) { CALC.expr = calcShow(String(a)) + ' ' + OPSYM[op] + ' ' + calcShow(bStr) + ' ='; CALC.op = null; CALC.fresh = true; CALC.pct = false; }
    }
  } else if (k === '%') {
    const v = parseFloat(CALC.cur);
    const r = (CALC.op === '+' || CALC.op === '-') ? CALC.prev * v / 100 : v / 100;
    const c = calcClean(r);
    if (c === null) { CALC.err = true; CALC.cur = 'خطا'; }
    else { CALC.cur = c; if (CALC.op !== null) { CALC.fresh = true; CALC.pct = true; } else { CALC.fresh = true; } }
  } else if (k === '±') {
    if (CALC.op !== null && CALC.fresh && !CALC.pct) { CALC.cur = '-0'; CALC.fresh = false; }
    else if (CALC.cur === '0' || CALC.cur === '-0') { CALC.cur = CALC.cur === '0' ? '-0' : '0'; CALC.fresh = false; }
    else CALC.cur = CALC.cur.startsWith('-') ? CALC.cur.slice(1) : '-' + CALC.cur;
  } else if (k === '⌫') {
    if (CALC.fresh) return;
    CALC.cur = CALC.cur.slice(0, -1);
    if (CALC.cur === '' || CALC.cur === '-' || CALC.cur === '-0') CALC.cur = '0';
  } else if (k === 'C') { calcReset(); }
  calcRender();
}
function calcRender(){
  const disp = document.getElementById('calcDisplay'), ex = document.getElementById('calcExpr');
  if (!disp) return;
  const t = calcShow(CALC.cur);
  disp.textContent = t;
  disp.style.fontSize = t.length > 14 ? '1.4rem' : t.length > 10 ? '1.9rem' : '2.5rem';
  disp.classList.toggle('err', CALC.err);
  if (ex) ex.textContent = CALC.expr || '\u00A0';
}

// =====================================================================
//  PDF export (pages are drawn on canvas, so Persian is always correct)
// =====================================================================
const PDF_W = 1240, PDF_H = 1754, PDF_M = 64;
const PDF_FONT = 'Vazirmatn, Tahoma, "Segoe UI", Arial, sans-serif';
const LRI = '\u2066', PDI = '\u2069', RLM = '\u200F';
function pdfWords(text){
  const words = []; let cur = [];
  splitMath(prepMath(text || '')).forEach(sg => {
    if (sg.math) { cur.push({ s: sg.s, math: true }); return; }
    sg.s.split(/(\s+)/).forEach(p => {
      if (!p) return;
      if (/^\s+$/.test(p)) { if (cur.length) { words.push(cur); cur = []; } }
      else cur.push({ s: p, math: false });
    });
  });
  if (cur.length) words.push(cur);
  return words;
}
function pdfSegW(ctx, sg){ ctx.direction = sg.math ? 'ltr' : 'rtl'; return ctx.measureText(sg.s).width; }
function pdfWordW(ctx, w){ return w.reduce((t, sg) => t + pdfSegW(ctx, sg), 0); }
function pdfWrap(ctx, text, font, maxW){
  ctx.font = font; ctx.direction = 'rtl';
  const sp = ctx.measureText(' ').width;
  const lines = []; let line = [], lw = 0;
  pdfWords(text).forEach(w => {
    const ww = pdfWordW(ctx, w);
    if (line.length && lw + sp + ww > maxW) { lines.push(line); line = [w]; lw = ww; }
    else { lw += (line.length ? sp : 0) + ww; line.push(w); }
  });
  if (line.length) lines.push(line);
  ctx.direction = 'rtl';
  return lines.length ? lines : [[]];
}
// draws one line right-to-left; math pieces are drawn left-to-right so signs/sets/roots keep their order
function pdfDrawLine(ctx, line, xRight, y){
  const sp = ctx.measureText(' ').width;
  let x = xRight; ctx.textAlign = 'left';
  line.forEach((w, wi) => {
    if (wi) x -= sp;
    w.forEach(sg => { const wd = pdfSegW(ctx, sg); x -= wd; ctx.fillText(sg.s, x, y); });
  });
  ctx.direction = 'rtl'; ctx.textAlign = 'right';
}
function pdfRound(ctx, x, y, w, h, r){
  ctx.beginPath(); ctx.moveTo(x+r, y); ctx.arcTo(x+w, y, x+w, y+h, r); ctx.arcTo(x+w, y+h, x, y+h, r); ctx.arcTo(x, y+h, x, y, r); ctx.arcTo(x, y, x+w, y, r); ctx.closePath();
}
async function buildWrongPdf(items, ts){
  try { await Promise.race([Promise.all([document.fonts.load('700 30px Vazirmatn', 'سلام ۱۲۳'), document.fonts.load('400 30px Vazirmatn', 'سلام ۱۲۳')]), new Promise(r => setTimeout(r, 3500))]); } catch(e){}
  const pages = []; let cv, ctx, y;
  const R = PDF_W - PDF_M;
  const newPage = (first) => {
    cv = document.createElement('canvas'); cv.width = PDF_W; cv.height = PDF_H;
    ctx = cv.getContext('2d'); ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, PDF_W, PDF_H);
    pages.push(cv);
    if (first) {
      const g = ctx.createLinearGradient(0, 0, PDF_W, 0); g.addColorStop(0, '#7c5cfc'); g.addColorStop(1, '#22c55e');
      ctx.fillStyle = g; ctx.fillRect(0, 0, PDF_W, 230);
      ctx.fillStyle = '#fff'; ctx.font = '800 72px ' + PDF_FONT; ctx.fillText('⚡ HelliQ', R, 105);
      ctx.font = '600 38px ' + PDF_FONT; ctx.fillText('مرور اشتباهات — یادگیری هوشمند', R, 170);
      ctx.textAlign = 'left'; ctx.font = '600 30px ' + PDF_FONT;
      ctx.fillText(RLM + jalaliLong(ts), PDF_M, 105);
      ctx.fillText(RLM + 'تعداد سؤال: ' + toFa(items.length), PDF_M, 160);
      ctx.textAlign = 'right';
      y = 290;
    } else {
      ctx.fillStyle = '#7c5cfc'; ctx.font = '700 28px ' + PDF_FONT; ctx.fillText('HelliQ — مرور اشتباهات', R, 82);
      ctx.fillStyle = '#e5e1fb'; ctx.fillRect(PDF_M, 104, PDF_W - 2*PDF_M, 3);
      y = 150;
    }
  };
  newPage(true);
  const padX = 30, badge = 74;
  const textR = R - padX - badge, textW = PDF_W - 2*PDF_M - 2*padX - badge;
  items.forEach((w, i) => {
    const qL = pdfWrap(ctx, w.q, '700 32px ' + PDF_FONT, textW);
    const opt = 'جواب: ' + (w.correctOpt != null ? 'گزینهٔ ' + toFa((w.correctOpt|0) + 1) + ' — ' : '') + (w.correct || '');
    const aL = pdfWrap(ctx, opt, '700 30px ' + PDF_FONT, textW);
    const eL = pdfWrap(ctx, w.explain || '', '400 27px ' + PDF_FONT, textW);
    const meta = [w.chapter || '', w.source || '', MODE_FA[w.mode] || w.mode || ''].filter(Boolean).join(' | ');
    const mL = pdfWrap(ctx, meta, '600 24px ' + PDF_FONT, textW);
    const h = 30 + qL.length*50 + 14 + aL.length*46 + 10 + eL.length*42 + 14 + mL.length*38 + 26;
    if (y + h > PDF_H - 120) newPage(false);
    ctx.fillStyle = '#f7f5ff'; pdfRound(ctx, PDF_M, y, PDF_W - 2*PDF_M, h, 26); ctx.fill();
    ctx.strokeStyle = '#ddd6fe'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#7c5cfc'; pdfRound(ctx, R - 10, y + 22, 10, h - 44, 5); ctx.fill();
    ctx.beginPath(); ctx.arc(R - padX - 28, y + 54, 28, 0, Math.PI*2); ctx.fillStyle = '#7c5cfc'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 30px ' + PDF_FONT; ctx.textAlign = 'center'; ctx.fillText(toFa(i + 1), R - padX - 28, y + 65); ctx.textAlign = 'right';
    let ty = y + 30 + 36;
    ctx.fillStyle = '#1b1b3a'; ctx.font = '700 32px ' + PDF_FONT; qL.forEach(l => { pdfDrawLine(ctx, l, textR, ty); ty += 50; });
    ty += 14 - 8;
    ctx.fillStyle = '#15803d'; ctx.font = '700 30px ' + PDF_FONT; aL.forEach(l => { pdfDrawLine(ctx, l, textR, ty); ty += 46; });
    ty += 10 - 4;
    ctx.fillStyle = '#334155'; ctx.font = '400 27px ' + PDF_FONT; eL.forEach(l => { pdfDrawLine(ctx, l, textR, ty); ty += 42; });
    ty += 14 - 4;
    ctx.fillStyle = '#7c5cfc'; ctx.font = '600 24px ' + PDF_FONT; mL.forEach(l => { pdfDrawLine(ctx, l, textR, ty); ty += 38; });
    y += h + 26;
  });
  // footers
  pages.forEach((p, i) => {
    const c = p.getContext('2d'); c.direction = 'rtl'; c.fillStyle = '#94a3b8'; c.font = '400 24px ' + PDF_FONT;
    c.textAlign = 'center'; c.fillText(RLM + 'صفحهٔ ' + toFa(i + 1) + ' از ' + toFa(pages.length), PDF_W/2, PDF_H - 50);
    c.textAlign = 'left'; c.fillText('HelliQ', PDF_M, PDF_H - 50);
  });
  const jpegs = pages.map(p => {
    const b64 = p.toDataURL('image/jpeg', 0.92).split(',')[1];
    const bin = atob(b64); const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return { data: arr, w: p.width, h: p.height };
  });
  return makePdf(jpegs);
}
function makePdf(jpegs){
  const enc = new TextEncoder(); const parts = []; let offset = 0; const xref = [];
  const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); offset += b.length; };
  const obj = (id, body) => { xref[id] = offset; push(id + ' 0 obj\n' + body + '\nendobj\n'); };
  push('%PDF-1.4\n'); push(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));
  const n = jpegs.length;
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [' + jpegs.map((_, i) => (3 + 3*i) + ' 0 R').join(' ') + '] /Count ' + n + ' >>');
  jpegs.forEach((j, i) => {
    const pid = 3 + 3*i, cid = pid + 1, iid = pid + 2;
    obj(pid, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + iid + ' 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ' + cid + ' 0 R >>');
    const content = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
    obj(cid, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    xref[iid] = offset;
    push(iid + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + j.w + ' /Height ' + j.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.data.length + ' >>\nstream\n');
    push(j.data); push('\nendstream\nendobj\n');
  });
  const total = 3 + 3*n, pos = offset;
  let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
  for (let i = 1; i < total; i++) x += String(xref[i]).padStart(10, '0') + ' 00000 n \n';
  push(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + pos + '\n%%EOF');
  return new Blob(parts, { type: 'application/pdf' });
}
// ---- PDF history (kept in this browser) ----
function getPdfs(){ try { return JSON.parse(localStorage.getItem('helliq_pdfs')||'[]'); } catch(e){ return []; } }
function savePdfRecord(items){
  const slim = items.map(w => ({ q:w.q, correct:w.correct, correctOpt:w.correctOpt, explain:w.explain, chapter:w.chapter, source:w.source, mode:w.mode, skill:w.skill, subject:w.subject, grade:w.grade }));
  const list = getPdfs(); const sig = JSON.stringify(slim);
  if (list[0] && JSON.stringify(list[0].items) === sig) return list[0];
  const rec = { id: Date.now(), t: Date.now(), count: slim.length, items: slim };
  list.unshift(rec); localStorage.setItem('helliq_pdfs', JSON.stringify(list.slice(0, 20)));
  return rec;
}
async function downloadPdf(rec){
  const blob = await buildWrongPdf(rec.items, rec.t);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'HelliQ-mistakes-' + stampEn(rec.t) + '.pdf';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function renderPdfList(){
  const box = document.getElementById('pdfList'); if (!box) return;
  const list = getPdfs();
  if (!list.length) { box.innerHTML = '<p class="muted-p">هنوز PDF ای دانلود نکرده‌ای. از «مرور غلط‌ها» دکمهٔ دانلود را بزن.</p>'; return; }
  box.innerHTML = list.map(r => '<div class="pdf-row" data-id="' + r.id + '"><div class="pdf-info"><b>📄 مرور اشتباهات</b><span>' + jalaliLong(r.t) + ' — ساعت ' + timeFa(r.t) + ' — ' + toFa(r.count) + ' سؤال</span></div><div class="pdf-actions"><button type="button" class="btn secondary pdf-dl">⬇️ دانلود</button><button type="button" class="icon-btn pdf-del" title="حذف">🗑</button></div></div>').join('');
  box.querySelectorAll('.pdf-row').forEach(row => {
    const id = Number(row.dataset.id);
    row.querySelector('.pdf-dl').onclick = async ev => {
      const b = ev.currentTarget; const old = b.textContent; b.disabled = true; b.textContent = '⏳';
      try { const rec = getPdfs().find(r => r.id === id); if (rec) await downloadPdf(rec); } catch(e){ console.error(e); showToast('ساخت PDF ناموفق بود'); }
      b.disabled = false; b.textContent = old;
    };
    row.querySelector('.pdf-del').onclick = () => { localStorage.setItem('helliq_pdfs', JSON.stringify(getPdfs().filter(r => r.id !== id))); playSound('close'); renderPdfList(); };
  });
}

// =====================================================================
//  Wiring (called from init)
// =====================================================================
function initExtras(){
  initFeatures();
  initFeatures2();
  initFeatures3();
  const $id = id => document.getElementById(id);
  const closeMore = () => { $id('moreSheet')?.classList.add('hidden'); $id('moreBackdrop')?.classList.add('hidden'); };
  const openModal = id => $id(id)?.classList.remove('hidden');
  const closeModal = id => $id(id)?.classList.add('hidden');

  // calculator
  $id('calcBtn')?.addEventListener('click', () => { closeMore(); playSound('info'); calcRender(); openModal('calcModal'); });
  $id('closeCalc')?.addEventListener('click', () => { playSound('close'); closeModal('calcModal'); });
  $id('calcModal')?.addEventListener('click', e => { if (e.target === $id('calcModal')) closeModal('calcModal'); });
  $id('calcPad')?.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    playSound('click'); calcKey(b.dataset.k);
  });
  document.addEventListener('keydown', e => {
    if ($id('calcModal')?.classList.contains('hidden')) return;
    let k = e.key;
    if (k === 'Escape') { closeModal('calcModal'); return; }
    if (/^[۰-۹]$/.test(k)) k = String('۰۱۲۳۴۵۶۷۸۹'.indexOf(k));
    if (k === ',' || k === '٫') k = '.';
    if (k === 'x' || k === 'X') k = '*';
    if (k === 'Enter') k = '=';
    if (k === 'Backspace') k = '⌫';
    if (k === 'Delete' || k === 'c' || k === 'C') k = 'C';
    if (/^[0-9.+\-*/=%]$/.test(k) || k === '⌫' || k === 'C') {
      e.preventDefault(); calcKey(k); playSoundRaw(/^[0-9.]$/.test(k) ? 'key' : k === '=' ? 'equals' : (k === 'C' || k === '⌫') ? 'trash' : 'keyop');
      const btn = document.querySelector('#calcPad button[data-k="' + (k === '*' ? '*' : k) + '"]');
      if (btn) { btn.classList.add('pressed'); setTimeout(() => btn.classList.remove('pressed'), 110); }
    }
  });
  calcRender();

  // pdf list
  $id('pdfsBtn')?.addEventListener('click', () => { closeMore(); playSound('info'); renderPdfList(); openModal('pdfsModal'); });
  $id('closePdfs')?.addEventListener('click', () => { playSound('close'); closeModal('pdfsModal'); });
  $id('pdfsModal')?.addEventListener('click', e => { if (e.target === $id('pdfsModal')) closeModal('pdfsModal'); });

  // review -> pdf
  $id('reviewPdfBtn')?.addEventListener('click', async () => {
    const items = window.__reviewItems || [];
    if (!items.length) return;
    const btn = $id('reviewPdfBtn'); const old = btn.textContent;
    btn.disabled = true; btn.textContent = '⏳ در حال ساخت PDF…'; playSound('start');
    try {
      const rec = savePdfRecord(items);
      await downloadPdf(rec);
      notify('📄', 'PDF آماده شد', 'فایل دانلود شد. از منوی ⋯ ← «PDFهای من» هر وقت خواستی دوباره دانلودش کن.', 'pdf');
    } catch (e) { console.error(e); showToast('ساخت PDF ناموفق بود'); }
    btn.disabled = false; btn.textContent = old;
  });
}

// =====================================================================
//  v7 features — icons, effects, streak, progress, ranks
// =====================================================================
const ICON_PATHS = {
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  volume:'<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  mute:'<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/>',
  more:'<circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><circle cx="17.5" cy="9" r="2.5"/><path d="M22 20v-1a4 4 0 0 0-4-4"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  book:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  bookopen:'<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  trophy:'<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2-1.2.6-2 2-2 3.8M14 14.7V17c0 .6.5 1 1 1.2 1.2.6 2 2 2 3.8"/><path d="M18 2H6v7a6 6 0 0 0 12 0z"/>',
  clipboard:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h4"/>',
  calc:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01M16 19h.01"/>',
  file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  notes:'<path d="M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6z"/><path d="M3 7h3M3 12h3M3 17h3M10 7h6M10 11h4"/>',
  award:'<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/>',
  chart:'<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
  trend:'<path d="M22 7l-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  palette:'<circle cx="12" cy="12" r="10"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="12" cy="7.5" r="1.1"/><circle cx="16.5" cy="11" r="1.1"/><path d="M12 22a3 3 0 0 1 0-6h2"/>',
  layers:'<path d="M12 2 2 7l10 5 10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  sigma:'<path d="M18 7V5H6l6 7-6 7h12v-2"/>',
  convert:'<path d="M7 7h13l-3-3M17 17H4l3 3"/>',
  atom:'<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  lang:'<path d="M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>',
  flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/>',
  target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  trash:'<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  play:'<path d="M7 4l13 8-13 8z"/>',
  pause:'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
  zap:'<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  school:'<path d="M3 21h18M5 21V10l7-6 7 6v11M9 21v-6h6v6"/>',
  map:'<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4z"/><path d="M8 2v16M16 6v16"/>',
  lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  type:'<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  focus:'<circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/>',
  pencil:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  speaker:'<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
  star:'<path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/>',
  heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  rocket:'<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9-.8-.8-2.1-.8-2.9-.1zM12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1 5 0 5 0M12 15v5s3-.6 4-2c1-1.6 0-5 0-5"/>',
  leaf:'<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.6-6.5C10 13.7 12 13 14 11"/>',
  key:'<circle cx="8" cy="15" r="4"/><path d="M10.9 12.1 21 2M18 5l3 3M15 8l2 2"/>',
  flag:'<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  gem:'<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M10 3l-2 6 4 12 4-12-2-6"/>',
  crown:'<path d="M2 18l2-11 5 5 3-8 3 8 5-5 2 11zM2 21h20"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  mountain:'<path d="m8 3 4 8 5-5 5 15H2z"/>',
  cloud:'<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>',
  paw:'<circle cx="5" cy="11" r="2"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="6" r="2"/><circle cx="19" cy="11" r="2"/><path d="M7 17c0-3 2-5 5-5s5 2 5 5c0 2.5-2 3-5 3s-5-.5-5-3z"/>',
  sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
};
function ic(name){ return '<svg class="svg-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICON_PATHS[name] || '') + '</svg>'; }
function hydrateIcons(root){
  (root || document).querySelectorAll('[data-ic]').forEach(el => { if (!el.dataset.icDone) { el.innerHTML = ic(el.dataset.ic); el.dataset.icDone = '1'; } });
}
function setIc(el, name){ if (!el) return; el.innerHTML = ic(name); el.dataset.icDone = '1'; }

// ---------- settings (appearance) ----------
const PREF = {
  get(k, d){ const v = localStorage.getItem('helliq_pref_' + k); return v === null ? d : v; },
  set(k, v){ localStorage.setItem('helliq_pref_' + k, String(v)); },
};
const reduceMotion = () => PREF.get('motion', '1') === '0' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && PREF.get('motion', 'auto') === 'auto');
function applyPrefs(){
  const fs = PREF.get('font', '2');
  document.documentElement.setAttribute('data-fs', fs);
  document.body.classList.toggle('focus-mode', PREF.get('focus', '0') === '1');
  document.body.classList.toggle('no-motion', reduceMotion());
  bgToggle();
}

// ---------- confetti ----------
const FXS = { parts: [], raf: 0, cv: null, cx: null };
function fxCanvas(){
  if (!FXS.cv) { FXS.cv = document.getElementById('fxCanvas'); if (FXS.cv) FXS.cx = FXS.cv.getContext('2d'); }
  if (FXS.cv && (FXS.cv.width !== innerWidth || FXS.cv.height !== innerHeight)) { FXS.cv.width = innerWidth; FXS.cv.height = innerHeight; }
  return FXS.cv;
}
function confetti(x, y, n, power){
  if (reduceMotion() || !fxCanvas()) return;
  const cols = ['#7c5cfc', '#22c55e', '#f59e0b', '#38bdf8', '#f472b6', '#facc15'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = (power || 6) * (0.4 + Math.random());
    FXS.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (power || 6) * 0.7, g: 0.22, life: 70 + Math.random() * 40, c: cols[i % cols.length], s: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, round: Math.random() < 0.35 });
  }
  if (!FXS.raf) FXS.raf = requestAnimationFrame(fxLoop);
}
function fxLoop(){
  const cx = FXS.cx; if (!cx) { FXS.raf = 0; return; }
  cx.clearRect(0, 0, FXS.cv.width, FXS.cv.height);
  FXS.parts = FXS.parts.filter(p => p.life > 0);
  FXS.parts.forEach(p => {
    p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.r += p.vr; p.life--;
    cx.save(); cx.globalAlpha = Math.min(1, p.life / 30); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
    if (p.round) { cx.beginPath(); cx.arc(0, 0, p.s / 2, 0, 7); cx.fill(); } else cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66);
    cx.restore();
  });
  FXS.raf = FXS.parts.length ? requestAnimationFrame(fxLoop) : 0;
  if (!FXS.parts.length) cx.clearRect(0, 0, FXS.cv.width, FXS.cv.height);
}
function bigConfetti(){ confetti(innerWidth * 0.2, innerHeight * 0.3, 55, 9); confetti(innerWidth * 0.8, innerHeight * 0.3, 55, 9); confetti(innerWidth * 0.5, innerHeight * 0.25, 70, 10); }

// ---------- animated subject background ----------
const BG = { cv: null, cx: null, raf: 0, parts: [], theme: 'math', color: '#7c5cfc', last: 0 };
const BG_GLYPHS = {
  math: ['+', '−', '×', '÷', 'π', '√', '∑', '∞', '=', 'x²', '%'],
  science: ['H₂O', 'e⁻', 'Δ', 'λ', 'Ω', 'O₂', 'CO₂', '°C', 'pH', 'Fe'],
  literature: ['ا', 'ب', 'پ', 'ج', 'د', 'ر', 'س', 'ک', 'م', 'ن', '«', '»'],
  social: ['★', '◆', '▲', '●', '♜', '⌂', '☼'],
  english: ['A', 'B', 'Q', 'W', 'abc', '?', '!', 'Aa'],
  religious: ['✦', '✧', '۞', '☾', '✺'],
  geo: ['◉', '⌖', '▲', '≈', '☁', '✈', 'N'],
};
function bgInit(){
  BG.cv = document.getElementById('bgCanvas'); if (!BG.cv) return;
  BG.cx = BG.cv.getContext('2d');
  const rs = () => { BG.cv.width = innerWidth; BG.cv.height = innerHeight; };
  rs(); addEventListener('resize', rs);
  bgTheme(state.subject);
  document.addEventListener('visibilitychange', bgToggle);
  bgToggle();
}
function bgTheme(subj){
  BG.theme = BG_GLYPHS[subj] ? subj : 'math';
  const app = document.getElementById('app'); if (app) app.setAttribute('data-subject', BG.theme);
  try { BG.color = (getComputedStyle(app).getPropertyValue('--mode-accent') || '#7c5cfc').trim() || '#7c5cfc'; } catch (e) {}
  const g = BG_GLYPHS[BG.theme], n = innerWidth < 600 ? 16 : 26;
  BG.parts = Array.from({ length: n }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, s: 16 + Math.random() * 30, g: g[Math.floor(Math.random() * g.length)], vy: 0.12 + Math.random() * 0.3, ph: Math.random() * 6, a: 0.05 + Math.random() * 0.09 }));
}
function bgToggle(){
  const on = PREF.get('bg', '1') === '1' && !reduceMotion() && !document.hidden;
  if (BG.cv) BG.cv.style.display = PREF.get('bg', '1') === '1' ? '' : 'none';
  if (on && !BG.raf && BG.cv) BG.raf = requestAnimationFrame(bgLoop);
  if (!on && BG.raf) { cancelAnimationFrame(BG.raf); BG.raf = 0; }
}
function bgLoop(ts){
  if (ts - BG.last < 33) { BG.raf = requestAnimationFrame(bgLoop); return; }
  BG.last = ts;
  const c = BG.cx; c.clearRect(0, 0, BG.cv.width, BG.cv.height); c.fillStyle = BG.color; c.textAlign = 'center';
  BG.parts.forEach(p => {
    p.y -= p.vy; p.ph += 0.01; if (p.y < -40) { p.y = BG.cv.height + 40; p.x = Math.random() * BG.cv.width; }
    c.globalAlpha = p.a; c.font = '700 ' + p.s + 'px Vazirmatn, sans-serif'; c.fillText(p.g, p.x + Math.sin(p.ph) * 14, p.y);
  });
  c.globalAlpha = 1;
  BG.raf = requestAnimationFrame(bgLoop);
}

// ---------- ranks, frames, avatars ----------
const RANK_STEPS = [0, 50, 150, 300, 500];
function rankIndex(){ const p = state.rankPoints; let r = 0; RANK_STEPS.forEach((s, i) => { if (p >= s) r = i; }); return r; }
const AV_ICONS = ['zap','atom','trophy','flame','globe','book','school','target','sparkle','music','timer','award','calc','sigma','lang','map','sun','moon','bookopen','chart','trend','palette','layers','eye','star','heart','rocket','leaf','key','flag','gem','crown','shield','mountain','cloud','paw'];
const AV_GRAD = [['#7c5cfc','#38bdf8'],['#f97316','#facc15'],['#22c55e','#14b8a6'],['#ec4899','#f97316'],['#6366f1','#a855f7'],['#0ea5e9','#22c55e'],['#ef4444','#f59e0b'],['#14b8a6','#6366f1'],['#a855f7','#ec4899'],['#84cc16','#22c55e'],['#f43f5e','#8b5cf6'],['#06b6d4','#3b82f6']];
function avHTML(key){
  let i = AVATARS_ALL.indexOf(key); if (i < 0) i = 0;
  const g = AV_GRAD[(i + Math.floor(i / 12)) % 12];
  return '<span class="av" style="--a:' + g[0] + ';--b:' + g[1] + '">' + ic(AV_ICONS[i % AV_ICONS.length]) + '</span>';
}
function unlockedAvatars(){ return Math.min(AVATARS_ALL.length, 12 + 9 * rankIndex()); }
function applyRankFrame(){
  const r = rankIndex();
  ['profileBtn', 'avatarPreview'].forEach(id => { const el = document.getElementById(id); if (el) { el.className = el.className.replace(/\brk\d\b/g, '').trim() + ' rk' + r; } });
}

// ---------- streak ----------
function ymd(t){ const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function getStreak(){ try { return JSON.parse(localStorage.getItem('helliq_streak') || '{}'); } catch (e) { return {}; } }
function streakNow(){
  const s = getStreak(); if (!s.last) return 0;
  return (s.last === ymd(Date.now()) || s.last === ymd(Date.now() - 86400000)) ? (s.count || 0) : 0;
}
function updateStreakUI(){
  const el = document.getElementById('streakVal'); if (el) el.textContent = toFa(streakNow());
  const st = document.getElementById('streakStat'); if (st) st.classList.toggle('lit', streakNow() > 0);
}
function touchStreak(){
  const s = getStreak(), today = ymd(Date.now());
  if (s.last === today) return;
  s.count = (s.last === ymd(Date.now() - 86400000)) ? (s.count || 0) + 1 : 1;
  s.last = today; s.best = Math.max(s.best || 0, s.count);
  localStorage.setItem('helliq_streak', JSON.stringify(s));
  const bonus = Math.min(20, s.count * 2);
  state.bankPoints += bonus; saveBank(); updateHUD(); updateStreakUI();
  setTimeout(() => {
    playSound('streak');
    notify(ic('flame'), 'استریک ' + toFa(s.count) + ' روزه!', s.count > 1 ? ('پشت‌سرهم ' + toFa(s.count) + ' روز بازی کردی. پاداش: +' + toFa(bonus) + ' امتیاز') : ('امروز را شروع کردی. فردا هم بیا تا استریک بسازی. پاداش: +' + toFa(bonus) + ' امتیاز'), 'streak');
    [3, 7, 14, 30].forEach(m => { if (s.count >= m) unlockAch('streak_' + m); });
  }, 1500);
}

// ---------- progress tracking ----------
function getProg(){ try { return JSON.parse(localStorage.getItem('helliq_prog') || '{}'); } catch (e) { return {}; } }
function recordAnswer(q, ok){
  try {
    const p = getProg(); p.sub = p.sub || {}; p.days = p.days || {}; p.skills = p.skills || {};
    const sk = q.grade + '_' + q.subject; const a = (p.sub[sk] = p.sub[sk] || { c: 0, w: 0 }); ok ? a.c++ : a.w++;
    const d = ymd(Date.now()); const b = (p.days[d] = p.days[d] || { c: 0, w: 0 }); ok ? b.c++ : b.w++;
    const k = q.subject + '|' + (q.skill || '—') + '|' + q.grade; const s = (p.skills[k] = p.skills[k] || { c: 0, t: 0, sub: q.subject, g: q.grade, skill: q.skill || '—' }); s.t++; if (ok) s.c++;
    const keys = Object.keys(p.days).sort(); while (keys.length > 70) delete p.days[keys.shift()];
    localStorage.setItem('helliq_prog', JSON.stringify(p));
  } catch (e) {}
}
// ---------- smart review (practice only your own mistakes) ----------
function isSmart(){ return state.mode === 'practice' && state.practiceSub === 'smart'; }
function smartPool(){
  const set = new Set(state.wrongLog.map(w => w.q));
  return BANK.filter(q => set.has(q.q));
}
function smartMark(q){
  const i = state.wrongLog.findIndex(w => w.q === q.q); if (i < 0) return;
  const w = state.wrongLog[i]; w.ok = (w.ok || 0) + 1;
  if (w.ok >= 2) { state.smartMastered = (state.smartMastered || 0) + 1; state.wrongLog.splice(i, 1); notify(ic('check'), 'این مورد رو یاد گرفتی!', 'دو بار درست جواب دادی؛ از لیست غلط‌ها حذف شد.', 'task'); }
  localStorage.setItem('helliq_wrongs', JSON.stringify(state.wrongLog));
  updateSmartHint();
}
function updateSmartHint(){
  const el = document.getElementById('smartHint'); if (!el) return;
  const n = smartPool().length;
  el.textContent = n >= 3 ? ('فقط سوال‌های غلطِ قبلیِ خودت · ' + toFa(n) + ' سوال آماده · با دو بار درست، از لیست غلط‌ها حذف می‌شود') : 'هنوز غلط کافی نداری (حداقل ۳ سوال). اول چند دور بازی کن!';
  el.classList.toggle('warn', n < 3);
}

// =====================================================================
//  Tools: pomodoro, formulas, converter, periodic table, dictionary
// =====================================================================
const TOOLS = {
  pomo:    { title: 'تایمر تمرکز', icon: 'timer' },
  formula: { title: 'فرمول‌نامه', icon: 'sigma' },
  conv:    { title: 'تبدیل واحد', icon: 'convert' },
  table:   { title: 'جدول تناوبی', icon: 'atom' },
  dict:    { title: 'دیکشنری', icon: 'lang' },
};
let toolOpen = null;
function mathHTML(s){ return '<span class="math-ltr" dir="ltr">' + esc(s) + '</span>'; }
function openTool(id){
  taskEvent('tool',{id});
  const m = document.getElementById('toolModal'), t = TOOLS[id]; if (!m || !t) return;
  toolOpen = id;
  document.getElementById('toolTitle').innerHTML = '<span class="h-ic">' + ic(t.icon) + '</span> ' + t.title;
  const body = document.getElementById('toolBody'); body.innerHTML = '';
  m.querySelector('.modal-content').classList.toggle('wide', id === 'table' || id === 'formula');
  m.querySelector('.modal-content').classList.toggle('table-full', id === 'table');
  if (id === 'table' && innerWidth < 600 && innerHeight > innerWidth) setTimeout(() => showToast('برای جدول بزرگ‌تر، گوشی را افقی بچرخان'), 400);
  ({ pomo: renderPomo, formula: renderFormula, conv: renderConv, table: renderTable, dict: renderDict })[id](body);
  m.classList.remove('hidden');
}
function closeTool(){ document.getElementById('toolModal')?.classList.add('hidden'); toolOpen = null; }

// ---------- pomodoro ----------
const POMO = { presets: { '25/5': [25, 5], '15/3': [15, 3], '45/10': [45, 10], '50/10': [50, 10] }, preset: PREF.get('pomo', '25/5'), mode: 'focus', total: 1500, left: 1500, running: false, endAt: 0, timer: 0 };
function pomoReset(){ const [f, b] = POMO.presets[POMO.preset] || [25, 5]; POMO.total = (POMO.mode === 'focus' ? f : b) * 60; POMO.left = POMO.total; POMO.running = false; clearInterval(POMO.timer); }
pomoReset();
function pomoDone(){
  clearInterval(POMO.timer); POMO.running = false;
  playSound('timer');
  if (POMO.mode === 'focus') {
    const d = dayc(); d.focus = (d.focus || 0) + 1; saveDayc(d); runTaskCheck();
    notify(ic('timer'), 'جلسهٔ تمرکز تمام شد', 'آفرین! حالا یک استراحت کوتاه بکن.', 'task');
    POMO.mode = 'break';
  } else { notify(ic('timer'), 'استراحت تمام شد', 'آمادهٔ جلسهٔ بعدی هستی؟', 'task'); POMO.mode = 'focus'; }
  pomoReset(); if (toolOpen === 'pomo') renderPomo(document.getElementById('toolBody'));
}
function pomoTick(){
  POMO.left = Math.max(0, Math.round((POMO.endAt - Date.now()) / 1000));
  if (POMO.left <= 0) return pomoDone();
  if (toolOpen === 'pomo') pomoPaint();
}
function pomoPaint(){
  const t = document.getElementById('pomoTime'), r = document.getElementById('pomoRing'); if (!t || !r) return;
  const m = Math.floor(POMO.left / 60), s = POMO.left % 60;
  t.textContent = toFa(String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'));
  r.style.strokeDashoffset = String(477.5 * (1 - POMO.left / POMO.total));
}
function renderPomo(body){
  const today = dayc().focus || 0;
  body.innerHTML = `
    <div class="pomo">
      <div class="seg">
        <button type="button" class="seg-btn ${POMO.mode === 'focus' ? 'on' : ''}" data-m="focus">تمرکز</button>
        <button type="button" class="seg-btn ${POMO.mode === 'break' ? 'on' : ''}" data-m="break">استراحت</button>
      </div>
      <div class="pomo-ring-wrap">
        <svg viewBox="0 0 180 180" class="pomo-ring"><circle cx="90" cy="90" r="76" class="pr-bg"/><circle id="pomoRing" cx="90" cy="90" r="76" class="pr-fg" transform="rotate(-90 90 90)"/></svg>
        <div class="pomo-center"><div id="pomoTime" class="pomo-time" dir="ltr">۲۵:۰۰</div><div class="pomo-sub">${POMO.mode === 'focus' ? 'زمان تمرکز' : 'زمان استراحت'}</div></div>
      </div>
      <div class="pomo-actions">
        <button type="button" id="pomoGo" class="btn primary">${POMO.running ? 'توقف' : 'شروع'}</button>
        <button type="button" id="pomoRst" class="btn secondary">از نو</button>
      </div>
      <div class="chip-row" id="pomoPresets">${Object.keys(POMO.presets).map(k => `<button type="button" class="chip ${k === POMO.preset ? 'on' : ''}" data-p="${k}"><span dir="ltr">${toFa(k)}</span></button>`).join('')}</div>
      <p class="muted-p">جلسه‌های تمرکز امروز: <b>${toFa(today)}</b> — هر جلسه یک وظیفهٔ روزانه هم حساب می‌شود.</p>
    </div>`;
  pomoPaint();
  body.querySelectorAll('.seg-btn').forEach(b => b.onclick = () => { POMO.mode = b.dataset.m; pomoReset(); renderPomo(body); });
  body.querySelectorAll('#pomoPresets .chip').forEach(b => b.onclick = () => { POMO.preset = b.dataset.p; PREF.set('pomo', POMO.preset); pomoReset(); renderPomo(body); });
  document.getElementById('pomoGo').onclick = () => {
    if (POMO.running) { POMO.running = false; clearInterval(POMO.timer); }
    else { POMO.running = true; POMO.endAt = Date.now() + POMO.left * 1000; clearInterval(POMO.timer); POMO.timer = setInterval(pomoTick, 250); }
    renderPomo(body);
  };
  document.getElementById('pomoRst').onclick = () => { pomoReset(); renderPomo(body); };
}

// ---------- formulas ----------
const FORMULAS = {
  'ریاضی': [
    ['مربع دو جمله‌ای', '(a + b)² = a² + 2ab + b²'], ['مربع تفاضل', '(a − b)² = a² − 2ab + b²'], ['اتحاد مزدوج', 'a² − b² = (a − b)(a + b)'],
    ['جملهٔ مشترک', '(x + a)(x + b) = x² + (a + b)x + ab'], ['دلتا', 'Δ = b² − 4ac'], ['ریشه‌های درجه ۲', 'x = (−b ± √Δ) / 2a'],
    ['مجموع و ضرب ریشه‌ها', 'S = −b/a ,  P = c/a'], ['شیب خط', 'm = (y₂ − y₁) / (x₂ − x₁)'], ['معادلهٔ خط', 'y = mx + b'],
    ['قوانین توان', 'aᵐ × aⁿ = aᵐ⁺ⁿ ,  (aᵐ)ⁿ = aᵐⁿ ,  a⁻ⁿ = 1/aⁿ'], ['درصد', 'بخش = کل × درصد ÷ ۱۰۰'], ['میانگین', 'جمع داده‌ها ÷ تعداد'], ['احتمال', 'حالت‌های مطلوب ÷ همهٔ حالت‌ها'],
  ],
  'هندسه': [
    ['مساحت مستطیل', 'S = a × b'], ['محیط مستطیل', 'P = 2(a + b)'], ['مساحت مثلث', 'S = (قاعده × ارتفاع) / 2'], ['فیثاغورس', 'c² = a² + b²'],
    ['مساحت دایره', 'S = πr²'], ['محیط دایره', 'C = 2πr'], ['مساحت ذوزنقه', 'S = (a + b) × h / 2'], ['مساحت لوزی', 'S = (d₁ × d₂) / 2'],
    ['حجم مکعب مستطیل', 'V = a × b × c'], ['حجم استوانه', 'V = πr²h'], ['حجم مخروط', 'V = πr²h / 3'], ['حجم کره', 'V = 4πr³ / 3'], ['زوایای n ضلعی', '(n − 2) × 180°'],
  ],
  'فیزیک': [
    ['سرعت', 'v = d / t'], ['شتاب', 'a = Δv / Δt'], ['قانون دوم نیوتن', 'F = m × a'], ['وزن', 'W = m × g   (g ≈ 10 N/kg)'], ['فشار', 'P = F / A'],
    ['فشار مایع', 'P = ρ × g × h'], ['چگالی', 'ρ = m / V'], ['کار', 'W = F × d'], ['توان', 'P = W / t'], ['انرژی جنبشی', 'Ek = ½ m v²'],
    ['انرژی پتانسیل', 'Ep = m g h'], ['گرما', 'Q = m c Δθ'], ['قانون اهم', 'V = I × R'], ['توان الکتریکی', 'P = V × I'],
  ],
  'شیمی و زیست': [
    ['پروتون', 'تعداد پروتون = عدد اتمی (Z)'], ['عدد جرمی', 'A = Z + N'], ['اتم خنثی', 'الکترون = پروتون = Z'], ['غلظت', 'غلظت = جرم حل‌شونده ÷ حجم محلول'],
    ['pH', 'pH < 7 اسیدی ,  pH = 7 خنثی ,  pH > 7 بازی'], ['فتوسنتز', '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂'], ['تنفس یاخته‌ای', 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + انرژی'],
  ],
};
function renderFormula(body){
  const tabs = Object.keys(FORMULAS); let cur = PREF.get('ftab', tabs[0]); if (!FORMULAS[cur]) cur = tabs[0];
  const paint = () => {
    body.innerHTML = `<div class="chip-row">${tabs.map(t => `<button type="button" class="chip ${t === cur ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div><div class="formula-list">${FORMULAS[cur].map(([n, f]) => `<div class="formula-row"><span class="f-name">${n}</span>${/[\u0600-\u06FF]/.test(f) ? formatQText(f) : mathHTML(f)}</div>`).join('')}</div>`;
    body.querySelectorAll('.chip').forEach(c => c.onclick = () => { cur = c.dataset.t; PREF.set('ftab', cur); paint(); });
  };
  paint();
}

// ---------- converter ----------
const UNITS = {
  'طول': { base: 'm', list: { 'کیلومتر': 1000, 'متر': 1, 'سانتی‌متر': 0.01, 'میلی‌متر': 0.001, 'مایل': 1609.344, 'فوت': 0.3048, 'اینچ': 0.0254 } },
  'جرم': { base: 'kg', list: { 'تن': 1000, 'کیلوگرم': 1, 'گرم': 0.001, 'میلی‌گرم': 0.000001, 'پوند': 0.45359237, 'اونس': 0.028349523 } },
  'زمان': { base: 's', list: { 'روز': 86400, 'ساعت': 3600, 'دقیقه': 60, 'ثانیه': 1, 'میلی‌ثانیه': 0.001 } },
  'مساحت': { base: 'm²', list: { 'کیلومتر مربع': 1e6, 'هکتار': 1e4, 'متر مربع': 1, 'سانتی‌متر مربع': 1e-4 } },
  'حجم': { base: 'L', list: { 'متر مکعب': 1000, 'لیتر': 1, 'میلی‌لیتر': 0.001, 'گالن': 3.785411784 } },
  'سرعت': { base: 'm/s', list: { 'متر بر ثانیه': 1, 'کیلومتر بر ساعت': 1 / 3.6, 'مایل بر ساعت': 0.44704, 'گره دریایی': 0.514444 } },
  'دما': { temp: true, list: { 'سلسیوس (°C)': 1, 'فارنهایت (°F)': 1, 'کلوین (K)': 1 } },
  'داده': { base: 'B', list: { 'گیگابایت': 1073741824, 'مگابایت': 1048576, 'کیلوبایت': 1024, 'بایت': 1 } },
};
const parseNum = s => { const n = parseFloat(String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٫,،]/g, '.').replace(/[^\d.\-eE+]/g, '')); return n; };
function fmtNum(n){
  if (!isFinite(n)) return '—';
  const a = Math.abs(n); let s;
  if (a !== 0 && (a >= 1e12 || a < 1e-6)) s = n.toExponential(4); else s = String(parseFloat(n.toPrecision(8)));
  const [i, d] = s.split('.'); return toFa(i.replace(/\B(?=(\d{3})+(?!\d))/g, '٬')) + (d ? '٫' + toFa(d) : '');
}
function convertTemp(v, from, to){
  let c = from.startsWith('سلسیوس') ? v : from.startsWith('فارنهایت') ? (v - 32) * 5 / 9 : v - 273.15;
  return to.startsWith('سلسیوس') ? c : to.startsWith('فارنهایت') ? c * 9 / 5 + 32 : c + 273.15;
}
function renderConv(body){
  const cats = Object.keys(UNITS); let cat = PREF.get('ccat', cats[0]); if (!UNITS[cat]) cat = cats[0];
  const paint = () => {
    const units = Object.keys(UNITS[cat].list);
    body.innerHTML = `
      <div class="chip-row">${cats.map(c => `<button type="button" class="chip ${c === cat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div>
      <div class="conv">
        <input id="cvIn" class="text-input" inputmode="decimal" value="1" dir="ltr" aria-label="مقدار">
        <select id="cvFrom" class="text-input">${units.map((u, i) => `<option ${i === 0 ? 'selected' : ''}>${u}</option>`).join('')}</select>
        <button type="button" id="cvSwap" class="icon-btn" title="جابه‌جایی">${ic('convert')}</button>
        <select id="cvTo" class="text-input">${units.map((u, i) => `<option ${i === 1 ? 'selected' : ''}>${u}</option>`).join('')}</select>
        <div class="conv-out" id="cvOut" dir="ltr">—</div>
      </div>`;
    const calc = () => {
      const v = parseNum(document.getElementById('cvIn').value), f = document.getElementById('cvFrom').value, t = document.getElementById('cvTo').value;
      const out = document.getElementById('cvOut');
      if (!isFinite(v)) { out.textContent = '—'; return; }
      const r = UNITS[cat].temp ? convertTemp(v, f, t) : v * UNITS[cat].list[f] / UNITS[cat].list[t];
      out.innerHTML = fmtNum(v) + ' ' + f + ' = <b>' + fmtNum(r) + '</b> ' + t;
    };
    ['cvIn', 'cvFrom', 'cvTo'].forEach(id => document.getElementById(id).addEventListener('input', calc));
    document.getElementById('cvSwap').onclick = () => { const a = document.getElementById('cvFrom'), b = document.getElementById('cvTo'); const t = a.value; a.value = b.value; b.value = t; calc(); };
    body.querySelectorAll('.chip').forEach(c => c.onclick = () => { cat = c.dataset.c; PREF.set('ccat', cat); paint(); });
    calc();
  };
  paint();
}

// ---------- periodic table ----------
const EL = `1 H هیدروژن 1.008|2 He هلیم 4.0026|3 Li لیتیم 6.94|4 Be بریلیم 9.0122|5 B بور 10.81|6 C کربن 12.011|7 N نیتروژن 14.007|8 O اکسیژن 15.999|9 F فلوئور 18.998|10 Ne نئون 20.18|11 Na سدیم 22.99|12 Mg منیزیم 24.305|13 Al آلومینیم 26.982|14 Si سیلیسیم 28.085|15 P فسفر 30.974|16 S گوگرد 32.06|17 Cl کلر 35.45|18 Ar آرگون 39.948|19 K پتاسیم 39.098|20 Ca کلسیم 40.078|21 Sc اسکاندیم 44.956|22 Ti تیتانیم 47.867|23 V وانادیم 50.942|24 Cr کروم 51.996|25 Mn منگنز 54.938|26 Fe آهن 55.845|27 Co کبالت 58.933|28 Ni نیکل 58.693|29 Cu مس 63.546|30 Zn روی 65.38|31 Ga گالیم 69.723|32 Ge ژرمانیم 72.63|33 As آرسنیک 74.922|34 Se سلنیم 78.971|35 Br برم 79.904|36 Kr کریپتون 83.798|37 Rb روبیدیم 85.468|38 Sr استرانسیم 87.62|39 Y ایتریم 88.906|40 Zr زیرکونیم 91.224|41 Nb نیوبیم 92.906|42 Mo مولیبدن 95.95|43 Tc تکنسیم 98|44 Ru روتنیم 101.07|45 Rh رودیم 102.91|46 Pd پالادیم 106.42|47 Ag نقره 107.87|48 Cd کادمیم 112.41|49 In ایندیم 114.82|50 Sn قلع 118.71|51 Sb آنتیموان 121.76|52 Te تلوریم 127.6|53 I ید 126.9|54 Xe زنون 131.29|55 Cs سزیم 132.91|56 Ba باریم 137.33|57 La لانتان 138.91|58 Ce سریم 140.12|59 Pr پرازئودیم 140.91|60 Nd نئودیمیم 144.24|61 Pm پرومتیم 145|62 Sm سامریم 150.36|63 Eu اروپیم 151.96|64 Gd گادولینیم 157.25|65 Tb تربیم 158.93|66 Dy دیسپروزیم 162.5|67 Ho هولمیم 164.93|68 Er اربیم 167.26|69 Tm تولیم 168.93|70 Yb ایتربیم 173.05|71 Lu لوتتیم 174.97|72 Hf هافنیم 178.49|73 Ta تانتال 180.95|74 W تنگستن 183.84|75 Re رنیم 186.21|76 Os اسمیم 190.23|77 Ir ایریدیم 192.22|78 Pt پلاتین 195.08|79 Au طلا 196.97|80 Hg جیوه 200.59|81 Tl تالیم 204.38|82 Pb سرب 207.2|83 Bi بیسموت 208.98|84 Po پولونیم 209|85 At آستاتین 210|86 Rn رادون 222|87 Fr فرانسیم 223|88 Ra رادیم 226|89 Ac اکتینیم 227|90 Th توریم 232.04|91 Pa پروتاکتینیم 231.04|92 U اورانیم 238.03|93 Np نپتونیم 237|94 Pu پلوتونیم 244|95 Am امریسیم 243|96 Cm کوریم 247|97 Bk برکلیم 247|98 Cf کالیفرنیم 251|99 Es انیشتینیم 252|100 Fm فرمیم 257|101 Md مندلیفیم 258|102 No نوبلیم 259|103 Lr لارنسیم 266|104 Rf رادرفوردیم 267|105 Db دوبنیم 268|106 Sg سیبورگیم 269|107 Bh بوریم 270|108 Hs هاسیم 277|109 Mt مایتنریم 278|110 Ds دارمشتادتیم 281|111 Rg رونتگنیم 282|112 Cn کوپرنیسیم 285|113 Nh نیهونیم 286|114 Fl فلروویم 289|115 Mc مسکوویم 290|116 Lv لیورموریم 293|117 Ts تنسین 294|118 Og اوگانسون 294`.split('|').map(x => { const [z, s, n, m] = x.split(' '); return { z: +z, s, n, m: parseFloat(m) }; });
const EL_CAT = [
  ['alk', 'فلز قلیایی', '#f87171', [3, 11, 19, 37, 55, 87]], ['alke', 'قلیایی خاکی', '#fb923c', [4, 12, 20, 38, 56, 88]],
  ['tm', 'فلز واسطه', '#facc15', [...Array(10).keys()].map(i => 21 + i).concat([...Array(10).keys()].map(i => 39 + i), [...Array(9).keys()].map(i => 72 + i), [104, 105, 106, 107, 108])],
  ['pt', 'فلز اصلی', '#4ade80', [13, 31, 49, 50, 81, 82, 83, 84]], ['met', 'شبه‌فلز', '#2dd4bf', [5, 14, 32, 33, 51, 52]],
  ['non', 'نافلز', '#38bdf8', [1, 6, 7, 8, 15, 16, 34]], ['hal', 'هالوژن', '#a78bfa', [9, 17, 35, 53, 85]], ['nob', 'گاز نجیب', '#f472b6', [2, 10, 18, 36, 54, 86]],
  ['lan', 'لانتانید', '#fbbf24', [...Array(15).keys()].map(i => 57 + i)], ['act', 'اکتینید', '#fb7185', [...Array(15).keys()].map(i => 89 + i)],
  ['unk', 'ناشناخته', '#94a3b8', [109, 110, 111, 112, 113, 114, 115, 116, 117, 118]],
];
const elCat = z => EL_CAT.find(c => c[3].includes(z)) || EL_CAT[10];
function elPos(z){
  if (z === 1) return [1, 1]; if (z === 2) return [1, 18];
  if (z <= 4) return [2, z - 2]; if (z <= 10) return [2, z + 8];
  if (z <= 12) return [3, z - 10]; if (z <= 18) return [3, z];
  if (z <= 36) return [4, z - 18]; if (z <= 54) return [5, z - 36];
  if (z <= 56) return [6, z - 54]; if (z <= 71) return [8, z - 57 + 3]; if (z <= 86) return [6, z - 68];
  if (z <= 88) return [7, z - 86]; if (z <= 103) return [9, z - 89 + 3]; return [7, z - 100];
}
// ---------- dictionary ----------
const DICT = `school|n|مدرسه;student|n|دانش‌آموز;teacher|n|معلم;book|n|کتاب;pen|n|خودکار;pencil|n|مداد;desk|n|میز تحریر;class|n|کلاس;homework|n|تکلیف;exam|n|امتحان;lesson|n|درس;question|n|سؤال;answer|n|پاسخ;library|n|کتابخانه;friend|n|دوست;family|n|خانواده;mother|n|مادر;father|n|پدر;brother|n|برادر;sister|n|خواهر;grandmother|n|مادربزرگ;uncle|n|عمو/دایی;aunt|n|عمه/خاله;house|n|خانه;room|n|اتاق;kitchen|n|آشپزخانه;garden|n|باغچه;window|n|پنجره;door|n|در;table|n|میز;chair|n|صندلی;bread|n|نان;butter|n|کره;cheese|n|پنیر;milk|n|شیر;water|n|آب;rice|n|برنج;apple|n|سیب;banana|n|موز;breakfast|n|صبحانه;lunch|n|ناهار;dinner|n|شام;dog|n|سگ;cat|n|گربه;bird|n|پرنده;fish|n|ماهی;horse|n|اسب;rabbit|n|خرگوش;puppy|n|توله‌سگ;animal|n|حیوان;tree|n|درخت;flower|n|گل;river|n|رودخانه;mountain|n|کوه;sea|n|دریا;sun|n|خورشید;moon|n|ماه;star|n|ستاره;sky|n|آسمان;rain|n|باران;snow|n|برف;wind|n|باد;weather|n|آب‌وهوا;city|n|شهر;village|n|روستا;country|n|کشور;street|n|خیابان;car|n|ماشین;bus|n|اتوبوس;train|n|قطار;plane|n|هواپیما;ticket|n|بلیت;doctor|n|پزشک;hospital|n|بیمارستان;computer|n|رایانه;phone|n|تلفن;environment|n|محیط زیست;health|n|سلامتی;happiness|n|شادی;time|n|زمان;day|n|روز;week|n|هفته;month|n|ماه (تقویمی);year|n|سال;morning|n|صبح;night|n|شب;go|v|رفتن;come|v|آمدن;eat|v|خوردن;drink|v|نوشیدن;sleep|v|خوابیدن;run|v|دویدن;walk|v|راه رفتن;read|v|خواندن;write|v|نوشتن;speak|v|صحبت کردن;listen|v|گوش دادن;look|v|نگاه کردن;see|v|دیدن;play|v|بازی کردن;study|v|درس خواندن;learn|v|یاد گرفتن;teach|v|یاد دادن;help|v|کمک کردن;buy|v|خریدن;sell|v|فروختن;open|v|باز کردن;close|v|بستن;begin|v|شروع کردن;finish|v|تمام کردن;work|v|کار کردن;live|v|زندگی کردن;love|v|دوست داشتن;like|v|پسندیدن;want|v|خواستن;need|v|نیاز داشتن;know|v|دانستن;think|v|فکر کردن;understand|v|فهمیدن;remember|v|به یاد آوردن;protect|v|محافظت کردن;visit|v|بازدید کردن;big|a|بزرگ;small|a|کوچک;tall|a|بلند‌قد;short|a|کوتاه;long|a|دراز;new|a|جدید;old|a|قدیمی/پیر;young|a|جوان;good|a|خوب;bad|a|بد;happy|a|شاد;sad|a|غمگین;early|a|زود;late|a|دیر;easy|a|آسان;difficult|a|سخت;hot|a|گرم;cold|a|سرد;wet|a|خیس;dry|a|خشک;clean|a|تمیز;dirty|a|کثیف;beautiful|a|زیبا;kind|a|مهربان;clever|a|باهوش;ill|a|بیمار;tired|a|خسته;fast|a|سریع;slow|a|آهسته;quickly|d|به سرعت;slowly|d|به آرامی;always|d|همیشه;never|d|هرگز;often|d|اغلب;sometimes|d|گاهی;today|d|امروز;tomorrow|d|فردا;yesterday|d|دیروز;on|p|روی;in|p|در;under|p|زیر;behind|p|پشت;between|p|بین;with|p|با;without|p|بدون`.split(';').map(x => { const [en, pos, fa] = x.split('|'); return { en, pos, fa }; });
const POS_FA = { n: 'اسم', v: 'فعل', a: 'صفت', d: 'قید', p: 'حرف اضافه' };
function renderDict(body){
  let pos = 'all';
  const canSpeak = 'speechSynthesis' in window;
  body.innerHTML = `<input id="dictQ" class="text-input" placeholder="جست‌وجو: انگلیسی یا فارسی" autocomplete="off" dir="auto">
    <div class="chip-row" id="dictPos"><button type="button" class="chip on" data-p="all">همه</button>${Object.keys(POS_FA).map(k => `<button type="button" class="chip" data-p="${k}">${POS_FA[k]}</button>`).join('')}</div>
    <div id="dictList" class="dict-list"></div>`;
  const paint = () => {
    const q = document.getElementById('dictQ').value.trim().toLowerCase();
    const list = DICT.filter(w => (pos === 'all' || w.pos === pos) && (!q || w.en.includes(q) || w.fa.includes(q))).slice(0, 80);
    document.getElementById('dictList').innerHTML = list.length ? list.map(w => `<div class="dict-row"><span class="d-en" dir="ltr">${w.en}</span><span class="d-pos">${POS_FA[w.pos]}</span><span class="d-fa">${w.fa}</span>${canSpeak ? `<button type="button" class="icon-btn d-say" data-w="${w.en}" title="تلفظ">${ic('speaker')}</button>` : ''}</div>`).join('') : '<p class="muted-p">چیزی پیدا نشد.</p>';
    document.querySelectorAll('.d-say').forEach(b => b.onclick = () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(b.dataset.w); u.lang = 'en-US'; u.rate = 0.85; speechSynthesis.speak(u); } catch (e) {} });
  };
  document.getElementById('dictQ').addEventListener('input', paint);
  body.querySelectorAll('#dictPos .chip').forEach(c => c.onclick = () => { pos = c.dataset.p; body.querySelectorAll('#dictPos .chip').forEach(x => x.classList.toggle('on', x === c)); paint(); });
  paint();
}

// =====================================================================
//  Notes (PDF library in IndexedDB)
// =====================================================================
const NOTEDB = { db: null };
function idbOpen(){
  return new Promise((res, rej) => {
    if (NOTEDB.db) return res(NOTEDB.db);
    if (!window.indexedDB) return rej(new Error('IndexedDB not supported'));
    const r = indexedDB.open('helliq_db', 2);
    r.onupgradeneeded = () => { ['notes', 'songs'].forEach(n => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id', autoIncrement: true }); }); };
    r.onsuccess = () => { NOTEDB.db = r.result; res(r.result); };
    r.onerror = () => rej(r.error);
  });
}
const idbReq = rq => new Promise((res, rej) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
async function notesAll(){ const db = await idbOpen(); const all = await idbReq(db.transaction('notes').objectStore('notes').getAll()); return all.sort((a, b) => b.added - a.added); }
async function noteAdd(file, subject){ const db = await idbOpen(); return idbReq(db.transaction('notes', 'readwrite').objectStore('notes').add({ name: file.name.replace(/\.pdf$/i, ''), subject, size: file.size, added: Date.now(), blob: file })); }
async function noteGet(id){ const db = await idbOpen(); return idbReq(db.transaction('notes').objectStore('notes').get(id)); }
async function notePut(n){ const db = await idbOpen(); return idbReq(db.transaction('notes', 'readwrite').objectStore('notes').put(n)); }
async function noteDel(id){ const db = await idbOpen(); return idbReq(db.transaction('notes', 'readwrite').objectStore('notes').delete(id)); }
const fmtSize = b => b > 1048576 ? toFa((b / 1048576).toFixed(1)).replace('.', '٫') + ' مگابایت' : toFa(Math.max(1, Math.round(b / 1024))) + ' کیلوبایت';
let notesTab = 'mine', notesFilter = 'all', viewerUrl = null;
const SUBJ_LIST = ['math', 'science', 'literature', 'social', 'english', 'religious', 'geo'];
const subjName = s => (SUBJECT_LABELS[s] || s).replace(/^[^\u0600-\u06FFA-Za-z]+/, '').trim();
async function renderNotes(){
  const body = document.getElementById('notesBody'); if (!body) return;
  document.querySelectorAll('#notesTabs .seg-btn').forEach(b => b.classList.toggle('on', b.dataset.nt === notesTab));
  if (notesTab === 'wrong') return renderAutoNotes(body);
  let list = [];
  try { list = await notesAll(); } catch (e) { body.innerHTML = '<p class="muted-p">ذخیرهٔ فایل در این مرورگر پشتیبانی نمی‌شود (حالت ناشناس را خاموش کن).</p>'; return; }
  const shown = notesFilter === 'all' ? list : list.filter(n => n.subject === notesFilter);
  body.innerHTML = `
    <div class="notes-up">
      <select id="noteSubj" class="text-input"><option value="">بدون درس مشخص</option>${SUBJ_LIST.map(s => `<option value="${s}">${subjName(s)}</option>`).join('')}</select>
      <label class="btn primary note-upload"><span class="h-ic">${ic('upload')}</span> بارگذاری PDF جزوه<input type="file" id="noteFile" accept="application/pdf,.pdf" multiple hidden></label>
    </div>
    ${list.length ? `<div class="chip-row"><button type="button" class="chip ${notesFilter === 'all' ? 'on' : ''}" data-f="all">همه (${toFa(list.length)})</button>${SUBJ_LIST.filter(s => list.some(n => n.subject === s)).map(s => `<button type="button" class="chip ${notesFilter === s ? 'on' : ''}" data-f="${s}">${subjName(s)}</button>`).join('')}</div>` : ''}
    <div class="note-list">${shown.length ? shown.map(n => `<div class="note-row" data-id="${n.id}"><span class="n-file">${ic('file')}</span><div class="n-meta"><b>${esc(n.name)}</b><small>${n.subject ? subjName(n.subject) + ' · ' : ''}${fmtSize(n.size)} · ${jalaliLong(n.added)}</small></div><div class="n-act"><button type="button" class="icon-btn n-open" title="باز کردن">${ic('eye')}</button><button type="button" class="icon-btn n-ren" title="تغییر نام">${ic('pencil')}</button><button type="button" class="icon-btn n-del" title="حذف">${ic('trash')}</button></div></div>`).join('') : '<p class="muted-p">هنوز جزوه‌ای بارگذاری نکرده‌ای. PDF جزوه‌های خودت را اضافه کن تا همیشه کنار بازی در دسترس باشند. فایل‌ها فقط روی همین دستگاه ذخیره می‌شوند.</p>'}</div>`;
  document.getElementById('noteFile').onchange = async ev => {
    const files = [...ev.target.files]; let ok = 0;
    for (const f of files) {
      if (!(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) { showToast('«' + f.name + '» PDF نیست'); continue; }
      if (f.size > 80 * 1048576) { showToast('«' + f.name + '» بزرگ‌تر از ۸۰ مگابایت است'); continue; }
      try { await noteAdd(f, document.getElementById('noteSubj').value); ok++; } catch (e) { showToast('ذخیرهٔ فایل ناموفق بود'); }
    }
    if (ok) { playSound('coin'); notify(ic('notes'), 'جزوه اضافه شد', toFa(ok) + ' فایل به کتابخانهٔ جزوه‌هایت اضافه شد.', 'pdf'); }
    renderNotes();
  };
  body.querySelectorAll('.chip').forEach(c => c.onclick = () => { notesFilter = c.dataset.f; renderNotes(); });
  body.querySelectorAll('.note-row').forEach(row => {
    const id = Number(row.dataset.id);
    row.querySelector('.n-open').onclick = () => openViewer(id);
    row.querySelector('.n-ren').onclick = async () => { const n = await noteGet(id); const nm = prompt('نام جدید جزوه:', n.name); if (nm && nm.trim()) { n.name = nm.trim().slice(0, 60); await notePut(n); renderNotes(); } };
    row.querySelector('.n-del').onclick = async () => { if (confirm('این جزوه حذف شود؟')) { await noteDel(id); playSound('close'); renderNotes(); } };
  });
}
function renderAutoNotes(body){
  const wl = state.wrongLog;
  if (!wl.length) { body.innerHTML = '<p class="muted-p">هنوز غلطی ثبت نشده. هر سوالی که اشتباه جواب بدهی، اینجا به‌صورت کارت خلاصه ساخته می‌شود.</p>'; return; }
  body.innerHTML = `<p class="muted-p">کارت‌های خلاصهٔ غلط‌های خودت (${toFa(wl.length)} مورد)</p>
    <div class="auto-cards">${wl.slice(0, 30).map(w => `<div class="auto-card"><div class="ac-q">${formatQText(w.q)}</div><div class="ac-a">${formatQText(w.correct)}</div><div class="ac-e">${formatQText(w.explain || '')}</div><small>${esc(w.chapter || '')}</small></div>`).join('')}</div>
    <button type="button" id="autoPdf" class="btn primary full"><span class="h-ic">${ic('download')}</span> دانلود همه به‌صورت PDF</button>`;
  document.getElementById('autoPdf').onclick = async ev => {
    const b = ev.currentTarget; b.disabled = true;
    try { const rec = savePdfRecord(wl); await downloadPdf(rec); notify(ic('file'), 'PDF آماده شد', 'در «PDFهای من» هم می‌ماند.', 'pdf'); } catch (e) { showToast('ساخت PDF ناموفق بود'); }
    b.disabled = false;
  };
}
async function openViewer(id){
  const n = await noteGet(id); if (!n) return;
  const v = document.getElementById('pdfViewer'); if (!v) return;
  if (viewerUrl) URL.revokeObjectURL(viewerUrl);
  viewerUrl = URL.createObjectURL(n.blob);
  document.getElementById('viewerTitle').textContent = n.name;
  const frame = document.getElementById('viewerFrame');
  const canInline = navigator.pdfViewerEnabled !== false && !/Android|iPhone|iPad/i.test(navigator.userAgent);
  frame.innerHTML = canInline ? `<iframe src="${viewerUrl}" title="${esc(n.name)}"></iframe>` : '<div class="viewer-fallback"><p>مرورگر موبایل پیش‌نمایش داخلی PDF ندارد. با دکمهٔ زیر در برنامهٔ PDF‌خوان خود باز کن.</p></div>';
  document.getElementById('viewerOpen').onclick = () => window.open(viewerUrl, '_blank');
  document.getElementById('viewerDl').onclick = () => { const a = document.createElement('a'); a.href = viewerUrl; a.download = n.name + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); };
  v.classList.remove('hidden'); playSound('page');
}
function closeViewer(){ document.getElementById('pdfViewer')?.classList.add('hidden'); document.getElementById('viewerFrame').innerHTML = ''; if (viewerUrl) { URL.revokeObjectURL(viewerUrl); viewerUrl = null; } }

// =====================================================================
//  Story — "مدرسهٔ شناور و مهِ فراموشی"
// =====================================================================
const WING_ORDER = ['math', 'science', 'literature', 'social', 'english', 'religious', 'geo'];
const WING_NEED = 2; // good rounds needed to light a wing
const WING = {
  math: { name: 'برج عددها', icon: 'sigma', who: 'استاد صفر' }, science: { name: 'آزمایشگاه شناور', icon: 'atom', who: 'دکتر ذره' },
  literature: { name: 'کتابخانهٔ واژه‌ها', icon: 'book', who: 'بانو سخن' }, social: { name: 'تالار تاریخ', icon: 'school', who: 'پیر سالیان' },
  english: { name: 'پل زبان‌ها', icon: 'lang', who: 'کاپیتان Word' }, religious: { name: 'باغ آرامش', icon: 'sparkle', who: 'باغبان نیکی' },
  geo: { name: 'اتاق نقشه‌ها', icon: 'globe', who: 'ناخدا قطب‌نما' },
};
const EPISODES = {
  ep0: { title: 'شبی که ستاره‌ها خاموش شدند', icon: 'sparkle', gift: 5,
    p: ['بالای ابرها، جایی که هیچ نقشه‌ای نشانش نمی‌دهد، مدرسه‌ای شناور وجود دارد: مدرسهٔ هلی. هر بال آن یک درس است و هر درس یک کریستال نور دارد که مدرسه را در آسمان نگه می‌دارد.',
        'اما امشب «مهِ فراموشی» از دل طوفان بیرون آمد. هر جا که می‌رسید، کریستال‌ها کم‌نور می‌شدند و واژه‌ها از کتاب‌ها پاک می‌شدند. مدرسه آرام‌آرام پایین می‌آمد.',
        'تو، تازه‌ترین شاگرد مدرسه، تنها کسی هستی که صدای هلی را می‌شنوی؛ جرقهٔ کوچک و درخشانی که روی شانه‌ات نشسته: «فقط یک راه هست! باید هر بال را با جواب‌های درست دوباره روشن کنیم. با من می‌آیی؟»'],
    c: [['حتماً! بریم', 'هلی از خوشحالی دور سرت چرخید: «اولین قدم: هر درس را دو دور خوب بازی کن؛ یعنی هر دور حداقل دو‌سوم جواب‌ها درست.»'], ['یک کم می‌ترسم، ولی می‌آیم', 'هلی نرم گفت: «ترسیدن یعنی برایت مهم است. تو ترسو نیستی، شجاعی. قدم اول را با هم برمی‌داریم.»']] },
  math: { title: 'برج عددها', icon: 'sigma', gift: 10,
    p: ['پله‌های برج با عددها ساخته شده‌اند، اما مه روی آن‌ها نشسته و ۷ شده ۱ و ۸ شده ۳. استاد صفر، نگهبان پیر برج، با عصایی که فقط خودش می‌داند چرا شکل «=» است، جلوی تو می‌ایستد.',
        '«من هیچ‌م،» می‌گوید، «اما بدون من هیچ عددی معنا ندارد. اگر می‌خواهی برج روشن شود، باید ثابت کنی عددها را می‌فهمی، نه فقط حفظشان می‌کنی.»',
        'کریستال برج با هر جواب درست کمی روشن‌تر می‌شود و پله‌ها دوباره ردیف می‌شوند.'],
    c: [['می‌پرسم: صفر واقعاً هیچ است؟', 'لبخند می‌زند: «صفر یک جایگاه است! ۱۰۰ بدون من فقط ۱ است. اهمیت من همین‌جاست.»'], ['می‌گویم: بدون عجله حل می‌کنم', '«بهترین راه همین است؛ ریاضی با آرامش زیباتر می‌شود.»']] },
  science: { title: 'آزمایشگاه شناور', icon: 'atom', gift: 10,
    p: ['در آزمایشگاه، بشرها به‌جای آب ابر نگه می‌دارند و لوله‌ها در هوا شناورند. دکتر ذره، با عینک بزرگ و روپوشی که از ذره‌های رنگی دوخته شده، دستش را به‌سمت تو دراز می‌کند.',
        '«مهِ فراموشی همهٔ فرمول‌ها را مخلوط کرده! اگر بتوانی فرق ماده، انرژی و نیرو را دوباره به آزمایشگاه برگردانی، کریستال سبز دوباره می‌درخشد.»',
        'هلی روی دستگاه می‌پرد و چراغ‌ها یکی‌یکی روشن می‌شوند.'],
    c: [['می‌پرسم: کوچک‌ترین ذره چیست؟', '«اتم؟ نه! درونش ذره‌های کوچک‌تری هست: پروتون، نوترون و الکترون. علم هیچ‌وقت تمام نمی‌شود.»'], ['می‌گویم: آزمایش را دقیق انجام می‌دهم', '«آفرین، پایهٔ علم همین دقت و حوصله است.»']] },
  literature: { title: 'کتابخانهٔ واژه‌ها', icon: 'book', gift: 10,
    p: ['قفسه‌ها تا ابرها بالا رفته‌اند و واژه‌ها مثل پروانه از لای کتاب‌ها بیرون می‌پرند. بانو سخن، با شالی از شعر، کتابی را روی میز می‌گذارد که صفحه‌هایش خالی شده‌اند.',
        '«مه واژه‌ها را دزدیده. تنها راه برگرداندنشان این است که معنی‌شان را بفهمی: تشبیه، استعاره، نهاد و فعل... هر آرایه یک کلید است.»',
        'با هر جواب درست یک صفحه دوباره پر می‌شود و بوی چای و کاغذ در کتابخانه می‌پیچد.'],
    c: [['می‌پرسم: کدام شاعر را بیشتر دوست دارد؟', '«هر شاعر در دلش دنیایی دارد؛ تو هم یک روز شعرت را می‌نویسی.»'], ['شعری را زیر لب می‌خوانم', '«دیدی؟ واژه‌ها با شنیده شدن زنده می‌شوند.»']] },
  social: { title: 'تالار تاریخ', icon: 'school', gift: 10,
    p: ['تالار پر از مجسمه است؛ کورش، فردوسی، امیرکبیر... اما همه‌شان در مه بی‌چهره شده‌اند. پیر سالیان، که ریشش نقشهٔ رودها را دارد، کنار یک ساعت شنی ایستاده.',
        '«کسی که گذشته را فراموش کند، راه آینده را گم می‌کند. هر پاسخ درست یک چهره را برمی‌گرداند.»',
        'مجسمه‌ها یکی‌یکی رنگ می‌گیرند و تالار پر از زمزمهٔ قصه‌های قدیمی می‌شود.'],
    c: [['می‌پرسم: تاریخ به چه کار می‌آید؟', '«برای اینکه اشتباه‌های قدیمی را تکرار نکنیم.»'], ['می‌گویم: دوست دارم سرگذشت‌ها را بدانم', '«پس تو هم قصه‌گوی آینده می‌شوی.»']] },
  english: { title: 'پل زبان‌ها', icon: 'lang', gift: 10,
    p: ['پلی شیشه‌ای میان دو ابر کشیده شده و هر تخته‌اش یک حرف انگلیسی است. کاپیتان Word، با کلاه ملوانی و طوطی‌ای که هر روز یک لغت جدید می‌گوید، تو را می‌پذیرد: «Welcome aboard!»',
        'مه تخته‌ها را جابه‌جا کرده و جمله‌ها خراب شده‌اند: «He go to school» به‌جای «goes»! می‌توانی درستشان کنی؟',
        'هر جملهٔ درست، یک تخته را سر جایش می‌گذارد و پل محکم‌تر می‌شود.'],
    c: [['به طوطی می‌گویم: Hello!', 'طوطی بال می‌زند: «Hello, friend!» و کاپیتان می‌خندد.'], ['می‌پرسم لغتِ امروز چیست', '«Courage» — یعنی شجاعت؛ دقیقاً چیزی که تو داری.']] },
  religious: { title: 'باغ آرامش', icon: 'sparkle', gift: 10,
    p: ['باغی که صدای آب و پرنده‌اش آدم را آرام می‌کند. باغبان نیکی، با دست‌های خاکی و چشم‌های مهربان، به‌جای گل «کارهای خوب» را آبیاری می‌کند.',
        '«مهِ فراموشی می‌خواهد مهربانی را از دل‌ها پاک کند. هر راستگویی و هر کمک، یک گل در این باغ می‌کارد.»',
        'هلی بالای درخت می‌نشیند و نور ملایمی روی باغ می‌ریزد.'],
    c: [['می‌پرسم: بهترین گل این باغ کدام است؟', '«راستگویی؛ ریشه‌اش در دل است و هیچ مه‌ای آن را نمی‌خشکاند.»'], ['کمکش می‌کنم آب بدهد', '«هر کار کوچکِ خوب، یک دانهٔ بزرگ است.»']] },
  geo: { title: 'اتاق نقشه‌ها', icon: 'globe', gift: 10,
    p: ['اتاقی گرد که سقفش آسمان است و کف آن نقشهٔ بزرگ جهان. ناخدا قطب‌نما، که عقربه‌ای به‌جای دماغ دارد (شوخی نیست!)، چرخی می‌زند و نقشه می‌لرزد.',
        '«مه کوه‌ها را جابه‌جا کرده! دماوند کنار دریا افتاده و کارون رفته آن‌ور دنیا. بیا همه را سر جایشان بگذاریم.»',
        'با هر پاسخ درست یک کوه یا رود به جای خودش برمی‌گردد و نقشه دوباره درست می‌شود.'],
    c: [['می‌پرسم: شمال کجاست؟', '«همان‌جا که قطب‌نما نشان می‌دهد، دوست من!»'], ['می‌گویم: دماوند را روی نقشه پیدا می‌کنم', '«آفرین! بلندترین قلهٔ ایران در شمال تهران است.»']] },
  finale: { title: 'نبرد با مهِ فراموشی', icon: 'flame', gift: 50,
    p: ['هر هفت بال روشن شده‌اند. کریستال‌ها هم‌زمان می‌درخشند و مهِ فراموشی از میان مدرسه عقب می‌نشیند، اما هنوز تمام نشده؛ بزرگ‌ترین تکه‌اش روی بام مدرسه کز کرده.',
        'هلی آرام روی شانه‌ات می‌نشیند: «مه از چه می‌ترسد؟ از کسی که می‌پرسد، یاد می‌گیرد و دست از تلاش برنمی‌دارد.» و تو می‌فهمی همین دورهای بازی، مه را کوچک‌تر کرده بود.',
        'نور هفت کریستال به هم می‌رسد و مه مثل بخار صبحِ بهاری محو می‌شود. مدرسه دوباره در آسمان بالا می‌رود و هلی می‌گوید: «تو نجاتش دادی! اما می‌دانی؟ مه همیشه برمی‌گردد... پس هر روز کمی یاد بگیر.»'],
    c: [['لبخند می‌زنم: بریم برای ماجرای بعدی!', 'هلی دور سرت چرخید و مدرسه آسمان را شکافت. این پایان ماجرا نیست؛ آغاز راه توست.'], ['می‌گویم: من با هلی هستم', 'هلی صدایش را آرام کرد: «و من با تو.»']] },
};
function st2(){
  let s; try { s = JSON.parse(localStorage.getItem('helliq_story2') || '{}'); } catch (e) { s = {}; }
  s.rounds = s.rounds || {}; s.lit = s.lit || []; s.read = s.read || []; s.choice = s.choice || {}; s.diary = s.diary || [];
  return s;
}
function saveSt2(s){ localStorage.setItem('helliq_story2', JSON.stringify(s)); }
function diaryAdd(s, line){ s.diary.unshift({ t: Date.now(), l: line }); s.diary = s.diary.slice(0, 40); }
function epUnlocked(id, s){ return id === 'ep0' || (id === 'finale' ? s.lit.length >= WING_ORDER.length : s.lit.includes(id)); }
function storyRound(subject, correct, total){
  if (!WING[subject] || !total) return;
  if (correct / total < 0.66) return;
  const s = st2(); s.rounds[subject] = (s.rounds[subject] || 0) + 1;
  diaryAdd(s, 'دور خوبی در «' + WING[subject].name + '» داشتم (' + toFa(Math.min(s.rounds[subject], WING_NEED)) + ' از ' + toFa(WING_NEED) + ').');
  const lit = s.rounds[subject] >= WING_NEED && !s.lit.includes(subject);
  if (lit) { s.lit.push(subject); diaryAdd(s, 'کریستال «' + WING[subject].name + '» روشن شد! ' + WING[subject].who + ' ازم تشکر کرد.'); }
  saveSt2(s);
  setTimeout(() => {
    if (lit) {
      playSound('ach'); notify(ic(WING[subject].icon), 'کریستال «' + WING[subject].name + '» روشن شد!', 'فصل تازهٔ ماجرا باز شد؛ از منوی ⋯ ← «داستان» بخوانش.', 'story');
      if (s.lit.length === WING_ORDER.length) setTimeout(() => notify(ic('flame'), 'هر هفت کریستال روشن است', 'فصل پایانی «نبرد با مهِ فراموشی» باز شد!', 'story'), 5800);
    } else notify(ic('school'), 'مدرسه کمی بالاتر رفت', 'دور خوبی بود: «' + WING[subject].name + '» ' + toFa(Math.min(s.rounds[subject], WING_NEED)) + ' از ' + toFa(WING_NEED) + '.', 'story');
  }, 2600);
}
let storyTab = 'school';
function openStory(tab){
  storyTab = tab || 'school';
  document.getElementById('storyModal')?.classList.remove('hidden');
  const d = dayc(); d.story = true; saveDayc(d); runTaskCheck();
  renderStory();
}
function renderStory(){
  const panel = document.getElementById('storyPanel'); if (!panel) return;
  document.querySelectorAll('.story-tab').forEach(t => t.classList.toggle('active', t.dataset.stab === storyTab));
  const s = st2();
  if (storyTab === 'school') {
    const total = WING_ORDER.length, lit = s.lit.length;
    panel.innerHTML = `
      <div class="story-hero"><div class="sh-art">${ic('school')}</div><div><b>مدرسهٔ شناور</b><p>${lit === total ? 'همهٔ کریستال‌ها روشن‌اند و مدرسه بالای ابرها آرام گرفته.' : 'مدرسه در مهِ فراموشی پایین می‌آید. با دورهای خوب بازی، کریستال هر بال را روشن کن.'}</p><div class="story-progress"><i style="width:${Math.round(lit / total * 100)}%"></i></div><small>${toFa(lit)} از ${toFa(total)} کریستال روشن</small></div></div>
      <div class="ep-list">${Object.keys(EPISODES).map((id, i) => { const e = EPISODES[id], ok = epUnlocked(id, s), read = s.read.includes(id); return `<button type="button" class="ep-card ${ok ? '' : 'locked'} ${read ? 'read' : ''}" data-ep="${id}"><span class="ep-ic">${ic(ok ? e.icon : 'lock')}</span><span class="ep-t"><b>${i === 0 ? 'پیش‌درآمد' : (id === 'finale' ? 'فصل پایانی' : 'فصل ' + toFa(i))}: ${e.title}</b><small>${!ok ? (id === 'finale' ? 'همهٔ هفت کریستال را روشن کن' : 'کریستال «' + WING[id].name + '» را روشن کن') : read ? 'خوانده شد' : 'آمادهٔ خواندن +' + toFa(e.gift) + ' امتیاز'}</small></span></button>`; }).join('')}</div>`;
    panel.querySelectorAll('.ep-card').forEach(b => b.onclick = () => { if (b.classList.contains('locked')) { playSound('locked'); showToast('هنوز باز نشده — دور خوب‌تری در همان درس بازی کن'); } else readEpisode(b.dataset.ep); });
  } else if (storyTab === 'map') {
    panel.innerHTML = `<p class="muted-p">هر بال با ${toFa(WING_NEED)} دورِ خوب (حداقل دو‌سوم جواب‌ها درست) روشن می‌شود. حالت تمرین مرور هوشمند و دو نفره حساب نمی‌شوند.</p>
      <div class="wing-grid">${WING_ORDER.map(w => { const n = Math.min(s.rounds[w] || 0, WING_NEED), on = s.lit.includes(w); return `<div class="wing ${on ? 'lit' : ''}"><span class="w-ic">${ic(WING[w].icon)}</span><b>${WING[w].name}</b><small>${WING[w].who}</small><div class="w-dots">${Array.from({ length: WING_NEED }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><small>${on ? 'روشن' : toFa(n) + ' از ' + toFa(WING_NEED)}</small></div>`; }).join('')}</div>`;
  } else {
    panel.innerHTML = `<div class="diary">${s.diary.length ? s.diary.map(d => `<div class="d-line"><small>${jalaliLong(d.t)}</small><p>${esc(d.l)}</p></div>`).join('') : '<p class="muted-p">دفتر خاطرات هنوز خالی است. با هر دور خوب، یک خط ثبت می‌شود.</p>'}</div>${s.diary.length ? `<div class="dl-row"><button type="button" id="diaryPdf" class="btn secondary"><span class="h-ic">${ic('download')}</span> دانلود دفتر خاطرات (PDF)</button></div>` : ''}`;
  }
}
function readEpisode(id){
  const panel = document.getElementById('storyPanel'), e = EPISODES[id], s = st2(); if (!e) return;
  playSound('page');
  const chosen = s.choice[id];
  panel.innerHTML = `<div class="reader"><button type="button" class="btn secondary back">← بازگشت به فصل‌ها</button>
    <h3 class="rd-title"><span class="h-ic">${ic(e.icon)}</span> ${e.title}</h3>
    <div class="rd-text">${e.p.map((t, i) => `<p style="animation-delay:${i * 0.35}s">${esc(t)}</p>`).join('')}</div>
    <div class="rd-choices" id="rdChoices">${chosen == null ? e.c.map((c, i) => `<button type="button" class="btn secondary" data-i="${i}">${esc(c[0])}</button>`).join('') : ''}</div>
    <div class="rd-reply ${chosen == null ? 'hidden' : ''}" id="rdReply">${chosen == null ? '' : `<p class="you">تو: ${esc(e.c[chosen][0])}</p><p>${esc(e.c[chosen][1])}</p>`}</div></div>`;
  panel.querySelector('.back').onclick = () => { renderStory(); };
  panel.querySelectorAll('#rdChoices button').forEach(b => b.onclick = () => {
    const i = +b.dataset.i, st = st2(); st.choice[id] = i;
    const first = !st.read.includes(id);
    if (first) { st.read.push(id); state.bankPoints += e.gift; saveBank(); updateHUD(); diaryAdd(st, 'فصل «' + e.title + '» را خواندم.'); }
    saveSt2(st);
    document.getElementById('rdChoices').innerHTML = '';
    const r = document.getElementById('rdReply'); r.classList.remove('hidden'); r.innerHTML = `<p class="you">تو: ${esc(e.c[i][0])}</p><p>${esc(e.c[i][1])}</p>${first ? `<p class="gift">+${toFa(e.gift)} امتیاز برای خواندن این فصل</p>` : ''}`;
    if (first) { playSound('coin'); if (id === 'finale') { unlockAch('story_end'); bigConfetti(); playSound('win'); } }
  });
}

// =====================================================================
//  Progress report (analysis + PDF)
// =====================================================================
let reportGrade = 'all';
function reportData(){
  const p = getProg(), subs = {};
  Object.entries(p.sub || {}).forEach(([k, v]) => { const [g, s] = k.split('_'); if (reportGrade !== 'all' && g !== reportGrade) return; const o = (subs[s] = subs[s] || { c: 0, w: 0 }); o.c += v.c; o.w += v.w; });
  const skills = Object.values(p.skills || {}).filter(s => (reportGrade === 'all' || s.g === reportGrade) && s.t >= 3).map(s => ({ ...s, acc: s.c / s.t }));
  const weak = skills.filter(s => s.acc < 0.7).sort((a, b) => a.acc - b.acc).slice(0, 5);
  const strong = skills.filter(s => s.acc >= 0.85).sort((a, b) => b.acc - a.acc || b.t - a.t).slice(0, 3);
  const days = []; for (let i = 13; i >= 0; i--) { const t = Date.now() - i * 86400000, k = ymd(t), d = (p.days || {})[k] || { c: 0, w: 0 }; days.push({ k, t, c: d.c, w: d.w }); }
  const sum = a => a.reduce((x, d) => ({ c: x.c + d.c, w: x.w + d.w }), { c: 0, w: 0 });
  const last7 = sum(days.slice(7)), prev7 = sum(days.slice(0, 7));
  const tc = Object.values(subs).reduce((x, s) => x + s.c, 0), tw = Object.values(subs).reduce((x, s) => x + s.w, 0);
  const acc = (tc + tw) ? Math.round(tc / (tc + tw) * 100) : 0;
  const act = days.filter(d => d.c + d.w > 0).length;
  const tr = (a) => (a.c + a.w) >= 5 ? a.c / (a.c + a.w) : null;
  const a7 = tr(last7), b7 = tr(prev7);
  let trend = 'هنوز برای مقایسهٔ هفته‌ها داده کافی نیست (حداقل ۵ پاسخ در هر هفته).';
  if (a7 != null && b7 != null) { const df = Math.round((a7 - b7) * 100); trend = df > 3 ? 'پیشرفت! درصد درستی این هفته ' + toFa(df) + ' واحد از هفتهٔ قبل بیشتر است.' : df < -3 ? 'این هفته ' + toFa(-df) + ' واحد پایین‌تر از هفتهٔ قبل بودی؛ با مرور هوشمند جبران کن.' : 'عملکردت نسبت به هفتهٔ قبل ثابت مانده.'; }
  const subList = Object.entries(subs).map(([s, v]) => ({ s, ...v, n: v.c + v.w, acc: Math.round(v.c / Math.max(1, v.c + v.w) * 100) })).sort((a, b) => b.n - a.n);
  const worstSub = subList.filter(x => x.n >= 5).sort((a, b) => a.acc - b.acc)[0];
  const tips = [];
  if (!subList.length) tips.push('هنوز داده‌ای ثبت نشده؛ چند دور بازی کن تا تحلیل ساخته شود.');
  else {
    if (worstSub && worstSub.acc < 75) tips.push('ضعیف‌ترین درس: «' + subjName(worstSub.s) + '» با ' + toFa(worstSub.acc) + '٪ درستی. روزی یک دور تمرین در همین درس بزن.');
    if (weak[0]) tips.push('مهارت «' + weak[0].skill + '» (' + subjName(weak[0].sub) + ') بیشترین کمک را لازم دارد؛ توضیح سوال‌ها را در مرور غلط‌ها بخوان.');
    if (act < 4) tips.push('در ۱۴ روز گذشته فقط ' + toFa(act) + ' روز بازی کرده‌ای. چند دقیقه تمرین کوتاه، بهتر از یک روز طولانی است.');
    else tips.push('در ' + toFa(act) + ' روز از ۱۴ روز گذشته بازی کرده‌ای؛ تداوم عالی است.');
    if (acc >= 80) tips.push('درصد درستی کلی‌ات ' + toFa(acc) + '٪ است؛ برای چالش بیشتر حالت امتحان را امتحان کن.');
  }
  return { subs: subList, weak, strong, days, acc, total: tc + tw, tc, tw, trend, tips, act };
}
function openReport(){ document.getElementById('reportModal')?.classList.remove('hidden'); renderReport(); }
function renderReport(){
  const body = document.getElementById('reportBody'); if (!body) return;
  const d = reportData(), maxDay = Math.max(5, ...d.days.map(x => x.c + x.w));
  const bars = d.days.map((x, i) => { const hc = Math.round(x.c / maxDay * 90), hw = Math.round(x.w / maxDay * 90), dd = new Date(x.t), jd = g2j(dd.getFullYear(), dd.getMonth() + 1, dd.getDate())[2]; return `<g><rect x="${i * 22 + 6}" y="${100 - hc - hw}" width="14" height="${hw}" rx="3" fill="#ef4444"/><rect x="${i * 22 + 6}" y="${100 - hc}" width="14" height="${hc}" rx="3" fill="#22c55e"/><text x="${i * 22 + 13}" y="114" text-anchor="middle" font-size="8" fill="currentColor">${toFa(jd)}</text></g>`; }).join('');
  body.innerHTML = `
    <div class="chip-row" id="repGrades">${[['all', 'همه پایه‌ها'], ['7', 'هفتم'], ['8', 'هشتم'], ['9', 'نهم']].map(([v, l]) => `<button type="button" class="chip ${reportGrade === v ? 'on' : ''}" data-g="${v}">${l}</button>`).join('')}</div>
    <div class="kpis"><div class="kpi"><b>${toFa(d.total)}</b><small>پاسخ</small></div><div class="kpi"><b>${toFa(d.acc)}٪</b><small>درستی</small></div><div class="kpi"><b>${toFa(streakNow())}</b><small>استریک</small></div><div class="kpi"><b>${toFa(d.act)}</b><small>روز فعال (۱۴ روز)</small></div></div>
    <h4>۱۴ روز اخیر <span class="legend"><i style="background:#22c55e"></i>درست <i style="background:#ef4444"></i>غلط</span></h4>
    <div class="rep-chart"><svg viewBox="0 0 316 120" dir="ltr">${bars}</svg></div>
    <h4>عملکرد در هر درس</h4>
    <div class="subj-bars">${d.subs.length ? d.subs.map(x => `<div class="sb"><span>${subjName(x.s)}</span><div class="sb-bar"><i style="width:${x.acc}%;background:${x.acc >= 80 ? '#22c55e' : x.acc >= 60 ? '#f59e0b' : '#ef4444'}"></i></div><b>${toFa(x.acc)}٪</b><small>${toFa(x.n)}</small></div>`).join('') : '<p class="muted-p">هنوز داده‌ای نیست.</p>'}</div>
    ${d.weak.length ? `<h4>مهارت‌هایی که باید تقویت شوند</h4><div class="skill-lines">${d.weak.map(s => `<div><span>${esc(s.skill)} <small>(${subjName(s.sub)}، پایهٔ ${toFa(s.g)})</small></span><b class="bad">${toFa(Math.round(s.acc * 100))}٪</b></div>`).join('')}</div>` : ''}
    ${d.strong.length ? `<h4>نقاط قوت</h4><div class="skill-lines">${d.strong.map(s => `<div><span>${esc(s.skill)} <small>(${subjName(s.sub)}، پایهٔ ${toFa(s.g)})</small></span><b class="good">${toFa(Math.round(s.acc * 100))}٪</b></div>`).join('')}</div>` : ''}
    <h4>تحلیل و پیشنهاد</h4><div class="tips"><p>${d.trend}</p>${d.tips.map(t => `<p>${esc(t)}</p>`).join('')}</div>
    <div class="dl-row two"><button type="button" id="repPdf" class="btn primary"><span class="h-ic">${ic('download')}</span> دانلود گزارش (PDF)</button><button type="button" id="repEvals" class="btn secondary"><span class="h-ic">${ic('clipboard')}</span> کارت‌های ارزیابی من</button></div>`;
  body.querySelectorAll('#repGrades .chip').forEach(c => c.onclick = () => { reportGrade = c.dataset.g; renderReport(); });
  document.getElementById('repPdf').onclick = async ev => {
    const b = ev.currentTarget; b.disabled = true;
    try { const blob = await buildReportPdf(d); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'HelliQ-report-' + stampEn(Date.now()) + '.pdf'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); notify(ic('file'), 'گزارش آماده شد', 'PDF گزارش پیشرفت دانلود شد.', 'pdf'); }
    catch (e) { console.error(e); showToast('ساخت PDF ناموفق بود'); }
    b.disabled = false;
  };
}
async function buildReportPdf(d){
  try { await Promise.race([Promise.all([document.fonts.load('700 30px Vazirmatn', 'سلام ۱۲۳'), document.fonts.load('400 30px Vazirmatn', 'سلام ۱۲۳')]), new Promise(r => setTimeout(r, 3500))]); } catch (e) {}
  const cv = document.createElement('canvas'); cv.width = PDF_W; cv.height = PDF_H;
  const c = cv.getContext('2d'); c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'alphabetic';
  const R = PDF_W - PDF_M, W = PDF_W - 2 * PDF_M;
  c.fillStyle = '#fff'; c.fillRect(0, 0, PDF_W, PDF_H);
  const g = c.createLinearGradient(0, 0, PDF_W, 0); g.addColorStop(0, '#7c5cfc'); g.addColorStop(1, '#22c55e'); c.fillStyle = g; c.fillRect(0, 0, PDF_W, 230);
  c.fillStyle = '#fff'; c.font = '800 72px ' + PDF_FONT; c.fillText('⚡ HelliQ', R, 105);
  c.font = '600 38px ' + PDF_FONT; c.fillText('گزارش پیشرفت یادگیری', R, 170);
  c.textAlign = 'left'; c.font = '600 30px ' + PDF_FONT; c.fillText(RLM + jalaliLong(Date.now()), PDF_M, 105); c.fillText(RLM + (reportGrade === 'all' ? 'همهٔ پایه‌ها' : 'پایهٔ ' + toFa(reportGrade)), PDF_M, 160); c.textAlign = 'right';
  let y = 290;
  // KPI
  const kp = [['پاسخ', toFa(d.total)], ['درستی', toFa(d.acc) + '٪'], ['استریک', toFa(streakNow())], ['روز فعال', toFa(d.act)]], kw = (W - 3 * 20) / 4;
  kp.forEach((k, i) => { const x = R - (i + 1) * kw - i * 20; c.fillStyle = '#f7f5ff'; pdfRound(c, x, y, kw, 120, 22); c.fill(); c.strokeStyle = '#ddd6fe'; c.lineWidth = 2; c.stroke(); c.textAlign = 'center'; c.fillStyle = '#1b1b3a'; c.font = '800 46px ' + PDF_FONT; c.fillText(k[1], x + kw / 2, y + 62); c.fillStyle = '#7c5cfc'; c.font = '600 24px ' + PDF_FONT; c.fillText(k[0], x + kw / 2, y + 100); });
  c.textAlign = 'right'; y += 190;
  c.fillStyle = '#1b1b3a'; c.font = '800 34px ' + PDF_FONT; c.fillText('۱۴ روز اخیر', R, y); y += 30;
  const max = Math.max(5, ...d.days.map(x => x.c + x.w)), bw = W / 14;
  d.days.forEach((x, i) => { const bx = PDF_M + i * bw + 8, hc = x.c / max * 170, hw = x.w / max * 170; c.fillStyle = '#ef4444'; pdfRound(c, bx, y + 180 - hc - hw, bw - 16, Math.max(0, hw), 6); c.fill(); c.fillStyle = '#22c55e'; pdfRound(c, bx, y + 180 - hc, bw - 16, Math.max(0, hc), 6); c.fill(); const dd = new Date(x.t); c.fillStyle = '#64748b'; c.font = '400 20px ' + PDF_FONT; c.textAlign = 'center'; c.fillText(toFa(g2j(dd.getFullYear(), dd.getMonth() + 1, dd.getDate())[2]), bx + (bw - 16) / 2, y + 208); });
  c.textAlign = 'right'; y += 270;
  c.fillStyle = '#1b1b3a'; c.font = '800 34px ' + PDF_FONT; c.fillText('عملکرد در هر درس', R, y); y += 22;
  (d.subs.length ? d.subs : []).slice(0, 7).forEach(x => {
    const col = x.acc >= 80 ? '#22c55e' : x.acc >= 60 ? '#f59e0b' : '#ef4444';
    c.fillStyle = '#334155'; c.font = '600 28px ' + PDF_FONT; c.fillText(subjName(x.s), R, y + 40);
    c.fillStyle = '#eceafc'; pdfRound(c, PDF_M + 90, y + 18, W - 360, 26, 13); c.fill();
    c.fillStyle = col; pdfRound(c, PDF_M + 90, y + 18, Math.max(20, (W - 360) * x.acc / 100), 26, 13); c.fill();
    c.fillStyle = '#1b1b3a'; c.textAlign = 'left'; c.font = '700 26px ' + PDF_FONT; c.fillText(RLM + toFa(x.acc) + '٪  (' + toFa(x.n) + ' سؤال)', PDF_M, y + 40); c.textAlign = 'right'; y += 56;
  });
  if (!d.subs.length) { c.fillStyle = '#64748b'; c.font = '400 28px ' + PDF_FONT; c.fillText('هنوز داده‌ای ثبت نشده.', R, y + 40); y += 56; }
  y += 56;
  const sect = (title, rows, col) => {
    if (!rows.length) return;
    c.fillStyle = '#1b1b3a'; c.font = '800 34px ' + PDF_FONT; c.fillText(title, R, y); y += 20;
    rows.forEach(s => { c.fillStyle = '#334155'; c.font = '500 27px ' + PDF_FONT; c.fillText(s.skill + ' — ' + subjName(s.sub) + '، پایهٔ ' + toFa(s.g), R, y + 36); c.fillStyle = col; c.font = '800 27px ' + PDF_FONT; c.textAlign = 'left'; c.fillText(RLM + toFa(Math.round(s.acc * 100)) + '٪', PDF_M, y + 36); c.textAlign = 'right'; y += 46; });
    y += 18;
  };
  sect('مهارت‌هایی که باید تقویت شوند', d.weak, '#ef4444'); sect('نقاط قوت', d.strong, '#16a34a');
  c.fillStyle = '#1b1b3a'; c.font = '800 34px ' + PDF_FONT; c.fillText('تحلیل و پیشنهاد', R, y); y += 14;
  [d.trend, ...d.tips].forEach(t => { c.fillStyle = '#334155'; pdfWrap(c, t, '400 27px ' + PDF_FONT, W - 20).forEach(l => { y += 42; pdfDrawLine(c, l, R, y); }); y += 8; });
  c.fillStyle = '#94a3b8'; c.font = '400 24px ' + PDF_FONT; c.textAlign = 'center'; c.fillText('HelliQ — گزارش خودکار', PDF_W / 2, PDF_H - 50);
  const b64 = cv.toDataURL('image/jpeg', 0.92).split(',')[1], bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return makePdf([{ data: arr, w: cv.width, h: cv.height }]);
}

// =====================================================================
//  Wiring for v7 features (called from initExtras)
// =====================================================================
function initFeatures(){
  const $id = id => document.getElementById(id);
  const closeMore = () => { $id('moreSheet')?.classList.add('hidden'); $id('moreBackdrop')?.classList.add('hidden'); };
  const openM = id => $id(id)?.classList.remove('hidden');
  const closeM = id => $id(id)?.classList.add('hidden');
  hydrateIcons(); applyPrefs(); bgInit(); applyRankFrame(); updateStreakUI(); updateSmartHint();
  setIc($id('themeBtn'), state.theme === 'dark' ? 'sun' : 'moon');
  setIc($id('soundBtn'), state.soundOn ? 'volume' : 'mute');
  // menu: any tile closes the sheet
  $id('moreSheet')?.addEventListener('click', e => { if (e.target.closest('.more-item')) closeMore(); });
  // tools
  [['calcBtn', null], ['pomoBtn', 'pomo'], ['formulaBtn', 'formula'], ['convBtn', 'conv'], ['tableBtn', 'table'], ['dictBtn', 'dict']].forEach(([b, t]) => { if (t) $id(b)?.addEventListener('click', () => openTool(t)); });
  $id('closeTool')?.addEventListener('click', closeTool);
  $id('toolModal')?.addEventListener('click', e => { if (e.target === $id('toolModal')) closeTool(); });
  // notes
  $id('notesBtn')?.addEventListener('click', () => { openM('notesModal'); notesTab = 'mine'; renderNotes(); });
  $id('closeNotes')?.addEventListener('click', () => closeM('notesModal'));
  document.querySelectorAll('#notesTabs .seg-btn').forEach(b => b.onclick = () => { notesTab = b.dataset.nt; renderNotes(); });
  $id('viewerClose')?.addEventListener('click', closeViewer);
  // story
  $id('storyBtn')?.addEventListener('click', () => openStory('school'));
  $id('storyQuickBtn')?.addEventListener('click', () => openStory('school'));
  $id('closeStory')?.addEventListener('click', () => closeM('storyModal'));
  document.querySelectorAll('.story-tab').forEach(t => t.addEventListener('click', () => { storyTab = t.dataset.stab; renderStory(); }));
  // report
  $id('reportBtn')?.addEventListener('click', openReport);
  $id('closeReport')?.addEventListener('click', () => closeM('reportModal'));
  // appearance
  const paintView = () => {
    document.querySelectorAll('#fsSeg .seg-btn').forEach(b => b.classList.toggle('on', b.dataset.fs === PREF.get('font', '2')));
    [['tgFocus', 'focus', '0'], ['tgBg', 'bg', '1'], ['tgMotion', 'motion', '1']].forEach(([id, k, d]) => { const el = $id(id); if (el) el.checked = PREF.get(k, d) === '1'; });
  };
  $id('viewBtn')?.addEventListener('click', () => { paintView(); openM('viewModal'); });
  $id('closeView')?.addEventListener('click', () => closeM('viewModal'));
  document.querySelectorAll('#fsSeg .seg-btn').forEach(b => b.onclick = () => { PREF.set('font', b.dataset.fs); applyPrefs(); paintView(); });
  [['tgFocus', 'focus'], ['tgBg', 'bg'], ['tgMotion', 'motion']].forEach(([id, k]) => $id(id)?.addEventListener('change', e => { PREF.set(k, e.target.checked ? '1' : '0'); applyPrefs(); }));
  // volumes
  const vm = $id('volMusic'), vs = $id('volSfx');
  if (vm) { vm.value = Math.round(VOL.music * 100); vm.oninput = () => { VOL.music = vm.value / 100; localStorage.setItem('helliq_vol_music', VOL.music); setVolumes(); }; }
  if (vs) { vs.value = Math.round(VOL.sfx * 100); vs.oninput = () => { VOL.sfx = vs.value / 100; localStorage.setItem('helliq_vol_sfx', VOL.sfx); setVolumes(); }; vs.onchange = () => playSound('correct'); }
  // smart review sub-mode
  document.querySelectorAll('.sub-btn').forEach(b => b.addEventListener('click', () => setTimeout(() => { syncModeUI(); updateSmartHint(); }, 0)));
  document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => setTimeout(() => { syncModeUI(); updateSmartHint(); }, 0)));
  syncModeUI();
  // splash
  setTimeout(() => $id('splash')?.classList.add('out'), 350);
  setTimeout(() => $id('splash')?.remove(), 1100);
  window.__updatePicks && window.__updatePicks();
}

// =====================================================================
//  Music album (uploaded songs are kept in IndexedDB, in upload order)
// =====================================================================
let SONGS = [];
const SONG_URL = {};
async function songsLoad(){
  try {
    const db = await idbOpen();
    SONGS = (await idbReq(db.transaction('songs').objectStore('songs').getAll())).sort((a, b) => a.id - b.id);
  } catch (e) { SONGS = []; }
  return SONGS;
}
async function songAdd(file, name){ const db = await idbOpen(); return idbReq(db.transaction('songs', 'readwrite').objectStore('songs').add({ name, added: Date.now(), size: file.size, blob: file })); }
async function songPut(s){ const db = await idbOpen(); return idbReq(db.transaction('songs', 'readwrite').objectStore('songs').put(s)); }
async function songDel(id){ const db = await idbOpen(); return idbReq(db.transaction('songs', 'readwrite').objectStore('songs').delete(id)); }
async function songsMigrate(){
  // older versions kept a single uploaded song in localStorage — move it into the album once
  const data = localStorage.getItem('helliq_custom_data'); if (!data) return;
  try {
    const blob = await (await fetch(data)).blob();
    await songAdd(blob, localStorage.getItem('helliq_custom_name') || 'آهنگ من');
  } catch (e) {}
  localStorage.removeItem('helliq_custom_data'); localStorage.removeItem('helliq_custom_name');
  if (localStorage.getItem('helliq_track') === 'upload') localStorage.setItem('helliq_track', 'calm');
}
const songName = id => (SONGS.find(s => s.id === id) || {}).name || 'آهنگ من';
function trackTitle(tid){ if (tid && tid.startsWith('song:')) return songName(+tid.slice(5)); return (MUSIC[tid] || MUSIC.calm).name; }
function albumOrder(){ return TRACK_ORDER.concat(SONGS.map(s => 'song:' + s.id)); }
async function playSong(id){
  const s = SONGS.find(x => x.id === id);
  if (!s) { startAmbient('calm'); return; }
  try {
    stopGenerative(false);
    if (!SONG_URL[id]) SONG_URL[id] = URL.createObjectURL(s.blob);
    if (customAudio) { try { customAudio.pause(); } catch (_) {} }
    customAudio = new Audio(SONG_URL[id]);
    customAudio.volume = Math.min(1, 0.25 + VOL.music * 0.6);
    customAudio.onended = () => { if (state.musicOn && state.soundOn) nextTrackAuto(); };
    currentTrackId = 'song:' + id; localStorage.setItem('helliq_track', currentTrackId);
    await customAudio.play();
    musicPlaying = true; updateMusicUI();
  } catch (e) { console.warn('song play failed', e); musicPlaying = false; updateMusicUI(); }
}
function renderMusicList(){
  const list = document.getElementById('musicList'); if (!list) return;
  list.innerHTML = Object.keys(MUSIC).map(k => `<div class="music-row"><button type="button" class="music-item" data-track="${k}"><span class="mi-ic">${ic('music')}</span>${MUSIC[k].name}</button></div>`).join('')
    + `<div class="music-sep">آلبوم من${SONGS.length ? ' (' + toFa(SONGS.length) + ' آهنگ)' : ''}</div>`
    + (SONGS.length ? SONGS.map(s => `<div class="music-row"><button type="button" class="music-item" data-track="song:${s.id}"><span class="mi-ic">${ic('play')}</span>${esc(s.name)}</button><button type="button" class="icon-btn mini song-ren" data-id="${s.id}" title="تغییر نام">${ic('pencil')}</button><button type="button" class="icon-btn mini song-del" data-id="${s.id}" title="حذف">${ic('trash')}</button></div>`).join('') : '<p class="muted-p tiny">هنوز آهنگی اضافه نکرده‌ای؛ هر چند آهنگ خواستی بارگذاری کن، به ترتیب در آلبوم می‌مانند.</p>')
    + `<label class="music-item music-upload"><span class="mi-ic">${ic('upload')}</span>افزودن آهنگ به آلبوم<input type="file" id="musicFile" accept="audio/*" multiple hidden></label>`;
  updateMusicUI();
  document.getElementById('musicFile').onchange = async ev => {
    const files = [...ev.target.files]; let first = null, n = 0;
    for (const f of files) {
      if (!(f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(f.name))) { showToast('«' + f.name + '» فایل صوتی نیست'); continue; }
      if (f.size > 80 * 1048576) { showToast('«' + f.name + '» بزرگ‌تر از ۸۰ مگابایت است'); continue; }
      const base = (f.name || 'آهنگ من').replace(/\.[^.]+$/, '');
      const name = files.length === 1 ? ((prompt('نام این آهنگ را بنویس:', base) || '').trim() || base) : base;
      try { const id = await songAdd(f, name.slice(0, 60)); if (first == null) first = id; n++; } catch (e) { showToast('ذخیرهٔ آهنگ ناموفق بود'); }
    }
    await songsLoad(); renderMusicList();
    if (n) {
      playSound('coin'); notify(ic('music'), n === 1 ? 'آهنگ به آلبوم اضافه شد' : toFa(n) + ' آهنگ به آلبوم اضافه شد', 'برای همیشه در همین دستگاه می‌ماند و بعد از هر بار ورود دوباره در دسترس است.' + (n > 1 ? ' (نام‌ها را با مداد می‌توانی عوض کنی)' : ''), 'pdf');
      state.musicOn = true; state.soundOn = true; setIc(document.getElementById('soundBtn'), 'volume'); startAmbient('song:' + first);
    }
  };
}
function initMusicAlbum(){
  const list = document.getElementById('musicList'); if (!list) return;
  list.addEventListener('click', async e => {
    const ren = e.target.closest('.song-ren'), del = e.target.closest('.song-del'), it = e.target.closest('.music-item[data-track]');
    if (ren) { const id = +ren.dataset.id, s = SONGS.find(x => x.id === id); const nm = prompt('نام جدید آهنگ:', s.name); if (nm && nm.trim()) { s.name = nm.trim().slice(0, 60); await songPut(s); renderMusicList(); } return; }
    if (del) {
      const id = +del.dataset.id; if (!confirm('این آهنگ از آلبوم حذف شود؟')) return;
      if (currentTrackId === 'song:' + id) { if (customAudio) { try { customAudio.pause(); } catch (_) {} } currentTrackId = 'calm'; startAmbient('calm'); }
      await songDel(id); if (SONG_URL[id]) { URL.revokeObjectURL(SONG_URL[id]); delete SONG_URL[id]; }
      await songsLoad(); renderMusicList(); return;
    }
    if (it) { currentTrackId = it.dataset.track; state.musicOn = true; state.soundOn = true; setIc(document.getElementById('soundBtn'), 'volume'); startAmbient(currentTrackId); updateMusicUI(); }
  });
  songsMigrate().then(songsLoad).then(() => {
    if (currentTrackId.startsWith('song:') && !SONGS.find(s => 'song:' + s.id === currentTrackId)) currentTrackId = 'calm';
    renderMusicList();
  });
}

// =====================================================================
//  v9 — levels, glass, steppers, smart review, tasks, evaluation engine
//  (function declarations here intentionally replace older versions)
// =====================================================================
const faToEn = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

// ---------- stepper (− [۱۵] +) : always shows Persian digits, never goes above max ----------
function makeStepper(root, opt){
  const inp = root.querySelector('input'), btns = root.querySelectorAll('button'), minus = btns[0], plus = btns[1];
  const api = {
    get min(){ return typeof opt.min === 'function' ? opt.min() : opt.min; },
    get max(){ return typeof opt.max === 'function' ? opt.max() : opt.max; },
    get value(){ const n = parseInt(faToEn(inp.value), 10); return isNaN(n) ? api.min : n; },
    set(n){ const hi = Math.max(api.min, api.max); n = Math.max(api.min, Math.min(hi, n)); inp.value = toFa(n); if (opt.onChange) opt.onChange(n); },
    refresh(){ api.set(api.value); root.classList.toggle('disabled', api.max < 1); },
  };
  inp.addEventListener('input', () => {
    const raw = faToEn(inp.value).replace(/[^0-9]/g, '');
    if (raw === '') { inp.value = ''; return; }
    let n = parseInt(raw, 10); if (n > api.max) n = api.max; inp.value = toFa(n);
  });
  inp.addEventListener('change', () => api.set(api.value)); inp.addEventListener('blur', () => api.set(api.value));
  inp.addEventListener('keydown', e => { if (e.key === 'ArrowUp') { e.preventDefault(); api.set(api.value + 1); } if (e.key === 'ArrowDown') { e.preventDefault(); api.set(api.value - 1); } });
  minus.onclick = () => api.set(api.value - 1); plus.onclick = () => api.set(api.value + 1);
  return api;
}
let examStep = null, smartStep = null;
function descPool(){
  let pool = (typeof DESC !== 'undefined' ? DESC : []).filter(q => String(q.grade) === String(state.grade) && q.subject === state.subject);
  if (!pool.length) pool = (typeof DESC !== 'undefined' ? DESC : []).filter(q => q.subject === state.subject);
  if (state.examChapters && state.examChapters.length) { const by = pool.filter(q => state.examChapters.includes(String(q.chapterKey))); if (by.length >= 3) pool = by; }
  return pool;
}
function examKindIsDesc(){ return isExam() && state.examKind === 'desc'; }
function refreshCounts(){
  try {
    if (examStep) {
      const m = examKindIsDesc() ? descPool().length : (isExam() ? getPool().length : 0);
      examStep.refresh();
      const h = document.getElementById('examMaxHint'); if (h) h.textContent = m ? ('حداکثر ' + toFa(Math.min(40, m)) + ' سوال برای این ترکیب') : 'سوالی برای این ترکیب نیست';
    }
    if (smartStep) {
      if (!state.smartTouched) smartStep.set(Math.min(10, smartPool().length)); else smartStep.refresh();
      updateSmartHint();
    }
  } catch (e) { console.warn(e); }
}

// ---------- levels (can go up AND down) ----------
const RANKS = [['مبتدی', '🌱', 0], ['کنجکاو', '🔍', 50], ['تلاشگر', '💪', 150], ['متوسط', '📘', 300], ['ماهر', '🎯', 500], ['پیشرفته', '⭐', 800], ['حرفه‌ای', '🔥', 1200], ['استادیار', '🎓', 1800], ['استاد', '👑', 2600], ['نابغه', '🧠', 3600], ['افسانه', '🏆', 5000], ['اسطوره', '🌌', 7000]];
function rankIndex(){ let r = 0; RANKS.forEach((x, i) => { if (state.rankPoints >= x[2]) r = i; }); return r; }
function getRank(){ const r = RANKS[rankIndex()]; return r[0] + ' ' + r[1]; }
function unlockedAvatars(){ return Math.min(AVATARS_ALL.length, 12 + Math.round(rankIndex() * 36 / (RANKS.length - 1))); }
function avatarNeedRank(i){ const need = Math.ceil((i - 11) * (RANKS.length - 1) / 36); return RANKS[Math.min(RANKS.length - 1, Math.max(0, need))][0]; }
function rankPenalty(n){ state.rankPoints = Math.max(0, state.rankPoints - n); localStorage.setItem('helliq_rank', String(state.rankPoints)); }
function rankWatch(){
  const idx = rankIndex(), prev = parseInt(localStorage.getItem('helliq_rankidx') || '-1', 10);
  localStorage.setItem('helliq_rankidx', String(idx));
  if (prev < 0 || prev === idx) return;
  if (idx > prev) { setTimeout(() => { playSound('streak'); bigConfetti(); notify('🎖️', 'سطح بالاتر رفتی!', 'حالا «' + RANKS[idx][0] + ' ' + RANKS[idx][1] + '» هستی. آواتارهای تازه باز شدند.', 'ach'); }, 1800); }
  else { setTimeout(() => { playSound('locked'); notify('📉', 'سطحت پایین آمد', 'به «' + RANKS[idx][0] + ' ' + RANKS[idx][1] + '» برگشتی. با چند دور خوب دوباره بالا می‌روی.', 'best'); }, 1200); }
}
function rankDecayCheck(){
  const s = getStreak(); if (!s.last) return;
  const idle = Math.floor((Date.now() - new Date(s.last + 'T12:00:00').getTime()) / 86400000) - 1;
  const owed = Math.max(0, idle - 3) * 5, done = parseInt(localStorage.getItem('helliq_decayed') || '0', 10);
  if (idle <= 3) { localStorage.setItem('helliq_decayed', '0'); return; }
  const pen = Math.min(owed - done, 60);
  if (pen > 0 && state.rankPoints > 0) { rankPenalty(pen); localStorage.setItem('helliq_decayed', String(done + pen)); setTimeout(() => notify('⏳', 'چند روز بازی نکردی', 'سطحت کمی افت کرد (−' + toFa(pen) + ' امتیاز). هر روز یک دور بازی کن تا سطحت حفظ شود.', 'best'), 2500); }
}
function openRank(){
  const m = document.getElementById('rankModal'), b = document.getElementById('rankBody'); if (!m || !b) return;
  const idx = rankIndex(), cur = RANKS[idx], nxt = RANKS[idx + 1], p = state.rankPoints;
  const pct = nxt ? Math.round((p - cur[2]) / (nxt[2] - cur[2]) * 100) : 100;
  b.innerHTML = `<div class="rank-now"><div class="rank-badge">${cur[1]}</div><div><b>${cur[0]}</b><small>${toFa(p)} امتیاز سطح</small></div></div>
    <div class="rank-bar"><i style="width:${pct}%"></i></div>
    <p class="muted-p">${nxt ? 'برای رسیدن به «' + nxt[0] + ' ' + nxt[1] + '» ' + toFa(nxt[2] - p) + ' امتیاز دیگر لازم است.' : 'به بالاترین سطح رسیده‌ای! 🌌'}</p>
    <div class="rank-list">${RANKS.map((r, i) => `<div class="rank-row ${i === idx ? 'cur' : ''} ${i < idx ? 'done' : ''}"><span class="r-ic">${r[1]}</span><b>${r[0]}</b><small>از ${toFa(r[2])} امتیاز</small></div>`).join('')}</div>
    <div class="g-sec" style="margin-top:10px"><p><b>بالا رفتن:</b> هر جواب درست ۱۰ امتیاز (سخت ۱۵) به سطحت اضافه می‌کند.</p><p><b>پایین آمدن:</b> هر پاسخ غلط یا تمام شدن زمان ۳ امتیاز کم می‌کند و اگر بیش از ۳ روز بازی نکنی، روزانه ۵ امتیاز افت می‌کند.</p></div>`;
  m.classList.remove('hidden');
}

// ---------- glass: 10 = normal solid look (default), lower = more glass, same colours ----------
function applyGlassLevel(v){
  let level = parseInt(v, 10); if (isNaN(level)) level = 10; level = Math.max(1, Math.min(10, level));
  const t = (10 - level) / 9, r = document.documentElement.style;
  r.setProperty('--glass-a', (0.97 - 0.6 * t).toFixed(3)); r.setProperty('--glass-blur', (t * 22).toFixed(1) + 'px'); r.setProperty('--glass-sat', (100 + t * 60).toFixed(0) + '%');
  localStorage.setItem('helliq_glass2', String(level));
  const lab = document.getElementById('glassValLabel'); if (lab) lab.textContent = toFa(level);
  const range = document.getElementById('glassRange'); if (range) range.value = String(level);
}

// ---------- smart review: only wrong questions of the chosen grade + subject, rotating ----------
function isSmart(){ return state.mode === 'practice' && state.practiceSub === 'smart'; }
function smartPool(){
  const set = new Set(state.wrongLog.map(w => w.q));
  return BANK.filter(q => set.has(q.q) && String(q.grade) === String(state.grade) && q.subject === state.subject);
}
function smartSelect(n){
  const pool = smartPool(), info = {}; state.wrongLog.forEach(w => { info[w.q] = w; });
  const order = pool.map(q => ({ q, seen: (info[q.q] || {}).seen || 0, last: (info[q.q] || {}).lastSeen || 0, r: Math.random() }))
    .sort((a, b) => a.seen - b.seen || a.last - b.last || a.r - b.r).slice(0, n).map(x => x.q);
  order.forEach(q => { const w = info[q.q]; if (w) { w.seen = (w.seen || 0) + 1; w.lastSeen = Date.now(); } });
  localStorage.setItem('helliq_wrongs', JSON.stringify(state.wrongLog));
  // shuffle presentation order
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}
function smartMark(q){
  const i = state.wrongLog.findIndex(w => w.q === q.q); if (i < 0) return;
  const w = state.wrongLog[i]; w.ok = (w.ok || 0) + 1;
  if (w.ok >= 2) { state.wrongLog.splice(i, 1); notify(ic('check'), 'این مورد رو یاد گرفتی!', 'دو بار درست جواب دادی؛ از لیست غلط‌ها حذف شد.', 'task'); }
  localStorage.setItem('helliq_wrongs', JSON.stringify(state.wrongLog));
}
function updateSmartHint(){
  const el = document.getElementById('smartHint'); if (!el) return;
  const n = smartPool().length, name = (SUBJECT_LABELS[state.subject] || '').replace(/^[^\u0600-\u06FFA-Za-z]+/, '');
  el.textContent = n >= 3 ? ('غلط‌های «' + name + '» پایهٔ ' + (GRADE_LABELS[state.grade] || state.grade) + ': ' + toFa(n) + ' سوال آماده است · با دو بار درست از لیست حذف می‌شود') : ('برای این درس و پایه فقط ' + toFa(n) + ' غلط داری؛ حداقل ۳ لازم است. اول چند دور همین درس را بازی کن.');
  el.classList.toggle('warn', n < 3);
  const wrap = document.getElementById('smartExtra'); if (wrap) wrap.classList.toggle('hidden', !isSmart());
}

// ---------- round log + evaluation engine ----------
function curMode(){ return (state.isDaily || state.wasDaily) ? 'daily' : isSmart() ? 'smart' : isExam() ? (state.examKind === 'desc' ? 'exam-desc' : 'exam-test') : state.mode; }
function recordAnswer(q, ok){
  try {
    const p = getProg(); p.sub = p.sub || {}; p.days = p.days || {}; p.skills = p.skills || {}; p.ch = p.ch || {}; p.modes = p.modes || {};
    const sk = q.grade + '_' + q.subject; const a = (p.sub[sk] = p.sub[sk] || { c: 0, w: 0 }); ok ? a.c++ : a.w++;
    const d = ymd(Date.now()); const b = (p.days[d] = p.days[d] || { c: 0, w: 0 }); ok ? b.c++ : b.w++;
    const k = q.subject + '|' + (q.skill || '—') + '|' + q.grade; const s = (p.skills[k] = p.skills[k] || { c: 0, t: 0, sub: q.subject, g: q.grade, skill: q.skill || '—', ch: q.chapter || '' }); s.t++; if (ok) s.c++;
    const ck = q.grade + '|' + q.subject + '|' + (q.chapter || '—'); const c = (p.ch[ck] = p.ch[ck] || { c: 0, t: 0, g: q.grade, sub: q.subject, ch: q.chapter || '—' }); c.t++; if (ok) c.c++;
    const m = curMode(); const mm = (p.modes[m] = p.modes[m] || { c: 0, t: 0 }); mm.t++; if (ok) mm.c++;
    const keys = Object.keys(p.days).sort(); while (keys.length > 70) delete p.days[keys.shift()];
    localStorage.setItem('helliq_prog', JSON.stringify(p));
  } catch (e) {}
  (state.roundLog = state.roundLog || []).push({ q, ok });
}
function recordDesc(q, score){
  try {
    const p = getProg(); p.desc = p.desc || {}; p.days = p.days || {};
    const ck = q.grade + '|' + q.subject + '|' + (q.chapter || '—'); const c = (p.desc[ck] = p.desc[ck] || { n: 0, sum: 0, g: q.grade, sub: q.subject, ch: q.chapter || '—' }); c.n++; c.sum += score;
    const sk = q.grade + '_' + q.subject; p.sub = p.sub || {}; const a = (p.sub[sk] = p.sub[sk] || { c: 0, w: 0 }); score >= 0.5 ? a.c++ : a.w++;
    const d = ymd(Date.now()); const b = (p.days[d] = p.days[d] || { c: 0, w: 0 }); score >= 0.5 ? b.c++ : b.w++;
    localStorage.setItem('helliq_prog', JSON.stringify(p));
  } catch (e) {}
}
function saveSession(pct){
  try { const p = getProg(); p.sess = p.sess || []; p.sess.push({ t: Date.now(), sub: state.subject, g: state.grade, m: curMode(), pct }); p.sess = p.sess.slice(-80); localStorage.setItem('helliq_prog', JSON.stringify(p)); } catch (e) {}
}
function chapterHist(q){ const p = getProg(), c = (p.ch || {})[q.grade + '|' + q.subject + '|' + (q.chapter || '—')]; return c ? { acc: c.c / Math.max(1, c.t), t: c.t } : null; }
function descHist(grade, sub, ch){ const p = getProg(), c = (p.desc || {})[grade + '|' + sub + '|' + ch]; return c && c.n ? { acc: c.sum / c.n, n: c.n } : null; }
function buildSummaryCard(){
  const el = document.getElementById('summaryCard'); if (!el) return;
  const log = state.roundLog || [], total = log.length;
  const subName = (SUBJECT_LABELS[state.subject] || state.subject), grade = GRADE_LABELS[state.grade] || state.grade;
  if (!total) { el.classList.add('hidden'); return; }
  const ok = log.filter(x => x.ok).length, pct = Math.round(ok / total * 100);
  saveSession(pct);
  const p = getProg(), prev = (p.sess || []).slice(0, -1).filter(s => s.sub === state.subject && s.g === state.grade).slice(-5);
  const avg = prev.length >= 2 ? Math.round(prev.reduce((a, b) => a + b.pct, 0) / prev.length) : null;
  // group this round by chapter
  const byCh = {}; log.forEach(x => { const k = x.q.chapter || '—'; (byCh[k] = byCh[k] || { ch: k, c: 0, t: 0, skills: {}, wrong: [], q: x.q }); const o = byCh[k]; o.t++; x.ok ? o.c++ : (o.wrong.push(x.q), o.skills[x.q.skill || '—'] = 1); });
  const rows = Object.values(byCh).sort((a, b) => (a.c / a.t) - (b.c / b.t));
  const weak = rows.filter(r => r.c < r.t), strong = rows.filter(r => r.c === r.t && r.t >= 1);
  const smartLeft = {}; state.wrongLog.forEach(w => { const k = w.chapter || '—'; smartLeft[k] = (smartLeft[k] || 0) + 1; });
  let html = `<div class="ev-head"><span class="ev-ic">📋</span><div><b>کارت ارزیابی ${isExam() ? 'این امتحان' : 'این دور'}</b><small>${subName} — پایهٔ ${grade}</small></div><div class="ev-pct ${pct >= 80 ? 'good' : pct >= 50 ? 'mid' : 'bad'}">${toFa(pct)}٪</div></div>`;
  html += `<p class="ev-line">${pct >= 85 ? '🌟 عملکرد عالی بود.' : pct >= 60 ? '💪 خوب بودی، چند نقطهٔ ضعف مشخص است.' : '📚 این دور سخت بود؛ بیایید دقیق ببینیم کجا گیر کرده‌ای.'}${avg != null ? ' میانگین ' + toFa(prev.length) + ' دور قبلی‌ات در این درس ' + toFa(avg) + '٪ بوده و این دور ' + (pct > avg + 4 ? 'بهتر' : pct < avg - 4 ? 'ضعیف‌تر' : 'تقریباً هم‌سطح') + ' است.' : ''}</p>`;
  if (weak.length) {
    html += '<div class="ev-sec">🎯 دقیقاً گیر کجاست؟</div>';
    weak.slice(0, 4).forEach(r => {
      const h = chapterHist(r.q), dh = descHist(r.q.grade, r.q.subject, r.ch), notes = [];
      if (h && h.t >= 4 && h.acc < 0.6) notes.push('در مجموع فقط ' + toFa(Math.round(h.acc * 100)) + '٪ از سوال‌های این فصل را درست زده‌ای (' + toFa(h.t) + ' سوال) — یعنی ضعف تکراری است');
      else if (h && h.t >= 4 && h.acc >= 0.8) notes.push('معمولاً این فصل را خوب می‌زنی (' + toFa(Math.round(h.acc * 100)) + '٪)؛ احتمالاً این بار بی‌دقتی بوده');
      if (dh && dh.acc < 0.5) notes.push('در تمرین تشریحی هم میانگین نمره‌ات ' + toFa(Math.round(dh.acc * 100)) + '٪ است');
      if (smartLeft[r.ch]) notes.push(toFa(smartLeft[r.ch]) + ' سوال از همین فصل هنوز در مرور هوشمند منتظر توست');
      const w0 = r.wrong[0];
      html += `<div class="ev-item"><b>${esc(r.ch)}</b><span class="ev-sc">${toFa(r.c)} از ${toFa(r.t)}</span>
        <div class="ev-sk">مهارت‌ها: ${Object.keys(r.skills).map(esc).join('، ')}</div>
        ${notes.length ? '<ul>' + notes.map(n => '<li>' + n + '</li>').join('') + '</ul>' : ''}
        ${w0 ? '<div class="ev-tip">💡 یادآوری: ' + formatQText(w0.explain || '') + '</div>' : ''}</div>`;
    });
    const top = weak[0];
    html += `<div class="ev-sec">📖 چه چیزی را بخوانی؟</div><p class="ev-line">اول «${esc(top.ch)}» را از کتاب بخوان و توضیح سوال‌های غلط را مرور کن؛ بعد با «مرور هوشمند» همین درس را تمرین کن. ${top.wrong.length > 1 ? 'چون چند سوال هم‌موضوع را غلط زدی، مفهوم پایه‌ها را اول مرور کن.' : ''}</p>`;
  } else {
    html += '<div class="ev-sec">🎉 همه‌چیز درست بود</div><p class="ev-line">در همهٔ فصل‌های این دور عالی بودی. برای چالش بیشتر حالت «امتحان سمپاد» یا «تشریحی» را امتحان کن.</p>';
  }
  if (strong.length && weak.length) html += `<div class="ev-strong">✅ نقاط قوت این دور: ${strong.slice(0, 3).map(r => esc(r.ch)).join('، ')}</div>`;
  const link = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(subName.replace(/^[^\u0600-\u06FFA-Za-z]+/, '') + ' پایه ' + grade + ' ' + (weak[0] ? weak[0].ch.replace(/^فصل [۰-۹0-9]+:?\s*/, '') : '') + ' آموزش');
  html += `<div class="ev-actions"><button type="button" class="btn secondary" id="evSmart">🎯 مرور هوشمند این درس</button><a class="btn secondary" href="${link}" target="_blank" rel="noopener">🎬 ویدیوی کمکی</a></div>`;
  el.innerHTML = html; el.classList.remove('hidden');
  const b = document.getElementById('evSmart');
  if (b) b.onclick = () => { state.mode = 'practice'; state.practiceSub = 'smart'; syncModeUI(); updateSmartHint(); refreshCounts(); showScreen('setupScreen'); window.__updatePicks && window.__updatePicks(); showToast(smartPool().length >= 3 ? 'روی «شروع» بزن تا مرور هوشمند شروع شود' : 'برای مرور هوشمند حداقل ۳ غلط در این درس لازم است'); };
}

// =====================================================================
//  v9 — tasks (daily by date, weekly by 7-day period), descriptive exam, PDFs
// =====================================================================
function seedShuffle(arr, seed){ const a = [...arr]; let s = seed; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function daySeedG(){ const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function dayc(){
  let d; try { d = JSON.parse(localStorage.getItem('helliq_dayc') || '{}'); } catch (e) { d = {}; }
  if (d.date !== ymd(Date.now())) d = { date: ymd(Date.now()) };
  d.subj = d.subj || {}; d.tools = d.tools || [];
  return d;
}
const WK_EMPTY = idx => ({ idx, start: null, correct: 0, exam: 0, duo: 0, subjects: [], map: [], rounds: 0, good: 0, smart: 0, perfect: 0, descs: 0, pdfs: 0, tools: 0, days: [] });
function wk(){
  let w; try { w = JSON.parse(localStorage.getItem('helliq_wk2') || '{}'); } catch (e) { w = {}; }
  if (!w.idx) w = WK_EMPTY(1);
  if (w.start && Date.now() >= w.start + 7 * 86400000) { w = WK_EMPTY((w.idx || 1) + 1); localStorage.setItem('helliq_wk2', JSON.stringify(w)); }
  Object.keys(WK_EMPTY(1)).forEach(k => { if (w[k] === undefined) w[k] = WK_EMPTY(1)[k]; });
  return w;
}
function saveWk(w){ if (!w.start) w.start = Date.now(); localStorage.setItem('helliq_wk2', JSON.stringify(w)); }
function getNotified(){
  let n; try { n = JSON.parse(localStorage.getItem('helliq_notified2') || '{}'); } catch (e) { n = {}; }
  const idx = wk().idx;
  if (n.day !== ymd(Date.now())) { n.day = ymd(Date.now()); n.d = []; }
  if (n.period !== idx) { n.period = idx; n.w = []; }
  n.d = n.d || []; n.w = n.w || [];
  return n;
}
function saveNotified(n){ localStorage.setItem('helliq_notified2', JSON.stringify(n)); }
function markDailySubjectCorrect2(){
  const d = dayc(); d.subj[state.subject] = (d.subj[state.subject] || 0) + 1;
  if (state.streak >= 3) d.streak = true; if (state.streak >= 5) d.streak5 = true;
  saveDayc(d);
}
// events from the game feed the task counters
function taskEvent(name, o){
  try {
    const d = dayc(), w = wk(); o = o || {};
    if (name === 'round') {
      d.rounds = (d.rounds || 0) + 1; w.rounds++;
      if (o.pct >= 66) w.good++;
      if (o.wrong === 0 && o.correct >= 5) { d.perfect = true; w.perfect++; }
      if (o.smart) { d.smart = true; w.smart++; }
      if (o.exam) { d.exams = true; }
      const day = ymd(Date.now()); if (!w.days.includes(day)) w.days.push(day);
    } else if (name === 'desc') { d.descs = true; w.descs++; const day = ymd(Date.now()); if (!w.days.includes(day)) w.days.push(day); }
    else if (name === 'tool') { if (!d.tools.includes(o.id)) { d.tools.push(o.id); w.tools++; } }
    else if (name === 'pdf') { d.pdf = true; w.pdfs++; }
    saveDayc(d); saveWk(w); runTaskCheck();
  } catch (e) { console.warn(e); }
}
function taskCatalog2(){
  const S = (sub, n, label) => ({ id: 'd_s_' + sub, title: toFa(n) + ' پاسخ درست در ' + label, desc: 'امروز ' + toFa(n) + ' سؤال ' + label + ' را درست جواب دادی.', check: () => ((dayc().subj || {})[sub] || 0) >= n, hint: 'یک دور «' + label + '» بزن' });
  const dailies = [
    S('math', 6, 'ریاضی'), S('science', 5, 'علوم'), S('literature', 4, 'ادبیات'), S('social', 4, 'مطالعات'), S('english', 4, 'انگلیسی'), S('religious', 4, 'دینی'), S('geo', 4, 'جغرافیا'),
    { id: 'd_perfect', title: 'یک دور بدون هیچ غلط', desc: 'یک دور کامل را بدون غلط تمام کردی.', check: () => !!dayc().perfect, hint: 'با دقت و آرام بازی کن' },
    { id: 'd_smart', title: 'یک دور مرور هوشمند', desc: 'غلط‌های خودت را مرور کردی.', check: () => !!dayc().smart, hint: 'تمرین ← مرور هوشمند' },
    { id: 'd_exam', title: 'یک آزمون تستی کامل', desc: 'یک آزمون تستی را تا آخر دادی.', check: () => !!dayc().exams, hint: 'تمرین ← حالت امتحان' },
    { id: 'd_desc', title: 'یک آزمون تشریحی', desc: 'پاسخ‌های تشریحی نوشتی؛ یادگیری عمیق‌تر!', check: () => !!dayc().descs, hint: 'امتحان ← تشریحی' },
    { id: 'd_review', title: 'سر زدن به مرور غلط‌ها', desc: 'امروز غلط‌هایت را مرور کردی.', check: () => !!dayc().review, hint: 'از میانبر مرور غلط‌ها' },
    { id: 'd_story', title: 'خواندن/دیدن ماجرای مدرسه', desc: 'امروز به مدرسهٔ شناور سر زدی.', check: () => !!dayc().story, hint: 'منو ← داستان' },
    { id: 'd_focus', title: 'یک جلسهٔ تمرکز', desc: 'یک جلسهٔ پومودورو را کامل کردی.', check: () => (dayc().focus || 0) >= 1, hint: 'ابزارها ← تمرکز' },
    { id: 'd_streak5', title: '۵ پاسخ درست پشت‌سرهم', desc: 'یک زنجیرهٔ ۵ تایی ساختی.', check: () => !!dayc().streak5, hint: 'در یک دور تمرکز کن' },
    { id: 'd_tool', title: 'استفاده از یک ابزار', desc: 'از فرمول‌نامه، دیکشنری یا ابزار دیگری استفاده کردی.', check: () => (dayc().tools || []).length >= 1, hint: 'منو ← ابزارها' },
    { id: 'd_pdf', title: 'دانلود یک PDF', desc: 'PDF غلط‌ها یا آزمون را دانلود کردی.', check: () => !!dayc().pdf, hint: 'مرور غلط‌ها یا نتیجهٔ آزمون' },
    { id: 'd_rounds2', title: 'دو دور کامل', desc: 'امروز دو دور بازی کردی.', check: () => (dayc().rounds || 0) >= 2, hint: 'بازی منظم' },
  ];
  const weeklies = [
    { id: 'w_c30', title: '۳۰ پاسخ درست', desc: '۳۰ جواب درست در این دوره.', progress: () => wk().correct, target: 30 },
    { id: 'w_c80', title: '۸۰ پاسخ درست', desc: '۸۰ جواب درست در این دوره.', progress: () => wk().correct, target: 80 },
    { id: 'w_sub3', title: 'بازی در ۳ درس مختلف', desc: 'در ۳ درس متفاوت بازی کردی.', progress: () => wk().subjects.length, target: 3 },
    { id: 'w_sub5', title: 'بازی در ۵ درس مختلف', desc: 'در ۵ درس متفاوت بازی کردی.', progress: () => wk().subjects.length, target: 5 },
    { id: 'w_exam', title: 'دادن ۱ امتحان', desc: 'یک امتحان کامل دادی.', progress: () => wk().exam, target: 1 },
    { id: 'w_duo', title: '۱ مسابقهٔ دو نفره', desc: 'یک مسابقهٔ دو نفره انجام دادید.', progress: () => wk().duo, target: 1 },
    { id: 'w_map', title: 'روشن کردن ۲ قطعهٔ نقشه', desc: '۲ قطعه از ماجرای مدرسه را باز کردی.', progress: () => wk().map.length, target: 2 },
    { id: 'w_good5', title: '۵ دور خوب', desc: '۵ دور با حداقل دو‌سوم درست.', progress: () => wk().good, target: 5 },
    { id: 'w_smart2', title: '۲ دور مرور هوشمند', desc: 'دو بار غلط‌هایت را مرور کردی.', progress: () => wk().smart, target: 2 },
    { id: 'w_perf2', title: '۲ دور بی‌غلط', desc: 'دو دور کامل بدون غلط.', progress: () => wk().perfect, target: 2 },
    { id: 'w_desc1', title: 'یک آزمون تشریحی', desc: 'یک آزمون تشریحی دادی.', progress: () => wk().descs, target: 1 },
    { id: 'w_days3', title: 'بازی در ۳ روز مختلف', desc: 'در این دوره ۳ روز بازی کردی.', progress: () => wk().days.length, target: 3 },
    { id: 'w_pdf2', title: 'دانلود ۲ PDF', desc: 'دو PDF دانلود کردی.', progress: () => wk().pdfs, target: 2 },
    { id: 'w_tool4', title: 'استفاده از ۴ ابزار', desc: 'چهار بار از ابزارها کمک گرفتی.', progress: () => wk().tools, target: 4 },
  ];
  // never put two tasks of the same kind together
  const daily = seedShuffle(dailies, daySeedG()).slice(0, 3);
  const weekly = seedShuffle(weeklies.filter(t => !['w_c30', 'w_c80', 'w_sub3', 'w_sub5'].includes(t.id)), wk().idx * 7919 + 13).slice(0, 3)
    .concat(seedShuffle(weeklies.filter(t => ['w_c30', 'w_c80'].includes(t.id)), wk().idx * 31 + 5).slice(0, 1), seedShuffle(weeklies.filter(t => ['w_sub3', 'w_sub5'].includes(t.id)), wk().idx * 17 + 3).slice(0, 1));
  return { daily, weekly };
}
function checkTasks2(){
  const { daily, weekly } = taskCatalog2(), nt = getNotified();
  daily.forEach(t => { if (t.check() && !nt.d.includes(t.id)) { nt.d.push(t.id); playSound('ach'); state.bankPoints += 10; saveBank(); updateHUD(); notify(ic('check'), 'وظیفهٔ روزانه انجام شد!', t.title + ' — ' + (t.desc || '') + ' (+۱۰ امتیاز)', 'task'); } });
  weekly.forEach(t => { if (Math.min(t.progress(), t.target) >= t.target && !nt.w.includes(t.id)) { nt.w.push(t.id); playSound('ach'); state.bankPoints += 30; saveBank(); updateHUD(); bigConfetti(); notify(ic('trophy'), 'وظیفهٔ هفتگی کامل شد!', t.title + ' — ' + (t.desc || '') + ' (+۳۰ امتیاز)', 'task'); } });
  saveNotified(nt);
  const mini = document.getElementById('taskMini'); if (mini) mini.textContent = toFa(daily.filter(t => t.check()).length) + '/' + toFa(daily.length);
}
function renderTasksModal2(){
  const body = document.getElementById('tasksBody'); if (!body) return;
  const { daily, weekly } = taskCatalog2(), w = wk();
  const left = w.start ? Math.max(0, Math.ceil((w.start + 7 * 86400000 - Date.now()) / 86400000)) : 7;
  let html = '<h3 class="t-h">وظایف امروز <small>(فردا عوض می‌شوند)</small></h3>';
  daily.forEach(t => { const done = t.check(); html += `<div class="task-item ${done ? 'done' : ''}"><b>${done ? '✅' : '⬜'} ${t.title}</b><span>${done ? 'انجام شد' : t.hint}</span></div>`; });
  html += `<h3 class="t-h">وظایف هفتگی <small>${w.start ? toFa(left) + ' روز تا تغییر' : 'با اولین دور بازی شروع می‌شود'}</small></h3>`;
  weekly.forEach(t => { const p = Math.min(t.progress(), t.target), done = p >= t.target; html += `<div class="task-item ${done ? 'done' : ''}"><b>${done ? '✅' : '⬜'} ${t.title}</b><div class="t-bar"><i style="width:${Math.round(p / t.target * 100)}%"></i></div><span>${toFa(p)} از ${toFa(t.target)}</span></div>`; });
  body.innerHTML = html;
  const mini = document.getElementById('taskMini'); if (mini) mini.textContent = toFa(daily.filter(t => t.check()).length) + '/' + toFa(daily.length);
}

// =====================================================================
//  Descriptive exam
// =====================================================================
const DX = { items: [], i: 0, ans: [], score: [], timer: 0, left: 0, lives: 99 };
function normFa(s){
  return faToEn(String(s || '')).toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[ۀة]/g, 'ه').replace(/[\u064B-\u065F\u0640]/g, '').replace(/[\s\u200c\u200f\u200e.,،؛:!?؟()«»"'\-_/\\×*+=<>]/g, '');
}
function descScore(user, q){
  const u = normFa(user); if (u.length < 5) return 0;
  const keys = q.keys || [], hit = keys.filter(k => u.includes(normFa(k))).length, kScore = keys.length ? hit / keys.length : 0;
  const words = String(q.answer || '').split(/[\s،.؛:()]+/).filter(w => w.length >= 3).map(normFa); const wHit = words.length ? words.filter(w => u.includes(w)).length / words.length : 0;
  return Math.min(1, 0.75 * kScore + 0.25 * wHit + (kScore === 1 ? 0.1 : 0));
}
const verdictOf = s => s >= 0.6 ? 'full' : s >= 0.3 ? 'part' : 'weak';
const VERDICT_FA = { full: 'درست', part: 'ناقص', weak: 'ضعیف' };
function startDescExam(){
  let pool = descPool(); const type = state.examType || 'عادی';
  const tagged = pool.filter(q => (q.tags || []).includes(type)), rest = pool.filter(q => !(q.tags || []).includes(type));
  const used = JSON.parse(localStorage.getItem('helliq_descused') || '[]');
  const sh = a => a.sort(() => Math.random() - 0.5);
  const fresh = a => sh(a.filter(q => !used.includes(q.id))).concat(sh(a.filter(q => used.includes(q.id))));
  const ordered = fresh(tagged).concat(fresh(rest));
  const n = Math.max(1, Math.min(parseInt(state.examCount, 10) || 8, ordered.length));
  DX.evId = 0; DX.items = ordered.slice(0, n); DX.i = 0; DX.ans = []; DX.score = []; DX.lives = state.useLives ? 3 : 99; DX.timed = state.useTimer; DX.type = type;
  localStorage.setItem('helliq_descused', JSON.stringify(used.concat(DX.items.map(q => q.id)).slice(-300)));
  state.roundLog = []; state.score = 0;
  showScreen('descScreen'); renderDescQ();
}
function renderDescQ(){
  const q = DX.items[DX.i]; if (!q) return finishDesc();
  document.getElementById('descCount').textContent = 'سؤال ' + toFa(DX.i + 1) + ' از ' + toFa(DX.items.length);
  document.getElementById('descBar').style.width = Math.round(DX.i / DX.items.length * 100) + '%';
  document.getElementById('descBadges').innerHTML = `<span class="badge">${esc(q.chapter || '')}</span><span class="badge skill">${esc(DX.type || '')}</span><span class="badge diff">${esc(q.difficulty)}</span>`;
  document.getElementById('descQ').innerHTML = formatQText(q.q);
  const inp = document.getElementById('descInput'); inp.value = ''; inp.dir = /^[A-Za-z]/.test(q.q.replace(/^[^A-Za-z\u0600-\u06FF]+/, '')) && /[A-Za-z]{3}/.test(q.q) && !/[\u0621-\u064A]/.test(q.q.slice(0, 20)) ? 'auto' : 'rtl'; inp.focus();
  document.getElementById('descLives').textContent = DX.lives < 90 ? '❤️'.repeat(DX.lives) + '🖤'.repeat(Math.max(0, 3 - DX.lives)) : '';
  clearInterval(DX.timer);
  const tEl = document.getElementById('descTimer');
  if (DX.timed) { DX.left = (DX.type === 'سمپاد' ? 240 : 180); const tick = () => { tEl.textContent = '⏱ ' + toFa(Math.floor(DX.left / 60) + ':' + String(DX.left % 60).padStart(2, '0')); tEl.classList.toggle('low', DX.left <= 20); if (DX.left-- <= 0) { clearInterval(DX.timer); submitDesc(true); } }; tick(); DX.timer = setInterval(tick, 1000); } else tEl.textContent = '';
}
function submitDesc(auto){
  clearInterval(DX.timer);
  const q = DX.items[DX.i], text = document.getElementById('descInput').value.trim();
  const sc = descScore(text, q); DX.ans[DX.i] = text; DX.score[DX.i] = sc;
  recordDesc(q, sc);
  if (sc >= 0.6) { playSound('correct'); const r = document.getElementById('descNext').getBoundingClientRect(); confetti(r.left + r.width / 2, r.top, 16, 4); }
  else { playSound(sc < 0.3 ? 'wrong' : 'tab'); }
  if (sc < 0.3 && DX.lives < 90) { DX.lives--; if (DX.lives <= 0) { showToast('جان‌هایت تمام شد!'); DX.i++; return finishDesc(); } }
  if (auto) showToast('زمان این سؤال تمام شد');
  DX.i++; renderDescQ();
}
function finishDesc(){
  clearInterval(DX.timer);
  const n = DX.ans.length; if (!n) { showScreen('setupScreen'); return; }
  const items = DX.items.slice(0, n);
  const total = DX.score.reduce((a, b) => a + b, 0), pct = Math.round(total / n * 100);
  state.bankPoints += Math.round(total * 8); state.rankPoints += Math.round(total * 8); saveBank(); localStorage.setItem('helliq_rank', String(state.rankPoints));
  saveSession(pct); touchStreak(); wkInc('exam'); taskEvent('desc'); rankWatch();
  if (pct >= 70) setTimeout(bigConfetti, 300); playSound(pct >= 50 ? 'win' : 'tab');
  renderDescResult(); showScreen('descResult');
}
function descDataItems(){ const n = DX.ans.length; return DX.items.slice(0, n).map((q, i) => ({ q: q.q, user: DX.ans[i] || '', answer: q.answer, score: DX.score[i] || 0, chapter: q.chapter, tags: q.tags, difficulty: q.difficulty, subject: q.subject, grade: q.grade, keys: q.keys, qid: q.id })); }
function renderDescResult(){
  const items = descDataItems(), n = items.length, el = document.getElementById('descResBody'); if (!el) return;
  const tot = () => Math.round(items.reduce((a, b) => a + b.score, 0) / n * 100);
  const counts = () => ({ full: items.filter(x => verdictOf(x.score) === 'full').length, part: items.filter(x => verdictOf(x.score) === 'part').length, weak: items.filter(x => verdictOf(x.score) === 'weak').length });
  const head = () => { const c = counts(); document.getElementById('descPct').textContent = toFa(tot()) + '٪'; document.getElementById('descCounts').innerHTML = `<span class="vc full">${toFa(c.full)} درست</span><span class="vc part">${toFa(c.part)} ناقص</span><span class="vc weak">${toFa(c.weak)} ضعیف</span>`; document.getElementById('descMsg').textContent = tot() >= 80 ? 'عالی نوشتی 🌟' : tot() >= 55 ? 'خوب بود، چند نکته جا افتاده 💪' : 'باید این مباحث را بیشتر مرور کنی 📚'; };
  el.innerHTML = items.map((x, i) => `<div class="dr-item" data-i="${i}"><div class="dr-q"><span class="dr-n">${toFa(i + 1)}</span>${formatQText(x.q)}</div>
     <div class="dr-box you"><small>پاسخ تو</small><p>${x.user ? esc(x.user).replace(/\n/g, '<br>') : '<i>پاسخی نوشته نشد</i>'}</p></div>
     <div class="dr-box ok"><small>پاسخ صحیح</small><p>${formatQText(x.answer)}</p></div>
     <div class="dr-vs"><span>${esc(x.chapter || '')}</span><div class="vseg">${['full', 'part', 'weak'].map(v => `<button type="button" class="v ${v} ${verdictOf(x.score) === v ? 'on' : ''}" data-v="${v}">${VERDICT_FA[v]}</button>`).join('')}</div></div></div>`).join('');
  el.querySelectorAll('.dr-item').forEach(row => row.querySelectorAll('.v').forEach(b => b.onclick = () => { const i = +row.dataset.i; const val = { full: 1, part: 0.5, weak: 0 }[b.dataset.v]; items[i].score = val; DX.score[i] = val; row.querySelectorAll('.v').forEach(x => x.classList.toggle('on', x === b)); head(); evalDesc(items); }));
  head(); evalDesc(items);
}
function evalDesc(items){
  const el = document.getElementById('descEval'); if (!el) return;
  const weak = items.filter(x => x.score < 0.6), byCh = {};
  weak.forEach(x => { (byCh[x.chapter] = byCh[x.chapter] || { ch: x.chapter, list: [], miss: [] }).list.push(x); (x.keys || []).filter(k => !normFa(x.user).includes(normFa(k))).forEach(k => byCh[x.chapter].miss.push(k)); });
  const p = getProg(); let html = '<div class="ev-head"><span class="ev-ic">🧭</span><div><b>تحلیل پاسخ‌های تشریحی</b><small>' + (SUBJECT_LABELS[items[0].subject] || '') + ' — پایهٔ ' + (GRADE_LABELS[items[0].grade] || items[0].grade) + '</small></div></div>';
  if (!weak.length) html += '<p class="ev-line">همهٔ پاسخ‌هایت کامل بود؛ برای چالش بیشتر آزمون «سمپاد» را امتحان کن.</p>';
  Object.values(byCh).forEach(r => {
    const g = items[0].grade, s = items[0].subject, ch = getProg().ch && getProg().ch[g + '|' + s + '|' + r.ch];
    const notes = []; if (ch && ch.t >= 4) notes.push('در تست‌ها در همین فصل ' + toFa(Math.round(ch.c / ch.t * 100)) + '٪ درست زده‌ای' + (ch.c / ch.t < 0.6 ? ' — پس ضعف در مفهوم است نه فقط نوشتن' : ' — مفهوم را می‌دانی؛ بیشتر روی توضیح‌نویسی تمرین کن'));
    const sm = state.wrongLog.filter(w => w.chapter === r.ch).length; if (sm) notes.push(toFa(sm) + ' غلط از همین فصل در مرور هوشمند داری');
    const miss = [...new Set(r.miss)].slice(0, 6);
    html += `<div class="ev-item"><b>${esc(r.ch)}</b><span class="ev-sc">${toFa(r.list.length)} پاسخ ضعیف</span>${miss.length ? '<div class="ev-sk">کلیدواژه‌های جاافتاده: ' + miss.map(esc).join('، ') + '</div>' : ''}${notes.length ? '<ul>' + notes.map(n => '<li>' + n + '</li>').join('') + '</ul>' : ''}</div>`;
  });
  el.innerHTML = html;
}
function exitDesc(){ clearInterval(DX.timer); if (DX.ans.length && !confirm('آزمون نیمه‌کاره بماند؟ نتیجهٔ همین‌جا محاسبه می‌شود.')) return; if (DX.ans.length) finishDesc(); else showScreen('setupScreen'); }

// =====================================================================
//  PDFs of every kind (wrong answers, test exam, descriptive exam)
// =====================================================================
const KIND_FA = { wrong: 'مرور اشتباهات', 'exam-test': 'نمونه‌سؤال آزمون تستی', 'exam-desc': 'پاسخ‌نامهٔ آزمون تشریحی' };
const OPT_LET = ['الف', 'ب', 'ج', 'د'];
function savePdfRecord(items, kind, meta){
  kind = kind || 'wrong';
  const slim = kind === 'wrong' ? items.map(w => ({ q: w.q, correct: w.correct, correctOpt: w.correctOpt, explain: w.explain, chapter: w.chapter, source: w.source, mode: w.mode, skill: w.skill, subject: w.subject, grade: w.grade })) : items;
  const list = getPdfs(), sig = kind + JSON.stringify(slim).slice(0, 4000);
  if (list[0] && (list[0].kind || 'wrong') === kind && list[0].sig === sig) return list[0];
  const rec = { id: Date.now(), t: Date.now(), count: slim.length, items: slim, kind, meta: meta || {}, sig };
  list.unshift(rec); try { localStorage.setItem('helliq_pdfs', JSON.stringify(list.slice(0, 20))); } catch (e) { localStorage.setItem('helliq_pdfs', JSON.stringify(list.slice(0, 8))); }
  return rec;
}
async function pdfBlobFor(rec){
  if (!rec.kind || rec.kind === 'wrong') return buildWrongPdf(rec.items, rec.t);
  return buildExamPdf(rec);
}
async function downloadPdf(rec){
  const blob = await pdfBlobFor(rec);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'HelliQ-' + (rec.kind || 'mistakes') + '-' + stampEn(rec.t) + '.pdf';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  taskEvent('pdf');
}
async function openPdfRecord(rec){ const blob = await pdfBlobFor(rec); openViewerBlob(blob, (KIND_FA[rec.kind || 'wrong'] || 'PDF') + ' — ' + jalaliLong(rec.t)); taskEvent('pdf'); }
function metaLine(rec){ const m = rec.meta || {}; return [m.subject ? (SUBJECT_LABELS[m.subject] || m.subject).replace(/^[^\u0600-\u06FFA-Za-z]+/, '') : '', m.grade ? 'پایهٔ ' + (GRADE_LABELS[m.grade] || m.grade) : '', m.type || ''].filter(Boolean).join(' · '); }
function renderPdfList(){
  const box = document.getElementById('pdfList'); if (!box) return;
  const list = getPdfs();
  if (!list.length) { box.innerHTML = '<p class="muted-p">هنوز PDF ای دانلود نکرده‌ای. از «مرور غلط‌ها» یا پایان آزمون‌ها دکمهٔ PDF را بزن.</p>'; return; }
  box.innerHTML = list.map(r => `<div class="pdf-row" data-id="${r.id}"><div class="pdf-info"><b>${ic('file')} ${KIND_FA[r.kind || 'wrong']}</b><span>${jalaliLong(r.t)} — ${timeFa(r.t)} — ${toFa(r.count)} سؤال${metaLine(r) ? ' · ' + metaLine(r) : ''}</span></div><div class="pdf-actions"><button type="button" class="icon-btn pdf-open" title="باز کردن">${ic('eye')}</button><button type="button" class="icon-btn pdf-dl" title="دانلود">${ic('download')}</button><button type="button" class="icon-btn pdf-del" title="حذف">${ic('trash')}</button></div></div>`).join('');
  box.querySelectorAll('.pdf-row').forEach(row => {
    const id = Number(row.dataset.id), get = () => getPdfs().find(r => r.id === id);
    const run = async (btn, fn) => { btn.disabled = true; try { const rec = get(); if (rec) await fn(rec); } catch (e) { console.error(e); showToast('ساخت PDF ناموفق بود'); } btn.disabled = false; };
    row.querySelector('.pdf-open').onclick = ev => run(ev.currentTarget, openPdfRecord);
    row.querySelector('.pdf-dl').onclick = ev => run(ev.currentTarget, downloadPdf);
    row.querySelector('.pdf-del').onclick = () => { localStorage.setItem('helliq_pdfs', JSON.stringify(getPdfs().filter(r => r.id !== id))); playSound('trash'); renderPdfList(); };
  });
}
function openViewerBlob(blob, name){
  const v = document.getElementById('pdfViewer'); if (!v) return;
  if (viewerUrl) URL.revokeObjectURL(viewerUrl);
  viewerUrl = URL.createObjectURL(blob);
  document.getElementById('viewerTitle').textContent = name;
  const frame = document.getElementById('viewerFrame');
  const canInline = navigator.pdfViewerEnabled !== false && !/Android|iPhone|iPad/i.test(navigator.userAgent);
  frame.innerHTML = canInline ? `<iframe src="${viewerUrl}" title="${esc(name)}"></iframe>` : '<div class="viewer-fallback"><p>مرورگر موبایل پیش‌نمایش داخلی PDF ندارد. با دکمهٔ «باز کردن در تب جدید» ببینش.</p></div>';
  document.getElementById('viewerOpen').onclick = () => window.open(viewerUrl, '_blank');
  document.getElementById('viewerDl').onclick = () => { const a = document.createElement('a'); a.href = viewerUrl; a.download = name.replace(/[^\w\u0600-\u06FF-]+/g, '_') + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); };
  v.classList.remove('hidden'); playSound('page');
}
async function openViewer(id){ const n = await noteGet(id); if (n) openViewerBlob(n.blob, n.name); }
// generic card PDF for exams
async function buildExamPdf(rec){
  try { await Promise.race([Promise.all([document.fonts.load('700 30px Vazirmatn', 'سلام ۱۲۳'), document.fonts.load('400 30px Vazirmatn', 'سلام ۱۲۳')]), new Promise(r => setTimeout(r, 3500))]); } catch (e) {}
  const items = rec.items, kind = rec.kind, m = rec.meta || {};
  const pages = []; let cv, ctx, y;
  const R = PDF_W - PDF_M, padX = 30, badge = 74, textR = R - padX - badge, textW = PDF_W - 2 * PDF_M - 2 * padX - badge;
  const title = KIND_FA[kind], sub = [m.subject ? (SUBJECT_LABELS[m.subject] || '').replace(/^[^\u0600-\u06FFA-Za-z]+/, '') : '', m.grade ? 'پایهٔ ' + (GRADE_LABELS[m.grade] || m.grade) : '', m.type ? 'آزمون ' + m.type : ''].filter(Boolean).join(' — ');
  const newPage = first => {
    cv = document.createElement('canvas'); cv.width = PDF_W; cv.height = PDF_H; ctx = cv.getContext('2d'); ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, PDF_W, PDF_H); pages.push(cv);
    if (first) {
      const g = ctx.createLinearGradient(0, 0, PDF_W, 0); g.addColorStop(0, '#7c5cfc'); g.addColorStop(1, '#22c55e'); ctx.fillStyle = g; ctx.fillRect(0, 0, PDF_W, 250);
      ctx.fillStyle = '#fff'; ctx.font = '800 70px ' + PDF_FONT; ctx.fillText('⚡ HelliQ', R, 100);
      ctx.font = '700 40px ' + PDF_FONT; ctx.fillText(title, R, 162); ctx.font = '500 28px ' + PDF_FONT; ctx.fillText(sub, R, 214);
      ctx.textAlign = 'left'; ctx.font = '600 28px ' + PDF_FONT; ctx.fillText(RLM + jalaliLong(rec.t), PDF_M, 100); ctx.fillText(RLM + 'تعداد سؤال: ' + toFa(items.length), PDF_M, 150);
      if (kind === 'exam-desc' && m.pct != null) ctx.fillText(RLM + 'نمره: ' + toFa(m.pct) + '٪', PDF_M, 200);
      ctx.textAlign = 'right'; y = 310;
    } else { ctx.fillStyle = '#7c5cfc'; ctx.font = '700 28px ' + PDF_FONT; ctx.fillText('HelliQ — ' + title, R, 82); ctx.fillStyle = '#e5e1fb'; ctx.fillRect(PDF_M, 104, PDF_W - 2 * PDF_M, 3); y = 150; }
  };
  newPage(true);
  const blocksOf = (it, i) => {
    const B = [];
    B.push({ t: it.q, f: '700 32px ', c: '#1b1b3a', lh: 50, gap: 10 });
    if (kind === 'exam-test') {
      it.options.forEach((o, k) => { const ok = k === it.correct; B.push({ t: OPT_LET[k] + ') ' + o + (ok ? '   ✓' : ''), f: (ok ? '700 29px ' : '400 29px '), c: ok ? '#15803d' : '#334155', lh: 44, gap: 2 }); });
      B.push({ t: 'پاسخ صحیح: گزینهٔ ' + OPT_LET[it.correct] + ' — ' + it.options[it.correct], f: '700 28px ', c: '#15803d', lh: 44, gap: 8 });
      B.push({ t: 'توضیح: ' + (it.explain || ''), f: '400 26px ', c: '#334155', lh: 40, gap: 8 });
      B.push({ t: [(it.tags || []).join('، '), it.chapter, it.skill, it.difficulty].filter(Boolean).join(' | '), f: '600 23px ', c: '#7c5cfc', lh: 36, gap: 0 });
    } else {
      B.push({ t: 'پاسخ شما:', f: '600 24px ', c: '#64748b', lh: 36, gap: 0 });
      B.push({ t: it.user || '— (بدون پاسخ) —', f: '400 27px ', c: '#1e293b', lh: 42, gap: 8 });
      B.push({ t: 'پاسخ صحیح:', f: '600 24px ', c: '#15803d', lh: 36, gap: 0 });
      B.push({ t: it.answer, f: '700 27px ', c: '#15803d', lh: 42, gap: 8 });
      const v = verdictOf(it.score); B.push({ t: 'ارزیابی: ' + VERDICT_FA[v] + ' (' + toFa(Math.round(it.score * 100)) + '٪) | ' + (it.chapter || ''), f: '700 24px ', c: v === 'full' ? '#16a34a' : v === 'part' ? '#d97706' : '#dc2626', lh: 36, gap: 0 });
    }
    return B;
  };
  items.forEach((it, i) => {
    const blocks = blocksOf(it, i).map(b => ({ ...b, lines: pdfWrap(ctx, b.t, b.f + PDF_FONT, textW) }));
    const h = 30 + blocks.reduce((a, b) => a + b.lines.length * b.lh + b.gap, 0) + 22;
    if (y + h > PDF_H - 120) newPage(false);
    ctx.fillStyle = '#f7f5ff'; pdfRound(ctx, PDF_M, y, PDF_W - 2 * PDF_M, h, 26); ctx.fill(); ctx.strokeStyle = '#ddd6fe'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#7c5cfc'; pdfRound(ctx, R - 10, y + 22, 10, h - 44, 5); ctx.fill();
    ctx.beginPath(); ctx.arc(R - padX - 28, y + 54, 28, 0, Math.PI * 2); ctx.fillStyle = '#7c5cfc'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 30px ' + PDF_FONT; ctx.textAlign = 'center'; ctx.fillText(toFa(i + 1), R - padX - 28, y + 65); ctx.textAlign = 'right';
    let ty = y + 30 + 30;
    blocks.forEach(b => { ctx.fillStyle = b.c; ctx.font = b.f + PDF_FONT; b.lines.forEach(l => { pdfDrawLine(ctx, l, textR, ty); ty += b.lh; }); ty += b.gap; });
    y += h + 24;
  });
  pages.forEach((p, i) => { const c = p.getContext('2d'); c.direction = 'rtl'; c.fillStyle = '#94a3b8'; c.font = '400 24px ' + PDF_FONT; c.textAlign = 'center'; c.fillText(RLM + 'صفحهٔ ' + toFa(i + 1) + ' از ' + toFa(pages.length), PDF_W / 2, PDF_H - 50); c.textAlign = 'left'; c.fillText('HelliQ', PDF_M, PDF_H - 50); });
  const jpegs = pages.map(p => { const b64 = p.toDataURL('image/jpeg', 0.92).split(',')[1], bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return { data: arr, w: p.width, h: p.height }; });
  return makePdf(jpegs);
}

// =====================================================================
//  v9 — backgrounds, formulas, periodic table details, report v2, wiring
// =====================================================================
// ---------- animated backgrounds ----------
const BG_STYLES = [['symbols', 'نمادهای درس'], ['aurora', 'شفق'], ['bubbles', 'حباب‌ها'], ['stars', 'ستاره‌ها'], ['waves', 'موج‌ها'], ['none', 'ساده']];
function bgStyle(){ return PREF.get('bgstyle', 'symbols'); }
function bgTheme(subj){
  BG.theme = BG_GLYPHS[subj] ? subj : 'math';
  const app = document.getElementById('app'); if (app) app.setAttribute('data-subject', BG.theme);
  try { BG.color = (getComputedStyle(app).getPropertyValue('--mode-accent') || '#7c5cfc').trim() || '#7c5cfc'; } catch (e) {}
  if (!BG.cv) return;
  const st = bgStyle(), W = innerWidth, H = innerHeight, n = W < 600 ? 14 : 24, g = BG_GLYPHS[BG.theme];
  if (st === 'symbols') BG.parts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 16 + Math.random() * 30, g: g[Math.floor(Math.random() * g.length)], vy: 0.18 + Math.random() * 0.4, ph: Math.random() * 6, a: 0.1 + Math.random() * 0.14 }));
  else if (st === 'bubbles') BG.parts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 8 + Math.random() * 38, vy: 0.25 + Math.random() * 0.6, ph: Math.random() * 6, a: 0.16 + Math.random() * 0.2 }));
  else if (st === 'stars') BG.parts = Array.from({ length: n * 3 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.8, ph: Math.random() * 6, sp: 0.01 + Math.random() * 0.03 }));
  else BG.parts = [];
  BG.t = 0;
}
function bgToggle(){
  const on = bgStyle() !== 'none' && !reduceMotion() && !document.hidden;
  if (BG.cv) BG.cv.style.display = bgStyle() === 'none' ? 'none' : '';
  if (on && !BG.raf && BG.cv) BG.raf = requestAnimationFrame(bgLoop);
  if (!on && BG.raf) { cancelAnimationFrame(BG.raf); BG.raf = 0; }
}
function bgLoop(ts){
  if (ts - BG.last < 33) { BG.raf = requestAnimationFrame(bgLoop); return; }
  BG.last = ts; BG.t = (BG.t || 0) + 1;
  const c = BG.cx, W = BG.cv.width, H = BG.cv.height, st = bgStyle(), col = BG.color;
  c.clearRect(0, 0, W, H);
  if (st === 'symbols') {
    c.fillStyle = col; c.textAlign = 'center';
    BG.parts.forEach(p => { p.y -= p.vy; p.ph += 0.01; if (p.y < -40) { p.y = H + 40; p.x = Math.random() * W; } c.globalAlpha = p.a; c.font = '700 ' + p.s + 'px Vazirmatn, sans-serif'; c.fillText(p.g, p.x + Math.sin(p.ph) * 14, p.y); });
  } else if (st === 'bubbles') {
    BG.parts.forEach(p => { p.y -= p.vy; p.ph += 0.012; if (p.y < -60) { p.y = H + 60; p.x = Math.random() * W; } c.globalAlpha = p.a; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x + Math.sin(p.ph) * 18, p.y, p.r, 0, 7); c.stroke(); c.globalAlpha = p.a * 0.35; c.fill(); });
  } else if (st === 'stars') {
    c.fillStyle = col; BG.parts.forEach(p => { p.ph += p.sp; c.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(p.ph)); c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); });
  } else if (st === 'aurora') {
    for (let i = 0; i < 3; i++) { const x = W * (0.2 + 0.3 * i) + Math.sin(BG.t / 90 + i * 2) * W * 0.18, y = H * (0.25 + 0.2 * i) + Math.cos(BG.t / 110 + i) * H * 0.1; const g = c.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.42); g.addColorStop(0, [col, '#22c55e', '#38bdf8'][i] + '66'); g.addColorStop(1, 'transparent'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H); }
  } else if (st === 'waves') {
    c.fillStyle = col; for (let k = 0; k < 3; k++) { c.globalAlpha = 0.1 + k * 0.05; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 12) c.lineTo(x, H * (0.82 - k * 0.07) + Math.sin(x / 90 + BG.t / (40 + k * 12) + k) * 16); c.lineTo(W, H); c.closePath(); c.fill(); }
  }
  c.globalAlpha = 1;
  BG.raf = requestAnimationFrame(bgLoop);
}

// ---------- formulas (v2: big list + search) ----------
const FORMULAS2 = {
  'ریاضی': [
    ['مربع دو جمله‌ای', '(a + b)² = a² + 2ab + b²'], ['مربع تفاضل', '(a − b)² = a² − 2ab + b²'], ['اتحاد مزدوج', 'a² − b² = (a − b)(a + b)'], ['جملهٔ مشترک', '(x + a)(x + b) = x² + (a + b)x + ab'],
    ['مکعب دو جمله‌ای', '(a + b)³ = a³ + 3a²b + 3ab² + b³'], ['مجموع مکعب‌ها', 'a³ + b³ = (a + b)(a² − ab + b²)'], ['تفاضل مکعب‌ها', 'a³ − b³ = (a − b)(a² + ab + b²)'],
    ['دلتا', 'Δ = b² − 4ac'], ['ریشه‌های درجه ۲', 'x = (−b ± √Δ) / 2a'], ['مجموع و حاصل‌ضرب ریشه‌ها', 'S = −b/a ,  P = c/a'], ['رأس سهمی', 'x = −b / 2a'],
    ['شیب خط', 'm = (y₂ − y₁) / (x₂ − x₁)'], ['معادلهٔ خط', 'y = mx + b'], ['معادلهٔ خط با شیب و نقطه', 'y − y₁ = m(x − x₁)'], ['فاصلهٔ دو نقطه', 'd = √((x₂ − x₁)² + (y₂ − y₁)²)'], ['وسط دو نقطه', 'M = ((x₁ + x₂)/2 , (y₁ + y₂)/2)'],
    ['توان', 'aᵐ × aⁿ = aᵐ⁺ⁿ'], ['تقسیم توان', 'aᵐ / aⁿ = aᵐ⁻ⁿ'], ['توان توان', '(aᵐ)ⁿ = aᵐⁿ'], ['توان منفی و صفر', 'a⁻ⁿ = 1/aⁿ ,  a⁰ = 1'], ['رادیکال', '√(ab) = √a × √b'], ['گویا کردن مخرج', '1/√a = √a / a'],
    ['نماد علمی', 'N = a × 10ⁿ  (1 ≤ a < 10)'], ['درصد', 'بخش = کل × درصد ÷ 100'], ['افزایش/کاهش درصدی', 'جدید = قدیم × (1 ± درصد/100)'], ['قدرمطلق', '|x| < a ⟺ −a < x < a'],
    ['دنبالهٔ حسابی', 'aₙ = a₁ + (n − 1)d'], ['مجموع حسابی', 'Sₙ = n(a₁ + aₙ) / 2'], ['دنبالهٔ هندسی', 'aₙ = a₁ × rⁿ⁻¹'], ['مجموع ۱ تا n', '1 + 2 + … + n = n(n + 1) / 2'], ['مجموع n فرد اول', '1 + 3 + 5 + … = n²'],
    ['ب.م.م و ک.م.م', 'a × b = ب.م.م × ک.م.م'],
  ],
  'هندسه': [
    ['مساحت مستطیل', 'S = a × b'], ['محیط مستطیل', 'P = 2(a + b)'], ['مساحت مربع', 'S = a²'], ['مساحت مثلث', 'S = (قاعده × ارتفاع) / 2'], ['مساحت متوازی‌الاضلاع', 'S = قاعده × ارتفاع'], ['مساحت ذوزنقه', 'S = (a + b) × h / 2'], ['مساحت لوزی', 'S = (d₁ × d₂) / 2'],
    ['فیثاغورس', 'c² = a² + b²'], ['مساحت دایره', 'S = πr²'], ['محیط دایره', 'C = 2πr'], ['طول کمان', 'L = (θ/360) × 2πr'], ['مساحت قطاع', 'S = (θ/360) × πr²'],
    ['حجم مکعب مستطیل', 'V = a × b × c'], ['حجم مکعب', 'V = a³'], ['حجم استوانه', 'V = πr²h'], ['حجم مخروط', 'V = πr²h / 3'], ['حجم کره', 'V = 4πr³ / 3'], ['مساحت کره', 'S = 4πr²'], ['حجم منشور', 'V = مساحت قاعده × ارتفاع'], ['حجم هرم', 'V = (مساحت قاعده × ارتفاع) / 3'],
    ['زوایای داخلی n ضلعی', 'S = (n − 2) × 180°'], ['تعداد قطرهای n ضلعی', 'n(n − 3) / 2'], ['زاویهٔ داخلی n ضلعی منتظم', '(n − 2) × 180° / n'], ['مجموع زوایای خارجی', '360°'], ['تالس', 'AD/AB = AE/AC'], ['تشابه', 'نسبت مساحت‌ها = (نسبت تشابه)²'],
    ['سینوس', 'sin α = مقابل / وتر'], ['کسینوس', 'cos α = مجاور / وتر'], ['تانژانت', 'tan α = مقابل / مجاور'], ['رابطهٔ اصلی', 'sin²α + cos²α = 1'], ['نسبت‌های مهم', 'sin 30° = 1/2 ,  cos 60° = 1/2 ,  tan 45° = 1'],
  ],
  'آمار و احتمال': [
    ['میانگین', 'x̄ = مجموع داده‌ها / تعداد'], ['میانه', 'عدد وسط داده‌های مرتب'], ['مد', 'پرتکرارترین داده'], ['دامنهٔ تغییرات', 'R = بزرگ‌ترین − کوچک‌ترین'], ['واریانس', 'σ² = Σ(x − x̄)² / n'], ['انحراف معیار', 'σ = √(σ²)'],
    ['احتمال', 'P(A) = حالت‌های مطلوب / کل حالت‌ها'], ['احتمال متمم', 'P(A′) = 1 − P(A)'], ['اجتماع', 'P(A ∪ B) = P(A) + P(B) − P(A ∩ B)'], ['مستقل', 'P(A ∩ B) = P(A) × P(B)'],
    ['جایگشت', 'n! = n × (n − 1) × … × 1'], ['ترکیب', 'C(n, r) = n! / (r!(n − r)!)'], ['ترتیب (r از n)', 'P(n, r) = n! / (n − r)!'], ['اصل ضرب', 'تعداد حالت‌ها = m × n'],
    ['مجموعه', 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B)'], ['زیرمجموعه‌ها', 'تعداد زیرمجموعه‌ها = 2ⁿ'],
  ],
  'فیزیک': [
    ['سرعت', 'v = d / t'], ['سرعت متوسط', 'v̄ = Δx / Δt'], ['شتاب', 'a = Δv / Δt'], ['حرکت با شتاب ثابت', 'v = v₀ + at'], ['جابه‌جایی', 'x = v₀t + ½at²'], ['مستقل از زمان', 'v² = v₀² + 2a·Δx'], ['سقوط آزاد', 'h = ½gt² ,  v = gt'],
    ['قانون دوم نیوتن', 'F = m × a'], ['وزن', 'W = m × g   (g ≈ 10 N/kg)'], ['نیروی اصطکاک', 'f = μ × N'], ['قانون گرانش', 'F = G m₁m₂ / r²'], ['فشار', 'P = F / A'], ['فشار مایع', 'P = ρ × g × h'], ['چگالی', 'ρ = m / V'], ['نیروی شناوری', 'F = ρ × V × g'],
    ['کار', 'W = F × d × cos θ'], ['توان', 'P = W / t'], ['انرژی جنبشی', 'Ek = ½ m v²'], ['انرژی پتانسیل', 'Ep = m g h'], ['پایستگی انرژی', 'Ek₁ + Ep₁ = Ek₂ + Ep₂'], ['بازده', 'η = (خروجی / ورودی) × 100'],
    ['گرما', 'Q = m c Δθ'], ['گرمای نهان', 'Q = m L'], ['بار الکتریکی', 'q = I × t'], ['قانون اهم', 'V = I × R'], ['توان الکتریکی', 'P = V × I'], ['انرژی الکتریکی', 'E = P × t'], ['مقاومت معادل سری', 'R = R₁ + R₂ + …'], ['مقاومت معادل موازی', '1/R = 1/R₁ + 1/R₂ + …'],
    ['تندی موج', 'v = λ × f'], ['بسامد و دوره', 'f = 1 / T'], ['قانون بازتاب', 'زاویهٔ تابش = زاویهٔ بازتاب'], ['عدسی', '1/f = 1/p + 1/q'],
  ],
  'شیمی': [
    ['عدد جرمی', 'A = Z + N'], ['اتم خنثی', 'الکترون = پروتون = Z'], ['مول', 'n = m / M'], ['تعداد ذره‌ها', 'N = n × 6.02×10²³'], ['غلظت مولار', 'M = n / V'], ['درصد جرمی', 'درصد = (جرم ماده / جرم محلول) × 100'], ['چگالی محلول', 'ρ = m / V'],
    ['pH', 'pH = −log[H⁺]'], ['اسید و باز', 'pH < 7 اسیدی ,  pH = 7 خنثی ,  pH > 7 بازی'], ['حجم مولی گاز', 'V = n × 22.4 L  (STP)'], ['بازده درصدی', 'بازده = (واقعی / نظری) × 100'], ['پایستگی جرم', 'مجموع جرم واکنش‌دهنده‌ها = مجموع جرم فراورده‌ها'],
    ['الکترون ظرفیت', 'تعداد الکترون لایهٔ آخر'], ['پیوند یونی', 'فلز + نافلز (انتقال الکترون)'], ['پیوند اشتراکی', 'نافلز + نافلز (اشتراک الکترون)'],
  ],
  'زیست': [
    ['فتوسنتز', '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂'], ['تنفس یاخته‌ای', 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + انرژی'], ['ژن به پروتئین', 'DNA → RNA → پروتئین'], ['تک‌صفتی در نسل دوم (F۲)', 'نسبت فنوتیپی ۳ به ۱'],
    ['جفت بازها', 'A با T  ،  C با G'], ['تعداد کروموزوم انسان', '۴۶ = ۲۳ جفت'], ['زنجیرهٔ غذایی', 'تولیدکننده ← مصرف‌کننده ← تجزیه‌کننده'], ['انتقال انرژی', 'در هر سطح غذایی حدود ۱۰٪ انرژی منتقل می‌شود'],
    ['ضربان قلب', 'برون‌ده قلبی = ضربان × حجم ضربه‌ای'], ['اکسیژن‌رسانی', 'هموگلوبین در گلبول قرمز اکسیژن را حمل می‌کند'],
  ],
};
function renderFormula(body){
  const tabs = Object.keys(FORMULAS2); let cur = PREF.get('ftab', tabs[0]); if (!FORMULAS2[cur]) cur = tabs[0]; let q = '';
  const paint = () => {
    const rows = FORMULAS2[cur].filter(([n, f]) => !q || n.includes(q) || f.toLowerCase().includes(q.toLowerCase()));
    body.innerHTML = `<div class="dl-row"><button type="button" id="fPdf" class="btn secondary"><span class="h-ic">${ic('download')}</span> دانلود فرمول‌نامه (PDF)</button></div><input id="fSearch" class="text-input" placeholder="جست‌وجوی فرمول (مثلاً شتاب، دلتا)" value="${esc(q)}" autocomplete="off">
      <div class="chip-row">${tabs.map(t => `<button type="button" class="chip ${t === cur ? 'on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>
      <div class="formula-list">${rows.length ? rows.map(([n, f]) => `<div class="formula-row"><span class="f-name">${n}</span>${/[\u0600-\u06FF]/.test(f) ? formatQText(f) : mathHTML(f)}</div>`).join('') : '<p class="muted-p">فرمولی پیدا نشد.</p>'}</div>`;
    body.querySelectorAll('.chip').forEach(c => c.onclick = () => { cur = c.dataset.t; PREF.set('ftab', cur); paint(); });
    const si = document.getElementById('fSearch'); si.oninput = () => { q = si.value.trim(); const pos = si.selectionStart; paint(); const n = document.getElementById('fSearch'); n.focus(); n.setSelectionRange(pos, pos); };
  };
  paint();
}

// ---------- periodic table: every element shows several properties ----------
const SUB_ORDER = [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 2], ['3d', 10], ['4p', 6], ['5s', 2], ['4d', 10], ['5p', 6], ['6s', 2], ['4f', 14], ['5d', 10], ['6p', 6], ['7s', 2], ['5f', 14], ['6d', 10], ['7p', 6]];
const SHELL_EX = { 24: [2, 8, 13, 1], 29: [2, 8, 18, 1], 41: [2, 8, 18, 12, 1], 42: [2, 8, 18, 13, 1], 44: [2, 8, 18, 15, 1], 45: [2, 8, 18, 16, 1], 46: [2, 8, 18, 18], 47: [2, 8, 18, 18, 1], 57: [2, 8, 18, 18, 9, 2], 58: [2, 8, 18, 19, 9, 2], 64: [2, 8, 18, 25, 9, 2], 78: [2, 8, 18, 32, 17, 1], 79: [2, 8, 18, 32, 18, 1], 89: [2, 8, 18, 32, 18, 9, 2], 90: [2, 8, 18, 32, 18, 10, 2], 91: [2, 8, 18, 32, 20, 9, 2], 92: [2, 8, 18, 32, 21, 9, 2], 93: [2, 8, 18, 32, 22, 9, 2], 96: [2, 8, 18, 32, 25, 9, 2], 103: [2, 8, 18, 32, 32, 8, 3] };
function shellsOf(z){ if (SHELL_EX[z]) return SHELL_EX[z]; let left = z; const sh = [0, 0, 0, 0, 0, 0, 0]; for (const [sub, cap] of SUB_ORDER) { if (left <= 0) break; const t = Math.min(cap, left); sh[+sub[0] - 1] += t; left -= t; } return sh.filter(x => x > 0); }
const EL_FACT = ['فراوان‌ترین عنصر جهان و سوخت ستاره‌ها؛ سبک‌ترین گاز.', 'گاز نجیب و بی‌اثر؛ برای بادکنک و خنک‌کردن دستگاه MRI.', 'سبک‌ترین فلز؛ در باتری‌های لیتیمی.', 'فلزی سبک و سخت؛ در آلیاژهای هوافضا (سمی است).', 'شبه‌فلز؛ در شیشهٔ مقاوم (پیرکس) و شوینده‌ها.', 'پایهٔ حیات؛ الماس و گرافیت هر دو کربن‌اند.', 'حدود ۷۸٪ هوا؛ در کودهای شیمیایی.', 'برای تنفس و سوختن لازم است؛ ۲۱٪ هوا.', 'واکنش‌پذیرترین نافلز؛ در خمیردندان.', 'گاز نجیب؛ در تابلوهای نئون نور سرخ می‌دهد.', 'فلزی نرم و بسیار واکنش‌پذیر؛ نمک خوراکی (NaCl).', 'فلز سبک؛ در کلروفیل برگ و شعلهٔ سفید درخشان.', 'فلز سبک و مقاوم؛ قوطی و بدنهٔ هواپیما.', 'شبه‌فلز؛ پایهٔ تراشه‌های رایانه و شیشه.', 'در DNA، استخوان و کود؛ در کبریت.', 'گوگرد زرد؛ برای تولید اسید سولفوریک و باروت.', 'گاز زرد-سبز؛ ضدعفونی آب و سفیدکننده.', 'گاز نجیب و بی‌اثر؛ در لامپ‌های رشته‌ای.', 'فلز واکنش‌پذیر؛ برای عصب و ماهیچه لازم است.', 'در استخوان، دندان و پوستهٔ تخم‌مرغ.',
  'فلزی نادر و سبک؛ در آلیاژهای ورزشی.', 'فلز سبک و بسیار مقاوم؛ ایمپلنت و هواپیما.', 'برای ساخت فولاد محکم.', 'براق و مقاوم؛ آبکاری کروم و فولاد ضدزنگ.', 'در فولاد و باتری‌های قلیایی.', 'فلز اصلی ساختمان و ماشین؛ در هموگلوبین خون.', 'مغناطیسی؛ رنگ آبی کبالت و باتری.', 'مقاوم؛ در سکه و فولاد ضدزنگ.', 'رسانای عالی برق؛ سیم و لوله.', 'برای گالوانیزه کردن آهن و باتری.', 'فلزی که در دست آب می‌شود (ذوب ۳۰°C).', 'نیمه‌رسانا؛ در فیبر نوری.', 'شبه‌فلزی سمی؛ در آلیاژها.', 'نافلز؛ در سلول‌های خورشیدی و برای بدن لازم.', 'تنها نافلز مایع؛ قهوه‌ای سرخ و بدبو.', 'گاز نجیب؛ در نورپردازی ویژه.', 'فلز قلیایی بسیار واکنش‌پذیر؛ ساعت اتمی.', 'در آتش‌بازی رنگ قرمز می‌دهد.', 'در LEDها و صفحه‌های رنگی.', 'مقاوم به خوردگی؛ پوشش میلهٔ راکتور.',
  'ابررسانا؛ در آهن‌ربای MRI.', 'مقاوم در گرما؛ در فولاد و آنزیم‌ها.', 'نخستین عنصر ساختگی؛ در تصویربرداری پزشکی.', 'فلز نجیب؛ پوشش اتصال‌های الکتریکی.', 'بسیار گران؛ کاتالیزور خودرو.', 'کاتالیزور؛ هیدروژن جذب می‌کند.', 'بهترین رسانای برق و گرما؛ جواهر و عکاسی.', 'در باتری نیکل-کادمیم (سمی).', 'در صفحه‌های لمسی و LCD.', 'برای حلبی و لحیم.', 'شبه‌فلز؛ در آلیاژها و ضدآتش.', 'شبه‌فلز؛ در سلول‌های خورشیدی.', 'بنفش و جامد؛ نمک ید برای غدهٔ تیروئید.', 'گاز نجیب سنگین؛ در لامپ‌های پرنور.', 'نرم‌ترین فلز قلیایی؛ ساعت‌های اتمی دقیق.', 'سنگین؛ در تصویربرداری اشعهٔ X از گوارش.',
  'اولین لانتانید؛ در لنز دوربین.', 'در فندک و مبدل کاتالیستی.', 'در شیشهٔ زرد-سبز و آهن‌ربا.', 'در قوی‌ترین آهن‌رباهای دائمی.', 'ساختگی و پرتوزا؛ باتری‌های هسته‌ای کوچک.', 'در آهن‌رباهای قوی.', 'در نور قرمز صفحه‌های رنگی.', 'در تصویربرداری MRI.', 'در لامپ‌های سبز و حافظه.', 'در آهن‌رباهای مقاوم به گرما.', 'قوی‌ترین خاصیت مغناطیسی طبیعی.', 'در فیبر نوری برای تقویت سیگنال.', 'کمیاب؛ در دستگاه‌های پرتونگاری.', 'در ساعت‌های اتمی و لیزر.', 'آخرین لانتانید؛ در PET scan.',
  'در میله‌های کنترل راکتور و تراشه.', 'مقاوم به خوردگی؛ خازن گوشی‌ها.', 'بالاترین نقطهٔ ذوب در فلزها؛ رشتهٔ لامپ.', 'بسیار مقاوم در گرما؛ موتور جت.', 'چگال‌ترین عنصر طبیعی.', 'مقاوم‌ترین فلز به خوردگی؛ شمع خودرو.', 'فلز نجیب و گران؛ جواهر و کاتالیزور.', 'فلز زرد و گران‌بها؛ زنگ نمی‌زند.', 'تنها فلز مایع در دمای اتاق؛ سمی.', 'سمی؛ در برخی شیشه‌ها و الکترونیک.', 'سنگین و سمی؛ باتری ماشین و محافظ اشعه.', 'کم‌سمیت‌ترین فلز سنگین؛ در داروهای معده.', 'بسیار پرتوزا؛ ماری کوری کشفش کرد.', 'نایاب‌ترین عنصر طبیعی؛ پرتوزا.', 'گاز نجیب پرتوزا؛ در زیرزمین‌ها جمع می‌شود.', 'بسیار ناپایدار و نایاب.', 'پرتوزا؛ ماری و پیر کوری کشفش کردند.',
  'آغاز اکتینیدها؛ پرتوزا.', 'پرتوزا؛ سوخت هسته‌ای احتمالی آینده.', 'پرتوزا و بسیار نایاب.', 'سوخت راکتورهای هسته‌ای.', 'اولین عنصر فراارانیمی؛ ساختگی.', 'ماده شکافت‌پذیر؛ در راکتور و بمب.', 'در آشکارساز دود خانگی.', 'ساختگی؛ نام از ماری و پیر کوری.', 'ساختگی؛ نام از برکلی آمریکا.', 'منبع قوی نوترون؛ ساختگی.', 'ساختگی؛ نام از انیشتین.', 'ساختگی؛ نام از فرمی.', 'ساختگی؛ نام از مندلیف.', 'ساختگی؛ نام از نوبل.', 'آخرین اکتینید؛ ساختگی.',
  'ابرسنگین و ساختگی؛ نام از رادرفورد.', 'ابرسنگین و ساختگی؛ نام از دوبنا (روسیه).', 'ابرسنگین؛ نام از سیبورگ.', 'ابرسنگین؛ نام از نیلس بور.', 'ابرسنگین؛ نام از هسن آلمان.', 'ابرسنگین؛ نام از لیزه مایتنر.', 'ابرسنگین؛ نام از دارمشتات آلمان.', 'ابرسنگین؛ نام از رونتگن (کاشف اشعهٔ X).', 'ابرسنگین؛ نام از کوپرنیک.', 'ساختگی؛ نخستین عنصر کشف‌شده در ژاپن.', 'ابرسنگین و ساختگی؛ فقط کسری از ثانیه پایدار است.', 'ابرسنگین؛ نام از مسکو.', 'ابرسنگین؛ نام از لیورمور آمریکا.', 'ابرسنگین؛ نام از ایالت تنسی.', 'آخرین عنصر جدول؛ نام از یوری اوگانسیان.'];
const GASES = new Set([1, 2, 7, 8, 9, 10, 17, 18, 36, 54, 86]), LIQUIDS = new Set([35, 80]);
function elState(z){ return GASES.has(z) ? 'گاز' : LIQUIDS.has(z) ? 'مایع' : (z >= 104 || z === 85 || z === 87) ? 'نامشخص' : 'جامد'; }
function elNature(z){ return (z === 43 || z === 61 || z >= 93) ? 'ساختگی (آزمایشگاهی)' : (z === 85 || z === 87 || (z >= 84 && z <= 92)) ? 'طبیعی ولی پرتوزا' : 'طبیعی'; }
function elValence(z, cat, col){ if (z === 2) return 2; if (['tm', 'lan', 'act', 'unk'].includes(cat)) return 'متغیر'; if (col <= 2) return col; if (col >= 13) return col - 10; return '—'; }
function renderTable(body){
  body.innerHTML = `<input id="elSearch" class="text-input" placeholder="جست‌وجو: نام فارسی، نماد یا عدد اتمی (یا ماوس را روی عنصر ببر)" autocomplete="off">
    <div id="elCard" class="el-card hidden"></div>
    <div class="pt-legend">${EL_CAT.map(c => `<span class="pt-key"><i style="background:${c[2]}"></i>${c[1]}</span>`).join('')}</div>
    <div class="pt-scroll"><div class="pt-grid" dir="ltr">${EL.map(e => { const [r, c] = elPos(e.z), cat = elCat(e.z); return `<button type="button" class="pt-el" data-z="${e.z}" style="grid-row:${r};grid-column:${c};--c:${cat[2]}"><small>${e.z}</small><b>${e.s}</b></button>`; }).join('')}</div></div>
    <div class="dl-row"><button type="button" id="ptPng" class="btn secondary"><span class="h-ic">${ic('download')}</span> دانلود تصویر جدول (PNG)</button></div>`;
  const show = z => {
    const e = EL.find(x => x.z === z), cat = elCat(z), [r, c] = elPos(z), card = document.getElementById('elCard'); card.classList.remove('hidden');
    const period = r > 7 ? (r === 8 ? 6 : 7) : r, sh = shellsOf(z);
    card.innerHTML = `<div class="el-big" style="--c:${cat[2]}"><small>${toFa(e.z)}</small><b dir="ltr">${e.s}</b></div>
      <div class="el-info"><h3>${e.n}</h3><p class="el-fact">${EL_FACT[z - 1] || ''}</p><div class="el-rows">
        <span>عدد اتمی (پروتون): <b>${toFa(e.z)}</b></span><span>جرم اتمی: <b>${fmtNum(e.m)}</b></span>
        <span>نوترون (تقریبی): <b>${toFa(Math.max(0, Math.round(e.m) - e.z))}</b></span><span>الکترون (اتم خنثی): <b>${toFa(e.z)}</b></span>
        <span>دسته: <b>${cat[1]}</b></span><span>حالت در دمای اتاق: <b>${elState(z)}</b></span>
        <span>دوره: <b>${toFa(period)}</b></span><span>گروه: <b>${(r <= 7 && cat[0] !== 'unk' || z <= 108) && r <= 7 ? toFa(c) : (cat[0] === 'lan' || cat[0] === 'act' ? 'ردهٔ f' : '—')}</b></span>
        <span>الکترون ظرفیت: <b>${toFa(elValence(z, cat[0], c))}</b></span><span>منشأ: <b>${elNature(z)}</b></span>
        <span class="full">لایه‌های الکترونی: <b dir="ltr">${sh.map(toFa).join('، ')}</b> ${z >= 104 ? '(پیش‌بینی‌شده)' : ''}</span></div></div>`;
    body.querySelectorAll('.pt-el').forEach(b => b.classList.toggle('sel', +b.dataset.z === z));
  };
  body.querySelectorAll('.pt-el').forEach(b => { b.onclick = () => show(+b.dataset.z); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') show(+b.dataset.z); }); b.addEventListener('focus', () => show(+b.dataset.z)); });
  document.getElementById('elSearch').addEventListener('input', ev => {
    const raw = ev.target.value.trim(), q = raw.toLowerCase(), qd = String(parseNum(q));
    body.querySelectorAll('.pt-el').forEach(b => { const e = EL.find(x => x.z === +b.dataset.z); b.classList.toggle('dim', !!q && !(e.n.includes(raw) || e.s.toLowerCase() === q || e.s.toLowerCase().startsWith(q) || String(e.z) === qd)); });
    const only = EL.filter(e => e.n.includes(raw) || e.s.toLowerCase() === q || String(e.z) === qd); if (q && only.length === 1) show(only[0].z);
  });
  show(26);
}

// =====================================================================
//  v9 — report v2 and wiring
// =====================================================================
const MODE_NAMES = { solo: 'سولو', practice: 'تمرین', 'exam-test': 'آزمون تستی', 'exam-desc': 'آزمون تشریحی', smart: 'مرور هوشمند', daily: 'چالش روزانه', duo: 'دو نفره' };
function reportData(){
  const p = getProg(), subs = {};
  Object.entries(p.sub || {}).forEach(([k, v]) => { const [g, s] = k.split('_'); if (reportGrade !== 'all' && g !== reportGrade) return; const o = (subs[s] = subs[s] || { c: 0, w: 0 }); o.c += v.c; o.w += v.w; });
  const skills = Object.values(p.skills || {}).filter(s => (reportGrade === 'all' || s.g === reportGrade) && s.t >= 3).map(s => ({ ...s, acc: s.c / s.t }));
  const weak = skills.filter(s => s.acc < 0.7).sort((a, b) => a.acc - b.acc).slice(0, 5);
  const strong = skills.filter(s => s.acc >= 0.85).sort((a, b) => b.acc - a.acc || b.t - a.t).slice(0, 3);
  const chapters = Object.values(p.ch || {}).filter(c => (reportGrade === 'all' || c.g === reportGrade) && c.t >= 3).map(c => { const d = descHist(c.g, c.sub, c.ch); return { ...c, acc: c.c / c.t, desc: d ? d.acc : null }; });
  const weakCh = chapters.filter(c => c.acc < 0.7 || (c.desc != null && c.desc < 0.5)).sort((a, b) => Math.min(a.acc, a.desc == null ? 1 : a.desc) - Math.min(b.acc, b.desc == null ? 1 : b.desc)).slice(0, 6);
  const modes = Object.entries(p.modes || {}).map(([k, v]) => ({ k, n: MODE_NAMES[k] || k, t: v.t, acc: v.t ? Math.round(v.c / v.t * 100) : 0 })).filter(x => x.t > 0).sort((a, b) => b.t - a.t);
  const dd = Object.values(p.desc || {}).filter(c => reportGrade === 'all' || c.g === reportGrade), dn = dd.reduce((a, b) => a + b.n, 0), ds = dd.reduce((a, b) => a + b.sum, 0);
  const days = []; for (let i = 13; i >= 0; i--) { const t = Date.now() - i * 86400000, k = ymd(t), d = (p.days || {})[k] || { c: 0, w: 0 }; days.push({ k, t, c: d.c, w: d.w }); }
  const sum = a => a.reduce((x, d) => ({ c: x.c + d.c, w: x.w + d.w }), { c: 0, w: 0 });
  const last7 = sum(days.slice(7)), prev7 = sum(days.slice(0, 7));
  const tc = Object.values(subs).reduce((x, s) => x + s.c, 0), tw = Object.values(subs).reduce((x, s) => x + s.w, 0);
  const acc = (tc + tw) ? Math.round(tc / (tc + tw) * 100) : 0, act = days.filter(d => d.c + d.w > 0).length;
  const tr = a => (a.c + a.w) >= 5 ? a.c / (a.c + a.w) : null, a7 = tr(last7), b7 = tr(prev7);
  let trend = 'هنوز برای مقایسهٔ هفته‌ها داده کافی نیست (حداقل ۵ پاسخ در هر هفته).';
  if (a7 != null && b7 != null) { const df = Math.round((a7 - b7) * 100); trend = df > 3 ? 'پیشرفت! درصد درستی این هفته ' + toFa(df) + ' واحد از هفتهٔ قبل بیشتر است.' : df < -3 ? 'این هفته ' + toFa(-df) + ' واحد پایین‌تر از هفتهٔ قبل بودی؛ با مرور هوشمند جبران کن.' : 'عملکردت نسبت به هفتهٔ قبل ثابت مانده.'; }
  const subList = Object.entries(subs).map(([s, v]) => ({ s, ...v, n: v.c + v.w, acc: Math.round(v.c / Math.max(1, v.c + v.w) * 100) })).sort((a, b) => b.n - a.n);
  const worstSub = subList.filter(x => x.n >= 5).sort((a, b) => a.acc - b.acc)[0];
  const sess = (p.sess || []).filter(s => reportGrade === 'all' || s.g === reportGrade).slice(-10);
  const tips = [];
  if (!subList.length) tips.push('هنوز داده‌ای ثبت نشده؛ چند دور بازی کن تا تحلیل ساخته شود.');
  else {
    if (worstSub && worstSub.acc < 75) tips.push('ضعیف‌ترین درس: «' + subjName(worstSub.s) + '» با ' + toFa(worstSub.acc) + '٪ درستی. اولویت اول تمرینت باید همین باشد.');
    if (weakCh[0]) { const c = weakCh[0]; tips.push('مبحث «' + c.ch + '» (' + subjName(c.sub) + ' پایهٔ ' + toFa(c.g) + ') بیشترین کمک را لازم دارد: ' + toFa(Math.round(c.acc * 100)) + '٪ در تست' + (c.desc != null ? ' و ' + toFa(Math.round(c.desc * 100)) + '٪ در تشریحی' : '') + '.'); }
    const tm = modes.find(m => m.k === 'exam-test'), sm = modes.find(m => m.k === 'smart');
    if (tm && sm && sm.acc + 8 < tm.acc) tips.push('در مرور هوشمند (' + toFa(sm.acc) + '٪) ضعیف‌تر از آزمون تستی (' + toFa(tm.acc) + '٪) هستی؛ یعنی غلط‌های قبلی هنوز جا نیفتاده‌اند — توضیح سوال‌ها را بخوان.');
    if (dn >= 3 && ds / dn < 0.5) tips.push('میانگین نمرهٔ تشریحی‌ات ' + toFa(Math.round(ds / dn * 100)) + '٪ است؛ مفاهیم را با کلمات خودت و با کلیدواژه‌های کتاب بنویس.');
    if (sess.length >= 4) { const f = sess.slice(0, Math.floor(sess.length / 2)), l = sess.slice(Math.floor(sess.length / 2)), av = a => a.reduce((x, y) => x + y.pct, 0) / a.length; const df = Math.round(av(l) - av(f)); tips.push(df > 4 ? 'در ' + toFa(sess.length) + ' دور اخیر روند صعودی داری (+' + toFa(df) + ' واحد)؛ ادامه بده.' : df < -4 ? 'روند ' + toFa(sess.length) + ' دور اخیرت نزولی است (' + toFa(df) + ')؛ کمی استراحت یا مرور مفهوم کمک می‌کند.' : 'روند ' + toFa(sess.length) + ' دور اخیرت ثابت است؛ با آزمون سخت‌تر می‌توانی پله بالا بروی.'); }
    if (act < 4) tips.push('در ۱۴ روز گذشته فقط ' + toFa(act) + ' روز بازی کرده‌ای. تمرین کوتاهِ منظم بهتر از یک روز طولانی است.');
    else tips.push('در ' + toFa(act) + ' روز از ۱۴ روز گذشته بازی کرده‌ای؛ تداوم عالی است.');
  }
  // 7-day plan from the weakest places
  const targets = weakCh.map(c => ({ t: c.ch, s: subjName(c.sub) })).concat(weak.map(w => ({ t: w.skill, s: subjName(w.sub) }))).slice(0, 5), plan = [];
  for (let i = 1; i <= 7; i++) {
    if (i === 4) plan.push('آزمون تستی کامل از همهٔ فصل‌های یک درس (با زمان)');
    else if (i === 7) plan.push('مرور آزاد: گزارش را دوباره ببین و PDF غلط‌ها را بخوان');
    else if (targets.length) { const t = targets[(i - 1) % targets.length]; plan.push('«' + t.t + '» (' + t.s + '): خواندن توضیح‌ها + یک دور مرور هوشمند'); }
    else plan.push('یک دور سولو از درس دلخواه + یک چالش تشریحی');
  }
  return { subs: subList, weak, strong, weakCh, modes, descAvg: dn ? Math.round(ds / dn * 100) : null, descN: dn, days, acc, total: tc + tw, tc, tw, trend, tips, act, plan, sess };
}
function openReport(){ document.getElementById('reportModal')?.classList.remove('hidden'); renderReport(); }
function renderReport(){
  const body = document.getElementById('reportBody'); if (!body) return;
  const d = reportData(), maxDay = Math.max(5, ...d.days.map(x => x.c + x.w)), rk = RANKS[rankIndex()];
  const bars = d.days.map((x, i) => { const hc = Math.round(x.c / maxDay * 90), hw = Math.round(x.w / maxDay * 90), dd = new Date(x.t), jd = g2j(dd.getFullYear(), dd.getMonth() + 1, dd.getDate())[2]; return `<g><rect x="${i * 22 + 6}" y="${100 - hc - hw}" width="14" height="${hw}" rx="3" fill="#ef4444"/><rect x="${i * 22 + 6}" y="${100 - hc}" width="14" height="${hc}" rx="3" fill="#22c55e"/><text x="${i * 22 + 13}" y="114" text-anchor="middle" font-size="8" fill="currentColor">${toFa(jd)}</text></g>`; }).join('');
  const sp = d.sess.map((s, i) => `${(i / Math.max(1, d.sess.length - 1)) * 300 + 8},${54 - s.pct * 0.5}`).join(' ');
  body.innerHTML = `
    <div class="chip-row" id="repGrades">${[['all', 'همه پایه‌ها'], ['7', 'هفتم'], ['8', 'هشتم'], ['9', 'نهم']].map(([v, l]) => `<button type="button" class="chip ${reportGrade === v ? 'on' : ''}" data-g="${v}">${l}</button>`).join('')}</div>
    <div class="kpis"><div class="kpi"><b>${toFa(d.total)}</b><small>پاسخ</small></div><div class="kpi"><b>${toFa(d.acc)}٪</b><small>درستی</small></div><div class="kpi"><b>${toFa(streakNow())}</b><small>استریک</small></div><div class="kpi"><b>${rk[1]}</b><small>${rk[0]}</small></div></div>
    <h4>۱۴ روز اخیر <span class="legend"><i style="background:#22c55e"></i>درست <i style="background:#ef4444"></i>غلط</span></h4>
    <div class="rep-chart"><svg viewBox="0 0 316 120" dir="ltr">${bars}</svg></div>
    ${d.sess.length >= 3 ? `<h4>روند نمرهٔ آخرین ${toFa(d.sess.length)} دور</h4><div class="rep-chart"><svg viewBox="0 0 316 64" dir="ltr"><polyline points="${sp}" fill="none" stroke="var(--mode-accent)" stroke-width="2.5" stroke-linejoin="round"/>${d.sess.map((s, i) => `<circle cx="${(i / Math.max(1, d.sess.length - 1)) * 300 + 8}" cy="${54 - s.pct * 0.5}" r="3" fill="var(--mode-accent)"/>`).join('')}</svg></div>` : ''}
    <h4>عملکرد در هر درس</h4>
    <div class="subj-bars">${d.subs.length ? d.subs.map(x => `<div class="sb"><span>${subjName(x.s)}</span><div class="sb-bar"><i style="width:${x.acc}%;background:${x.acc >= 80 ? '#22c55e' : x.acc >= 60 ? '#f59e0b' : '#ef4444'}"></i></div><b>${toFa(x.acc)}٪</b><small>${toFa(x.n)}</small></div>`).join('') : '<p class="muted-p">هنوز داده‌ای نیست.</p>'}</div>
    ${d.modes.length ? `<h4>بر اساس نوع بازی</h4><div class="subj-bars">${d.modes.map(x => `<div class="sb"><span>${x.n}</span><div class="sb-bar"><i style="width:${x.acc}%;background:${x.acc >= 80 ? '#22c55e' : x.acc >= 60 ? '#f59e0b' : '#ef4444'}"></i></div><b>${toFa(x.acc)}٪</b><small>${toFa(x.t)}</small></div>`).join('')}${d.descAvg != null ? `<div class="sb"><span>تشریحی (نمره)</span><div class="sb-bar"><i style="width:${d.descAvg}%;background:${d.descAvg >= 70 ? '#22c55e' : d.descAvg >= 45 ? '#f59e0b' : '#ef4444'}"></i></div><b>${toFa(d.descAvg)}٪</b><small>${toFa(d.descN)}</small></div>` : ''}</div>` : ''}
    ${d.weakCh.length ? `<h4>فصل‌هایی که باید تقویت شوند</h4><div class="skill-lines">${d.weakCh.map(c => `<div><span>${esc(c.ch)} <small>(${subjName(c.sub)}، پایهٔ ${toFa(c.g)})</small></span><b class="bad">${toFa(Math.round(c.acc * 100))}٪${c.desc != null ? ' · تشریحی ' + toFa(Math.round(c.desc * 100)) + '٪' : ''}</b></div>`).join('')}</div>` : ''}
    ${d.weak.length ? `<h4>مهارت‌های ضعیف</h4><div class="skill-lines">${d.weak.map(s => `<div><span>${esc(s.skill)} <small>(${subjName(s.sub)}، پایهٔ ${toFa(s.g)})</small></span><b class="bad">${toFa(Math.round(s.acc * 100))}٪</b></div>`).join('')}</div>` : ''}
    ${d.strong.length ? `<h4>نقاط قوت</h4><div class="skill-lines">${d.strong.map(s => `<div><span>${esc(s.skill)} <small>(${subjName(s.sub)}، پایهٔ ${toFa(s.g)})</small></span><b class="good">${toFa(Math.round(s.acc * 100))}٪</b></div>`).join('')}</div>` : ''}
    <h4>تحلیل و پیشنهاد</h4><div class="tips"><p>${d.trend}</p>${d.tips.map(t => `<p>${esc(t)}</p>`).join('')}</div>
    <h4>برنامهٔ پیشنهادی ۷ روز آینده</h4><div class="plan">${d.plan.map((t, i) => `<div><b>روز ${toFa(i + 1)}</b><span>${esc(t)}</span></div>`).join('')}</div>
    <button type="button" id="repPdf" class="btn primary full"><span class="h-ic">${ic('download')}</span> دانلود گزارش به‌صورت PDF</button>`;
  body.querySelectorAll('#repGrades .chip').forEach(c => c.onclick = () => { reportGrade = c.dataset.g; renderReport(); });
  document.getElementById('repPdf').onclick = async ev => {
    const b = ev.currentTarget; b.disabled = true;
    try { const blob = await buildReportPdf(d); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'HelliQ-report-' + stampEn(Date.now()) + '.pdf'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); notify(ic('file'), 'گزارش آماده شد', 'PDF گزارش پیشرفت دانلود شد.', 'pdf'); taskEvent('pdf'); }
    catch (e) { console.error(e); showToast('ساخت PDF ناموفق بود'); }
    b.disabled = false;
  };
}
async function buildReportPdf(d){
  try { await Promise.race([Promise.all([document.fonts.load('700 30px Vazirmatn', 'سلام ۱۲۳'), document.fonts.load('400 30px Vazirmatn', 'سلام ۱۲۳')]), new Promise(r => setTimeout(r, 3500))]); } catch (e) {}
  const pages = []; let cv, c, y; const R = PDF_W - PDF_M, W = PDF_W - 2 * PDF_M;
  const np = first => {
    cv = document.createElement('canvas'); cv.width = PDF_W; cv.height = PDF_H; c = cv.getContext('2d'); c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; c.fillRect(0, 0, PDF_W, PDF_H); pages.push(cv);
    if (first) { const g = c.createLinearGradient(0, 0, PDF_W, 0); g.addColorStop(0, '#7c5cfc'); g.addColorStop(1, '#22c55e'); c.fillStyle = g; c.fillRect(0, 0, PDF_W, 230); c.fillStyle = '#fff'; c.font = '800 72px ' + PDF_FONT; c.fillText('⚡ HelliQ', R, 105); c.font = '600 38px ' + PDF_FONT; c.fillText('گزارش پیشرفت یادگیری', R, 170); c.textAlign = 'left'; c.font = '600 30px ' + PDF_FONT; c.fillText(RLM + jalaliLong(Date.now()), PDF_M, 105); c.fillText(RLM + (reportGrade === 'all' ? 'همهٔ پایه‌ها' : 'پایهٔ ' + toFa(reportGrade)), PDF_M, 160); c.textAlign = 'right'; y = 290; }
    else { c.fillStyle = '#7c5cfc'; c.font = '700 28px ' + PDF_FONT; c.fillText('HelliQ — گزارش پیشرفت', R, 82); c.fillStyle = '#e5e1fb'; c.fillRect(PDF_M, 104, W, 3); y = 150; }
  };
  const need = h => { if (y + h > PDF_H - 110) np(false); };
  const head = t => { need(90); c.fillStyle = '#1b1b3a'; c.font = '800 34px ' + PDF_FONT; c.fillText(t, R, y + 34); y += 56; };
  np(true);
  const rk = RANKS[rankIndex()], kp = [['پاسخ', toFa(d.total)], ['درستی', toFa(d.acc) + '٪'], ['استریک', toFa(streakNow())], ['سطح', rk[0]]], kw = (W - 60) / 4;
  kp.forEach((k, i) => { const x = R - (i + 1) * kw - i * 20; c.fillStyle = '#f7f5ff'; pdfRound(c, x, y, kw, 120, 22); c.fill(); c.strokeStyle = '#ddd6fe'; c.lineWidth = 2; c.stroke(); c.textAlign = 'center'; c.fillStyle = '#1b1b3a'; c.font = '800 44px ' + PDF_FONT; c.fillText(k[1], x + kw / 2, y + 62); c.fillStyle = '#7c5cfc'; c.font = '600 24px ' + PDF_FONT; c.fillText(k[0], x + kw / 2, y + 100); });
  c.textAlign = 'right'; y += 170;
  head('۱۴ روز اخیر'); const max = Math.max(5, ...d.days.map(x => x.c + x.w)), bw = W / 14;
  d.days.forEach((x, i) => { const bx = PDF_M + i * bw + 8, hc = x.c / max * 150, hw = x.w / max * 150; c.fillStyle = '#ef4444'; pdfRound(c, bx, y + 160 - hc - hw, bw - 16, Math.max(0, hw), 6); c.fill(); c.fillStyle = '#22c55e'; pdfRound(c, bx, y + 160 - hc, bw - 16, Math.max(0, hc), 6); c.fill(); const dd = new Date(x.t); c.fillStyle = '#64748b'; c.font = '400 20px ' + PDF_FONT; c.textAlign = 'center'; c.fillText(toFa(g2j(dd.getFullYear(), dd.getMonth() + 1, dd.getDate())[2]), bx + (bw - 16) / 2, y + 186); });
  c.textAlign = 'right'; y += 220;
  const bar = (label, acc, right) => { need(56); const col = acc >= 80 ? '#22c55e' : acc >= 60 ? '#f59e0b' : '#ef4444'; c.fillStyle = '#334155'; c.font = '600 27px ' + PDF_FONT; c.fillText(label, R, y + 36); c.fillStyle = '#eceafc'; pdfRound(c, PDF_M + 200, y + 16, W - 560, 24, 12); c.fill(); c.fillStyle = col; pdfRound(c, PDF_M + 200, y + 16, Math.max(18, (W - 560) * acc / 100), 24, 12); c.fill(); c.fillStyle = '#1b1b3a'; c.textAlign = 'left'; c.font = '700 25px ' + PDF_FONT; c.fillText(RLM + toFa(acc) + '٪  ' + (right || ''), PDF_M, y + 38); c.textAlign = 'right'; y += 54; };
  head('عملکرد در هر درس'); if (d.subs.length) d.subs.slice(0, 7).forEach(x => bar(subjName(x.s), x.acc, '(' + toFa(x.n) + ')')); else { c.fillStyle = '#64748b'; c.font = '400 27px ' + PDF_FONT; c.fillText('هنوز داده‌ای ثبت نشده.', R, y + 30); y += 50; }
  if (d.modes.length) { y += 14; head('بر اساس نوع بازی'); d.modes.forEach(m => bar(m.n, m.acc, '(' + toFa(m.t) + ')')); if (d.descAvg != null) bar('تشریحی (نمره)', d.descAvg, '(' + toFa(d.descN) + ')'); }
  const list = (title, rows, col) => { if (!rows.length) return; y += 14; head(title); rows.forEach(r => { need(50); c.fillStyle = '#334155'; c.font = '500 26px ' + PDF_FONT; c.fillText(r[0], R, y + 34); c.fillStyle = col; c.font = '800 26px ' + PDF_FONT; c.textAlign = 'left'; c.fillText(RLM + r[1], PDF_M, y + 34); c.textAlign = 'right'; y += 46; }); };
  list('فصل‌هایی که باید تقویت شوند', d.weakCh.map(x => [x.ch + ' — ' + subjName(x.sub) + '، پایهٔ ' + toFa(x.g), toFa(Math.round(x.acc * 100)) + '٪' + (x.desc != null ? ' · تشریحی ' + toFa(Math.round(x.desc * 100)) + '٪' : '')]), '#ef4444');
  list('مهارت‌های ضعیف', d.weak.map(x => [x.skill + ' — ' + subjName(x.sub) + '، پایهٔ ' + toFa(x.g), toFa(Math.round(x.acc * 100)) + '٪']), '#ef4444');
  list('نقاط قوت', d.strong.map(x => [x.skill + ' — ' + subjName(x.sub) + '، پایهٔ ' + toFa(x.g), toFa(Math.round(x.acc * 100)) + '٪']), '#16a34a');
  y += 14; head('تحلیل و پیشنهاد');
  [d.trend, ...d.tips].forEach(t => { c.fillStyle = '#334155'; const ls = pdfWrap(c, t, '400 26px ' + PDF_FONT, W - 20); need(ls.length * 40 + 10); c.font = '400 26px ' + PDF_FONT; ls.forEach(l => { y += 40; pdfDrawLine(c, l, R, y); }); y += 12; });
  y += 10; head('برنامهٔ پیشنهادی ۷ روز آینده');
  d.plan.forEach((t, i) => { const ls = pdfWrap(c, t, '400 26px ' + PDF_FONT, W - 190); need(ls.length * 40 + 24); c.fillStyle = '#7c5cfc'; c.font = '800 26px ' + PDF_FONT; c.fillText('روز ' + toFa(i + 1), R, y + 38); c.fillStyle = '#334155'; c.font = '400 26px ' + PDF_FONT; ls.forEach((l, k) => pdfDrawLine(c, l, R - 170, y + 38 + k * 40)); y += ls.length * 40 + 14; });
  pages.forEach((p, i) => { const g = p.getContext('2d'); g.direction = 'rtl'; g.fillStyle = '#94a3b8'; g.font = '400 24px ' + PDF_FONT; g.textAlign = 'center'; g.fillText(RLM + 'صفحهٔ ' + toFa(i + 1) + ' از ' + toFa(pages.length), PDF_W / 2, PDF_H - 50); });
  const jpegs = pages.map(p => { const b64 = p.toDataURL('image/jpeg', 0.92).split(',')[1], bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return { data: arr, w: p.width, h: p.height }; });
  return makePdf(jpegs);
}

// ---------- wiring ----------
function initFeatures2(){
  const $id = id => document.getElementById(id);
  const examAvail = () => examKindIsDesc() ? descPool().length : (isExam() ? getPool().length : 40);
  state.examKind = state.examKind || 'test'; state.smartCount = state.smartCount || 10;
  if ($id('examStepper')) examStep = makeStepper($id('examStepper'), { min: () => 1, max: () => Math.max(1, Math.min(40, examAvail())), onChange: n => { state.examCount = n; } });
  if ($id('smartStepper')) smartStep = makeStepper($id('smartStepper'), { min: () => smartPool().length ? 1 : 0, max: () => smartPool().length, onChange: n => { state.smartCount = n; } });
  if (examStep) $id('examCountInput').value = toFa(15);
  if (smartStep) $id('smartCountInput').value = toFa(10);
  if ($id('smartStepper')) ['input', 'click'].forEach(ev => $id('smartStepper').addEventListener(ev, e => { if (e.isTrusted) state.smartTouched = true; }));
  document.querySelectorAll('#examKind .seg-btn').forEach(b => b.addEventListener('click', () => { state.examKind = b.dataset.kind; document.querySelectorAll('#examKind .seg-btn').forEach(x => x.classList.toggle('on', x === b)); refreshCounts(); }));
  ['.exam-type', '.chapter-chip', '.sub-btn', '.mode-btn'].forEach(sel => document.addEventListener('click', e => { if (e.target.closest(sel)) setTimeout(() => { syncModeUI(); refreshCounts(); }, 20); }));
  document.querySelectorAll('.sub-btn').forEach(b => b.addEventListener('click', () => { const lv = $id('optLives'); if (lv) lv.checked = b.dataset.sub !== 'exam'; }));
  // desc exam
  $id('descNext')?.addEventListener('click', () => submitDesc(false));
  $id('descSkip')?.addEventListener('click', () => { document.getElementById('descInput').value = ''; DX.skipFree = true; const q = DX.items[DX.i]; clearInterval(DX.timer); DX.ans[DX.i] = ''; DX.score[DX.i] = 0; recordDesc(q, 0); DX.i++; renderDescQ(); });
  $id('descExit')?.addEventListener('click', exitDesc);
  $id('descInput')?.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submitDesc(false); } });
  $id('descAgain')?.addEventListener('click', () => { showScreen('setupScreen'); });
  $id('descHome')?.addEventListener('click', () => { showScreen('setupScreen'); });
  const descPdf = async (open) => { const items = descDataItems(); if (!items.length) return; const pct = Math.round(items.reduce((a, b) => a + b.score, 0) / items.length * 100); const rec = savePdfRecord(items, 'exam-desc', { subject: items[0].subject, grade: items[0].grade, type: DX.type, pct }); if (open) await openPdfRecord(rec); else { await downloadPdf(rec); notify(ic('file'), 'پاسخ‌نامه آماده شد', 'در «PDFهای من» هم می‌ماند.', 'pdf'); } };
  $id('descPdf')?.addEventListener('click', async ev => { const b = ev.currentTarget; b.disabled = true; try { await descPdf(false); } catch (e) { console.error(e); showToast('ساخت PDF ناموفق بود'); } b.disabled = false; });
  $id('descPdfOpen')?.addEventListener('click', async ev => { const b = ev.currentTarget; b.disabled = true; try { await descPdf(true); } catch (e) { console.error(e); } b.disabled = false; });
  // test exam pdf (from the normal result screen)
  const examItems = () => (state.roundLog || []).map(x => ({ q: x.q.q, options: x.q.options, correct: x.q.correct, explain: x.q.explain, chapter: x.q.chapter, skill: x.q.skill, difficulty: x.q.difficulty, tags: [state.examType].filter(Boolean), subject: x.q.subject, grade: x.q.grade }));
  const examPdf = async open => { const items = examItems(); if (!items.length) return; const rec = savePdfRecord(items, 'exam-test', { subject: state.subject, grade: state.grade, type: state.examType }); if (open) await openPdfRecord(rec); else { await downloadPdf(rec); notify(ic('file'), 'PDF آزمون آماده شد', 'همهٔ سوال‌ها با گزینه‌ها و توضیح در «PDFهای من» هم می‌ماند.', 'pdf'); } };
  $id('examPdfBtn')?.addEventListener('click', async ev => { const b = ev.currentTarget; b.disabled = true; try { await examPdf(false); } catch (e) { console.error(e); showToast('ساخت PDF ناموفق بود'); } b.disabled = false; });
  $id('examPdfOpen')?.addEventListener('click', async ev => { const b = ev.currentTarget; b.disabled = true; try { await examPdf(true); } catch (e) { console.error(e); } b.disabled = false; });
  // rank
  $id('rankStat')?.addEventListener('click', openRank); $id('closeRank')?.addEventListener('click', () => $id('rankModal').classList.add('hidden'));
  // tools hub
  $id('toolsBtn')?.addEventListener('click', () => { $id('moreSheet')?.classList.add('hidden'); $id('moreBackdrop')?.classList.add('hidden'); $id('toolsHub')?.classList.remove('hidden'); });
  $id('closeHub')?.addEventListener('click', () => $id('toolsHub').classList.add('hidden'));
  $id('toolsHub')?.addEventListener('click', e => { if (e.target === $id('toolsHub') || e.target.closest('.hub-tile')) $id('toolsHub').classList.add('hidden'); });
  $id('calcBtn')?.addEventListener('click', () => taskEvent('tool', { id: 'calc' }));
  // backgrounds
  const bp = $id('bgPick');
  if (bp) { const paint = () => { bp.innerHTML = BG_STYLES.map(([k, l]) => `<button type="button" class="bg-opt bg-${k} ${bgStyle() === k ? 'on' : ''}" data-k="${k}"><i></i><span>${l}</span></button>`).join(''); bp.querySelectorAll('.bg-opt').forEach(b => b.onclick = () => { PREF.set('bgstyle', b.dataset.k); bgTheme(state.subject); bgToggle(); paint(); }); }; paint(); }
  applySkin();
  // decay / rank
  rankDecayCheck(); rankWatch(); updateSmartHint(); refreshCounts();
}

// =====================================================================
//  v10 — evaluation card for every mode, skin selection state
// =====================================================================
function applySkin(){
  const app = document.getElementById('app'); if (app) app.setAttribute('data-skin', state.skin);
  localStorage.setItem('helliq_skin', state.skin);
  document.querySelectorAll('.skin-btn').forEach(b => b.classList.toggle('sel', b.dataset.skin === state.skin));
  try { if (typeof bgTheme === 'function') bgTheme(state.subject); } catch (e) {}
}
function modeLabelFor(m){ return { solo: 'سولو', practice: 'تمرین', 'exam-test': 'امتحان تستی', smart: 'مرور هوشمند', daily: 'چالش روزانه', duo: 'دو نفره' }[m] || 'دور بازی'; }
function sparkSvg(vals){
  if (vals.length < 2) return '';
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 200 + 6},${34 - v * 0.3}`).join(' ');
  return `<svg viewBox="0 0 212 40" class="spark" dir="ltr"><polyline points="${pts}" fill="none" stroke="var(--mode-accent)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>${vals.map((v, i) => `<circle cx="${(i / (vals.length - 1)) * 200 + 6}" cy="${34 - v * 0.3}" r="3" fill="var(--mode-accent)"/>`).join('')}</svg>`;
}
function buildSummaryCard(){
  const el = document.getElementById('summaryCard'); if (!el) return;
  const log = (state.roundLog || []).slice(), total = log.length;
  if (!total) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  const mode = curMode(), subName = (SUBJECT_LABELS[state.subject] || state.subject).replace(/^[^\u0600-\u06FFA-Za-z]+/, ''), grade = GRADE_LABELS[state.grade] || state.grade;
  const ok = log.filter(x => x.ok).length, bad = total - ok, pct = Math.round(ok / total * 100);
  // history BEFORE this round (same subject + grade; daily compared with daily)
  const p0 = getProg(), hist = (p0.sess || []).filter(s => s.sub === state.subject && s.g === state.grade && (mode === 'daily' ? s.m === 'daily' : s.m !== 'daily')).slice(-6);
  saveSession(pct);
  const avg = hist.length >= 2 ? Math.round(hist.reduce((a, b) => a + b.pct, 0) / hist.length) : null;
  const byCh = {};
  log.forEach(x => { const k = x.q.chapter || '—'; const o = (byCh[k] = byCh[k] || { ch: k, c: 0, t: 0, skills: {}, wrong: [], q: x.q }); o.t++; if (x.ok) o.c++; else { o.wrong.push(x.q); o.skills[x.q.skill || '—'] = (o.skills[x.q.skill || '—'] || 0) + 1; } });
  const rows = Object.values(byCh).sort((a, b) => (a.c / a.t) - (b.c / b.t)), weak = rows.filter(r => r.c < r.t), strong = rows.filter(r => r.c === r.t);
  const left = {}; state.wrongLog.forEach(w => { const k = w.chapter || '—'; left[k] = (left[k] || 0) + 1; });
  const tone = pct >= 85 ? 'good' : pct >= 55 ? 'mid' : 'bad';
  let html = `<div class="ev-head"><div class="ev-ring ${tone}" style="--p:${pct}"><b>${toFa(pct)}٪</b></div>
    <div class="ev-title"><b>کارت ارزیابی</b><span class="ev-mode">${modeLabelFor(mode)}${mode === 'exam-test' ? ' — ' + esc(state.examType || 'عادی') : ''}</span><small>${esc(subName)} — پایهٔ ${esc(grade)}</small>
    <div class="ev-chips"><span class="vc full">${toFa(ok)} درست</span><span class="vc weak">${toFa(bad)} غلط</span></div></div></div>`;
  // headline + mode-specific insight
  let head = pct >= 85 ? '🌟 عالی بود؛ این مبحث‌ها را خوب بلدی.' : pct >= 55 ? '💪 خوب بود، ولی چند نقطهٔ ضعف مشخص هست.' : '📚 این بار سخت بود؛ بیا دقیق ببینیم دقیقاً کجا گیر کردی.';
  const notes = [];
  if (avg != null) notes.push('میانگین ' + toFa(hist.length) + ' دور قبلی‌ات در همین درس ' + toFa(avg) + '٪ بود؛ این دور ' + (pct > avg + 4 ? 'بهتر ' + toFa(pct - avg) + ' واحد بالاتر' : pct < avg - 4 ? 'ضعیف‌تر ' + toFa(avg - pct) + ' واحد پایین‌تر' : 'تقریباً هم‌سطح') + ' است.');
  if (mode === 'daily') notes.push('چالش روزانه فقط سوال‌های متوسط و سخت دارد، پس ' + (pct >= 66 ? 'نتیجهٔ تو واقعاً قابل‌قبول است.' : 'ضعف‌های امروز نشان می‌دهد کدام بخش‌ها را برای سوال‌های سخت‌تر آماده کنی.') + ' فردا چالش جدید می‌آید.');
  if (mode === 'exam-test') notes.push('در آزمون «' + (state.examType || 'عادی') + '» ' + (state.examType === 'سمپاد' ? 'دقت و استدلال مهم‌تر از حفظ است؛ ' : state.examType === 'خرداد' ? 'همهٔ فصل‌ها کنار هم سنجیده می‌شوند؛ ' : '') + (pct >= 80 ? 'نمرهٔ خوبی گرفتی.' : 'نمره‌ات ' + toFa(pct) + ' شد و می‌توانی با PDF آزمون و مرور هوشمند ضعف‌ها را جبران کنی.'));
  if (mode === 'smart') { const m = state.smartMastered || 0; const rest = smartPool().length; notes.push((m ? toFa(m) + ' مورد را یاد گرفتی و از لیست غلط‌ها حذف شد' : 'هنوز موردی دو بار پشت‌سرهم درست نشد') + '؛ ' + toFa(rest) + ' سوال غلط از این درس و پایه باقی مانده است.'); }
  if (mode === 'solo' && state.useLives && state.lives <= 0) notes.push('جان‌هایت تمام شد؛ با تمرین حالت عادی یا مرور هوشمند بدون استرس تمرین کن.');
  html += `<p class="ev-line">${head}</p>` + (notes.length ? '<ul class="ev-notes">' + notes.map(n => '<li>' + n + '</li>').join('') + '</ul>' : '');
  const trend = hist.map(h => h.pct).concat([pct]).slice(-7);
  if (trend.length >= 3) html += `<div class="ev-trend"><small>روند نمره‌های اخیر در این درس</small>${sparkSvg(trend)}</div>`;
  if (weak.length) {
    html += '<div class="ev-sec">🎯 دقیقاً گیر کجاست؟</div>';
    weak.slice(0, 4).forEach(r => {
      const h = chapterHist(r.q), dh = descHist(r.q.grade, r.q.subject, r.ch), n2 = [];
      if (h && h.t >= 4 && h.acc < 0.6) n2.push('در کل فقط ' + toFa(Math.round(h.acc * 100)) + '٪ سوال‌های این فصل را درست زده‌ای (' + toFa(h.t) + ' سوال) ← ضعف تکراری است، نه اتفاقی');
      else if (h && h.t >= 4 && h.acc >= 0.8) n2.push('معمولاً این فصل را خوب می‌زنی (' + toFa(Math.round(h.acc * 100)) + '٪)؛ این بار احتمالاً بی‌دقتی بوده');
      if (dh && dh.acc < 0.5) n2.push('در تمرین تشریحی هم میانگین نمره‌ات ' + toFa(Math.round(dh.acc * 100)) + '٪ است');
      if (left[r.ch] && mode !== 'smart') n2.push(toFa(left[r.ch]) + ' سوال از همین فصل در «مرور هوشمند» منتظر توست');
      const w0 = r.wrong[0];
      html += `<div class="ev-item"><b>${esc(r.ch)}</b><span class="ev-sc">${toFa(r.c)} از ${toFa(r.t)}</span>
        <div class="ev-sk">مهارت‌های غلط: ${Object.keys(r.skills).map(esc).join('، ')}</div>${n2.length ? '<ul>' + n2.map(n => '<li>' + n + '</li>').join('') + '</ul>' : ''}
        ${w0 ? '<div class="ev-tip">💡 نکته: ' + formatQText(w0.explain || '') + '</div>' : ''}</div>`;
    });
    const top = weak[0], steps = ['«' + esc(top.ch) + '» را از کتاب بخوان و مثال‌های حل‌شده را دوباره حل کن', 'توضیح سوال‌های غلط این دور را بخوان (در «مرور غلط‌ها» هم هست)', 'بعد یک دور «مرور هوشمند» همین درس بزن تا جا بیفتد'];
    html += '<div class="ev-sec">📖 برنامهٔ مطالعه برای همین ضعف‌ها</div><ol class="ev-steps">' + steps.map(t => '<li>' + t + '</li>').join('') + '</ol>';
  } else html += '<div class="ev-sec">🎉 هیچ ضعفی در این دور دیده نشد</div><p class="ev-line">برای چالش بیشتر، حالت «امتحان سمپاد» یا «تشریحی» را امتحان کن.</p>';
  if (strong.length && weak.length) html += `<div class="ev-strong">✅ نقاط قوت این دور: ${strong.slice(0, 3).map(r => esc(r.ch)).join('، ')}</div>`;
  const link = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(subName + ' پایه ' + grade + ' ' + (weak[0] ? weak[0].ch.replace(/^فصل [۰-۹0-9]+:?\s*/, '') : '') + ' آموزش');
  html += `<div class="ev-actions"><button type="button" class="btn secondary" id="evSmart">🎯 مرور هوشمند این درس</button><a class="btn secondary" href="${link}" target="_blank" rel="noopener">🎬 ویدیوی کمکی</a></div>`;
  el.innerHTML = html; el.classList.remove('hidden');
  const b = document.getElementById('evSmart');
  if (b) b.onclick = () => { state.mode = 'practice'; state.practiceSub = 'smart'; state.isDaily = false; syncModeUI(); updateSmartHint(); refreshCounts(); showScreen('setupScreen'); window.__updatePicks && window.__updatePicks(); showToast(smartPool().length >= 3 ? 'روی «شروع» بزن تا مرور هوشمند شروع شود' : 'برای مرور هوشمند حداقل ۳ غلط در این درس و پایه لازم است'); };
}

// =====================================================================
//  v11 — saved evaluation cards, 3-tab notes, full PDFs, bigger periodic table
// =====================================================================
function getEvals(){ try { return JSON.parse(localStorage.getItem('helliq_evals') || '[]'); } catch (e) { return []; } }
function saveEvalRecord(ev){
  const l = getEvals(), i = l.findIndex(x => x.id === ev.id);
  if (i >= 0) l[i] = ev; else l.unshift(ev);
  try { localStorage.setItem('helliq_evals', JSON.stringify(l.slice(0, 40))); } catch (e) { try { localStorage.setItem('helliq_evals', JSON.stringify(l.slice(0, 15))); } catch (e2) {} }
}
const shortDate = t => jalaliLong(t) + ' · ' + timeFa(t);
const subjShort = s => (SUBJECT_LABELS[s] || s || '').replace(/^[^\u0600-\u06FFA-Za-z]+/, '').trim();
function evTags(ev){ return [subjShort(ev.subject), 'پایهٔ ' + (GRADE_LABELS[ev.grade] || ev.grade), modeLabelFor(ev.mode === 'exam-desc' ? 'exam-test' : ev.mode).replace('امتحان تستی', ev.mode === 'exam-desc' ? 'امتحان تشریحی' : 'امتحان تستی') + (ev.type && (ev.mode === 'exam-test' || ev.mode === 'exam-desc') ? ' — ' + ev.type : '')]; }

// ---------- build + store the evaluation of a normal round ----------
function buildSummaryCard(){
  const el = document.getElementById('summaryCard'); if (!el) return;
  const log = (state.roundLog || []).slice(), total = log.length;
  if (!total) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  const mode = curMode(), subName = subjShort(state.subject), grade = GRADE_LABELS[state.grade] || state.grade;
  const ok = log.filter(x => x.ok).length, bad = total - ok, pct = Math.round(ok / total * 100);
  const p0 = getProg(), hist = (p0.sess || []).filter(s => s.sub === state.subject && s.g === state.grade && (mode === 'daily' ? s.m === 'daily' : s.m !== 'daily')).slice(-6);
  saveSession(pct);
  const avg = hist.length >= 2 ? Math.round(hist.reduce((a, b) => a + b.pct, 0) / hist.length) : null;
  const byCh = {};
  log.forEach(x => { const k = x.q.chapter || '—'; const o = (byCh[k] = byCh[k] || { ch: k, c: 0, t: 0, skills: {}, wrong: [], q: x.q }); o.t++; if (x.ok) o.c++; else { o.wrong.push(x.q); o.skills[x.q.skill || '—'] = 1; } });
  const rows = Object.values(byCh).sort((a, b) => (a.c / a.t) - (b.c / b.t)), weak = rows.filter(r => r.c < r.t), strong = rows.filter(r => r.c === r.t);
  const left = {}; state.wrongLog.forEach(w => { const k = w.chapter || '—'; left[k] = (left[k] || 0) + 1; });
  const tone = pct >= 85 ? 'good' : pct >= 55 ? 'mid' : 'bad';
  const head = pct >= 85 ? '🌟 عالی بود؛ این مبحث‌ها را خوب بلدی.' : pct >= 55 ? '💪 خوب بود، ولی چند نقطهٔ ضعف مشخص هست.' : '📚 این بار سخت بود؛ بیا دقیق ببینیم کجا گیر کردی.';
  const notes = [];
  if (avg != null) notes.push('میانگین ' + toFa(hist.length) + ' دور قبلی‌ات در همین درس ' + toFa(avg) + '٪ بود؛ این دور ' + (pct > avg + 4 ? toFa(pct - avg) + ' واحد بهتر' : pct < avg - 4 ? toFa(avg - pct) + ' واحد ضعیف‌تر' : 'تقریباً هم‌سطح') + ' است.');
  if (mode === 'daily') notes.push('چالش روزانه فقط سوال‌های متوسط و سخت دارد، پس ' + (pct >= 66 ? 'نتیجهٔ تو واقعاً قابل‌قبول است.' : 'ضعف‌های امروز نشان می‌دهد کدام بخش‌ها را برای سوال‌های سخت‌تر آماده کنی.') + ' فردا چالش جدید می‌آید.');
  if (mode === 'exam-test') notes.push('در آزمون «' + (state.examType || 'عادی') + '» ' + (state.examType === 'سمپاد' ? 'دقت و استدلال مهم‌تر از حفظ است؛ ' : state.examType === 'خرداد' ? 'همهٔ فصل‌ها کنار هم سنجیده می‌شوند؛ ' : '') + (pct >= 80 ? 'نمرهٔ خوبی گرفتی.' : 'نمره‌ات ' + toFa(pct) + ' شد؛ با PDF آزمون و مرور هوشمند ضعف‌ها را جبران کن.'));
  if (mode === 'smart') { const m = state.smartMastered || 0, rest = smartPool().length; notes.push((m ? toFa(m) + ' مورد را یاد گرفتی و از لیست غلط‌ها حذف شد' : 'هنوز موردی دو بار پشت‌سرهم درست نشد') + '؛ ' + toFa(rest) + ' سوال غلط از این درس و پایه باقی مانده است.'); }
  if (mode === 'solo' && state.useLives && state.lives <= 0) notes.push('جان‌هایت تمام شد؛ با تمرین عادی یا مرور هوشمند بدون استرس تمرین کن.');
  const chapters = weak.slice(0, 4).map(r => {
    const h = chapterHist(r.q), dh = descHist(r.q.grade, r.q.subject, r.ch), n2 = [];
    if (h && h.t >= 4 && h.acc < 0.6) n2.push('در کل فقط ' + toFa(Math.round(h.acc * 100)) + '٪ سوال‌های این فصل را درست زده‌ای (' + toFa(h.t) + ' سوال) ← ضعف تکراری است، نه اتفاقی');
    else if (h && h.t >= 4 && h.acc >= 0.8) n2.push('معمولاً این فصل را خوب می‌زنی (' + toFa(Math.round(h.acc * 100)) + '٪)؛ این بار احتمالاً بی‌دقتی بوده');
    if (dh && dh.acc < 0.5) n2.push('در تمرین تشریحی هم میانگین نمره‌ات ' + toFa(Math.round(dh.acc * 100)) + '٪ است');
    if (left[r.ch] && mode !== 'smart') n2.push(toFa(left[r.ch]) + ' سوال از همین فصل در «مرور هوشمند» منتظر توست');
    return { ch: r.ch, c: r.c, t: r.t, skills: Object.keys(r.skills), notes: n2, tip: (r.wrong[0] || {}).explain || '' };
  });
  const steps = weak.length ? ['«' + weak[0].ch + '» را از کتاب بخوان و مثال‌های حل‌شده را دوباره حل کن', 'توضیح سوال‌های غلط این دور را بخوان (در «جزوه ← کارت غلط» هم هست)', 'بعد یک دور «مرور هوشمند» همین درس بزن تا جا بیفتد'] : [];
  const ev = { id: Date.now(), t: Date.now(), kind: 'test', mode, type: mode === 'exam-test' ? (state.examType || 'عادی') : '', subject: state.subject, grade: state.grade, pct, ok, bad, total, headline: head, notes, chapters, steps, strong: strong.slice(0, 3).map(r => r.ch), trend: hist.map(h => h.pct).concat([pct]).slice(-7),
    wrong: log.filter(x => !x.ok).map(x => ({ q: x.q.q, correct: x.q.options[x.q.correct], explain: x.q.explain || '', chapter: x.q.chapter || '', skill: x.q.skill || '' })) };
  state.lastEval = ev; saveEvalRecord(ev);
  el.innerHTML = evalCardHTML(ev, { full: false, actions: true });
  el.classList.remove('hidden');
  const b = document.getElementById('evSmart');
  if (b) b.onclick = () => { state.mode = 'practice'; state.practiceSub = 'smart'; state.isDaily = false; syncModeUI(); updateSmartHint(); refreshCounts(); showScreen('setupScreen'); window.__updatePicks && window.__updatePicks(); showToast(smartPool().length >= 3 ? 'روی «شروع» بزن تا مرور هوشمند شروع شود' : 'برای مرور هوشمند حداقل ۳ غلط در این درس و پایه لازم است'); };
}
// the same card for the round screen (short) and the saved archive (full: date, tags, wrong cards)
function evalCardHTML(ev, o){
  o = o || {}; const tags = evTags(ev), tone = ev.pct >= 85 ? 'good' : ev.pct >= 55 ? 'mid' : 'bad';
  let h = `<div class="ev-head"><div class="ev-ring ${tone}" style="--p:${ev.pct}"><b>${toFa(ev.pct)}٪</b></div><div class="ev-title"><b>کارت ارزیابی</b>${o.full ? `<small class="ev-date">${shortDate(ev.t)}</small>` : ''}
    <div class="ev-tags">${tags.map(t => `<span class="ev-mode">${esc(t)}</span>`).join('')}</div>
    <div class="ev-chips"><span class="vc full">${toFa(ev.ok)} درست</span><span class="vc weak">${toFa(ev.bad)} غلط</span></div></div></div>`;
  h += `<p class="ev-line">${esc(ev.headline || '')}</p>` + ((ev.notes || []).length ? '<ul class="ev-notes">' + ev.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>' : '');
  if ((ev.trend || []).length >= 3) h += `<div class="ev-trend"><small>روند نمره‌های اخیر در این درس</small>${sparkSvg(ev.trend)}</div>`;
  if ((ev.chapters || []).length) {
    h += '<div class="ev-sec">🎯 دقیقاً گیر کجاست؟</div>';
    ev.chapters.forEach(r => { h += `<div class="ev-item"><b>${esc(r.ch)}</b><span class="ev-sc">${r.c != null ? toFa(r.c) + ' از ' + toFa(r.t) : (r.count != null ? toFa(r.count) + ' پاسخ ضعیف' : '')}</span>
      ${(r.skills || []).length ? '<div class="ev-sk">مهارت‌های غلط: ' + r.skills.map(esc).join('، ') + '</div>' : ''}${(r.miss || []).length ? '<div class="ev-sk">کلیدواژه‌های جاافتاده: ' + r.miss.map(esc).join('، ') + '</div>' : ''}
      ${(r.notes || []).length ? '<ul>' + r.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>' : ''}${r.tip ? '<div class="ev-tip">💡 نکته: ' + formatQText(r.tip) + '</div>' : ''}</div>`; });
    if ((ev.steps || []).length) h += '<div class="ev-sec">📖 برنامهٔ مطالعه برای همین ضعف‌ها</div><ol class="ev-steps">' + ev.steps.map(t => '<li>' + esc(t) + '</li>').join('') + '</ol>';
  } else h += '<div class="ev-sec">🎉 هیچ ضعفی دیده نشد</div><p class="ev-line">برای چالش بیشتر، حالت «امتحان سمپاد» یا «تشریحی» را امتحان کن.</p>';
  if ((ev.strong || []).length && (ev.chapters || []).length) h += `<div class="ev-strong">✅ نقاط قوت: ${ev.strong.map(esc).join('، ')}</div>`;
  if (o.full) {
    const items = ev.kind === 'desc' ? (ev.items || []) : (ev.wrong || []);
    if (items.length) {
      h += `<div class="ev-sec">🧾 ${ev.kind === 'desc' ? 'پاسخ‌های این آزمون' : 'کارت غلط‌های این دور'} (${toFa(items.length)})</div><div class="ev-wrongs">` + items.map((w, i) => ev.kind === 'desc'
        ? `<div class="auto-card"><div class="ac-q">${formatQText(w.q)}</div><div class="ac-you"><small>پاسخ تو</small> ${w.user ? esc(w.user) : '<i>بدون پاسخ</i>'}</div><div class="ac-a">${formatQText(w.answer)}</div><small>${esc(w.chapter || '')} · ${VERDICT_FA[verdictOf(w.score)]}</small></div>`
        : `<div class="auto-card"><div class="ac-q">${formatQText(w.q)}</div><div class="ac-a">${formatQText(w.correct)}</div><div class="ac-e">${formatQText(w.explain || '')}</div><small>${esc(w.chapter || '')}${w.skill ? ' · ' + esc(w.skill) : ''}</small></div>`).join('') + '</div>';
    }
  }
  if (o.actions) {
    const link = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(subjShort(ev.subject) + ' پایه ' + (GRADE_LABELS[ev.grade] || ev.grade) + ' ' + ((ev.chapters[0] || {}).ch || '').replace(/^فصل [۰-۹0-9]+:?\s*/, '') + ' آموزش');
    h += `<div class="ev-actions"><button type="button" class="btn secondary" id="evSmart">🎯 مرور هوشمند این درس</button><a class="btn secondary" href="${link}" target="_blank" rel="noopener">🎬 ویدیوی کمکی</a><button type="button" class="btn secondary" id="evPdf">📥 PDF کارت</button></div>`;
  }
  return h;
}

// ---------- descriptive evaluation (structured + saved) ----------
function evalDesc(items){
  const el = document.getElementById('descEval'); if (!el || !items.length) return;
  const weak = items.filter(x => x.score < 0.6), byCh = {};
  weak.forEach(x => { const r = (byCh[x.chapter] = byCh[x.chapter] || { ch: x.chapter, list: [], miss: [] }); r.list.push(x); (x.keys || []).filter(k => !normFa(x.user).includes(normFa(k))).forEach(k => r.miss.push(k)); });
  const pct = Math.round(items.reduce((a, b) => a + b.score, 0) / items.length * 100), g = items[0].grade, s = items[0].subject, p = getProg();
  const chapters = Object.values(byCh).map(r => { const ch = p.ch && p.ch[g + '|' + s + '|' + r.ch], n = []; if (ch && ch.t >= 4) n.push('در تست‌ها در همین فصل ' + toFa(Math.round(ch.c / ch.t * 100)) + '٪ درست زده‌ای' + (ch.c / ch.t < 0.6 ? ' — پس ضعف در مفهوم است نه فقط نوشتن' : ' — مفهوم را می‌دانی؛ بیشتر روی توضیح‌نویسی تمرین کن')); const sm = state.wrongLog.filter(w => w.chapter === r.ch).length; if (sm) n.push(toFa(sm) + ' غلط از همین فصل در مرور هوشمند داری'); return { ch: r.ch, count: r.list.length, miss: [...new Set(r.miss)].slice(0, 6), skills: [], notes: n, tip: '' }; });
  const notes = []; const full = items.filter(x => x.score >= 0.6).length; notes.push(toFa(full) + ' پاسخ از ' + toFa(items.length) + ' پاسخ کامل بود.');
  if (weak.length) notes.push('در پاسخ‌های ضعیف بیشتر کلیدواژه‌های کتاب جا افتاده بود؛ با واژه‌های خود کتاب بنویس.');
  const ev = { id: DX.evId || (DX.evId = Date.now()), t: DX.evId || Date.now(), kind: 'desc', mode: 'exam-desc', type: DX.type || '', subject: s, grade: g, pct, ok: items.filter(x => x.score >= 0.6).length, bad: weak.length, total: items.length,
    headline: pct >= 80 ? '🌟 عالی نوشتی.' : pct >= 55 ? '💪 خوب بود، چند نکتهٔ مهم جا افتاده.' : '📚 باید این مباحث را بیشتر مرور کنی.', notes, chapters, steps: chapters.length ? ['«' + chapters[0].ch + '» را از کتاب بخوان و کلیدواژه‌ها را یادداشت کن', 'پاسخ صحیح را یک بار بدون نگاه کردن دوباره بنویس', 'همین فصل را در «مرور هوشمند» تست کن'] : [], strong: [], trend: [],
    items: items.map(x => ({ q: x.q, user: x.user, answer: x.answer, score: x.score, chapter: x.chapter })) };
  state.lastDescEval = ev; saveEvalRecord(ev);
  el.innerHTML = evalCardHTML(ev, { full: false, actions: false });
}

// ---------- notes: 3 tabs (جزوه | کارت غلط | کارت ارزیابی) ----------
async function renderNotes(){
  const body = document.getElementById('notesBody'); if (!body) return;
  document.querySelectorAll('#notesTabs .seg-btn').forEach(b => b.classList.toggle('on', b.dataset.nt === notesTab));
  if (notesTab === 'wrong') return renderAutoNotes(body);
  if (notesTab === 'eval') return renderEvalArchive(body);
  let list = [];
  try { list = await notesAll(); } catch (e) { body.innerHTML = '<p class="muted-p">ذخیرهٔ فایل در این مرورگر پشتیبانی نمی‌شود (حالت ناشناس را خاموش کن).</p>'; return; }
  const shown = notesFilter === 'all' ? list : list.filter(n => n.subject === notesFilter);
  body.innerHTML = `
    <div class="notes-up"><select id="noteSubj" class="text-input"><option value="">بدون درس مشخص</option>${SUBJ_LIST.map(s => `<option value="${s}">${subjName(s)}</option>`).join('')}</select>
      <label class="btn primary note-upload"><span class="h-ic">${ic('upload')}</span> بارگذاری PDF جزوه<input type="file" id="noteFile" accept="application/pdf,.pdf" multiple hidden></label></div>
    ${list.length ? `<div class="chip-row"><button type="button" class="chip ${notesFilter === 'all' ? 'on' : ''}" data-f="all">همه (${toFa(list.length)})</button>${SUBJ_LIST.filter(s => list.some(n => n.subject === s)).map(s => `<button type="button" class="chip ${notesFilter === s ? 'on' : ''}" data-f="${s}">${subjName(s)}</button>`).join('')}</div>` : ''}
    <div class="note-list">${shown.length ? shown.map(n => `<div class="note-row" data-id="${n.id}"><span class="n-file">${ic('file')}</span><div class="n-meta"><b>${esc(n.name)}</b><small>${n.subject ? subjName(n.subject) + ' · ' : ''}${fmtSize(n.size)} · ${jalaliLong(n.added)}</small></div><div class="n-act"><button type="button" class="icon-btn n-open" title="باز کردن">${ic('eye')}</button><button type="button" class="icon-btn n-ren" title="تغییر نام">${ic('pencil')}</button><button type="button" class="icon-btn n-del" title="حذف">${ic('trash')}</button></div></div>`).join('') : '<p class="muted-p">هنوز جزوه‌ای بارگذاری نکرده‌ای. PDF جزوه‌های خودت را اضافه کن تا کنار بازی در دسترس باشند. فایل‌ها فقط روی همین دستگاه ذخیره می‌شوند.</p>'}</div>`;
  document.getElementById('noteFile').onchange = async ev => {
    const files = [...ev.target.files]; let ok = 0;
    for (const f of files) {
      if (!(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) { showToast('«' + f.name + '» PDF نیست'); continue; }
      if (f.size > 80 * 1048576) { showToast('«' + f.name + '» بزرگ‌تر از ۸۰ مگابایت است'); continue; }
      try { await noteAdd(f, document.getElementById('noteSubj').value); ok++; } catch (e) { showToast('ذخیرهٔ فایل ناموفق بود'); }
    }
    if (ok) { playSound('coin'); notify(ic('notes'), 'جزوه اضافه شد', toFa(ok) + ' فایل به کتابخانهٔ جزوه‌هایت اضافه شد.', 'pdf'); }
    renderNotes();
  };
  body.querySelectorAll('.chip').forEach(c => c.onclick = () => { notesFilter = c.dataset.f; renderNotes(); });
  body.querySelectorAll('.note-row').forEach(row => {
    const id = Number(row.dataset.id);
    row.querySelector('.n-open').onclick = () => openViewer(id);
    row.querySelector('.n-ren').onclick = async () => { const n = await noteGet(id); const nm = prompt('نام جدید جزوه:', n.name); if (nm && nm.trim()) { n.name = nm.trim().slice(0, 60); await notePut(n); renderNotes(); } };
    row.querySelector('.n-del').onclick = async () => { if (confirm('این جزوه حذف شود؟')) { await noteDel(id); playSound('trash'); renderNotes(); } };
  });
}
function renderAutoNotes(body){
  const wl = state.wrongLog;
  if (!wl.length) { body.innerHTML = '<p class="muted-p">هنوز غلطی ثبت نشده. هر سوالی که اشتباه جواب بدهی، اینجا به‌صورت کارت خلاصه (با تاریخ و برچسب درس و پایه) ساخته می‌شود.</p>'; return; }
  body.innerHTML = `<p class="muted-p">کارت غلط‌های خودت (${toFa(wl.length)} مورد)</p>
    <div class="auto-cards">${wl.slice(0, 40).map(w => `<div class="auto-card"><div class="ac-meta"><span class="ev-mode">${esc(subjShort(w.subject))}</span><span class="ev-mode">پایهٔ ${esc(GRADE_LABELS[w.grade] || w.grade || '')}</span>${w.t ? `<small>${shortDate(w.t)}</small>` : ''}</div><div class="ac-q">${formatQText(w.q)}</div><div class="ac-a">${formatQText(w.correct)}</div><div class="ac-e">${formatQText(w.explain || '')}</div><small>${esc(w.chapter || '')}${w.skill ? ' · ' + esc(w.skill) : ''}</small></div>`).join('')}</div>
    <button type="button" id="autoPdf" class="btn primary full"><span class="h-ic">${ic('download')}</span> دانلود همه به‌صورت PDF</button>`;
  document.getElementById('autoPdf').onclick = async ev => {
    const b = ev.currentTarget; b.disabled = true;
    try { const rec = savePdfRecord(wl); await downloadPdf(rec); notify(ic('file'), 'PDF آماده شد', 'در «PDFهای من» هم می‌ماند.', 'pdf'); } catch (e) { showToast('ساخت PDF ناموفق بود'); }
    b.disabled = false;
  };
}
function renderEvalArchive(body){
  const list = getEvals();
  if (!list.length) { body.innerHTML = '<p class="muted-p">هنوز کارت ارزیابی‌ای ذخیره نشده. بعد از هر دور، چالش روزانه، امتحان تستی یا تشریحی، کارت ارزیابی همان‌جا ساخته و اینجا ذخیره می‌شود؛ با تاریخ، برچسب درس و پایه، کارت غلط‌های همان دور و تحلیل کامل.</p>'; return; }
  body.innerHTML = `<div class="ea-top"><span class="muted-p">${toFa(list.length)} کارت ذخیره‌شده</span><button type="button" id="evAllPdf" class="btn secondary"><span class="h-ic">${ic('download')}</span> دانلود همه (PDF)</button></div>
    <div class="ea-list">${list.map(ev => { const tone = ev.pct >= 85 ? 'good' : ev.pct >= 55 ? 'mid' : 'bad'; return `<details class="ea-item" data-id="${ev.id}"><summary><div class="ev-ring sm ${tone}" style="--p:${ev.pct}"><b>${toFa(ev.pct)}٪</b></div><div class="ea-sum"><div class="ev-tags">${evTags(ev).map(t => `<span class="ev-mode">${esc(t)}</span>`).join('')}</div><small>${shortDate(ev.t)} · ${toFa(ev.ok)} درست، ${toFa(ev.bad)} غلط</small></div></summary>
      <div class="ea-body">${evalCardHTML(ev, { full: true })}<div class="ev-actions"><button type="button" class="btn secondary ea-open"><span class="h-ic">${ic('eye')}</span> مشاهدهٔ PDF</button><button type="button" class="btn primary ea-pdf"><span class="h-ic">${ic('download')}</span> دانلود PDF</button><button type="button" class="icon-btn ea-del" title="حذف">${ic('trash')}</button></div></div></details>`; }).join('')}</div>`;
  const get = id => getEvals().find(e => e.id === id);
  body.querySelectorAll('.ea-item').forEach(d => {
    const id = Number(d.dataset.id), run = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { console.error(e); showToast('ساخت PDF ناموفق بود'); } btn.disabled = false; };
    d.querySelector('.ea-pdf').onclick = ev => run(ev.currentTarget, async () => { const blob = await buildEvalPdf([get(id)]); dlBlob(blob, 'HelliQ-evaluation-' + stampEn(id) + '.pdf'); taskEvent('pdf'); });
    d.querySelector('.ea-open').onclick = ev => run(ev.currentTarget, async () => { const blob = await buildEvalPdf([get(id)]); openViewerBlob(blob, 'کارت ارزیابی — ' + jalaliLong(id)); taskEvent('pdf'); });
    d.querySelector('.ea-del').onclick = () => { localStorage.setItem('helliq_evals', JSON.stringify(getEvals().filter(e => e.id !== id))); playSound('trash'); renderEvalArchive(body); };
  });
  document.getElementById('evAllPdf').onclick = ev => { const b = ev.currentTarget; b.disabled = true; buildEvalPdf(getEvals()).then(blob => { dlBlob(blob, 'HelliQ-evaluations-' + stampEn(Date.now()) + '.pdf'); taskEvent('pdf'); }).catch(e => { console.error(e); showToast('ساخت PDF ناموفق بود'); }).finally(() => { b.disabled = false; });  };
}
function dlBlob(blob, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }

// ---------- PDF writer (pages drawn on canvas, Persian-safe) ----------
async function pdfWriter(title, sub, rightLines){
  try { await Promise.race([Promise.all([document.fonts.load('700 30px Vazirmatn', 'سلام ۱۲۳'), document.fonts.load('400 30px Vazirmatn', 'سلام ۱۲۳')]), new Promise(r => setTimeout(r, 3500))]); } catch (e) {}
  const R = PDF_W - PDF_M, padX = 30, badge = 74, W = { pages: [], cv: null, c: null, y: 0, R, textR: R - padX - badge, textW: PDF_W - 2 * PDF_M - 2 * padX - badge, fullW: PDF_W - 2 * PDF_M };
  W.newPage = first => {
    const cv = document.createElement('canvas'); cv.width = PDF_W; cv.height = PDF_H; const c = cv.getContext('2d'); c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; c.fillRect(0, 0, PDF_W, PDF_H);
    W.cv = cv; W.c = c; W.pages.push(cv);
    if (first) { const g = c.createLinearGradient(0, 0, PDF_W, 0); g.addColorStop(0, '#7c5cfc'); g.addColorStop(1, '#22c55e'); c.fillStyle = g; c.fillRect(0, 0, PDF_W, 250); c.fillStyle = '#fff'; c.font = '800 70px ' + PDF_FONT; c.fillText('⚡ HelliQ', R, 100); c.font = '700 40px ' + PDF_FONT; c.fillText(title, R, 162); c.font = '500 28px ' + PDF_FONT; c.fillText(sub || '', R, 214); c.textAlign = 'left'; c.font = '600 28px ' + PDF_FONT; (rightLines || []).forEach((t, i) => c.fillText(RLM + t, PDF_M, 100 + i * 50)); c.textAlign = 'right'; W.y = 310; }
    else { c.fillStyle = '#7c5cfc'; c.font = '700 28px ' + PDF_FONT; c.fillText('HelliQ — ' + title, R, 82); c.fillStyle = '#e5e1fb'; c.fillRect(PDF_M, 104, W.fullW, 3); W.y = 150; }
  };
  W.need = h => { if (W.y + h > PDF_H - 120) W.newPage(false); };
  W.heading = (t, col) => { W.need(110); W.y += 14; W.c.fillStyle = col || '#1b1b3a'; W.c.font = '800 34px ' + PDF_FONT; W.c.fillText(t, W.R, W.y + 36); W.y += 62; };
  W.para = (t, font, col, lh, gap, width) => { const c = W.c; const ls = pdfWrap(c, t, font + PDF_FONT, width || W.fullW); W.need(Math.min(ls.length, 2) * lh + gap); ls.forEach(l => { W.need(lh); c.fillStyle = col; c.font = font + PDF_FONT; W.y += lh; pdfDrawLine(c, l, W.R, W.y); }); W.y += gap; };
  W.card = (num, blocks, accent) => {
    const c0 = W.c, bl = blocks.map(b => ({ ...b, lines: pdfWrap(c0, b.t, b.f + PDF_FONT, W.textW) })), h = 30 + bl.reduce((a, b) => a + b.lines.length * b.lh + b.gap, 0) + 22;
    W.need(h); const c = W.c, y = W.y, col = accent || '#7c5cfc';
    c.fillStyle = '#f7f5ff'; pdfRound(c, PDF_M, y, W.fullW, h, 26); c.fill(); c.strokeStyle = '#ddd6fe'; c.lineWidth = 2; c.stroke();
    c.fillStyle = col; pdfRound(c, W.R - 10, y + 22, 10, h - 44, 5); c.fill();
    c.beginPath(); c.arc(W.R - padX - 28, y + 54, 28, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.fillStyle = '#fff'; c.font = '800 28px ' + PDF_FONT; c.textAlign = 'center'; c.fillText(num, W.R - padX - 28, y + 64); c.textAlign = 'right';
    let ty = y + 60; bl.forEach(b => { c.fillStyle = b.c; c.font = b.f + PDF_FONT; b.lines.forEach(l => { pdfDrawLine(c, l, W.textR, ty); ty += b.lh; }); ty += b.gap; });
    W.y += h + 24;
  };
  W.finish = () => {
    W.pages.forEach((p, i) => { const c = p.getContext('2d'); c.direction = 'rtl'; c.fillStyle = '#94a3b8'; c.font = '400 24px ' + PDF_FONT; c.textAlign = 'center'; c.fillText(RLM + 'صفحهٔ ' + toFa(i + 1) + ' از ' + toFa(W.pages.length), PDF_W / 2, PDF_H - 50); c.textAlign = 'left'; c.fillText('HelliQ', PDF_M, PDF_H - 50); });
    const jp = W.pages.map(p => { const b64 = p.toDataURL('image/jpeg', 0.92).split(',')[1], bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return { data: arr, w: p.width, h: p.height }; });
    return makePdf(jp);
  };
  W.newPage(true); return W;
}
// evaluation card drawn into a writer (used by the archive PDF and as the LAST page of exam PDFs)
function pdfEvalSection(W, ev, withWrong){
  const c0 = () => W.c;
  W.heading('کارت ارزیابی', '#7c5cfc');
  W.para(evTags(ev).join('  |  ') + '   —   ' + shortDate(ev.t), '600 24px ', '#64748b', 36, 8);
  W.need(170); { const c = W.c, y = W.y, cx = W.R - 70, cy = y + 80, col = ev.pct >= 85 ? '#22c55e' : ev.pct >= 55 ? '#f59e0b' : '#ef4444';
    c.lineWidth = 16; c.strokeStyle = '#eceafc'; c.beginPath(); c.arc(cx, cy, 62, 0, Math.PI * 2); c.stroke(); c.strokeStyle = col; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ev.pct / 100); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#1b1b3a'; c.font = '800 38px ' + PDF_FONT; c.textAlign = 'center'; c.fillText(toFa(ev.pct) + '٪', cx, cy + 14); c.textAlign = 'right';
    c.font = '700 30px ' + PDF_FONT; c.fillStyle = '#16a34a'; c.fillText(toFa(ev.ok) + ' پاسخ درست', cx - 110, cy - 6); c.fillStyle = '#dc2626'; c.fillText(toFa(ev.bad) + ' پاسخ غلط', cx - 110, cy + 44); W.y += 176; }
  W.para(ev.headline || '', '700 28px ', '#1b1b3a', 44, 6);
  (ev.notes || []).forEach(n => W.para('• ' + n, '400 26px ', '#334155', 40, 4));
  if ((ev.chapters || []).length) {
    W.heading('دقیقاً گیر کجاست؟', '#dc2626');
    ev.chapters.forEach((r, i) => { const B = [{ t: r.ch + (r.c != null ? '  (' + toFa(r.c) + ' از ' + toFa(r.t) + ')' : r.count != null ? '  (' + toFa(r.count) + ' پاسخ ضعیف)' : ''), f: '700 29px ', c: '#1b1b3a', lh: 46, gap: 6 }];
      if ((r.skills || []).length) B.push({ t: 'مهارت‌های غلط: ' + r.skills.join('، '), f: '400 25px ', c: '#64748b', lh: 38, gap: 4 });
      if ((r.miss || []).length) B.push({ t: 'کلیدواژه‌های جاافتاده: ' + r.miss.join('، '), f: '400 25px ', c: '#64748b', lh: 38, gap: 4 });
      (r.notes || []).forEach(n => B.push({ t: '• ' + n, f: '400 25px ', c: '#334155', lh: 38, gap: 2 }));
      if (r.tip) B.push({ t: 'نکته: ' + r.tip, f: '400 25px ', c: '#7c5cfc', lh: 38, gap: 0 });
      W.card(toFa(i + 1), B, '#dc2626'); });
    if ((ev.steps || []).length) { W.heading('برنامهٔ مطالعه', '#1b1b3a'); ev.steps.forEach((t, i) => W.para(toFa(i + 1) + '. ' + t, '400 26px ', '#334155', 40, 6)); }
  } else W.para('هیچ ضعفی در این دور دیده نشد؛ برای چالش بیشتر آزمون سمپاد یا تشریحی را امتحان کن.', '500 26px ', '#16a34a', 40, 8);
  if ((ev.strong || []).length) W.para('نقاط قوت: ' + ev.strong.join('، '), '600 26px ', '#16a34a', 40, 8);
  if (withWrong) {
    const items = ev.kind === 'desc' ? (ev.items || []) : (ev.wrong || []);
    if (items.length) { W.heading(ev.kind === 'desc' ? 'پاسخ‌های این آزمون' : 'کارت غلط‌های این دور', '#1b1b3a');
      items.forEach((w, i) => W.card(toFa(i + 1), ev.kind === 'desc'
        ? [{ t: w.q, f: '700 30px ', c: '#1b1b3a', lh: 48, gap: 8 }, { t: 'پاسخ شما: ' + (w.user || '— بدون پاسخ —'), f: '400 26px ', c: '#1e293b', lh: 40, gap: 6 }, { t: 'پاسخ صحیح: ' + w.answer, f: '700 26px ', c: '#15803d', lh: 40, gap: 6 }, { t: [w.chapter, VERDICT_FA[verdictOf(w.score)]].filter(Boolean).join(' | '), f: '600 23px ', c: '#7c5cfc', lh: 36, gap: 0 }]
        : [{ t: w.q, f: '700 30px ', c: '#1b1b3a', lh: 48, gap: 8 }, { t: 'پاسخ صحیح: ' + w.correct, f: '700 27px ', c: '#15803d', lh: 42, gap: 6 }, { t: 'توضیح: ' + (w.explain || ''), f: '400 25px ', c: '#334155', lh: 40, gap: 6 }, { t: [w.chapter, w.skill].filter(Boolean).join(' | '), f: '600 23px ', c: '#7c5cfc', lh: 36, gap: 0 }])); }
  }
}
async function buildEvalPdf(recs){
  const W = await pdfWriter('کارت ارزیابی و کارت غلط‌ها', recs.length === 1 ? evTags(recs[0]).join(' — ') : toFa(recs.length) + ' کارت ارزیابی', [jalaliLong(Date.now())]);
  recs.forEach((ev, i) => { if (i > 0) W.newPage(false); pdfEvalSection(W, ev, true); });
  return W.finish();
}
// exam PDFs: questions first, the evaluation card is the LAST page
async function buildExamPdf(rec){
  const items = rec.items, kind = rec.kind, m = rec.meta || {};
  const sub = [m.subject ? subjShort(m.subject) : '', m.grade ? 'پایهٔ ' + (GRADE_LABELS[m.grade] || m.grade) : '', m.type ? 'آزمون ' + m.type : ''].filter(Boolean).join(' — ');
  const right = [jalaliLong(rec.t), 'تعداد سؤال: ' + toFa(items.length)]; if (kind === 'exam-desc' && m.pct != null) right.push('نمره: ' + toFa(m.pct) + '٪');
  const W = await pdfWriter(KIND_FA[kind], sub, right);
  items.forEach((it, i) => {
    const B = [{ t: it.q, f: '700 32px ', c: '#1b1b3a', lh: 50, gap: 10 }];
    if (kind === 'exam-test') {
      it.options.forEach((o, k) => { const ok = k === it.correct; B.push({ t: OPT_LET[k] + ') ' + o + (ok ? '   ✓' : ''), f: ok ? '700 29px ' : '400 29px ', c: ok ? '#15803d' : '#334155', lh: 44, gap: 2 }); });
      B.push({ t: 'پاسخ صحیح: گزینهٔ ' + OPT_LET[it.correct] + ' — ' + it.options[it.correct], f: '700 28px ', c: '#15803d', lh: 44, gap: 8 }, { t: 'توضیح: ' + (it.explain || ''), f: '400 26px ', c: '#334155', lh: 40, gap: 8 }, { t: [(it.tags || []).join('، '), it.chapter, it.skill, it.difficulty].filter(Boolean).join(' | '), f: '600 23px ', c: '#7c5cfc', lh: 36, gap: 0 });
    } else {
      const v = verdictOf(it.score);
      B.push({ t: 'پاسخ شما:', f: '600 24px ', c: '#64748b', lh: 36, gap: 0 }, { t: it.user || '— (بدون پاسخ) —', f: '400 27px ', c: '#1e293b', lh: 42, gap: 8 }, { t: 'پاسخ صحیح:', f: '600 24px ', c: '#15803d', lh: 36, gap: 0 }, { t: it.answer, f: '700 27px ', c: '#15803d', lh: 42, gap: 8 }, { t: 'ارزیابی: ' + VERDICT_FA[v] + ' (' + toFa(Math.round(it.score * 100)) + '٪) | ' + (it.chapter || ''), f: '700 24px ', c: v === 'full' ? '#16a34a' : v === 'part' ? '#d97706' : '#dc2626', lh: 36, gap: 0 });
    }
    W.card(toFa(i + 1), B);
  });
  if (rec.eval) { W.newPage(false); pdfEvalSection(W, rec.eval, false); }
  return W.finish();
}
// keep the evaluation of THIS exam inside its PDF record
function savePdfRecord(items, kind, meta){
  kind = kind || 'wrong';
  const slim = kind === 'wrong' ? items.map(w => ({ q: w.q, correct: w.correct, correctOpt: w.correctOpt, explain: w.explain, chapter: w.chapter, source: w.source, mode: w.mode, skill: w.skill, subject: w.subject, grade: w.grade })) : items;
  const ev = kind === 'exam-test' ? state.lastEval : kind === 'exam-desc' ? state.lastDescEval : null;
  const list = getPdfs(), sig = kind + JSON.stringify(slim).slice(0, 3000);
  if (list[0] && (list[0].kind || 'wrong') === kind && list[0].sig === sig) { if (ev && !list[0].eval) list[0].eval = ev; return list[0]; }
  const rec = { id: Date.now(), t: Date.now(), count: slim.length, items: slim, kind, meta: meta || {}, sig, eval: ev || null };
  list.unshift(rec); try { localStorage.setItem('helliq_pdfs', JSON.stringify(list.slice(0, 20))); } catch (e) { try { localStorage.setItem('helliq_pdfs', JSON.stringify(list.slice(0, 6))); } catch (e2) {} }
  return rec;
}

// ---------- more things you can download ----------
async function buildFormulaPdf(){
  const W = await pdfWriter('فرمول‌نامه', 'ریاضی، هندسه، آمار، فیزیک، شیمی و زیست', [jalaliLong(Date.now())]);
  Object.keys(FORMULAS2).forEach(cat => {
    W.heading(cat, '#7c5cfc');
    FORMULAS2[cat].forEach(([n, f], i) => { const c = W.c; W.need(60); if (i % 2 === 0) { c.fillStyle = '#f7f5ff'; pdfRound(c, PDF_M, W.y + 4, W.fullW, 56, 12); c.fill(); }
      c.fillStyle = '#475569'; c.font = '600 24px ' + PDF_FONT; c.textAlign = 'right'; c.fillText(n, W.R - 14, W.y + 42);
      c.fillStyle = '#1b1b3a'; c.font = '700 26px ' + PDF_FONT; const ls = pdfWrap(c, f, '700 26px ' + PDF_FONT, W.fullW - 420); c.textAlign = 'left'; const words = ls[0] || []; let x = PDF_M + 14; words.forEach(wd => wd.forEach(sg => { c.direction = sg.math ? 'ltr' : 'rtl'; c.fillText(sg.s, x, W.y + 42); x += c.measureText(sg.s).width; }));
      c.direction = 'rtl'; c.textAlign = 'right'; W.y += 62; });
    W.y += 14;
  });
  return W.finish();
}
function periodicPng(){
  const cell = 96, gap = 6, mx = 70, my = 190, W = mx * 2 + 18 * (cell + gap), H = my + 9.3 * (cell + gap) + 140;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.direction = 'ltr';
  c.fillStyle = '#0f1020'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff'; c.font = '800 64px Vazirmatn, Tahoma, sans-serif'; c.textAlign = 'center'; c.fillText('جدول تناوبی عناصر — HelliQ', W / 2, 96);
  EL.forEach(e => { const [r, col] = elPos(e.z), cat = elCat(e.z), x = mx + (col - 1) * (cell + gap), y = my + (r - 1) * (cell + gap) + (r >= 8 ? 36 : 0);
    c.fillStyle = cat[2] + '33'; pdfRound(c, x, y, cell, cell, 12); c.fill(); c.strokeStyle = cat[2]; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#e2e8f0'; c.font = '600 20px Vazirmatn, sans-serif'; c.textAlign = 'left'; c.fillText(String(e.z), x + 8, y + 24);
    c.fillStyle = '#fff'; c.font = '800 38px Segoe UI, Arial, sans-serif'; c.textAlign = 'center'; c.fillText(e.s, x + cell / 2, y + 62);
    c.fillStyle = '#cbd5e1'; c.font = '500 17px Vazirmatn, sans-serif'; c.fillText(e.n.length > 9 ? e.n.slice(0, 9) + '…' : e.n, x + cell / 2, y + 87); });
  let lx = mx; EL_CAT.forEach(cat => { c.fillStyle = cat[2]; pdfRound(c, lx, H - 80, 26, 26, 6); c.fill(); c.fillStyle = '#e2e8f0'; c.font = '600 22px Vazirmatn, sans-serif'; c.textAlign = 'left'; c.fillText(cat[1], lx + 36, H - 59); lx += 36 + c.measureText(cat[1]).width + 36; });
  return new Promise(res => cv.toBlob(res, 'image/png'));
}
async function buildDiaryPdf(){
  const s = st2(), W = await pdfWriter('دفتر خاطرات مدرسهٔ شناور', toFa((s.lit || []).length) + ' از ' + toFa(WING_ORDER.length) + ' کریستال روشن', [jalaliLong(Date.now())]);
  if (!s.diary.length) W.para('هنوز خطی در دفتر ثبت نشده است.', '400 28px ', '#64748b', 44, 8);
  s.diary.slice().reverse().forEach((d, i) => W.card(toFa(i + 1), [{ t: jalaliLong(d.t), f: '600 23px ', c: '#7c5cfc', lh: 36, gap: 4 }, { t: d.l, f: '400 28px ', c: '#1e293b', lh: 44, gap: 0 }]));
  return W.finish();
}
function initFeatures3(){
  document.addEventListener('click', async e => {
    const b = e.target.closest('#fPdf,#ptPng,#diaryPdf,#repEvals,#evPdf'); if (!b) return;
    if (b.id === 'repEvals') { document.getElementById('reportModal').classList.add('hidden'); notesTab = 'eval'; document.getElementById('notesModal').classList.remove('hidden'); renderNotes(); return; }
    b.disabled = true;
    try {
      if (b.id === 'fPdf') dlBlob(await buildFormulaPdf(), 'HelliQ-formulas.pdf');
      if (b.id === 'ptPng') dlBlob(await periodicPng(), 'HelliQ-periodic-table.png');
      if (b.id === 'diaryPdf') dlBlob(await buildDiaryPdf(), 'HelliQ-story-diary.pdf');
      if (b.id === 'evPdf' && state.lastEval) dlBlob(await buildEvalPdf([state.lastEval]), 'HelliQ-evaluation.pdf');
      playSound('download'); taskEvent('pdf');
    } catch (err) { console.error(err); showToast('ساخت فایل ناموفق بود'); }
    b.disabled = false;
  });
}


// Built-in copy of questions.json (used only if the file cannot be loaded, e.g. when index.html is opened directly)
const BANK_FALLBACK = [{"id":"m7-01","grade":"7","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"0","skill":"مقایسه اعداد صحیح","difficulty":"متوسط","q":"کدام گزینه درست است؟","options":["−۴ = ۴","−۷ > −۲","−۵ > −۳","۰ > −۱"],"correct":3,"explain":"۰ از هر عدد منفی بزرگ‌تر است؛ پس ۰ > −۱ درست است. در گزینهٔ اول −۵ کوچک‌تر از −۳ است، نه بزرگ‌تر.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-02","grade":"7","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"0","skill":"جمع اعداد صحیح","difficulty":"سخت","q":"حاصل (−۸) + (−۵) + ۳ کدام است؟","options":["−۶","−۱۰","۰","−۱۳"],"correct":1,"explain":"(−۸) + (−۵) = −۱۳ و سپس −۱۳ + ۳ = −۱۰.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m7-03","grade":"7","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"0","skill":"تفریق اعداد صحیح","difficulty":"سخت","q":"حاصل ۱۲ − (−۷) برابر است با:","options":["۱۹","۵","−۵","۱۲"],"correct":0,"explain":"تفریق منفی یعنی جمع: ۱۲ − (−۷) = ۱۲ + ۷ = ۱۹.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m7-04","grade":"7","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"0","skill":"ضرب اعداد صحیح","difficulty":"سخت","q":"حاصل (−۶) × (−۳) × (−۲) کدام است؟","options":["۳۶","−۱۲","۱۲","−۳۶"],"correct":3,"explain":"سه عدد منفی داریم (تعداد فرد)، پس حاصل منفی است: ۶×۳×۲ = ۳۶ ← −۳۶.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m7-05","grade":"7","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"0","skill":"تقسیم اعداد صحیح","difficulty":"سخت","q":"حاصل (−۲۴) ÷ (−۸) کدام است؟","options":["−۴","۴","۳","−۳"],"correct":2,"explain":"منفی تقسیم بر منفی، مثبت می‌شود: ۲۴ ÷ ۸ = ۳.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m7-06","grade":"7","subject":"math","chapter":"فصل ۳: جبر و معادله","chapterKey":"0","skill":"حل معادله","difficulty":"متوسط","q":"اگر ۲x + ۵ = ۱۳ باشد، مقدار x کدام است؟","options":["۵","۴","۳","۶"],"correct":1,"explain":"۲x = ۱۳ − ۵ = ۸ ← x = ۴.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-07","grade":"7","subject":"math","chapter":"فصل ۳: جبر و معادله","chapterKey":"0","skill":"عبارت جبری","difficulty":"سخت","q":"حاصل ۳(a − ۲) + ۲(a + ۱) ساده شده کدام است؟","options":["۵a + ۴","۵a − ۸","۵a − ۴","a − ۴"],"correct":2,"explain":"۳a − ۶ + ۲a + ۲ = ۵a − ۴.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m7-08","grade":"7","subject":"math","chapter":"فصل ۳: جبر و معادله","chapterKey":"0","skill":"حل معادله","difficulty":"سخت","q":"جواب معادله ۳x − ۷ = ۲x + ۵ کدام است؟","options":["۲","۱۲","−۱۲","۵"],"correct":1,"explain":"۳x − ۲x = ۵ + ۷ ← x = ۱۲.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m7-09","grade":"7","subject":"math","chapter":"فصل ۵: شمارنده‌ها","chapterKey":"0","skill":"ب.م.م","difficulty":"متوسط","q":"بزرگ‌ترین مقسوم‌علیه مشترک ۲۴ و ۳۶ کدام است؟","options":["۱۸","۸","۱۲","۶"],"correct":2,"explain":"شمارنده‌های مشترک ۲۴ و ۳۶ را بنویس؛ بزرگ‌ترین آن‌ها ۱۲ است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-10","grade":"7","subject":"math","chapter":"فصل ۵: شمارنده‌ها","chapterKey":"0","skill":"ک.م.م","difficulty":"سخت","q":"کوچک‌ترین مضرب مشترک ۱۲ و ۱۸ کدام است؟","options":["۲۴","۷۲","۵۴","۳۶"],"correct":3,"explain":"۱۲ = ۲²×۳ و ۱۸ = ۲×۳²؛ ک.م.م = ۲²×۳² = ۳۶.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m7-11","grade":"7","subject":"math","chapter":"فصل ۵: شمارنده‌ها","chapterKey":"0","skill":"عدد اول","difficulty":"متوسط","q":"کدام عدد اول است؟","options":["۲۷","۲۹","۳۵","۳۳"],"correct":1,"explain":"۲۷ و ۳۳ بر ۳ و ۳۵ بر ۵ بخش‌پذیرند؛ فقط ۲۹ اول است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-12","grade":"7","subject":"math","chapter":"فصل ۷: توان و جذر","chapterKey":"0","skill":"توان","difficulty":"متوسط","q":"حاصل ۲³ × ۲⁴ کدام است؟","options":["۴⁷","۲⁷","۲¹²","۸"],"correct":1,"explain":"در ضرب توان‌های هم‌پایه، نماها جمع می‌شوند: ۲^(۳+۴) = ۲⁷.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-13","grade":"7","subject":"math","chapter":"فصل ۷: توان و جذر","chapterKey":"0","skill":"جذر","difficulty":"سخت","q":"جذر تقریبی ۸۰ بین کدام دو عدد متوالی است؟","options":["۱۰ و ۱۱","۷ و ۸","۸ و ۹","۹ و ۱۰"],"correct":2,"explain":"۸² = ۶۴ و ۹² = ۸۱؛ ۸۰ بین آن‌هاست، پس جذرش بین ۸ و ۹ است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m7-14","grade":"7","subject":"math","chapter":"فصل ۷: توان و جذر","chapterKey":"0","skill":"توان منفی","difficulty":"سخت","q":"حاصل ۲⁻³ کدام است؟","options":["−۸","۱/۸","۱/۶","−۶"],"correct":1,"explain":"۲⁻³ = ۱ ÷ ۲³ = ۱/۸.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m7-15","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"0","skill":"زاویه","difficulty":"متوسط","q":"دو زاویه متمم‌اند. یکی چهار برابر دیگری است. اندازه زاویه کوچک‌تر؟","options":["۱۸°","۲۲٫۵°","۳۶°","۴۵°"],"correct":0,"explain":"x + ۴x = ۹۰ ← ۵x = ۹۰ ← x = ۱۸.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-16","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"0","skill":"مساحت","difficulty":"متوسط","q":"مساحت مربعی به ضلع ۷ سانتی‌متر چند است؟","options":["۱۴","۴۹","۳۵","۲۸"],"correct":1,"explain":"مساحت مربع = ضلع × ضلع = ۷×۷ = ۴۹.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-17","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"0","skill":"محیط","difficulty":"متوسط","q":"محیط مستطیلی به طول ۸ و عرض ۵ چقدر است؟","options":["۲۰","۱۳","۲۶","۴۰"],"correct":2,"explain":"محیط = ۲×(۸+۵) = ۲۶.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-18","grade":"7","subject":"math","chapter":"فصل ۹: آمار","chapterKey":"0","skill":"میانگین","difficulty":"متوسط","q":"میانگین اعداد ۸، ۱۲، ۱۵، ۹ و ۶ کدام است؟","options":["۱۰","۹","۱۲","۱۱"],"correct":0,"explain":"مجموع = ۵۰ و تعداد = ۵ ← میانگین ۱۰.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-19","grade":"7","subject":"math","chapter":"فصل ۹: آمار","chapterKey":"0","skill":"میانه","difficulty":"سخت","q":"میانه اعداد ۳، ۷، ۲، ۹، ۵ کدام است؟","options":["۷","۵","۹","۳"],"correct":1,"explain":"اعداد مرتب: ۲، ۳، ۵، ۷، ۹؛ عدد وسط ۵ است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m7-20","grade":"7","subject":"math","chapter":"فصل ۱: راهبرد حل مسئله","chapterKey":"0","skill":"الگو","difficulty":"سخت","q":"الگوی ۳، ۵، ۹، ۱۷، ۳۳، ... جمله بعدی کدام است؟","options":["۵۷","۶۱","۴۹","۶۵"],"correct":3,"explain":"تفاضل‌ها ۲، ۴، ۸، ۱۶ هستند؛ بعدی ۳۲ است ← ۳۳ + ۳۲ = ۶۵.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m7-21","grade":"7","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"0","skill":"ترتیب عملیات","difficulty":"سخت","q":"حاصل ۵ − ۳ × (−۴) + ۲ کدام است؟","options":["۱۹","۷","۱۵","۱۱"],"correct":0,"explain":"اول ضرب: ۳×(−۴) = −۱۲ ← ۵ − (−۱۲) + ۲ = ۵ + ۱۲ + ۲ = ۱۹.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m7-22","grade":"7","subject":"math","chapter":"فصل ۳: جبر و معادله","chapterKey":"0","skill":"جایگزینی","difficulty":"متوسط","q":"اگر a = ۳ و b = −۲ باشد، مقدار a² + b کدام است؟","options":["۹","۷","۵","۱۱"],"correct":1,"explain":"a² = ۹ و b = −۲ ← ۹ + (−۲) = ۷.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-23","grade":"7","subject":"math","chapter":"فصل ۵: شمارنده‌ها","chapterKey":"0","skill":"شمارنده‌ها","difficulty":"متوسط","q":"تعداد شمارنده‌های مثبت عدد ۱۲ چند است؟","options":["۴","۸","۶","۵"],"correct":2,"explain":"شمارنده‌های ۱۲: ۱، ۲، ۳، ۴، ۶، ۱۲ ← ۶ تا.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-24","grade":"7","subject":"math","chapter":"فصل ۷: توان و جذر","chapterKey":"0","skill":"قوانین توان","difficulty":"سخت","q":"حاصل (۳²)³ کدام است؟","options":["۳⁶","۳⁵","۲۷","۹³"],"correct":0,"explain":"توان توان: نماها ضرب می‌شوند: ۳^(۲×۳) = ۳⁶.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m7-25","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"0","skill":"حجم","difficulty":"سخت","q":"حجم مکعبی به ضلع ۴ سانتی‌متر چند است؟","options":["۳۲","۱۶","۴۸","۶۴"],"correct":3,"explain":"حجم مکعب = ۴×۴×۴ = ۶۴.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m7-26","grade":"7","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"0","skill":"مقایسه","difficulty":"متوسط","q":"کدام عدد کوچک‌تر است؟","options":["−۵","−۳","−۲","۰"],"correct":0,"explain":"روی محور، عددی که بیشتر به چپ است کوچک‌تر است؛ −۵ از همه کوچک‌تر است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-27","grade":"7","subject":"math","chapter":"فصل ۹: آمار","chapterKey":"0","skill":"احتمال ساده","difficulty":"متوسط","q":"احتمال آمدن عدد زوج در تاس؟","options":["۲/۳","۱/۳","۱/۶","۱/۲"],"correct":3,"explain":"حالت‌های مطلوب {۲، ۴، ۶} = ۳ از ۶ حالت ← ۱/۲.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m7-28","grade":"7","subject":"math","chapter":"فصل ۳: جبر و معادله","chapterKey":"0","skill":"معادله","difficulty":"سخت","q":"اگر ۵x = ۲۴ − x باشد، x کدام است؟","options":["۳","۵","۲","۴"],"correct":3,"explain":"۵x + x = ۲۴ ← ۶x = ۲۴ ← x = ۴.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m7-29","grade":"7","subject":"math","chapter":"فصل ۱: راهبرد","chapterKey":"0","skill":"حل مسئله","difficulty":"سخت","q":"مجموع دو عدد ۱۳ و حاصل‌ضرب آن‌ها ۳۶ است. آن اعداد کدام‌اند؟","options":["۴ و ۹","۶ و ۷","۳ و ۱۰","۸ و ۵"],"correct":0,"explain":"۴ + ۹ = ۱۳ و ۴ × ۹ = ۳۶؛ بقیهٔ گزینه‌ها حاصل‌ضرب ۳۶ ندارند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m7-30","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"0","skill":"زاویه","difficulty":"سخت","q":"اندازه زاویه مکمل ۷۰ درجه چقدر است؟","options":["۹۰°","۱۴۰°","۱۱۰°","۲۰°"],"correct":2,"explain":"زاویهٔ مکمل = ۱۸۰ − ۷۰ = ۱۱۰ درجه.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-01","grade":"8","subject":"math","chapter":"فصل ۱: عددهای گویا","chapterKey":"0","skill":"مقایسه کسر","difficulty":"سخت","q":"کدام کسر بزرگ‌تر است؟ ۳/۷ یا ۵/۱۱","options":["مساوی","۵/۱۱","۳/۷","نمی‌توان گفت"],"correct":1,"explain":"مخرج مشترک: ۳×۱۱ = ۳۳ و ۵×۷ = ۳۵ ← ۳/۷ = ۳۳/۷۷ و ۵/۱۱ = ۳۵/۷۷؛ پس ۵/۱۱ بزرگ‌تر است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-02","grade":"8","subject":"math","chapter":"فصل ۳: چندجمله‌ای‌ها","chapterKey":"0","skill":"ضرب","difficulty":"سخت","q":"حاصل (x + ۳)(x − ۵) کدام است؟","options":["x² − ۸x − ۱۵","x² − ۲x + ۱۵","x² + ۲x − ۱۵","x² − ۲x − ۱۵"],"correct":3,"explain":"(x+۳)(x−۵) = x² − ۵x + ۳x − ۱۵ = x² − ۲x − ۱۵.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m8-03","grade":"8","subject":"math","chapter":"فصل ۴: معادله","chapterKey":"0","skill":"حل معادله","difficulty":"متوسط","q":"جواب ۲x − ۷ = ۳x + ۱ کدام است؟","options":["۸","−۶","−۸","۶"],"correct":2,"explain":"−۷ − ۱ = ۳x − ۲x ← x = −۸.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m8-04","grade":"8","subject":"math","chapter":"فصل ۵: بردار","chapterKey":"0","skill":"اندازه بردار","difficulty":"متوسط","q":"اندازه بردار (۳،۴) کدام است؟","options":["۷","۱","۱۲","۵"],"correct":3,"explain":"اندازه = √(۳²+۴²) = √۲۵ = ۵.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m8-05","grade":"8","subject":"math","chapter":"فصل ۶: احتمال","chapterKey":"0","skill":"احتمال","difficulty":"سخت","q":"احتمال آمدن عدد زوج در تاس سالم؟","options":["۱/۶","۱/۲","۲/۳","۱/۳"],"correct":1,"explain":"زوج‌ها: ۲، ۴، ۶ ← ۳ از ۶ = ۱/۲.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-06","grade":"8","subject":"math","chapter":"فصل ۲: هندسه","chapterKey":"0","skill":"تشابه","difficulty":"سخت","q":"نسبت اضلاع ۳ به ۵، نسبت مساحت‌ها؟","options":["۹ به ۱۵","۳ به ۵","۹ به ۲۵","۶ به ۱۰"],"correct":2,"explain":"نسبت مساحت‌ها مجذور نسبت اضلاع است: ۳² به ۵² = ۹ به ۲۵.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m8-07","grade":"8","subject":"math","chapter":"فصل ۱: گویا","chapterKey":"0","skill":"جمع کسر","difficulty":"سخت","q":"حاصل ۱/۳ + ۱/۴ کدام است؟","options":["۷/۱۲","۱/۱۲","۲/۷","۵/۱۲"],"correct":0,"explain":"۴/۱۲ + ۳/۱۲ = ۷/۱۲.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-08","grade":"8","subject":"math","chapter":"فصل ۳: چندجمله‌ای","chapterKey":"0","skill":"ساده‌سازی","difficulty":"متوسط","q":"حاصل ۲x² + ۳x − x² + ۵x کدام است؟","options":["x² + ۲x","۳x² + ۸x","۲x² + ۸x","x² + ۸x"],"correct":3,"explain":"جمله‌های متشابه: ۲x² − x² = x² و ۳x + ۵x = ۸x.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m8-09","grade":"8","subject":"math","chapter":"فصل ۴: نامعادله","chapterKey":"0","skill":"حل نامعادله","difficulty":"سخت","q":"جواب x + ۳ > ۷ کدام است؟","options":["x > ۱۰","x < ۴","x > ۴","x < ۱۰"],"correct":2,"explain":"۳ را به طرف دیگر می‌بریم: x > ۷ − ۳ = ۴.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m8-10","grade":"8","subject":"math","chapter":"فصل ۵: مختصات","chapterKey":"0","skill":"نقطه","difficulty":"متوسط","q":"نقطه (−۲، ۳) در کدام ربع است؟","options":["چهارم","سوم","دوم","اول"],"correct":2,"explain":"x منفی و y مثبت است؛ این نقطه در ناحیهٔ دوم (بالا-چپ) قرار دارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m8-11","grade":"8","subject":"math","chapter":"فصل ۶: آمار","chapterKey":"0","skill":"میانگین","difficulty":"متوسط","q":"میانگین ۱۰، ۲۰، ۳۰ کدام است؟","options":["۶۰","۲۵","۱۵","۲۰"],"correct":3,"explain":"(۱۰+۲۰+۳۰) ÷ ۳ = ۲۰.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m8-12","grade":"8","subject":"math","chapter":"فصل ۲: هندسه","chapterKey":"0","skill":"فیثاغورس","difficulty":"سخت","q":"در مثلث قائم‌الزاویه با اضلاع ۳ و ۴، وتر؟","options":["۵","۱۲","۷","۶"],"correct":0,"explain":"وتر = √(۳²+۴²) = ۵.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-13","grade":"8","subject":"math","chapter":"فصل ۱: گویا","chapterKey":"0","skill":"ضرب کسر","difficulty":"متوسط","q":"حاصل (۲/۳) × (۳/۴) کدام است؟","options":["۵/۷","۶/۷","۱/۲","۱/۳"],"correct":2,"explain":"ضرب صورت‌ها و مخرج‌ها: (۲×۳)/(۳×۴) = ۶/۱۲ = ۱/۲.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m8-14","grade":"8","subject":"math","chapter":"فصل ۳: چندجمله‌ای","chapterKey":"0","skill":"مقدار عددی","difficulty":"سخت","q":"اگر x = ۲، مقدار x³ − ۳x + ۱؟","options":["۱","۳","۵","۷"],"correct":1,"explain":"۲³ − ۳×۲ + ۱ = ۸ − ۶ + ۱ = ۳.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m8-15","grade":"8","subject":"math","chapter":"فصل ۴: معادله","chapterKey":"0","skill":"معادله کسری","difficulty":"سخت","q":"جواب x/۲ + ۳ = ۷ کدام است؟","options":["۱۰","۸","۴","۶"],"correct":1,"explain":"x/۲ = ۷ − ۳ = ۴ ← x = ۸.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-16","grade":"8","subject":"math","chapter":"فصل ۵: بردار","chapterKey":"0","skill":"جمع بردار","difficulty":"متوسط","q":"بردار (۱،۲) + (۳،۴) برابر؟","options":["(۴،۲)","(۴،۶)","(۲،۶)","(۳،۵)"],"correct":1,"explain":"مؤلفه‌ها را جداگانه جمع کن: (۱+۳ ، ۲+۴) = (۴ ، ۶).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m8-17","grade":"8","subject":"math","chapter":"فصل ۶: احتمال","chapterKey":"0","skill":"پیشامد","difficulty":"سخت","q":"از یک پاکت با ۵ مهره قرمز و ۳ آبی، احتمال قرمز؟","options":["۳/۸","۵/۳","۱/۲","۵/۸"],"correct":3,"explain":"۵ مهرهٔ قرمز از ۸ مهره: ۵/۸.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-18","grade":"8","subject":"math","chapter":"فصل ۲: هندسه","chapterKey":"0","skill":"مساحت دایره","difficulty":"متوسط","q":"مساحت دایره به شعاع ۷ (π≈۲۲/۷)؟","options":["۴۴","۱۵۴","۷۷","۲۲"],"correct":1,"explain":"مساحت = π r² = (۲۲/۷)×۴۹ = ۱۵۴.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m8-19","grade":"8","subject":"math","chapter":"فصل ۱: گویا","chapterKey":"0","skill":"تقسیم کسر","difficulty":"سخت","q":"حاصل (۳/۴) ÷ (۱/۲) کدام است؟","options":["۳/۲","۳/۸","۱/۲","۶/۴"],"correct":0,"explain":"تقسیم یعنی ضرب در معکوس: (۳/۴)×(۲/۱) = ۶/۴ = ۳/۲.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-20","grade":"8","subject":"math","chapter":"فصل ۳: چندجمله‌ای","chapterKey":"0","skill":"فاکتورگیری","difficulty":"سخت","q":"عبارت ۲x + ۶ را فاکتورگیری کنید.","options":["۲x(۱ + ۳)","۶(x + ۱)","۲(x + ۳)","x(۲ + ۶)"],"correct":2,"explain":"۲ بین هر دو جمله مشترک است: ۲x + ۶ = ۲(x + ۳).","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-21","grade":"8","subject":"math","chapter":"فصل ۴: معادله","chapterKey":"0","skill":"سیستم ساده","difficulty":"سخت","q":"اگر x + y = ۱۰ و x − y = ۴، مقدار x؟","options":["۵","۸","۶","۷"],"correct":3,"explain":"دو معادله را جمع کن: ۲x = ۱۴ ← x = ۷.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m8-22","grade":"8","subject":"math","chapter":"فصل ۵: مختصات","chapterKey":"0","skill":"فاصله","difficulty":"سخت","q":"فاصله نقاط (۰،۰) و (۳،۴)؟","options":["۱","۷","۵","۱۲"],"correct":2,"explain":"فاصله = √(۳²+۴²) = ۵.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-23","grade":"8","subject":"math","chapter":"فصل ۶: آمار","chapterKey":"0","skill":"مد","difficulty":"متوسط","q":"مد اعداد ۲،۳،۳،۴،۵،۳؟","options":["۴","۳","۵","۲"],"correct":1,"explain":"مد یعنی پرتکرارترین مقدار؛ عدد ۳ سه بار آمده است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m8-24","grade":"8","subject":"math","chapter":"فصل ۲: هندسه","chapterKey":"0","skill":"حجم استوانه","difficulty":"سخت","q":"حجم استوانه شعاع ۲ ارتفاع ۵ (π≈۳) تقریباً؟","options":["۶۰","۳۰","۲۰","۴۰"],"correct":0,"explain":"V = π r² h = ۳×۴×۵ = ۶۰.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m8-25","grade":"8","subject":"math","chapter":"فصل ۱: گویا","chapterKey":"0","skill":"عدد مخلوط","difficulty":"متوسط","q":"عدد مخلوط «۳ و ۱/۲» به صورت کسر چیست؟","options":["۴/۲","۷/۲","۳/۲","۵/۲"],"correct":1,"explain":"۳ و ۱/۲ = (۳×۲ + ۱)/۲ = ۷/۲.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-01","grade":"9","subject":"math","chapter":"فصل ۱: مجموعه‌ها","chapterKey":"0","skill":"اشتراک","difficulty":"متوسط","q":"A={۱,۲,۳} B={۲,۳,۴} آنگاه A∩B؟","options":["{۲,۳}","∅","{۱,۲,۳,۴}","{۱,۴}"],"correct":0,"explain":"اشتراک یعنی عضوهای مشترک؛ ۲ و ۳ در هر دو مجموعه هستند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-02","grade":"9","subject":"math","chapter":"فصل ۲: اعداد حقیقی","chapterKey":"0","skill":"رادیکال","difficulty":"سخت","q":"√۵۰ ساده شده؟","options":["۲√۵","۲۵√۲","۱۰√۵","۵√۲"],"correct":3,"explain":"√۵۰ = √(۲۵×۲) = ۵√۲.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m9-03","grade":"9","subject":"math","chapter":"فصل ۴: معادله درجه ۲","chapterKey":"0","skill":"ریشه‌ها","difficulty":"سخت","q":"ریشه‌های x² − ۵x + ۶ = ۰؟","options":["۱ و ۶","۲ و ۳","۲ و −۳","−۲ و −۳"],"correct":1,"explain":"x² − ۵x + ۶ = (x−۲)(x−۳) ← ریشه‌ها ۲ و ۳.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m9-04","grade":"9","subject":"math","chapter":"فصل ۵: استدلال","chapterKey":"0","skill":"فیثاغورس","difficulty":"سخت","q":"در مثلث قائم‌الزاویه، مربع وتر برابر است با:","options":["مجموع مربعات دو ضلع دیگر","تفاضل مربعات","نصف مجموع","حاصل‌ضرب اضلاع"],"correct":0,"explain":"قضیهٔ فیثاغورس: مربع وتر = مجموع مربع‌های دو ضلع دیگر.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m9-05","grade":"9","subject":"math","chapter":"فصل ۶: آمار","chapterKey":"0","skill":"انحراف معیار","difficulty":"سخت","q":"اگر واریانس ۴ باشد، انحراف معیار؟","options":["۱","۲","۴","۱۶"],"correct":1,"explain":"انحراف معیار = جذر واریانس = √۴ = ۲.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m9-06","grade":"9","subject":"math","chapter":"فصل ۱: مجموعه‌ها","chapterKey":"0","skill":"اجتماع","difficulty":"متوسط","q":"A∪B برای A={۱,۲} B={۲,۳}؟","options":["{۱,۳}","{۲}","{۱,۲,۲,۳}","{۱,۲,۳}"],"correct":3,"explain":"اجتماع یعنی همهٔ عضوها بدون تکرار: {۱، ۲، ۳}.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-07","grade":"9","subject":"math","chapter":"فصل ۲: حقیقی","chapterKey":"0","skill":"مطلق","difficulty":"متوسط","q":"|−۵| کدام است؟","options":["۱","۰","−۵","۵"],"correct":3,"explain":"قدرمطلق فاصلهٔ عدد از صفر است و هیچ‌وقت منفی نیست: |−۵| = ۵.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-08","grade":"9","subject":"math","chapter":"فصل ۳: عبارت‌های جبری","chapterKey":"0","skill":"اتحاد","difficulty":"سخت","q":"(a+b)² برابر است با:","options":["۲a + ۲b","a² + b²","a² − b²","a² + ۲ab + b²"],"correct":3,"explain":"اتحاد مربع دو جمله‌ای: (a+b)² = a² + ۲ab + b².","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m9-09","grade":"9","subject":"math","chapter":"فصل ۴: درجه ۲","chapterKey":"0","skill":"دلتا","difficulty":"سخت","q":"برای x² − ۴x + ۴ = ۰ مقدار دلتا؟","options":["۸","۰","۱۶","۴"],"correct":1,"explain":"Δ = b² − ۴ac = ۱۶ − ۴×۱×۴ = ۰.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m9-10","grade":"9","subject":"math","chapter":"فصل ۵: هندسه","chapterKey":"0","skill":"تشابه","difficulty":"متوسط","q":"دو مثلث متشابه‌اند اگر:","options":["ارتفاع برابر","محیط برابر","مساحت برابر","زاویه‌های برابر داشته باشند"],"correct":3,"explain":"دو مثلث وقتی متشابه‌اند که زاویه‌های متناظرشان برابر باشد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-11","grade":"9","subject":"math","chapter":"فصل ۶: احتمال","chapterKey":"0","skill":"ترکیب","difficulty":"سخت","q":"تعداد راه‌های انتخاب ۲ نفر از ۵ نفر؟","options":["۲۰","۵","۲۵","۱۰"],"correct":3,"explain":"ترکیب: (۵×۴)/(۲×۱) = ۱۰.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m9-12","grade":"9","subject":"math","chapter":"فصل ۲: حقیقی","chapterKey":"0","skill":"گویا کردن","difficulty":"سخت","q":"۱/√۳ را گویا کنید.","options":["۳","√۳/۳","۱/۳","√۳"],"correct":1,"explain":"صورت و مخرج را در √۳ ضرب کن: √۳/۳.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m9-13","grade":"9","subject":"math","chapter":"فصل ۳: جبر","chapterKey":"0","skill":"ساده","difficulty":"متوسط","q":"۳x² − ۱۲x را فاکتورگیری؟","options":["x(۳x − ۱۲)","۳x²(۱ − ۴)","۳x(x − ۴)","۳(x² − ۴)"],"correct":2,"explain":"۳x در هر دو جمله هست: ۳x² − ۱۲x = ۳x(x − ۴).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-14","grade":"9","subject":"math","chapter":"فصل ۴: درجه ۲","chapterKey":"0","skill":"جمع ریشه‌ها","difficulty":"سخت","q":"در x² − ۷x + ۱۰ = ۰ جمع ریشه‌ها؟","options":["۱۰","−۱۷","۳","۷"],"correct":3,"explain":"مجموع ریشه‌ها = −b/a = ۷.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m9-15","grade":"9","subject":"math","chapter":"فصل ۵: هندسه","chapterKey":"0","skill":"مساحت","difficulty":"متوسط","q":"مساحت مثلث به قاعدة ۶ و ارتفاع ۴؟","options":["۱۰","۸","۱۲","۲۴"],"correct":2,"explain":"مساحت = (۶×۴)/۲ = ۱۲.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-16","grade":"9","subject":"math","chapter":"فصل ۱: مجموعه","chapterKey":"0","skill":"تفاضل","difficulty":"متوسط","q":"A−B برای A={۱,۲,۳} B={۲}؟","options":["{۲}","{۱,۳}","{۱,۲,۳}","∅"],"correct":1,"explain":"A − B یعنی عضوهای A که در B نیستند: {۱، ۳}.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-17","grade":"9","subject":"math","chapter":"فصل ۶: آمار","chapterKey":"0","skill":"میانه","difficulty":"متوسط","q":"میانه ۱،۳،۵،۷،۹؟","options":["۵","۹","۷","۳"],"correct":0,"explain":"عدد وسط داده‌های مرتب: ۵.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-18","grade":"9","subject":"math","chapter":"فصل ۲: حقیقی","chapterKey":"0","skill":"نامعادله","difficulty":"سخت","q":"جواب |x| < ۳ کدام است؟","options":["x = ۳","x < −۳","−۳ < x < ۳","x > ۳"],"correct":2,"explain":"|x| < ۳ یعنی فاصلهٔ x از صفر کمتر از ۳ است: −۳ < x < ۳.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"m9-19","grade":"9","subject":"math","chapter":"فصل ۳: اتحاد","chapterKey":"0","skill":"مربع تفاضل","difficulty":"سخت","q":"(a−b)² برابر؟","options":["a² − ۲ab + b²","a² + b²","a² + ۲ab + b²","a² − b²"],"correct":0,"explain":"(a−b)² = a² − ۲ab + b².","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m9-20","grade":"9","subject":"math","chapter":"فصل ۴: درجه ۲","chapterKey":"0","skill":"حاصل‌ضرب ریشه‌ها","difficulty":"سخت","q":"در x² + ۵x + ۶ = ۰ حاصل‌ضرب ریشه‌ها؟","options":["۶","۱۱","۱","۵"],"correct":0,"explain":"حاصل‌ضرب ریشه‌ها = c/a = ۶.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"m9-21","grade":"9","subject":"math","chapter":"فصل ۵: استدلال","chapterKey":"0","skill":"قضیه","difficulty":"متوسط","q":"در مثلث قائم‌الزاویه، زاویه قائمه؟","options":["۶۰","۴۵","۹۰ درجه","۳۰"],"correct":2,"explain":"زاویهٔ قائمه ۹۰ درجه است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"m9-22","grade":"9","subject":"math","chapter":"فصل ۶: احتمال","chapterKey":"0","skill":"مستقل","difficulty":"سخت","q":"اگر دو پیشامد مستقل باشند، احتمال رخ دادن هر دو با هم برابر است با:","options":["مجموع احتمال‌ها","تفاضل احتمال‌ها","نصف مجموع احتمال‌ها","حاصل‌ضرب احتمال‌ها"],"correct":3,"explain":"برای پیشامدهای مستقل: P(A∩B) = P(A) × P(B).","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s7-01","grade":"7","subject":"science","chapter":"فصل ۸: انرژی","chapterKey":"0","skill":"تبدیل انرژی","difficulty":"متوسط","q":"در آبشار انرژی پتانسیل عمدتاً به چه تبدیل می‌شود؟","options":["هسته‌ای","جنبشی","شیمیایی","الکتریکی"],"correct":1,"explain":"در آبشار، آب از ارتفاع می‌افتد؛ انرژی پتانسیل گرانشی آن کم می‌شود و به انرژی جنبشی (حرکتی) تبدیل می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-02","grade":"7","subject":"science","chapter":"فصل ۸: انرژی","chapterKey":"0","skill":"پایستگی","difficulty":"سخت","q":"انرژی به وجود نمی‌آید و از بین نمی‌رود، فقط ...","options":["افزایش می‌یابد","تبدیل می‌شود","کاهش می‌یابد","ناپدید می‌شود"],"correct":1,"explain":"قانون پایستگی انرژی: مجموع انرژی ثابت می‌ماند و فقط از یک شکل به شکل دیگر تبدیل می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s7-03","grade":"7","subject":"science","chapter":"فصل ۹: منابع انرژی","chapterKey":"0","skill":"تجدیدپذیر","difficulty":"متوسط","q":"کدام منبع تجدیدپذیر است؟","options":["گاز طبیعی","نفت","خورشید","زغال‌سنگ"],"correct":2,"explain":"خورشید، باد و آب جاری با مصرف تمام نمی‌شوند و تجدیدپذیرند؛ نفت و زغال‌سنگ تجدیدناپذیرند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-04","grade":"7","subject":"science","chapter":"فصل ۳: اتم","chapterKey":"0","skill":"ساختار","difficulty":"سخت","q":"ذره با بار منفی اطراف هسته؟","options":["هسته","نوترون","پروتون","الکترون"],"correct":3,"explain":"الکترون‌ها بار منفی دارند و در ابر الکترونی دور هستهٔ اتم می‌چرخند.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s7-05","grade":"7","subject":"science","chapter":"فصل ۵: یاخته","chapterKey":"0","skill":"سلول","difficulty":"متوسط","q":"واحد ساختمانی موجودات زنده؟","options":["اندام","یاخته","بافت","دستگاه"],"correct":1,"explain":"یاخته (سلول) کوچک‌ترین واحد ساختار و عمل در همهٔ موجودات زنده است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-06","grade":"7","subject":"science","chapter":"فصل ۱۰: گرما","chapterKey":"0","skill":"انتقال","difficulty":"متوسط","q":"کدام روش انتقال گرما در خلأ ممکن است؟","options":["رسانش","تابش","هیچ‌کدام","همرفت"],"correct":1,"explain":"گرما در خلأ فقط با تابش (مثل نور خورشید) منتقل می‌شود؛ رسانش و همرفت به ماده نیاز دارند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-07","grade":"7","subject":"science","chapter":"فصل ۱: ماده","chapterKey":"0","skill":"حالت","difficulty":"متوسط","q":"کدام حالت ماده شکل و حجم ثابت دارد؟","options":["پلاسما","گاز","جامد","مایع"],"correct":2,"explain":"در حالت جامد ذرات محکم کنار هم‌اند، پس هم شکل و هم حجم ثابت است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-08","grade":"7","subject":"science","chapter":"فصل ۲: مخلوط","chapterKey":"0","skill":"جداسازی","difficulty":"سخت","q":"برای جدا کردن براده آهن از خاک اره؟","options":["آهن‌ربا","صاف‌کردن","تبخیر","تقطیر"],"correct":0,"explain":"آهن‌ربا براده آهن را جذب می‌کند ولی خاک اره را نه؛ پس با آهن‌ربا جدایشان می‌کنیم.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s7-09","grade":"7","subject":"science","chapter":"فصل ۴: نور","chapterKey":"0","skill":"بازتاب","difficulty":"متوسط","q":"زاویه تابش و بازتاب در سطح صاف؟","options":["دو برابر","مکمل","متمم","برابرند"],"correct":3,"explain":"قانون بازتاب: زاویهٔ تابش همیشه با زاویهٔ بازتاب برابر است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-10","grade":"7","subject":"science","chapter":"فصل ۶: نیرو","chapterKey":"0","skill":"اصطکاک","difficulty":"متوسط","q":"نیرویی که حرکت را مخالف است؟","options":["اصطکاک","مغناطیس","الکتریکی","گرانش"],"correct":0,"explain":"اصطکاک نیرویی است که در خلاف جهت حرکت (یا تمایل به حرکت) دو سطح وارد می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-11","grade":"7","subject":"science","chapter":"فصل ۷: فشار","chapterKey":"0","skill":"فشار","difficulty":"سخت","q":"فشار با افزایش سطح تماس چه می‌شود؟","options":["ثابت","صفر","کاهش","افزایش"],"correct":2,"explain":"فشار = نیرو ÷ سطح؛ با بزرگ‌تر شدن سطح تماس (در نیروی ثابت) فشار کم می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s7-12","grade":"7","subject":"science","chapter":"فصل ۸: انرژی","chapterKey":"0","skill":"انرژی جنبشی","difficulty":"سخت","q":"انرژی جنبشی به چه بستگی دارد؟","options":["حجم","فقط ارتفاع","فقط جرم","جرم و سرعت"],"correct":3,"explain":"انرژی جنبشی از رابطهٔ ½mv² به دست می‌آید، پس به جرم و سرعت بستگی دارد.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s7-13","grade":"7","subject":"science","chapter":"فصل ۹: منابع","chapterKey":"0","skill":"سوخت فسیلی","difficulty":"متوسط","q":"کدام سوخت فسیلی است؟","options":["باد","آب","خورشید","نفت"],"correct":3,"explain":"نفت، گاز و زغال‌سنگ سوخت‌های فسیلی‌اند که میلیون‌ها سال طول کشیده تا ساخته شوند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-14","grade":"7","subject":"science","chapter":"فصل ۳: اتم","chapterKey":"0","skill":"پروتون","difficulty":"متوسط","q":"بار پروتون؟","options":["متغیر","مثبت","خنثی","منفی"],"correct":1,"explain":"پروتون در هستهٔ اتم است و بار مثبت دارد؛ نوترون خنثی و الکترون منفی است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-15","grade":"7","subject":"science","chapter":"فصل ۵: بافت","chapterKey":"0","skill":"بافت گیاهی","difficulty":"سخت","q":"بافت استحکامی در گیاهان؟","options":["آوند","کلانشیم و اسکلرانشیم","پارانشیم","اپیدرم"],"correct":1,"explain":"کلانشیم و اسکلرانشیم بافت‌هایی هستند که استحکام و پایداری گیاه را تأمین می‌کنند.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s7-16","grade":"7","subject":"geo","chapter":"فصل ۱۰: گرما","chapterKey":"0","skill":"ظرفیت گرمایی","difficulty":"سخت","q":"مقدار گرمای لازم برای افزایش ۱ درجه یک گرم ماده؟","options":["دما","انرژی درونی","ظرفیت گرمایی ویژه","گرمای نهان"],"correct":2,"explain":"ظرفیت گرمایی ویژه یعنی گرمای لازم برای بالا بردن دمای ۱ گرم از یک ماده به اندازهٔ ۱ درجه.","tags":["خرداد","نمونه دولتی"]},{"id":"s7-17","grade":"7","subject":"science","chapter":"فصل ۴: نور","chapterKey":"0","skill":"شکست","difficulty":"متوسط","q":"نور از هوا به آب وارد شود چه می‌شود؟","options":["ناپدید","سرعت بیشتر","می‌شکند","بازمی‌تابد"],"correct":2,"explain":"وقتی نور از محیطی به محیط دیگر با چگالی نوری متفاوت می‌رود، مسیرش خم می‌شود؛ به این پدیده شکست می‌گویند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-18","grade":"7","subject":"science","chapter":"فصل ۶: نیرو","chapterKey":"0","skill":"وزن","difficulty":"متوسط","q":"وزن چیست؟","options":["چگالی","نیروی گرانش زمین","فشار","جرم"],"correct":1,"explain":"وزن همان نیرویی است که زمین (یا هر سیاره) به جسم وارد می‌کند: W = mg.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s7-19","grade":"7","subject":"science","chapter":"فصل ۱: چگالی","chapterKey":"0","skill":"چگالی","difficulty":"سخت","q":"چگالی = جرم ÷ ؟","options":["مساحت","طول","حجم","زمان"],"correct":2,"explain":"چگالی = جرم ÷ حجم؛ یعنی جرم هر واحد حجم ماده.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s7-20","grade":"7","subject":"science","chapter":"فصل ۲: محلول","chapterKey":"0","skill":"محلول","difficulty":"متوسط","q":"در محلول آب‌نمک، نمک چیست؟","options":["کاتالیزور","حلال","حل‌شونده","رسوب"],"correct":2,"explain":"در محلول، ماده‌ای که کمتر است و حل می‌شود (نمک) حل‌شونده و آب حلّال است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-01","grade":"8","subject":"science","chapter":"فصل ۱: مخلوط","chapterKey":"0","skill":"جداسازی","difficulty":"متوسط","q":"جدا کردن نمک از آب دریا؟","options":["آهن‌ربا","صاف‌کردن","دست‌چین","تبخیر"],"correct":3,"explain":"آب دریا را گرم می‌کنیم تا آب تبخیر شود؛ نمک که تبخیر نمی‌شود ته ظرف می‌ماند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-02","grade":"8","subject":"science","chapter":"فصل ۳: اتم","chapterKey":"0","skill":"عدد اتمی","difficulty":"سخت","q":"عدد اتمی برابر تعداد؟","options":["پروتون‌ها","نوترون‌ها","الکترون+نوترون","فقط الکترون"],"correct":0,"explain":"عدد اتمی یعنی تعداد پروتون‌های هسته؛ هویت هر عنصر را همین عدد مشخص می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s8-03","grade":"8","subject":"science","chapter":"فصل ۴: تنظیم عصبی","chapterKey":"0","skill":"نورون","difficulty":"سخت","q":"پیام عصبی از طریق؟","options":["نورون","هورمون","لنف","خون"],"correct":0,"explain":"یاختهٔ عصبی (نورون) پیام‌ها را به شکل تکانهٔ الکتریکی در بدن منتقل می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s8-04","grade":"8","subject":"science","chapter":"فصل ۹: الکتریسیته","chapterKey":"0","skill":"جریان","difficulty":"متوسط","q":"واحد شدت جریان؟","options":["اهم","آمپر","ولت","وات"],"correct":1,"explain":"شدت جریان الکتریکی را با آمپر (A) اندازه می‌گیرند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-05","grade":"8","subject":"science","chapter":"فصل ۱۴: نور","chapterKey":"0","skill":"بازتاب","difficulty":"متوسط","q":"زاویه تابش و بازتاب؟","options":["دو برابر","برابر","متمم","مکمل"],"correct":1,"explain":"طبق قانون بازتاب، زاویهٔ تابش و زاویهٔ بازتاب با هم برابرند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-06","grade":"8","subject":"science","chapter":"فصل ۲: تغییر شیمیایی","chapterKey":"0","skill":"واکنش","difficulty":"سخت","q":"نشانه واکنش شیمیایی؟","options":["هیچ","فقط گرم شدن","فقط سرد شدن","تولید گاز یا رسوب یا تغییر رنگ"],"correct":3,"explain":"تولید گاز، تشکیل رسوب، تغییر رنگ یا تغییر دمای محسوس از نشانه‌های وقوع واکنش شیمیایی است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s8-07","grade":"8","subject":"science","chapter":"فصل ۵: حس و حرکت","chapterKey":"0","skill":"عضله","difficulty":"متوسط","q":"عضله اسکلتی تحت کنترل؟","options":["غیرارادی","هورمونی","ارادی","انعکاسی فقط"],"correct":2,"explain":"ماهیچهٔ اسکلتی با اراده و تحت کنترل ما حرکت می‌کند، مثل ماهیچهٔ دست و پا.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-08","grade":"8","subject":"science","chapter":"فصل ۶: هورمون","chapterKey":"0","skill":"غده","difficulty":"سخت","q":"غده هیپوفیز کجا است؟","options":["گردن","زیر مغز","شکم","قفسه سینه"],"correct":1,"explain":"غدهٔ هیپوفیز، به اندازهٔ یک نخود، درست زیر مغز قرار دارد و غدد دیگر را تنظیم می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s8-09","grade":"8","subject":"geo","chapter":"فصل ۱۰: مغناطیس","chapterKey":"0","skill":"قطب","difficulty":"متوسط","q":"قطب‌های همنام آهن‌ربا؟","options":["خنثی","متغیر","همدیگر را می‌رانند","جذب می‌کنند"],"correct":2,"explain":"قطب‌های همنام آهن‌ربا (N با N یا S با S) یکدیگر را دفع و قطب‌های ناهمنام جذب می‌کنند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-10","grade":"8","subject":"science","chapter":"فصل ۱۱: کانی","chapterKey":"0","skill":"کانی","difficulty":"متوسط","q":"کانی‌ها مواد طبیعی ... هستند.","options":["آلی","گیاهی","معدنی","حیوانی"],"correct":2,"explain":"کانی‌ها مواد طبیعی و معدنی با ترکیب شیمیایی مشخص‌اند که سنگ‌ها را می‌سازند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-11","grade":"8","subject":"science","chapter":"فصل ۱۲: سنگ","chapterKey":"0","skill":"سنگ آذرین","difficulty":"سخت","q":"سنگ‌های آذرین از چه تشکیل می‌شوند؟","options":["ماگما یا گدازه","رسوب","فشار و حرارت","باد"],"correct":0,"explain":"سنگ‌های آذرین از سرد و سخت شدن ماگما (زیر زمین) یا گدازه (روی زمین) ساخته می‌شوند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s8-12","grade":"8","subject":"science","chapter":"فصل ۱۳: هوازدگی","chapterKey":"0","skill":"هوازدگی","difficulty":"متوسط","q":"شکستن سنگ‌ها توسط آب و باد؟","options":["فرسایش","آتشفشان","هوازدگی","رسوب‌گذاری"],"correct":2,"explain":"هوازدگی یعنی خرد شدن سنگ‌ها در اثر آب، باد، یخ‌زدن و عوامل دیگر.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-13","grade":"8","subject":"science","chapter":"فصل ۱۵: شکست نور","chapterKey":"0","skill":"عدسی","difficulty":"سخت","q":"عدسی محدب پرتوها را؟","options":["واگرا","جذب","منعکس","همگرا می‌کند"],"correct":3,"explain":"عدسی محدب (کانونی) پرتوهای موازی را در یک نقطه همگرا می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s8-14","grade":"8","subject":"science","chapter":"فصل ۳: اتم","chapterKey":"0","skill":"نوترون","difficulty":"متوسط","q":"نوترون بار؟","options":["متغیر","خنثی","منفی","مثبت"],"correct":1,"explain":"نوترون در هستهٔ اتم است و بار الکتریکی ندارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-15","grade":"8","subject":"science","chapter":"فصل ۴: مغز","chapterKey":"0","skill":"مخ","difficulty":"سخت","q":"مرکز تفکر و حافظه؟","options":["مخچه","بصل‌النخاع","مخ","نخاع"],"correct":2,"explain":"مخ بزرگ‌ترین بخش مغز است و مرکز تفکر، حافظه و یادگیری محسوب می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s8-16","grade":"8","subject":"science","chapter":"فصل ۹: مدار","chapterKey":"0","skill":"مقاومت","difficulty":"متوسط","q":"واحد مقاومت الکتریکی؟","options":["وات","آمپر","ولت","اهم"],"correct":3,"explain":"مقاومت الکتریکی با اهم (Ω) سنجیده می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-17","grade":"8","subject":"science","chapter":"فصل ۱: مخلوط","chapterKey":"0","skill":"همگن","difficulty":"متوسط","q":"مخلوط همگن مثال؟","options":["آهن و گوگرد","آب و روغن","آب‌نمک","خاک و شن"],"correct":2,"explain":"در مخلوط همگن اجزا یکنواخت‌اند و از هم تشخیص داده نمی‌شوند؛ آب‌نمک مثال خوبی است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s8-18","grade":"8","subject":"science","chapter":"فصل ۲: اکسید","chapterKey":"0","skill":"اکسایش","difficulty":"سخت","q":"زنگ زدن آهن نوعی؟","options":["احیا","اکسایش","تقطیر","تبخیر"],"correct":1,"explain":"زنگ زدن یعنی ترکیب آهن با اکسیژن و رطوبت هوا؛ این واکنش اکسایش است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s9-01","grade":"9","subject":"science","chapter":"فصل ۱: مواد","chapterKey":"0","skill":"خواص","difficulty":"متوسط","q":"تشخیص فلز از نافلز بهتر با؟","options":["رسانایی الکتریکی","بو","رنگ","طعم"],"correct":0,"explain":"فلزها رسانای خوب جریان الکتریکی‌اند ولی بیشتر نافلزها رسانا نیستند؛ پس رسانایی راه خوبی برای تشخیص است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s9-02","grade":"9","subject":"science","chapter":"فصل ۵: نیرو","chapterKey":"0","skill":"نیوتن ۲","difficulty":"سخت","q":"شتاب با نیرو چه رابطه‌ای دارد؟","options":["مربع","مستقیم","هیچ","معکوس"],"correct":1,"explain":"طبق قانون دوم نیوتن F = ma؛ در جرم ثابت، شتاب با نیرو رابطهٔ مستقیم دارد.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s9-03","grade":"9","subject":"science","chapter":"فصل ۸: فشار","chapterKey":"0","skill":"مایعات","difficulty":"سخت","q":"فشار در عمق مایع بستگی به؟","options":["فقط سطح","چگالی و عمق","فقط حجم","جرم کل"],"correct":1,"explain":"فشار مایع از P = ρgh به دست می‌آید؛ یعنی به چگالی مایع و عمق بستگی دارد.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s9-04","grade":"9","subject":"science","chapter":"فصل ۲: جدول تناوبی","chapterKey":"0","skill":"گروه","difficulty":"متوسط","q":"عناصر یک گروه خواص شیمیایی؟","options":["متفاوت","مخالف","مشابه","تصادفی"],"correct":2,"explain":"عنصرهای هر گروه جدول تناوبی تعداد الکترون ظرفیت یکسان دارند، پس خواص شیمیایی مشابه‌اند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s9-05","grade":"9","subject":"science","chapter":"فصل ۳: پیوند","chapterKey":"0","skill":"یونی","difficulty":"سخت","q":"پیوند بین فلز و نافلز معمولاً؟","options":["یونی","فلزی","هیدروژنی","کووالانسی"],"correct":0,"explain":"فلز الکترون از دست می‌دهد و نافلز می‌گیرد؛ در نتیجه یون‌ها پدید می‌آیند و پیوند یونی شکل می‌گیرد.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s9-06","grade":"9","subject":"science","chapter":"فصل ۴: حرکت","chapterKey":"0","skill":"شتاب","difficulty":"متوسط","q":"شتاب = تغییر سرعت ÷ ؟","options":["جرم","زمان","نیرو","مسافت"],"correct":1,"explain":"شتاب یعنی تغییر سرعت در واحد زمان: a = Δv ÷ Δt.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s9-07","grade":"9","subject":"science","chapter":"فصل ۶: کار و انرژی","chapterKey":"0","skill":"کار","difficulty":"سخت","q":"کار = نیرو × ؟","options":["جرم","زمان","جابه‌جایی در جهت نیرو","سرعت"],"correct":2,"explain":"کار برابر است با نیرو ضرب‌در جابه‌جایی در راستای همان نیرو: W = F·d.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"s9-08","grade":"9","subject":"science","chapter":"فصل ۷: گرما","chapterKey":"0","skill":"انبساط","difficulty":"متوسط","q":"فلزات با گرم شدن؟","options":["منقبض","منبسط می‌شوند","چگالی زیاد","جرم کم"],"correct":1,"explain":"با گرم شدن، ذرات فلز بیشتر نوسان می‌کنند و فلز منبسط می‌شود (افزایش طول و حجم).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s9-09","grade":"9","subject":"science","chapter":"فصل ۹: الکتریسیته","chapterKey":"0","skill":"قدرت","difficulty":"سخت","q":"توان الکتریکی واحد؟","options":["اهم","وات","آمپر","ولت"],"correct":1,"explain":"توان الکتریکی (انرژی در هر ثانیه) با وات (W) سنجیده می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s9-10","grade":"9","subject":"science","chapter":"فصل ۱۰: مغناطیس","chapterKey":"0","skill":"القایی","difficulty":"متوسط","q":"جریان القایی با تغییر؟","options":["میدان مغناطیسی","دما","جرم","فشار"],"correct":0,"explain":"طبق قانون القای فاراده، تغییر میدان مغناطیسی در یک مدار، جریان القایی ایجاد می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s9-11","grade":"9","subject":"science","chapter":"فصل ۱: واکنش","chapterKey":"0","skill":"قانون بقای جرم","difficulty":"سخت","q":"در واکنش شیمیایی جرم کل؟","options":["زیاد می‌شود","صفر","کم می‌شود","ثابت می‌ماند"],"correct":3,"explain":"قانون پایستگی جرم: در واکنش شیمیایی، جرم کل مواد اولیه با جرم فراورده‌ها برابر است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s9-12","grade":"9","subject":"science","chapter":"فصل ۵: گرانش","chapterKey":"0","skill":"شتاب گرانش","difficulty":"متوسط","q":"شتاب گرانش زمین تقریباً؟","options":["۵","۱۰ m/s²","۲۰","۱"],"correct":1,"explain":"شتاب گرانش نزدیک سطح زمین حدود ۹٫۸ و در محاسبات ساده ۱۰ متر بر مجذور ثانیه است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s9-13","grade":"9","subject":"science","chapter":"فصل ۸: ارشمیدس","chapterKey":"0","skill":"نیروی شناوری","difficulty":"سخت","q":"نیروی شناوری برابر وزن؟","options":["ظرف","هوا","مایع جابه‌جا شده","جسم"],"correct":2,"explain":"اصل ارشمیدس: نیروی شناوری برابر وزن مایعی است که جسم جابه‌جا می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"s9-14","grade":"9","subject":"science","chapter":"فصل ۲: عنصر","chapterKey":"0","skill":"ایزوتوپ","difficulty":"متوسط","q":"ایزوتوپ‌ها تعداد پروتون مساوی و نوترون؟","options":["متفاوت","صفر","مساوی","دوبرابر"],"correct":0,"explain":"ایزوتوپ‌ها اتم‌های یک عنصرند: پروتون یکسان ولی نوترون متفاوت.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"s9-15","grade":"9","subject":"science","chapter":"فصل ۶: ماشین","chapterKey":"0","skill":"بازده","difficulty":"سخت","q":"بازده ماشین همیشه؟","options":["بیشتر","صفر","۱۰۰٪","کمتر از ۱۰۰٪"],"correct":3,"explain":"به دلیل اتلاف انرژی (مثلاً به شکل گرما)، بازده هیچ ماشین واقعی به ۱۰۰٪ نمی‌رسد.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"l7-02","grade":"7","subject":"literature","chapter":"دستور","chapterKey":"0","skill":"نقش","difficulty":"سخت","q":"در «علی کتاب را داد» کتاب چه نقشی دارد؟","options":["مسند","متمم","مفعول","نهاد"],"correct":2,"explain":"مفعول بخشی از جمله است که فعل روی آن انجام می‌شود؛ «چه چیزی را داد؟ ← کتاب را».","tags":["خرداد","نمونه دولتی"]},{"id":"l7-03","grade":"7","subject":"literature","chapter":"املا","chapterKey":"0","skill":"املا","difficulty":"متوسط","q":"کدام املا درست است؟","options":["صبر","سپر","سبر","صپر"],"correct":0,"explain":"«صبر» (با ص) به معنی شکیبایی است؛ «سبر» نادرست است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l7-04","grade":"7","subject":"literature","chapter":"تاریخ ادبیات","chapterKey":"0","skill":"شاعر","difficulty":"متوسط","q":"نویسنده گلستان؟","options":["سعدی","حافظ","مولوی","فردوسی"],"correct":0,"explain":"گلستان، اثر مشهور سعدی شیرازی (قرن هفتم) است و به نثر و نظم نوشته شده.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l7-05","grade":"7","subject":"literature","chapter":"آرایه","chapterKey":"0","skill":"تشبیه","difficulty":"سخت","q":"در «روی او ماه است» چه آرایه‌ای است؟","options":["استعاره","کنایه","تشبیه","جناس"],"correct":2,"explain":"وقتی چیزی به چیز دیگر مانند می‌شود، تشبیه داریم؛ اینجا «او» به «ماه» مانند شده.","tags":["خرداد","نمونه دولتی"]},{"id":"l7-06","grade":"7","subject":"literature","chapter":"دستور","chapterKey":"0","skill":"فعل","difficulty":"متوسط","q":"بن ماضی «رفتن»؟","options":["می‌رود","برود","رفت","رو"],"correct":2,"explain":"بن ماضی از حذف «ـن» مصدر به دست می‌آید: رفتن ← رفت.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l7-07","grade":"7","subject":"literature","chapter":"معنی","chapterKey":"0","skill":"واژه","difficulty":"متوسط","q":"معنی «صبا»؟","options":["باد بهاری","باران","صبح","شب"],"correct":0,"explain":"«صبا» نسیم ملایم و خوشِ بهاری است که در شعر پیام‌رسان عاشقان است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l7-08","grade":"7","subject":"literature","chapter":"آرایه","chapterKey":"0","skill":"جناس","difficulty":"سخت","q":"جناس در کدام است؟","options":["آب و آتش","کتاب و دفتر","شیر و شیر","گل و باغ"],"correct":2,"explain":"جناس تام یعنی دو واژه شبیه هم‌اند ولی معنا فرق دارد؛ شیر (حیوان) و شیر (نوشیدنی).","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"l7-09","grade":"7","subject":"literature","chapter":"دستور","chapterKey":"0","skill":"قید","difficulty":"متوسط","q":"قید در جمله «او سریع دوید»؟","options":["دوید","سریع","جمله","او"],"correct":1,"explain":"«سریع» چگونگی انجام فعل «دوید» را بیان می‌کند، پس قید است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l7-10","grade":"7","subject":"literature","chapter":"نثر","chapterKey":"0","skill":"نوع","difficulty":"متوسط","q":"گلستان چه نوع نثری دارد؟","options":["مسجع","ساده","کهن خشک","جدید"],"correct":0,"explain":"نثر مسجع نثری است که جمله‌ها پایان‌های هم‌آهنگ دارند؛ گلستان از نمونه‌های معروف آن است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l7-11","grade":"7","subject":"literature","chapter":"شعر","chapterKey":"0","skill":"وزن","difficulty":"سخت","q":"وزن شعر فارسی بر پایه؟","options":["ردیف","هجا","تکیه","قافیه فقط"],"correct":1,"explain":"وزن شعر فارسی بر پایهٔ هجاهای کوتاه و بلند و آرایش آن‌ها شکل می‌گیرد.","tags":["خرداد","نمونه دولتی"]},{"id":"l7-12","grade":"7","subject":"literature","chapter":"آرایه","chapterKey":"0","skill":"کنایه","difficulty":"متوسط","q":"«دل به دریا زدن» کنایه از؟","options":["شنا","ترس","خواب","ریسک کردن"],"correct":3,"explain":"«دل به دریا زدن» یعنی با شجاعت و پذیرفتن خطر وارد کاری شدن.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l8-01","grade":"8","subject":"literature","chapter":"آرایه‌ها","chapterKey":"0","skill":"استعاره","difficulty":"سخت","q":"کدام استعاره دارد؟","options":["ماه آمد و گل‌ها شکفتند","کتاب روی میز است","او دوید","آب سرد است"],"correct":0,"explain":"در «گل‌ها شکفتند» همراه ماه، عناصر طبیعت جان‌دار شده‌اند و به جای تشبیه، استعاره ساخته می‌شود.","tags":["خرداد","نمونه دولتی"]},{"id":"l8-02","grade":"8","subject":"literature","chapter":"دستور","chapterKey":"0","skill":"نهاد","difficulty":"متوسط","q":"نهاد در «دانش‌آموزان درس خواندند»؟","options":["درس","خواندند","دانش‌آموزان","هیچ"],"correct":2,"explain":"نهاد انجام‌دهندهٔ کار است؛ «چه کسی خواند؟ ← دانش‌آموزان».","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l8-03","grade":"8","subject":"literature","chapter":"تاریخ","chapterKey":"0","skill":"سبک","difficulty":"متوسط","q":"سبک عراقی مربوط به؟","options":["صائب","سعدی و حافظ","فردوسی","نیما"],"correct":1,"explain":"در سبک عراقی (قرن ۷ و ۸) غزل عاشقانه و عرفانی رواج یافت و سعدی و حافظ از شاخص‌ترین شاعران آن‌اند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l8-04","grade":"8","subject":"literature","chapter":"آرایه","chapterKey":"0","skill":"ایهام","difficulty":"سخت","q":"ایهام یعنی؟","options":["کنایه","جناس","دو معنی داشتن واژه","تشبیه"],"correct":2,"explain":"در ایهام، واژه دو معنی دارد (نزدیک و دور) و هر دو در ذهن خواننده می‌آید.","tags":["خرداد","نمونه دولتی"]},{"id":"l8-05","grade":"8","subject":"literature","chapter":"معنی","chapterKey":"0","skill":"واژه","difficulty":"متوسط","q":"«طرب» یعنی؟","options":["خواب","شادی","ترس","غم"],"correct":1,"explain":"«طرب» به معنی شادی و سرور است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l8-06","grade":"8","subject":"literature","chapter":"دستور","chapterKey":"0","skill":"متمم","difficulty":"سخت","q":"متمم با چه حرفی می‌آید؟","options":["هیچ","حرف ربط","نشانه مفعولی","حرف اضافه"],"correct":3,"explain":"متمم کلمه‌ای است که همراه حرف اضافه (به، از، در، با...) می‌آید.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"l8-07","grade":"8","subject":"literature","chapter":"شعر","chapterKey":"0","skill":"قافیه","difficulty":"متوسط","q":"قافیه چیست؟","options":["ردیف","آرایه","وزن","واژه‌های هم‌آهنگ پایان مصراع"],"correct":3,"explain":"قافیه یعنی تکرار واژه‌های هم‌آهنگ در پایان مصراع‌ها یا بیت‌ها.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l8-08","grade":"8","subject":"literature","chapter":"نثر","chapterKey":"0","skill":"گلستان","difficulty":"متوسط","q":"باب اول گلستان درباره؟","options":["طنز","عشق","سیرت پادشاهان","عرفان"],"correct":2,"explain":"باب اول گلستان «در سیرت پادشاهان» است؛ باب‌های دیگر دربارهٔ اخلاق درویشان، قناعت، خاموشی و ... است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l8-09","grade":"8","subject":"literature","chapter":"آرایه","chapterKey":"0","skill":"مراعات نظیر","difficulty":"متوسط","q":"مراعات نظیر یعنی؟","options":["تضاد","آوردن واژه‌های مرتبط","جناس","تشبیه"],"correct":1,"explain":"مراعات نظیر آوردن چند واژهٔ مرتبط از یک مجموعه است، مثل «گل، بلبل، باغ».","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l8-10","grade":"8","subject":"literature","chapter":"دستور","chapterKey":"0","skill":"صفت","difficulty":"متوسط","q":"صفت بیانی مثال؟","options":["کتاب را","گل زیبا","در خانه","او رفت"],"correct":1,"explain":"صفت بیانی ویژگی اسم را بیان می‌کند؛ «زیبا» دربارهٔ «گل» ویژگی می‌گوید.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l8-11","grade":"8","subject":"literature","chapter":"تاریخ","chapterKey":"0","skill":"شاهنامه","difficulty":"سخت","q":"شاهنامه اثر؟","options":["حافظ","سعدی","فردوسی","مولوی"],"correct":2,"explain":"شاهنامه، حماسهٔ بزرگ ملی ایران، سرودهٔ حکیم ابوالقاسم فردوسی است.","tags":["خرداد","نمونه دولتی"]},{"id":"l8-12","grade":"8","subject":"literature","chapter":"آرایه","chapterKey":"0","skill":"حس‌آمیزی","difficulty":"سخت","q":"«بوی سخت» چه آرایه‌ای؟","options":["حس‌آمیزی","کنایه","استعاره","تشبیه"],"correct":0,"explain":"آمیختن دو حس متفاوت (بویایی با لامسه/چشایی) حس‌آمیزی نام دارد.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"l9-01","grade":"9","subject":"literature","chapter":"تاریخ ادبیات","chapterKey":"0","skill":"سبک","difficulty":"متوسط","q":"سبک خراسانی مربوط به؟","options":["معاصر","قاجار","صفوی","سامانی و غزنوی"],"correct":3,"explain":"سبک خراسانی در قرن ۴ و ۵ در دورهٔ سامانیان و غزنویان شکل گرفت.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l9-02","grade":"9","subject":"literature","chapter":"آرایه","chapterKey":"0","skill":"تلمیح","difficulty":"سخت","q":"تلمیح اشاره به؟","options":["کنایه","داستان یا آیه معروف","جناس","تشبیه"],"correct":1,"explain":"تلمیح یعنی اشاره به داستان، آیه، حدیث یا افسانه‌ای معروف در لابه‌لای شعر یا سخن.","tags":["خرداد","نمونه دولتی"]},{"id":"l9-03","grade":"9","subject":"literature","chapter":"دستور","chapterKey":"0","skill":"نقش","difficulty":"متوسط","q":"مسند در جمله اسنادی؟","options":["بخش خبری بعد از فعل ربطی","مفعول","قید","نهاد"],"correct":0,"explain":"مسند خبری است که دربارهٔ نهاد با فعل ربطی (است، شد، بود...) گفته می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l9-04","grade":"9","subject":"literature","chapter":"شعر","chapterKey":"0","skill":"نیمایی","difficulty":"متوسط","q":"شعر نیمایی ویژگی؟","options":["وزن سنتی کامل","فقط قافیه","بدون وزن","وزن آزادتر و قافیه اختیاری"],"correct":3,"explain":"شعر نیمایی وزن عروضی دارد ولی طول مصراع‌ها برابر نیست و قافیه آزادتر است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l9-05","grade":"9","subject":"literature","chapter":"معنی","chapterKey":"0","skill":"واژه","difficulty":"سخت","q":"«استغنا» یعنی؟","options":["ثروت","نیاز","فقر","بی‌نیازی"],"correct":3,"explain":"«استغنا» یعنی بی‌نیازی و بی‌اعتنایی.","tags":["خرداد","نمونه دولتی"]},{"id":"l9-06","grade":"9","subject":"literature","chapter":"آرایه","chapterKey":"0","skill":"پارادوکس","difficulty":"سخت","q":"پارادوکس یعنی؟","options":["تشبیه","تضاد ساده","جناس","اجتماع نقیضین"],"correct":3,"explain":"پارادوکس (متناقض‌نما) سخنی است که در ظاهر دو معنی ناسازگار دارد، اما در عمق معنا درستی دارد.","tags":["خرداد","نمونه دولتی"]},{"id":"l9-07","grade":"9","subject":"literature","chapter":"تاریخ","chapterKey":"0","skill":"بیدل","difficulty":"متوسط","q":"بیدل دهلوی متعلق به سبک؟","options":["خراسانی","عراقی","دوره بازگشت","هندی"],"correct":3,"explain":"بیدل دهلوی از شاعران بزرگ سبک هندی (قرن ۱۱ و ۱۲) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l9-08","grade":"9","subject":"literature","chapter":"دستور","chapterKey":"0","skill":"حرف ربط","difficulty":"متوسط","q":"حرف ربط مثال؟","options":["را","می","و، اما، که","از، به، با"],"correct":2,"explain":"حرف ربط دو واژه یا جمله را به هم می‌پیوندد: و، اما، که، زیرا...","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l9-09","grade":"9","subject":"literature","chapter":"شعر","chapterKey":"0","skill":"غزل","difficulty":"متوسط","q":"غزل بیشتر درباره؟","options":["مدح","هجو","عشق و عرفان","حماسه"],"correct":2,"explain":"موضوع بیشتر غزل‌ها عشق، عرفان و گاه ستایش است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l9-10","grade":"9","subject":"literature","chapter":"آرایه","chapterKey":"0","skill":"اغراق","difficulty":"متوسط","q":"اغراق یعنی؟","options":["کوچک‌نمایی","کنایه","بزرگ‌نمایی","تشبیه"],"correct":2,"explain":"اغراق یعنی بزرگ‌نمایی در توصیف، مثل «از گریه دریا شد».","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"l9-11","grade":"9","subject":"literature","chapter":"نثر","chapterKey":"0","skill":"سفرنامه","difficulty":"سخت","q":"سفرنامه ناصرخسرو از چه قرنی؟","options":["پنجم","هفتم","چهارم","ششم"],"correct":0,"explain":"ناصرخسرو سفرنامه‌اش را از سفر هفت‌ساله‌اش (حدود ۴۳۷ تا ۴۴۴ ق) در قرن پنجم نوشت.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"l9-12","grade":"9","subject":"literature","chapter":"دستور","chapterKey":"0","skill":"فعل مجهول","difficulty":"متوسط","q":"فعل مجهول مثال؟","options":["نامه نوشته شد","می‌نویسد","او نوشت","بنویس"],"correct":0,"explain":"در فعل مجهول، کنندهٔ کار معلوم نیست: «نامه نوشته شد».","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so7-01","grade":"7","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"نقشه","difficulty":"متوسط","q":"مقیاس ۱:۱۰۰۰۰۰ یعنی ۱ سانتی‌متر چند متر؟","options":["۱۰۰","۱۰۰۰۰","۱۰","۱۰۰۰"],"correct":3,"explain":"مقیاس ۱:۱۰۰۰۰۰ یعنی هر ۱ سانتی‌متر روی نقشه ۱۰۰٬۰۰۰ سانتی‌متر = ۱۰۰۰ متر روی زمین.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so7-02","grade":"7","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"ایران باستان","difficulty":"سخت","q":"بنیان‌گذار هخامنشی؟","options":["داریوش","کمبوجیه","کورش","خشایارشا"],"correct":2,"explain":"کورش بزرگ در حدود ۵۵۰ پیش از میلاد شاهنشاهی هخامنشی را بنیان نهاد.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"so7-03","grade":"7","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"حقوق","difficulty":"متوسط","q":"حق رأی از حقوق؟","options":["غیرضروری","اساسی شهروندی","اختیاری","ممنوع"],"correct":1,"explain":"حق رأی از حقوق اساسی هر شهروند است و با آن در تعیین سرنوشت کشور مشارکت می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so7-04","grade":"7","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"آب‌وهوا","difficulty":"متوسط","q":"مهم‌ترین عامل آب‌وهوا؟","options":["عرض جغرافیایی","رنگ خاک","گیاه","ساختمان"],"correct":0,"explain":"عرض جغرافیایی (دوری از خط استوا) مهم‌ترین عامل در میزان گرما و آب‌وهوا است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so7-05","grade":"7","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"اسلام","difficulty":"متوسط","q":"هجرت پیامبر از؟","options":["طائف","یمن","مدینه به مکه","مکه به مدینه"],"correct":3,"explain":"هجرت پیامبر (ص) از مکه به مدینه در سال ۱ هجری آغاز تاریخ هجری شد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so7-06","grade":"7","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"قانون","difficulty":"سخت","q":"بالاترین قانون کشور؟","options":["مصوبه مجلس","قانون اساسی","فرمان","عرف"],"correct":1,"explain":"قانون اساسی بالاترین قانون کشور است و قوانین دیگر نباید با آن مخالف باشند.","tags":["خرداد","نمونه دولتی"]},{"id":"so7-07","grade":"7","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"جمعیت","difficulty":"متوسط","q":"تراکم جمعیت = جمعیت ÷ ؟","options":["زمان","سن","جنسیت","مساحت"],"correct":3,"explain":"تراکم جمعیت = تعداد جمعیت ÷ مساحت (نفر در کیلومتر مربع).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so7-08","grade":"7","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"صفوی","difficulty":"متوسط","q":"پایتخت صفویان در اوج؟","options":["اصفهان","شیراز","تبریز","قزوین"],"correct":0,"explain":"در زمان شاه عباس اول (صفوی) اصفهان به پایتختی و اوج شکوفایی رسید.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so7-09","grade":"7","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"انتخابات","difficulty":"متوسط","q":"حق رأی از چه سنی؟","options":["۱۶","۱۸ سال","۲۵","۲۱"],"correct":1,"explain":"در ایران افراد از ۱۸ سالگی حق رأی دارند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so7-10","grade":"7","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"منابع","difficulty":"سخت","q":"نفت منبع؟","options":["نامحدود","تجدیدپذیر","حیاتی فقط","تجدیدناپذیر"],"correct":3,"explain":"نفت میلیون‌ها سال طول کشیده تا ساخته شود و با مصرف تمام می‌شود؛ پس تجدیدناپذیر است.","tags":["خرداد","نمونه دولتی"]},{"id":"so7-11","grade":"7","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"مشروطه","difficulty":"متوسط","q":"انقلاب مشروطه در چه سالی؟","options":["۱۲۹۹","۱۳۵۷","۱۲۸۵ شمسی","۱۳۲۰"],"correct":2,"explain":"انقلاب مشروطه در سال ۱۲۸۵ ش با صدور فرمان مشروطیت به ثمر رسید.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so7-12","grade":"7","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"شورا","difficulty":"متوسط","q":"شورای شهر مسئول؟","options":["امور محلی شهر","وزارت","ارتش","قوه قضاییه"],"correct":0,"explain":"شورای شهر نمایندگان مردم است و به امور محلی شهر مثل خدمات و برنامه‌ریزی می‌پردازد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so8-02","grade":"8","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"نقشه","difficulty":"متوسط","q":"خطوط تراز نشان‌دهنده؟","options":["دما","ارتفاع","جمعیت","بارش"],"correct":1,"explain":"خطوط تراز خطوطی‌اند که نقاط هم‌ارتفاع را روی نقشه به هم وصل می‌کنند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so8-03","grade":"8","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"حقوق","difficulty":"متوسط","q":"آزادی بیان از؟","options":["حقوق شهروندی","ممنوع","اختیاری","امتیاز"],"correct":0,"explain":"آزادی بیان، مثل آزادی قلم و اجتماعات، از حقوق شهروندی است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so8-04","grade":"8","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"اسلام","difficulty":"سخت","q":"جنگ بدر در چه سالی هجری؟","options":["دوم","اول","سوم","پنجم"],"correct":0,"explain":"جنگ بدر نخستین نبرد بزرگ مسلمانان بود و در سال ۲ هجری رخ داد.","tags":["خرداد","نمونه دولتی"]},{"id":"so8-05","grade":"8","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"اقلیم","difficulty":"متوسط","q":"ایران بیشتر چه اقلیمی دارد؟","options":["استوایی","قطبی","معتدل اروپایی","خشک و نیمه‌خشک"],"correct":3,"explain":"بخش بزرگی از ایران در کمربند خشک جهان است و اقلیم خشک و نیمه‌خشک دارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so8-06","grade":"8","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"تفکیک قوا","difficulty":"سخت","q":"قوای سه‌گانه؟","options":["چهار قوه","فقط دو قوه","یک قوه","مقننه مجریه قضاییه"],"correct":3,"explain":"قوای سه‌گانه: مقننه (قانون‌گذاری)، مجریه (اجرا) و قضاییه (دادرسی).","tags":["خرداد","نمونه دولتی"]},{"id":"so8-07","grade":"8","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"مغول","difficulty":"متوسط","q":"حمله مغول به ایران در قرن؟","options":["ششم","هفتم هجری","پنجم","هشتم"],"correct":1,"explain":"حملهٔ مغول به ایران در سال ۶۱۶ ق (قرن هفتم هجری) با لشکرکشی چنگیز آغاز شد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so8-08","grade":"8","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"رود","difficulty":"متوسط","q":"پرآب‌ترین رود ایران؟","options":["زاینده‌رود","سفیدرود","کارون","اروند"],"correct":2,"explain":"کارون پرآب‌ترین رود ایران است و از زاگرس به خلیج فارس می‌ریزد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so8-09","grade":"8","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"قانون","difficulty":"متوسط","q":"لایحه را چه کسی می‌دهد؟","options":["دولت","مجلس","قضاییه","مردم مستقیم"],"correct":0,"explain":"لایحه را دولت (قوهٔ مجریه) و طرح را نمایندگان مجلس پیشنهاد می‌دهند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so8-10","grade":"8","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"صفویه","difficulty":"سخت","q":"شاه عباس اول معروف به؟","options":["طهماسب","صفی","بزرگ","اسماعیل"],"correct":2,"explain":"شاه عباس اول به «شاه عباس بزرگ» معروف است و در دورهٔ صفوی حکومت می‌کرد.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"so8-11","grade":"8","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"جمعیت","difficulty":"متوسط","q":"پرجمعیت‌ترین استان؟","options":["اصفهان","خراسان","فارس","تهران"],"correct":3,"explain":"استان تهران پرجمعیت‌ترین استان ایران است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so8-12","grade":"8","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"شورا","difficulty":"متوسط","q":"انتخابات شورا هر چند سال؟","options":["۴ سال","۸","۶","۲"],"correct":0,"explain":"انتخابات شورای شهر و روستا هر ۴ سال یک‌بار برگزار می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so9-01","grade":"9","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"حقوق شهروندی","difficulty":"متوسط","q":"کدام حق اساسی است؟","options":["حق مالیات ندادن","حق تبعیض","حق قانون‌شکنی","حق رأی"],"correct":3,"explain":"حق رأی از حقوق اساسی شهروندان است که در قانون اساسی آمده.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so9-02","grade":"9","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"معاصر","difficulty":"سخت","q":"انقلاب اسلامی ایران سال؟","options":["۱۳۳۲","۱۳۵۷","۱۳۲۰","۱۳۹۰"],"correct":1,"explain":"انقلاب اسلامی ایران در سال ۱۳۵۷ ش (۲۲ بهمن) به پیروزی رسید.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"so9-03","grade":"9","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"منابع","difficulty":"متوسط","q":"کدام تجدیدناپذیر؟","options":["خورشید","جنگل","نفت","باد"],"correct":2,"explain":"نفت منبع تجدیدناپذیر است و با مصرف تمام می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so9-04","grade":"9","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"قانون اساسی","difficulty":"سخت","q":"قانون اساسی بعد از انقلاب در چه سالی تصویب شد؟","options":["۱۳۵۹","۱۳۵۷","۱۳۶۰","۱۳۵۸"],"correct":3,"explain":"قانون اساسی جمهوری اسلامی در سال ۱۳۵۸ به همه‌پرسی گذاشته و تصویب شد.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"so9-05","grade":"9","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"جنگ تحمیلی","difficulty":"متوسط","q":"جنگ ایران و عراق چند سال طول کشید؟","options":["۶","۴","۱۰","۸ سال"],"correct":3,"explain":"جنگ ایران و عراق از شهریور ۱۳۵۹ تا مرداد ۱۳۶۷ حدود ۸ سال طول کشید.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so9-06","grade":"9","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"آب","difficulty":"سخت","q":"بزرگ‌ترین دریاچه ایران؟","options":["خزر","مهارلو","ارومیه","هامون"],"correct":0,"explain":"دریای خزر بزرگ‌ترین دریاچه (پهنهٔ آبی بسته) جهان و شمال ایران است.","tags":["خرداد","نمونه دولتی"]},{"id":"so9-07","grade":"9","subject":"social","chapter":"مدنی","chapterKey":"0","skill":"قوه قضاییه","difficulty":"متوسط","q":"رئیس قوه قضاییه را چه کسی منصوب می‌کند؟","options":["رهبری","شورای نگهبان","مجلس","رئیس‌جمهور"],"correct":0,"explain":"رئیس قوهٔ قضاییه را رهبری برای مدت مشخصی منصوب می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so9-08","grade":"9","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"پهلوی","difficulty":"متوسط","q":"رضاشاه از چه سلسله‌ای؟","options":["قاجار","پهلوی","افشار","صفوی"],"correct":1,"explain":"رضاشاه بنیان‌گذار سلسلهٔ پهلوی بود (۱۳۰۴ ش).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so9-09","grade":"9","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"کوه","difficulty":"متوسط","q":"بلندترین قله ایران؟","options":["دماوند","علم‌کوه","تخت سلیمان","سبلان"],"correct":0,"explain":"قلهٔ دماوند با حدود ۵۶۷۰ متر بلندترین قلهٔ ایران است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so9-11","grade":"9","subject":"social","chapter":"تاریخ","chapterKey":"0","skill":"مشروطه","difficulty":"متوسط","q":"فرمان مشروطیت توسط؟","options":["مظفرالدین شاه","ناصرالدین","رضاشاه","احمدشاه"],"correct":0,"explain":"فرمان مشروطیت را مظفرالدین شاه قاجار در مرداد ۱۲۸۵ امضا کرد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"so9-12","grade":"9","subject":"social","chapter":"جغرافیا","chapterKey":"0","skill":"بیابان","difficulty":"متوسط","q":"بزرگ‌ترین کویر ایران؟","options":["لوت","جندق","دشت کویر","مسیله"],"correct":2,"explain":"دشت کویر بزرگ‌ترین کویر ایران است و در فلات مرکزی قرار دارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-01","grade":"7","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Present Simple","difficulty":"متوسط","q":"She _____ to school every day.","options":["going","go","went","goes"],"correct":3,"explain":"فاعل سوم‌شخص مفرد (She) در حال ساده، «ـs/es» می‌گیرد: go ← goes.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-02","grade":"7","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Colors","difficulty":"متوسط","q":"What color is the sky on a clear day?","options":["green","blue","yellow","red"],"correct":1,"explain":"در یک روز صاف آسمان آبی (blue) دیده می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-03","grade":"7","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"To be","difficulty":"متوسط","q":"I _____ a student.","options":["am","is","be","are"],"correct":0,"explain":"با ضمیر I فعل to be می‌شود «am»: I am a student.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-04","grade":"7","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Family","difficulty":"متوسط","q":"Your mother's sister is your _____ .","options":["aunt","cousin","brother","uncle"],"correct":0,"explain":"خواهرِ مادر «aunt» (خاله/عمه) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-05","grade":"7","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Articles","difficulty":"متوسط","q":"I have _____ apple.","options":["an","no article","the","a"],"correct":0,"explain":"قبل از اسمی که با صدای مصوت شروع شود از «an» استفاده می‌کنیم: an apple.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-06","grade":"7","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Numbers","difficulty":"متوسط","q":"What is 15 in words?","options":["fifteen","five","fifty","fifth"],"correct":0,"explain":"عدد ۱۵ می‌شود fifteen؛ fifty یعنی ۵۰ و fifth یعنی پنجم.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-07","grade":"7","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Plurals","difficulty":"متوسط","q":"One child, two _____ .","options":["childes","childs","children","child"],"correct":2,"explain":"جمع نامنظم child می‌شود children.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-08","grade":"7","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Animals","difficulty":"متوسط","q":"A young dog is a _____ .","options":["cub","kitten","calf","puppy"],"correct":3,"explain":"بچهٔ سگ را puppy می‌گویند؛ kitten بچه‌گربه است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-09","grade":"7","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Prepositions","difficulty":"متوسط","q":"The book is _____ the table.","options":["in","by","on","at"],"correct":2,"explain":"حرف اضافهٔ مکان «on» یعنی روی یک سطح: on the table.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-10","grade":"7","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Days","difficulty":"متوسط","q":"The day after Monday is _____ .","options":["Sunday","Friday","Wednesday","Tuesday"],"correct":3,"explain":"روز بعد از Monday، Tuesday (سه‌شنبه) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-11","grade":"7","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Have","difficulty":"متوسط","q":"They _____ a car.","options":["having","had","have","has"],"correct":2,"explain":"با ضمیر They فعل کمکی «have» می‌آید.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e7-12","grade":"7","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Food","difficulty":"متوسط","q":"We eat bread and _____ for breakfast.","options":["book","butter","pen","soap"],"correct":1,"explain":"«bread and butter» (نان و کره) ترکیبی رایج برای صبحانه است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-01","grade":"8","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Daily routines","difficulty":"متوسط","q":"Opposite of early?","options":["quick","fast","slow","late"],"correct":3,"explain":"متضاد early (زود) واژهٔ late (دیر) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-02","grade":"8","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Past Simple","difficulty":"متوسط","q":"Yesterday I _____ to the park.","options":["going","went","goes","go"],"correct":1,"explain":"Yesterday نشان‌دهندهٔ گذشتهٔ ساده است؛ گذشتهٔ go می‌شود went.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-03","grade":"8","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Weather","difficulty":"متوسط","q":"When it rains, the weather is _____ .","options":["dry","windy only","hot","wet"],"correct":3,"explain":"وقتی باران می‌بارد، هوا wet (خیس) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-04","grade":"8","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Comparatives","difficulty":"سخت","q":"This book is _____ than that one.","options":["better","best","well","good"],"correct":0,"explain":"بعد از than از صفت تفضیلی استفاده می‌کنیم؛ تفضیلی good می‌شود better.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"e8-05","grade":"8","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Jobs","difficulty":"متوسط","q":"A person who teaches is a _____ .","options":["teacher","driver","cook","doctor"],"correct":0,"explain":"کسی که درس می‌دهد teacher (معلم) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-06","grade":"8","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Present Continuous","difficulty":"متوسط","q":"Look! She _____ now.","options":["ran","runs","run","is running"],"correct":3,"explain":"با Look! و now حال استمراری می‌آید: is running.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-07","grade":"8","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"House","difficulty":"متوسط","q":"We sleep in the _____ .","options":["bathroom","bedroom","kitchen","garden"],"correct":1,"explain":"در bedroom (اتاق خواب) می‌خوابیم.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-08","grade":"8","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Modals","difficulty":"سخت","q":"You _____ finish your homework.","options":["must","shall not","might only","may can"],"correct":0,"explain":"«must» برای الزام است: You must finish... یعنی باید تمام کنی.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"e8-09","grade":"8","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Transport","difficulty":"متوسط","q":"We go to school by _____ .","options":["window","chair","bus","spoon"],"correct":2,"explain":"با وسیلهٔ نقلیه از «by» استفاده می‌کنیم: by bus.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-10","grade":"8","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"There is/are","difficulty":"متوسط","q":"_____ many students in the class.","options":["There is","There are","It is","They are"],"correct":1,"explain":"با اسم جمع (students) از «There are» استفاده می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-11","grade":"8","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Adjectives","difficulty":"متوسط","q":"Opposite of happy?","options":["tall","big","fast","sad"],"correct":3,"explain":"متضاد happy (شاد) واژهٔ sad (غمگین) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e8-12","grade":"8","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Future","difficulty":"متوسط","q":"Tomorrow I _____ visit my friend.","options":["will","am","was","did"],"correct":0,"explain":"Tomorrow به آینده اشاره دارد و فعل کمکی آینده «will» است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e9-01","grade":"9","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Past Continuous","difficulty":"سخت","q":"They _____ TV when I called.","options":["were watching","watch","are watching","watched"],"correct":0,"explain":"گذشتهٔ استمراری: were watching یعنی در لحظهٔ تماس مشغول تماشا بودند.","tags":["خرداد","نمونه دولتی"]},{"id":"e9-02","grade":"9","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Education","difficulty":"متوسط","q":"A place where we study is a _____ .","options":["station","school","market","hospital"],"correct":1,"explain":"جایی که در آن درس می‌خوانیم school (مدرسه) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e9-03","grade":"9","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Present Perfect","difficulty":"سخت","q":"I _____ this movie before.","options":["seeing","have seen","see","saw"],"correct":1,"explain":"با before در تجربهٔ قبلی از حال کامل استفاده می‌شود: have seen.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"e9-04","grade":"9","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Environment","difficulty":"متوسط","q":"We should protect the _____ .","options":["garbage","pollution","environment","smoke"],"correct":2,"explain":"We should protect the environment یعنی باید از محیط زیست محافظت کنیم.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e9-05","grade":"9","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Conditionals","difficulty":"سخت","q":"If it rains, we _____ stay home.","options":["can only","must not","would","will"],"correct":3,"explain":"در جملهٔ شرطی نوع اول در بخش نتیجه از will استفاده می‌شود.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"e9-06","grade":"9","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Technology","difficulty":"متوسط","q":"We use a _____ to type documents.","options":["computer","sofa","fridge","lamp"],"correct":0,"explain":"برای تایپ سند از computer (رایانه) استفاده می‌کنیم.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e9-07","grade":"9","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Passive","difficulty":"سخت","q":"The letter _____ yesterday.","options":["writes","was written","wrote","writing"],"correct":1,"explain":"جملهٔ مجهول گذشته: was/were + اسم مفعول؛ the letter was written.","tags":["خرداد","نمونه دولتی"]},{"id":"e9-08","grade":"9","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Health","difficulty":"متوسط","q":"When you are ill, you go to the _____ .","options":["teacher","chef","doctor","pilot"],"correct":2,"explain":"وقتی بیمار هستیم به doctor (پزشک) مراجعه می‌کنیم.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e9-09","grade":"9","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Reported Speech","difficulty":"سخت","q":"He said he _____ tired.","options":["were","be","was","is"],"correct":2,"explain":"در گزارش گفتار (reported speech) زمان یک پله به عقب می‌رود: is ← was.","tags":["خرداد","نمونه دولتی"]},{"id":"e9-10","grade":"9","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Travel","difficulty":"متوسط","q":"We buy a _____ to travel by plane.","options":["ticket","book","pen","bag only"],"correct":0,"explain":"برای سفر با هواپیما ticket (بلیت) می‌خریم.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e9-11","grade":"9","subject":"english","chapter":"Grammar","chapterKey":"0","skill":"Relative Clauses","difficulty":"متوسط","q":"The man _____ lives next door is kind.","options":["who","where","which","when"],"correct":0,"explain":"برای اشاره به انسان در جملهٔ موصولی از who استفاده می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"e9-12","grade":"9","subject":"english","chapter":"Vocabulary","chapterKey":"0","skill":"Idioms","difficulty":"سخت","q":"Break a leg means?","options":["Good luck","Bad luck","Run fast","Sit down"],"correct":0,"explain":"Break a leg اصطلاحی برای آرزوی موفقیت (Good luck) است؛ معنی تحت‌اللفظی ندارد.","tags":["خرداد","نمونه دولتی"]},{"id":"r7-01","grade":"7","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"توحید","difficulty":"متوسط","q":"مهم‌ترین اصل دین اسلام؟","options":["نماز","توحید","روزه","حج"],"correct":1,"explain":"توحید (یگانگی خدا) پایه و مهم‌ترین اصل دین اسلام است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-02","grade":"7","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"صداقت","difficulty":"متوسط","q":"صفت پسندیده؟","options":["تکبر","راستگویی","حسد","غیبت"],"correct":1,"explain":"راستگویی از صفات پسندیدهٔ اخلاقی و پایهٔ اعتماد میان مردم است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-03","grade":"7","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"نماز","difficulty":"متوسط","q":"تعداد رکعات نماز صبح؟","options":["۴","۲","۱","۳"],"correct":1,"explain":"نماز صبح ۲ رکعت است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-04","grade":"7","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"نبوت","difficulty":"متوسط","q":"آخرین پیامبر؟","options":["حضرت موسی","حضرت محمد (ص)","حضرت ابراهیم","حضرت عیسی"],"correct":1,"explain":"حضرت محمد (ص) خاتم (آخرین) پیامبر الهی است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-05","grade":"7","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"احترام","difficulty":"متوسط","q":"احترام به والدین در قرآن؟","options":["واجب و بسیار مهم","حرام","مستحب","مکروه"],"correct":0,"explain":"قرآن احترام و نیکی به والدین را بسیار مهم و لازم شمرده است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-06","grade":"7","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"روزه","difficulty":"متوسط","q":"روزه ماه؟","options":["شعبان","ذی‌حجه","رمضان","محرم"],"correct":2,"explain":"روزهٔ واجب در ماه رمضان است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-07","grade":"7","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"معاد","difficulty":"سخت","q":"ایمان به قیامت جزء؟","options":["فروع","اخلاق","اصول دین","مستحبات"],"correct":2,"explain":"معاد (ایمان به قیامت) از اصول دین است.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"r7-08","grade":"7","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"غیبت","difficulty":"متوسط","q":"غیبت کردن؟","options":["مستحب","حرام","واجب","مکروه خفیف"],"correct":1,"explain":"غیبت یعنی گفتن عیب پنهان کسی در غیابش؛ در اسلام حرام است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-09","grade":"7","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"حج","difficulty":"متوسط","q":"حج بر چه کسی واجب است؟","options":["فقط جوان","همه","مستطیع","فقط ثروتمند"],"correct":2,"explain":"حج بر کسی واجب است که استطاعت (توان مالی، جسمی و راه امن) داشته باشد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-10","grade":"7","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"عدل","difficulty":"متوسط","q":"خداوند عادل است یعنی؟","options":["همه را یکسان پاداش","سخت‌گیر","به کسی ظلم نمی‌کند","بدون حساب"],"correct":2,"explain":"عدل الهی یعنی خدا به هیچ‌کس ظلم نمی‌کند و همه را به حق داوری می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-11","grade":"7","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"صبر","difficulty":"متوسط","q":"صبر در برابر مشکلات؟","options":["پسندیده","بی‌فایده","حرام","ناپسند"],"correct":0,"explain":"صبر در برابر مشکلات از صفات پسندیده است و پاداش بزرگی دارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r7-12","grade":"7","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"زکات","difficulty":"سخت","q":"زکات از فروع؟","options":["اصول","اخلاق","مستحب","دین"],"correct":3,"explain":"زکات از فروع دین است؛ اصول دین ۵ تا و فروع دین ۱۰ تاست.","tags":["خرداد","نمونه دولتی"]},{"id":"r8-02","grade":"8","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"امامت","difficulty":"سخت","q":"اولین امام شیعیان؟","options":["حسین","باقر","حسن","علی (ع)"],"correct":3,"explain":"امام علی (ع) اولین امام شیعیان است.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"r8-03","grade":"8","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"نماز","difficulty":"متوسط","q":"نماز آیات در چه زمانی؟","options":["فقط صبح","فقط جمعه","زلزله و خورشیدگرفتگی و ...","هر روز"],"correct":2,"explain":"نماز آیات هنگام زلزله، خورشیدگرفتگی، ماه‌گرفتگی و پدیده‌های هراس‌آور خوانده می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r8-04","grade":"8","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"حسد","difficulty":"متوسط","q":"حسد ورزیدن؟","options":["مکروه","ناپسند و حرام","واجب","مستحب"],"correct":1,"explain":"حسد یعنی ناراحتی از نعمت دیگران و آرزوی زوال آن؛ کاری ناپسند است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r8-05","grade":"8","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"قرآن","difficulty":"متوسط","q":"قرآن کلام؟","options":["پیامبر","خداوند","امام","صحابه"],"correct":1,"explain":"قرآن کلام خداوند است که بر پیامبر (ص) نازل شده.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r8-06","grade":"8","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"خمس","difficulty":"سخت","q":"خمس چیست؟","options":["زکات","صدقه","یک پنجم درآمد خاص","نذر"],"correct":2,"explain":"خمس یعنی یک‌پنجم از درآمد و دارایی‌های مشخصِ مازاد بر هزینهٔ سال.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"r8-07","grade":"8","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"توکل","difficulty":"متوسط","q":"توکل یعنی؟","options":["بی‌خیالی","تنبلی","ناامیدی","اعتماد به خدا همراه تلاش"],"correct":3,"explain":"توکل یعنی بعد از تلاش و استفاده از اسباب، به خدا اعتماد کردن.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r8-08","grade":"8","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"شفاعت","difficulty":"متوسط","q":"شفاعت در قیامت به اذن؟","options":["فقط امام","فقط پیامبر","خودکار","خداوند"],"correct":3,"explain":"شفاعت در قیامت فقط به اجازه و اذن خداوند است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r8-09","grade":"8","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"طهارت","difficulty":"متوسط","q":"وضو قبل از؟","options":["خواب","نماز","غذا","همه"],"correct":1,"explain":"وضو از شرایط صحت نماز است و قبل از آن گرفته می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r8-10","grade":"8","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"عفو","difficulty":"متوسط","q":"عفو و گذشت؟","options":["ناپسند","پسندیده","بی‌اثر","حرام"],"correct":1,"explain":"عفو و گذشت از ویژگی‌های پسندیدهٔ اخلاقی است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r8-11","grade":"8","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"مهدویت","difficulty":"سخت","q":"امام زمان (عج) از نسل؟","options":["امام حسین (ع)","امام سجاد","امام حسن","امام کاظم"],"correct":0,"explain":"امام زمان (عج) نهمین فرزند از نسل امام حسین (ع) است.","tags":["خرداد","نمونه دولتی"]},{"id":"r8-12","grade":"8","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"امر به معروف","difficulty":"متوسط","q":"امر به معروف و نهی از منکر از؟","options":["اخلاق صرف","مستحب فقط","فروع دین","اصول"],"correct":2,"explain":"امر به معروف و نهی از منکر از فروع دین است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r9-02","grade":"9","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"توحید","difficulty":"سخت","q":"توحید افعالی یعنی؟","options":["همه کارها به اراده خداست","عبادت فقط برای خدا","فقط خدا یکی است","اسماء خدا"],"correct":0,"explain":"توحید افعالی یعنی همهٔ کارهای جهان به اراده و فرمان خدا انجام می‌شود.","tags":["خرداد","نمونه دولتی"]},{"id":"r9-03","grade":"9","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"اخلاص","difficulty":"متوسط","q":"اخلاص در عمل یعنی؟","options":["فقط برای خدا","برای ثواب دنیا","برای تعریف","برای مردم"],"correct":0,"explain":"اخلاص یعنی کار را فقط برای رضای خدا انجام دادن.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r9-04","grade":"9","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"روزه","difficulty":"سخت","q":"مبطلات روزه شامل؟","options":["فقط دروغ","خوردن و آشامیدن و ...","فقط خوردن","فقط خواب"],"correct":1,"explain":"از مبطلات روزه، خوردن و آشامیدن عمدی و چند مورد دیگر است.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"r9-05","grade":"9","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"نبوت","difficulty":"متوسط","q":"پیامبران اولوالعزم چند نفرند؟","options":["۳","۵","۱۲","۷"],"correct":1,"explain":"پیامبران اولوالعزم ۵ نفرند: نوح، ابراهیم، موسی، عیسی و محمد (ص).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r9-06","grade":"9","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"تقوا","difficulty":"متوسط","q":"تقوا یعنی؟","options":["ثروت","علم فقط","قدرت","پرهیزگاری و خداترسی"],"correct":3,"explain":"تقوا یعنی خودنگهداری و پرهیز از گناه همراه با آگاهی از حضور خدا.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r9-07","grade":"9","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"حج","difficulty":"متوسط","q":"اعمال حج در کدام شهر؟","options":["مدینه","کربلا","مکه","نجف"],"correct":2,"explain":"اعمال حج در مکهٔ مکرمه و اطراف آن (مشعر، منا، عرفات) انجام می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r9-08","grade":"9","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"عدل","difficulty":"سخت","q":"چرا خداوند عادل است؟","options":["چون خالق است","چون مهربان فقط","چون حکیم و کامل است","چون قدرت دارد"],"correct":2,"explain":"چون خداوند حکیم و کامل است، هرگز ظلم نمی‌کند؛ پس عادل است.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"r9-09","grade":"9","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"صبر","difficulty":"متوسط","q":"صبر جمیل یعنی؟","options":["صبر اجباری","صبر کوتاه","صبر بدون شکایت","صبر با گریه"],"correct":2,"explain":"صبر جمیل یعنی صبر زیبا؛ بدون شکایت و بی‌تابی.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r9-10","grade":"9","subject":"religious","chapter":"احکام","chapterKey":"0","skill":"زکات","difficulty":"متوسط","q":"زکات فطره چه زمانی؟","options":["محرم","هیچ","عید فطر","ماه رمضان هر روز"],"correct":2,"explain":"زکات فطره در شب و روز عید فطر پرداخت می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r9-11","grade":"9","subject":"religious","chapter":"عقاید","chapterKey":"0","skill":"معاد","difficulty":"متوسط","q":"معاد یعنی؟","options":["بازگشت به سوی خدا در قیامت","خواب","تولد دوباره دنیا","مرگ"],"correct":0,"explain":"معاد یعنی بازگشت انسان‌ها به سوی خدا در روز قیامت برای حسابرسی.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"r9-12","grade":"9","subject":"religious","chapter":"اخلاق","chapterKey":"0","skill":"توکل","difficulty":"سخت","q":"توکل واقعی همراه است با؟","options":["ناامیدی","تلاش و عمل","بی‌برنامگی","تنبلی"],"correct":1,"explain":"توکل واقعی همراه با تلاش است؛ توکل بدون تلاش پذیرفته نیست.","tags":["خرداد","نمونه دولتی"]},{"id":"g7-01","grade":"7","subject":"geo","chapter":"آب و هوا","chapterKey":"0","skill":"عوامل","difficulty":"متوسط","q":"بیشترین تأثیر بر آب‌وهوا؟","options":["عرض جغرافیایی","رنگ خاک","گیاه","ارتفاع ساختمان"],"correct":0,"explain":"عرض جغرافیایی تعیین می‌کند خورشید چقدر مستقیم می‌تابد و به همین دلیل بیشترین اثر را بر آب‌وهوا دارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g7-02","grade":"7","subject":"geo","chapter":"نقشه","chapterKey":"0","skill":"مقیاس","difficulty":"متوسط","q":"مقیاس بزرگ یعنی جزئیات؟","options":["بیشتر","هیچ","کمتر","مساوی"],"correct":0,"explain":"در مقیاس بزرگ (مثل ۱:۱۰۰۰۰) منطقهٔ کوچک‌تر با جزئیات بیشتر نشان داده می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g7-03","grade":"7","subject":"geo","chapter":"جمعیت","chapterKey":"0","skill":"تراکم","difficulty":"سخت","q":"تراکم = جمعیت ÷ ؟","options":["سن","مساحت","درآمد","زمان"],"correct":1,"explain":"تراکم = جمعیت ÷ مساحت.","tags":["خرداد","نمونه دولتی"]},{"id":"g7-04","grade":"7","subject":"geo","chapter":"منابع","chapterKey":"0","skill":"طبیعی","difficulty":"متوسط","q":"کدام تجدیدپذیر؟","options":["جنگل","نفت","گاز","زغال"],"correct":0,"explain":"جنگل‌ها با کاشت و حفاظت دوباره تجدید می‌شوند و منبع تجدیدپذیرند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g7-05","grade":"7","subject":"geo","chapter":"کوه","chapterKey":"0","skill":"رشته‌کوه","difficulty":"متوسط","q":"رشته‌کوه البرز در؟","options":["غرب","شرق","شمال ایران","جنوب"],"correct":2,"explain":"رشته‌کوه البرز در شمال ایران و در امتداد جنوب دریای خزر قرار دارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g7-06","grade":"7","subject":"geo","chapter":"رود","chapterKey":"0","skill":"مهم","difficulty":"متوسط","q":"رود کارون در کدام استان؟","options":["خوزستان","فارس","اصفهان","تهران"],"correct":0,"explain":"رود کارون عمدتاً در استان خوزستان جریان دارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g7-07","grade":"7","subject":"geo","chapter":"بیابان","chapterKey":"0","skill":"کویر","difficulty":"متوسط","q":"دشت لوت در؟","options":["جنوب شرقی ایران","غرب","مرکز فقط","شمال"],"correct":0,"explain":"دشت لوت در جنوب شرقی ایران (کرمان و سیستان و بلوچستان) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g7-08","grade":"7","subject":"geo","chapter":"دریا","chapterKey":"0","skill":"خزر","difficulty":"سخت","q":"دریای خزر از چه نظر خاص است؟","options":["خلیج","اقیانوس","بزرگ‌ترین دریاچه جهان","رود"],"correct":2,"explain":"خزر بزرگ‌ترین پهنهٔ آبی بسته (دریاچه) جهان است و با اقیانوس‌ها ارتباط ندارد.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"g7-09","grade":"7","subject":"geo","chapter":"اقلیم","chapterKey":"0","skill":"بارش","difficulty":"متوسط","q":"بیشترین بارش ایران در؟","options":["مرکز","شمال (گیلان و مازندران)","جنوب","شرق"],"correct":1,"explain":"دامنه‌های شمالی البرز در گیلان و مازندران بیشترین بارش کشور را دارند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g7-10","grade":"7","subject":"geo","chapter":"شهر","chapterKey":"0","skill":"پایتخت","difficulty":"متوسط","q":"پایتخت ایران؟","options":["اصفهان","مشهد","تهران","شیراز"],"correct":2,"explain":"تهران پایتخت ایران است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g7-11","grade":"7","subject":"geo","chapter":"خاک","chapterKey":"0","skill":"فرسایش","difficulty":"سخت","q":"فرسایش خاک بیشتر توسط؟","options":["فقط انسان","فقط حیوان","آتش","آب و باد"],"correct":3,"explain":"آب (جاری و باران) و باد دو عامل اصلی فرسایش خاک‌اند.","tags":["خرداد","نمونه دولتی"]},{"id":"g7-12","grade":"7","subject":"geo","chapter":"نقشه","chapterKey":"0","skill":"جهات","difficulty":"متوسط","q":"شمال روی نقشه معمولاً؟","options":["راست","بالا","چپ","پایین"],"correct":1,"explain":"روی بیشتر نقشه‌ها جهت شمال به سمت بالاست.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g8-01","grade":"8","subject":"geo","chapter":"جمعیت","chapterKey":"0","skill":"تراکم","difficulty":"سخت","q":"تراکم جمعیت چگونه؟","options":["جمعیت × مساحت","تعداد جمعیت ÷ مساحت","جمعیت + مساحت","مساحت ÷ جمعیت"],"correct":1,"explain":"تراکم جمعیت = تعداد جمعیت ÷ مساحت.","tags":["خرداد","نمونه دولتی"]},{"id":"g8-02","grade":"8","subject":"geo","chapter":"منابع","chapterKey":"0","skill":"تجدیدناپذیر","difficulty":"متوسط","q":"کدام تجدیدناپذیر؟","options":["آب رود","نفت","خورشید","باد"],"correct":1,"explain":"نفت تجدیدناپذیر است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g8-03","grade":"8","subject":"geo","chapter":"کوه","chapterKey":"0","skill":"قله","difficulty":"متوسط","q":"بلندترین قله ایران؟","options":["زاگرس","تخت سلیمان","سبلان","دماوند"],"correct":3,"explain":"دماوند بلندترین قلهٔ ایران (حدود ۵۶۷۰ متر) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g8-04","grade":"8","subject":"geo","chapter":"رود","chapterKey":"0","skill":"پرآب","difficulty":"متوسط","q":"پرآب‌ترین رود؟","options":["سفیدرود","زاینده","کارون","اروند"],"correct":2,"explain":"کارون از نظر حجم آب پرآب‌ترین رود ایران است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g8-05","grade":"8","subject":"geo","chapter":"اقلیم","chapterKey":"0","skill":"خشک","difficulty":"متوسط","q":"بیشتر ایران چه اقلیمی؟","options":["مدیترانه‌ای خالص","قطبی","مرطوب استوایی","خشک و نیمه‌خشک"],"correct":3,"explain":"بخش بزرگی از ایران خشک و نیمه‌خشک است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g8-06","grade":"8","subject":"geo","chapter":"دریا","chapterKey":"0","skill":"خلیج","difficulty":"متوسط","q":"خلیج فارس در؟","options":["غرب","شمال","شرق","جنوب ایران"],"correct":3,"explain":"خلیج فارس مرز آبی جنوب ایران است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g8-07","grade":"8","subject":"geo","chapter":"شهر","chapterKey":"0","skill":"صنعتی","difficulty":"سخت","q":"از شهرهای صنعتی مهم؟","options":["فقط تهران","اصفهان و اراک","روستاها","فقط جنوب"],"correct":1,"explain":"اصفهان و اراک از شهرهای مهم صنعتی ایران‌اند.","tags":["خرداد","نمونه دولتی"]},{"id":"g8-08","grade":"8","subject":"geo","chapter":"خاک","chapterKey":"0","skill":"کشاورزی","difficulty":"متوسط","q":"خاک حاصلخیز بیشتر در؟","options":["کوهستان خشک","دشت‌ها و جلگه‌ها","کویر","صخره"],"correct":1,"explain":"دشت‌ها و جلگه‌ها خاک عمیق و رسوب‌گذاری رودخانه‌ای دارند و حاصلخیزند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g8-09","grade":"8","subject":"geo","chapter":"نقشه","chapterKey":"0","skill":"خطوط تراز","difficulty":"متوسط","q":"خطوط تراز نشان؟","options":["ارتفاع","بارش","دما","جمعیت"],"correct":0,"explain":"خطوط تراز ارتفاع نقاط را روی نقشه نشان می‌دهند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g8-10","grade":"8","subject":"geo","chapter":"منابع","chapterKey":"0","skill":"آب","difficulty":"سخت","q":"بحران آب در ایران بیشتر به دلیل؟","options":["هیچ","مصرف زیاد و خشکسالی","فقط باران کم","فقط جمعیت"],"correct":1,"explain":"بحران آب ناشی از مصرف زیاد، مدیریت ناکارآمد و خشکسالی است.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"g8-11","grade":"8","subject":"geo","chapter":"پوشش گیاهی","chapterKey":"0","skill":"جنگل","difficulty":"متوسط","q":"جنگل‌های هیرکانی در؟","options":["مرکز","شرق","جنوب","شمال"],"correct":3,"explain":"جنگل‌های هیرکانی در شمال ایران (دامنهٔ البرز) قرار دارند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g8-12","grade":"8","subject":"geo","chapter":"زلزله","chapterKey":"0","skill":"گسل","difficulty":"سخت","q":"ایران روی کمربند؟","options":["آرام","قطبی","آلپ-هیمالیا","اقیانوس اطلس"],"correct":2,"explain":"ایران بر کمربند کوهستانی آلپ-هیمالیا قرار دارد و زلزله‌خیز است.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"g9-02","grade":"9","subject":"geo","chapter":"جمعیت","chapterKey":"0","skill":"مهاجرت","difficulty":"سخت","q":"مهاجرت از روستا به شهر بیشتر به دلیل؟","options":["آب و هوا فقط","هیچ","شغل و امکانات","جنگ"],"correct":2,"explain":"بیشتر مردم برای کار بهتر و امکانات (آموزش، درمان) به شهر مهاجرت می‌کنند.","tags":["خرداد","نمونه دولتی"]},{"id":"g9-03","grade":"9","subject":"geo","chapter":"کوه","chapterKey":"0","skill":"زاگرس","difficulty":"متوسط","q":"رشته‌کوه زاگرس در؟","options":["مرکز","شمال","شرق","غرب و جنوب غرب"],"correct":3,"explain":"رشته‌کوه زاگرس از شمال‌غرب تا جنوب‌غرب ایران امتداد دارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g9-04","grade":"9","subject":"geo","chapter":"رود","chapterKey":"0","skill":"حوضه","difficulty":"متوسط","q":"حوضه آبریز یعنی؟","options":["منطقه جمع‌آوری آب یک رود","فقط رودخانه","سد","دریاچه"],"correct":0,"explain":"حوضهٔ آبریز منطقه‌ای است که همهٔ آبش به یک رود یا دریا می‌ریزد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g9-05","grade":"9","subject":"geo","chapter":"اقلیم","chapterKey":"0","skill":"تغییر","difficulty":"سخت","q":"گرمایش جهانی باعث؟","options":["سرما بیشتر","هیچ","باران یکنواخت","تغییر اقلیم و خشکسالی بیشتر"],"correct":3,"explain":"گرمایش جهانی اقلیم را تغییر می‌دهد و خشکسالی و رویدادهای شدید را بیشتر می‌کند.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"g9-06","grade":"9","subject":"geo","chapter":"دریا","chapterKey":"0","skill":"خزر","difficulty":"متوسط","q":"سطح آب خزر در سال‌های اخیر؟","options":["فقط بالا","نوسان داشته","فقط پایین","ثابت کامل"],"correct":1,"explain":"سطح آب خزر در سال‌های اخیر نوسان داشته و روند کاهشی گزارش شده است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g9-07","grade":"9","subject":"geo","chapter":"شهر","chapterKey":"0","skill":"کلان‌شهر","difficulty":"متوسط","q":"کلان‌شهر یعنی شهر با جمعیت؟","options":["بیش از یک میلیون","متوسط","روستا","کمتر از صد هزار"],"correct":0,"explain":"شهرهای بیش از یک میلیون نفر را کلان‌شهر می‌گویند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g9-08","grade":"9","subject":"geo","chapter":"خاک","chapterKey":"0","skill":"بیابان‌زایی","difficulty":"سخت","q":"بیابان‌زایی یعنی؟","options":["افزایش جنگل","هیچ","گسترش بیابان‌ها","کاهش بیابان"],"correct":2,"explain":"بیابان‌زایی یعنی تخریب زمین و گسترش بیابان‌ها به سرزمین‌های اطراف.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"g9-09","grade":"9","subject":"geo","chapter":"نقشه","chapterKey":"0","skill":"GIS","difficulty":"متوسط","q":"GIS مخفف؟","options":["عکس هوایی","نقشه ساده","سیستم اطلاعات جغرافیایی","هیچ"],"correct":2,"explain":"GIS مخفف Geographic Information System (سامانهٔ اطلاعات جغرافیایی) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g9-10","grade":"9","subject":"geo","chapter":"منابع","chapterKey":"0","skill":"انرژی","difficulty":"متوسط","q":"انرژی پاک مثال؟","options":["نفت","خورشیدی و بادی","گاز","زغال"],"correct":1,"explain":"انرژی خورشیدی و بادی آلودگی کمی دارند و پاک‌اند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g9-11","grade":"9","subject":"geo","chapter":"پوشش","chapterKey":"0","skill":"مراتع","difficulty":"متوسط","q":"مراتع بیشتر برای؟","options":["چرای دام","کشاورزی فشرده","صنعت","مسکن"],"correct":0,"explain":"مراتع (علفزارها) برای چرای دام استفاده می‌شوند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"g9-12","grade":"9","subject":"geo","chapter":"مخاطرات","chapterKey":"0","skill":"سیل","difficulty":"سخت","q":"سیل بیشتر در اثر؟","options":["فقط باران","هیچ","فقط سد","بارش شدید و قطع درختان"],"correct":3,"explain":"باران شدید و قطع درختان (که نفوذ آب را کم می‌کند) سیل را تشدید می‌کنند.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"p7-n1","grade":"7","subject":"science","chapter":"فصل ۹: انرژی","chapterKey":"0","skill":"انواع انرژی","difficulty":"متوسط","q":"کدام مورد انرژی پتانسیل گرانشی بیشتری دارد؟","options":["هر دو مساوی","جسم ۱ کیلوگرمی در ارتفاع ۲ متر","نمی‌توان گفت","جسم ۲ کیلوگرمی در ارتفاع ۱ متر"],"correct":0,"explain":"انرژی پتانسیل گرانشی برابر mgh است. در هر دو حالت حاصل جرم×ارتفاع برابر ۲ است؛ پس مساوی‌اند.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"p7-n2","grade":"7","subject":"science","chapter":"فصل ۱۰: گرما","chapterKey":"0","skill":"انتقال گرما","difficulty":"سخت","q":"گرما در فلزات بیشتر از کدام راه منتقل می‌شود؟","options":["همرفت","رسانش","تابش","تبخیر"],"correct":1,"explain":"در جامدات، به‌ویژه فلزات، انتقال گرما عمدتاً با رسانش (برخورد ذرات) است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"p7-n3","grade":"7","subject":"science","chapter":"فصل ۸: نور","chapterKey":"0","skill":"بازتاب","difficulty":"متوسط","q":"زاویه تابش با زاویه بازتاب در آینه تخت چگونه است؟","options":["بستگی به رنگ نور دارد","بازتاب بزرگ‌تر است","مساوی‌اند","تابش بزرگ‌تر است"],"correct":2,"explain":"قانون بازتاب: زاویه تابش برابر زاویه بازتاب است.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"p8-n1","grade":"8","subject":"science","chapter":"فصل ۱: الکتریسته","chapterKey":"0","skill":"مدار سری","difficulty":"سخت","q":"در مدار سری، اگر یکی از لامپ‌ها بسوزد چه می‌شود؟","options":["جریان دو برابر می‌شود","بقیه روشن می‌مانند","همه لامپ‌ها خاموش می‌شوند","فقط لامپ‌های قبل از آن خاموش می‌شوند"],"correct":2,"explain":"در مدار سری یک مسیر جریان وجود دارد؛ قطع شدن یک جزء کل مدار را قطع می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"p8-n2","grade":"8","subject":"science","chapter":"فصل ۲: مغناطیس","chapterKey":"0","skill":"قطب‌ها","difficulty":"متوسط","q":"قطب‌های همنام آهنربا یکدیگر را …","options":["می‌رانند","هیچ اثری ندارند","می‌ربایند","خنثی می‌کنند"],"correct":0,"explain":"قطب‌های همنام یکدیگر را می‌رانند و قطب‌های ناهمنام یکدیگر را می‌ربایند.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"p9-n1","grade":"9","subject":"science","chapter":"فصل ۳: حرکت","chapterKey":"0","skill":"سرعت متوسط","difficulty":"سخت","q":"اتومبیلی در ۲۰ ثانیه مسافت ۴۰۰ متر را طی می‌کند. سرعت متوسط چند متر بر ثانیه است؟","options":["۴۰","۸","۱۰","۲۰"],"correct":3,"explain":"سرعت متوسط = جابه‌جایی / زمان = ۴۰۰ / ۲۰ = ۲۰ m/s.","tags":["خرداد","سمپاد","نمونه دولتی"],"image":"<svg viewBox=\"0 0 160 60\" width=\"180\"><line x1=\"10\" y1=\"40\" x2=\"150\" y2=\"40\" stroke=\"#7c5cfc\" stroke-width=\"2\"/><circle cx=\"30\" cy=\"40\" r=\"8\" fill=\"#38bdf8\"/><text x=\"80\" y=\"25\" text-anchor=\"middle\" fill=\"#aaa\" font-size=\"11\">۴۰۰ متر — ۲۰ ثانیه</text></svg>","source":"نمونه آزمون مفهومی"},{"id":"p9-n2","grade":"9","subject":"science","chapter":"فصل ۴: نیرو","chapterKey":"0","skill":"قوانین نیوتن","difficulty":"سخت","q":"اگر برآیند نیروهای وارد بر جسم صفر باشد، جسم …","options":["حتماً شتاب دارد","ساکن است یا با سرعت ثابت حرکت می‌کند","حتماً ساکن است","مسیرش دایره‌ای است"],"correct":1,"explain":"قانون اول نیوتن: اگر برآیند نیرو صفر باشد، سرعت ثابت می‌ماند (صفر یا غیرصفر).","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"نمونه آزمون ورودی تیزهوشان"},{"id":"p9-s1","grade":"9","subject":"science","chapter":"حرکت و نیرو","chapterKey":"0","skill":"شتاب","difficulty":"سخت","q":"اگر سرعت متحرکی در ۵ ثانیه از ۱۰ به ۲۵ متربرثانیه برسد، شتاب متوسط چند است؟","options":["۳","۵","۲","۱۵"],"correct":0,"explain":"a = Δv/Δt = (۲۵−۱۰)/۵ = ۳ m/s².","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"آزمون نمونه سمپاد (مفهومی)"},{"id":"c7-01","grade":"7","subject":"science","chapter":"فصل ۵: ماده","chapterKey":"0","skill":"حالت‌های ماده","difficulty":"متوسط","q":"در کدام حالت ماده فاصله ذرات از همه کمتر است؟","options":["مایع","جامد","بخار","گاز"],"correct":1,"explain":"در جامد ذرات منظم و نزدیک‌اند؛ فاصله‌شان از مایع و گاز کمتر است.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"c7-02","grade":"7","subject":"science","chapter":"فصل ۵: ماده","chapterKey":"0","skill":"تغییر فیزیکی","difficulty":"متوسط","q":"ذوب شدن یخ چه نوع تغییری است؟","options":["شیمیایی","فیزیکی","زیستی","هسته‌ای"],"correct":1,"explain":"در ذوب، هویت ماده (آب) عوض نمی‌شود؛ فقط حالت تغییر می‌کند → فیزیکی.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"c7-03","grade":"7","subject":"science","chapter":"فصل ۶: مخلوط","chapterKey":"0","skill":"محلول","difficulty":"سخت","q":"در محلول آب‌نمک، نمک چه نقشی دارد؟","options":["حل‌شونده","کاتالیزگر","حلال","رسوب"],"correct":0,"explain":"در محلول، جزئی که به مقدار کمتر است و حل می‌شود حل‌شونده نام دارد.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"c7-04","grade":"7","subject":"science","chapter":"فصل ۵: ماده","chapterKey":"0","skill":"خواص ماده","difficulty":"متوسط","q":"کدام خاصیت برای شناسایی ماده مناسب‌تر است؟","options":["جرم","چگالی","حجم","شکل ظرف"],"correct":1,"explain":"چگالی نسبت جرم به حجم است و برای هر ماده تقریباً ثابت و شناسایی‌کننده است.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"c8-01","grade":"8","subject":"science","chapter":"فصل ۳: اتم","chapterKey":"0","skill":"ساختار اتم","difficulty":"سخت","q":"بار الکتریکی پروتون و الکترون به ترتیب چگونه است؟","options":["هر دو منفی","مثبت و منفی","هر دو مثبت","منفی و مثبت"],"correct":1,"explain":"پروتون بار مثبت و الکترون بار منفی دارد؛ نوترون خنثی است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"c8-02","grade":"8","subject":"science","chapter":"فصل ۳: اتم","chapterKey":"0","skill":"عدد اتمی","difficulty":"سخت","q":"عدد اتمی یک عنصر برابر است با تعداد …","options":["الکترون‌ها و نوترون‌ها","پروتون‌ها","نوترون‌ها","مولکول‌ها"],"correct":1,"explain":"عدد اتمی = تعداد پروتون‌های هسته؛ هویت عنصر را مشخص می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"c8-03","grade":"8","subject":"science","chapter":"فصل ۴: ترکیب‌ها","chapterKey":"0","skill":"پیوند","difficulty":"متوسط","q":"آب (H₂O) یک … است.","options":["ترکیب","آلیاژ","مخلوط ناهمگن","عنصر"],"correct":0,"explain":"آب از دو عنصر هیدروژن و اکسیژن با نسبت ثابت ساخته شده و ترکیب است.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"c8-04","grade":"8","subject":"science","chapter":"فصل ۵: واکنش","chapterKey":"0","skill":"واکنش شیمیایی","difficulty":"سخت","q":"کدام نشانه واکنش شیمیایی است؟","options":["تولید گاز و تغییر رنگ ماندگار","فقط ذوب شدن","تغییر شکل","فقط خرد شدن"],"correct":0,"explain":"تولید گاز، رسوب، تغییر رنگ ماندگار و آزاد شدن گرما/نور از نشانه‌های واکنش شیمیایی‌اند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"c8-05","grade":"8","subject":"science","chapter":"فصل ۲: محلول‌ها","chapterKey":"0","skill":"غلظت","difficulty":"سخت","q":"اگر مقدار حل‌شونده را زیاد کنیم و حلال ثابت بماند، محلول …","options":["بدون تغییر می‌ماند","غلیظ‌تر می‌شود","جامد می‌شود","رقیق‌تر می‌شود"],"correct":1,"explain":"غلظت با افزایش حل‌شونده (در حلال ثابت) زیاد می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":""},{"id":"c9-01","grade":"9","subject":"science","chapter":"فصل ۱: مواد و نقش آن‌ها","chapterKey":"0","skill":"اسید و باز","difficulty":"سخت","q":"محلول اسیدها معمولاً کاغذ لیتموس آبی را … می‌کنند.","options":["بدون تغییر","سبز","قرمز","آبی‌تر"],"correct":2,"explain":"اسیدها لیتموس آبی را قرمز می‌کنند؛ بازها لیتموس قرمز را آبی می‌کنند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"c9-02","grade":"9","subject":"science","chapter":"فصل ۲: رفتار اتم‌ها","chapterKey":"0","skill":"یون","difficulty":"سخت","q":"اتم وقتی الکترون از دست بدهد به چه تبدیل می‌شود؟","options":["یون مثبت (کاتیون)","یون منفی","ایزوتوپ","مولکول"],"correct":0,"explain":"از دست دادن الکترون → بار مثبت → کاتیون.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"نمونه سوال مفهومی تیزهوشان"},{"id":"c9-03","grade":"9","subject":"science","chapter":"فصل ۲: رفتار اتم‌ها","chapterKey":"0","skill":"جدول تناوبی","difficulty":"سخت","q":"عناصر یک گروه در جدول تناوبی از نظر چه چیزی مشابه‌اند؟","options":["جرم کاملاً یکسان","حالت فیزیکی","تعداد نوترون","خواص شیمیایی"],"correct":3,"explain":"عناصر یک گروه آرایش الکترونی لایه ظرفیت مشابه دارند و خواص شیمیایی نزدیک دارند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":"آزمون نمونه سمپاد"},{"id":"c9-04","grade":"9","subject":"science","chapter":"فصل ۳: ترکیبات","chapterKey":"0","skill":"فرمول شیمیایی","difficulty":"سخت","q":"در فرمول CO₂ چند اتم اکسیژن وجود دارد؟","options":["۱","۳","۲","۴"],"correct":2,"explain":"اندیس ۲ کنار اکسیژن نشان‌دهنده ۲ اتم اکسیژن در هر مولکول است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"c9-05","grade":"9","subject":"science","chapter":"فصل ۱: مواد","chapterKey":"0","skill":"PH","difficulty":"متوسط","q":"محلول با pH برابر ۳ نسبت به محلول با pH برابر ۶ …","options":["غلظت یون هیدروژن کمتر دارد","اسیدی‌تر است","خنثی‌تر است","بازی‌تر است"],"correct":1,"explain":"هرچه pH کوچک‌تر باشد خاصیت اسیدی قوی‌تر است (۳ اسیدی‌تر از ۶).","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"c9-06","grade":"9","subject":"science","chapter":"واکنش‌ها","chapterKey":"0","skill":"قانون بقای جرم","difficulty":"سخت","q":"در یک واکنش شیمیایی بسته، جرم مواد قبل و بعد از واکنش …","options":["کم می‌شود","برابر است","بستگی به دما دارد","زیاد می‌شود"],"correct":1,"explain":"قانون بقای جرم: در سامانه بسته مجموع جرم مواد واکنش‌دهنده و فراورده برابر است.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"آزمون ورودی نمونه"},{"id":"b7-01","grade":"7","subject":"science","chapter":"فصل ۱: تجربه و فکر","chapterKey":"0","skill":"مشاهده علمی","difficulty":"متوسط","q":"اولین گام در روش علمی معمولاً چیست؟","options":["مشاهده و پرسش","انتشار مقاله","نتیجه‌گیری","ساخت نظریه"],"correct":0,"explain":"روش علمی معمولاً با مشاهده دقیق و طرح پرسش آغاز می‌شود.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b7-02","grade":"7","subject":"science","chapter":"فصل ۲: سلول","chapterKey":"0","skill":"ساختار سلول","difficulty":"سخت","q":"کدام بخش کارخانهٔ انرژی سلول جانوری است؟","options":["میتوکندری","واکوئول بزرگ","هسته","دیواره سلولی"],"correct":0,"explain":"میتوکندری محل تنفس سلولی و تولید انرژی (ATP) است.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":""},{"id":"b7-03","grade":"7","subject":"science","chapter":"فصل ۲: سلول","chapterKey":"0","skill":"سلول گیاهی","difficulty":"متوسط","q":"کدام مورد فقط در سلول گیاهی دیده می‌شود؟","options":["دیواره سلولی و کلروپلاست","ریبوزوم","میتوکندری","غشا و هسته"],"correct":0,"explain":"دیواره سلولی و کلروپلاست از ویژگی‌های شاخص سلول گیاهی‌اند.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b7-04","grade":"7","subject":"science","chapter":"فصل ۳: سفرهٔ زنده","chapterKey":"0","skill":"فتوسنتز","difficulty":"سخت","q":"مواد اولیه فتوسنتز کدام‌اند؟","options":["آب و کربن‌دی‌اکسید","اکسیژن و قند","پروتئین و چربی","نیتروژن و نمک"],"correct":0,"explain":"گیاه با آب و CO₂ در حضور نور، قند و اکسیژن می‌سازد.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":""},{"id":"b7-05","grade":"7","subject":"science","chapter":"فصل ۴: گوارش","chapterKey":"0","skill":"آنزیم","difficulty":"متوسط","q":"نقش آنزیم‌های گوارشی چیست؟","options":["ذخیره اکسیژن","ساخت استخوان","تولید خون","تجزیه مواد غذایی به مولکول‌های ساده‌تر"],"correct":3,"explain":"آنزیم‌ها واکنش تجزیه درشت‌مولکول‌ها به واحدهای قابل جذب را سرعت می‌بخشند.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b8-01","grade":"8","subject":"science","chapter":"فصل ۱: تولیدمثل","chapterKey":"0","skill":"تولیدمثل غیرجنسی","difficulty":"متوسط","q":"در تولیدمثل غیرجنسی، تعداد والدین چند است؟","options":["سه","یک","دو","هیچ"],"correct":1,"explain":"تولیدمثل غیرجنسی از روی یک فرد انجام می‌شود و زاده‌ها شبیه همان فردند.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b8-02","grade":"8","subject":"science","chapter":"فصل ۲: تنظیم و هماهنگی","chapterKey":"0","skill":"سیستم عصبی","difficulty":"سخت","q":"پیام عصبی از گیرنده تا مرکز عصبی از کدام مسیر می‌رود؟","options":["اعصاب حسی","اعصاب حرکتی","خون","استخوان"],"correct":0,"explain":"اعصاب حسی پیام را از گیرنده به مراکز عصبی می‌برند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"b8-03","grade":"8","subject":"science","chapter":"فصل ۳: ایمنی","chapterKey":"0","skill":"گلبول سفید","difficulty":"متوسط","q":"کدام سلول در دفاع بدن نقش اصلی دارد؟","options":["پلاکت","گلبول قرمز","سلول پوستی مرده","گلبول سفید"],"correct":3,"explain":"گلبول‌های سفید عوامل بیماری‌زا را شناسایی و نابود می‌کنند.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b8-04","grade":"8","subject":"science","chapter":"فصل ۴: تغذیه و سلامت","chapterKey":"0","skill":"ویتامین","difficulty":"سخت","q":"کمبود کدام ویتامین با بیماری اسکوربوت ارتباط دارد؟","options":["C","D","A","K"],"correct":0,"explain":"کمبود ویتامین C باعث اسکوربوت می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"b8-05","grade":"8","subject":"science","chapter":"فصل ۲: تنظیم","chapterKey":"0","skill":"هورمون","difficulty":"سخت","q":"هورمون‌ها معمولاً از راه … در بدن پخش می‌شوند.","options":["استخوان","پوست","خون","اعصاب فقط"],"correct":2,"explain":"هورمون‌ها توسط غدد درون‌ریز به خون می‌ریزند و به بافت هدف می‌رسند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"b9-01","grade":"9","subject":"science","chapter":"فصل ۱: کنش‌های شیمیایی زندگی","chapterKey":"0","skill":"آنزیم","difficulty":"سخت","q":"آنزیم‌ها از نظر شیمیایی بیشتر از چه نوعی‌اند؟","options":["چربی","اسید نوکلئیک","کربوهیدرات","پروتئین"],"correct":3,"explain":"بیشتر آنزیم‌ها ساختار پروتئینی دارند.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"نمونه سوال تیزهوشان"},{"id":"b9-02","grade":"9","subject":"science","chapter":"فصل ۲: سفرهٔ زندگی","chapterKey":"0","skill":"زنجیره غذایی","difficulty":"متوسط","q":"در زنجیرهٔ غذایی، انرژی در هر سطح چه می‌شود؟","options":["دو برابر می‌شود","ثابت می‌ماند","کاهش می‌یابد","افزایش می‌یابد"],"correct":2,"explain":"در انتقال بین سطوح غذایی بخش زیادی از انرژی به صورت گرما از دست می‌رود.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b9-03","grade":"9","subject":"science","chapter":"فصل ۳: بوم‌سازگان","chapterKey":"0","skill":"عوامل زنده","difficulty":"سخت","q":"کدام مورد عامل غیرزندهٔ بوم‌سازگان است؟","options":["باکتری","گیاه","قارچ","دما و نور"],"correct":3,"explain":"عوامل غیرزنده شامل دما، نور، آب، خاک و مشابه آن‌اند.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":""},{"id":"b9-04","grade":"9","subject":"science","chapter":"فصل ۴: حفظ تنوع زیستی","chapterKey":"0","skill":"انقراض","difficulty":"متوسط","q":"از بین رفتن کامل افراد یک گونه را چه می‌نامند؟","options":["سازگاری","مهاجرت","انتخاب طبیعی","انقراض"],"correct":3,"explain":"انقراض یعنی هیچ فردی از آن گونه روی زمین باقی نماند.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b9-05","grade":"9","subject":"science","chapter":"سلول و مولکول","chapterKey":"0","skill":"DNA","difficulty":"سخت","q":"اطلاعات وراثتی بیشتر در کدام مولکول ذخیره می‌شود؟","options":["DNA","آب","چربی ذخیره‌ای","گلوکز"],"correct":0,"explain":"DNA حامل اطلاعات ژنتیکی است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":"آزمون نمونه سمپاد"},{"id":"b9-06","grade":"9","subject":"science","chapter":"فصل ۲: سفرهٔ زندگی","chapterKey":"0","skill":"تولیدکننده","difficulty":"سخت","q":"نقش اصلی تولیدکننده‌ها در بوم‌سازگان چیست؟","options":["تجزیه لاشه فقط","مصرف گوشت","تبدیل انرژی نور به انرژی شیمیایی","تولید گرمای زمین"],"correct":2,"explain":"تولیدکننده‌ها (عمدتاً گیاهان) با فتوسنتز انرژی نور را به انرژی شیمیایی تبدیل می‌کنند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":"آزمون ورودی نمونه"},{"id":"b9-07","grade":"9","subject":"science","chapter":"سلامت","chapterKey":"0","skill":"بیماری","difficulty":"متوسط","q":"کدام بیماری معمولاً عامل ویروسی دارد؟","options":["آنفلوانزا","سل (باکتریایی)","کزاز","مسمومیت غذایی باکتریایی"],"correct":0,"explain":"آنفلوانزا توسط ویروس ایجاد می‌شود.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b9-s1","grade":"9","subject":"science","chapter":"وراثت","chapterKey":"0","skill":"صفات","difficulty":"سخت","q":"اگر صفتی توسط ژن مغلوب کنترل شود، برای بروز در فنوتیپ چه لازم است؟","options":["نبود ژن","نسخه غالب","فقط یک نسخه مغلوب","دو نسخه مغلوب"],"correct":3,"explain":"صفت مغلوب وقتی ظاهر می‌شود که فرد برای آن هموزیگوت مغلوب باشد.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"آزمون مفهومی سمپاد"},{"id":"m9-s1","grade":"9","subject":"math","chapter":"معادله و تابع","chapterKey":"0","skill":"معادله خط","difficulty":"سخت","q":"شیب خط گذرنده از نقاط (۲,۳) و (۴,۷) کدام است؟","options":["۲","۴","۱","۱/۲"],"correct":0,"explain":"شیب = (۷−۳)/(۴−۲) = ۴/۲ = ۲.","tags":["خرداد","سمپاد","نمونه دولتی"],"image":"<svg viewBox=\"0 0 120 80\" width=\"160\"><line x1=\"20\" y1=\"60\" x2=\"100\" y2=\"20\" stroke=\"#22c55e\" stroke-width=\"2\"/><circle cx=\"40\" cy=\"50\" r=\"3\" fill=\"#fff\"/><circle cx=\"80\" cy=\"30\" r=\"3\" fill=\"#fff\"/><text x=\"60\" y=\"75\" text-anchor=\"middle\" fill=\"#aaa\" font-size=\"10\">(۲,۳) → (۴,۷)</text></svg>","source":"آزمون نمونه سمپاد"},{"id":"m9-s2","grade":"9","subject":"math","chapter":"توان و ریشه","chapterKey":"0","skill":"قوانین توان","difficulty":"سخت","q":"حاصل (۲³)² × ۲⁻⁴ کدام است؟","options":["۸","۲","۱۶","۴"],"correct":3,"explain":"(۲³)² = ۲⁶ و ۲⁶ × ۲⁻⁴ = ۲² = ۴.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"آزمون ورودی تیزهوشان"},{"id":"m9-s3","grade":"9","subject":"math","chapter":"هندسه","chapterKey":"0","skill":"فیثاغورس","difficulty":"سخت","q":"در مثلث قائم‌الزاویه با ساق‌های ۶ و ۸، طول وتر چقدر است؟","options":["۱۰","۷","۱۲","۱۴"],"correct":0,"explain":"وتر = √(۶²+۸²) = √۱۰۰ = ۱۰.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"image":"<svg viewBox=\"0 0 100 80\" width=\"150\"><polygon points=\"15,65 75,65 15,15\" fill=\"none\" stroke=\"#7c5cfc\" stroke-width=\"2\"/><text x=\"40\" y=\"78\" fill=\"#aaa\" font-size=\"10\">۶</text><text x=\"5\" y=\"40\" fill=\"#aaa\" font-size=\"10\">۸</text></svg>","source":"آزمون نمونه سمپاد"},{"id":"m8-s1","grade":"8","subject":"math","chapter":"عددهای گویا","chapterKey":"0","skill":"عملیات","difficulty":"سخت","q":"حاصل ۳/۴ + ۵/۶ کدام است؟","options":["۲","۸/۱۰","۱۵/۲۴","۱۹/۱۲"],"correct":3,"explain":"مخرج مشترک ۱۲: ۹/۱۲ + ۱۰/۱۲ = ۱۹/۱۲.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"نمونه آزمون مستمر"},{"id":"m7-s1","grade":"7","subject":"math","chapter":"عددهای صحیح","chapterKey":"0","skill":"ضرب","difficulty":"سخت","q":"حاصل (−۵)×(−۳)×(۲) برابر است با:","options":["۳۰","−۱۵","۱۰","−۳۰"],"correct":0,"explain":"منفی در منفی می‌شود مثبت؛ ۵×۳×۲ = ۳۰.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"b7-06","grade":"7","subject":"science","chapter":"فصل ۲: سلول","chapterKey":"0","skill":"غشای سلولی","difficulty":"متوسط","q":"غشای سلول چه کاری انجام می‌دهد؟","options":["کنترل ورود و خروج مواد","ذخیره DNA فقط","تولید پروتئین","ساخت دیواره"],"correct":0,"explain":"غشا نفوذپذیری انتخابی دارد و ورود و خروج مواد را تنظیم می‌کند.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b7-07","grade":"7","subject":"science","chapter":"فصل ۳: سفرهٔ زنده","chapterKey":"0","skill":"مصرف‌کننده","difficulty":"متوسط","q":"انسان در زنجیره غذایی معمولاً چه نقشی دارد؟","options":["غیرزنده","مصرف‌کننده","تولیدکننده","تجزیه‌کننده فقط"],"correct":1,"explain":"انسان نمی‌تواند فتوسنتز کند و مصرف‌کننده است.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b8-06","grade":"8","subject":"science","chapter":"فصل ۱: تولیدمثل","chapterKey":"0","skill":"گرده","difficulty":"سخت","q":"گرده‌افشانی در گیاهان گل‌دار برای چیست؟","options":["انتقال دانه گرده به مادگی","جذب آب","تولید اکسیژن مستقیم","ساخت برگ"],"correct":0,"explain":"گرده‌افشانی انتقال دانه گرده به بخش مادگی برای لقاح است.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":""},{"id":"b8-07","grade":"8","subject":"science","chapter":"فصل ۳: ایمنی","chapterKey":"0","skill":"واکسن","difficulty":"سخت","q":"واکسن چگونه به ایمنی کمک می‌کند؟","options":["جای خون را می‌گیرد","مستقیماً باکتری را می‌کشد بدون ایمنی","بدن را برای مقابله با عامل بیماری آماده می‌کند","فقط درد را کم می‌کند"],"correct":2,"explain":"واکسن دستگاه ایمنی را با شکل ضعیف/کشته عامل بیماری آشنا می‌کند تا حافظه ایمنی بسازد.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"b9-08","grade":"9","subject":"science","chapter":"فصل ۳: بوم‌سازگان","chapterKey":"0","skill":"تجزیه‌کننده","difficulty":"متوسط","q":"نقش قارچ‌ها و باکتری‌های تجزیه‌کننده چیست؟","options":["تولید نور","افزایش دما","بازگشت مواد به خاک","مصرف فقط گوشت"],"correct":2,"explain":"تجزیه‌کننده‌ها مواد آلی را به مواد معدنی قابل استفاده برای گیاهان تبدیل می‌کنند.","tags":["خرداد","عادی","نمونه دولتی"],"source":""},{"id":"b9-09","grade":"9","subject":"science","chapter":"فصل ۱","chapterKey":"0","skill":"متابولیسم","difficulty":"سخت","q":"به مجموعه واکنش‌های شیمیایی درون یاخته چه می‌گویند؟","options":["متابولیسم","انقراض","بوم‌سازگان","فتوسنتز فقط"],"correct":0,"explain":"متابولیسم مجموع واکنش‌های ساخت و ساز و تجزیه در یاخته است.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"نمونه آزمون مفهومی"},{"id":"b9-10","grade":"9","subject":"science","chapter":"سلامت بدن","chapterKey":"0","skill":"قلب","difficulty":"سخت","q":"خون اکسیژن‌دار از شش‌ها ابتدا به کدام بخش قلب می‌رسد؟","options":["بطن راست","دهلیز راست","آئورت مستقیم بدون قلب","دهلیز چپ"],"correct":3,"explain":"خون اکسیژن‌دار از شش‌ها به دهلیز چپ وارد می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":""},{"id":"phy7-01","grade":"7","subject":"science","chapter":"فصل ۶: نیرو","chapterKey":"6","skill":"انواع نیرو","difficulty":"سخت","q":"اگر نیرویی به جسم وارد نشود یا برآیند نیروها صفر باشد، کدام درست است؟","options":["جسم حتماً شتاب می‌گیرد","جرم جسم کم می‌شود","سرعت جسم ثابت می‌ماند (صفر یا غیرصفر)","جسم حتماً متوقف می‌شود"],"correct":2,"explain":"طبق قانون اول نیوتن، بدون نیروی خالص، سرعت ثابت می‌ماند.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"phy7-02","grade":"7","subject":"science","chapter":"فصل ۶: نیرو","chapterKey":"6","skill":"اصطکاک","difficulty":"سخت","q":"اصطکاک جنبشی بین دو سطح معمولاً به کدام عامل بستگی دارد؟","options":["جنس سطوح و نیروی عمودی","فقط سرعت نور","حجم جسم","فقط رنگ سطوح"],"correct":0,"explain":"اصطکاک به جنس سطوح در تماس و نیروی عمود بر سطح وابسته است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy7-03","grade":"7","subject":"science","chapter":"فصل ۷: فشار","chapterKey":"7","skill":"فشار","difficulty":"سخت","q":"اگر نیروی ثابت را روی سطح کوچک‌تری وارد کنیم، فشار چه می‌شود؟","options":["صفر می‌شود","کاهش می‌یابد","افزایش می‌یابد","ثابت می‌ماند"],"correct":2,"explain":"P = F/A ؛ با کاهش مساحت، فشار زیاد می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy7-04","grade":"7","subject":"science","chapter":"فصل ۸: انرژی","chapterKey":"8","skill":"انرژی جنبشی","difficulty":"سخت","q":"اگر سرعت جسمی ۲ برابر شود، انرژی جنبشی آن چند برابر می‌شود؟","options":["۲ برابر","بدون تغییر","۴ برابر","۸ برابر"],"correct":2,"explain":"Ek متناسب با v² است؛ دو برابر شدن سرعت → چهار برابر شدن انرژی جنبشی.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy7-05","grade":"7","subject":"science","chapter":"فصل ۸: انرژی","chapterKey":"8","skill":"پایستگی انرژی","difficulty":"سخت","q":"جسمی از ارتفاع رها می‌شود. نزدیک زمین انرژی پتانسیل گرانشی آن … و جنبشی … می‌شود.","options":["زیاد، کم","کم، زیاد","هر دو زیاد","هر دو کم"],"correct":1,"explain":"با کاهش ارتفاع، پتانسیل کم و جنبشی زیاد می‌شود (تبدیل انرژی).","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy7-06","grade":"7","subject":"science","chapter":"فصل ۱۰: گرما","chapterKey":"10","skill":"رسانش","difficulty":"متوسط","q":"کدام ماده معمولاً رسانای بهتر گرما است؟","options":["پشم","مس","هوا","چوب"],"correct":1,"explain":"فلزات مانند مس رسانای خوب گرما هستند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"phy7-07","grade":"7","subject":"science","chapter":"فصل ۹: نور","chapterKey":"9","skill":"بازتاب","difficulty":"سخت","q":"در آینه تخت، تصویر اجسام چگونه است؟","options":["حقیقی و وارونه","مجازی و کوچک‌تر همیشه","حقیقی و هم‌اندازه","مجازی، مستقیم و هم‌اندازه"],"correct":3,"explain":"آینه تخت تصویر مجازی، مستقیم و هم‌اندازه می‌دهد.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy8-01","grade":"8","subject":"science","chapter":"فصل الکتریسیته","chapterKey":"9","skill":"مدار","difficulty":"سخت","q":"در مدار سری، شدت جریان در نقاط مختلف مدار چگونه است؟","options":["در همه جا یکسان است","در باتری صفر است","در لامپ بیشتر است","فقط در سیم‌ها جریان دارد"],"correct":0,"explain":"در مدار سری یک مسیر جریان وجود دارد و شدت جریان در همه جا برابر است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"phy8-02","grade":"8","subject":"science","chapter":"فصل الکتریسیته","chapterKey":"9","skill":"ولتاژ","difficulty":"سخت","q":"واحد اختلاف پتانسیل الکتریکی چیست؟","options":["ولت","آمپر","اهم","وات"],"correct":0,"explain":"اختلاف پتانسیل با ولت سنجیده می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy8-03","grade":"8","subject":"science","chapter":"فصل مغناطیس","chapterKey":"10","skill":"قطب‌ها","difficulty":"متوسط","q":"اگر قطب N یک آهنربا را به قطب N آهنربای دیگر نزدیک کنیم چه می‌شود؟","options":["رانده می‌شوند","خنثی می‌شوند","جرم تغییر می‌کند","جذب می‌شوند"],"correct":0,"explain":"قطب‌های همنام یکدیگر را می‌رانند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"phy8-04","grade":"8","subject":"science","chapter":"فصل نور","chapterKey":"15","skill":"عدسی","difficulty":"سخت","q":"عدسی همگرا پرتوهای موازی را به کجا می‌برد؟","options":["مرکز زمین","بی‌نهایت بدون شکست","پشت عدسی موازی","کانون"],"correct":3,"explain":"عدسی محدب (همگرا) پرتوهای موازی را در کانون جمع می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy8-05","grade":"8","subject":"science","chapter":"فصل صوت","chapterKey":"11","skill":"صدا","difficulty":"سخت","q":"صدا برای انتشار به چه نیاز دارد؟","options":["میدان مغناطیسی","محیط مادی","فقط نور","خلأ کامل"],"correct":1,"explain":"صدا موج مکانیکی است و در خلأ منتشر نمی‌شود.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy9-01","grade":"9","subject":"science","chapter":"فصل ۴: حرکت","chapterKey":"4","skill":"سرعت","difficulty":"سخت","q":"متحرکی در ۱۲ ثانیه مسافت ۹۶ متر را با سرعت ثابت طی می‌کند. سرعتش چند m/s است؟","options":["۱۶","۱۲","۸","۴"],"correct":2,"explain":"v = x/t = ۹۶/۱۲ = ۸ m/s.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"image":"<svg viewBox=\"0 0 160 50\" width=\"180\"><line x1=\"10\" y1=\"30\" x2=\"150\" y2=\"30\" stroke=\"#38bdf8\" stroke-width=\"2\"/><polygon points=\"150,30 140,25 140,35\" fill=\"#38bdf8\"/><text x=\"80\" y=\"18\" text-anchor=\"middle\" fill=\"#aaa\" font-size=\"11\">۹۶ متر در ۱۲ ثانیه</text></svg>"},{"id":"phy9-02","grade":"9","subject":"science","chapter":"فصل ۴: حرکت","chapterKey":"4","skill":"شتاب","difficulty":"سخت","q":"سرعت متحرکی از ۵ m/s به ۱۷ m/s در ۴ ثانیه می‌رسد. شتاب متوسط چند است؟","options":["۱۲","۲","۴","۳"],"correct":3,"explain":"a = Δv/Δt = (۱۷−۵)/۴ = ۳ m/s².","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":"سبک سوال ورودی سمپاد/نمونه"},{"id":"phy9-03","grade":"9","subject":"science","chapter":"فصل ۵: نیرو","chapterKey":"5","skill":"قانون دوم","difficulty":"سخت","q":"به جسمی به جرم ۲ kg نیروی خالص ۶ N وارد می‌شود. شتاب چند m/s² است؟","options":["۴","۱","۱۲","۳"],"correct":3,"explain":"F = ma → a = F/m = ۶/۲ = ۳.","tags":["خرداد","سمپاد","نمونه دولتی"],"source":"سبک سوال ورودی سمپاد"},{"id":"phy9-04","grade":"9","subject":"science","chapter":"فصل ۵: نیرو","chapterKey":"5","skill":"وزن","difficulty":"سخت","q":"وزن جسم ۱ کیلوگرمی روی زمین تقریباً چند نیوتن است؟ (g≈۱۰)","options":["۱۰۰","۱","۰٫۱","۱۰"],"correct":3,"explain":"W = mg ≈ ۱×۱۰ = ۱۰ N.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy9-05","grade":"9","subject":"science","chapter":"فصل ۵: نیرو","chapterKey":"5","skill":"کشش و واکنش","difficulty":"سخت","q":"طبق قانون سوم نیوتن، نیروها همیشه … ظاهر می‌شوند.","options":["جفت و متقابل","تکی","فقط دافعه","فقط جاذبه"],"correct":0,"explain":"هر کنشی، واکنشی برابر و در خلاف جهت دارد.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy9-06","grade":"9","subject":"science","chapter":"فصل ۸: فشار","chapterKey":"8","skill":"فشار مایعات","difficulty":"سخت","q":"فشار در عمق مایع به کدام عامل بستگی دارد؟","options":["فقط شکل ظرف از بالا","عمق و چگالی مایع","فقط رنگ مایع","جرم ظرف"],"correct":1,"explain":"P = ρgh ؛ به چگالی و عمق وابسته است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"phy9-07","grade":"9","subject":"science","chapter":"فصل ۹: ماشین‌ها","chapterKey":"9","skill":"مزیت مکانیکی","difficulty":"سخت","q":"اهرم معمولاً چه کمکی می‌کند؟","options":["افزایش جرم جسم","کاهش نیروی لازم با افزایش جابه‌جایی","حذف اصطکاک کامل","تولید انرژی از هیچ"],"correct":1,"explain":"ماشین‌ها نیرو یا جهت را تغییر می‌دهند؛ کار ایده‌آل پایسته است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"phy9-08","grade":"9","subject":"science","chapter":"فصل ۴: حرکت","chapterKey":"4","skill":"نمودار","difficulty":"سخت","q":"در نمودار مکان–زمان خط راست با شیب ثابت، حرکت چگونه است؟","options":["حرکت دایره‌ای","شتاب افزایشی","سرعت ثابت","ساکن مطلق فقط"],"correct":2,"explain":"شیب نمودار x–t برابر سرعت است؛ خط راست یعنی سرعت ثابت.","tags":["خرداد","سمپاد","نمونه دولتی"],"image":"<svg viewBox=\"0 0 120 80\" width=\"160\"><line x1=\"15\" y1=\"65\" x2=\"100\" y2=\"15\" stroke=\"#22c55e\" stroke-width=\"2\"/><text x=\"60\" y=\"78\" text-anchor=\"middle\" fill=\"#aaa\" font-size=\"10\">x–t</text></svg>","source":"سبک سمپاد"},{"id":"phy9-09","grade":"9","subject":"science","chapter":"فصل ۵: نیرو","chapterKey":"5","skill":"اصطکاک","difficulty":"سخت","q":"نیروی اصطکاک ایستایی حداکثر چه می‌کند؟","options":["مانع شروع حرکت می‌شود تا حد معین","همیشه جسم را عقب می‌برد","جرم را کم می‌کند","وزن را صفر می‌کند"],"correct":0,"explain":"اصطکاک ایستایی تا مقدار بیشینه مانع حرکت نسبی می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"phy9-10","grade":"9","subject":"science","chapter":"فصل ۸: فشار","chapterKey":"8","skill":"فشار","difficulty":"سخت","q":"نیروی ۲۰۰ N روی سطح ۰٫۵ m² چه فشاری ایجاد می‌کند؟","options":["۱۰۰ Pa","۲۰۰ Pa","۴۰۰ Pa","۵۰ Pa"],"correct":2,"explain":"P = F/A = ۲۰۰/۰٫۵ = ۴۰۰ پاسکال.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"source":"سبک نمونه دولتی"},{"id":"sci7-x100","grade":"7","subject":"science","chapter":"فصل گرما","chapterKey":"0","skill":"انرژی درونی","difficulty":"سخت","q":"اگر دمای جسمی بالا برود، انرژی درونی آن معمولاً چه می‌شود؟","options":["ثابت مطلق","صفر می‌شود","کاهش می‌یابد","افزایش می‌یابد"],"correct":3,"explain":"با بالا رفتن دما، ذرات سریع‌تر حرکت می‌کنند و انرژی درونی جسم افزایش می‌یابد.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci7-x101","grade":"7","subject":"science","chapter":"فصل مخلوط","chapterKey":"0","skill":"انواع مخلوط","difficulty":"متوسط","q":"کدام یک مخلوط ناهمگن است؟","options":["آب‌نمک صاف","هوای تمیز","شیر همگن پاستوریزه","شن و آب"],"correct":3,"explain":"در مخلوط ناهمگن (مثل شن و آب) اجزا را می‌توان تشخیص داد و ظاهر آن یکنواخت نیست.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci7-x102","grade":"7","subject":"science","chapter":"فصل نیرو","chapterKey":"0","skill":"وزن","difficulty":"متوسط","q":"نیروی وزن به کدام سمت وارد می‌شود؟","options":["افقی","به سمت مرکز زمین","بالا","تصادفی"],"correct":1,"explain":"وزن همیشه به سمت مرکز زمین (پایین) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci7-x103","grade":"7","subject":"science","chapter":"فصل فشار","chapterKey":"0","skill":"فشار","difficulty":"سخت","q":"واحد فشار در SI چیست؟","options":["پاسکال","ژول","وات","نیوتن"],"correct":0,"explain":"فشار با نیرو بر سطح سنجیده می‌شود و یکای SI آن پاسکال (Pa) است؛ یعنی نیوتن بر متر مربع.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci7-x104","grade":"7","subject":"science","chapter":"فصل سلول","chapterKey":"0","skill":"فتوسنتز","difficulty":"سخت","q":"فتوسنتز بیشتر در کدام بخش سلول گیاهی رخ می‌دهد؟","options":["میتوکندری","هسته","کلروپلاست","دیواره"],"correct":2,"explain":"کلروپلاست‌ها دارای کلروفیل‌اند و محل فتوسنتز در یاختهٔ گیاهی هستند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci7-x105","grade":"7","subject":"science","chapter":"فصل الکتریسیته","chapterKey":"0","skill":"رسانا","difficulty":"متوسط","q":"کدام ماده رسانای الکتریکی خوبی است؟","options":["چوب خشک","لاستیک","شیشه","مس"],"correct":3,"explain":"فلزهایی مثل مس الکترون‌های آزاد دارند و جریان را خوب عبور می‌دهند؛ لاستیک و شیشه عایق‌اند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci7-x106","grade":"7","subject":"science","chapter":"فصل ماده","chapterKey":"0","skill":"چگالی","difficulty":"متوسط","q":"چگالی آب خالص تقریباً چند است؟","options":["۰٫۱","۱ g/cm³","۱۰۰","۱۰"],"correct":1,"explain":"چگالی آب خالص تقریباً ۱ گرم بر سانتی‌متر مکعب (۱۰۰۰ kg/m³) است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci7-x107","grade":"7","subject":"science","chapter":"فصل ماده","chapterKey":"0","skill":"تغییر شیمیایی","difficulty":"سخت","q":"در تغییر شیمیایی کدام درست است؟","options":["فقط مکان عوض می‌شود","فقط شکل عوض می‌شود","جرم همیشه کم می‌شود","ماده جدید ساخته می‌شود"],"correct":3,"explain":"در تغییر شیمیایی اتم‌ها دوباره آرایش می‌یابند و ماده (یا مواد) جدید با خواص متفاوت ساخته می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci7-x108","grade":"7","subject":"science","chapter":"فصل صوت","chapterKey":"0","skill":"انتشار صدا","difficulty":"متوسط","q":"صدا در کجا منتشر نمی‌شود؟","options":["هوا","فلز","آب","خلأ"],"correct":3,"explain":"صوت برای انتشار به محیط مادی نیاز دارد؛ در خلأ ماده‌ای برای ارتعاش وجود ندارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci7-x109","grade":"7","subject":"science","chapter":"فصل نور","chapterKey":"0","skill":"آینه","difficulty":"سخت","q":"آینه تخت تصویر را چگونه نشان می‌دهد؟","options":["بدون تقارن","همیشه کوچک‌تر","مجازی و مستقیم","حقیقی و وارونه"],"correct":2,"explain":"تصویر آینهٔ تخت مجازی، مستقیم و هم‌اندازهٔ جسم است و پشت آینه دیده می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci8-x100","grade":"8","subject":"science","chapter":"فصل الکتریسیته","chapterKey":"0","skill":"مدار موازی","difficulty":"سخت","q":"در مدار موازی اگر یک لامپ بسوزد؟","options":["همه خاموش می‌شوند","جریان صفر مطلق می‌شود","بقیه معمولاً روشن می‌مانند","ولتاژ صفر می‌شود"],"correct":2,"explain":"در مدار موازی هر لامپ شاخهٔ جدا دارد؛ سوختن یکی مسیر بقیه را قطع نمی‌کند.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci8-x102","grade":"8","subject":"science","chapter":"فصل مغناطیس","chapterKey":"0","skill":"قطب","difficulty":"متوسط","q":"قطب‌های ناهمنام آهنربا؟","options":["جذب می‌کنند","خنثی","می‌رانند","بی‌اثر"],"correct":0,"explain":"قطب‌های ناهمنام (N و S) یکدیگر را جذب می‌کنند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci8-x103","grade":"8","subject":"science","chapter":"فصل نور","chapterKey":"0","skill":"عدسی","difficulty":"سخت","q":"عدسی واگرا پرتوهای موازی را؟","options":["جذب می‌کند","واگرا می‌کند","در یک نقطه جمع می‌کند","منعکس می‌کند"],"correct":1,"explain":"عدسی واگرا (مقعر) پرتوهای موازی را از هم دور می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci8-x104","grade":"8","subject":"science","chapter":"فصل گردش خون","chapterKey":"0","skill":"قلب","difficulty":"سخت","q":"خون اکسیژن‌دار از شش به کجا می‌رود؟","options":["کبد","دهلیز چپ","دهلیز راست","بطن راست"],"correct":1,"explain":"خون اکسیژن‌دار از راه سیاهرگ‌های شش‌ها به دهلیز چپ قلب برمی‌گردد.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci8-x105","grade":"8","subject":"science","chapter":"فصل تنظیم","chapterKey":"0","skill":"هورمون","difficulty":"متوسط","q":"هورمون‌ها از طریق چه منتقل می‌شوند؟","options":["استخوان","هوا","فقط اعصاب","خون"],"correct":3,"explain":"هورمون‌ها را غده‌های درون‌ریز می‌سازند و خون آن‌ها را به اندام‌های هدف می‌رساند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci8-x106","grade":"8","subject":"science","chapter":"فصل ایمنی","chapterKey":"0","skill":"واکسن","difficulty":"سخت","q":"واکسن چه می‌کند؟","options":["ایمنی فعال ایجاد می‌کند","مستقیماً درد را کم می‌کند","فقط ویروس می‌سازد","جای خون می‌گیرد"],"correct":0,"explain":"واکسن میکروب ضعیف‌شده یا بخشی از آن را وارد می‌کند تا بدن بدون بیمار شدن، ایمنی فعال بسازد.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci8-x107","grade":"8","subject":"science","chapter":"فصل بوم‌سازگان","chapterKey":"0","skill":"تجزیه","difficulty":"متوسط","q":"تجزیه‌کننده‌ها چه نقشی دارند؟","options":["دما را صفر می‌کنند","فقط گوشت می‌خورند","فقط نور می‌سازند","مواد آلی را به معدنی برمی‌گردانند"],"correct":3,"explain":"تجزیه‌کننده‌ها (مثل قارچ‌ها و باکتری‌ها) بقایای موجودات را به مواد معدنی تبدیل می‌کنند تا دوباره در دسترس گیاهان باشد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci8-x108","grade":"8","subject":"science","chapter":"فصل گرما","chapterKey":"0","skill":"گرمای نهان","difficulty":"سخت","q":"گرمای نهان ذوب یعنی؟","options":["فشار ثابت","افزایش دمای جامد","سرد کردن مایع","گرمای لازم برای ذوب بدون تغییر دما"],"correct":3,"explain":"در ذوب، گرما صرف شکستن پیوند میان ذرات می‌شود و دما تا پایان ذوب ثابت می‌ماند؛ این گرما، گرمای نهان ذوب است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci8-x109","grade":"8","subject":"science","chapter":"فصل ماده","chapterKey":"0","skill":"تغییر فیزیکی","difficulty":"متوسط","q":"کدام تغییر فیزیکی است؟","options":["سوختن کاغذ","ترش شدن شیر","تبخیر آب","زنگ زدن آهن"],"correct":2,"explain":"در تغییر فیزیکی ماده جدید ساخته نمی‌شود؛ تبخیر آب فقط تغییر حالت است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci9-x100","grade":"9","subject":"science","chapter":"فصل حرکت","chapterKey":"0","skill":"شتاب","difficulty":"سخت","q":"شتاب متوسط برابر است با؟","options":["سرعت بر مکان","تغییر سرعت بر زمان","نیرو بر زمان","جرم بر نیرو"],"correct":1,"explain":"شتاب متوسط = تغییر سرعت ÷ مدت زمان.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci9-x101","grade":"9","subject":"science","chapter":"فصل نیرو","chapterKey":"0","skill":"نیوتن","difficulty":"سخت","q":"اگر نیروی خالص صفر باشد؟","options":["جرم صفر است","سرعت حتماً صفر است","حرکت دایره‌ای است","شتاب صفر است"],"correct":3,"explain":"طبق قانون دوم نیوتن اگر نیروی خالص صفر باشد، شتاب هم صفر است (سرعت ثابت می‌ماند).","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci9-x102","grade":"9","subject":"science","chapter":"فصل فشار","chapterKey":"0","skill":"فشار","difficulty":"متوسط","q":"P = F/A نشان‌دهنده چیست؟","options":["فشار","توان","کار","چگالی"],"correct":0,"explain":"P = F/A یعنی فشار برابر نیرو تقسیم بر مساحت سطح.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci9-x103","grade":"9","subject":"science","chapter":"فصل نیرو","chapterKey":"0","skill":"قانون دوم","difficulty":"سخت","q":"طبق F=ma اگر جرم ثابت و نیرو ۲ برابر شود شتاب؟","options":["نصف","۴ برابر","۲ برابر","ثابت"],"correct":2,"explain":"a = F/m؛ اگر جرم ثابت باشد و F دو برابر شود، شتاب هم دو برابر می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci9-x104","grade":"9","subject":"science","chapter":"فصل فشار","chapterKey":"0","skill":"فشار مایع","difficulty":"سخت","q":"در عمق بیشتر مایع، فشار؟","options":["کم می‌شود","ربطی ندارد","بیشتر می‌شود","صفر می‌شود"],"correct":2,"explain":"فشار مایع با عمق متناسب است: P = ρgh؛ پس در عمق بیشتر، فشار بیشتر است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci9-x105","grade":"9","subject":"science","chapter":"فصل ماشین","chapterKey":"0","skill":"اهرم","difficulty":"سخت","q":"مزیت مکانیکی ایده آل اهرم به چه معناست؟","options":["نسبت بازوی محرک به مقاوم","تولید انرژی","کاهش جرم","حذف کامل اصطکاک واقعی"],"correct":0,"explain":"مزیت مکانیکی ایده‌آل اهرم برابر نسبت طول بازوی نیرو (محرک) به بازوی مقاوم است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci9-x106","grade":"9","subject":"science","chapter":"فصل مواد","chapterKey":"0","skill":"اسید","difficulty":"متوسط","q":"اسیدها لیتموس آبی را چه رنگی می‌کنند؟","options":["سبز","آبی‌تر","بدون تغییر","قرمز"],"correct":3,"explain":"اسیدها کاغذ لیتموس آبی را قرمز می‌کنند؛ بازها لیتموس قرمز را آبی می‌کنند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci9-x107","grade":"9","subject":"science","chapter":"فصل اتم","chapterKey":"0","skill":"عدد اتمی","difficulty":"سخت","q":"عدد اتمی برابر تعداد چیست؟","options":["مولکول","یون منفی فقط","پروتون","نوترون"],"correct":2,"explain":"عدد اتمی (Z) برابر تعداد پروتون‌های هسته است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci9-x108","grade":"9","subject":"science","chapter":"فصل زیست","chapterKey":"0","skill":"فتوسنتز","difficulty":"سخت","q":"فتوسنتز کربن‌دی‌اکسید را به چه تبدیل می‌کند؟","options":["فقط نیتروژن","فقط آب نمک","قند و اکسیژن","هلیم"],"correct":2,"explain":"در فتوسنتز، گیاه با نور خورشید کربن‌دی‌اکسید و آب را به گلوکز (قند) و اکسیژن تبدیل می‌کند.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci9-x109","grade":"9","subject":"science","chapter":"فصل بوم‌سازگان","chapterKey":"0","skill":"انرژی","difficulty":"متوسط","q":"در زنجیره غذایی انرژی در هر سطح بالاتر؟","options":["ثابت می‌ماند","کاهش می‌یابد","دو برابر می‌شود","افزایش می‌یابد"],"correct":1,"explain":"در هر سطح غذایی بخش زیادی از انرژی صرف سوخت‌وساز یا به صورت گرما از دست می‌رود؛ پس انرژی کاهش می‌یابد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci9-x110","grade":"9","subject":"science","chapter":"فصل واکنش","chapterKey":"0","skill":"بقای جرم","difficulty":"سخت","q":"قانون بقای جرم می‌گوید؟","options":["جرم بی‌نهایت است","جرم به نور تبدیل می‌شود","جرم در واکنش بسته پایسته است","جرم همیشه کم می‌شود"],"correct":2,"explain":"قانون پایستگی جرم: در سامانهٔ بسته جرم کل پیش و پس از واکنش برابر است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci9-x111","grade":"9","subject":"science","chapter":"فصل اتم","chapterKey":"0","skill":"یون","difficulty":"سخت","q":"یون مثبت چگونه ساخته می‌شود؟","options":["از دست دادن الکترون","افزایش نوترون فقط","از دست دادن پروتون فقط","گرفتن الکترون"],"correct":0,"explain":"اتم با از دست دادن الکترون، بار مثبت پیدا می‌کند و یون مثبت (کاتیون) می‌شود.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"sci9-x112","grade":"9","subject":"science","chapter":"فصل حرکت","chapterKey":"0","skill":"نمودار","difficulty":"سخت","q":"نمودار مکان-زمان خط راست یعنی؟","options":["توقف فقط","سرعت ثابت","حرکت پرتابی","شتاب زیاد شونده"],"correct":1,"explain":"در نمودار مکان‌ـ‌زمان، خط راست یعنی در هر ثانیه یک‌اندازه جابه‌جا می‌شویم؛ سرعت ثابت است.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"sci9-x113","grade":"9","subject":"science","chapter":"فصل نیرو","chapterKey":"0","skill":"گرانش","difficulty":"متوسط","q":"وزن روی ماه نسبت به زمین؟","options":["کمتر است","صفر مطلق همیشه","مساوی است","بیشتر است"],"correct":0,"explain":"گرانش ماه حدود یک‌ششم زمین است، پس وزن جسم روی ماه کمتر ولی جرمش همان است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"sci9-x114","grade":"9","subject":"science","chapter":"فصل موج","chapterKey":"0","skill":"صدا","difficulty":"متوسط","q":"کدام موج برای شنیدن نیاز به محیط مادی دارد؟","options":["نور مرئی","رادیویی در خلأ","پرتو گاما در خلأ","صدا"],"correct":3,"explain":"صوت موج مکانیکی است و به محیط مادی نیاز دارد؛ نور و امواج رادیویی در خلأ هم می‌روند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-lit-1","grade":"7","subject":"literature","chapter":"فصل ۱: دستور زبان","chapterKey":"1","skill":"جملهٔ پرسشی","difficulty":"آسان","q":"کدام یک جملهٔ پرسشی است؟","options":["تو کجا می‌روی؟","او رفت.","چه روز قشنگی است!","به خانه برو."],"correct":0,"explain":"جملهٔ پرسشی برای پرسیدن است و معمولاً با «کجا، چه، چرا...» می‌آید؛ «چه روز قشنگی است!» جملهٔ عاطفی (تعجبی) است.","tags":["عادی"]},{"id":"n7-lit-2","grade":"7","subject":"literature","chapter":"فصل ۲: واژه‌شناسی","chapterKey":"2","skill":"متضاد","difficulty":"آسان","q":"متضاد واژهٔ «دانا» کدام است؟","options":["زیرک","بینا","توانا","نادان"],"correct":3,"explain":"متضاد یعنی واژهٔ ناهم‌معنی و مخالف؛ دانا ≠ نادان.","tags":["عادی"]},{"id":"n7-lit-3","grade":"7","subject":"literature","chapter":"فصل ۳: ادبیات","chapterKey":"3","skill":"قالب شعر","difficulty":"متوسط","q":"فردوسی شاهنامه را در چه قالبی سروده است؟","options":["رباعی","غزل","مثنوی","قصیده"],"correct":2,"explain":"شاهنامه مثنوی است؛ یعنی هر بیت قافیهٔ جداگانه دارد و برای داستان‌های بلند مناسب است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-lit-4","grade":"7","subject":"literature","chapter":"فصل ۳: ادبیات","chapterKey":"3","skill":"قالب شعر","difficulty":"آسان","q":"رباعی چند مصراع دارد؟","options":["۶","۴","۲","۸"],"correct":1,"explain":"رباعی شعری چهار مصراعی است (مصراع‌های ۱، ۲ و ۴ هم‌قافیه‌اند).","tags":["خرداد","عادی"]},{"id":"n7-lit-5","grade":"7","subject":"literature","chapter":"فصل ۳: ادبیات","chapterKey":"3","skill":"تاریخ ادبیات","difficulty":"متوسط","q":"مولوی مثنوی معنوی را در کدام قرن سروده است؟","options":["چهارم هجری","هفتم هجری","دهم هجری","چهاردهم هجری"],"correct":1,"explain":"مولانا جلال‌الدین بلخی (۶۰۴–۶۷۲ ق) در قرن هفتم مثنوی را سرود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-lit-1","grade":"8","subject":"literature","chapter":"فصل ۱: دستور زبان","chapterKey":"1","skill":"نقش‌های دستوری","difficulty":"متوسط","q":"نقش «را» در جملهٔ «کتاب را خواندم» چیست؟","options":["نشانهٔ مفعول","نشانهٔ جمع","حرف اضافه","حرف ربط"],"correct":0,"explain":"«را» بعد از مفعول می‌آید و نشانهٔ مفعول است؛ کتاب (مفعول) + را.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-lit-2","grade":"8","subject":"literature","chapter":"فصل ۲: ادبیات","chapterKey":"2","skill":"قالب شعر","difficulty":"متوسط","q":"در قالب مثنوی قافیه چگونه است؟","options":["قافیه ندارد","هر بیت قافیهٔ جداگانه دارد","فقط مصراع دوم قافیه دارد","همهٔ بیت‌ها یک قافیه دارند"],"correct":1,"explain":"در مثنوی دو مصراع هر بیت هم‌قافیه‌اند، ولی قافیهٔ بیت بعدی تغییر می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-lit-3","grade":"8","subject":"literature","chapter":"فصل ۲: ادبیات","chapterKey":"2","skill":"تاریخ ادبیات","difficulty":"متوسط","q":"حافظ شیرازی در کدام قرن می‌زیست؟","options":["دوم هجری","هشتم هجری","دوازدهم هجری","چهارم هجری"],"correct":1,"explain":"خواجه حافظ شیرازی (حدود ۷۲۷–۷۹۲ ق) شاعر قرن هشتم است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-lit-4","grade":"8","subject":"literature","chapter":"فصل ۱: دستور زبان","chapterKey":"1","skill":"ترکیب وصفی","difficulty":"متوسط","q":"کدام ترکیب «وصفی» است؟","options":["دانش‌آموز کوشا","او رفت","کتاب علی","در مدرسه"],"correct":0,"explain":"در ترکیب وصفی «صفت» بعد از «موصوف» می‌آید: دانش‌آموزِ (موصوف) کوشا (صفت).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-lit-5","grade":"8","subject":"literature","chapter":"فصل ۲: ادبیات","chapterKey":"2","skill":"قالب شعر","difficulty":"سخت","q":"قصیده بیشتر برای چه منظوری سروده می‌شد؟","options":["ستایش (مدح)","داستان‌سرایی","نمایش‌نامه","شعر نو"],"correct":0,"explain":"قصیده شعری بلند با قافیهٔ یکسان است و در ادبیات کهن بیشتر برای مدح و ستایش به کار می‌رفت.","tags":["خرداد","نمونه دولتی"]},{"id":"n9-lit-1","grade":"9","subject":"literature","chapter":"فصل ۱: ادبیات","chapterKey":"1","skill":"تاریخ ادبیات","difficulty":"آسان","q":"سعدی در کدام شهر متولد شد؟","options":["شیراز","تبریز","اصفهان","مشهد"],"correct":0,"explain":"سعدی شیرازی در شیراز به دنیا آمد و آرامگاهش (سعدیه) هم همان‌جاست.","tags":["عادی"]},{"id":"n9-lit-2","grade":"9","subject":"literature","chapter":"فصل ۲: شعر نو","chapterKey":"2","skill":"شاعران","difficulty":"آسان","q":"چه کسی را «پدر شعر نو فارسی» می‌دانند؟","options":["نظامی","فردوسی","نیما یوسفی","سعدی"],"correct":2,"explain":"نیما یوسفی با شعر «افسانه» و ارائهٔ شیوهٔ نو، شعر نیمایی را بنیان نهاد.","tags":["عادی"]},{"id":"n9-lit-3","grade":"9","subject":"literature","chapter":"فصل ۳: آرایه‌ها","chapterKey":"3","skill":"تشخیص","difficulty":"متوسط","q":"به جان‌بخشی به اشیا و پدیده‌ها در شعر چه می‌گویند؟","options":["جناس","تضاد","تلمیح","تشخیص"],"correct":3,"explain":"وقتی ویژگی انسان به چیز بی‌جان نسبت داده شود (مثل «باد می‌خندد») آرایهٔ تشخیص ساخته می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-lit-4","grade":"9","subject":"literature","chapter":"فصل ۲: شعر نو","chapterKey":"2","skill":"شاعران","difficulty":"متوسط","q":"شعر «مرغ سحر» اثر کدام شاعر است؟","options":["ملک‌الشعرا بهار","فردوسی","نیما یوسفی","سعدی"],"correct":0,"explain":"«مرغ سحر ناله سر کن» سرودهٔ محمدتقی بهار (ملک‌الشعرا) در دورهٔ مشروطه است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-lit-5","grade":"9","subject":"literature","chapter":"فصل ۱: دستور زبان","chapterKey":"1","skill":"نهاد","difficulty":"آسان","q":"در جملهٔ «من او را دوست دارم» نهاد کدام است؟","options":["من","دوست","او","را"],"correct":0,"explain":"نهاد انجام‌دهندهٔ فعل است؛ «چه کسی دوست دارد؟ ← من».","tags":["عادی"]},{"id":"n7-soc-1","grade":"7","subject":"social","chapter":"فصل ۱: تاریخ باستان","chapterKey":"1","skill":"ایران باستان","difficulty":"آسان","q":"تخت جمشید در کدام استان قرار دارد؟","options":["فارس","خوزستان","اصفهان","یزد"],"correct":0,"explain":"تخت جمشید (پرسپولیس) در دشت مرودشت استان فارس است و در فهرست جهانی یونسکو ثبت شده.","tags":["عادی"]},{"id":"n7-soc-2","grade":"7","subject":"social","chapter":"فصل ۲: جغرافیا","chapterKey":"2","skill":"قاره‌ها","difficulty":"آسان","q":"بزرگ‌ترین قارهٔ جهان کدام است؟","options":["اروپا","آفریقا","آمریکای شمالی","آسیا"],"correct":3,"explain":"آسیا هم از نظر مساحت و هم جمعیت بزرگ‌ترین قاره است.","tags":["عادی"]},{"id":"n7-soc-3","grade":"7","subject":"social","chapter":"فصل ۲: جغرافیا","chapterKey":"2","skill":"خط استوا","difficulty":"متوسط","q":"خط استوا زمین را به کدام دو نیمکره تقسیم می‌کند؟","options":["بالا و پایین","گرم و سرد","شرقی و غربی","شمالی و جنوبی"],"correct":3,"explain":"استوا مدار ۰ درجه است و زمین را به نیمکرهٔ شمالی و جنوبی تقسیم می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-soc-4","grade":"7","subject":"social","chapter":"فصل ۳: تقویم","chapterKey":"3","skill":"سال شمسی","difficulty":"آسان","q":"سال شمسی ایرانی از کدام روز آغاز می‌شود؟","options":["اول دی","اول مهر","اول فروردین","اول اردیبهشت"],"correct":2,"explain":"سال شمسی با نوروز، یعنی اول فروردین (آغاز بهار) شروع می‌شود.","tags":["عادی"]},{"id":"n7-soc-5","grade":"7","subject":"social","chapter":"فصل ۴: مدنی","chapterKey":"4","skill":"قوهٔ مقننه","difficulty":"متوسط","q":"وظیفهٔ اصلی مجلس شورای اسلامی چیست؟","options":["اجرای قوانین","دادرسی","قانون‌گذاری","فرماندهی ارتش"],"correct":2,"explain":"مجلس نمایندگان مردم است و قوانین را وضع می‌کند (قوهٔ مقننه).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-soc-1","grade":"8","subject":"social","chapter":"فصل ۱: تاریخ","chapterKey":"1","skill":"قاجار","difficulty":"آسان","q":"پایتخت ایران در دورهٔ قاجار کدام شهر بود؟","options":["اصفهان","تهران","تبریز","شیراز"],"correct":1,"explain":"آقامحمدخان قاجار تهران را پایتخت کرد و از آن زمان تهران پایتخت ایران ماند.","tags":["عادی"]},{"id":"n8-soc-2","grade":"8","subject":"social","chapter":"فصل ۱: تاریخ","chapterKey":"1","skill":"صفویه","difficulty":"متوسط","q":"سلسلهٔ صفویه را چه کسی تأسیس کرد؟","options":["شاه اسماعیل اول","شاه عباس اول","کریم‌خان","نادرشاه"],"correct":0,"explain":"شاه اسماعیل اول در سال ۹۰۷ ق در تبریز حکومت صفوی را بنیان گذاشت.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-soc-3","grade":"8","subject":"social","chapter":"فصل ۱: تاریخ","chapterKey":"1","skill":"سیرهٔ پیامبر","difficulty":"آسان","q":"پیامبر اسلام (ص) در کدام شهر متولد شد؟","options":["مکه","مدینه","کوفه","طائف"],"correct":0,"explain":"پیامبر (ص) در سال عام‌الفیل در مکه به دنیا آمد.","tags":["خرداد","عادی"]},{"id":"n8-soc-4","grade":"8","subject":"social","chapter":"فصل ۲: جغرافیا","chapterKey":"2","skill":"اقیانوس‌ها","difficulty":"آسان","q":"بزرگ‌ترین اقیانوس جهان کدام است؟","options":["منجمد شمالی","هند","آرام","اطلس"],"correct":2,"explain":"اقیانوس آرام حدود یک‌سوم سطح زمین را می‌پوشاند.","tags":["عادی"]},{"id":"n8-soc-5","grade":"8","subject":"social","chapter":"فصل ۳: جمعیت","chapterKey":"3","skill":"رشد جمعیت","difficulty":"متوسط","q":"افزایش جمعیت در یک کشور از چه راه‌هایی رخ می‌دهد؟","options":["فقط افزایش دما","زاد و ولد بیشتر از مرگ و مهاجرت ورودی","فقط کم شدن مساحت","کاهش تعداد شهرها"],"correct":1,"explain":"رشد جمعیت از تفاوت زاد و ولد با مرگ و میر و تفاوت مهاجرت ورودی و خروجی به دست می‌آید.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-soc-1","grade":"9","subject":"social","chapter":"فصل ۱: مدنی","chapterKey":"1","skill":"بودجه","difficulty":"متوسط","q":"بودجهٔ سالانهٔ کشور را چه نهادی تصویب می‌کند؟","options":["شورای شهر","قوهٔ قضاییه","وزارت آموزش","مجلس شورای اسلامی"],"correct":3,"explain":"دولت لایحهٔ بودجه را می‌نویسد و مجلس آن را بررسی و تصویب می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-soc-2","grade":"9","subject":"social","chapter":"فصل ۲: روابط جهانی","chapterKey":"2","skill":"سازمان ملل","difficulty":"متوسط","q":"سازمان ملل متحد در چه سالی تأسیس شد؟","options":["۱۹۶۵ میلادی","۱۹۴۵ میلادی","۱۹۹۰ میلادی","۱۹۱۹ میلادی"],"correct":1,"explain":"پس از جنگ جهانی دوم، سازمان ملل در سال ۱۹۴۵ برای حفظ صلح تأسیس شد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-soc-3","grade":"9","subject":"social","chapter":"فصل ۳: تاریخ","chapterKey":"3","skill":"مشروطه","difficulty":"متوسط","q":"نخستین دورهٔ مجلس شورای ملی در چه سالی گشایش یافت؟","options":["۱۳۰۴ شمسی","۱۲۷۰ شمسی","۱۲۸۵ شمسی","۱۳۲۰ شمسی"],"correct":2,"explain":"پس از پیروزی مشروطه، نخستین مجلس در مهر ۱۲۸۵ ش افتتاح شد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-soc-4","grade":"9","subject":"social","chapter":"فصل ۲: جغرافیا","chapterKey":"2","skill":"رودهای جهان","difficulty":"آسان","q":"رود نیل در کدام قاره جریان دارد؟","options":["اروپا","آمریکای جنوبی","آفریقا","آسیا"],"correct":2,"explain":"نیل یکی از طولانی‌ترین رودهای جهان است و از شرق آفریقا به دریای مدیترانه می‌ریزد.","tags":["خرداد","عادی"]},{"id":"n9-soc-5","grade":"9","subject":"social","chapter":"فصل ۳: تاریخ","chapterKey":"3","skill":"قاجار","difficulty":"متوسط","q":"امیرکبیر صدراعظم کدام پادشاه بود؟","options":["فتحعلی‌شاه","احمدشاه","محمدشاه","ناصرالدین‌شاه"],"correct":3,"explain":"میرزا تقی‌خان امیرکبیر در آغاز سلطنت ناصرالدین‌شاه صدراعظم شد و دارالفنون را بنیان گذاشت.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-eng-1","grade":"7","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Verb","difficulty":"آسان","q":"Which word is a verb?","options":["blue","run","table","happy"],"correct":1,"explain":"Verb یعنی فعل (کار): run به معنی دویدن فعل است؛ table اسم و blue/happy صفت‌اند.","tags":["عادی"]},{"id":"n7-eng-2","grade":"7","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Articles","difficulty":"آسان","q":"She is _____ teacher.","options":["an","any","a","two"],"correct":2,"explain":"قبل از اسم مفرد قابل‌شمارشِ غیر معین از a استفاده می‌کنیم (teacher با صامت شروع می‌شود، پس a).","tags":["عادی"]},{"id":"n7-eng-3","grade":"7","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"To be","difficulty":"آسان","q":"My brother _____ twelve years old.","options":["am","is","be","are"],"correct":1,"explain":"برای سوم‌شخص مفرد (my brother) فعل to be می‌شود is.","tags":["عادی"]},{"id":"n7-eng-4","grade":"7","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Plural","difficulty":"متوسط","q":"What is the plural of 'box'?","options":["boxs","boxies","boxen","boxes"],"correct":3,"explain":"اسم‌هایی که به x ،s ،sh ،ch ختم شوند در جمع es می‌گیرند: box ← boxes.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-eng-5","grade":"7","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"Present simple","difficulty":"آسان","q":"I _____ breakfast at seven.","options":["has","have","am have","having"],"correct":1,"explain":"با ضمیر I از شکل ساده have استفاده می‌کنیم.","tags":["عادی"]},{"id":"n8-eng-1","grade":"8","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Present simple","difficulty":"آسان","q":"He _____ football every Sunday.","options":["is play","play","playing","plays"],"correct":3,"explain":"برای He در حال ساده به فعل s اضافه می‌شود: plays.","tags":["خرداد","عادی"]},{"id":"n8-eng-2","grade":"8","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"There is/are","difficulty":"آسان","q":"There _____ a book on the desk.","options":["am","be","are","is"],"correct":3,"explain":"با اسم مفرد (a book) از There is استفاده می‌کنیم.","tags":["عادی"]},{"id":"n8-eng-3","grade":"8","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Irregular verbs","difficulty":"متوسط","q":"What is the past tense of 'buy'?","options":["boughted","buys","buyed","bought"],"correct":3,"explain":"buy فعل بی‌قاعده است: buy ← bought.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-eng-4","grade":"8","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Comparative","difficulty":"متوسط","q":"She is _____ than her sister.","options":["an","taller","any","two"],"correct":1,"explain":"برای صفت‌های کوتاه تفضیلی با er ساخته می‌شود: tall ← taller (+ than).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-eng-5","grade":"8","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"Question","difficulty":"متوسط","q":"What time _____ you get up?","options":["are","does","is","do"],"correct":3,"explain":"در سؤال حال ساده با you از فعل کمکی do استفاده می‌کنیم.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-eng-1","grade":"9","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Conditional","difficulty":"متوسط","q":"If I study hard, I _____ pass the exam.","options":["will","am","did","would"],"correct":0,"explain":"جملهٔ شرطی نوع اول: If + حال ساده ، will + فعل ساده.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-eng-2","grade":"9","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Passive","difficulty":"سخت","q":"The cake _____ by my mother yesterday.","options":["made","is made","has make","was made"],"correct":3,"explain":"گذشتهٔ مجهول: was/were + اسم مفعول؛ yesterday نشانهٔ گذشته است.","tags":["خرداد","نمونه دولتی"]},{"id":"n9-eng-3","grade":"9","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Prepositions of time","difficulty":"متوسط","q":"I have lived here _____ 2010.","options":["at","in","for","since"],"correct":3,"explain":"با نقطهٔ شروع زمان (مثل ۲۰۱۰) از since و با مدت زمان از for استفاده می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-eng-4","grade":"9","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Superlative","difficulty":"متوسط","q":"He is the _____ student in our class.","options":["good","most good","better","best"],"correct":3,"explain":"صفت عالی good می‌شود the best (بی‌قاعده).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-eng-5","grade":"9","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"Word class","difficulty":"متوسط","q":"Which word is a noun?","options":["run","beautiful","quickly","happiness"],"correct":3,"explain":"happiness (شادی) اسم است؛ quickly قید، beautiful صفت و run فعل است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-rel-1","grade":"7","subject":"religious","chapter":"فصل ۱: عبادت","chapterKey":"1","skill":"نماز","difficulty":"آسان","q":"نماز ظهر چند رکعت است؟","options":["۵","۳","۴","۲"],"correct":2,"explain":"نماز ظهر ۴ رکعتی است؛ صبح ۲، مغرب ۳، عصر و عشا ۴ رکعت.","tags":["عادی"]},{"id":"n7-rel-2","grade":"7","subject":"religious","chapter":"فصل ۲: قرآن","chapterKey":"2","skill":"سوره‌ها","difficulty":"آسان","q":"نخستین سورهٔ قرآن کریم کدام است؟","options":["اخلاص","بقره","حمد (فاتحه)","ناس"],"correct":2,"explain":"قرآن با سورهٔ حمد (فاتحةالکتاب) آغاز می‌شود.","tags":["عادی"]},{"id":"n7-rel-3","grade":"7","subject":"religious","chapter":"فصل ۱: عبادت","chapterKey":"1","skill":"قبله","difficulty":"آسان","q":"قبلهٔ مسلمانان کجاست؟","options":["مسجدالاقصی","غار حرا","کعبه","مسجد قبا"],"correct":2,"explain":"مسلمانان در نماز رو به کعبه در مسجدالحرام (مکه) می‌ایستند.","tags":["عادی"]},{"id":"n7-rel-4","grade":"7","subject":"religious","chapter":"فصل ۳: تقویم","chapterKey":"3","skill":"ماه‌های قمری","difficulty":"متوسط","q":"نخستین ماه سال هجری قمری کدام است؟","options":["رجب","صفر","محرم","رمضان"],"correct":2,"explain":"سال هجری قمری با ماه محرم آغاز می‌شود و ماه رمضان نهمین ماه است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-rel-5","grade":"7","subject":"religious","chapter":"فصل ۲: قرآن","chapterKey":"2","skill":"آشنایی با قرآن","difficulty":"آسان","q":"کتاب آسمانی مسلمانان چه نام دارد؟","options":["انجیل","تورات","قرآن","زبور"],"correct":2,"explain":"قرآن کتاب آسمانی مسلمانان و آخرین کتاب الهی است.","tags":["عادی"]},{"id":"n8-rel-1","grade":"8","subject":"religious","chapter":"فصل ۱: عبادت","chapterKey":"1","skill":"نماز","difficulty":"آسان","q":"نماز مغرب چند رکعت است؟","options":["۴","۲","۵","۳"],"correct":3,"explain":"نماز مغرب ۳ رکعتی است.","tags":["عادی"]},{"id":"n8-rel-2","grade":"8","subject":"religious","chapter":"فصل ۲: سیرهٔ پیامبر","chapterKey":"2","skill":"بعثت","difficulty":"آسان","q":"پیامبر (ص) در کدام شهر به رسالت مبعوث شد؟","options":["مکه","مدینه","کوفه","قدس"],"correct":0,"explain":"بعثت پیامبر (ص) در مکه و در غار حرا، در سن ۴۰ سالگی بود.","tags":["خرداد","عادی"]},{"id":"n8-rel-3","grade":"8","subject":"religious","chapter":"فصل ۳: عاشورا","chapterKey":"3","skill":"کربلا","difficulty":"آسان","q":"امام حسین (ع) در کدام سرزمین به شهادت رسید؟","options":["سامرا","نجف","مدینه","کربلا"],"correct":3,"explain":"واقعهٔ عاشورا در روز دهم محرم سال ۶۱ ق در کربلا رخ داد.","tags":["عادی"]},{"id":"n8-rel-4","grade":"8","subject":"religious","chapter":"فصل ۳: ولایت","chapterKey":"3","skill":"غدیر","difficulty":"متوسط","q":"واقعهٔ غدیر خم مربوط به چیست؟","options":["جنگ بدر","فتح مکه","معرفی امام علی (ع) به جانشینی پیامبر","آغاز هجرت"],"correct":2,"explain":"پیامبر (ص) در بازگشت از حجةالوداع در غدیر خم امام علی (ع) را به مردم معرفی کرد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-rel-5","grade":"8","subject":"religious","chapter":"فصل ۱: عبادت","chapterKey":"1","skill":"روزه","difficulty":"آسان","q":"عید فطر پس از پایان کدام ماه است؟","options":["رمضان","محرم","شعبان","ذی‌الحجه"],"correct":0,"explain":"اول شوال، روز عید فطر و پایان ماه مبارک رمضان است.","tags":["عادی"]},{"id":"n9-rel-1","grade":"9","subject":"religious","chapter":"فصل ۱: امامان","chapterKey":"1","skill":"امام رضا","difficulty":"آسان","q":"امام رضا (ع) در کدام شهر مدفون است؟","options":["مشهد","نجف","شیراز","قم"],"correct":0,"explain":"حرم مطهر امام رضا (ع) هشتمین امام شیعیان در مشهد است.","tags":["عادی"]},{"id":"n9-rel-2","grade":"9","subject":"religious","chapter":"فصل ۲: قرآن","chapterKey":"2","skill":"سورهٔ توحید","difficulty":"متوسط","q":"سورهٔ توحید (اخلاص) چند آیه دارد؟","options":["۳","۷","۴","۵"],"correct":2,"explain":"سورهٔ اخلاص ۴ آیه دارد و دربارهٔ یگانگی خداست.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-rel-3","grade":"9","subject":"religious","chapter":"فصل ۳: اصول دین","chapterKey":"3","skill":"اصول دین","difficulty":"متوسط","q":"اصول دین در مذهب شیعه چند مورد است؟","options":["۷","۳","۱۰","۵"],"correct":3,"explain":"توحید، عدل، نبوت، امامت و معاد؛ ۵ اصل. فروع دین ۱۰ مورد است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-rel-4","grade":"9","subject":"religious","chapter":"فصل ۳: فروع دین","chapterKey":"3","skill":"فروع دین","difficulty":"متوسط","q":"فروع دین چند مورد است؟","options":["۷","۵","۱۰","۱۲"],"correct":2,"explain":"فروع دین ۱۰ مورد است؛ مثل نماز، روزه، خمس، زکات، حج، جهاد، امر به معروف و نهی از منکر، تولی و تبری.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-rel-5","grade":"9","subject":"religious","chapter":"فصل ۱: عبادت","chapterKey":"1","skill":"حج","difficulty":"آسان","q":"کعبه در کدام شهر قرار دارد؟","options":["قدس","مکه","نجف","مدینه"],"correct":1,"explain":"کعبه در مسجدالحرام شهر مکه است و مرکز اعمال حج.","tags":["عادی"]},{"id":"n7-geo-1","grade":"7","subject":"geo","chapter":"فصل ۱: نقشه","chapterKey":"1","skill":"جهت‌یابی","difficulty":"آسان","q":"قطب‌نما چه چیزی را نشان می‌دهد؟","options":["جهت‌های جغرافیایی","فشار هوا","ارتفاع","دما"],"correct":0,"explain":"عقربهٔ مغناطیسی قطب‌نما به شمال مغناطیسی اشاره می‌کند و جهت‌ها را مشخص می‌کند.","tags":["خرداد","عادی"]},{"id":"n7-geo-2","grade":"7","subject":"geo","chapter":"فصل ۱: نقشه","chapterKey":"1","skill":"مدارها","difficulty":"متوسط","q":"مدارها روی کره در چه جهتی کشیده شده‌اند؟","options":["شرقی–غربی","شمالی–جنوبی","قطری","همه‌سو"],"correct":0,"explain":"مدارها دایره‌های موازی استوا هستند و در جهت شرق و غرب کشیده شده‌اند؛ نصف‌النهارها شمالی–جنوبی‌اند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-geo-3","grade":"7","subject":"geo","chapter":"فصل ۱: نقشه","chapterKey":"1","skill":"نصف‌النهار مبدأ","difficulty":"متوسط","q":"نصف‌النهار مبدأ از نزدیکی کدام شهر می‌گذرد؟","options":["گرینویچ (لندن)","نیویورک","تهران","پاریس"],"correct":0,"explain":"نصف‌النهار صفر درجه از رصدخانهٔ گرینویچ لندن می‌گذرد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-geo-4","grade":"7","subject":"geo","chapter":"فصل ۲: ایران","chapterKey":"2","skill":"موقعیت","difficulty":"آسان","q":"ایران در کدام قاره قرار دارد؟","options":["استرالیا","آفریقا","اروپا","آسیا"],"correct":3,"explain":"ایران در جنوب‌غرب قارهٔ آسیا قرار دارد.","tags":["عادی"]},{"id":"n7-geo-5","grade":"7","subject":"geo","chapter":"فصل ۱: نقشه","chapterKey":"1","skill":"اقیانوس‌ها","difficulty":"آسان","q":"بزرگ‌ترین اقیانوس جهان کدام است؟","options":["اطلس","هند","منجمد شمالی","آرام"],"correct":3,"explain":"اقیانوس آرام بزرگ‌ترین و عمیق‌ترین اقیانوس جهان است.","tags":["عادی"]},{"id":"n8-geo-1","grade":"8","subject":"geo","chapter":"فصل ۱: منابع آب","chapterKey":"1","skill":"دریاچه‌ها","difficulty":"متوسط","q":"کدام دریاچهٔ ایران آب شور دارد؟","options":["گهر","ارومیه","وان","زریبار"],"correct":1,"explain":"دریاچهٔ ارومیه در شمال‌غرب ایران یکی از بزرگ‌ترین دریاچه‌های شور جهان است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-geo-2","grade":"8","subject":"geo","chapter":"فصل ۱: منابع آب","chapterKey":"1","skill":"دریاها","difficulty":"آسان","q":"بندر چابهار در کنار کدام دریا قرار دارد؟","options":["دریای سرخ","دریای عمان","مدیترانه","دریای خزر"],"correct":1,"explain":"چابهار در استان سیستان و بلوچستان در ساحل دریای عمان است.","tags":["خرداد","عادی"]},{"id":"n8-geo-3","grade":"8","subject":"geo","chapter":"فصل ۲: منابع انرژی","chapterKey":"2","skill":"گاز","difficulty":"متوسط","q":"میدان گازی پارس جنوبی در کجا قرار دارد؟","options":["دریای عمان","خلیج فارس","دریاچهٔ ارومیه","دریای خزر"],"correct":1,"explain":"پارس جنوبی بزرگ‌ترین میدان گازی جهان است و مشترک با قطر در خلیج فارس قرار دارد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-geo-4","grade":"8","subject":"geo","chapter":"فصل ۱: اقلیم","chapterKey":"1","skill":"بارش","difficulty":"متوسط","q":"بیشترین بارندگی در بیشتر نقاط ایران در کدام فصل‌هاست؟","options":["پاییز و زمستان","بهار و تابستان","تابستان","فقط تابستان"],"correct":0,"explain":"سامانه‌های بارشی بیشتر در نیمهٔ سرد سال به ایران می‌رسند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-geo-5","grade":"8","subject":"geo","chapter":"فصل ۱: منابع آب","chapterKey":"1","skill":"رودها","difficulty":"متوسط","q":"رود ارس مرز ایران با کدام کشورها را تشکیل می‌دهد؟","options":["جمهوری آذربایجان و ارمنستان","ترکیه و عراق","پاکستان","افغانستان"],"correct":0,"explain":"ارس در شمال‌غرب ایران مرز طبیعی با ارمنستان و جمهوری آذربایجان است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-geo-1","grade":"9","subject":"geo","chapter":"فصل ۱: خطرها","chapterKey":"1","skill":"زلزله","difficulty":"متوسط","q":"شدت (بزرگی) زلزله را با کدام مقیاس می‌سنجند؟","options":["بوفورت","مرکالی","ریشتر","سلسیوس"],"correct":2,"explain":"مقیاس ریشتر بزرگی زلزله را اندازه می‌گیرد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-geo-2","grade":"9","subject":"geo","chapter":"فصل ۲: محیط‌زیست","chapterKey":"2","skill":"لایهٔ اوزون","difficulty":"متوسط","q":"لایهٔ اوزون از ما در برابر کدام پرتو محافظت می‌کند؟","options":["امواج صوتی","فقط نور مرئی","مادون قرمز","فرابنفش"],"correct":3,"explain":"اوزون بخش زیادی از پرتوهای فرابنفش خورشید را جذب می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-geo-3","grade":"9","subject":"geo","chapter":"فصل ۳: جهان","chapterKey":"3","skill":"بیابان‌ها","difficulty":"آسان","q":"بزرگ‌ترین بیابان گرم جهان کدام است؟","options":["صحرای بزرگ آفریقا","نفود","کالاهاری","گبی"],"correct":0,"explain":"صحرای بزرگ در شمال آفریقا بزرگ‌ترین بیابان گرم جهان است.","tags":["عادی"]},{"id":"n9-geo-4","grade":"9","subject":"geo","chapter":"فصل ۱: زمین","chapterKey":"1","skill":"کوهزایی","difficulty":"سخت","q":"کوه‌های بلند عمدتاً در اثر چه فرایندی شکل می‌گیرند؟","options":["حرکت و برخورد صفحات زمین","باد","بارش باران","جزر و مد"],"correct":0,"explain":"فشار و برخورد صفحات سنگ‌کره باعث چین‌خوردگی و بالا آمدن کوهستان می‌شود.","tags":["خرداد","نمونه دولتی","عادی"]},{"id":"n9-geo-5","grade":"9","subject":"geo","chapter":"فصل ۲: انرژی","chapterKey":"2","skill":"انرژی تجدیدپذیر","difficulty":"متوسط","q":"کدام یک منبع انرژی تجدیدپذیر است؟","options":["گاز طبیعی","زغال‌سنگ","زمین‌گرمایی","نفت"],"correct":2,"explain":"گرمای درون زمین با مصرف تمام نمی‌شود؛ زمین‌گرمایی تجدیدپذیر است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-mat-1","grade":"7","subject":"math","chapter":"فصل ۳: کسر","chapterKey":"3","skill":"تبدیل کسر","difficulty":"آسان","q":"کسر ۳/۴ برابر کدام عدد اعشاری است؟","options":["۰٫۷۵","۰٫۳۴","۰٫۴","۱٫۳۳"],"correct":0,"explain":"۳ ÷ ۴ = ۰٫۷۵.","tags":["عادی"]},{"id":"n7-mat-2","grade":"7","subject":"math","chapter":"فصل ۶: درصد","chapterKey":"6","skill":"درصد","difficulty":"متوسط","q":"۲۵٪ از ۸۰ چند است؟","options":["۳۰","۱۶","۲۵","۲۰"],"correct":3,"explain":"۲۵٪ یعنی یک‌چهارم؛ ۸۰ ÷ ۴ = ۲۰.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-mat-3","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"4","skill":"زاویه‌های مثلث","difficulty":"آسان","q":"مجموع زاویه‌های داخلی هر مثلث چند درجه است؟","options":["۲۷۰","۹۰","۱۸۰","۳۶۰"],"correct":2,"explain":"مجموع زاویه‌های داخلی مثلث همیشه ۱۸۰ درجه است.","tags":["عادی"]},{"id":"n8-mat-1","grade":"8","subject":"math","chapter":"فصل ۷: توان و جذر","chapterKey":"7","skill":"جذر","difficulty":"آسان","q":"حاصل √۱۴۴ کدام است؟","options":["۱۲","۱۴","۷۲","۲۴"],"correct":0,"explain":"۱۲ × ۱۲ = ۱۴۴ ← √۱۴۴ = ۱۲.","tags":["عادی"]},{"id":"n8-mat-2","grade":"8","subject":"math","chapter":"فصل ۳: معادله","chapterKey":"3","skill":"حل معادله","difficulty":"متوسط","q":"اگر ۲x − ۳ = ۷ باشد، x کدام است؟","options":["۲","۴","۷","۵"],"correct":3,"explain":"۲x = ۷ + ۳ = ۱۰ ← x = ۵.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n8-mat-3","grade":"8","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"2","skill":"توان منفی","difficulty":"متوسط","q":"حاصل (−۳)² کدام است؟","options":["−۶","۹","۶","−۹"],"correct":1,"explain":"عدد منفی به توان زوج مثبت می‌شود: (−۳)×(−۳) = ۹.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-mat-1","grade":"9","subject":"math","chapter":"فصل ۷: توان","chapterKey":"7","skill":"توان منفی","difficulty":"متوسط","q":"حاصل ۲⁻² کدام است؟","options":["۴","−۴","−۱/۴","۱/۴"],"correct":3,"explain":"۲⁻² = ۱ ÷ ۲² = ۱/۴.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-mat-2","grade":"9","subject":"math","chapter":"فصل ۴: معادله","chapterKey":"4","skill":"مجموع ریشه‌ها","difficulty":"سخت","q":"مجموع ریشه‌های معادلهٔ x² − ۹ = ۰ کدام است؟","options":["−۳","۳","۹","۰"],"correct":3,"explain":"ریشه‌ها +۳ و −۳ هستند؛ مجموعشان ۰ است.","tags":["خرداد","سمپاد","نمونه دولتی"]},{"id":"n9-mat-3","grade":"9","subject":"math","chapter":"فصل ۵: خط","chapterKey":"5","skill":"شیب خط","difficulty":"متوسط","q":"شیب خط y = ۳x − ۲ کدام است؟","options":["−۲","۱/۳","۳","۲"],"correct":2,"explain":"در معادلهٔ y = mx + b ضریب x شیب است؛ m = ۳.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n7-sci-1","grade":"7","subject":"science","chapter":"فصل ۲: سلول","chapterKey":"2","skill":"اجزای سلول","difficulty":"آسان","q":"کدام بخش یاخته مرکز کنترل فعالیت‌های آن است؟","options":["واکوئل","هسته","دیواره","کلروپلاست"],"correct":1,"explain":"هسته مادهٔ ژنتیکی را در خود دارد و فعالیت‌های یاخته را کنترل می‌کند.","tags":["خرداد","عادی"]},{"id":"n8-sci-1","grade":"8","subject":"science","chapter":"فصل ۴: گوارش","chapterKey":"4","skill":"گوارش","difficulty":"متوسط","q":"گوارش پروتئین‌ها از کدام بخش لولهٔ گوارش آغاز می‌شود؟","options":["مری","دهان","روده بزرگ","معده"],"correct":3,"explain":"آنزیم پپسین در معده گوارش پروتئین‌ها را آغاز می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n9-sci-1","grade":"9","subject":"science","chapter":"فصل ۲: شیمی","chapterKey":"2","skill":"فرمول شیمیایی","difficulty":"آسان","q":"فرمول شیمیایی آب کدام است؟","options":["CO₂","NaCl","H₂O","O₂"],"correct":2,"explain":"هر مولکول آب از ۲ اتم هیدروژن و ۱ اتم اکسیژن ساخته شده است.","tags":["عادی"]},{"id":"n9-sci-2","grade":"9","subject":"science","chapter":"فصل ۳: زیست","chapterKey":"3","skill":"فتوسنتز","difficulty":"آسان","q":"گیاهان در فتوسنتز کدام گاز را آزاد می‌کنند؟","options":["کربن مونوکسید","اکسیژن","نیتروژن","هیدروژن"],"correct":1,"explain":"فراورده‌های فتوسنتز گلوکز و اکسیژن هستند.","tags":["خرداد","عادی"]},{"id":"img9-mat-4","grade":"9","subject":"math","chapter":"فصل ۶: فیثاغورس","chapterKey":"6","skill":"قضیهٔ فیثاغورس","difficulty":"متوسط","q":"طول وتر مثلث قائم‌الزاویهٔ شکل چند است؟","options":["۱۵","۱۷","۱۰","۱۳"],"correct":3,"explain":"وتر = √(۵²+۱۲²) = √(۲۵+۱۴۴) = √۱۶۹ = ۱۳.","tags":["خرداد","عادی","نمونه دولتی"],"image":"<svg viewBox=\"0 0 180 130\" width=\"180\" role=\"img\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Vazirmatn,Tahoma,sans-serif\"><path d=\"M20 110 L20 20 L150 110 Z\" stroke=\"#7c5cfc\"/><rect x=\"20\" y=\"98\" width=\"12\" height=\"12\"/><text x=\"10\" y=\"68\" text-anchor=\"middle\" font-size=\"13\" fill=\"currentColor\" stroke=\"none\">۵</text><text x=\"85\" y=\"126\" text-anchor=\"middle\" font-size=\"13\" fill=\"currentColor\" stroke=\"none\">۱۲</text><text x=\"98\" y=\"56\" text-anchor=\"start\" font-size=\"16\" fill=\"#22c55e\" stroke=\"none\">؟</text></svg>"},{"id":"img7-mat-4","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"4","skill":"محیط","difficulty":"آسان","q":"محیط مستطیل شکل زیر چند واحد است؟","options":["۳۶","۵۲","۲۶","۱۳"],"correct":2,"explain":"محیط = ۲ × (طول + عرض) = ۲ × (۹ + ۴) = ۲۶.","tags":["عادی"],"image":"<svg viewBox=\"0 0 180 110\" width=\"180\" role=\"img\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Vazirmatn,Tahoma,sans-serif\"><rect x=\"25\" y=\"20\" width=\"130\" height=\"60\" stroke=\"#7c5cfc\"/><text x=\"90\" y=\"14\" text-anchor=\"middle\" font-size=\"13\" fill=\"currentColor\" stroke=\"none\">۹</text><text x=\"12\" y=\"55\" text-anchor=\"middle\" font-size=\"13\" fill=\"currentColor\" stroke=\"none\">۴</text></svg>"},{"id":"img8-mat-4","grade":"8","subject":"math","chapter":"فصل ۵: دایره","chapterKey":"5","skill":"محیط دایره","difficulty":"متوسط","q":"محیط دایره‌ای به شعاع ۷ چند است؟ (π ≈ ۲۲/۷)","options":["۲۲","۴۴","۱۴","۱۵۴"],"correct":1,"explain":"محیط = ۲πr = ۲ × (۲۲/۷) × ۷ = ۴۴.","tags":["خرداد","عادی","نمونه دولتی"],"image":"<svg viewBox=\"0 0 150 130\" width=\"150\" role=\"img\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Vazirmatn,Tahoma,sans-serif\"><circle cx=\"75\" cy=\"65\" r=\"48\" stroke=\"#7c5cfc\"/><path d=\"M75 65 L123 65\" stroke=\"#22c55e\"/><circle cx=\"75\" cy=\"65\" r=\"2\" fill=\"currentColor\"/><text x=\"99\" y=\"58\" text-anchor=\"middle\" font-size=\"12\" fill=\"currentColor\" stroke=\"none\">r = ۷</text></svg>"},{"id":"img7-mat-5","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"4","skill":"زاویه‌های مثلث","difficulty":"متوسط","q":"در مثلث شکل زیر، زاویهٔ سوم چند درجه است؟","options":["۶۰°","۱۲۰°","۷۰°","۵۰°"],"correct":0,"explain":"زاویهٔ سوم = ۱۸۰ − (۵۰ + ۷۰) = ۶۰ درجه.","tags":["خرداد","عادی","نمونه دولتی"],"image":"<svg viewBox=\"0 0 190 120\" width=\"190\" role=\"img\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Vazirmatn,Tahoma,sans-serif\"><path d=\"M20 100 L95 20 L170 100 Z\" stroke=\"#7c5cfc\"/><text x=\"48\" y=\"96\" text-anchor=\"middle\" font-size=\"12\" fill=\"currentColor\" stroke=\"none\">۵۰°</text><text x=\"140\" y=\"96\" text-anchor=\"middle\" font-size=\"12\" fill=\"currentColor\" stroke=\"none\">۷۰°</text><text x=\"95\" y=\"50\" text-anchor=\"middle\" font-size=\"16\" fill=\"#22c55e\" stroke=\"none\">؟</text></svg>"},{"id":"img7-mat-6","grade":"7","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"2","skill":"محور عددها","difficulty":"آسان","q":"نقطهٔ قرمز روی محور، کدام عدد را نشان می‌دهد؟","options":["−۲","−۳","۳","۲"],"correct":1,"explain":"نقطه سه واحد در سمت چپِ صفر است، پس عدد −۳ است.","tags":["خرداد","عادی"],"image":"<svg viewBox=\"0 0 240 70\" width=\"240\" role=\"img\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Vazirmatn,Tahoma,sans-serif\"><path d=\"M10 40 H230\"/><path d=\"M20 34 V46\"/><text x=\"20\" y=\"62\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">−۴</text><path d=\"M53 34 V46\"/><text x=\"53\" y=\"62\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">−۳</text><path d=\"M86 34 V46\"/><text x=\"86\" y=\"62\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">−۲</text><path d=\"M119 34 V46\"/><text x=\"119\" y=\"62\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">−۱</text><path d=\"M152 34 V46\"/><text x=\"152\" y=\"62\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">۰</text><path d=\"M185 34 V46\"/><text x=\"185\" y=\"62\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">۱</text><path d=\"M218 34 V46\"/><text x=\"218\" y=\"62\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">۲</text><circle cx=\"53\" cy=\"40\" r=\"6\" fill=\"#ef4444\" stroke=\"none\"/></svg>"},{"id":"img8-mat-5","grade":"8","subject":"math","chapter":"فصل ۹: آمار","chapterKey":"9","skill":"نمودار میله‌ای","difficulty":"آسان","q":"طبق نمودار، کدام ستون بیشترین مقدار را دارد؟","options":["ج","الف","ب","همه برابرند"],"correct":2,"explain":"ستون «ب» بلندتر از بقیه است (مقدار ۷ در برابر ۴ و ۳).","tags":["عادی"],"image":"<svg viewBox=\"0 0 190 130\" width=\"190\" role=\"img\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Vazirmatn,Tahoma,sans-serif\"><path d=\"M20 15 V105 H175\"/><rect x=\"35\" y=\"55\" width=\"32\" height=\"50\" fill=\"#7c5cfc\" stroke=\"none\"/><rect x=\"80\" y=\"25\" width=\"32\" height=\"80\" fill=\"#22c55e\" stroke=\"none\"/><rect x=\"125\" y=\"68\" width=\"32\" height=\"37\" fill=\"#f59e0b\" stroke=\"none\"/><text x=\"51\" y=\"122\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">الف</text><text x=\"96\" y=\"122\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">ب</text><text x=\"141\" y=\"122\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">ج</text></svg>"},{"id":"img8-sci-2","grade":"8","subject":"science","chapter":"فصل ۶: برق","chapterKey":"6","skill":"مدار الکتریکی","difficulty":"متوسط","q":"در مدار سری زیر اگر یکی از لامپ‌ها بسوزد، لامپ دیگر چه می‌شود؟","options":["روشن‌تر می‌شود","منفجر می‌شود","خاموش می‌شود","بدون تغییر می‌ماند"],"correct":2,"explain":"در مدار سری فقط یک مسیر وجود دارد؛ با قطع شدن یک لامپ، جریان در کل مدار قطع می‌شود.","tags":["خرداد","عادی","نمونه دولتی"],"image":"<svg viewBox=\"0 0 210 120\" width=\"210\" role=\"img\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Vazirmatn,Tahoma,sans-serif\"><rect x=\"25\" y=\"25\" width=\"160\" height=\"70\" rx=\"6\"/><path d=\"M25 52 h-6 M25 68 h-12\" stroke=\"#ef4444\"/><circle cx=\"85\" cy=\"25\" r=\"11\" fill=\"var(--bg2)\" stroke=\"#f59e0b\"/><circle cx=\"140\" cy=\"25\" r=\"11\" fill=\"var(--bg2)\" stroke=\"#f59e0b\"/><text x=\"105\" y=\"112\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">باتری و دو لامپ پشت‌سر هم</text></svg>"},{"id":"img8-sci-3","grade":"8","subject":"science","chapter":"فصل ۶: برق","chapterKey":"6","skill":"مدار موازی","difficulty":"متوسط","q":"در مدار موازی زیر اگر لامپ بالایی بسوزد، لامپ پایینی چه می‌شود؟","options":["فوراً می‌سوزد","خاموش می‌شود","ولتاژ صفر می‌شود","روشن می‌ماند"],"correct":3,"explain":"در مدار موازی هر لامپ شاخهٔ مستقل دارد، پس با سوختن یکی، شاخهٔ دیگر برقرار می‌ماند.","tags":["خرداد","عادی","نمونه دولتی"],"image":"<svg viewBox=\"0 0 210 130\" width=\"210\" role=\"img\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Vazirmatn,Tahoma,sans-serif\"><path d=\"M30 30 H180 M30 100 H180 M30 30 V100 M180 30 V100\"/><circle cx=\"105\" cy=\"30\" r=\"11\" fill=\"var(--bg2)\" stroke=\"#f59e0b\"/><circle cx=\"105\" cy=\"100\" r=\"11\" fill=\"var(--bg2)\" stroke=\"#f59e0b\"/><text x=\"105\" y=\"70\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">دو شاخهٔ جدا</text></svg>"},{"id":"img9-sci-3","grade":"9","subject":"science","chapter":"فصل ۱: حرکت","chapterKey":"1","skill":"نمودار مکان-زمان","difficulty":"سخت","q":"نمودار مکان–زمان متحرکی در شکل داده شده است. سرعتش چند متر بر ثانیه است؟","options":["۵","۲۰","۰٫۲۵","۴"],"correct":0,"explain":"سرعت = شیب نمودار = Δx ÷ Δt = ۲۰ ÷ ۴ = ۵ m/s.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"],"image":"<svg viewBox=\"0 0 210 140\" width=\"210\" role=\"img\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Vazirmatn,Tahoma,sans-serif\"><path d=\"M30 15 V110 H190\"/><path d=\"M30 110 L150 20\" stroke=\"#7c5cfc\"/><path d=\"M150 20 V110 M30 20 H150\" stroke-dasharray=\"4 4\" stroke-width=\"1\"/><text x=\"150\" y=\"126\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">۴ s</text><text x=\"14\" y=\"24\" text-anchor=\"middle\" font-size=\"11\" fill=\"currentColor\" stroke=\"none\">۲۰ m</text><text x=\"105\" y=\"128\" text-anchor=\"middle\" font-size=\"10\" fill=\"currentColor\" stroke=\"none\">زمان</text></svg>"},{"id":"n27-lit-1","grade":"7","subject":"literature","chapter":"فصل ۱: دستور زبان","chapterKey":"1","skill":"نهاد","difficulty":"آسان","q":"در جملهٔ «باران می‌بارد» نهاد کدام است؟","options":["باران می‌بارد","باران","می‌بارد","هیچ‌کدام"],"correct":1,"explain":"نهاد کسی یا چیزی است که کار را انجام می‌دهد: چه چیزی می‌بارد؟ ← باران.","tags":["عادی"]},{"id":"n27-lit-2","grade":"7","subject":"literature","chapter":"فصل ۲: واژه‌شناسی","chapterKey":"2","skill":"مترادف","difficulty":"آسان","q":"واژهٔ «گیتی» با کدام واژه هم‌معنی است؟","options":["خاک","جهان","ستاره","آسمان"],"correct":1,"explain":"گیتی در ادبیات فارسی یعنی جهان و دنیا.","tags":["عادی"]},{"id":"n27-lit-3","grade":"7","subject":"literature","chapter":"فصل ۲: واژه‌شناسی","chapterKey":"2","skill":"معنی واژه","difficulty":"آسان","q":"«چاپار» در متن‌های کهن به چه کسی می‌گفتند؟","options":["معمار","پزشک","پیک و قاصد","کشاورز"],"correct":2,"explain":"چاپار کسی بود که نامه و خبر را با اسب به شهرها می‌رساند.","tags":["خرداد","عادی"]},{"id":"n27-lit-4","grade":"7","subject":"literature","chapter":"فصل ۱: دستور زبان","chapterKey":"1","skill":"هجا","difficulty":"متوسط","q":"واژهٔ «کتاب» چند هجا دارد؟","options":["۴","۱","۳","۲"],"correct":3,"explain":"کتاب = کِ + تاب؛ دو هجا.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-lit-5","grade":"7","subject":"literature","chapter":"فصل ۳: ادبیات","chapterKey":"3","skill":"قافیه","difficulty":"متوسط","q":"کدام دو واژه هم‌قافیه‌اند؟","options":["دل – راه","گل – ماه","آب – باغ","دل – گل"],"correct":3,"explain":"هم‌قافیه یعنی پایان یکسان: «ـِل» در دل و گل.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-lit-6","grade":"7","subject":"literature","chapter":"فصل ۳: ادبیات","chapterKey":"3","skill":"آثار ادبی","difficulty":"آسان","q":"کتاب «بوستان» اثر کدام شاعر است؟","options":["حافظ","سعدی","فردوسی","مولوی"],"correct":1,"explain":"سعدی دو اثر مشهور دارد: بوستان (نظم) و گلستان (نثر آمیخته با نظم).","tags":["عادی"]},{"id":"n28-lit-1","grade":"8","subject":"literature","chapter":"فصل ۱: ادبیات","chapterKey":"1","skill":"آثار ادبی","difficulty":"آسان","q":"«مثنوی معنوی» اثر کدام شاعر است؟","options":["نظامی","سعدی","مولوی","عطار"],"correct":2,"explain":"مولانا جلال‌الدین بلخی مثنوی را در قرن هفتم سرود.","tags":["عادی"]},{"id":"n28-lit-2","grade":"8","subject":"literature","chapter":"فصل ۲: آرایه‌ها","chapterKey":"2","skill":"کنایه","difficulty":"متوسط","q":"«سر به هوا بودن» کنایه از چیست؟","options":["پرواز کردن","سرگردان بودن در شهر","حواس‌پرت بودن","بلند بودن"],"correct":2,"explain":"کنایه عبارتی است که معنای ظاهری‌اش مقصود نیست؛ سر به هوا یعنی بی‌دقت و حواس‌پرت.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-lit-3","grade":"8","subject":"literature","chapter":"فصل ۳: دستور زبان","chapterKey":"3","skill":"حرف اضافه","difficulty":"آسان","q":"در جملهٔ «به مدرسه رفتم» حرف اضافه کدام است؟","options":["رفتم","هیچ‌کدام","به","مدرسه"],"correct":2,"explain":"«به» حرف اضافه است و «مدرسه» را به فعل پیوند می‌دهد.","tags":["خرداد","عادی"]},{"id":"n28-lit-4","grade":"8","subject":"literature","chapter":"فصل ۱: ادبیات","chapterKey":"1","skill":"تاریخ ادبیات","difficulty":"متوسط","q":"فردوسی در کدام شهر (ناحیه) به دنیا آمد؟","options":["نیشابور","اصفهان","طوس","شیراز"],"correct":2,"explain":"حکیم ابوالقاسم فردوسی در روستای باژ طبران (طوس) زاده شد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-lit-5","grade":"8","subject":"literature","chapter":"فصل ۳: دستور زبان","chapterKey":"3","skill":"اسم خاص","difficulty":"آسان","q":"کدام یک «اسم خاص» است؟","options":["تهران","دانش‌آموز","شهر","کوه"],"correct":0,"explain":"اسم خاص نام مشخص یک فرد یا مکان است؛ شهر اسم عام و تهران اسم خاص.","tags":["خرداد","عادی"]},{"id":"n29-lit-1","grade":"9","subject":"literature","chapter":"فصل ۱: ادبیات","chapterKey":"1","skill":"آثار ادبی","difficulty":"متوسط","q":"دیوان حافظ بیشتر شامل کدام قالب شعری است؟","options":["رباعی","غزل","قصیده","مثنوی"],"correct":1,"explain":"حافظ استاد غزل فارسی است و بیشتر دیوانش غزل‌هاست.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-lit-2","grade":"9","subject":"literature","chapter":"فصل ۱: ادبیات","chapterKey":"1","skill":"آثار ادبی","difficulty":"متوسط","q":"«خمسه» (پنج گنج) اثر کدام شاعر است؟","options":["سعدی","عطار","فردوسی","نظامی گنجوی"],"correct":3,"explain":"نظامی گنجوی پنج مثنوی بلند دارد که به خمسه معروف است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-lit-3","grade":"9","subject":"literature","chapter":"فصل ۲: عرفان","chapterKey":"2","skill":"آثار ادبی","difficulty":"متوسط","q":"«منطق‌الطیر» اثر کیست؟","options":["عطار نیشابوری","حافظ","سنایی","مولوی"],"correct":0,"explain":"عطار در این منظومهٔ تمثیلی، سفر مرغان به سوی سیمرغ را روایت می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-lit-4","grade":"9","subject":"literature","chapter":"فصل ۲: شعر معاصر","chapterKey":"2","skill":"شاعران","difficulty":"متوسط","q":"پروین اعتصامی بیشتر در کدام قالب شعر سروده است؟","options":["قطعه (و مناظره)","رباعی","نیمایی","غزل"],"correct":0,"explain":"دیوان پروین بیشتر قطعه‌های آموزندهٔ تمثیلی و مناظره است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-lit-5","grade":"9","subject":"literature","chapter":"فصل ۳: دستور زبان","chapterKey":"3","skill":"صفت عالی","difficulty":"آسان","q":"کدام واژه «صفت عالی» است؟","options":["بهترین","خوب","خوبی","بهتر"],"correct":0,"explain":"صفت عالی با «ترین» ساخته می‌شود: خوب ← خوب‌تر ← بهترین (بی‌قاعده).","tags":["عادی"]},{"id":"n29-lit-6","grade":"9","subject":"literature","chapter":"فصل ۳: دستور زبان","chapterKey":"3","skill":"مفعول","difficulty":"آسان","q":"در جملهٔ «علی کتاب را خرید» مفعول کدام است؟","options":["کتاب","علی","خرید","را"],"correct":0,"explain":"چه چیزی را خرید؟ ← کتاب؛ «را» نشانهٔ مفعول است.","tags":["عادی"]},{"id":"n27-soc-1","grade":"7","subject":"social","chapter":"فصل ۱: ایران","chapterKey":"1","skill":"تقسیمات کشوری","difficulty":"آسان","q":"ایران امروز چند استان دارد؟","options":["۳۱","۳۵","۲۸","۲۵"],"correct":0,"explain":"ایران ۳۱ استان دارد و مرکز هر استان یک شهر بزرگ است.","tags":["عادی"]},{"id":"n27-soc-2","grade":"7","subject":"social","chapter":"فصل ۲: تاریخ","chapterKey":"2","skill":"صفویه","difficulty":"متوسط","q":"پایتخت ایران در زمان شاه عباس اول کدام شهر بود؟","options":["شیراز","اصفهان","تبریز","مشهد"],"correct":1,"explain":"شاه عباس پایتخت را از قزوین به اصفهان برد و میدان نقش جهان را ساخت.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-soc-3","grade":"7","subject":"social","chapter":"فصل ۳: مدنی","chapterKey":"3","skill":"شهرداری","difficulty":"آسان","q":"شهرداری بیشتر مسئول چه کارهایی است؟","options":["آموزش دانشگاه","خدمات شهری","جنگ","چاپ پول"],"correct":1,"explain":"شهرداری مسئول نظافت، فضای سبز، حمل‌ونقل و ساخت و ساز شهری است.","tags":["عادی"]},{"id":"n27-soc-4","grade":"7","subject":"social","chapter":"فصل ۱: ایران","chapterKey":"1","skill":"دریا","difficulty":"آسان","q":"دریای شمال ایران چه نام دارد؟","options":["عمان","سرخ","مدیترانه","خزر (مازندران)"],"correct":3,"explain":"دریای خزر در شمال و خلیج فارس و دریای عمان در جنوب ایران هستند.","tags":["عادی"]},{"id":"n27-soc-5","grade":"7","subject":"social","chapter":"فصل ۲: تاریخ","chapterKey":"2","skill":"عاشورا","difficulty":"متوسط","q":"واقعهٔ عاشورا در چه سالی رخ داد؟","options":["۸۰۰ هجری","۱۱ هجری","۶۱ هجری قمری","۲۰۰ هجری"],"correct":2,"explain":"عاشورا دهم محرم سال ۶۱ ق در کربلا بود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-soc-6","grade":"7","subject":"social","chapter":"فصل ۳: مدنی","chapterKey":"3","skill":"وظایف شهروندی","difficulty":"آسان","q":"کدام یک «وظیفهٔ» شهروندی است؟","options":["حق رأی","آموزش رایگان","پرداخت مالیات","آزادی بیان"],"correct":2,"explain":"مالیات وظیفهٔ شهروندان است؛ رأی، بیان و آموزش از حقوق آن‌هاست.","tags":["عادی"]},{"id":"n28-soc-1","grade":"8","subject":"social","chapter":"فصل ۱: تاریخ","chapterKey":"1","skill":"مغول","difficulty":"متوسط","q":"ایلخانان از کدام قوم بودند؟","options":["عرب","مغول","افغان","ترک سلجوقی"],"correct":1,"explain":"هلاکوخان، نوهٔ چنگیز، حکومت ایلخانان مغول را در ایران بنیان گذاشت.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-soc-2","grade":"8","subject":"social","chapter":"فصل ۱: تاریخ","chapterKey":"1","skill":"قاجار و پهلوی","difficulty":"متوسط","q":"پس از قاجار کدام سلسله بر ایران حکومت کرد؟","options":["زند","صفوی","افشار","پهلوی"],"correct":3,"explain":"رضاخان در سال ۱۳۰۴ ش سلسلهٔ پهلوی را آغاز کرد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-soc-3","grade":"8","subject":"social","chapter":"فصل ۱: تاریخ","chapterKey":"1","skill":"ساسانیان","difficulty":"متوسط","q":"بنیان‌گذار سلسلهٔ ساسانی کیست؟","options":["کوروش","اردشیر بابکان","شاپور","انوشیروان"],"correct":1,"explain":"اردشیر بابکان حدود سال ۲۲۴ میلادی ساسانیان را بنیان نهاد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-soc-4","grade":"8","subject":"social","chapter":"فصل ۳: تقویم","chapterKey":"3","skill":"تقویم هجری شمسی","difficulty":"متوسط","q":"مبدأ تقویم هجری شمسی چیست؟","options":["غدیر","هجرت پیامبر (ص)","تولد پیامبر","فتح مکه"],"correct":1,"explain":"تقویم هجری شمسی از سال هجرت پیامبر از مکه به مدینه آغاز می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-soc-5","grade":"8","subject":"social","chapter":"فصل ۲: مدنی","chapterKey":"2","skill":"مجلس خبرگان","difficulty":"سخت","q":"وظیفهٔ اصلی مجلس خبرگان رهبری چیست؟","options":["برگزاری انتخابات شورا","قانون‌گذاری","انتخاب و نظارت بر رهبر","دادرسی"],"correct":2,"explain":"خبرگان رهبری رهبر را انتخاب و بر عملکردش نظارت می‌کنند.","tags":["خرداد","نمونه دولتی"]},{"id":"n28-soc-6","grade":"8","subject":"social","chapter":"فصل ۱: تاریخ","chapterKey":"1","skill":"قاجار","difficulty":"متوسط","q":"قیام تنباکو در ایران علیه چه چیزی بود؟","options":["ورود خودرو","مالیات بر زمین","تغییر تقویم","امتیاز انحصار تنباکو به انگلیس"],"correct":3,"explain":"با فتوای مرجع تقلید، مردم مصرف تنباکو را تحریم کردند و امتیاز لغو شد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-soc-1","grade":"9","subject":"social","chapter":"فصل ۱: جهان","chapterKey":"1","skill":"جنگ جهانی","difficulty":"متوسط","q":"جنگ جهانی اول در چه سالی آغاز شد؟","options":["۱۹۱۴ میلادی","۱۹۳۹","۱۸۹۸","۱۹۴۵"],"correct":0,"explain":"جنگ جهانی اول ۱۹۱۴ تا ۱۹۱۸ و جنگ جهانی دوم ۱۹۳۹ تا ۱۹۴۵ بود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-soc-2","grade":"9","subject":"social","chapter":"فصل ۱: جهان","chapterKey":"1","skill":"جنگ جهانی","difficulty":"متوسط","q":"جنگ جهانی دوم در چه سالی پایان یافت؟","options":["۱۹۴۵ میلادی","۱۹۶۰","۱۹۳۹","۱۹۱۸"],"correct":0,"explain":"جنگ جهانی دوم در سال ۱۹۴۵ پایان یافت.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-soc-3","grade":"9","subject":"social","chapter":"فصل ۲: تاریخ معاصر","chapterKey":"2","skill":"ملی شدن نفت","difficulty":"متوسط","q":"نخست‌وزیر ایران هنگام ملی شدن صنعت نفت چه کسی بود؟","options":["رضاشاه","امیرکبیر","دکتر محمد مصدق","قوام"],"correct":2,"explain":"ملی شدن صنعت نفت در سال ۱۳۲۹–۱۳۳۰ ش در دولت دکتر مصدق انجام شد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-soc-4","grade":"9","subject":"social","chapter":"فصل ۲: تاریخ معاصر","chapterKey":"2","skill":"انقلاب","difficulty":"آسان","q":"رهبر انقلاب اسلامی ایران چه کسی بود؟","options":["رضاشاه","دکتر مصدق","امام خمینی (ره)","امیرکبیر"],"correct":2,"explain":"انقلاب اسلامی با رهبری امام خمینی در ۲۲ بهمن ۱۳۵۷ پیروز شد.","tags":["عادی"]},{"id":"n29-soc-5","grade":"9","subject":"social","chapter":"فصل ۳: مدنی","chapterKey":"3","skill":"شورای نگهبان","difficulty":"سخت","q":"شورای نگهبان بیشتر چه وظیفه‌ای دارد؟","options":["نظارت بر مطابقت قوانین با شرع و قانون اساسی","فرماندهی ارتش","اجرای قوانین","تعیین قیمت‌ها"],"correct":0,"explain":"مصوبات مجلس باید توسط شورای نگهبان با شرع و قانون اساسی تطبیق داده شود.","tags":["خرداد","نمونه دولتی"]},{"id":"n27-eng-1","grade":"7","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Present simple","difficulty":"آسان","q":"She _____ TV every night.","options":["watching","watchs","watch","watches"],"correct":3,"explain":"فعل‌هایی که به ch ختم شوند با He/She/It پسوند es می‌گیرند: watch ← watches.","tags":["عادی"]},{"id":"n27-eng-2","grade":"7","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"To be","difficulty":"آسان","q":"Ali and Reza _____ good friends.","options":["am","is","be","are"],"correct":3,"explain":"برای فاعل جمع (Ali and Reza) از are استفاده می‌کنیم.","tags":["عادی"]},{"id":"n27-eng-3","grade":"7","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Opposites","difficulty":"آسان","q":"What is the opposite of 'big'?","options":["long","small","fast","tall"],"correct":1,"explain":"متضاد big (بزرگ) واژهٔ small (کوچک) است.","tags":["عادی"]},{"id":"n27-eng-4","grade":"7","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Numbers & days","difficulty":"آسان","q":"How many days are there in a week?","options":["five","seven","six","eight"],"correct":1,"explain":"یک هفته seven days (۷ روز) دارد.","tags":["خرداد","عادی"]},{"id":"n27-eng-5","grade":"7","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Months","difficulty":"آسان","q":"Which month comes after March?","options":["April","February","June","May"],"correct":0,"explain":"ماه بعد از March، April است.","tags":["عادی"]},{"id":"n27-eng-6","grade":"7","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"Negative","difficulty":"متوسط","q":"I _____ not like milk.","options":["am","do","is","does"],"correct":1,"explain":"جملهٔ منفی حال ساده با I: I do not like.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-eng-1","grade":"8","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Present continuous","difficulty":"آسان","q":"They _____ playing football now.","options":["is","do","are","am"],"correct":2,"explain":"now نشانهٔ حال استمراری است: are + فعل ing.","tags":["عادی"]},{"id":"n28-eng-2","grade":"8","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Irregular verbs","difficulty":"متوسط","q":"What is the past tense of 'see'?","options":["seen","sees","saw","seed"],"correct":2,"explain":"see ← saw ← seen.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-eng-3","grade":"8","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Quantifiers","difficulty":"متوسط","q":"There aren't _____ apples in the bag.","options":["any","a","an","some"],"correct":0,"explain":"در جملهٔ منفی و سؤالی از any استفاده می‌کنیم.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-eng-4","grade":"8","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"Quantifiers","difficulty":"متوسط","q":"How _____ water do you drink every day?","options":["many","few","a","much"],"correct":3,"explain":"با اسم ناشمارا (water) از much استفاده می‌شود.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-eng-5","grade":"8","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"Modals","difficulty":"آسان","q":"He can _____ English very well.","options":["speaking","speak","speaks","spoke"],"correct":1,"explain":"بعد از can فعل ساده (بدون s) می‌آید.","tags":["خرداد","عادی"]},{"id":"n29-eng-1","grade":"9","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Present perfect","difficulty":"متوسط","q":"I have _____ seen that movie.","options":["ago","already","tomorrow","yesterday"],"correct":1,"explain":"already با حال کامل می‌آید؛ yesterday و ago با گذشتهٔ ساده.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-eng-2","grade":"9","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"Passive","difficulty":"سخت","q":"Cars _____ in factories.","options":["are made","are making","is made","make"],"correct":0,"explain":"حال ساده مجهول: am/is/are + اسم مفعول. فاعل جمع ← are made.","tags":["خرداد","نمونه دولتی"]},{"id":"n29-eng-3","grade":"9","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Conditional","difficulty":"متوسط","q":"If it rains, we _____ stay at home.","options":["are","did","would","will"],"correct":3,"explain":"شرطی نوع اول: If + حال ساده ، will + فعل.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-eng-4","grade":"9","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"Reported speech","difficulty":"سخت","q":"She asked me where I _____.","options":["lived","will live","am living","live"],"correct":0,"explain":"در نقل قول غیرمستقیم فعل یک پله عقب می‌رود: live ← lived.","tags":["خرداد","نمونه دولتی"]},{"id":"n29-eng-5","grade":"9","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"Prepositions","difficulty":"متوسط","q":"He is interested _____ music.","options":["for","at","in","on"],"correct":2,"explain":"عبارت ثابت: be interested in.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-eng-6","grade":"9","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"Conjunctions","difficulty":"سخت","q":"Neither Ali _____ Reza was at school.","options":["but","nor","or","and"],"correct":1,"explain":"ساختار ثابت: neither ... nor ...","tags":["خرداد","نمونه دولتی"]},{"id":"n27-rel-1","grade":"7","subject":"religious","chapter":"فصل ۱: ماه‌ها","chapterKey":"1","skill":"شب قدر","difficulty":"آسان","q":"شب قدر در کدام ماه است؟","options":["محرم","رجب","رمضان","شعبان"],"correct":2,"explain":"شب‌های قدر (۱۹، ۲۱ و ۲۳) در ماه مبارک رمضان‌اند.","tags":["خرداد","عادی"]},{"id":"n27-rel-2","grade":"7","subject":"religious","chapter":"فصل ۲: قرآن","chapterKey":"2","skill":"آیةالکرسی","difficulty":"متوسط","q":"آیةالکرسی در کدام سوره است؟","options":["کوثر","یس","بقره","حمد"],"correct":2,"explain":"آیةالکرسی آیهٔ ۲۵۵ سورهٔ بقره است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-rel-3","grade":"7","subject":"religious","chapter":"فصل ۳: امامان","chapterKey":"3","skill":"امام حسن","difficulty":"آسان","q":"دومین امام شیعیان کیست؟","options":["امام علی (ع)","امام حسن مجتبی (ع)","امام حسین (ع)","امام سجاد (ع)"],"correct":1,"explain":"ترتیب: امام علی، امام حسن، امام حسین.","tags":["عادی"]},{"id":"n27-rel-4","grade":"7","subject":"religious","chapter":"فصل ۳: پیامبران","chapterKey":"3","skill":"نوح","difficulty":"آسان","q":"کدام پیامبر به دستور خدا کشتی ساخت؟","options":["حضرت یوسف (ع)","حضرت نوح (ع)","حضرت عیسی (ع)","حضرت موسی (ع)"],"correct":1,"explain":"حضرت نوح برای نجات مؤمنان از طوفان کشتی ساخت.","tags":["خرداد","عادی"]},{"id":"n27-rel-5","grade":"7","subject":"religious","chapter":"فصل ۱: ماه‌ها","chapterKey":"1","skill":"عید قربان","difficulty":"متوسط","q":"عید قربان در کدام ماه قمری است؟","options":["صفر","رمضان","ذی‌الحجه","شوال"],"correct":2,"explain":"عید قربان دهم ذی‌الحجه است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-rel-6","grade":"7","subject":"religious","chapter":"فصل ۲: کتاب‌های آسمانی","chapterKey":"2","skill":"تورات","difficulty":"آسان","q":"کتاب آسمانی حضرت موسی (ع) چه نام دارد؟","options":["تورات","قرآن","زبور","انجیل"],"correct":0,"explain":"تورات بر موسی، انجیل بر عیسی و زبور بر داوود نازل شد.","tags":["عادی"]},{"id":"n28-rel-1","grade":"8","subject":"religious","chapter":"فصل ۱: امامان","chapterKey":"1","skill":"امام سجاد","difficulty":"متوسط","q":"چهارمین امام شیعیان کیست؟","options":["امام باقر (ع)","امام سجاد (ع)","امام رضا (ع)","امام صادق (ع)"],"correct":1,"explain":"امام سجاد (ع) صاحب «صحیفهٔ سجادیه» است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-rel-2","grade":"8","subject":"religious","chapter":"فصل ۲: پیامبران","chapterKey":"2","skill":"ابراهیم","difficulty":"متوسط","q":"حضرت ابراهیم (ع) به چه لقبی معروف است؟","options":["کلیم‌الله","روح‌الله","صفی‌الله","خلیل‌الله"],"correct":3,"explain":"ابراهیم «خلیل‌الله» (دوست خدا)، موسی «کلیم‌الله» و عیسی «روح‌الله» است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-rel-3","grade":"8","subject":"religious","chapter":"فصل ۳: قرآن","chapterKey":"3","skill":"سورهٔ کوثر","difficulty":"متوسط","q":"سورهٔ کوثر چند آیه دارد؟","options":["۴","۵","۷","۳"],"correct":3,"explain":"کوثر کوتاه‌ترین سورهٔ قرآن و دارای ۳ آیه است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-rel-4","grade":"8","subject":"religious","chapter":"فصل ۱: مکان‌ها","chapterKey":"1","skill":"مسجدالنبی","difficulty":"آسان","q":"مسجدالنبی در کدام شهر قرار دارد؟","options":["قدس","مدینه","نجف","مکه"],"correct":1,"explain":"مسجدالنبی در مدینه و آرامگاه پیامبر (ص) در آن است.","tags":["عادی"]},{"id":"n28-rel-5","grade":"8","subject":"religious","chapter":"فصل ۱: مکان‌ها","chapterKey":"1","skill":"مسجد قبا","difficulty":"متوسط","q":"نخستین مسجد اسلام که پیامبر (ص) پس از هجرت بنا نهاد کدام است؟","options":["مسجد الاقصی","مسجدالحرام","مسجد قبا","مسجد کوفه"],"correct":2,"explain":"پیامبر هنگام ورود به مدینه، مسجد قبا را بنا کرد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-rel-1","grade":"9","subject":"religious","chapter":"فصل ۱: امامان","chapterKey":"1","skill":"امام صادق","difficulty":"متوسط","q":"ششمین امام شیعیان کیست؟","options":["امام باقر (ع)","امام رضا (ع)","امام جعفر صادق (ع)","امام کاظم (ع)"],"correct":2,"explain":"امام صادق (ع) بنیان‌گذار مکتب علمی فقه جعفری است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-rel-2","grade":"9","subject":"religious","chapter":"فصل ۱: مکان‌ها","chapterKey":"1","skill":"حرم حضرت معصومه","difficulty":"آسان","q":"حرم حضرت معصومه (س) در کدام شهر است؟","options":["شیراز","قم","مشهد","ری"],"correct":1,"explain":"حضرت معصومه (س) خواهر امام رضا (ع) است و در قم آرمیده.","tags":["عادی"]},{"id":"n29-rel-3","grade":"9","subject":"religious","chapter":"فصل ۲: اخلاق","chapterKey":"2","skill":"جهاد اکبر","difficulty":"متوسط","q":"«جهاد اکبر» به چه معناست؟","options":["مبارزه با نفس","سفر حج","جنگ با دشمن","روزه‌داری"],"correct":0,"explain":"طبق روایت، مبارزه با هوای نفس از جهاد با دشمن بزرگ‌تر است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-rel-4","grade":"9","subject":"religious","chapter":"فصل ۳: مناسبت‌ها","chapterKey":"3","skill":"غدیر","difficulty":"متوسط","q":"روز عید غدیر خم چه تاریخی است؟","options":["۲۷ رجب","۱۰ محرم","۱ شوال","۱۸ ذی‌الحجه"],"correct":3,"explain":"غدیر در ۱۸ ذی‌الحجه سال دهم هجری رخ داد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-geo-1","grade":"7","subject":"geo","chapter":"فصل ۱: قاره‌ها","chapterKey":"1","skill":"قاره‌ها","difficulty":"آسان","q":"کوچک‌ترین قارهٔ جهان کدام است؟","options":["اقیانوسیه (استرالیا)","قطب جنوب","اروپا","آفریقا"],"correct":0,"explain":"اقیانوسیه از نظر مساحت کوچک‌ترین قاره است.","tags":["خرداد","عادی"]},{"id":"n27-geo-2","grade":"7","subject":"geo","chapter":"فصل ۱: عوارض","chapterKey":"1","skill":"قله‌ها","difficulty":"آسان","q":"بلندترین قلهٔ جهان کدام است؟","options":["دماوند","کلیمانجارو","اورست","آلپ"],"correct":2,"explain":"قلهٔ اورست در هیمالیا حدود ۸۸۴۸ متر ارتفاع دارد.","tags":["عادی"]},{"id":"n27-geo-3","grade":"7","subject":"geo","chapter":"فصل ۱: کشورها","chapterKey":"1","skill":"کشورها","difficulty":"آسان","q":"پهناورترین کشور جهان کدام است؟","options":["چین","برزیل","کانادا","روسیه"],"correct":3,"explain":"روسیه با بیش از ۱۷ میلیون کیلومتر مربع بزرگ‌ترین کشور جهان است.","tags":["عادی"]},{"id":"n27-geo-4","grade":"7","subject":"geo","chapter":"فصل ۲: ایران","chapterKey":"2","skill":"موقعیت","difficulty":"آسان","q":"خلیج فارس در کدام سمت ایران قرار دارد؟","options":["شرق","جنوب","شمال","غرب"],"correct":1,"explain":"مرز آبی جنوب ایران خلیج فارس و دریای عمان است.","tags":["عادی"]},{"id":"n27-geo-5","grade":"7","subject":"geo","chapter":"فصل ۱: نقشه","chapterKey":"1","skill":"نصف‌النهار مبدأ","difficulty":"متوسط","q":"نصف‌النهار مبدأ چند درجه است؟","options":["۴۵ درجه","۹۰ درجه","۰ درجه","۱۸۰ درجه"],"correct":2,"explain":"نصف‌النهار گرینویچ مبدأ است و طول جغرافیایی را از ۰ تا ۱۸۰ شرقی و غربی می‌شمارند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-geo-6","grade":"7","subject":"geo","chapter":"فصل ۱: کشورها","chapterKey":"1","skill":"قاره‌ها","difficulty":"آسان","q":"گرم‌ترین قارهٔ جهان کدام است؟","options":["آسیا","اروپا","آفریقا","قطب جنوب"],"correct":2,"explain":"آفریقا بیشتر در منطقهٔ استوایی و حاره‌ای قرار دارد.","tags":["عادی"]},{"id":"n28-geo-1","grade":"8","subject":"geo","chapter":"فصل ۱: رودها","chapterKey":"1","skill":"کارون","difficulty":"متوسط","q":"طولانی‌ترین رود ایران که تمام مسیرش در داخل کشور است، کدام است؟","options":["سفیدرود","هیرمند","ارس","کارون"],"correct":3,"explain":"کارون از زاگرس سرچشمه می‌گیرد و به خلیج فارس می‌ریزد.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-geo-2","grade":"8","subject":"geo","chapter":"فصل ۲: جزایر","chapterKey":"2","skill":"جزیرهٔ قشم","difficulty":"متوسط","q":"بزرگ‌ترین جزیرهٔ ایران کدام است؟","options":["خارک","کیش","هرمز","قشم"],"correct":3,"explain":"جزیرهٔ قشم در تنگهٔ هرمز بزرگ‌ترین جزیرهٔ خلیج فارس و ایران است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-geo-3","grade":"8","subject":"geo","chapter":"فصل ۲: کویرها","chapterKey":"2","skill":"دشت کویر","difficulty":"متوسط","q":"بزرگ‌ترین بیابان (کویر) ایران کدام است؟","options":["دشت آزادگان","دشت کویر","دشت مغان","دشت لوت"],"correct":1,"explain":"دشت کویر در فلات مرکزی بزرگ‌تر از دشت لوت است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-geo-4","grade":"8","subject":"geo","chapter":"فصل ۱: اقلیم","chapterKey":"1","skill":"بادها","difficulty":"سخت","q":"بیشتر بارش‌های ایران را کدام بادها همراه دارند؟","options":["بادهای قطبی","بادهای موسمی","بادهای شرقی","بادهای غربی"],"correct":3,"explain":"سامانه‌های مرطوب بادهای غربی از مدیترانه به ایران می‌رسند.","tags":["خرداد","نمونه دولتی"]},{"id":"n28-geo-5","grade":"8","subject":"geo","chapter":"فصل ۲: شهرها","chapterKey":"2","skill":"شهرها","difficulty":"آسان","q":"اهواز مرکز کدام استان است؟","options":["بوشهر","فارس","کرمان","خوزستان"],"correct":3,"explain":"اهواز در جلگهٔ خوزستان کنار رود کارون قرار دارد.","tags":["عادی"]},{"id":"n28-geo-6","grade":"8","subject":"geo","chapter":"فصل ۱: دریاها","chapterKey":"1","skill":"دریای خزر","difficulty":"آسان","q":"دریای مازندران چه نام دیگری دارد؟","options":["دریای خزر","دریای عمان","دریای سیاه","دریای مرده"],"correct":0,"explain":"این دریا را مازندران، خزر و کاسپین هم می‌نامند.","tags":["خرداد","عادی"]},{"id":"n29-geo-1","grade":"9","subject":"geo","chapter":"فصل ۱: اقیانوس‌ها","chapterKey":"1","skill":"اقیانوس آرام","difficulty":"متوسط","q":"عمیق‌ترین اقیانوس جهان کدام است؟","options":["منجمد شمالی","هند","اطلس","آرام"],"correct":3,"explain":"عمیق‌ترین نقطهٔ جهان (گودال ماریانا) در اقیانوس آرام است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-geo-2","grade":"9","subject":"geo","chapter":"فصل ۲: محیط‌زیست","chapterKey":"2","skill":"گرمایش جهانی","difficulty":"متوسط","q":"کدام گاز بیشترین نقش را در گرمایش جهانی دارد؟","options":["کربن‌دی‌اکسید","نیتروژن","اکسیژن","آرگون"],"correct":0,"explain":"سوختن سوخت‌های فسیلی CO₂ را افزایش می‌دهد و گرمای زمین را بیشتر می‌کند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-geo-3","grade":"9","subject":"geo","chapter":"فصل ۱: زلزله","chapterKey":"1","skill":"رومرکز","difficulty":"سخت","q":"نقطه‌ای از سطح زمین که درست بالای کانون زلزله قرار دارد، چه نام دارد؟","options":["هم‌لرز","رومرکز","کانون","گسل"],"correct":1,"explain":"کانون درون زمین است و نقطهٔ بالای آن روی سطح زمین رومرکز نام دارد.","tags":["خرداد","نمونه دولتی"]},{"id":"n29-geo-4","grade":"9","subject":"geo","chapter":"فصل ۱: زلزله","chapterKey":"1","skill":"گسل","difficulty":"متوسط","q":"گسل چیست؟","options":["رودخانهٔ زیرزمینی","نوعی کوه آتشفشانی","شکستگی در پوستهٔ زمین که دو طرفش جابه‌جا می‌شود","لایهٔ هوای بالا"],"correct":2,"explain":"زلزله‌ها بیشتر در اثر حرکت در امتداد گسل‌ها رخ می‌دهند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-geo-5","grade":"9","subject":"geo","chapter":"فصل ۳: اقتصاد","chapterKey":"3","skill":"اوپک","difficulty":"سخت","q":"آیا ایران عضو سازمان کشورهای صادرکنندهٔ نفت (اوپک) است؟","options":["بله، ایران از بنیان‌گذاران اوپک است","نه، هرگز عضو نبوده","فقط ناظر است","فقط واردکنندهٔ نفت است"],"correct":0,"explain":"ایران یکی از پنج کشور بنیان‌گذار اوپک در سال ۱۹۶۰ است.","tags":["خرداد","نمونه دولتی"]},{"id":"n27-mat-1","grade":"7","subject":"math","chapter":"فصل ۳: کسر","chapterKey":"3","skill":"جمع کسرها","difficulty":"آسان","q":"حاصل ۲/۳ + ۱/۳ کدام است؟","options":["۲/۹","۱","۳/۶","۱/۲"],"correct":1,"explain":"مخرج‌ها برابرند؛ صورت‌ها را جمع می‌کنیم: ۳/۳ = ۱.","tags":["خرداد","عادی"]},{"id":"n27-mat-2","grade":"7","subject":"math","chapter":"فصل ۲: ترتیب عملیات","chapterKey":"2","skill":"ترتیب","difficulty":"متوسط","q":"حاصل ۱۲ ÷ ۴ × ۳ کدام است؟","options":["۹","۳۶","۴","۱"],"correct":0,"explain":"از چپ به راست: ۱۲ ÷ ۴ = ۳ و ۳ × ۳ = ۹.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-mat-3","grade":"7","subject":"math","chapter":"فصل ۵: ب.م.م","chapterKey":"5","skill":"ب.م.م","difficulty":"متوسط","q":"ب.م.م دو عدد ۱۸ و ۲۴ کدام است؟","options":["۷۲","۱۲","۳","۶"],"correct":3,"explain":"شمارنده‌های مشترک ۱۸ و ۲۴: ۱، ۲، ۳، ۶ ← بزرگ‌ترینشان ۶.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-mat-4","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"4","skill":"مساحت مثلث","difficulty":"آسان","q":"مساحت مثلثی با قاعدهٔ ۸ و ارتفاع ۵ چند است؟","options":["۱۳","۲۰","۲۶","۴۰"],"correct":1,"explain":"S = (۸ × ۵) / ۲ = ۲۰.","tags":["عادی"]},{"id":"n27-mat-5","grade":"7","subject":"math","chapter":"فصل ۳: کسر","chapterKey":"3","skill":"اعشار","difficulty":"آسان","q":"عدد ۰٫۵ برابر کدام کسر است؟","options":["۱/۵","۱/۲","۵/۱","۲/۵"],"correct":1,"explain":"۰٫۵ = ۵/۱۰ = ۱/۲.","tags":["خرداد","عادی"]},{"id":"n28-mat-1","grade":"8","subject":"math","chapter":"فصل ۶: جبر","chapterKey":"6","skill":"اتحاد","difficulty":"متوسط","q":"(x + ۲)² کدام است؟","options":["x² + ۲x + ۴","x² + ۴x + ۲","x² + ۴x + ۴","x² + ۴"],"correct":2,"explain":"(a+b)² = a² + ۲ab + b² ← x² + ۴x + ۴.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-mat-2","grade":"8","subject":"math","chapter":"فصل ۷: توان","chapterKey":"7","skill":"قوانین توان","difficulty":"متوسط","q":"حاصل ۳² × ۳³ کدام است؟","options":["۳⁵","۹⁶","۳⁶","۹⁵"],"correct":0,"explain":"در ضرب با پایهٔ یکسان نماها را جمع می‌کنیم: ۲ + ۳ = ۵.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-mat-3","grade":"8","subject":"math","chapter":"فصل ۷: جذر","chapterKey":"7","skill":"جذر","difficulty":"آسان","q":"حاصل √۸۱ کدام است؟","options":["۴٫۵","۱۱","۹","۸"],"correct":2,"explain":"۹ × ۹ = ۸۱.","tags":["خرداد","عادی"]},{"id":"n28-mat-4","grade":"8","subject":"math","chapter":"فصل ۵: خط","chapterKey":"5","skill":"شیب خط","difficulty":"متوسط","q":"شیب خطی که از (۰، ۰) و (۲، ۶) می‌گذرد چند است؟","options":["۶","۳","۱/۳","۲"],"correct":1,"explain":"شیب = (۶ − ۰) / (۲ − ۰) = ۳.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-mat-5","grade":"8","subject":"math","chapter":"فصل ۳: معادله","chapterKey":"3","skill":"حل معادله","difficulty":"آسان","q":"اگر ۳x = ۱۸ باشد، x کدام است؟","options":["۶","۱۵","۳","۹"],"correct":0,"explain":"هر دو طرف را بر ۳ تقسیم می‌کنیم: x = ۶.","tags":["عادی"]},{"id":"n29-mat-1","grade":"9","subject":"math","chapter":"فصل ۴: معادله","chapterKey":"4","skill":"معادلهٔ درجه ۲","difficulty":"متوسط","q":"ریشه‌های معادلهٔ x² − ۴x = ۰ کدام‌اند؟","options":["۱ و ۴","۰ و ۴","−۴ و ۰","۲ و ۲"],"correct":1,"explain":"x(x − ۴) = ۰ ← x = ۰ یا x = ۴.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-mat-2","grade":"9","subject":"math","chapter":"فصل ۶: مثلثات","chapterKey":"6","skill":"نسبت مثلثاتی","difficulty":"متوسط","q":"sin ۳۰° برابر کدام است؟","options":["۱/۲","√۳/۲","۱","۰"],"correct":0,"explain":"از مثلث ۳۰-۶۰-۹۰: ضلع مقابل ۳۰° نصف وتر است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-mat-3","grade":"9","subject":"math","chapter":"فصل ۲: ترکیبات","chapterKey":"2","skill":"فاکتوریل","difficulty":"سخت","q":"حاصل ۵! ÷ ۳! کدام است؟","options":["۲۰","۱۲۰","۱۰","۶"],"correct":0,"explain":"۵! = ۱۲۰ و ۳! = ۶ ← ۱۲۰ ÷ ۶ = ۲۰.","tags":["خرداد","سمپاد","نمونه دولتی","عادی"]},{"id":"n29-mat-4","grade":"9","subject":"math","chapter":"فصل ۵: فاصله","chapterKey":"5","skill":"فاصلهٔ دو نقطه","difficulty":"متوسط","q":"فاصلهٔ دو نقطهٔ (۰، ۰) و (۶، ۸) چقدر است؟","options":["۱۰","۱۴","۷","۴۸"],"correct":0,"explain":"فاصله = √(۶² + ۸²) = √۱۰۰ = ۱۰.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-sci-1","grade":"7","subject":"science","chapter":"فصل ۳: ماده","chapterKey":"3","skill":"چگالی","difficulty":"متوسط","q":"جسمی با جرم ۲۰ گرم و حجم ۴ سانتی‌متر مکعب چه چگالی‌ای دارد؟","options":["۵ گرم بر سانتی‌متر مکعب","۸۰","۱۶","۰٫۲"],"correct":0,"explain":"چگالی = جرم ÷ حجم = ۲۰ ÷ ۴ = ۵.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n27-sci-2","grade":"7","subject":"science","chapter":"فصل ۳: ماده","chapterKey":"3","skill":"ذوب","difficulty":"آسان","q":"یخ در چه دمایی ذوب می‌شود؟","options":["۵۰ درجه","۰ درجهٔ سلسیوس","۱۰۰ درجه","−۱۰ درجه"],"correct":1,"explain":"نقطهٔ ذوب یخ (آب خالص) صفر درجهٔ سلسیوس است.","tags":["عادی"]},{"id":"n27-sci-3","grade":"7","subject":"science","chapter":"فصل ۱: زمین و آسمان","chapterKey":"1","skill":"منظومه شمسی","difficulty":"آسان","q":"کدام سیاره به خورشید نزدیک‌تر از همه است؟","options":["عطارد","زمین","زهره","مریخ"],"correct":0,"explain":"عطارد نزدیک‌ترین و نپتون دورترین سیاره از خورشید است.","tags":["خرداد","عادی"]},{"id":"n28-sci-1","grade":"8","subject":"science","chapter":"فصل ۲: نیرو","chapterKey":"2","skill":"یکای نیرو","difficulty":"آسان","q":"یکای نیرو در SI چیست؟","options":["وات","نیوتن","ژول","پاسکال"],"correct":1,"explain":"نیرو با نیوتن (N)، انرژی با ژول، توان با وات و فشار با پاسکال سنجیده می‌شود.","tags":["خرداد","عادی"]},{"id":"n28-sci-2","grade":"8","subject":"science","chapter":"فصل ۴: خون","chapterKey":"4","skill":"گلبول قرمز","difficulty":"متوسط","q":"وظیفهٔ اصلی گلبول‌های قرمز چیست؟","options":["ساختن هورمون","حمل اکسیژن","انعقاد خون","مبارزه با میکروب"],"correct":1,"explain":"هموگلوبین درون گلبول قرمز اکسیژن را به یاخته‌ها می‌رساند.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-sci-3","grade":"8","subject":"science","chapter":"فصل ۵: شیمی","chapterKey":"5","skill":"pH","difficulty":"متوسط","q":"pH آب خالص چقدر است؟","options":["۱۰","۱۴","۱","۷"],"correct":3,"explain":"pH = ۷ خنثی است؛ کمتر از ۷ اسیدی و بیشتر از ۷ بازی.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n28-sci-4","grade":"8","subject":"science","chapter":"فصل ۱: زمین و آسمان","chapterKey":"1","skill":"سیاره‌ها","difficulty":"آسان","q":"به کدام سیاره «سیارهٔ سرخ» می‌گویند؟","options":["مشتری","مریخ","زحل","زهره"],"correct":1,"explain":"سطح مریخ به دلیل اکسید آهن سرخ‌رنگ دیده می‌شود.","tags":["عادی"]},{"id":"n29-sci-1","grade":"9","subject":"science","chapter":"فصل ۴: نور","chapterKey":"4","skill":"سرعت نور","difficulty":"متوسط","q":"سرعت نور در خلأ تقریباً چقدر است؟","options":["۳۰۰ کیلومتر بر ثانیه","۳۰ کیلومتر بر ثانیه","۳۰۰۰ کیلومتر بر ثانیه","۳۰۰٬۰۰۰ کیلومتر بر ثانیه"],"correct":3,"explain":"سرعت نور حدود ۳ × ۱۰⁸ متر بر ثانیه است.","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n29-sci-2","grade":"9","subject":"science","chapter":"فصل ۲: انرژی","chapterKey":"2","skill":"یکای انرژی","difficulty":"آسان","q":"یکای انرژی در SI چیست؟","options":["ژول","آمپر","نیوتن","وات"],"correct":0,"explain":"انرژی و کار با ژول (J) سنجیده می‌شوند.","tags":["عادی"]},{"id":"n29-sci-3","grade":"9","subject":"science","chapter":"فصل ۲: شیمی","chapterKey":"2","skill":"نماد عناصر","difficulty":"آسان","q":"نماد شیمیایی سدیم کدام است؟","options":["S","So","Na","N"],"correct":2,"explain":"Na از نام لاتین Natrium گرفته شده؛ N نیتروژن و S گوگرد است.","tags":["عادی"]},{"id":"n29-sci-4","grade":"9","subject":"science","chapter":"فصل ۳: زیست","chapterKey":"3","skill":"هسته یاخته","difficulty":"متوسط","q":"مادهٔ وراثتی (DNA) در یاختهٔ جانوری بیشتر در کدام بخش است؟","options":["واکوئل","هسته","ریبوزوم","میتوکندری"],"correct":1,"explain":"DNA بیشتر درون هسته قرار دارد (مقدار کمی هم در میتوکندری).","tags":["خرداد","عادی","نمونه دولتی"]},{"id":"n37-mat-1","grade":"7","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"استدلال عددی","difficulty":"سخت","q":"سه عدد متوالی داریم که مجموعشان ۱۲۶ است. بزرگ‌ترین آن‌ها کدام است؟","options":["۴۴","۴۱","۴۳","۴۲"],"correct":2,"explain":"اگر وسطی x باشد، ۳x = ۱۲۶ ← x = ۴۲؛ بزرگ‌ترین x + ۱ = ۴۳.","tags":["سمپاد"]},{"id":"n37-mat-2","grade":"7","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"استدلال عددی","difficulty":"سخت","q":"۷۶ بادام بین سه نفر تقسیم شده؛ نفر اول ۳ تا بیشتر از دوم و نفر سوم ۴ تا بیشتر از اول دارد. سهم نفر سوم چند است؟","options":["۲۵","۳۲","۲۹","۲۶"],"correct":2,"explain":"دوم x، اول x+۳، سوم x+۷؛ ۳x + ۱۰ = ۷۶ ← x = ۲۲ ← سوم ۲۹.","tags":["سمپاد"]},{"id":"n37-mat-3","grade":"7","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"الگو","difficulty":"متوسط","q":"در الگوی ۱، ۴، ۹، ۱۶، … عدد بعدی کدام است؟","options":["۲۰","۲۵","۳۲","۲۴"],"correct":1,"explain":"مجذور اعداد طبیعی‌اند: ۱²، ۲²، ۳²، ۴²، ۵² = ۲۵.","tags":["خرداد","سمپاد"]},{"id":"n37-mat-4","grade":"7","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"هندسه ساعت","difficulty":"سخت","q":"در ساعت ۳:۱۵ زاویهٔ بین عقربه‌های ساعت‌شمار و دقیقه‌شمار چند درجه است؟","options":["۷٫۵","۰","۲۲٫۵","۱۵"],"correct":0,"explain":"دقیقه‌شمار روی ۹۰° است و ساعت‌شمار ۳ × ۳۰ + ۱۵ × ۰٫۵ = ۹۷٫۵°؛ اختلاف ۷٫۵°.","tags":["سمپاد"]},{"id":"n37-mat-5","grade":"7","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"استدلال","difficulty":"سخت","q":"اگر ۵ ماشین در ۵ دقیقه ۵ قطعه بسازند، ۱۰۰ ماشین در ۱۰۰ دقیقه چند قطعه می‌سازند؟","options":["۱۰٬۰۰۰","۱۰۰","۲۰۰۰","۵۰۰"],"correct":2,"explain":"هر ماشین در ۵ دقیقه ۱ قطعه می‌سازد؛ در ۱۰۰ دقیقه ۲۰ قطعه؛ ۱۰۰ ماشین ← ۲۰۰۰.","tags":["سمپاد"]},{"id":"n37-mat-6","grade":"7","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"توان","difficulty":"متوسط","q":"کدام عدد بزرگ‌تر است؟","options":["۲¹⁰","نمی‌توان فهمید","۱۰³","هر دو برابرند"],"correct":0,"explain":"۲¹⁰ = ۱۰۲۴ و ۱۰³ = ۱۰۰۰ ← ۲¹⁰ بزرگ‌تر است.","tags":["سمپاد","نمونه دولتی"]},{"id":"n38-mat-1","grade":"8","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"معادله","difficulty":"سخت","q":"سه برابر یک عدد، ۱۲ تا از دو برابر آن بیشتر است. آن عدد چند است؟","options":["۱۲","۲۴","۸","۶"],"correct":0,"explain":"۳x = ۲x + ۱۲ ← x = ۱۲.","tags":["سمپاد","نمونه دولتی"]},{"id":"n38-mat-2","grade":"8","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"هندسه","difficulty":"متوسط","q":"مجموع زاویه‌های داخلی یک شش‌ضلعی چند درجه است؟","options":["۵۴۰","۷۲۰","۶۰۰","۳۶۰"],"correct":1,"explain":"(n − ۲) × ۱۸۰ = ۴ × ۱۸۰ = ۷۲۰.","tags":["خرداد","سمپاد"]},{"id":"n38-mat-3","grade":"8","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"جبر","difficulty":"سخت","q":"اگر a + b = ۷ و ab = ۱۰ باشد، a² + b² کدام است؟","options":["۱۹","۳۹","۲۹","۴۹"],"correct":2,"explain":"(a+b)² = a² + b² + ۲ab ← ۴۹ = a² + b² + ۲۰ ← a² + b² = ۲۹.","tags":["سمپاد","نمونه دولتی"]},{"id":"n38-mat-4","grade":"8","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"ترکیبات","difficulty":"سخت","q":"۶ نفر در یک مهمانی با هم دست می‌دهند و هر دو نفر فقط یک بار دست می‌دهند. تعداد دست‌دادن‌ها چقدر است؟","options":["۱۵","۳۶","۱۲","۳۰"],"correct":0,"explain":"C(۶،۲) = (۶ × ۵)/۲ = ۱۵.","tags":["سمپاد"]},{"id":"n38-mat-5","grade":"8","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"الگو","difficulty":"متوسط","q":"جملهٔ پانزدهم دنبالهٔ ۳، ۷، ۱۱، ۱۵، … کدام است؟","options":["۶۱","۵۹","۶۳","۵۷"],"correct":1,"explain":"جملهٔ n ام = ۳ + ۴(n − ۱)؛ n = ۱۵ ← ۳ + ۵۶ = ۵۹.","tags":["سمپاد","نمونه دولتی"]},{"id":"n39-mat-1","grade":"9","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"هندسه","difficulty":"سخت","q":"یک ۸‌ضلعی محدب چند قطر دارد؟","options":["۲۴","۲۸","۱۶","۲۰"],"correct":3,"explain":"تعداد قطرها n(n − ۳)/۲ = ۸ × ۵ / ۲ = ۲۰.","tags":["سمپاد","نمونه دولتی"]},{"id":"n39-mat-2","grade":"9","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"مثلثات","difficulty":"سخت","q":"اگر sin α = ۳/۵ و α حاده باشد، tan α کدام است؟","options":["۴/۵","۳/۴","۳/۵","۴/۳"],"correct":1,"explain":"cos α = ۴/۵ ← tan α = sin/cos = ۳/۴.","tags":["سمپاد","نمونه دولتی"]},{"id":"n39-mat-3","grade":"9","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"دنباله","difficulty":"سخت","q":"حاصل ۱ + ۳ + ۵ + … + ۱۹ کدام است؟","options":["۱۱۰","۱۰۰","۹۰","۱۰۱"],"correct":1,"explain":"مجموع n عدد فرد اول n² است و ۱۰ عدد داریم ← ۱۰۰.","tags":["سمپاد"]},{"id":"n39-mat-4","grade":"9","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"جبر","difficulty":"سخت","q":"اگر x + ۱/x = ۳ باشد، x² + ۱/x² کدام است؟","options":["۵","۱۱","۷","۹"],"correct":2,"explain":"(x + ۱/x)² = x² + ۲ + ۱/x² ← ۹ = x² + ۱/x² + ۲ ← ۷.","tags":["سمپاد"]},{"id":"n39-mat-5","grade":"9","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"احتمال","difficulty":"متوسط","q":"با پرتاب دو تاس سالم احتمال اینکه مجموع دو عدد ۷ شود چقدر است؟","options":["۷/۳۶","۱/۱۲","۱/۳","۱/۶"],"correct":3,"explain":"۶ حالت از ۳۶ حالت مطلوب است ← ۱/۶.","tags":["خرداد","سمپاد"]},{"id":"n37-sci-1","grade":"7","subject":"science","chapter":"نمونه دولتی","chapterKey":"0","skill":"تغییر شیمیایی","difficulty":"متوسط","q":"کدام یک «تغییر شیمیایی» است؟","options":["تبخیر آب","خرد کردن سنگ","ذوب شدن یخ","زنگ زدن آهن"],"correct":3,"explain":"در زنگ زدن ماده‌ای جدید (اکسید آهن) تشکیل می‌شود.","tags":["خرداد","نمونه دولتی"]},{"id":"n37-sci-2","grade":"7","subject":"science","chapter":"نمونه دولتی","chapterKey":"0","skill":"چگالی","difficulty":"سخت","q":"جرم یک جسم ۲۰۰ گرم و حجمش ۵۰ سانتی‌متر مکعب است. چگالی آن چند گرم بر سانتی‌متر مکعب است؟","options":["۱۰٬۰۰۰","۱۵۰","۴","۰٫۲۵"],"correct":2,"explain":"ρ = m / V = ۲۰۰ ÷ ۵۰ = ۴.","tags":["سمپاد","نمونه دولتی"]},{"id":"n38-sci-1","grade":"8","subject":"science","chapter":"نمونه دولتی","chapterKey":"0","skill":"گرما","difficulty":"سخت","q":"برای گرم کردن ۲ کیلوگرم آب به اندازهٔ ۱۰ درجه چند ژول گرما لازم است؟ (c = ۴۲۰۰ J/kg·°C)","options":["۸٬۴۰۰","۴۲٬۰۰۰","۲۱٬۰۰۰","۸۴٬۰۰۰"],"correct":3,"explain":"Q = m c Δθ = ۲ × ۴۲۰۰ × ۱۰ = ۸۴٬۰۰۰ ژول.","tags":["سمپاد","نمونه دولتی"]},{"id":"n38-sci-2","grade":"8","subject":"science","chapter":"نمونه دولتی","chapterKey":"0","skill":"برق","difficulty":"متوسط","q":"در مداری مقاومت ۱۰ اهم و ولتاژ ۲۰ ولت است. جریان چند آمپر است؟","options":["۲","۱۰","۰٫۵","۲۰۰"],"correct":0,"explain":"I = V / R = ۲۰ ÷ ۱۰ = ۲ آمپر.","tags":["خرداد","نمونه دولتی"]},{"id":"n38-sci-3","grade":"8","subject":"science","chapter":"نمونه دولتی","chapterKey":"0","skill":"نجوم","difficulty":"متوسط","q":"ماه‌گرفتگی چه زمانی رخ می‌دهد؟","options":["خورشید بین زمین و ماه باشد","زمین بین خورشید و ماه قرار گیرد","ماه از زمین دور شود","ماه بین زمین و خورشید قرار گیرد"],"correct":1,"explain":"در ماه‌گرفتگی سایهٔ زمین روی ماه می‌افتد.","tags":["خرداد","نمونه دولتی"]},{"id":"n39-sci-1","grade":"9","subject":"science","chapter":"نمونه دولتی","chapterKey":"0","skill":"نیرو","difficulty":"سخت","q":"نیرویی که به جسمی ۵ کیلوگرمی شتاب ۴ متر بر مجذور ثانیه می‌دهد چند نیوتن است؟","options":["۲۵","۹","۱","۲۰"],"correct":3,"explain":"F = m a = ۵ × ۴ = ۲۰ N.","tags":["سمپاد","نمونه دولتی"]},{"id":"n39-sci-2","grade":"9","subject":"science","chapter":"نمونه دولتی","chapterKey":"0","skill":"اتم","difficulty":"سخت","q":"اتم کربن‌ ۱۴ (عدد اتمی ۶) چند نوترون دارد؟","options":["۲۰","۱۴","۸","۶"],"correct":2,"explain":"نوترون = عدد جرمی − عدد اتمی = ۱۴ − ۶ = ۸.","tags":["سمپاد","نمونه دولتی"]},{"id":"n39-sci-3","grade":"9","subject":"science","chapter":"نمونه دولتی","chapterKey":"0","skill":"کار","difficulty":"متوسط","q":"نیروی ۵۰ نیوتن جسمی را ۴ متر جابه‌جا می‌کند (هم‌جهت). کار انجام‌شده چند ژول است؟","options":["۱۲٫۵","۴۶","۲۰۰","۵۴"],"correct":2,"explain":"W = F × d = ۵۰ × ۴ = ۲۰۰ ژول.","tags":["خرداد","نمونه دولتی"]},{"id":"n39-sci-4","grade":"9","subject":"science","chapter":"نمونه دولتی","chapterKey":"0","skill":"شتاب","difficulty":"سخت","q":"جسمی در ۵ ثانیه از حال سکون به سرعت ۲۰ متر بر ثانیه می‌رسد. شتاب آن چقدر است؟","options":["۰٫۲۵ m/s²","۱۰۰ m/s²","۴ m/s²","۱۵ m/s²"],"correct":2,"explain":"a = Δv/Δt = ۲۰ ÷ ۵ = ۴.","tags":["سمپاد","نمونه دولتی"]},{"id":"n37-lit-1","grade":"7","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"هم‌خانواده","difficulty":"سخت","q":"کدام واژه با بقیه هم‌خانواده نیست؟","options":["دانستن","دانا","دانه","دانش"],"correct":2,"explain":"دانا، دانش و دانستن از ریشهٔ «دان» (دانستن)‌اند؛ دانه مفهوم دیگری دارد.","tags":["سمپاد"]},{"id":"n38-lit-1","grade":"8","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"تناسب","difficulty":"متوسط","q":"«پرنده : لانه» مانند کدام است؟","options":["زنبور : کندو","اسب : مزرعه","سگ : استخوان","ماهی : دریا"],"correct":0,"explain":"رابطهٔ جانور و خانه‌اش: پرنده – لانه، زنبور – کندو.","tags":["سمپاد"]},{"id":"n39-lit-1","grade":"9","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"متضاد","difficulty":"متوسط","q":"متضاد «آشکار» کدام است؟","options":["روشن","بیدار","واضح","نهان"],"correct":3,"explain":"آشکار ≠ نهان (پنهان).","tags":["سمپاد"]},{"id":"n39-lit-2","grade":"9","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"استدلال کلامی","difficulty":"سخت","q":"همهٔ شاعران ادیب‌اند و بعضی ادیبان مترجم‌اند. کدام نتیجه همیشه درست است؟","options":["بعضی شاعران مترجم‌اند","هیچ مترجمی شاعر نیست","همهٔ ادیبان شاعراند","همهٔ شاعران ادیب‌اند"],"correct":3,"explain":"فقط جملهٔ نخست مستقیماً از مقدمه نتیجه می‌شود؛ بقیه الزاماً درست نیستند.","tags":["سمپاد"]},{"id":"n37-eng-1","grade":"7","subject":"english","chapter":"Reasoning","chapterKey":"0","skill":"Odd one out","difficulty":"متوسط","q":"Which word is different?","options":["jump","table","swim","run"],"correct":1,"explain":"run, jump, swim are verbs; table is a noun.","tags":["سمپاد"]},{"id":"n38-eng-1","grade":"8","subject":"english","chapter":"Reasoning","chapterKey":"0","skill":"Analogy","difficulty":"متوسط","q":"hot : cold = up : ?","options":["low","down","high","sky"],"correct":1,"explain":"hot and cold are opposites; the opposite of up is down.","tags":["سمپاد"]},{"id":"n39-eng-1","grade":"9","subject":"english","chapter":"Reasoning","chapterKey":"0","skill":"Odd one out","difficulty":"متوسط","q":"Which is NOT a planet?","options":["Moon","Mars","Venus","Jupiter"],"correct":0,"explain":"The Moon is a natural satellite, not a planet.","tags":["سمپاد"]},{"id":"n38-soc-1","grade":"8","subject":"social","chapter":"استدلال","chapterKey":"0","skill":"درصد جمعیت","difficulty":"متوسط","q":"جمعیت کشوری ۸۰ میلیون نفر است و ۴۰٪ آن شهرنشین‌اند. چند نفر شهرنشین‌اند؟","options":["۲۴ میلیون","۳۲ میلیون","۴۰ میلیون","۴۸ میلیون"],"correct":1,"explain":"۸۰ × ۴۰/۱۰۰ = ۳۲ میلیون.","tags":["نمونه دولتی"]},{"id":"n39-geo-1","grade":"9","subject":"geo","chapter":"استدلال","chapterKey":"0","skill":"دما و ارتفاع","difficulty":"سخت","q":"دمای سطح دریا ۲۰ درجه است و به‌ازای هر ۱۰۰۰ متر ارتفاع ۶ درجه کم می‌شود. دمای شهری با ارتفاع ۱۵۰۰ متر چقدر است؟","options":["۹ درجه","۱۱ درجه","۲۰ درجه","۱۴ درجه"],"correct":1,"explain":"کاهش دما = ۱٫۵ × ۶ = ۹ ← ۲۰ − ۹ = ۱۱.","tags":["سمپاد","نمونه دولتی"]},{"id":"d7-mat-1","type":"desc","grade":"7","subject":"math","chapter":"فصل ۲: عددهای صحیح","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"حاصل عبارت ۱۲ − (−۷) + (−۵) را با نوشتن مراحل به دست آورید.","answer":"تفریق منفی یعنی جمع: ۱۲ + ۷ = ۱۹ و سپس ۱۹ + (−۵) = ۱۹ − ۵ = ۱۴. پاسخ: ۱۴.","keys":["۱۴","جمع","منفی"],"explain":"تفریق منفی یعنی جمع: ۱۲ + ۷ = ۱۹ و سپس ۱۹ + (−۵) = ۱۹ − ۵ = ۱۴. پاسخ: ۱۴.","tags":["عادی"]},{"id":"d7-mat-2","type":"desc","grade":"7","subject":"math","chapter":"فصل ۳: کسر","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"دو کسر ۳/۴ و ۵/۶ را با هم جمع کنید و نتیجه را ساده کنید.","answer":"مخرج مشترک ۱۲: ۹/۱۲ + ۱۰/۱۲ = ۱۹/۱۲ که ساده‌تر نمی‌شود (۱ و ۷/۱۲).","keys":["۱۹/۱۲","مخرج مشترک","۱۲"],"explain":"مخرج مشترک ۱۲: ۹/۱۲ + ۱۰/۱۲ = ۱۹/۱۲ که ساده‌تر نمی‌شود (۱ و ۷/۱۲).","tags":["عادی"]},{"id":"d7-mat-3","type":"desc","grade":"7","subject":"math","chapter":"فصل ۵: ب.م.م و ک.م.م","chapterKey":"5","skill":"تشریحی","difficulty":"متوسط","q":"ب.م.م و ک.م.م دو عدد ۱۸ و ۲۴ را بیابید و روش کار را بنویسید.","answer":"تجزیه: ۱۸ = ۲×۳² و ۲۴ = ۲³×۳. ب.م.م = ۲×۳ = ۶ و ک.م.م = ۲³×۳² = ۷۲.","keys":["۶","۷۲","تجزیه"],"explain":"تجزیه: ۱۸ = ۲×۳² و ۲۴ = ۲³×۳. ب.م.م = ۲×۳ = ۶ و ک.م.م = ۲³×۳² = ۷۲.","tags":["عادی"]},{"id":"d7-mat-4","type":"desc","grade":"7","subject":"math","chapter":"فصل ۴: معادله","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"معادلهٔ ۳(x − ۲) = ۲x + ۵ را حل کنید و جواب را بررسی کنید.","answer":"۳x − ۶ = ۲x + ۵ ← x = ۱۱. بررسی: ۳×۹ = ۲۷ و ۲×۱۱ + ۵ = ۲۷ برابرند، پس x = ۱۱ درست است.","keys":["۱۱","بررسی","۲۷"],"explain":"۳x − ۶ = ۲x + ۵ ← x = ۱۱. بررسی: ۳×۹ = ۲۷ و ۲×۱۱ + ۵ = ۲۷ برابرند، پس x = ۱۱ درست است.","tags":["نمونه دولتی"]},{"id":"d7-mat-5","type":"desc","grade":"7","subject":"math","chapter":"فصل ۶: درصد","chapterKey":"6","skill":"تشریحی","difficulty":"متوسط","q":"قیمت کتابی ۸۰٬۰۰۰ تومان است. اگر ۲۵٪ تخفیف بخورد، قیمت نهایی چقدر می‌شود؟","answer":"تخفیف = ۸۰٬۰۰۰ × ۲۵/۱۰۰ = ۲۰٬۰۰۰ تومان. قیمت نهایی = ۸۰٬۰۰۰ − ۲۰٬۰۰۰ = ۶۰٬۰۰۰ تومان.","keys":["۶۰","۲۰","تخفیف"],"explain":"تخفیف = ۸۰٬۰۰۰ × ۲۵/۱۰۰ = ۲۰٬۰۰۰ تومان. قیمت نهایی = ۸۰٬۰۰۰ − ۲۰٬۰۰۰ = ۶۰٬۰۰۰ تومان.","tags":["نمونه دولتی"]},{"id":"d7-mat-6","type":"desc","grade":"7","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"۷۶ بادام بین سه نفر تقسیم شده است؛ نفر اول ۳ تا بیشتر از دوم و نفر سوم ۴ تا بیشتر از اول دارد. سهم نفر سوم چند بادام است؟ استدلال کنید.","answer":"اگر دومی x باشد، اولی x+۳ و سومی x+۷. مجموع: ۳x + ۱۰ = ۷۶ ← x = ۲۲. سومی ۲۹ بادام دارد.","keys":["۲۹","۲۲","x"],"explain":"اگر دومی x باشد، اولی x+۳ و سومی x+۷. مجموع: ۳x + ۱۰ = ۷۶ ← x = ۲۲. سومی ۲۹ بادام دارد.","tags":["سمپاد"]},{"id":"d7-mat-7","type":"desc","grade":"7","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"الگوی عددی ۲، ۶، ۱۲، ۲۰، ۳۰ را ادامه دهید و قاعدهٔ آن را بنویسید.","answer":"تفاضل‌ها ۴، ۶، ۸، ۱۰ هستند؛ جملهٔ بعدی ۳۰ + ۱۲ = ۴۲ است. قاعده: جملهٔ n ام برابر n × (n + ۱) است.","keys":["۴۲","n","تفاضل"],"explain":"تفاضل‌ها ۴، ۶، ۸، ۱۰ هستند؛ جملهٔ بعدی ۳۰ + ۱۲ = ۴۲ است. قاعده: جملهٔ n ام برابر n × (n + ۱) است.","tags":["سمپاد"]},{"id":"d7-mat-8","type":"desc","grade":"7","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"مساحت و محیط مستطیلی با طول ۹ و عرض ۴ سانتی‌متر را بنویسید.","answer":"مساحت = ۹ × ۴ = ۳۶ سانتی‌متر مربع و محیط = ۲ × (۹ + ۴) = ۲۶ سانتی‌متر.","keys":["۳۶","۲۶","محیط"],"explain":"مساحت = ۹ × ۴ = ۳۶ سانتی‌متر مربع و محیط = ۲ × (۹ + ۴) = ۲۶ سانتی‌متر.","tags":["خرداد"]},{"id":"d8-mat-1","type":"desc","grade":"8","subject":"math","chapter":"فصل ۳: معادله","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"دستگاه x + y = ۱۰ و x − y = ۴ را حل کنید.","answer":"با جمع دو معادله ۲x = ۱۴ ← x = ۷ و از معادلهٔ اول y = ۳. جواب: (۷، ۳).","keys":["۷","۳","جمع"],"explain":"با جمع دو معادله ۲x = ۱۴ ← x = ۷ و از معادلهٔ اول y = ۳. جواب: (۷، ۳).","tags":["عادی"]},{"id":"d8-mat-2","type":"desc","grade":"8","subject":"math","chapter":"فصل ۷: توان و جذر","chapterKey":"7","skill":"تشریحی","difficulty":"متوسط","q":"حاصل √۷۲ را به صورت ساده‌شده بنویسید.","answer":"۷۲ = ۳۶ × ۲ ← √۷۲ = ۶√۲.","keys":["۶","√۲","۳۶"],"explain":"۷۲ = ۳۶ × ۲ ← √۷۲ = ۶√۲.","tags":["عادی"]},{"id":"d8-mat-3","type":"desc","grade":"8","subject":"math","chapter":"فصل ۶: جبر","chapterKey":"6","skill":"تشریحی","difficulty":"متوسط","q":"عبارت x² − ۹ را تجزیه کنید.","answer":"اتحاد مزدوج: a² − b² = (a − b)(a + b) ← x² − ۹ = (x − ۳)(x + ۳).","keys":["مزدوج","x − ۳","x + ۳"],"explain":"اتحاد مزدوج: a² − b² = (a − b)(a + b) ← x² − ۹ = (x − ۳)(x + ۳).","tags":["عادی"]},{"id":"d8-mat-4","type":"desc","grade":"8","subject":"math","chapter":"فصل ۵: خط","chapterKey":"5","skill":"تشریحی","difficulty":"متوسط","q":"معادلهٔ خطی را بنویسید که از نقطه‌های (۰، ۱) و (۲، ۵) می‌گذرد.","answer":"شیب = (۵ − ۱)/(۲ − ۰) = ۲ و عرض از مبدأ ۱ است؛ پس y = ۲x + ۱.","keys":["۲x","۱","شیب"],"explain":"شیب = (۵ − ۱)/(۲ − ۰) = ۲ و عرض از مبدأ ۱ است؛ پس y = ۲x + ۱.","tags":["نمونه دولتی"]},{"id":"d8-mat-5","type":"desc","grade":"8","subject":"math","chapter":"فصل ۴: هندسه","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"در مثلث قائم‌الزاویه‌ای اضلاع قائمه ۶ و ۸ است. وتر و مساحت را بیابید.","answer":"وتر = √(۶² + ۸²) = ۱۰ و مساحت = (۶ × ۸)/۲ = ۲۴.","keys":["۱۰","۲۴","فیثاغورس"],"explain":"وتر = √(۶² + ۸²) = ۱۰ و مساحت = (۶ × ۸)/۲ = ۲۴.","tags":["نمونه دولتی"]},{"id":"d8-mat-6","type":"desc","grade":"8","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"سه عدد متوالی داریم که مجموعشان ۸۷ است. بزرگ‌ترین آن‌ها را به دست آورید.","answer":"اگر وسطی x باشد: (x−۱) + x + (x+۱) = ۳x = ۸۷ ← x = ۲۹. بزرگ‌ترین ۳۰ است.","keys":["۳۰","۲۹","متوالی"],"explain":"اگر وسطی x باشد: (x−۱) + x + (x+۱) = ۳x = ۸۷ ← x = ۲۹. بزرگ‌ترین ۳۰ است.","tags":["سمپاد"]},{"id":"d8-mat-7","type":"desc","grade":"8","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"اگر قیمت یک کالا ابتدا ۲۰٪ زیاد و سپس ۲۰٪ کم شود، قیمت نهایی نسبت به اول چه تغییری می‌کند؟","answer":"۱٫۲ × ۰٫۸ = ۰٫۹۶؛ یعنی ۴٪ کمتر از قیمت اولیه می‌شود.","keys":["۴","کم","۰٫۹۶"],"explain":"۱٫۲ × ۰٫۸ = ۰٫۹۶؛ یعنی ۴٪ کمتر از قیمت اولیه می‌شود.","tags":["سمپاد"]},{"id":"d8-mat-8","type":"desc","grade":"8","subject":"math","chapter":"فصل ۱: مجموعه","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"اگر A = {۱،۲،۳،۴} و B = {۳،۴،۵} باشد، A ∩ B و A ∪ B را بنویسید.","answer":"اشتراک: {۳،۴} و اجتماع: {۱،۲،۳،۴،۵}.","keys":["{۳","۵}","اشتراک"],"explain":"اشتراک: {۳،۴} و اجتماع: {۱،۲،۳،۴،۵}.","tags":["خرداد"]},{"id":"d9-mat-1","type":"desc","grade":"9","subject":"math","chapter":"فصل ۴: معادلهٔ درجه ۲","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"معادلهٔ x² − ۵x + ۶ = ۰ را حل کنید.","answer":"تجزیه: (x − ۲)(x − ۳) = ۰ ← x = ۲ یا x = ۳.","keys":["۲","۳","تجزیه"],"explain":"تجزیه: (x − ۲)(x − ۳) = ۰ ← x = ۲ یا x = ۳.","tags":["عادی"]},{"id":"d9-mat-2","type":"desc","grade":"9","subject":"math","chapter":"فصل ۷: توان","chapterKey":"7","skill":"تشریحی","difficulty":"متوسط","q":"حاصل ۲⁻³ × ۲⁵ را به دست آورید.","answer":"نماها را جمع می‌کنیم: ۲⁻³⁺⁵ = ۲² = ۴.","keys":["۴","نما","۲²"],"explain":"نماها را جمع می‌کنیم: ۲⁻³⁺⁵ = ۲² = ۴.","tags":["عادی"]},{"id":"d9-mat-3","type":"desc","grade":"9","subject":"math","chapter":"فصل ۶: مثلثات","chapterKey":"6","skill":"تشریحی","difficulty":"متوسط","q":"در مثلث قائم‌الزاویه‌ای ضلع مقابل زاویهٔ α برابر ۳ و وتر ۵ است. sin α و cos α را بنویسید.","answer":"ضلع مجاور = √(۲۵ − ۹) = ۴؛ پس sin α = ۳/۵ و cos α = ۴/۵.","keys":["۳/۵","۴/۵","فیثاغورس"],"explain":"ضلع مجاور = √(۲۵ − ۹) = ۴؛ پس sin α = ۳/۵ و cos α = ۴/۵.","tags":["عادی"]},{"id":"d9-mat-4","type":"desc","grade":"9","subject":"math","chapter":"فصل ۵: خط","chapterKey":"5","skill":"تشریحی","difficulty":"متوسط","q":"فاصلهٔ دو نقطهٔ A(۱، ۲) و B(۷، ۱۰) را بیابید.","answer":"فاصله = √((۷−۱)² + (۱۰−۲)²) = √(۳۶ + ۶۴) = ۱۰.","keys":["۱۰","√","فاصله"],"explain":"فاصله = √((۷−۱)² + (۱۰−۲)²) = √(۳۶ + ۶۴) = ۱۰.","tags":["نمونه دولتی"]},{"id":"d9-mat-5","type":"desc","grade":"9","subject":"math","chapter":"فصل ۲: ترکیبات","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"از ۵ نفر به چند روش می‌توان ۲ نفر را برای یک تیم انتخاب کرد؟","answer":"ترکیب: C(۵،۲) = (۵ × ۴)/(۲ × ۱) = ۱۰ روش.","keys":["۱۰","ترکیب","C"],"explain":"ترکیب: C(۵،۲) = (۵ × ۴)/(۲ × ۱) = ۱۰ روش.","tags":["نمونه دولتی"]},{"id":"d9-mat-6","type":"desc","grade":"9","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"معادلهٔ x² − ۱۰x + ۲۵ = ۰ چند ریشهٔ متمایز دارد؟ دلیل بیاورید.","answer":"Δ = ۱۰۰ − ۱۰۰ = ۰ یا (x − ۵)² = ۰؛ فقط یک ریشه (x = ۵) دارد.","keys":["۱","۵","Δ"],"explain":"Δ = ۱۰۰ − ۱۰۰ = ۰ یا (x − ۵)² = ۰؛ فقط یک ریشه (x = ۵) دارد.","tags":["سمپاد"]},{"id":"d9-mat-7","type":"desc","grade":"9","subject":"math","chapter":"هوش ریاضی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"مجموع اعداد طبیعی ۱ تا ۱۰۰ چند است؟ روش سریع را توضیح دهید.","answer":"زوج‌کردن اول و آخر: ۱ + ۱۰۰ = ۱۰۱ و ۵۰ جفت داریم؛ مجموع = ۵۰ × ۱۰۱ = ۵۰۵۰.","keys":["۵۰۵۰","۱۰۱","جفت"],"explain":"زوج‌کردن اول و آخر: ۱ + ۱۰۰ = ۱۰۱ و ۵۰ جفت داریم؛ مجموع = ۵۰ × ۱۰۱ = ۵۰۵۰.","tags":["سمپاد"]},{"id":"d9-mat-8","type":"desc","grade":"9","subject":"math","chapter":"فصل ۳: آمار","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"میانگین و میانهٔ داده‌های ۳، ۵، ۵، ۷، ۱۰ را بنویسید.","answer":"میانگین = ۳۰ ÷ ۵ = ۶ و میانه (عدد وسط) = ۵.","keys":["۶","۵","میانه"],"explain":"میانگین = ۳۰ ÷ ۵ = ۶ و میانه (عدد وسط) = ۵.","tags":["خرداد"]},{"id":"d7-sci-1","type":"desc","grade":"7","subject":"science","chapter":"فصل ۱: ماده","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"سه حالت ماده را نام ببرید و برای هر کدام یک ویژگی بنویسید.","answer":"جامد: شکل و حجم ثابت. مایع: حجم ثابت و شکل ظرف را می‌گیرد. گاز: نه شکل ثابت دارد نه حجم ثابت.","keys":["جامد","مایع","گاز"],"explain":"جامد: شکل و حجم ثابت. مایع: حجم ثابت و شکل ظرف را می‌گیرد. گاز: نه شکل ثابت دارد نه حجم ثابت.","tags":["عادی"]},{"id":"d7-sci-2","type":"desc","grade":"7","subject":"science","chapter":"فصل ۲: یاخته","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"سه عضو یاخته (سلول) را نام ببرید و وظیفهٔ هر کدام را بنویسید.","answer":"هسته: مرکز فرماندهی. میتوکندری: تولید انرژی. غشا: کنترل ورود و خروج مواد.","keys":["هسته","میتوکندری","غشا"],"explain":"هسته: مرکز فرماندهی. میتوکندری: تولید انرژی. غشا: کنترل ورود و خروج مواد.","tags":["عادی"]},{"id":"d7-sci-3","type":"desc","grade":"7","subject":"science","chapter":"فصل ۳: نیرو","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"فرق جرم و وزن را بنویسید.","answer":"جرم مقدار ماده است و ثابت می‌ماند (کیلوگرم)، اما وزن نیروی گرانش بر جسم است (نیوتن) و به مکان بستگی دارد.","keys":["جرم","وزن","گرانش"],"explain":"جرم مقدار ماده است و ثابت می‌ماند (کیلوگرم)، اما وزن نیروی گرانش بر جسم است (نیوتن) و به مکان بستگی دارد.","tags":["عادی"]},{"id":"d7-sci-4","type":"desc","grade":"7","subject":"science","chapter":"فصل ۴: انرژی","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"تبدیل انرژی در یک لامپ روشن را توضیح دهید.","answer":"انرژی الکتریکی به انرژی نور و گرما تبدیل می‌شود؛ بخش زیادی از آن به صورت گرما هدر می‌رود.","keys":["الکتریکی","نور","گرما"],"explain":"انرژی الکتریکی به انرژی نور و گرما تبدیل می‌شود؛ بخش زیادی از آن به صورت گرما هدر می‌رود.","tags":["نمونه دولتی"]},{"id":"d7-sci-5","type":"desc","grade":"7","subject":"science","chapter":"فصل ۵: گرما","chapterKey":"5","skill":"تشریحی","difficulty":"متوسط","q":"روش‌های انتقال گرما را نام ببرید و برای هرکدام مثال بزنید.","answer":"رسانش (داغ شدن دستهٔ قاشق)، همرفت (بالا رفتن آب گرم در قابلمه) و تابش (گرمای خورشید).","keys":["رسانش","همرفت","تابش"],"explain":"رسانش (داغ شدن دستهٔ قاشق)، همرفت (بالا رفتن آب گرم در قابلمه) و تابش (گرمای خورشید).","tags":["نمونه دولتی"]},{"id":"d7-sci-6","type":"desc","grade":"7","subject":"science","chapter":"استدلال علمی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا کشتی‌های فولادی سنگین روی آب می‌مانند ولی یک میخ کوچک فولادی غرق می‌شود؟","answer":"چون شکل کشتی حجم زیادی آب جابه‌جا می‌کند و چگالی متوسط کل آن از آب کمتر می‌شود؛ طبق اصل ارشمیدس نیروی شناوری با وزن برابر می‌شود. میخ حجم کمی دارد.","keys":["چگالی","شناوری","جابه‌جا"],"explain":"چون شکل کشتی حجم زیادی آب جابه‌جا می‌کند و چگالی متوسط کل آن از آب کمتر می‌شود؛ طبق اصل ارشمیدس نیروی شناوری با وزن برابر می‌شود. میخ حجم کمی دارد.","tags":["سمپاد"]},{"id":"d7-sci-7","type":"desc","grade":"7","subject":"science","chapter":"استدلال علمی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"اگر روی یک جسم دو نیروی برابر و مخالف وارد شود، حرکت جسم چگونه است؟","answer":"برآیند نیروها صفر است؛ پس اگر ساکن بود ساکن می‌ماند و اگر در حرکت بود با سرعت ثابت ادامه می‌دهد.","keys":["برآیند","صفر","ثابت"],"explain":"برآیند نیروها صفر است؛ پس اگر ساکن بود ساکن می‌ماند و اگر در حرکت بود با سرعت ثابت ادامه می‌دهد.","tags":["سمپاد"]},{"id":"d7-sci-8","type":"desc","grade":"7","subject":"science","chapter":"فصل ۶: زمین","chapterKey":"6","skill":"تشریحی","difficulty":"متوسط","q":"دو فرایند فرسایش را نام ببرید و بنویسید چه عاملی آن‌ها را ایجاد می‌کند.","answer":"فرسایش آبی (آب جاری و باران) و فرسایش بادی (باد)؛ هر دو سنگ و خاک را جابه‌جا می‌کنند.","keys":["آب","باد","خاک"],"explain":"فرسایش آبی (آب جاری و باران) و فرسایش بادی (باد)؛ هر دو سنگ و خاک را جابه‌جا می‌کنند.","tags":["خرداد"]},{"id":"d8-sci-1","type":"desc","grade":"8","subject":"science","chapter":"فصل ۱: اتم","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"سه ذرهٔ زیراتمی را نام ببرید و بار هر کدام را بنویسید.","answer":"پروتون (مثبت)، الکترون (منفی) و نوترون (بدون بار).","keys":["پروتون","الکترون","نوترون"],"explain":"پروتون (مثبت)، الکترون (منفی) و نوترون (بدون بار).","tags":["عادی"]},{"id":"d8-sci-2","type":"desc","grade":"8","subject":"science","chapter":"فصل ۴: گوارش","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"مسیر غذا را از دهان تا روده بزرگ بنویسید.","answer":"دهان ← مری ← معده ← روده باریک ← روده بزرگ.","keys":["مری","معده","روده باریک"],"explain":"دهان ← مری ← معده ← روده باریک ← روده بزرگ.","tags":["عادی"]},{"id":"d8-sci-3","type":"desc","grade":"8","subject":"science","chapter":"فصل ۶: برق","chapterKey":"6","skill":"تشریحی","difficulty":"متوسط","q":"فرق مدار سری و موازی را بنویسید.","answer":"در سری یک مسیر وجود دارد و با قطع یک بخش همه خاموش می‌شود. در موازی چند شاخه هست و هر شاخه مستقل کار می‌کند.","keys":["سری","موازی","شاخه"],"explain":"در سری یک مسیر وجود دارد و با قطع یک بخش همه خاموش می‌شود. در موازی چند شاخه هست و هر شاخه مستقل کار می‌کند.","tags":["عادی"]},{"id":"d8-sci-4","type":"desc","grade":"8","subject":"science","chapter":"فصل ۵: شیمی","chapterKey":"5","skill":"تشریحی","difficulty":"متوسط","q":"چهار نشانهٔ انجام واکنش شیمیایی را بنویسید.","answer":"تولید گاز، تشکیل رسوب، تغییر رنگ و تغییر دما یا نور.","keys":["گاز","رسوب","رنگ"],"explain":"تولید گاز، تشکیل رسوب، تغییر رنگ و تغییر دما یا نور.","tags":["نمونه دولتی"]},{"id":"d8-sci-5","type":"desc","grade":"8","subject":"science","chapter":"فصل ۳: نور","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"قانون بازتاب نور را بنویسید و یک کاربرد آن را بگویید.","answer":"زاویهٔ تابش برابر زاویهٔ بازتاب است و پرتو تابش، بازتاب و خط عمود در یک صفحه‌اند؛ مثلاً در آینه.","keys":["زاویه","تابش","بازتاب"],"explain":"زاویهٔ تابش برابر زاویهٔ بازتاب است و پرتو تابش، بازتاب و خط عمود در یک صفحه‌اند؛ مثلاً در آینه.","tags":["نمونه دولتی"]},{"id":"d8-sci-6","type":"desc","grade":"8","subject":"science","chapter":"استدلال علمی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا در زمستان دستگیرهٔ فلزی سردتر از دستگیرهٔ چوبی احساس می‌شود، با اینکه دمای هر دو یکی است؟","answer":"فلز رسانای خوب گرما است و گرمای دست را سریع می‌گیرد؛ چوب عایق است و کندتر.","keys":["رسانا","گرما","عایق"],"explain":"فلز رسانای خوب گرما است و گرمای دست را سریع می‌گیرد؛ چوب عایق است و کندتر.","tags":["سمپاد"]},{"id":"d8-sci-7","type":"desc","grade":"8","subject":"science","chapter":"استدلال علمی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"اگر یک مدار سادهٔ سری دو لامپ داشته باشد و یکی را باز کنیم، چرا لامپ دوم هم خاموش می‌شود؟","answer":"چون مسیر بسته نیست و جریان الکتریکی در حلقهٔ سری فقط از یک راه عبور می‌کند.","keys":["مسیر","جریان","سری"],"explain":"چون مسیر بسته نیست و جریان الکتریکی در حلقهٔ سری فقط از یک راه عبور می‌کند.","tags":["سمپاد"]},{"id":"d8-sci-8","type":"desc","grade":"8","subject":"science","chapter":"فصل ۲: سلول","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"فرق یاختهٔ گیاهی با جانوری را بنویسید.","answer":"یاختهٔ گیاهی دیوارهٔ یاخته‌ای، کلروپلاست و واکوئل بزرگ دارد؛ یاختهٔ جانوری ندارد.","keys":["دیواره","کلروپلاست","واکوئل"],"explain":"یاختهٔ گیاهی دیوارهٔ یاخته‌ای، کلروپلاست و واکوئل بزرگ دارد؛ یاختهٔ جانوری ندارد.","tags":["خرداد"]},{"id":"d9-sci-1","type":"desc","grade":"9","subject":"science","chapter":"فصل ۱: حرکت","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"فرق تندی و سرعت را بنویسید.","answer":"تندی کمیت اسکالر است (فقط اندازه) ولی سرعت برداری است و جهت هم دارد.","keys":["تندی","سرعت","جهت"],"explain":"تندی کمیت اسکالر است (فقط اندازه) ولی سرعت برداری است و جهت هم دارد.","tags":["عادی"]},{"id":"d9-sci-2","type":"desc","grade":"9","subject":"science","chapter":"فصل ۲: شیمی","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"فرق پیوند یونی و اشتراکی را بنویسید.","answer":"در پیوند یونی انتقال الکترون بین فلز و نافلز رخ می‌دهد؛ در اشتراکی نافلزها الکترون به اشتراک می‌گذارند.","keys":["یونی","اشتراکی","الکترون"],"explain":"در پیوند یونی انتقال الکترون بین فلز و نافلز رخ می‌دهد؛ در اشتراکی نافلزها الکترون به اشتراک می‌گذارند.","tags":["عادی"]},{"id":"d9-sci-3","type":"desc","grade":"9","subject":"science","chapter":"فصل ۳: زیست","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"معادلهٔ کلی فتوسنتز را به زبان ساده بنویسید.","answer":"کربن‌دی‌اکسید + آب (با نور) ← گلوکز + اکسیژن.","keys":["کربن","آب","اکسیژن"],"explain":"کربن‌دی‌اکسید + آب (با نور) ← گلوکز + اکسیژن.","tags":["عادی"]},{"id":"d9-sci-4","type":"desc","grade":"9","subject":"science","chapter":"فصل ۱: نیرو","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"قانون دوم نیوتن را بنویسید و اگر جرم ۴ kg و نیرو ۲۰ N باشد شتاب را بیابید.","answer":"F = m a ← a = F/m = ۲۰ ÷ ۴ = ۵ متر بر مجذور ثانیه.","keys":["۵","F","m"],"explain":"F = m a ← a = F/m = ۲۰ ÷ ۴ = ۵ متر بر مجذور ثانیه.","tags":["نمونه دولتی"]},{"id":"d9-sci-5","type":"desc","grade":"9","subject":"science","chapter":"فصل ۴: انرژی","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"انرژی پتانسیل جسمی به جرم ۲ kg در ارتفاع ۵ متری (g=۱۰) چقدر است؟","answer":"Ep = m g h = ۲ × ۱۰ × ۵ = ۱۰۰ ژول.","keys":["۱۰۰","ژول","mgh"],"explain":"Ep = m g h = ۲ × ۱۰ × ۵ = ۱۰۰ ژول.","tags":["نمونه دولتی"]},{"id":"d9-sci-6","type":"desc","grade":"9","subject":"science","chapter":"استدلال علمی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا ماه همیشه یک روی خود را به زمین نشان می‌دهد؟","answer":"چون زمان چرخش ماه به دور خودش با زمان گردش به دور زمین تقریباً برابر است.","keys":["چرخش","گردش","زمین"],"explain":"چون زمان چرخش ماه به دور خودش با زمان گردش به دور زمین تقریباً برابر است.","tags":["سمپاد"]},{"id":"d9-sci-7","type":"desc","grade":"9","subject":"science","chapter":"استدلال علمی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"اگر فشار یک گاز در دمای ثابت دو برابر شود، حجم آن چه می‌شود؟ دلیل بیاورید.","answer":"نصف می‌شود؛ زیرا در دمای ثابت فشار و حجم رابطهٔ عکس دارند (قانون بویل).","keys":["نصف","عکس","بویل"],"explain":"نصف می‌شود؛ زیرا در دمای ثابت فشار و حجم رابطهٔ عکس دارند (قانون بویل).","tags":["سمپاد"]},{"id":"d9-sci-8","type":"desc","grade":"9","subject":"science","chapter":"فصل ۳: زیست","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"سه وظیفهٔ برگ را بنویسید.","answer":"فتوسنتز، تعرق (خروج بخار آب) و تبادل گازها.","keys":["فتوسنتز","تعرق","گاز"],"explain":"فتوسنتز، تعرق (خروج بخار آب) و تبادل گازها.","tags":["خرداد"]},{"id":"d7-lit-1","type":"desc","grade":"7","subject":"literature","chapter":"فصل ۱: دستور","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"فرق اسم و فعل را با یک مثال بنویسید.","answer":"اسم نام شخص، چیز یا مکان است (کتاب)، فعل کار یا حالت را نشان می‌دهد (خواندن).","keys":["نام","کار","مثال"],"explain":"اسم نام شخص، چیز یا مکان است (کتاب)، فعل کار یا حالت را نشان می‌دهد (خواندن).","tags":["عادی"]},{"id":"d7-lit-2","type":"desc","grade":"7","subject":"literature","chapter":"فصل ۱: دستور","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"در جملهٔ «دانش‌آموز کوشا کتاب را خواند»، نهاد، مفعول و فعل را مشخص کنید.","answer":"نهاد: دانش‌آموز کوشا؛ مفعول: کتاب؛ فعل: خواند.","keys":["نهاد","مفعول","فعل"],"explain":"نهاد: دانش‌آموز کوشا؛ مفعول: کتاب؛ فعل: خواند.","tags":["عادی"]},{"id":"d7-lit-3","type":"desc","grade":"7","subject":"literature","chapter":"فصل ۲: ادبیات","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"قالب رباعی را توضیح دهید.","answer":"رباعی شعری چهار مصراعی است که مصراع‌های اول، دوم و چهارم هم‌قافیه‌اند.","keys":["چهار","قافیه","مصراع"],"explain":"رباعی شعری چهار مصراعی است که مصراع‌های اول، دوم و چهارم هم‌قافیه‌اند.","tags":["عادی"]},{"id":"d7-lit-4","type":"desc","grade":"7","subject":"literature","chapter":"فصل ۳: آرایه","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"تشبیه چیست؟ با یک مثال توضیح دهید.","answer":"مانند کردن چیزی به چیز دیگر به دلیل ویژگی مشترک، مثل «او مانند ماه زیباست» (مشبه، مشبه‌به، ادات).","keys":["مانند","مشبه","مثال"],"explain":"مانند کردن چیزی به چیز دیگر به دلیل ویژگی مشترک، مثل «او مانند ماه زیباست» (مشبه، مشبه‌به، ادات).","tags":["نمونه دولتی"]},{"id":"d7-lit-5","type":"desc","grade":"7","subject":"literature","chapter":"فصل ۲: ادبیات","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"دو اثر از سعدی را نام ببرید و قالب هر کدام را بگویید.","answer":"گلستان (نثر آمیخته با نظم) و بوستان (مثنوی و نظم).","keys":["گلستان","بوستان","نثر"],"explain":"گلستان (نثر آمیخته با نظم) و بوستان (مثنوی و نظم).","tags":["نمونه دولتی"]},{"id":"d7-lit-6","type":"desc","grade":"7","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"رابطهٔ «شاعر : شعر» مانند کدام است؟ «نقاش : ؟» و دلیل بیاورید.","answer":"نقاش : نقاشی (یا تابلو)؛ همان‌طور که شاعر شعر می‌آفریند، نقاش نقاشی می‌آفریند (رابطهٔ سازنده و اثر).","keys":["نقاشی","سازنده","اثر"],"explain":"نقاش : نقاشی (یا تابلو)؛ همان‌طور که شاعر شعر می‌آفریند، نقاش نقاشی می‌آفریند (رابطهٔ سازنده و اثر).","tags":["سمپاد"]},{"id":"d7-lit-7","type":"desc","grade":"7","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا در جملهٔ «علی دوست دارد که کتاب بخواند» قسمت «کتاب بخواند» وابسته به فعل اصلی است؟","answer":"چون جملهٔ پیرو است و با «که» به جملهٔ پایه وابسته می‌شود و معنایش را کامل می‌کند.","keys":["پیرو","که","کامل"],"explain":"چون جملهٔ پیرو است و با «که» به جملهٔ پایه وابسته می‌شود و معنایش را کامل می‌کند.","tags":["سمپاد"]},{"id":"d7-lit-8","type":"desc","grade":"7","subject":"literature","chapter":"فصل ۳: دستور","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"چهار نوع «ضمیر» را نام ببرید و برای هر کدام مثال بزنید.","answer":"شخصی (من)، اشاره (این)، مشترک (خود)، پرسشی (که؟). هر مثال کافی است.","keys":["ضمیر","اشاره","مثال"],"explain":"شخصی (من)، اشاره (این)، مشترک (خود)، پرسشی (که؟). هر مثال کافی است.","tags":["خرداد"]},{"id":"d8-lit-1","type":"desc","grade":"8","subject":"literature","chapter":"فصل ۱: دستور","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"فرق جملهٔ ساده و مرکب را بنویسید.","answer":"جملهٔ ساده یک فعل دارد، ولی جملهٔ مرکب دو یا چند فعل (و جمله) دارد.","keys":["فعل","ساده","مرکب"],"explain":"جملهٔ ساده یک فعل دارد، ولی جملهٔ مرکب دو یا چند فعل (و جمله) دارد.","tags":["عادی"]},{"id":"d8-lit-2","type":"desc","grade":"8","subject":"literature","chapter":"فصل ۲: ادبیات","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"شاهنامه را چه کسی و در چه قالبی سروده است؟","answer":"حکیم ابوالقاسم فردوسی در قالب مثنوی.","keys":["فردوسی","مثنوی","شاهنامه"],"explain":"حکیم ابوالقاسم فردوسی در قالب مثنوی.","tags":["عادی"]},{"id":"d8-lit-3","type":"desc","grade":"8","subject":"literature","chapter":"فصل ۳: آرایه","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"آرایهٔ «جناس» را تعریف کنید و مثال بزنید.","answer":"هم‌شکلی یا هم‌آوایی دو واژه با معنی متفاوت، مثل «شیر» (حیوان) و «شیر» (نوشیدنی).","keys":["جناس","معنی","شیر"],"explain":"هم‌شکلی یا هم‌آوایی دو واژه با معنی متفاوت، مثل «شیر» (حیوان) و «شیر» (نوشیدنی).","tags":["عادی"]},{"id":"d8-lit-4","type":"desc","grade":"8","subject":"literature","chapter":"فصل ۲: ادبیات","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"سه ویژگی سبک خراسانی را بنویسید.","answer":"سادگی زبان، واژگان کهن و فارسی، و ستایش و وصف طبیعت (مانند رودکی و فردوسی).","keys":["ساده","کهن","خراسانی"],"explain":"سادگی زبان، واژگان کهن و فارسی، و ستایش و وصف طبیعت (مانند رودکی و فردوسی).","tags":["نمونه دولتی"]},{"id":"d8-lit-5","type":"desc","grade":"8","subject":"literature","chapter":"فصل ۳: آرایه","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"فرق استعاره و تشبیه را بنویسید.","answer":"در تشبیه هر دو سوی مقایسه و معمولاً ادات می‌آید؛ در استعاره فقط یک سو (مشبه‌به) ذکر می‌شود.","keys":["تشبیه","استعاره","ادات"],"explain":"در تشبیه هر دو سوی مقایسه و معمولاً ادات می‌آید؛ در استعاره فقط یک سو (مشبه‌به) ذکر می‌شود.","tags":["نمونه دولتی"]},{"id":"d8-lit-6","type":"desc","grade":"8","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"در بیت «دل می‌رود ز دستم صاحب‌دلان خدا را»، چرا «دل» دو معنی دارد؟","answer":"هم به معنای عضو احساس و عشق و هم کنایه از قدرت اختیار است؛ این ایهام است.","keys":["ایهام","دو معنی","دل"],"explain":"هم به معنای عضو احساس و عشق و هم کنایه از قدرت اختیار است؛ این ایهام است.","tags":["سمپاد"]},{"id":"d8-lit-7","type":"desc","grade":"8","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"واژهٔ «خوب» ضد کدام است و چرا ضد «بد» برای «ارزان» درست نیست؟","answer":"خوب ضد بد است؛ ولی ضد ارزان «گران» است چون هر واژه در محور معنایی خودش ضد دارد.","keys":["گران","ضد","معنی"],"explain":"خوب ضد بد است؛ ولی ضد ارزان «گران» است چون هر واژه در محور معنایی خودش ضد دارد.","tags":["سمپاد"]},{"id":"d8-lit-8","type":"desc","grade":"8","subject":"literature","chapter":"فصل ۴: نوشتن","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"یک بند دو جمله‌ای دربارهٔ اهمیت کتاب‌خوانی بنویسید.","answer":"نمونه: کتاب‌خوانی دانش و تفکر ما را بیشتر می‌کند. هر کتاب دری به دنیای تازه‌ای است. (نگارش درست و موضوع محوری ملاک است)","keys":["کتاب","دانش","نگارش"],"explain":"نمونه: کتاب‌خوانی دانش و تفکر ما را بیشتر می‌کند. هر کتاب دری به دنیای تازه‌ای است. (نگارش درست و موضوع محوری ملاک است)","tags":["خرداد"]},{"id":"d9-lit-1","type":"desc","grade":"9","subject":"literature","chapter":"فصل ۱: ادبیات","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"سبک هندی را توضیح دهید و یک شاعر آن را نام ببرید.","answer":"سبک هندی (قرن ۱۱ و ۱۲) با مضمون‌یابی، باریک‌اندیشی و خیال‌پردازی همراه است؛ از شاعران آن بیدل دهلوی و صائب تبریزی.","keys":["بیدل","صائب","مضمون"],"explain":"سبک هندی (قرن ۱۱ و ۱۲) با مضمون‌یابی، باریک‌اندیشی و خیال‌پردازی همراه است؛ از شاعران آن بیدل دهلوی و صائب تبریزی.","tags":["عادی"]},{"id":"d9-lit-2","type":"desc","grade":"9","subject":"literature","chapter":"فصل ۲: شعر نو","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"نیما یوسفی چه ویژگی‌هایی در شعر ایجاد کرد؟","answer":"شعر نیمایی با وزن عروضی، طول مصراع نابرابر و قافیهٔ آزاد؛ پایه‌گذار شعر نو.","keys":["نیما","وزن","قافیه"],"explain":"شعر نیمایی با وزن عروضی، طول مصراع نابرابر و قافیهٔ آزاد؛ پایه‌گذار شعر نو.","tags":["عادی"]},{"id":"d9-lit-3","type":"desc","grade":"9","subject":"literature","chapter":"فصل ۳: دستور","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"فعل مجهول را تعریف کنید و مثال بزنید.","answer":"فعلی که فاعل (کننده) آن معلوم نیست، مثل «نامه نوشته شد».","keys":["فاعل","معلوم","نامه"],"explain":"فعلی که فاعل (کننده) آن معلوم نیست، مثل «نامه نوشته شد».","tags":["عادی"]},{"id":"d9-lit-4","type":"desc","grade":"9","subject":"literature","chapter":"فصل ۳: آرایه","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"سه آرایهٔ ادبی را نام ببرید و برای هر کدام تعریفی کوتاه بنویسید.","answer":"تشبیه (مانند کردن)، استعاره (جایگزینی)، کنایه (معنای غیرمستقیم). هر تعریف درست قبول است.","keys":["تشبیه","استعاره","کنایه"],"explain":"تشبیه (مانند کردن)، استعاره (جایگزینی)، کنایه (معنای غیرمستقیم). هر تعریف درست قبول است.","tags":["نمونه دولتی"]},{"id":"d9-lit-5","type":"desc","grade":"9","subject":"literature","chapter":"فصل ۲: عرفان","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"«منطق‌الطیر» چه کتابی است و موضوع آن چیست؟","answer":"منظومهٔ تمثیلی عطار نیشابوری دربارهٔ سفر مرغان به سوی سیمرغ (سلوک عرفانی).","keys":["عطار","مرغان","سیمرغ"],"explain":"منظومهٔ تمثیلی عطار نیشابوری دربارهٔ سفر مرغان به سوی سیمرغ (سلوک عرفانی).","tags":["نمونه دولتی"]},{"id":"d9-lit-6","type":"desc","grade":"9","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا جملهٔ «او را که دیدم، به او سلام کردم» دو بار از ضمیر «او» استفاده کرده و چگونه می‌توان آن را بهتر نوشت؟","answer":"تکرار ضمیر ثقیل است؛ می‌توان نوشت: «او را که دیدم، سلام کردم.»","keys":["تکرار","ضمیر","سلام"],"explain":"تکرار ضمیر ثقیل است؛ می‌توان نوشت: «او را که دیدم، سلام کردم.»","tags":["سمپاد"]},{"id":"d9-lit-7","type":"desc","grade":"9","subject":"literature","chapter":"هوش کلامی","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"از میان «سرو، چنار، گل، درخت» کدام واژه فراگیرتر از بقیه است؟ دلیل بیاورید.","answer":"درخت؛ چون سرو و چنار انواع درخت‌اند (عام و خاص).","keys":["درخت","عام","سرو"],"explain":"درخت؛ چون سرو و چنار انواع درخت‌اند (عام و خاص).","tags":["سمپاد"]},{"id":"d9-lit-8","type":"desc","grade":"9","subject":"literature","chapter":"فصل ۴: نوشتن","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"دربارهٔ اهمیت شعر در فرهنگ ایرانی یک بند بنویسید.","answer":"نمونه: شعر آینهٔ فرهنگ ایرانی است؛ شاعرانی چون حافظ و سعدی ارزش‌های ما را حفظ کرده‌اند. (نگارش و مفهوم ملاک است)","keys":["شعر","فرهنگ","حافظ"],"explain":"نمونه: شعر آینهٔ فرهنگ ایرانی است؛ شاعرانی چون حافظ و سعدی ارزش‌های ما را حفظ کرده‌اند. (نگارش و مفهوم ملاک است)","tags":["خرداد"]},{"id":"d7-soc-1","type":"desc","grade":"7","subject":"social","chapter":"فصل ۱: ایران","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"سه عامل مؤثر بر آب‌وهوای ایران را بنویسید.","answer":"عرض جغرافیایی، ارتفاع و دوری یا نزدیکی به دریا (کوه‌ها و بادها هم مؤثرند).","keys":["عرض","ارتفاع","دریا"],"explain":"عرض جغرافیایی، ارتفاع و دوری یا نزدیکی به دریا (کوه‌ها و بادها هم مؤثرند).","tags":["عادی"]},{"id":"d7-soc-2","type":"desc","grade":"7","subject":"social","chapter":"فصل ۲: تاریخ","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"کورش بزرگ چه کسی بود و چه کاری کرد؟","answer":"بنیان‌گذار شاهنشاهی هخامنشی (حدود ۵۵۰ ق.م) که بابل را فتح کرد و بر آزادی ادیان و حقوق انسان‌ها تأکید داشت.","keys":["هخامنشی","بابل","کورش"],"explain":"بنیان‌گذار شاهنشاهی هخامنشی (حدود ۵۵۰ ق.م) که بابل را فتح کرد و بر آزادی ادیان و حقوق انسان‌ها تأکید داشت.","tags":["عادی"]},{"id":"d7-soc-3","type":"desc","grade":"7","subject":"social","chapter":"فصل ۳: مدنی","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"سه حق شهروندی را نام ببرید.","answer":"حق رأی، آموزش و آزادی بیان (و حق برخورداری از امنیت و بهداشت).","keys":["رأی","آموزش","آزادی"],"explain":"حق رأی، آموزش و آزادی بیان (و حق برخورداری از امنیت و بهداشت).","tags":["عادی"]},{"id":"d7-soc-4","type":"desc","grade":"7","subject":"social","chapter":"فصل ۲: تاریخ","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"چرا هجرت پیامبر (ص) مبدأ تاریخ مسلمانان شد؟","answer":"چون هجرت به مدینه آغاز تشکیل حکومت و جامعهٔ اسلامی بود و نقطهٔ عطف مهمی در تاریخ اسلام است.","keys":["هجرت","مدینه","تاریخ"],"explain":"چون هجرت به مدینه آغاز تشکیل حکومت و جامعهٔ اسلامی بود و نقطهٔ عطف مهمی در تاریخ اسلام است.","tags":["نمونه دولتی"]},{"id":"d7-soc-5","type":"desc","grade":"7","subject":"social","chapter":"فصل ۱: جغرافیا","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"مقیاس ۱:۵۰۰٬۰۰۰ یعنی چه؟ اگر دو شهر روی نقشه ۴ سانتی‌متر فاصله دارند، فاصله واقعی چقدر است؟","answer":"هر ۱ سانتی‌متر نقشه ۵۰۰٬۰۰۰ سانتی‌متر (۵ کیلومتر) است؛ پس ۴ × ۵ = ۲۰ کیلومتر.","keys":["۲۰","۵","مقیاس"],"explain":"هر ۱ سانتی‌متر نقشه ۵۰۰٬۰۰۰ سانتی‌متر (۵ کیلومتر) است؛ پس ۴ × ۵ = ۲۰ کیلومتر.","tags":["نمونه دولتی"]},{"id":"d7-soc-6","type":"desc","grade":"7","subject":"social","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"اگر جمعیت شهری ۵۰۰٬۰۰۰ نفر و مساحتش ۱۰۰ کیلومتر مربع باشد، تراکم جمعیت چقدر است و یعنی چه؟","answer":"تراکم = ۵۰۰٬۰۰۰ ÷ ۱۰۰ = ۵۰۰۰ نفر در هر کیلومتر مربع؛ یعنی به‌طور میانگین در هر کیلومتر مربع ۵۰۰۰ نفر زندگی می‌کنند.","keys":["۵۰۰۰","تراکم","کیلومتر"],"explain":"تراکم = ۵۰۰٬۰۰۰ ÷ ۱۰۰ = ۵۰۰۰ نفر در هر کیلومتر مربع؛ یعنی به‌طور میانگین در هر کیلومتر مربع ۵۰۰۰ نفر زندگی می‌کنند.","tags":["سمپاد"]},{"id":"d7-soc-7","type":"desc","grade":"7","subject":"social","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا بیشتر شهرهای بزرگ دنیا کنار رودخانه یا دریا ساخته شده‌اند؟","answer":"به‌دلیل دسترسی به آب، کشاورزی، حمل‌ونقل و تجارت.","keys":["آب","تجارت","حمل"],"explain":"به‌دلیل دسترسی به آب، کشاورزی، حمل‌ونقل و تجارت.","tags":["سمپاد"]},{"id":"d7-soc-8","type":"desc","grade":"7","subject":"social","chapter":"فصل ۳: مدنی","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"وظایف شورای شهر را در یک جمله بنویسید.","answer":"برنامه‌ریزی و نظارت بر امور محلی و خدمات شهری و انتخاب شهردار.","keys":["شهردار","نظارت","محلی"],"explain":"برنامه‌ریزی و نظارت بر امور محلی و خدمات شهری و انتخاب شهردار.","tags":["خرداد"]},{"id":"d8-soc-1","type":"desc","grade":"8","subject":"social","chapter":"فصل ۱: تاریخ","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"سه ویژگی حکومت صفویه را بنویسید.","answer":"رسمیت یافتن مذهب تشیع، پایتختی اصفهان در زمان شاه عباس و رونق هنر و معماری مثل میدان نقش جهان.","keys":["تشیع","اصفهان","شاه عباس"],"explain":"رسمیت یافتن مذهب تشیع، پایتختی اصفهان در زمان شاه عباس و رونق هنر و معماری مثل میدان نقش جهان.","tags":["عادی"]},{"id":"d8-soc-2","type":"desc","grade":"8","subject":"social","chapter":"فصل ۲: جغرافیا","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"چند منبع انرژی تجدیدپذیر را نام ببرید.","answer":"خورشید، باد، آب (برق‌آبی) و زمین‌گرمایی.","keys":["خورشید","باد","آب"],"explain":"خورشید، باد، آب (برق‌آبی) و زمین‌گرمایی.","tags":["عادی"]},{"id":"d8-soc-3","type":"desc","grade":"8","subject":"social","chapter":"فصل ۳: مدنی","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"قوای سه‌گانه را نام ببرید و وظیفهٔ هر کدام را بنویسید.","answer":"مقننه (قانون‌گذاری)، مجریه (اجرای قانون) و قضاییه (دادرسی و حل اختلاف).","keys":["مقننه","مجریه","قضاییه"],"explain":"مقننه (قانون‌گذاری)، مجریه (اجرای قانون) و قضاییه (دادرسی و حل اختلاف).","tags":["عادی"]},{"id":"d8-soc-4","type":"desc","grade":"8","subject":"social","chapter":"فصل ۱: تاریخ","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"علل شکست قاجار در اصلاح امور را بنویسید.","answer":"ضعف حکومت مرکزی، وابستگی به قدرت‌های خارجی، امتیازات استعماری و مخالفت با اصلاحات.","keys":["ضعف","امتیاز","اصلاحات"],"explain":"ضعف حکومت مرکزی، وابستگی به قدرت‌های خارجی، امتیازات استعماری و مخالفت با اصلاحات.","tags":["نمونه دولتی"]},{"id":"d8-soc-5","type":"desc","grade":"8","subject":"social","chapter":"فصل ۲: جغرافیا","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"بحران آب را توضیح دهید و دو راهکار بنویسید.","answer":"کمبود منابع آب شیرین نسبت به نیاز؛ راهکار: کاهش مصرف و آبیاری نوین، مدیریت منابع و بازچرخانی.","keys":["مصرف","آبیاری","کمبود"],"explain":"کمبود منابع آب شیرین نسبت به نیاز؛ راهکار: کاهش مصرف و آبیاری نوین، مدیریت منابع و بازچرخانی.","tags":["نمونه دولتی"]},{"id":"d8-soc-6","type":"desc","grade":"8","subject":"social","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"اگر در کشوری رشد جمعیت بیشتر از رشد تولید غذا باشد، چه پیامدی دارد؟","answer":"کمبود غذا، گرسنگی، گرانی و وابستگی به واردات.","keys":["کمبود","گرانی","غذا"],"explain":"کمبود غذا، گرسنگی، گرانی و وابستگی به واردات.","tags":["سمپاد"]},{"id":"d8-soc-7","type":"desc","grade":"8","subject":"social","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا یک قانون بد را نمی‌توان فقط با تغییر مجری درست کرد؟","answer":"چون مشکل در خود قانون است نه اجرا؛ باید قانون توسط قوهٔ مقننه اصلاح شود.","keys":["قانون","مقننه","اصلاح"],"explain":"چون مشکل در خود قانون است نه اجرا؛ باید قانون توسط قوهٔ مقننه اصلاح شود.","tags":["سمپاد"]},{"id":"d8-soc-8","type":"desc","grade":"8","subject":"social","chapter":"فصل ۳: مدنی","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"چهار وظیفهٔ شهروندی بنویسید.","answer":"پرداخت مالیات، رعایت قانون، حفظ محیط‌زیست و مشارکت در انتخابات.","keys":["مالیات","قانون","محیط"],"explain":"پرداخت مالیات، رعایت قانون، حفظ محیط‌زیست و مشارکت در انتخابات.","tags":["خرداد"]},{"id":"d9-soc-1","type":"desc","grade":"9","subject":"social","chapter":"فصل ۱: تاریخ معاصر","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"ملی شدن صنعت نفت چه بود و چه کسی در آن نقش داشت؟","answer":"تصمیم برای خروج نفت از دست شرکت خارجی و مالکیت آن به دست ملت ایران؛ با رهبری دکتر محمد مصدق و حمایت آیت‌الله کاشانی.","keys":["مصدق","نفت","ملی"],"explain":"تصمیم برای خروج نفت از دست شرکت خارجی و مالکیت آن به دست ملت ایران؛ با رهبری دکتر محمد مصدق و حمایت آیت‌الله کاشانی.","tags":["عادی"]},{"id":"d9-soc-2","type":"desc","grade":"9","subject":"social","chapter":"فصل ۲: جغرافیا","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"اثرات گرمایش جهانی را بنویسید.","answer":"ذوب یخ‌ها، بالا آمدن سطح دریا، خشکسالی و تغییر اقلیم.","keys":["ذوب","خشکسالی","دریا"],"explain":"ذوب یخ‌ها، بالا آمدن سطح دریا، خشکسالی و تغییر اقلیم.","tags":["عادی"]},{"id":"d9-soc-3","type":"desc","grade":"9","subject":"social","chapter":"فصل ۳: مدنی","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"وظایف شورای نگهبان را بنویسید.","answer":"بررسی تطبیق مصوبات مجلس با قانون اساسی و شرع و نظارت بر انتخابات.","keys":["مجلس","قانون اساسی","نظارت"],"explain":"بررسی تطبیق مصوبات مجلس با قانون اساسی و شرع و نظارت بر انتخابات.","tags":["عادی"]},{"id":"d9-soc-4","type":"desc","grade":"9","subject":"social","chapter":"فصل ۱: تاریخ معاصر","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"علل پیروزی انقلاب اسلامی را بنویسید.","answer":"اعتراض به استبداد و وابستگی، رهبری امام خمینی و همبستگی مردم.","keys":["امام خمینی","استبداد","مردم"],"explain":"اعتراض به استبداد و وابستگی، رهبری امام خمینی و همبستگی مردم.","tags":["نمونه دولتی"]},{"id":"d9-soc-5","type":"desc","grade":"9","subject":"social","chapter":"فصل ۲: جهان","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"سازمان ملل برای چه هدفی ایجاد شد؟","answer":"حفظ صلح و امنیت جهانی و همکاری کشورها پس از جنگ جهانی دوم (۱۹۴۵).","keys":["صلح","۱۹۴۵","جنگ"],"explain":"حفظ صلح و امنیت جهانی و همکاری کشورها پس از جنگ جهانی دوم (۱۹۴۵).","tags":["نمونه دولتی"]},{"id":"d9-soc-6","type":"desc","grade":"9","subject":"social","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا اقتصاد وابسته به یک محصول (مثل نفت) خطرناک است؟","answer":"چون با افت قیمت آن محصول کل درآمد کشور کم می‌شود و اقتصاد آسیب‌پذیر است.","keys":["قیمت","درآمد","وابسته"],"explain":"چون با افت قیمت آن محصول کل درآمد کشور کم می‌شود و اقتصاد آسیب‌پذیر است.","tags":["سمپاد"]},{"id":"d9-soc-7","type":"desc","grade":"9","subject":"social","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"اگر در انتخابات کمتر از نیمی از مردم شرکت کنند، چه پرسشی دربارهٔ مشروعیت ایجاد می‌شود؟","answer":"نمایندگی نمایندگان؛ زیرا نظر بخش زیادی از مردم دیده نشده است.","keys":["نمایندگی","مشارکت","مردم"],"explain":"نمایندگی نمایندگان؛ زیرا نظر بخش زیادی از مردم دیده نشده است.","tags":["سمپاد"]},{"id":"d9-soc-8","type":"desc","grade":"9","subject":"social","chapter":"فصل ۳: مدنی","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"سه مورد از اختیارات رهبری در قانون اساسی را بنویسید.","answer":"فرماندهی کل نیروهای مسلح، نصب رئیس قوهٔ قضاییه و تعیین سیاست‌های کلی نظام.","keys":["فرماندهی","قضاییه","سیاست"],"explain":"فرماندهی کل نیروهای مسلح، نصب رئیس قوهٔ قضاییه و تعیین سیاست‌های کلی نظام.","tags":["خرداد"]},{"id":"d7-eng-1","type":"desc","grade":"7","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"Translate to Persian: 'I go to school every day.'","answer":"من هر روز به مدرسه می‌روم.","keys":["مدرسه","هر روز","می‌روم"],"explain":"من هر روز به مدرسه می‌روم.","tags":["عادی"]},{"id":"d7-eng-2","type":"desc","grade":"7","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"Write three sentences about your family.","answer":"نمونه: I have a mother. My father is a teacher. My sister is ten. (جملهٔ درست و مرتبط ملاک است)","keys":["mother","father","sister"],"explain":"نمونه: I have a mother. My father is a teacher. My sister is ten. (جملهٔ درست و مرتبط ملاک است)","tags":["عادی"]},{"id":"d7-eng-3","type":"desc","grade":"7","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"Translate to English: 'او یک دوست خوب دارد.'","answer":"He/She has a good friend.","keys":["has","good","friend"],"explain":"He/She has a good friend.","tags":["عادی"]},{"id":"d7-eng-4","type":"desc","grade":"7","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"Make the sentence negative: 'She likes milk.'","answer":"She does not (doesn't) like milk.","keys":["doesn't","like","milk"],"explain":"She does not (doesn't) like milk.","tags":["نمونه دولتی"]},{"id":"d7-eng-5","type":"desc","grade":"7","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"Write the plural of: box, child, man, city.","answer":"boxes, children, men, cities.","keys":["boxes","children","men"],"explain":"boxes, children, men, cities.","tags":["نمونه دولتی"]},{"id":"d7-eng-6","type":"desc","grade":"7","subject":"english","chapter":"Reasoning","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"Complete the pattern and explain: Monday, Wednesday, Friday, ...","answer":"Sunday; the pattern skips one day each time.","keys":["Sunday","skip","day"],"explain":"Sunday; the pattern skips one day each time.","tags":["سمپاد"]},{"id":"d7-eng-7","type":"desc","grade":"7","subject":"english","chapter":"Reasoning","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"Which word is different? apple, banana, carrot, orange — and why?","answer":"carrot; it is a vegetable while the others are fruits.","keys":["carrot","vegetable","fruit"],"explain":"carrot; it is a vegetable while the others are fruits.","tags":["سمپاد"]},{"id":"d7-eng-8","type":"desc","grade":"7","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"Write a short paragraph (3 sentences) about your school.","answer":"نمونه: My school is big. It has a library. I like my teachers. (انسجام و املا ملاک است)","keys":["school","library","like"],"explain":"نمونه: My school is big. It has a library. I like my teachers. (انسجام و املا ملاک است)","tags":["خرداد"]},{"id":"d8-eng-1","type":"desc","grade":"8","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"Translate: 'They are playing football now.'","answer":"آن‌ها الان فوتبال بازی می‌کنند.","keys":["فوتبال","الان","بازی"],"explain":"آن‌ها الان فوتبال بازی می‌کنند.","tags":["عادی"]},{"id":"d8-eng-2","type":"desc","grade":"8","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"Write the past tense of: go, buy, see, eat.","answer":"went, bought, saw, ate.","keys":["went","bought","saw"],"explain":"went, bought, saw, ate.","tags":["عادی"]},{"id":"d8-eng-3","type":"desc","grade":"8","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"Make a question: 'He can swim.'","answer":"Can he swim?","keys":["can","he","swim"],"explain":"Can he swim?","tags":["عادی"]},{"id":"d8-eng-4","type":"desc","grade":"8","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"Compare these: 'This bag is cheap. That bag is expensive.' (use comparative)","answer":"That bag is more expensive than this bag. (or This bag is cheaper than that bag.)","keys":["than","expensive","cheaper"],"explain":"That bag is more expensive than this bag. (or This bag is cheaper than that bag.)","tags":["نمونه دولتی"]},{"id":"d8-eng-5","type":"desc","grade":"8","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"Use 'some' or 'any': 'There aren't ___ apples.' and explain.","answer":"any; in negative sentences we use any.","keys":["any","negative","apples"],"explain":"any; in negative sentences we use any.","tags":["نمونه دولتی"]},{"id":"d8-eng-6","type":"desc","grade":"8","subject":"english","chapter":"Reasoning","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"Put the words in order: 'is / my / brother / taller / than / me'","answer":"My brother is taller than me.","keys":["brother","taller","than"],"explain":"My brother is taller than me.","tags":["سمپاد"]},{"id":"d8-eng-7","type":"desc","grade":"8","subject":"english","chapter":"Reasoning","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"Find the odd one out: 'walk, run, swim, table' and explain.","answer":"table; the others are verbs.","keys":["table","verbs","others"],"explain":"table; the others are verbs.","tags":["سمپاد"]},{"id":"d8-eng-8","type":"desc","grade":"8","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"Write about your daily routine in three sentences.","answer":"نمونه: I get up at six. I go to school at seven. I do my homework in the evening. (زمان حال و ساختار درست ملاک است)","keys":["get up","school","homework"],"explain":"نمونه: I get up at six. I go to school at seven. I do my homework in the evening. (زمان حال و ساختار درست ملاک است)","tags":["خرداد"]},{"id":"d9-eng-1","type":"desc","grade":"9","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"Translate: 'If it rains, we will stay at home.'","answer":"اگر باران ببارد، در خانه می‌مانیم.","keys":["باران","خانه","اگر"],"explain":"اگر باران ببارد، در خانه می‌مانیم.","tags":["عادی"]},{"id":"d9-eng-2","type":"desc","grade":"9","subject":"english","chapter":"Unit 1","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"Change to passive: 'My mother made this cake.'","answer":"This cake was made by my mother.","keys":["was made","cake","by"],"explain":"This cake was made by my mother.","tags":["عادی"]},{"id":"d9-eng-3","type":"desc","grade":"9","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"Write the present perfect of: 'I (see) that film.'","answer":"I have seen that film.","keys":["have seen","film","seen"],"explain":"I have seen that film.","tags":["عادی"]},{"id":"d9-eng-4","type":"desc","grade":"9","subject":"english","chapter":"Unit 2","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"Report this sentence: She said, 'I am tired.'","answer":"She said that she was tired.","keys":["said","was","tired"],"explain":"She said that she was tired.","tags":["نمونه دولتی"]},{"id":"d9-eng-5","type":"desc","grade":"9","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"Use 'since' or 'for': 'I have lived here ___ ten years.' and explain.","answer":"for; because ten years is a period of time (since is for a starting point).","keys":["for","period","since"],"explain":"for; because ten years is a period of time (since is for a starting point).","tags":["نمونه دولتی"]},{"id":"d9-eng-6","type":"desc","grade":"9","subject":"english","chapter":"Reasoning","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"What is the next word? one, three, five, seven, ...","answer":"nine; the pattern is odd numbers.","keys":["nine","odd","numbers"],"explain":"nine; the pattern is odd numbers.","tags":["سمپاد"]},{"id":"d9-eng-7","type":"desc","grade":"9","subject":"english","chapter":"Reasoning","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"Explain the difference between 'its' and 'it's'.","answer":"its is possessive; it's means it is (or it has).","keys":["possessive","it is","its"],"explain":"its is possessive; it's means it is (or it has).","tags":["سمپاد"]},{"id":"d9-eng-8","type":"desc","grade":"9","subject":"english","chapter":"Unit 3","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"Write a paragraph (4 sentences) about protecting the environment.","answer":"نمونه: We should protect the environment. We must not waste water. Trees give us oxygen. Please recycle paper. (ساختار و واژگان ملاک است)","keys":["environment","water","trees"],"explain":"نمونه: We should protect the environment. We must not waste water. Trees give us oxygen. Please recycle paper. (ساختار و واژگان ملاک است)","tags":["خرداد"]},{"id":"d7-rel-1","type":"desc","grade":"7","subject":"religious","chapter":"فصل ۱: اصول دین","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"پنج اصل دین را نام ببرید.","answer":"توحید، عدل، نبوت، امامت و معاد.","keys":["توحید","عدل","معاد"],"explain":"توحید، عدل، نبوت، امامت و معاد.","tags":["عادی"]},{"id":"d7-rel-2","type":"desc","grade":"7","subject":"religious","chapter":"فصل ۲: عبادت","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"شرایط صحت نماز را (حداقل سه مورد) بنویسید.","answer":"طهارت (وضو)، پوشش و لباس پاک و رو به قبله بودن (وقت نماز).","keys":["وضو","قبله","لباس"],"explain":"طهارت (وضو)، پوشش و لباس پاک و رو به قبله بودن (وقت نماز).","tags":["عادی"]},{"id":"d7-rel-3","type":"desc","grade":"7","subject":"religious","chapter":"فصل ۳: اخلاق","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"راست‌گویی چه اثری بر زندگی دارد؟","answer":"اعتماد مردم را جلب می‌کند و آرامش و رضایت خدا را به همراه دارد.","keys":["اعتماد","آرامش","راستگویی"],"explain":"اعتماد مردم را جلب می‌کند و آرامش و رضایت خدا را به همراه دارد.","tags":["عادی"]},{"id":"d7-rel-4","type":"desc","grade":"7","subject":"religious","chapter":"فصل ۲: قرآن","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"سورهٔ حمد چند آیه دارد و چرا در هر نماز خوانده می‌شود؟","answer":"۷ آیه؛ زیرا نماز بدون آن کامل نیست و دعا و بندگی خداست.","keys":["۷","نماز","حمد"],"explain":"۷ آیه؛ زیرا نماز بدون آن کامل نیست و دعا و بندگی خداست.","tags":["نمونه دولتی"]},{"id":"d7-rel-5","type":"desc","grade":"7","subject":"religious","chapter":"فصل ۳: پیامبران","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"سه پیامبر اولوالعزم را نام ببرید.","answer":"نوح، ابراهیم و موسی (و عیسی و محمد (ص)).","keys":["نوح","ابراهیم","موسی"],"explain":"نوح، ابراهیم و موسی (و عیسی و محمد (ص)).","tags":["نمونه دولتی"]},{"id":"d7-rel-6","type":"desc","grade":"7","subject":"religious","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا دروغ‌گویی حتی در موارد کوچک خطرناک است؟","answer":"اعتماد را از بین می‌برد و فرد را به دروغ‌های بزرگ‌تر عادت می‌دهد.","keys":["اعتماد","عادت","دروغ"],"explain":"اعتماد را از بین می‌برد و فرد را به دروغ‌های بزرگ‌تر عادت می‌دهد.","tags":["سمپاد"]},{"id":"d7-rel-7","type":"desc","grade":"7","subject":"religious","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا گفته می‌شود «عدل الهی» با وجود سختی‌ها همچنان برقرار است؟","answer":"چون خدا حکیم است؛ سختی‌ها آزمون و مقدمهٔ رشدند و جبران در آخرت وجود دارد.","keys":["حکیم","آزمون","جبران"],"explain":"چون خدا حکیم است؛ سختی‌ها آزمون و مقدمهٔ رشدند و جبران در آخرت وجود دارد.","tags":["سمپاد"]},{"id":"d7-rel-8","type":"desc","grade":"7","subject":"religious","chapter":"فصل ۱: عبادت","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"فرق نماز واجب و مستحب را بنویسید.","answer":"نماز واجب باید خوانده شود، اما مستحب اگر خوانده شود پاداش دارد و ترکش گناه نیست.","keys":["واجب","مستحب","پاداش"],"explain":"نماز واجب باید خوانده شود، اما مستحب اگر خوانده شود پاداش دارد و ترکش گناه نیست.","tags":["خرداد"]},{"id":"d8-rel-1","type":"desc","grade":"8","subject":"religious","chapter":"فصل ۱: امامان","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"سه ویژگی اخلاقی امام علی (ع) را بنویسید.","answer":"عدالت، شجاعت و خدمت به محرومان (دانش و سادگی هم درست است).","keys":["عدالت","شجاعت","محروم"],"explain":"عدالت، شجاعت و خدمت به محرومان (دانش و سادگی هم درست است).","tags":["عادی"]},{"id":"d8-rel-2","type":"desc","grade":"8","subject":"religious","chapter":"فصل ۲: واجبات","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"روزه چه فایده‌ای دارد؟","answer":"تقوا و خودسازی، همدردی با نیازمندان و سلامت جسم.","keys":["تقوا","همدردی","روزه"],"explain":"تقوا و خودسازی، همدردی با نیازمندان و سلامت جسم.","tags":["عادی"]},{"id":"d8-rel-3","type":"desc","grade":"8","subject":"religious","chapter":"فصل ۳: غدیر","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"واقعهٔ غدیر خم را در چند جمله شرح دهید.","answer":"پیامبر (ص) در بازگشت از حجةالوداع در غدیر خم علی (ع) را به جانشینی معرفی کرد (من کنت مولاه فهذا علی مولاه).","keys":["غدیر","علی","جانشین"],"explain":"پیامبر (ص) در بازگشت از حجةالوداع در غدیر خم علی (ع) را به جانشینی معرفی کرد (من کنت مولاه فهذا علی مولاه).","tags":["عادی"]},{"id":"d8-rel-4","type":"desc","grade":"8","subject":"religious","chapter":"فصل ۴: اخلاق","chapterKey":"4","skill":"تشریحی","difficulty":"متوسط","q":"حسد چیست و چه راهی برای درمان آن هست؟","answer":"ناراحتی از نعمت دیگران؛ درمان: شکرگزاری، نگاه به داشته‌ها و دعا برای دیگران.","keys":["حسد","شکر","نعمت"],"explain":"ناراحتی از نعمت دیگران؛ درمان: شکرگزاری، نگاه به داشته‌ها و دعا برای دیگران.","tags":["نمونه دولتی"]},{"id":"d8-rel-5","type":"desc","grade":"8","subject":"religious","chapter":"فصل ۲: قرآن","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"سورهٔ توحید چه پیامی دارد؟","answer":"یگانگی خداوند و بی‌نیازی و بی‌همتایی او.","keys":["یگانه","بی‌نیاز","خدا"],"explain":"یگانگی خداوند و بی‌نیازی و بی‌همتایی او.","tags":["نمونه دولتی"]},{"id":"d8-rel-6","type":"desc","grade":"8","subject":"religious","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا گفته می‌شود نماز انسان را از زشتی‌ها بازمی‌دارد؟","answer":"چون یاد خدا و روزانه خود را ارزیابی کردن، وجدان اخلاقی را بیدار نگه می‌دارد.","keys":["یاد خدا","وجدان","نماز"],"explain":"چون یاد خدا و روزانه خود را ارزیابی کردن، وجدان اخلاقی را بیدار نگه می‌دارد.","tags":["سمپاد"]},{"id":"d8-rel-7","type":"desc","grade":"8","subject":"religious","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"آیا توکل با تلاش تعارض دارد؟ توضیح دهید.","answer":"نه؛ توکل یعنی کار و تلاش را انجام دادن و نتیجه را به خدا سپردن.","keys":["تلاش","توکل","نتیجه"],"explain":"نه؛ توکل یعنی کار و تلاش را انجام دادن و نتیجه را به خدا سپردن.","tags":["سمپاد"]},{"id":"d8-rel-8","type":"desc","grade":"8","subject":"religious","chapter":"فصل ۳: عبادت","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"آداب مسجد رفتن را (سه مورد) بنویسید.","answer":"پاکیزگی و طهارت، آرامش و احترام به دیگران و رعایت نظم.","keys":["طهارت","آرامش","احترام"],"explain":"پاکیزگی و طهارت، آرامش و احترام به دیگران و رعایت نظم.","tags":["خرداد"]},{"id":"d9-rel-1","type":"desc","grade":"9","subject":"religious","chapter":"فصل ۱: امامان","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"دربارهٔ امام رضا (ع) سه نکته بنویسید.","answer":"هشتمین امام، در مشهد مدفون است و به «ضامن آهو» و «عالم آل محمد» معروف است.","keys":["هشتم","مشهد","امام رضا"],"explain":"هشتمین امام، در مشهد مدفون است و به «ضامن آهو» و «عالم آل محمد» معروف است.","tags":["عادی"]},{"id":"d9-rel-2","type":"desc","grade":"9","subject":"religious","chapter":"فصل ۲: معاد","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"چرا معاد (قیامت) برای زندگی انسان مهم است؟","answer":"چون حساب و کتاب و عدالت کامل را نشان می‌دهد و انسان را به کار نیک و پرهیز از بدی وامی‌دارد.","keys":["حساب","عدالت","قیامت"],"explain":"چون حساب و کتاب و عدالت کامل را نشان می‌دهد و انسان را به کار نیک و پرهیز از بدی وامی‌دارد.","tags":["عادی"]},{"id":"d9-rel-3","type":"desc","grade":"9","subject":"religious","chapter":"فصل ۳: فروع دین","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"دو مورد از فروع دین را نام ببرید و تعریف کنید.","answer":"نماز (ارتباط با خدا) و زکات یا خمس (پرداخت مالی برای نیازمندان).","keys":["نماز","زکات","خمس"],"explain":"نماز (ارتباط با خدا) و زکات یا خمس (پرداخت مالی برای نیازمندان).","tags":["عادی"]},{"id":"d9-rel-4","type":"desc","grade":"9","subject":"religious","chapter":"فصل ۲: قرآن","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"چرا قرآن را باید با تدبر خواند؟","answer":"چون هدف آن هدایت است و فقط با فهم و اندیشه در معانی اثر می‌گذارد.","keys":["هدایت","تدبر","معنی"],"explain":"چون هدف آن هدایت است و فقط با فهم و اندیشه در معانی اثر می‌گذارد.","tags":["نمونه دولتی"]},{"id":"d9-rel-5","type":"desc","grade":"9","subject":"religious","chapter":"فصل ۳: اخلاق","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"تفاوت صبر و بی‌تفاوتی چیست؟","answer":"صبر یعنی تحمل همراه با تلاش و امید؛ بی‌تفاوتی یعنی رها کردن و بی‌عملی.","keys":["تلاش","امید","صبر"],"explain":"صبر یعنی تحمل همراه با تلاش و امید؛ بی‌تفاوتی یعنی رها کردن و بی‌عملی.","tags":["نمونه دولتی"]},{"id":"d9-rel-6","type":"desc","grade":"9","subject":"religious","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چگونه می‌توان نشان داد وجود قانون اخلاقی در انسان نشانهٔ پیام الهی است؟","answer":"از احساس وجدان که همه جا مشترک است و به پروردگار و فطرت پاک اشاره دارد.","keys":["وجدان","فطرت","خدا"],"explain":"از احساس وجدان که همه جا مشترک است و به پروردگار و فطرت پاک اشاره دارد.","tags":["سمپاد"]},{"id":"d9-rel-7","type":"desc","grade":"9","subject":"religious","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"آیا جبر با اختیار جمع می‌شود؟ توضیح دهید.","answer":"انسان با اراده و اختیار عمل می‌کند و خدا بر همه چیز آگاه و توانا است؛ این تعارض ندارد.","keys":["اختیار","اراده","خدا"],"explain":"انسان با اراده و اختیار عمل می‌کند و خدا بر همه چیز آگاه و توانا است؛ این تعارض ندارد.","tags":["سمپاد"]},{"id":"d9-rel-8","type":"desc","grade":"9","subject":"religious","chapter":"فصل ۱: امامان","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"ترتیب ۴ امام اول را بنویسید.","answer":"علی (ع)، حسن (ع)، حسین (ع) و علی بن الحسین (سجاد) (ع).","keys":["حسن","حسین","سجاد"],"explain":"علی (ع)، حسن (ع)، حسین (ع) و علی بن الحسین (سجاد) (ع).","tags":["خرداد"]},{"id":"d7-geo-1","type":"desc","grade":"7","subject":"geo","chapter":"فصل ۱: نقشه","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"طول و عرض جغرافیایی را تعریف کنید.","answer":"طول فاصلهٔ زاویه‌ای از نصف‌النهار مبدأ و عرض فاصلهٔ زاویه‌ای از استواست.","keys":["استوا","نصف‌النهار","مبدأ"],"explain":"طول فاصلهٔ زاویه‌ای از نصف‌النهار مبدأ و عرض فاصلهٔ زاویه‌ای از استواست.","tags":["عادی"]},{"id":"d7-geo-2","type":"desc","grade":"7","subject":"geo","chapter":"فصل ۲: ایران","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"چند رشته‌کوه مهم ایران را نام ببرید.","answer":"البرز و زاگرس (و کوه‌های مرکزی و شرقی).","keys":["البرز","زاگرس","ایران"],"explain":"البرز و زاگرس (و کوه‌های مرکزی و شرقی).","tags":["عادی"]},{"id":"d7-geo-3","type":"desc","grade":"7","subject":"geo","chapter":"فصل ۳: جمعیت","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"عوامل مؤثر در پراکندگی جمعیت را بنویسید.","answer":"آب‌وهوا، منابع آب، خاک حاصلخیز و اقتصاد (کار و صنعت).","keys":["آب","خاک","اقتصاد"],"explain":"آب‌وهوا، منابع آب، خاک حاصلخیز و اقتصاد (کار و صنعت).","tags":["عادی"]},{"id":"d7-geo-4","type":"desc","grade":"7","subject":"geo","chapter":"فصل ۱: نقشه","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"فرق نقشه و کره جغرافیایی را بنویسید.","answer":"نقشه سطح صاف و قابل‌حمل است ولی دقتش در شکل و فاصله کمتر است؛ کره دقیق‌تر ولی حجیم است.","keys":["نقشه","کره","دقت"],"explain":"نقشه سطح صاف و قابل‌حمل است ولی دقتش در شکل و فاصله کمتر است؛ کره دقیق‌تر ولی حجیم است.","tags":["نمونه دولتی"]},{"id":"d7-geo-5","type":"desc","grade":"7","subject":"geo","chapter":"فصل ۲: ایران","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"چرا شمال ایران مرطوب‌تر از مرکز است؟","answer":"به دلیل نزدیکی به دریای خزر و کوه‌های البرز که ابرها را متوقف و بارش ایجاد می‌کنند.","keys":["خزر","البرز","بارش"],"explain":"به دلیل نزدیکی به دریای خزر و کوه‌های البرز که ابرها را متوقف و بارش ایجاد می‌کنند.","tags":["نمونه دولتی"]},{"id":"d7-geo-6","type":"desc","grade":"7","subject":"geo","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"اگر ساعت در تهران ۱۲ ظهر باشد، در شهری ۳۰ درجه غرب‌تر ساعت چند است؟ (هر ۱۵ درجه ۱ ساعت)","answer":"۳۰ ÷ ۱۵ = ۲ ساعت عقب‌تر؛ ساعت ۱۰ صبح.","keys":["۱۰","۲","ساعت"],"explain":"۳۰ ÷ ۱۵ = ۲ ساعت عقب‌تر؛ ساعت ۱۰ صبح.","tags":["سمپاد"]},{"id":"d7-geo-7","type":"desc","grade":"7","subject":"geo","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا قطب‌ها سردتر از استوا هستند؟","answer":"چون زاویهٔ تابش خورشید کم است و انرژی روی سطح بیشتری پخش می‌شود.","keys":["زاویه","تابش","انرژی"],"explain":"چون زاویهٔ تابش خورشید کم است و انرژی روی سطح بیشتری پخش می‌شود.","tags":["سمپاد"]},{"id":"d7-geo-8","type":"desc","grade":"7","subject":"geo","chapter":"فصل ۳: ایران","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"سه استان نفت‌خیز ایران را نام ببرید.","answer":"خوزستان، بوشهر و ایلام (کهگیلویه هم درست است).","keys":["خوزستان","بوشهر","ایلام"],"explain":"خوزستان، بوشهر و ایلام (کهگیلویه هم درست است).","tags":["خرداد"]},{"id":"d8-geo-1","type":"desc","grade":"8","subject":"geo","chapter":"فصل ۱: منابع آب","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"چهار منبع تأمین آب را نام ببرید.","answer":"رودخانه‌ها، آب‌های زیرزمینی (چاه و قنات)، دریاچه‌ها و بارش.","keys":["رودخانه","چاه","قنات"],"explain":"رودخانه‌ها، آب‌های زیرزمینی (چاه و قنات)، دریاچه‌ها و بارش.","tags":["عادی"]},{"id":"d8-geo-2","type":"desc","grade":"8","subject":"geo","chapter":"فصل ۲: انرژی","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"چرا نفت منبعی تجدیدناپذیر است؟","answer":"چون میلیون‌ها سال طول می‌کشد تا شکل بگیرد و با مصرف تمام می‌شود.","keys":["میلیون","تمام","سال"],"explain":"چون میلیون‌ها سال طول می‌کشد تا شکل بگیرد و با مصرف تمام می‌شود.","tags":["عادی"]},{"id":"d8-geo-3","type":"desc","grade":"8","subject":"geo","chapter":"فصل ۳: ایران","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"فرق دشت و جلگه را بنویسید.","answer":"جلگه زمین هموار کنار دریا یا رود با خاک رسوبی است؛ دشت زمین هموار در دل خشکی است.","keys":["جلگه","دشت","رسوبی"],"explain":"جلگه زمین هموار کنار دریا یا رود با خاک رسوبی است؛ دشت زمین هموار در دل خشکی است.","tags":["عادی"]},{"id":"d8-geo-4","type":"desc","grade":"8","subject":"geo","chapter":"فصل ۱: اقلیم","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"چهار عامل مؤثر بر اقلیم را بنویسید.","answer":"عرض جغرافیایی، ارتفاع، دوری از دریا و جهت و وزش بادها.","keys":["عرض","ارتفاع","دریا"],"explain":"عرض جغرافیایی، ارتفاع، دوری از دریا و جهت و وزش بادها.","tags":["نمونه دولتی"]},{"id":"d8-geo-5","type":"desc","grade":"8","subject":"geo","chapter":"فصل ۲: محیط‌زیست","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"آلودگی هوا چه پیامدهایی دارد و چگونه کم می‌شود؟","answer":"بیماری تنفسی و گرمایش؛ با حمل‌ونقل عمومی، سوخت پاک و کاشت درخت.","keys":["بیماری","حمل","درخت"],"explain":"بیماری تنفسی و گرمایش؛ با حمل‌ونقل عمومی، سوخت پاک و کاشت درخت.","tags":["نمونه دولتی"]},{"id":"d8-geo-6","type":"desc","grade":"8","subject":"geo","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا بیشتر جمعیت ایران در غرب و شمال و مرکز است و در مرکز کویری کم؟","answer":"به دلیل دسترسی به آب و آب‌وهوای مناسب؛ کویر آب و خاک مناسب ندارد.","keys":["آب","کویر","جمعیت"],"explain":"به دلیل دسترسی به آب و آب‌وهوای مناسب؛ کویر آب و خاک مناسب ندارد.","tags":["سمپاد"]},{"id":"d8-geo-7","type":"desc","grade":"8","subject":"geo","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چگونه می‌توان از روی نقشهٔ خطوط تراز تشخیص داد دامنه‌ای شیب‌دارتر است؟","answer":"هر چه خطوط تراز به هم نزدیک‌تر باشند، شیب تندتر است.","keys":["نزدیک","شیب","تراز"],"explain":"هر چه خطوط تراز به هم نزدیک‌تر باشند، شیب تندتر است.","tags":["سمپاد"]},{"id":"d8-geo-8","type":"desc","grade":"8","subject":"geo","chapter":"فصل ۳: ایران","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"دو دریاچهٔ مهم ایران را نام ببرید.","answer":"دریاچهٔ ارومیه (شور) و دریاچهٔ بختگان.","keys":["ارومیه","دریاچه","ایران"],"explain":"دریاچهٔ ارومیه (شور) و دریاچهٔ بختگان.","tags":["خرداد"]},{"id":"d9-geo-1","type":"desc","grade":"9","subject":"geo","chapter":"فصل ۱: زمین","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"زلزله چگونه رخ می‌دهد؟","answer":"با آزاد شدن ناگهانی انرژی ناشی از جابه‌جایی صفحه‌ها روی گسل‌ها.","keys":["گسل","انرژی","جابه‌جایی"],"explain":"با آزاد شدن ناگهانی انرژی ناشی از جابه‌جایی صفحه‌ها روی گسل‌ها.","tags":["عادی"]},{"id":"d9-geo-2","type":"desc","grade":"9","subject":"geo","chapter":"فصل ۲: محیط‌زیست","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"دو راه کاهش گرمایش جهانی بنویسید.","answer":"کاهش مصرف سوخت فسیلی و استفاده از انرژی‌های پاک و کاشت درخت.","keys":["سوخت","انرژی پاک","درخت"],"explain":"کاهش مصرف سوخت فسیلی و استفاده از انرژی‌های پاک و کاشت درخت.","tags":["عادی"]},{"id":"d9-geo-3","type":"desc","grade":"9","subject":"geo","chapter":"فصل ۳: جهان","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"قاره‌های جهان را نام ببرید.","answer":"آسیا، آفریقا، اروپا، آمریکای شمالی، آمریکای جنوبی، اقیانوسیه و قطب جنوب.","keys":["آسیا","آفریقا","اروپا"],"explain":"آسیا، آفریقا، اروپا، آمریکای شمالی، آمریکای جنوبی، اقیانوسیه و قطب جنوب.","tags":["عادی"]},{"id":"d9-geo-4","type":"desc","grade":"9","subject":"geo","chapter":"فصل ۱: زمین","chapterKey":"1","skill":"تشریحی","difficulty":"متوسط","q":"فرق کانون و رومرکز زلزله چیست؟","answer":"کانون نقطهٔ درون زمین است و رومرکز نقطهٔ بالای آن روی سطح زمین.","keys":["کانون","رومرکز","سطح"],"explain":"کانون نقطهٔ درون زمین است و رومرکز نقطهٔ بالای آن روی سطح زمین.","tags":["نمونه دولتی"]},{"id":"d9-geo-5","type":"desc","grade":"9","subject":"geo","chapter":"فصل ۲: انرژی","chapterKey":"2","skill":"تشریحی","difficulty":"متوسط","q":"سه مزیت انرژی خورشیدی را بنویسید.","answer":"پاک، تجدیدپذیر و بدون سوخت؛ آلودگی کمی دارد.","keys":["پاک","تجدیدپذیر","آلودگی"],"explain":"پاک، تجدیدپذیر و بدون سوخت؛ آلودگی کمی دارد.","tags":["نمونه دولتی"]},{"id":"d9-geo-6","type":"desc","grade":"9","subject":"geo","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"چرا ایران با وجود کمبود آب باید روش‌های آبیاری را تغییر دهد؟","answer":"چون آبیاری سنتی هدر رفت آب زیادی دارد و روش‌های نوین (قطره‌ای) مصرف را کم می‌کند.","keys":["هدر","قطره","مصرف"],"explain":"چون آبیاری سنتی هدر رفت آب زیادی دارد و روش‌های نوین (قطره‌ای) مصرف را کم می‌کند.","tags":["سمپاد"]},{"id":"d9-geo-7","type":"desc","grade":"9","subject":"geo","chapter":"استدلال","chapterKey":"0","skill":"تشریحی","difficulty":"سخت","q":"اگر مقیاس نقشه‌ای ۱:۲۰۰٬۰۰۰ باشد و فاصلهٔ دو شهر روی آن ۷ سانتی‌متر، فاصلهٔ واقعی چقدر است؟","answer":"۷ × ۲۰۰٬۰۰۰ = ۱٬۴۰۰٬۰۰۰ سانتی‌متر = ۱۴ کیلومتر.","keys":["۱۴","کیلومتر","مقیاس"],"explain":"۷ × ۲۰۰٬۰۰۰ = ۱٬۴۰۰٬۰۰۰ سانتی‌متر = ۱۴ کیلومتر.","tags":["سمپاد"]},{"id":"d9-geo-8","type":"desc","grade":"9","subject":"geo","chapter":"فصل ۳: جهان","chapterKey":"3","skill":"تشریحی","difficulty":"متوسط","q":"چند کشور عضو اوپک را نام ببرید.","answer":"ایران، عربستان، عراق، کویت و ونزوئلا (از بنیان‌گذاران).","keys":["ایران","عراق","کویت"],"explain":"ایران، عربستان، عراق، کویت و ونزوئلا (از بنیان‌گذاران).","tags":["خرداد"]}];
