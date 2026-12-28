// mission targets, in order
var MISSIONS = [10, 25, 50, 100, 250, 500, 1000];

var count = 0;
var step = 1;
var totalTaps = 0;
var peak = 0;
var doneMissions = {};   // so each mission celebrates only once
var soundOn = true;
var celebrating = false;

var countEl = document.getElementById('count');
var display = document.getElementById('display');
var plusBtn = document.getElementById('plusBtn');
var minusBtn = document.getElementById('minusBtn');
var resetBtn = document.getElementById('resetBtn');
var soundBtn = document.getElementById('soundBtn');
var milestoneEl = document.getElementById('milestone');
var missionLabel = document.getElementById('missionLabel');
var ladderEl = document.getElementById('ladder');
var ring = document.getElementById('ringProg');
var overlay = document.getElementById('overlay');
var popupText = document.getElementById('popupText');
var continueBtn = document.getElementById('continueBtn');
var statProgress = document.getElementById('statProgress');
var statTaps = document.getElementById('statTaps');
var statPeak = document.getElementById('statPeak');

var CIRC = 2 * Math.PI * 90;
ring.style.strokeDasharray = CIRC;
var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function fmt(n) { return n.toLocaleString('en-US'); }

// ---- sound (small beeps with Web Audio, no audio file needed) ----
var audioCtx = null;
function beep(freq, delay, duration, volume, type) {
  if (!soundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { return; }
  var osc = audioCtx.createOscillator();
  var gain = audioCtx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  var t = audioCtx.currentTime + (delay || 0);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume || 0.06, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}
function missionSound() {
  // little fanfare when a mission is done: C5 E5 G5 C6
  beep(523.25, 0,    0.16, 0.1,  'triangle');
  beep(659.25, 0.13, 0.16, 0.1,  'triangle');
  beep(783.99, 0.26, 0.16, 0.1,  'triangle');
  beep(1046.5, 0.39, 0.4,  0.12, 'triangle');
}

// ---- mission chips ----
var rungs = MISSIONS.map(function (target) {
  var el = document.createElement('span');
  el.className = 'rung';
  el.textContent = fmt(target);
  ladderEl.appendChild(el);
  return el;
});

function currentMission() {
  for (var i = 0; i < MISSIONS.length; i++) {
    if (count < MISSIONS[i]) {
      return { index: i, target: MISSIONS[i], prev: i === 0 ? 0 : MISSIONS[i - 1] };
    }
  }
  return null; // all missions done
}

function render() {
  countEl.textContent = fmt(count);
  var mission = currentMission();
  var frac;
  if (mission === null) {
    frac = 1;
    ring.style.strokeDashoffset = 0;
    milestoneEl.innerHTML = 'All missions done. You passed <b>' + fmt(MISSIONS[MISSIONS.length - 1]) + '</b>.';
    missionLabel.innerHTML = 'All missions <strong>complete</strong>';
  } else {
    frac = (count - mission.prev) / (mission.target - mission.prev);
    ring.style.strokeDashoffset = CIRC * (1 - frac);
    milestoneEl.innerHTML = 'Mission: reach <b>' + fmt(mission.target) + '</b> &mdash; <b>' + fmt(mission.target - count) + '</b> to go.';
    missionLabel.innerHTML = 'Mission <strong>' + (mission.index + 1) + '</strong> of ' + MISSIONS.length;
  }
  rungs.forEach(function (el, i) {
    el.classList.toggle('done', count >= MISSIONS[i]);
    el.classList.toggle('current', mission !== null && mission.index === i);
  });
  statProgress.textContent = Math.round(frac * 100) + '%';
  statTaps.textContent = fmt(totalTaps);
  statPeak.textContent = fmt(peak);
  minusBtn.disabled = count === 0;
  resetBtn.disabled = count === 0;
  // shrink the number a bit when it gets long
  var len = String(count).length;
  countEl.style.fontSize = len >= 5 ? '56px' : len === 4 ? '76px' : '';
}

// ---- small effects ----
function pop() {
  if (reducedMotion) return;
  countEl.classList.remove('pop');
  void countEl.offsetWidth; // restart the animation
  countEl.classList.add('pop');
}
function floater(text, x, y, cls) {
  if (reducedMotion) return;
  var el = document.createElement('span');
  el.className = 'floater' + (cls ? ' ' + cls : '');
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  display.appendChild(el);
  setTimeout(function () { el.remove(); }, 850);
}
function confetti() {
  if (reducedMotion) return;
  var colors = ['#15803d', '#22c55e', '#f59e0b', '#fbbf24'];
  for (var i = 0; i < 60; i++) {
    var p = document.createElement('span');
    p.className = 'confetti';
    var size = 6 + Math.random() * 6;
    p.style.left = Math.random() * 100 + 'vw';
    p.style.width = size + 'px';
    p.style.height = (size * 0.5) + 'px';
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--spin', (360 + Math.random() * 540) + 'deg');
    p.style.animationDuration = (2 + Math.random() * 1.5) + 's';
    p.style.animationDelay = (Math.random() * 0.4) + 's';
    document.body.appendChild(p);
    (function (el) { setTimeout(function () { el.remove(); }, 4200); })(p);
  }
}

// ---- mission completed popup ----
function celebrate(target) {
  celebrating = true;
  stopHold();
  var idx = MISSIONS.indexOf(target);
  var next = MISSIONS[idx + 1];
  popupText.innerHTML = next
    ? 'You reached <b>' + fmt(target) + '</b>. Next mission: reach <b>' + fmt(next) + '</b>.'
    : 'You reached <b>' + fmt(target) + '</b>. That was the last mission.';
  overlay.hidden = false;
  requestAnimationFrame(function () { overlay.classList.add('show'); });
  missionSound();
  confetti();
  if (navigator.vibrate) navigator.vibrate([60, 50, 60, 50, 140]);
  setTimeout(function () { continueBtn.focus(); }, 60);
}
function closePopup() {
  overlay.classList.remove('show');
  celebrating = false;
  setTimeout(function () { overlay.hidden = true; }, 260);
  display.focus();
}
continueBtn.addEventListener('click', closePopup);
overlay.addEventListener('click', function (e) {
  if (e.target === overlay) closePopup();
});

// ---- counting ----
function increment(x, y) {
  if (celebrating) return;
  var before = count;
  count += step;
  totalTaps++;
  if (count > peak) peak = count;
  render();
  pop();
  var r = display.getBoundingClientRect();
  floater('+' + step, x != null ? x : r.width / 2, y != null ? y : r.height / 2 - 30);
  if (navigator.vibrate) navigator.vibrate(10);
  // did we just cross a mission target?
  for (var i = 0; i < MISSIONS.length; i++) {
    var target = MISSIONS[i];
    if (before < target && count >= target && !doneMissions[target]) {
      doneMissions[target] = true;
      celebrate(target);
      return;
    }
  }
  beep(740, 0, 0.07, 0.04);
}
function decrement() {
  if (celebrating || count === 0) return;
  count = Math.max(0, count - step);
  render();
  pop();
  var r = display.getBoundingClientRect();
  floater('-' + step, r.width / 2, r.height / 2 - 30, 'minus');
  beep(440, 0, 0.08, 0.035);
}
function reset() {
  if (celebrating || count === 0) return;
  count = 0;
  doneMissions = {};
  render();
  pop();
  beep(520, 0, 0.09, 0.045);
  beep(330, 0.09, 0.13, 0.045);
}

// ---- press and hold to count fast ----
var holdDelay = null, holdTimer = null, held = false;
function startHold(action) {
  stopHold();
  held = false;
  holdDelay = setTimeout(function () {
    held = true;
    action();
    holdTimer = setInterval(action, 95);
  }, 460);
}
function stopHold() {
  if (holdDelay) clearTimeout(holdDelay);
  if (holdTimer) clearInterval(holdTimer);
  holdDelay = holdTimer = null;
}
function bindHold(el, action) {
  el.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    var r = display.getBoundingClientRect();
    var x = e.clientX - r.left, y = e.clientY - r.top;
    startHold(function () { action(x, y); });
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (type) {
    el.addEventListener(type, stopHold);
  });
  el.addEventListener('click', function (e) {
    if (held) { held = false; return; } // hold already counted
    var r = display.getBoundingClientRect();
    var x = e.detail === 0 ? null : e.clientX - r.left;
    var y = e.detail === 0 ? null : e.clientY - r.top;
    action(x, y);
  });
  el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
}
bindHold(display, function (x, y) { increment(x, y); });
bindHold(plusBtn, function () { increment(); });
bindHold(minusBtn, function () { decrement(); });
resetBtn.addEventListener('click', reset);

// ---- step buttons ----
var stepButtons = document.querySelectorAll('.segmented button');
stepButtons.forEach(function (btn) {
  btn.addEventListener('click', function () {
    step = parseInt(btn.getAttribute('data-step'), 10);
    stepButtons.forEach(function (b) {
      var active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    beep(880, 0, 0.06, 0.035);
  });
});

// ---- sound on/off ----
soundBtn.addEventListener('click', function () {
  soundOn = !soundOn;
  soundBtn.classList.toggle('muted', !soundOn);
  soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
  soundBtn.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on');
  if (soundOn) beep(880, 0, 0.08, 0.045);
});

// ---- keyboard ----
document.addEventListener('keydown', function (e) {
  if (celebrating) {
    if (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      closePopup();
    }
    return;
  }
  if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === '+') {
    // if a button is focused, Space already clicks it, don't count twice
    if (e.code === 'Space' && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
    e.preventDefault();
    increment();
  } else if (e.key === 'ArrowDown' || e.key === '-') {
    e.preventDefault();
    decrement();
  } else if (e.key === 'r' || e.key === 'R') {
    reset();
  }
});

render();
