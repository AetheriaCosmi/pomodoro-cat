const isElectron = !!window.api;
if (!isElectron) document.body.classList.add('web-mode');

function notify(title, body) {
  if (isElectron) return window.api.notify(title, body);
  if (!('Notification' in window)) return;
  const fire = () => new Notification(title, { body, icon: 'icons/icon-192.png' });
  if (Notification.permission === 'granted') fire();
  else if (Notification.permission !== 'denied') Notification.requestPermission().then((p) => p === 'granted' && fire());
}

const DEFAULTS = { work: 25, break: 5 };

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem('pomodoro-cat:settings') || 'null');
    if (s && Number.isFinite(s.work) && Number.isFinite(s.break)) return s;
  } catch {}
  return { ...DEFAULTS };
}
function saveSettings(s) {
  localStorage.setItem('pomodoro-cat:settings', JSON.stringify(s));
}

let settings = loadSettings();

const timeEl = document.getElementById('time');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const modeLabel = document.getElementById('modeLabel');
const card = document.querySelector('.card');
const cat = document.getElementById('cat');
const zzz = document.getElementById('zzz');
const countEl = document.getElementById('count');
const progressCircle = document.getElementById('progressCircle');
const pinBtn = document.getElementById('pinBtn');
const minBtn = document.getElementById('minBtn');
const closeBtn = document.getElementById('closeBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsPanel = document.getElementById('settingsPanel');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const workInput = document.getElementById('workInput');
const breakInput = document.getElementById('breakInput');

const CIRCUMFERENCE = 2 * Math.PI * 45;

let mode = 'work';
let remaining = settings.work * 60;
let running = false;
let intervalId = null;
let completed = 0;
let pinned = false;

function fmt(s) {
  const m = Math.floor(s / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
}

function totalForMode() {
  return (mode === 'work' ? settings.work : settings.break) * 60;
}

function render() {
  timeEl.textContent = fmt(remaining);
  const ratio = remaining / totalForMode();
  progressCircle.style.strokeDashoffset = CIRCUMFERENCE * (1 - ratio);

  const resting = mode !== 'work';
  card.classList.toggle('resting', resting);
  document.body.classList.toggle('resting', resting);
  modeLabel.textContent = resting ? '休息一下' : '专注时间';
  cat.classList.toggle('sleeping', resting);
  zzz.classList.toggle('hidden', !resting);
  progressCircle.setAttribute('stroke', resting ? '#7aa9d6' : '#ff6b8a');
  if (resting) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#7aa9d6');
  } else {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#ff6b8a');
  }

  startBtn.textContent = running ? '暂停' : '开始';
}

function tick() {
  remaining -= 1;
  if (remaining <= 0) {
    clearInterval(intervalId);
    intervalId = null;
    running = false;

    if (mode === 'work') {
      completed += 1;
      countEl.textContent = completed;
      celebrate();
      notify('番茄完成啦 🍅', '小猫咪要休息一下了~');
      mode = 'break';
      remaining = settings.break * 60;
    } else {
      notify('休息结束 ☀️', '小猫咪精神满满，继续加油！');
      mode = 'work';
      remaining = settings.work * 60;
    }
  }
  render();
}

function celebrate() {
  cat.classList.add('celebrate');
  setTimeout(() => cat.classList.remove('celebrate'), 2000);
}

function toggleStart() {
  if (running) {
    clearInterval(intervalId);
    intervalId = null;
    running = false;
  } else {
    running = true;
    intervalId = setInterval(tick, 1000);
  }
  render();
}

function reset() {
  clearInterval(intervalId);
  intervalId = null;
  running = false;
  mode = 'work';
  remaining = settings.work * 60;
  render();
}

startBtn.addEventListener('click', toggleStart);
resetBtn.addEventListener('click', reset);

pinBtn.addEventListener('click', () => {
  pinned = !pinned;
  pinBtn.classList.toggle('active', pinned);
  window.api?.togglePin(pinned);
});
minBtn.addEventListener('click', () => window.api?.minimize());
closeBtn.addEventListener('click', () => window.api?.close());

// ----- 设置面板 -----
function openSettings() {
  workInput.value = settings.work;
  breakInput.value = settings.break;
  settingsPanel.classList.remove('hidden');
}
function closeSettings() {
  settingsPanel.classList.add('hidden');
}

settingsBtn.addEventListener('click', () => {
  if (settingsPanel.classList.contains('hidden')) openSettings();
  else closeSettings();
});
closeSettingsBtn.addEventListener('click', closeSettings);

function clampInput(input, min, max) {
  let v = parseInt(input.value, 10);
  if (!Number.isFinite(v)) v = min;
  v = Math.max(min, Math.min(max, v));
  input.value = v;
  return v;
}

document.querySelectorAll('.step-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const which = btn.dataset.step;
    const delta = parseInt(btn.dataset.delta, 10);
    const input = which === 'work' ? workInput : breakInput;
    const max = which === 'work' ? 120 : 60;
    input.value = parseInt(input.value, 10) + delta;
    clampInput(input, 1, max);
  });
});

document.querySelectorAll('.preset').forEach((btn) => {
  btn.addEventListener('click', () => {
    workInput.value = btn.dataset.work;
    breakInput.value = btn.dataset.break;
  });
});

workInput.addEventListener('change', () => clampInput(workInput, 1, 120));
breakInput.addEventListener('change', () => clampInput(breakInput, 1, 60));

saveSettingsBtn.addEventListener('click', () => {
  const work = clampInput(workInput, 1, 120);
  const brk = clampInput(breakInput, 1, 60);
  settings = { work, break: brk };
  saveSettings(settings);

  // 应用新设置：暂停并重置到当前模式的新时长
  clearInterval(intervalId);
  intervalId = null;
  running = false;
  remaining = totalForMode();
  closeSettings();
  render();
});

render();
