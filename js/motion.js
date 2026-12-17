/* FORGE 300 — motion layer (no libraries).
   - Page transitions only when the section/tab/date changes (data refreshes do not re-animate the page).
   - Rings, bars and numbers animate from their previous on-screen value to the new one (or from zero on a new page).
   - Celebrations: workout complete, PR sparkle, badge medal, milestone confetti (significant milestones only).
   - Everything is skipped when the OS "Reduce Motion" setting is on. Only display elements are touched — never inputs or data. */
'use strict';

const Motion = (() => {
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const reduced = () => mq.matches;
  const ease = t => 1 - Math.pow(1 - t, 3); // easeOutCubic
  const NUM_SEL = '.kpi .v, .ring .ctr b, .mv, .daybig, .score-pill, [data-count]';
  const NUM_RE = /-?\d[\d,]*(\.\d+)?/;

  /* ---------- snapshot of what is on screen before a re-render ---------- */
  function firstNumNode(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) if (NUM_RE.test(n.nodeValue)) return n;
    return null;
  }
  const parseNum = s => { const m = s.match(NUM_RE); return m ? parseFloat(m[0].replace(/,/g, '')) : null; };
  function snapshot(root) {
    const s = { rings: [], bars: [], nums: [], checks: new Set(), sets: new Set(), exDone: new Set() };
    root.querySelectorAll('.ring .val').forEach(el => s.rings.push(parseFloat(el.dataset.off)));
    root.querySelectorAll('.bar i').forEach(el => s.bars.push(el.style.width));
    root.querySelectorAll(NUM_SEL).forEach(el => { const n = firstNumNode(el); s.nums.push(n ? parseNum(n.nodeValue) : null); });
    root.querySelectorAll('.check.done[data-go]').forEach(el => s.checks.add(el.dataset.go));
    root.querySelectorAll('.setok.on').forEach(el => s.sets.add(el.dataset.ei + ':' + el.dataset.si));
    root.querySelectorAll('.exc.donecard[data-ei]').forEach(el => s.exDone.add(el.dataset.ei));
    return s;
  }

  /* ---------- apply after render ---------- */
  function apply(root, snap, fresh) {
    if (reduced()) { settle(root); return; }
    const page = root.firstElementChild;
    if (fresh && page) {
      page.classList.add('page-enter');
      [...page.children].slice(0, 14).forEach((c, i) => c.style.setProperty('--i', i));
    }
    rings(root, fresh ? null : snap.rings);
    bars(root, fresh ? null : snap.bars);
    counts(root, fresh ? null : snap.nums);
    if (!fresh) newlyDone(root, snap);
  }
  function settle(root) { root.querySelectorAll('.ring .val').forEach(el => { el.style.transition = 'none'; el.style.strokeDashoffset = el.dataset.off; }); }
  function rings(root, prev) {
    const els = [...root.querySelectorAll('.ring .val')];
    els.forEach((el, i) => {
      const c = parseFloat(el.getAttribute('stroke-dasharray')), to = parseFloat(el.dataset.off);
      const from = prev && prev[i] != null && !isNaN(prev[i]) ? prev[i] : c;
      el.style.transition = 'none'; el.style.strokeDashoffset = from;
      if (Math.abs(from - to) < 0.5) return;
      el.getBoundingClientRect();
      requestAnimationFrame(() => { el.style.transition = ''; el.style.transitionDelay = prev ? '0s' : (Math.min(i, 6) * 60) + 'ms'; el.style.strokeDashoffset = to; });
    });
  }
  function bars(root, prev) {
    root.querySelectorAll('.bar i').forEach((el, i) => {
      const to = el.style.width, from = prev && prev[i] != null ? prev[i] : '0%';
      if (from === to) return;
      el.style.transition = 'none'; el.style.width = from; el.getBoundingClientRect();
      requestAnimationFrame(() => { el.style.transition = ''; el.style.transitionDelay = prev ? '0s' : (120 + Math.min(i, 8) * 40) + 'ms'; el.style.width = to; });
    });
    root.querySelectorAll('[data-anim-width]').forEach(el => {
      const to = el.style.width; if (prev) return;
      el.style.transition = 'none'; el.style.width = '0px'; el.getBoundingClientRect();
      requestAnimationFrame(() => { el.style.transition = 'width 1.2s cubic-bezier(.2,.8,.2,1) .2s'; el.style.width = to; });
    });
  }
  function counts(root, prev) {
    const jobs = [];
    root.querySelectorAll(NUM_SEL).forEach((el, i) => {
      const node = firstNumNode(el); if (!node) return;
      const text = node.nodeValue, m = text.match(NUM_RE); if (!m) return;
      const to = parseFloat(m[0].replace(/,/g, '')); if (!isFinite(to)) return;
      const from = prev ? prev[i] : 0;
      if (from == null || !isFinite(from) || from === to) return;
      if (prev && Math.abs(to - from) < 0.05) return;
      const dec = m[1] ? m[1].length - 1 : 0, comma = m[0].includes(','), pre = text.slice(0, m.index), post = text.slice(m.index + m[0].length);
      const fmt = v => { const s = dec ? v.toFixed(dec) : String(Math.round(v)); return comma ? Number(s).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s; };
      jobs.push({ node, from, to, fmt, pre, post, final: text });
    });
    if (!jobs.length) return;
    const dur = prev ? 520 : 850, t0 = performance.now();
    jobs.forEach(j => { j.node.nodeValue = j.pre + j.fmt(j.from) + j.post; });
    const tick = now => {
      const t = Math.min(1, (now - t0) / dur), k = ease(t);
      for (const j of jobs) { if (!j.node.isConnected) continue; j.node.nodeValue = t >= 1 ? j.final : j.pre + j.fmt(j.from + (j.to - j.from) * k) + j.post; }
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function newlyDone(root, snap) {
    root.querySelectorAll('.check.done[data-go]').forEach(el => { if (!snap.checks.has(el.dataset.go)) el.classList.add('just'); });
    root.querySelectorAll('.setok.on').forEach(el => { if (!snap.sets.has(el.dataset.ei + ':' + el.dataset.si)) { el.classList.add('just'); const row = [...el.parentElement.children]; const idx = row.indexOf(el); for (let k = idx - 3; k <= idx; k++) row[k] && row[k].classList && row[k].classList.add('flash'); } });
    root.querySelectorAll('.exc.donecard[data-ei]').forEach(el => { if (!snap.exDone.has(el.dataset.ei)) el.classList.add('just'); });
  }

  /* ---------- modal exit ---------- */
  function closeOverlay(container) {
    const ov = container.firstElementChild;
    if (!ov || reduced()) { container.innerHTML = ''; return; }
    const ghost = document.getElementById('modal-out') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'modal-out' }));
    ghost.appendChild(ov); container.innerHTML = '';
    ov.classList.add('closing'); ov.style.pointerEvents = 'none';
    setTimeout(() => ov.remove(), 220);
  }

  /* ---------- confetti (canvas, ~2 s, pointer-events none) ---------- */
  function confetti(opts = {}) {
    if (reduced()) return null;
    const cv = document.createElement('canvas'); cv.className = 'confetti';
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; document.body.appendChild(cv);
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const cols = ['#c8f53c', '#3ee6c1', '#ffb547', '#eef2ef', '#a98bff'];
    const n = opts.count || 110, ox = opts.x != null ? opts.x : W / 2, oy = opts.y != null ? opts.y : H * 0.32;
    const ps = Array.from({ length: n }, () => { const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * (opts.spread || 1.25), v = 5 + Math.random() * 8;
      return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 4 + Math.random() * 5, h: 7 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * .35, c: cols[(Math.random() * cols.length) | 0], o: 1 }; });
    const t0 = performance.now(), life = opts.life || 2100;
    const frame = now => {
      const t = now - t0; ctx.clearRect(0, 0, W, H);
      for (const p of ps) { p.vy += 0.22; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.o = Math.max(0, 1 - Math.max(0, t - life * 0.6) / (life * 0.4));
        ctx.save(); ctx.globalAlpha = p.o; ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7))); ctx.restore(); }
      if (t < life) requestAnimationFrame(frame); else cv.remove();
    };
    requestAnimationFrame(frame);
    return cv;
  }
  function sparkle(x, y) { return confetti({ x, y, count: 22, spread: 2, life: 900 }); }

  /* ---------- celebration cards (non-blocking, tap to dismiss) ---------- */
  function card(html, kind, ms) {
    const el = document.createElement('div'); el.className = 'celebrate ' + (kind || ''); el.innerHTML = html;
    el.addEventListener('click', () => dismiss());
    document.body.appendChild(el);
    let gone = false; const dismiss = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 300); };
    setTimeout(dismiss, ms || 3200); return el;
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SIGNIFICANT = ['day30', 'day60', 'day90', 'day100', 'day120', 'day150', 'day180', 'day210', 'day240', 'day270', 'day300', 'pct10', 'strength50', 'streak60', 'protein100', 'lost5', 'lost10', 'lost20', 'lost30', 'waist10', 'streak30', 'workouts50', 'workouts100', 'workouts200', 'swim1k'];
  function badges(list) {
    if (!list.length) return;
    const big = list.some(b => SIGNIFICANT.includes(b.id));
    card(`<div class="medal"><span>${esc(list[0].icon)}</span><i></i></div><div><div class="ct">${list.length > 1 ? list.length + ' badges unlocked' : 'Badge unlocked'}</div><div class="cn">${esc(list.map(b => b.name).join(' · '))}</div><div class="cd">${esc(list.length === 1 ? list[0].desc : 'Consistency pays.')}</div></div>`, 'badge', big ? 4200 : 3200);
    if (big) setTimeout(() => confetti(), 250);
  }
  function workoutDone(info) {
    card(`<svg class="tick" viewBox="0 0 52 52"><circle cx="26" cy="26" r="23"/><path d="M15 27l7 7 15-16"/></svg><div><div class="ct">Workout complete</div><div class="cn">${esc(info.name)}</div><div class="cd">${esc(info.detail)}</div></div>`, 'done', 3000);
    if (info.prs) setTimeout(() => sparkle(innerWidth / 2, 70), 350);
  }
  function milestone(day) {
    card(`<div class="medal"><span>D${day}</span><i></i></div><div><div class="ct">Milestone reached</div><div class="cn">Day ${day} of 300</div><div class="cd">${day === 300 ? 'You finished what you started.' : 'Keep stacking days.'}</div></div>`, 'badge', 4200);
    setTimeout(() => confetti(), 250);
  }

  return { reduced, snapshot, apply, closeOverlay, confetti, sparkle, badges, workoutDone, milestone, SIGNIFICANT };
})();
