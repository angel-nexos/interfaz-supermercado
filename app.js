'use strict';
/* =====================================================================
   UTILIDADES
   ===================================================================== */
const $ = (id) => document.getElementById(id);
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cent = (n) => Math.round(n * 100);
const fmt = (cts) => (cts / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const L = (cts) => 'L. ' + fmt(cts);
const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const r2 = (n) => Math.round(n * 100) / 100;
const byId = (id) => PRODUCTOS.find((p) => p.id === id);
const byCode = (k) => PRODUCTOS.find((p) => p.codigo && p.codigo === k);
const UNI = { lb: 'lb', unid: '', bolsa: 'bolsa' };
const fq = (q, u) => (u === 'lb' ? String(r2(q)) : String(Math.round(q)));
const fqu = (q, u) => (fq(q, u) + (UNI[u] ? ' ' + UNI[u] : '')).trim();
const ICON_X = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 4l12 12M16 4L4 16"/></svg>';
const ICON_TRASH = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.5h13M8 5.5V3.8h4v1.7M5.5 5.5l.7 10.2a1.5 1.5 0 0 0 1.5 1.3h4.6a1.5 1.5 0 0 0 1.5-1.3l.7-10.2M8.4 9v4.6M11.6 9v4.6"/></svg>';

function rollNumber(el, to, format) {
  const from = el._v ?? 0; el._v = to;
  cancelAnimationFrame(el._r);
  if (REDUCE || from === to) { el.textContent = format(to); return; }
  const t0 = performance.now(), d = 320;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
    el.textContent = format(k < 1 ? Math.round(from + (to - from) * e) : to);
    if (k < 1) el._r = requestAnimationFrame(step);
  };
  el._r = requestAnimationFrame(step);
}
function toast(texto, tipo = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + tipo; t.textContent = texto;
  $('toasts').appendChild(t);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 220); }, 2400);
}
function enLetras(cts) {
  const U = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE', 'VEINTE', 'VEINTIÚN', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
  const D = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const C = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
  const conv = (n) => {
    if (n < 30) return U[n];
    if (n < 100) return D[Math.floor(n / 10)] + (n % 10 ? ' Y ' + U[n % 10] : '');
    if (n === 100) return 'CIEN';
    if (n < 1000) return (C[Math.floor(n / 100)] + ' ' + conv(n % 100)).trim();
    if (n < 1e6) { const k = Math.floor(n / 1000); return ((k === 1 ? '' : conv(k) + ' ') + 'MIL ' + conv(n % 1000)).trim(); }
    const k = Math.floor(n / 1e6);
    return ((k === 1 ? 'UN MILLÓN' : conv(k) + ' MILLONES') + ' ' + conv(n % 1e6)).trim();
  };
  const e = Math.floor(cts / 100);
  return `${e === 0 ? 'CERO' : conv(e)} ${e === 1 ? 'LEMPIRA' : 'LEMPIRAS'} CON ${String(cts % 100).padStart(2, '0')}/100`;
}

/* =====================================================================
   ESTADO Y PERSISTENCIA (localStorage; si no está disponible, funciona en memoria)
   ===================================================================== */
