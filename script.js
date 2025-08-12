// 工具函数: 补零
const pad = (n) => String(n).padStart(2, '0');

// 获取元素
const targetInput = document.getElementById('target-date');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const countdownDisplay = document.getElementById('countdown-display');
const simpleDisplay = document.getElementById('simple-display');
const simpleValue = document.getElementById('simple-value');
const simpleUnit = document.getElementById('simple-unit');
const currentTimeEl = document.getElementById('current-time');
const targetTimeDisplay = document.getElementById('target-time-display');
const totalDurationEl = document.getElementById('total-duration');
const progressFill = document.getElementById('progress-fill');
const resetBtn = document.getElementById('reset-btn');
const shareBtn = document.getElementById('share-btn');

const radios = Array.from(document.querySelectorAll('input[name="display-mode"]'));

// 倒计时显示元素
const yearsEl = document.getElementById('years');
const monthsEl = document.getElementById('months');
const daysEl = document.getElementById('days');
const hoursEl = document.getElementById('hours');
const minutesEl = document.getElementById('minutes');
const secondsEl = document.getElementById('seconds');

// 状态
let targetTime = null; // Date 对象
let startTime = null;  // 设置目标时的起始时间，用于进度条
let timerId = null;

// 解析URL中的参数
function parseQuery() {
  const p = new URLSearchParams(location.search);
  const ts = p.get('t');
  const mode = p.get('m');
  if (ts) {
    const d = new Date(Number(ts));
    if (!isNaN(d.getTime())) {
      targetTime = d;
      targetInput.value = new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,16);
      targetTimeDisplay.textContent = formatFull(d);
      startTime = new Date();
    }
  }
  if (mode) {
    const r = radios.find(x => x.value === mode);
    if (r) r.checked = true;
    toggleDisplay();
  }
}

function updateShareURL() {
  if (!targetTime) return;
  const p = new URLSearchParams();
  p.set('t', targetTime.getTime());
  const m = radios.find(r => r.checked)?.value || 'mixed';
  p.set('m', m);
  const url = `${location.origin}${location.pathname}?${p.toString()}`;
  return url;
}

function formatFull(d) {
  const y = d.getFullYear();
  const mo = pad(d.getMonth()+1);
  const da = pad(d.getDate());
  const h = pad(d.getHours());
  const mi = pad(d.getMinutes());
  const s = pad(d.getSeconds());
  return `${y}-${mo}-${da} ${h}:${mi}:${s}`;
}

// 计算混合差异: 年月日时分秒
function diffYMDHMS(from, to) {
  // 克隆起点
  let start = new Date(from.getTime());
  let years = 0, months = 0, days = 0, hours = 0, minutes = 0, seconds = 0;

  // 年
  while (true) {
    const next = new Date(start.getTime());
    next.setFullYear(next.getFullYear() + 1);
    if ((to - next) * Math.sign(to - from) >= 0) {
      years += 1;
      start = next;
    } else break;
  }
  // 月
  while (true) {
    const next = new Date(start.getTime());
    next.setMonth(next.getMonth() + 1);
    if ((to - next) * Math.sign(to - from) >= 0) {
      months += 1;
      start = next;
    } else break;
  }
  // 日
  while (true) {
    const next = new Date(start.getTime());
    next.setDate(next.getDate() + 1);
    if ((to - next) * Math.sign(to - from) >= 0) {
      days += 1;
      start = next;
    } else break;
  }
  // 时
  while (true) {
    const next = new Date(start.getTime());
    next.setHours(next.getHours() + 1);
    if ((to - next) * Math.sign(to - from) >= 0) {
      hours += 1;
      start = next;
    } else break;
  }
  // 分
  while (true) {
    const next = new Date(start.getTime());
    next.setMinutes(next.getMinutes() + 1);
    if ((to - next) * Math.sign(to - from) >= 0) {
      minutes += 1;
      start = next;
    } else break;
  }
  // 秒
  while (true) {
    const next = new Date(start.getTime());
    next.setSeconds(next.getSeconds() + 1);
    if ((to - next) * Math.sign(to - from) >= 0) {
      seconds += 1;
      start = next;
    } else break;
  }

  return { years, months, days, hours, minutes, seconds };
}

function humanize(diff, sign) {
  const parts = [];
  const map = [
    ['年', diff.years],
    ['月', diff.months],
    ['天', diff.days],
    ['时', diff.hours],
    ['分', diff.minutes],
    ['秒', diff.seconds],
  ];
  for (const [label, v] of map) {
    if (v) parts.push(`${v}${label}`);
  }
  const body = parts.length ? parts.join(' ') : '0秒';
  return sign > 0 ? `还有 ${body}` : sign < 0 ? `已过去 ${body}` : '就是现在';
}

function setStatus(sign) {
  if (sign > 0) {
    statusDot.style.background = 'var(--warning)';
    statusDot.style.boxShadow = '0 0 10px var(--warning)';
    statusText.textContent = '距离目标还有';
  } else if (sign < 0) {
    statusDot.style.background = 'var(--success)';
    statusDot.style.boxShadow = '0 0 10px var(--success)';
    statusText.textContent = '距离目标已过去';
  } else {
    statusDot.style.background = 'var(--accent)';
    statusDot.style.boxShadow = '0 0 10px var(--accent)';
    statusText.textContent = '就是现在';
  }
}

