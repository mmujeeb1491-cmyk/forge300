/* FORGE 300 — UI primitives: escaping, toasts, modal sheets, rings, charts, icons, validation, downloads */
'use strict';

const U = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];
  const r1 = v => Math.round(v * 10) / 10;
  const n0 = v => v == null || isNaN(v) ? '—' : Math.round(v).toLocaleString('en-US');
  const n1 = v => v == null || isNaN(v) ? '—' : (Math.round(v * 10) / 10).toFixed(1);
  const sign = v => v == null || isNaN(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(Math.round(v * 10) / 10).toFixed(1);

  /* ---------- toast ---------- */
  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'ok');
    el.innerHTML = (kind === 'badge' ? '<span style="font-size:20px">🏅</span>' : kind === 'err' ? '<span class="red">●</span>' : '<span class="lime">●</span>') + '<div>' + msg + '</div>';
    $('#toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, kind === 'badge' ? 4200 : 2600);
  }

  /* ---------- modal sheet ---------- */
  let onCloseCb = null;
  function modal(title, body, opts = {}) {
    const m = $('#modal');
    m.innerHTML = '<div class="overlay" data-close="1"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><div class="sheet-h"><h3>' + esc(title) + '</h3><button class="btn icon ghost" data-close="1" aria-label="Close">✕</button></div><div class="stack">' + body + '</div></div></div>';
    onCloseCb = opts.onClose || null;
    m.querySelector('.overlay').addEventListener('click', e => { if (e.target.dataset.close) close(); });
    const first = m.querySelector('[autofocus]'); if (first && !('ontouchstart' in window)) setTimeout(() => first.focus(), 60);
    if (opts.onMount) opts.onMount(m.querySelector('.sheet'));
    return m.querySelector('.sheet');
  }
  function close() { (typeof Motion !== 'undefined' ? Motion.closeOverlay($('#modal')) : ($('#modal').innerHTML = '')); if (onCloseCb) { const f = onCloseCb; onCloseCb = null; f(); } }
  function confirmBox(title, text, okLabel, danger) {
    return new Promise(res => {
      const sh = modal(title, '<p class="muted" style="margin:0">' + text + '</p><div class="btns" style="justify-content:flex-end"><button class="btn" data-c="0">Cancel</button><button class="btn ' + (danger ? 'danger' : 'pri') + '" data-c="1">' + esc(okLabel || 'OK') + '</button></div>', { onClose: () => res(false) });
      sh.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { onCloseCb = null; (typeof Motion !== 'undefined' ? Motion.closeOverlay($('#modal')) : ($('#modal').innerHTML = '')); res(b.dataset.c === '1'); });
    });
  }

  /* ---------- ring ---------- */
  function ring(pct, size, stroke, color, center, label) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct || 0));
    const over = pct > 1.05;
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px"><svg width="' + size + '" height="' + size + '"><circle class="trk" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke-width="' + stroke + '"/>' +
      '<circle class="val" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (over ? 'var(--amber)' : color) + '" stroke-width="' + stroke + '" stroke-dasharray="' + c + '" stroke-dashoffset="' + c + '" data-off="' + (c * (1 - p)) + '"/></svg>' +
      '<div class="ctr">' + (center || '') + (label ? '<small>' + label + '</small>' : '') + '</div></div>';
  }
  function animateRings(root) { requestAnimationFrame(() => requestAnimationFrame(() => $$('.ring .val', root).forEach(el => { el.style.strokeDashoffset = el.dataset.off; }))); }
  const bar = (pct, cls) => '<div class="bar ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, (pct || 0) * 100)) + '%"></i></div>';

  /* ---------- line chart (SVG) ---------- */
  // series: [{ pts:[{x:'YYYY-MM-DD', y}], color, width, dots, dash, area }], opts: { h, target, yfmt }
  function lineChart(series, opts = {}) {
    const W = 640, H = opts.h || 220, pl = 40, pr = 12, pt = 12, pb = 26;
    const all = series.flatMap(s => s.pts).filter(p => p.y != null && !isNaN(p.y));
    if (all.length < 1) return '<div class="empty"><b>No data yet</b>' + (opts.empty || 'Log entries to see your chart.') + '</div>';
    const xs = all.map(p => C.parse(p.x).getTime());
    let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= 86400000 * 3; x1 += 86400000 * 3; }
    let ys = all.map(p => p.y); if (opts.target != null) ys.push(opts.target);
    let y0 = Math.min(...ys), y1 = Math.max(...ys); const padY = Math.max((y1 - y0) * 0.12, opts.minPad || 0.5); y0 -= padY; y1 += padY;
    const X = t => pl + (t - x0) / (x1 - x0) * (W - pl - pr), Y = v => pt + (1 - (v - y0) / (y1 - y0)) * (H - pt - pb);
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = y0 + (y1 - y0) * i / 4, y = Y(v); g += '<line class="gl" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (pl - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + (opts.yfmt ? opts.yfmt(v) : (Math.round(v * 10) / 10)) + '</text>'; }
    const nT = 4; for (let i = 0; i <= nT; i++) { const t = x0 + (x1 - x0) * i / nT; const d = new Date(t); g += '<text x="' + X(t) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? 'start' : i === nT ? 'end' : 'middle') + '">' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '</text>'; }
    if (opts.target != null) g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(opts.target) + '" y2="' + Y(opts.target) + '" stroke="var(--teal)" stroke-dasharray="5 5" stroke-width="1.5"/><text x="' + (W - pr) + '" y="' + (Y(opts.target) - 5) + '" text-anchor="end" style="fill:var(--teal)">' + (opts.targetLabel || 'target') + '</text>';
    for (const s of series) {
      const pts = s.pts.filter(p => p.y != null && !isNaN(p.y));
      if (!pts.length) continue;
      const d = pts.map((p, i) => (i ? 'L' : 'M') + X(C.parse(p.x).getTime()).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
      if (s.area && pts.length > 1) g += '<path d="' + d + ' L' + X(C.parse(pts[pts.length - 1].x).getTime()) + ' ' + (H - pb) + ' L' + X(C.parse(pts[0].x).getTime()) + ' ' + (H - pb) + ' Z" fill="' + s.color + '" opacity=".08"/>';
      if (!s.dotsOnly && pts.length > 1) g += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="' + (s.width || 2.5) + '" stroke-linejoin="round" stroke-linecap="round"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : '') + '/>';
      if (s.dots || s.dotsOnly || pts.length === 1) for (const p of pts) g += '<circle cx="' + X(C.parse(p.x).getTime()) + '" cy="' + Y(p.y) + '" r="' + (s.r || 3) + '" fill="' + s.color + '" opacity="' + (s.op || 1) + '"/>';
      if (opts.tips !== false && pts.length <= 500) for (const p of pts) g += '<circle class="hit" cx="' + X(C.parse(p.x).getTime()).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="10" fill="transparent" data-tip="' + esc((s.name ? s.name + ' · ' : '') + C.fmt(p.x, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + (opts.tipFmt ? opts.tipFmt(p.y, p) : (Math.round(p.y * 10) / 10) + (opts.unit || ''))) + '" data-col="' + s.color + '"/>';
    }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="height:' + (opts.ch || H) + 'px">' + g + '</svg>';
  }
  /* ---------- bar chart ---------- */
  // bars: [{label, v, color?}], opts: {target, h, fmt}
  function barChart(bars, opts = {}) {
    const W = 640, H = opts.h || 180, pl = 40, pr = 10, pt = 12, pb = 24;
    if (!bars.length || bars.every(b => !b.v)) return '<div class="empty"><b>No data yet</b>' + (opts.empty || '') + '</div>';
    const mx = Math.max(...bars.map(b => b.v || 0), opts.target || 0) * 1.1 || 1;
    const bw = (W - pl - pr) / bars.length; let g = '';
    for (let i = 0; i <= 3; i++) { const v = mx * i / 3, y = pt + (1 - v / mx) * (H - pt - pb); g += '<line class="gl" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (pl - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + (opts.fmt ? opts.fmt(v) : Math.round(v)) + '</text>'; }
    bars.forEach((b, i) => {
      const h = (b.v || 0) / mx * (H - pt - pb), x = pl + i * bw + bw * 0.18, w = bw * 0.64, y = H - pb - h;
      g += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + Math.max(0, h) + '" rx="' + Math.min(6, w / 3) + '" fill="' + (b.color || 'var(--lime)') + '" opacity="' + (b.v ? 1 : .2) + '"/><rect x="' + (pl + i * bw) + '" y="' + pt + '" width="' + bw + '" height="' + (H - pt - pb) + '" fill="transparent" data-tip="' + esc((b.tip || b.label) + ' · ' + (b.v ? (opts.fmt ? opts.fmt(b.v) : Math.round(b.v).toLocaleString()) + (opts.unit || '') : 'not logged')) + '"/>';
      if (bars.length <= 14) g += '<text x="' + (x + w / 2) + '" y="' + (H - 7) + '" text-anchor="middle">' + esc(b.label) + '</text>';
    });
    if (opts.target) { const y = pt + (1 - opts.target / mx) * (H - pt - pb); g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="var(--teal)" stroke-dasharray="5 5" stroke-width="1.5"/>'; }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="height:' + (opts.ch || H) + 'px">' + g + '</svg>';
  }

  /* ---------- icons ---------- */
  const I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    food: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8a2 2 0 0 0 2 2v8M7 3v5M11 3v5M17 21V3c-2 0-4 2-4 6v4h4"/></svg>',
    train: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
    body: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 8 4h8l4 16zM9 9h6M12 9l1.5-3"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
    cardio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-7 4 14 3-7h4"/></svg>',
    supps: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="m9.5 9.5 5 5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 5.6a5 5 0 0 0-7.6.6L12 7.6l-1.2-1.4a5 5 0 0 0-7.6 6.4L12 21l8.8-8.4a5 5 0 0 0 0-7z"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/></svg>',
    cog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1A2 2 0 1 1 4.3 17l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1A2 2 0 1 1 7 4.3l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1A2 2 0 1 1 19.7 7l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
    watch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6l.6-3h4.8l.6 3M9 18l.6 3h4.8l.6-3M12 10v2l1.5 1"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>'
  };

  /* ---------- validation ---------- */
  // returns number or throws with friendly message; empty allowed if opt.optional
  function num(v, label, min, max, opt = {}) {
    if (v === '' || v == null) { if (opt.optional) return null; throw new Error(label + ' is required.'); }
    const n = Number(String(v).replace(',', '.'));
    if (!isFinite(n)) throw new Error(label + ' must be a number.');
    if (n < min || n > max) throw new Error(label + ' must be between ' + min + ' and ' + max + '.');
    return n;
  }
  function formVals(root) { const o = {}; $$('[name]', root).forEach(el => { o[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); }); return o; }

  /* ---------- downloads ---------- */
  function download(name, text, type) {
    const blob = text instanceof Blob ? text : new Blob([text], { type: type || 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function csv(rows) {
    if (!rows.length) return '';
    const cols = [...rows.reduce((s, r) => { Object.keys(r).forEach(k => s.add(k)); return s; }, new Set())];
    const q = v => { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '﻿' + cols.join(',') + '\n' + rows.map(r => cols.map(c => q(r[c])).join(',')).join('\n');
  }

  /* ---------- images ---------- */
  function compressImage(file, maxDim, quality) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const sc = Math.min(1, (maxDim || 1280) / Math.max(img.width, img.height));
        const cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        cv.toBlob(b => { URL.revokeObjectURL(url); b ? res(b) : rej(new Error('Could not process image')); }, 'image/jpeg', quality || 0.82);
      };
      img.onerror = () => rej(new Error('Could not read image'));
      img.src = url;
    });
  }

  /* ---------- chart tooltips (tap/click a point or bar) ---------- */
  let tipEl = null;
  function hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { hideTip(); return; }
    hideTip(); const r = t.getBoundingClientRect();
    tipEl = document.createElement('div'); tipEl.className = 'charttip'; tipEl.textContent = t.dataset.tip; document.body.appendChild(tipEl);
    const w = tipEl.offsetWidth; let x = r.left + r.width / 2 - w / 2; x = Math.max(8, Math.min(innerWidth - w - 8, x));
    tipEl.style.left = x + 'px'; tipEl.style.top = (r.top + window.scrollY - tipEl.offsetHeight - 8) + 'px';
  }, true);
  window.addEventListener('scroll', hideTip, { passive: true });
  return { esc, $, $$, r1, n0, n1, sign, toast, modal, close, confirmBox, ring, animateRings, bar, lineChart, barChart, I, num, formVals, download, csv, compressImage };
})();