const KEY = 'nexosPOS_v2';
let datos = (() => {
  let d = { stock: {}, ventas: [], correlativo: CONFIG.rangoDesde, inicio: new Date().toISOString() };
  try { d = { ...d, ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { /* sin almacenamiento */ }
  PRODUCTOS.forEach((p) => { if (Number.isFinite(d.stock?.[p.id])) p.stock = d.stock[p.id]; });
  return d;
})();
function guardar() {
  PRODUCTOS.forEach((p) => { datos.stock[p.id] = p.stock; });
  try { localStorage.setItem(KEY, JSON.stringify(datos)); } catch (e) { /* ignorar */ }
}
const cart = []; // { id, qty } en orden de escaneo

function calc() {
  const items = cart.map(({ id, qty }) => {
    const p = byId(id), precio = cent(p.precio);
    return { id, nombre: p.nombre, codigo: p.codigo, exento: p.exento, unidad: p.unidad, qty, precio, importe: Math.round(precio * qty) };
  });
  const sum = (a) => a.reduce((s, i) => s + i.importe, 0);
  const exento = sum(items.filter((i) => i.exento));
  let gravado = sum(items.filter((i) => !i.exento)), isv;
  if (CONFIG.preciosIncluyenISV) { isv = gravado - Math.round(gravado / (1 + CONFIG.tasaISV)); gravado -= isv; }
  else isv = Math.round(gravado * CONFIG.tasaISV);
  return { items, exento, gravado, isv, subtotal: exento + gravado, total: exento + gravado + isv };
}

/* =====================================================================
   OVERLAYS (modales, drawer): apertura/cierre animados, foco y Escape
   ===================================================================== */
const stack = [];
const focusScan = () => { if (!stack.length) $('scan').focus({ preventScroll: true }); };
function openOv(id) {
  const el = $(id);
  if (el.dataset.open === 'true') return;
  el.inert = false; el.dataset.open = 'true'; stack.push(id);
  if (id === 'ovDrawer') el.querySelector('.drawer').classList.add('play');
  setTimeout(() => (el.querySelector('[data-autofocus]') || el.querySelector('button,input'))?.focus({ preventScroll: true }), 40);
}
function closeOv(id) {
  const el = $(id);
  if (el.dataset.open !== 'true') return;
  el.dataset.open = 'false'; el.inert = true;
  const i = stack.indexOf(id); if (i > -1) stack.splice(i, 1);
  if (id === 'ovDrawer') setTimeout(() => el.querySelector('.drawer').classList.remove('play'), 400);
  if (stack.length) { const t = $(stack[stack.length - 1]); (t.querySelector('[data-autofocus]') || t.querySelector('button,input'))?.focus(); }
  else focusScan();
}
function confirmar(titulo, texto, ok = 'Aceptar', peligro = false) {
  return new Promise((res) => {
    $('cfTitle').textContent = titulo; $('cfText').textContent = texto;
    const y = $('cfYes'); y.textContent = ok; y.className = 'btn ' + (peligro ? 'b-dng' : 'b-pri');
    const fin = (v) => { $('cfYes').onclick = $('cfNo').onclick = null; closeOv('ovConfirm'); res(v); };
    $('cfYes').onclick = () => fin(true); $('cfNo').onclick = () => fin(false);
    openOv('ovConfirm');
  });
}

/* =====================================================================
   CARRITO (filas con identidad: entran y salen con animación)
   ===================================================================== */
const rows = new Map();
function filaNueva(p) {
  const row = document.createElement('div');
  row.className = 'row'; row.dataset.id = p.id;
  const thumb = p.imagen ? `<img src="${esc(p.imagen)}" alt="" onerror="this.remove()">` : '';
  row.innerHTML = `<div class="row-in">
    <div class="c-n"></div>
    <div class="c-prod"><div class="thumb">${p.icono}${thumb}</div><div class="pn"><div class="pname" title="${esc(p.nombre)}">${esc(p.nombre)}</div><div class="psub"></div></div></div>
    <div class="c-qty"><div class="stepper"><button type="button" data-a="menos" aria-label="Restar">−</button><input inputmode="decimal" aria-label="Cantidad de ${esc(p.nombre)}"><button type="button" data-a="mas" aria-label="Sumar">+</button></div></div>
    <div class="c-unit"></div><div class="c-sub"></div>
    <div class="c-del"><button type="button" class="del" data-a="quitar" aria-label="Quitar ${esc(p.nombre)}">${ICON_TRASH}</button></div></div>`;
  return row;
}
function render(flashId) {
  const v = calc();
  // quitar filas que ya no están
  rows.forEach((row, id) => {
    if (!cart.some((l) => l.id === id)) { row.classList.add('out'); rows.delete(id); setTimeout(() => row.remove(), 260); }
  });
  v.items.forEach((it, idx) => {
    const p = byId(it.id);
    let row = rows.get(it.id), nuevo = false;
    if (!row) { row = filaNueva(p); rows.set(it.id, row); $('list').appendChild(row); nuevo = true; }
    row.querySelector('.c-n').textContent = idx + 1;
    row.querySelector('.psub').innerHTML = `<span class="pu">L. ${fmt(it.precio)}${UNI[p.unidad] ? ' / ' + UNI[p.unidad] : ''}</span>${p.codigo ? esc(p.codigo) : esc(p.categoria)}${p.exento ? '<span class="tag">EXENTO</span>' : ''}`;
    const inp = row.querySelector('input');
    if (document.activeElement !== inp) inp.value = fq(it.qty, p.unidad);
    row.querySelector('[data-a=menos]').disabled = false;
    row.querySelector('[data-a=mas]').disabled = it.qty >= p.stock;
    row.querySelector('.c-unit').textContent = fmt(it.precio);
    row.querySelector('.c-sub').textContent = fmt(it.importe);
    if (flashId === it.id) {
      row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash');
      requestAnimationFrame(() => row.scrollIntoView({ block: 'nearest', behavior: REDUCE ? 'auto' : 'smooth' }));
    }
  });
  const hay = cart.length > 0, prev = !$('btnCobrar').disabled;
  $('empty').classList.toggle('hide', hay);
  $('btnCobrar').disabled = !hay; $('btnAnular').disabled = !hay;
  if (hay && !prev) { const b = $('btnCobrar'); b.classList.remove('ready'); void b.offsetWidth; b.classList.add('ready'); }
  $('nArt').textContent = cart.length; $('tArt').textContent = cart.length;
  rollNumber($('tTotalN'), v.total, fmt);
  rollNumber($('tSub'), v.subtotal, L); rollNumber($('tIsv'), v.isv, L);
  requestAnimationFrame(ajustarTotal); setTimeout(ajustarTotal, 360);
  $('dCount').textContent = `${cart.length} en la venta`;
  refrescarDrawer(); marcarScroll();
}
function ajustarTotal() {
  const el = $('tTotal'); el.style.fontSize = '';
  let fs = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth + 1 && fs > 18) { fs -= 2; el.style.fontSize = fs + 'px'; }
}
function marcarScroll() {
  const l = $('list'), w = $('listWrap');
  w.dataset.top = l.scrollTop > 4 ? '1' : '0';
  w.dataset.bot = l.scrollHeight - l.scrollTop - l.clientHeight > 4 ? '1' : '0';
}
function agregar(p, qty = 1) {
  const line = cart.find((l) => l.id === p.id), actual = line ? line.qty : 0, disp = r2(p.stock - actual);
  if (disp <= 0) { toast(`Sin existencias: ${p.nombre}`, 'err'); return false; }
  const q = Math.min(qty, disp);
  if (q < qty) toast(`Solo quedan ${fqu(p.stock, p.unidad)} de ${p.nombre}`, 'warn');
  if (line) line.qty = r2(line.qty + q); else cart.push({ id: p.id, qty: r2(q) });
  render(p.id);
  return true;
}
function fijarCantidad(id, q) {
  const p = byId(id), i = cart.findIndex((l) => l.id === id);
  if (i < 0) return;
  q = r2(Number(q));
  if (!(q > 0.001)) { cart.splice(i, 1); render(); return; }
  if (p.unidad !== 'lb') q = Math.round(q);
  if (q > p.stock) { toast(`Solo hay ${fqu(p.stock, p.unidad)} de ${p.nombre}`, 'warn'); q = p.stock; }
  cart[i].qty = q; render(id);
}
$('list').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const id = Number(b.closest('.row').dataset.id), p = byId(id), l = cart.find((x) => x.id === id);
  if (b.dataset.a === 'quitar') fijarCantidad(id, 0);
  else fijarCantidad(id, l.qty + (b.dataset.a === 'mas' ? 1 : -1) * p.paso);
  focusScan();
});
$('list').addEventListener('change', (e) => {
  if (e.target.matches('input')) fijarCantidad(Number(e.target.closest('.row').dataset.id), String(e.target.value).replace(',', '.'));
});
$('list').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.target.blur(); focusScan(); } });
$('list').addEventListener('scroll', marcarScroll, { passive: true });
$('btnAnular').onclick = async () => {
  if (cart.length && await confirmar('Anular venta', 'Se quitarán todos los artículos de la venta actual.', 'Anular venta', true)) { cart.length = 0; render(); }
};