function toggleDisplay() {
  const mode = radios.find(r => r.checked)?.value;
  if (mode === 'mixed') {
    countdownDisplay.style.display = 'grid';
    simpleDisplay.style.display = 'none';
  } else {
    countdownDisplay.style.display = 'none';
    simpleDisplay.style.display = 'grid';
  }
}

function update() {
  const now = new Date();
  currentTimeEl.textContent = formatFull(now);

  if (!targetTime) return;

  const diffMs = targetTime - now; // >0 未来, <0 过去
  const sign = Math.sign(diffMs);
  setStatus(sign);

  // 混合显示
  const refA = sign >= 0 ? now : targetTime;
  const refB = sign >= 0 ? targetTime : now;
  const mixed = diffYMDHMS(refA, refB);
  yearsEl.textContent = mixed.years;
  monthsEl.textContent = mixed.months;
  daysEl.textContent = mixed.days;
  hoursEl.textContent = mixed.hours;
  minutesEl.textContent = mixed.minutes;
  secondsEl.textContent = mixed.seconds;

  // 简单显示
  const totalSeconds = Math.abs(Math.round(diffMs / 1000));
  const totalMinutes = Math.abs(diffMs / 60000);
  const totalHours = Math.abs(diffMs / 3600000);
  const totalDays = Math.abs(diffMs / 86400000);
  const totalYears = Math.abs(diffMs / (365.2425 * 86400000));

  const mode = radios.find(r => r.checked)?.value;
  if (mode !== 'mixed') {
    let val = 0, unit = '';
    switch (mode) {
      case 'seconds': val = totalSeconds; unit = '秒'; break;
      case 'minutes': val = totalMinutes; unit = '分钟'; break;
      case 'hours': val = totalHours; unit = '小时'; break;
      case 'days': val = totalDays; unit = '天'; break;
      case 'years': val = totalYears; unit = '年'; break;
    }
    const displayVal = (mode === 'seconds') ? val.toLocaleString() : val.toFixed(6).replace(/\.0+$/,'');
    simpleValue.textContent = displayVal;
    simpleUnit.textContent = unit;
  }

  // 总时间差
  totalDurationEl.textContent = `${totalSeconds.toLocaleString()}秒`;

  // 进度条: 以设置时刻到目标时刻的完成度
  if (startTime) {
    const all = Math.abs(targetTime - startTime);
    const done = Math.max(0, Math.min(all, (sign >= 0 ? now - startTime : startTime - now)));
    const pct = all > 0 ? (done / all) * 100 : 100;
    progressFill.style.width = `${pct}%`;
  }
}

// 事件绑定
radios.forEach(r => r.addEventListener('change', () => {
  toggleDisplay();
  update();
  const url = updateShareURL();
  if (url) history.replaceState(null, '', url);
}));

// 设置目标时间
function setTargetByDate(d) {
  targetTime = d;
  targetTimeDisplay.textContent = formatFull(d);
  startTime = new Date();
  update();
  const url = updateShareURL();
  if (url) history.replaceState(null, '', url);
}

targetInput.addEventListener('change', () => {
  const val = targetInput.value; // 本地时区
  if (!val) return;
  const d = new Date(val);
  if (isNaN(d.getTime())) return;
  setTargetByDate(d);
});

// 快捷按钮
Array.from(document.querySelectorAll('.quick-btn')).forEach(btn => {
  btn.addEventListener('click', () => {
    const hours = Number(btn.dataset.hours);
    const d = new Date(Date.now() + hours * 3600000);
    targetInput.value = new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,16);
    setTargetByDate(d);
  });
});

// 重置
resetBtn.addEventListener('click', () => {
  targetTime = null;
  startTime = null;
  targetInput.value = '';
  targetTimeDisplay.textContent = '未设置';
  statusText.textContent = '请选择目标时间';
  statusDot.style.background = 'var(--warning)';
  statusDot.style.boxShadow = '0 0 10px var(--warning)';
  progressFill.style.width = '0%';
  totalDurationEl.textContent = '0秒';
  yearsEl.textContent = monthsEl.textContent = daysEl.textContent = '0';
  hoursEl.textContent = minutesEl.textContent = secondsEl.textContent = '0';
  history.replaceState(null, '', location.pathname);
});

// 分享
shareBtn.addEventListener('click', async () => {
  const url = updateShareURL();
  if (!url) return;
  try {
    await navigator.clipboard.writeText(url);
    shareBtn.textContent = '已复制链接';
    setTimeout(() => shareBtn.textContent = '分享', 1500);
  } catch {
    prompt('复制下方链接', url);
  }
});

// 定时刷新
function startTimer() {
  if (timerId) clearInterval(timerId);
  timerId = setInterval(update, 1000);
}

// 初始化
parseQuery();
startTimer();
update();