/* =====================================================================
   ESCÁNER: código de barras exacto o búsqueda por nombre con sugerencias
   ===================================================================== */
let sugg = [], hl = 0;
function buscar(q) {
  const n = norm(q.trim()); if (n.length < 2) return [];
  const sol = PRODUCTOS.filter((p) => norm(p.nombre).includes(n) || (p.codigo && p.codigo.includes(n)));
  return sol.sort((a, b) => (norm(b.nombre).startsWith(n) ? 1 : 0) - (norm(a.nombre).startsWith(n) ? 1 : 0)).slice(0, 6);
}
function pintarSugg() {
  const box = $('sugg');
  sugg = buscar($('scan').value);
  box.innerHTML = sugg.map((p, i) => `<div class="sg ${i === hl ? 'on' : ''}" role="option" data-id="${p.id}"><span class="i">${p.icono}</span><div style="min-width:0"><b>${esc(p.nombre)}</b><small>${p.codigo || 'Manual · ' + (UNI[p.unidad] || 'unidad')}</small></div><span class="p">${L(cent(p.precio))}</span></div>`).join('');
  const open = sugg.length > 0;
  box.classList.toggle('open', open); $('scan').setAttribute('aria-expanded', open);
}
const cerrarSugg = () => { sugg = []; hl = 0; $('sugg').classList.remove('open'); $('scan').setAttribute('aria-expanded', 'false'); };
function feedback(ok) {
  const b = $('scanBox'); b.classList.remove('ok', 'err'); void b.offsetWidth; b.classList.add(ok ? 'ok' : 'err');
}
function procesarEscaneo(texto) {
  const q = texto.trim(); if (!q) return;
  let p = byCode(q);
  if (!p && sugg.length) p = sugg[hl] || sugg[0];
  if (!p) { feedback(false); toast(`Código no encontrado: ${q}`, 'err'); return; }
  const ok = agregar(p, 1);
  feedback(ok); $('scan').value = ''; cerrarSugg();
}
$('scan').addEventListener('input', () => { hl = 0; pintarSugg(); });
$('scan').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); procesarEscaneo($('scan').value); }
  else if (e.key === 'ArrowDown' && sugg.length) { e.preventDefault(); hl = (hl + 1) % sugg.length; pintarSugg(); }
  else if (e.key === 'ArrowUp' && sugg.length) { e.preventDefault(); hl = (hl - 1 + sugg.length) % sugg.length; pintarSugg(); }
  else if (e.key === 'Escape' && ($('scan').value || sugg.length)) { e.stopPropagation(); $('scan').value = ''; cerrarSugg(); }
});
$('sugg').addEventListener('mousedown', (e) => {
  const s = e.target.closest('.sg'); if (!s) return;
  e.preventDefault(); const p = byId(Number(s.dataset.id)); feedback(agregar(p, 1)); $('scan').value = ''; cerrarSugg();
});
$('scan').addEventListener('blur', () => {
  setTimeout(() => { cerrarSugg(); const a = document.activeElement; if (!stack.length && (!a || a === document.body)) $('scan').focus({ preventScroll: true }); }, 120);
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.sale-tools')) $('codesPop').classList.remove('open');
  if (!stack.length && !e.target.closest('input,button,textarea')) focusScan();
});
function setPlaceholder() {
  $('scan').placeholder = innerWidth < 640 ? 'ESCANEAR CÓDIGO O NOMBRE...' : 'ESCANEAR CÓDIGO DE BARRAS O INGRESAR CÓDIGO...';
}
addEventListener('resize', () => { setPlaceholder(); ajustarTotal(); });

// Códigos de prueba (solo para la demo)
const demo = PRODUCTOS.filter((p) => p.tipo === 'codigo');
$('emptyChips').innerHTML = [12, 1, 15].map((id) => { const p = byId(id); return `<button class="btn chip" data-code="${p.codigo}">${p.icono} ${esc(p.nombre)} <code>${p.codigo}</code></button>`; }).join('');
$('codesPop').innerHTML = '<h4>Toque un código para simular el escaneo</h4>' + demo.map((p) => `<div class="sg" data-code="${p.codigo}"><span class="i">${p.icono}</span><div style="min-width:0"><b>${esc(p.nombre)}</b><small>${p.codigo}</small></div><span class="p">${L(cent(p.precio))}</span></div>`).join('');
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-code]'); if (!t) return;
  const p = byCode(t.dataset.code); if (p) { feedback(agregar(p, 1)); }
  if (t.closest('#codesPop')) { /* mantener abierto para varios escaneos */ } else focusScan();
});
$('btnCodes').onclick = (e) => { e.stopPropagation(); $('codesPop').classList.toggle('open'); };

/* =====================================================================
   DRAWER: PRODUCTOS MANUALES / SIN CÓDIGO
   ===================================================================== */
const MANUALES = PRODUCTOS.filter((p) => p.tipo === 'manual');
const dq = {}; MANUALES.forEach((p) => { dq[p.id] = 1; });
function cardHTML(p, i) {
  return `<article class="pcard" data-id="${p.id}" style="--i:${i}">
    <div class="pimg ${p.imagen ? '' : 'fb'}"><span class="badge u">por ${UNI[p.unidad] || 'unidad'}</span>${p.exento ? '<span class="badge e">Exento</span>' : ''}
      <span class="fbk">${p.icono}</span>${p.imagen ? `<img src="${esc(p.imagen)}" alt="${esc(p.nombre)}" loading="lazy" decoding="async">` : ''}</div>
    <div class="pc-b">
      <div class="pc-n">${esc(p.nombre)}</div>
      <div class="pc-p">${L(cent(p.precio))} <small>/ ${UNI[p.unidad] || 'unidad'}</small></div>
      <div class="pc-s"></div>
      <div class="stepper"><button type="button" data-a="dm" aria-label="Menos">−</button><input inputmode="decimal" value="1" aria-label="Cantidad de ${esc(p.nombre)}"><button type="button" data-a="dp" aria-label="Más">+</button></div>
      <button class="add" type="button" data-a="add">Agregar</button>
    </div></article>`;
}
$('dgrid').innerHTML = MANUALES.map(cardHTML).join('') + '<div class="d-empty" hidden>No hay productos con ese nombre.</div>';
$('dgrid').querySelectorAll('.pimg').forEach((box) => {
  const img = box.querySelector('img'); if (!img) return;
  const ok = () => box.classList.add('ld'), bad = () => box.classList.add('fb');
  if (img.complete && img.naturalWidth) ok(); else if (img.complete) bad();
  img.addEventListener('load', ok); img.addEventListener('error', bad);
});
function refrescarDrawer() {
  MANUALES.forEach((p) => {
    const card = $('dgrid').querySelector(`[data-id="${p.id}"]`); if (!card) return;
    const en = cart.find((l) => l.id === p.id)?.qty || 0, disp = r2(p.stock - en);
    const s = card.querySelector('.pc-s');
    s.textContent = disp <= 0 ? 'Agotado' : `Stock: ${fqu(disp, p.unidad)}${en ? ' · ' + fq(en, p.unidad) + ' en venta' : ''}`;
    s.classList.toggle('low', disp <= 10);
    const add = card.querySelector('.add');
    if (!add.classList.contains('done')) { add.disabled = disp <= 0; add.textContent = disp <= 0 ? 'Agotado' : 'Agregar'; }
    if (dq[p.id] > disp && disp > 0) { dq[p.id] = Math.min(dq[p.id], disp); card.querySelector('input').value = fq(dq[p.id], p.unidad); }
  });
}
$('dgrid').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const card = b.closest('.pcard'), p = byId(Number(card.dataset.id)), inp = card.querySelector('input');
  if (b.dataset.a === 'dp') dq[p.id] = r2(Math.min(p.stock, (Number(dq[p.id]) || 0) + p.paso));
  else if (b.dataset.a === 'dm') dq[p.id] = r2(Math.max(p.paso, (Number(dq[p.id]) || 0) - p.paso));
  else if (b.dataset.a === 'add') {
    const q = Number(String(inp.value).replace(',', '.')) || 0;
    if (q <= 0) { inp.classList.add('bad'); setTimeout(() => inp.classList.remove('bad'), 400); return; }
    if (agregar(p, p.unidad === 'lb' ? r2(q) : Math.round(q))) {
      b.classList.add('done'); b.textContent = '✓ Agregado';
      setTimeout(() => { b.classList.remove('done'); refrescarDrawer(); }, 800);
    }
    return;
  }
  inp.value = fq(dq[p.id], p.unidad);
});
$('dgrid').addEventListener('change', (e) => {
  if (!e.target.matches('input')) return;
  const p = byId(Number(e.target.closest('.pcard').dataset.id)); let q = Number(String(e.target.value).replace(',', '.')) || p.paso;
  dq[p.id] = p.unidad === 'lb' ? r2(Math.max(p.paso, q)) : Math.max(1, Math.round(q)); e.target.value = fq(dq[p.id], p.unidad);
});
$('dSearch').addEventListener('input', (e) => {
  const n = norm(e.target.value); let vis = 0;
  $('dgrid').querySelectorAll('.pcard').forEach((c2) => { const ok = norm(byId(Number(c2.dataset.id)).nombre).includes(n); c2.hidden = !ok; if (ok) vis++; });
  $('dgrid').querySelector('.d-empty').hidden = vis > 0;
});
const abrirManuales = () => { if (!stack.length) { $('dSearch').value = ''; $('dSearch').dispatchEvent(new Event('input')); openOv('ovDrawer'); } };
$('btnManual').onclick = abrirManuales;

/* =====================================================================
   COBRO: efectivo (billetes + cambio) o tarjeta
   ===================================================================== */
const BILLETES = [500, 200, 100, 50, 20, 10, 5, 1];
let pago = { metodo: 'efectivo', recibido: 0, counts: {}, tc: 'Débito', busy: false, total: 0 };
$('bills').innerHTML = BILLETES.map((b) => `<button class="bill" type="button" data-b="${b}">L. ${b}<em hidden></em></button>`).join('')
  + '<button class="bill ex" type="button" data-b="ex">Monto exacto</button><button class="bill clr" type="button" data-b="clr">Borrar</button>';
function metodo(t) {
  pago.metodo = t; $('seg').dataset.t = t;
  $('seg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  $('paneEfectivo').classList.toggle('on', t === 'efectivo'); $('paneTarjeta').classList.toggle('on', t === 'tarjeta');
  actualizarCobro();
  if (t === 'efectivo') $('recibido').focus();
}
function desglose(cts) {
  const den = [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5], out = [];
  for (const d of den) { const n = Math.floor(cts / d); if (n) { out.push(`${n} × ${d >= 100 ? 'L. ' + d / 100 : d + '¢'}`); cts -= n * d; } }
  return out.join(' · ');
}
function actualizarCobro() {
  const dif = pago.recibido - pago.total;
  $('recibido').value = pago.recibido ? (pago.recibido / 100).toFixed(2).replace(/\.00$/, '') : $('recibido').value && document.activeElement === $('recibido') ? $('recibido').value : '';
  $('changeL').textContent = dif < 0 ? 'Falta' : 'Cambio';
  rollNumber($('changeN'), Math.abs(dif), L);
  $('change').className = 'change ' + (pago.recibido === 0 ? '' : dif < 0 ? 'short' : 'ok');
  $('desg').textContent = dif > 0 ? 'Entregar: ' + desglose(dif) : '';
  $('bills').querySelectorAll('.bill[data-b]').forEach((b) => {
    const n = pago.counts[b.dataset.b], em = b.querySelector('em'); if (!em) return;
    em.hidden = !n; if (n) em.textContent = '×' + n;
  });
  const ef = pago.metodo === 'efectivo';
  $('btnConfirmar').textContent = ef ? 'Confirmar cobro  ↵' : 'Cobrar con tarjeta  ↵';
  $('btnConfirmar').disabled = pago.busy || (ef && dif < 0);
}
function abrirCobro() {
  if (!cart.length || stack.length) return;
  if (datos.correlativo > CONFIG.rangoHasta) { toast('Rango de facturación agotado', 'err'); return; }
  pago = { metodo: 'efectivo', recibido: 0, counts: {}, tc: 'Débito', busy: false, total: calc().total };
  $('cobroTotal').textContent = L(pago.total);
  ['recibido', 'cliNombre', 'cliRtn', 'ult4'].forEach((id) => { $(id).value = ''; $(id).classList.remove('bad'); });
  $('foldCliente').classList.remove('open'); $('payState').classList.remove('on');
  $('changeN')._v = 0; $('seg').dataset.t = 'efectivo';
  document.querySelectorAll('[data-tc]').forEach((b) => b.classList.toggle('on', b.dataset.tc === 'Débito'));
  metodo('efectivo'); openOv('ovCobro');
}
$('seg').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b && !pago.busy) metodo(b.dataset.t); });
$('bills').addEventListener('click', (e) => {
  const b = e.target.closest('[data-b]'); if (!b) return;
  const k = b.dataset.b;
  if (k === 'clr') { pago.recibido = 0; pago.counts = {}; $('recibido').value = ''; }
  else if (k === 'ex') { pago.recibido = pago.total; pago.counts = {}; }
  else { pago.recibido += Number(k) * 100; pago.counts[k] = (pago.counts[k] || 0) + 1; }
  actualizarCobro();
  const em = b.querySelector('em'); if (em) { em.classList.remove('pop1'); void em.offsetWidth; em.classList.add('pop1'); }
});
$('recibido').addEventListener('input', (e) => {
  pago.recibido = cent(parseFloat(String(e.target.value).replace(',', '.')) || 0); pago.counts = {};
  const tmp = e.target.value; actualizarCobro(); e.target.value = tmp;
});
document.querySelectorAll('[data-tc]').forEach((b) => b.addEventListener('click', () => {
  pago.tc = b.dataset.tc; document.querySelectorAll('[data-tc]').forEach((x) => x.classList.toggle('on', x === b));
}));
$('btnCliente').onclick = () => { const f = $('foldCliente'); f.classList.toggle('open'); if (f.classList.contains('open')) setTimeout(() => $('cliNombre').focus(), 120); };
$('btnConfirmar').onclick = () => cobrar();
$('ovCobro').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('input') && !$('btnConfirmar').disabled) { e.preventDefault(); cobrar(); }
});

function payState(tipo, texto, sub = '') {
  const el = $('payState');
  el.innerHTML = tipo === 'spin' ? `<div class="spin"></div><b>${texto}</b><small>${sub}</small>`
    : `<div class="okc"><svg viewBox="0 0 34 34" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18l7 7 13-14"/></svg></div><b>${texto}</b><small>${sub}</small>`;
  el.classList.add('on');
}
async function cobrar() {
  if (pago.busy) return;
  const rtn = $('cliRtn').value.trim();
  if (rtn && !/^\d{14}$/.test(rtn)) {
    $('foldCliente').classList.add('open'); const i = $('cliRtn'); i.classList.remove('bad'); void i.offsetWidth; i.classList.add('bad');
    toast('El RTN debe tener 14 dígitos', 'err'); return;
  }
  let extra = {};
  if (pago.metodo === 'efectivo') {
    if (pago.recibido < pago.total) return;
  } else {
    pago.busy = true; actualizarCobro();
    payState('spin', 'Esperando la terminal…', 'Pase o inserte la tarjeta');
    await new Promise((r) => setTimeout(r, REDUCE ? 50 : 1500));
    const auth = String(Math.floor(100000 + Math.random() * 900000));
    payState('ok', 'Pago aprobado', 'Autorización ' + auth);
    await new Promise((r) => setTimeout(r, REDUCE ? 50 : 750));
    extra = { tarjetaTipo: pago.tc, ultimos4: $('ult4').value.replace(/\D/g, ''), autorizacion: auth };
  }
  completarVenta(extra, rtn);
}
function completarVenta(extra, rtn) {
  const v = calc(), ef = pago.metodo === 'efectivo';
  const venta = {
    ...v, numero: CONFIG.prefijo + String(datos.correlativo).padStart(8, '0'), fecha: new Date().toISOString(), cajero: CONFIG.cajero,
    cliente: $('cliNombre').value.trim() || 'Consumidor Final', rtnCliente: rtn, metodo: pago.metodo,
    recibido: ef ? pago.recibido : v.total, cambio: ef ? pago.recibido - v.total : 0, ...extra,
  };
  v.items.forEach((i) => { const p = byId(i.id); p.stock = r2(p.stock - i.qty); }); // descuenta inventario
  datos.ventas.push(venta); datos.correlativo++; guardar();
  closeOv('ovCobro'); cart.length = 0; render();
  setTimeout(() => { $('payState').classList.remove('on'); mostrarTicket(venta); }, 160);
}

/* =====================================================================
   TICKET SAR (factura térmica)
   ===================================================================== */
const tr = (a, b, cl = '') => `<div class="t-row ${cl}"><span>${a}</span><span>${b}</span></div>`;
function ticketHTML(v) {
  const num = (n) => CONFIG.prefijo + String(n).padStart(8, '0');
  const lineas = v.items.map((i) => `<div>${esc(i.nombre)}${i.exento ? ' (E)' : ''}</div>` +
    tr(`&nbsp;&nbsp;${fq(i.qty, i.unidad)}${UNI[i.unidad] ? ' ' + UNI[i.unidad] : ''} x ${fmt(i.precio)}`, L(i.importe))).join('');
  const pagoTxt = v.metodo === 'efectivo' ? tr('Efectivo recibido', L(v.recibido)) + tr('CAMBIO', L(v.cambio), 't-big')
    : tr(`Tarjeta ${v.tarjetaTipo || ''}${v.ultimos4 ? ' ****' + v.ultimos4 : ''}`, L(v.total)) + `<div>Autorización: ${v.autorizacion || '—'}</div>`;
  return `<div class="t-demo">DEMOSTRACIÓN · SIN VALIDEZ FISCAL</div>
  <div class="t-c"><div class="t-big">${CONFIG.nombreComercial}</div>${esc(CONFIG.razonSocial)}<br>RTN: ${CONFIG.rtn}<br>${esc(CONFIG.direccion)}<br>Tel: ${CONFIG.telefono}<br>${CONFIG.correo}</div>
  <div class="t-hr"></div>
  <div class="t-bb">FACTURA ${v.numero}</div>CAI: ${CONFIG.cai}<br>Fecha: ${new Date(v.fecha).toLocaleString('es-HN')}<br>Cajero: ${esc(v.cajero)} · ${CONFIG.caja}<br>Cliente: ${esc(v.cliente)}<br>RTN cliente: ${v.rtnCliente || '—'}
  <div class="t-hr"></div>${lineas}<div class="t-hr"></div>
  ${tr('Descuentos y rebajas', L(0))}${tr('Importe exonerado', L(0))}${tr('Importe exento', L(v.exento))}${tr('Importe gravado 15%', L(v.gravado))}${tr('Importe gravado 18%', L(0))}
  ${tr('Subtotal', L(v.subtotal))}${tr('ISV 15%', L(v.isv))}${tr('ISV 18%', L(0))}${tr('TOTAL', L(v.total), 't-big')}
  <div>SON: ${enLetras(v.total)}</div><div class="t-hr"></div>${pagoTxt}<div class="t-hr"></div>
  Rango autorizado:<br>${num(CONFIG.rangoDesde)} al<br>${num(CONFIG.rangoHasta)}<br>Fecha límite de emisión: ${CONFIG.fechaLimite}<br>
  N° O/C exenta: —<br>N° constancia de registro exonerado: —<br>N° registro SAG: —
  <div class="t-c"><br>Original: Cliente · Copia: Emisor<br>¡La factura es beneficio de todos, exíjala!<br>Gracias por su compra</div>`;
}
function mostrarTicket(v) {
  const p = $('paper'); p.innerHTML = ticketHTML(v);
  p.classList.remove('pin'); void p.offsetWidth; p.classList.add('pin');
  $('ovTicket').querySelector('.tk-b').scrollTop = 0;
  openOv('ovTicket');
}
function imprimir(tipo) {
  document.body.dataset.print = tipo; window.print();
}
addEventListener('afterprint', () => { delete document.body.dataset.print; });
$('btnImprimir').onclick = () => imprimir('ticket');
$('btnNueva').onclick = () => closeOv('ovTicket');

/* =====================================================================
   CIERRE DE CAJA
   ===================================================================== */
function resumen() {
  const vs = datos.ventas, s = (a, k) => a.reduce((t, x) => t + x[k], 0);
  const ef = vs.filter((x) => x.metodo === 'efectivo'), tj = vs.filter((x) => x.metodo === 'tarjeta');
  return { n: vs.length, total: s(vs, 'total'), isv: s(vs, 'isv'), exento: s(vs, 'exento'), gravado: s(vs, 'gravado'),
    ne: ef.length, ef: s(ef, 'total'), nt: tj.length, tj: s(tj, 'total') };
}
function abrirCierre() {
  if (stack.length) return;
  const r = resumen(), pe = r.total ? (r.ef / r.total) * 100 : 0;
  $('cierreBody').innerHTML = `
    <div class="c-meta">Cajero: <b style="color:var(--s900)">${esc(CONFIG.cajero)}</b> · ${CONFIG.caja} · Turno desde ${new Date(datos.inicio).toLocaleString('es-HN')}</div>
    <div class="kpis"><div class="kpi dark"><span>Ventas totales</span><strong id="kTot">L. 0.00</strong></div>
      <div class="kpi"><span>Transacciones</span><strong id="kN">0</strong></div>
      <div class="kpi"><span>Ticket promedio</span><strong>${L(r.n ? Math.round(r.total / r.n) : 0)}</strong></div></div>
    <div><div class="split" role="img" aria-label="Efectivo y tarjeta"><i class="c1" data-w="${pe}"></i><i class="c2" data-w="${r.total ? 100 - pe : 0}"></i></div></div>
    <div class="legend"><div class="lg"><i style="background:var(--em)"></i><div><small>💵 Efectivo · ${r.ne} venta${r.ne === 1 ? '' : 's'}</small><b>${L(r.ef)}</b></div></div>
      <div class="lg"><i style="background:#3b82f6"></i><div><small>💳 Tarjeta · ${r.nt} venta${r.nt === 1 ? '' : 's'}</small><b>${L(r.tj)}</b></div></div></div>
    <div class="fisc"><span>Exento: <b>${L(r.exento)}</b></span><span>Gravado: <b>${L(r.gravado)}</b></span><span>ISV 15%: <b>${L(r.isv)}</b></span></div>
    <div class="sales">${datos.ventas.length ? datos.ventas.slice().reverse().map((x, i) => `<button class="sl" data-v="${datos.ventas.length - 1 - i}"><b>${x.numero}</b><span class="h">${new Date(x.fecha).toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit' })}</span><span class="m ${x.metodo === 'efectivo' ? 'e' : 't'}">${x.metodo === 'efectivo' ? 'Efectivo' : 'Tarjeta'}</span><span class="r">${L(x.total)}</span></button>`).join('') : '<div class="none">Aún no hay ventas en este turno.</div>'}</div>`;
  $('btnCerrarTurno').disabled = r.n === 0;
  openOv('ovCierre');
  $('kTot')._v = 0; $('kN')._v = 0;
  setTimeout(() => {
    rollNumber($('kTot'), r.total, L); rollNumber($('kN'), r.n, String);
    document.querySelectorAll('#cierreBody .split i').forEach((i) => { i.style.width = i.dataset.w + '%'; });
  }, 120);
}
$('cierreBody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  closeOv('ovCierre'); setTimeout(() => mostrarTicket(datos.ventas[Number(b.dataset.v)]), 180);
});
$('btnCierre').onclick = abrirCierre;
$('btnPrintCierre').onclick = () => imprimir('cierre');
$('btnCerrarTurno').onclick = async () => {
  const r = resumen();
  if (!await confirmar('Cerrar turno', `${r.n} ventas por ${L(r.total)}. Se reiniciará el acumulado del turno (el inventario se conserva).`, 'Cerrar turno', true)) return;
  datos.ventas = []; datos.inicio = new Date().toISOString(); guardar(); closeOv('ovCierre'); toast('Turno cerrado. Caja lista.');
};
$('btnReset').onclick = async () => {
  if (!await confirmar('Reiniciar demo', 'Se borran las ventas y se restaura el inventario inicial.', 'Reiniciar', true)) return;
  try { localStorage.removeItem(KEY); } catch (e) { /* ignorar */ }
  location.reload();
};

/* =====================================================================
   ATAJOS, RELOJ E INICIO
   ===================================================================== */
document.addEventListener('click', (e) => { const x = e.target.closest('[data-close]'); if (x) closeOv(x.dataset.close); });
$('ovCobro').addEventListener('click', (e) => { if (e.target === $('ovCobro') && !pago.busy) closeOv('ovCobro'); });
['ovDrawer', 'ovTicket', 'ovCierre'].forEach((id) => $(id).addEventListener('click', (e) => { if (e.target === $(id)) closeOv(id); }));
document.addEventListener('keydown', (e) => {
  if (e.key === 'F2') { e.preventDefault(); abrirCobro(); }
  else if (e.key === 'F3') { e.preventDefault(); abrirManuales(); }
  else if (e.key === 'F4') { e.preventDefault(); if (!stack.length) $('scan').focus(); }
  else if (e.key === 'Escape') {
    if ($('codesPop').classList.contains('open')) { $('codesPop').classList.remove('open'); return; }
    if (stack.length && !(stack.at(-1) === 'ovCobro' && pago.busy)) { e.preventDefault(); closeOv(stack.at(-1)); }
  } else if (e.key === 'Tab' && stack.length) {
    const f = [...$(stack.at(-1)).querySelectorAll('button:not(:disabled),input:not(:disabled)')].filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
$('btnCobrar').onclick = abrirCobro;

function reloj() {
  const a = new Date();
  $('hora').textContent = a.toLocaleTimeString('es-HN');
  $('fecha').textContent = a.toLocaleDateString('es-HN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
$('cajeroNombre').textContent = CONFIG.cajero;
$('avatar').textContent = CONFIG.cajero.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
$('cajaInfo').textContent = CONFIG.caja + ' · Tegucigalpa';
setPlaceholder(); reloj(); setInterval(reloj, 1000);
render(); marcarScroll();
$('scan').focus();
