const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const TEL = '56935703360', peso = n => '$' + n.toLocaleString('es-CL');
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const hm = m => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;

/* Abre 12:30 de lunes a viernes; cada día cierra a otra hora. Minutos desde medianoche; más de 1440 es la madrugada siguiente. */
const CIERRE = [0, 1020, 1140, 1200, 1320, 1500, 0], ABRE = 750;
// shortcut: solo feriados de fecha fija; agregar los movibles si la página pasa a ser la oficial
const FERIADOS = ['1/1', '5/1', '5/21', '6/29', '7/16', '8/15', '9/18', '9/19', '10/12', '10/31', '11/1', '12/8', '12/24', '12/25', '12/31'];
function santiago(f = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(f).map(x => [x.type, x.value]));
  return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), t: (+p.hour % 24) * 60 + +p.minute, md: `${p.month}/${p.day}`, iso: `${p.year}-${p.month.padStart(2, '0')}-${p.day.padStart(2, '0')}` };
}
function estado({ d, t, md }) {
  if (t + 1440 < CIERRE[(d + 6) % 7]) return [true, `Abierto hasta la ${hm(CIERRE[(d + 6) % 7])}`];
  if (FERIADOS.includes(md)) return [false, 'Hoy hay horario de fiesta: confirma antes'];
  if (CIERRE[d] && t < ABRE) return [false, `Hoy ${DIAS[d]} abre a las 12:30`];
  if (t < CIERRE[d]) return [true, `Hoy ${DIAS[d]}, abierto hasta la${CIERRE[d] === 1500 ? '' : 's'} ${hm(CIERRE[d])}`];
  let n = 1; while (!CIERRE[(d + n) % 7]) n++;
  return [false, `Cerrado, abre el ${DIAS[(d + n) % 7]} a las 12:30`];
}
const largo = (iso, o = {}) => new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC', ...o }).format(new Date(iso + 'T12:00:00Z')).replace(',', '');
function pinta() {
  const s = santiago(), [si, t] = estado(s);
  $$('[data-hoy],[data-estado]').forEach(e => { e.textContent = t; e.classList.toggle('abierto', si); });
  $('[data-fecha]').innerHTML = `<span>Hoja del ${largo(s.iso)}</span><span>Argomedo 411, esquina Lira</span>`;
  $$('.cordel li').forEach(l => l.classList.toggle('es-hoy', +l.dataset.d === s.d));
  document.documentElement.dataset.dia = s.d;
  $('#anio-nuevo').hidden = s.iso > '2026-12-31'; $('[data-oferta]').hidden = s.iso > '2026-12-25';
}
pinta(); setInterval(pinta, 60000);

/* El grabado se vuelve foto */
const lamina = $('.lamina');
lamina.onclick = () => lamina.setAttribute('aria-pressed', lamina.getAttribute('aria-pressed') !== 'true');

/* Carta */
const tabs = $$('[role=tab]'), hojas = $$('.hoja');
function abre(i) {
  tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; hojas[j].hidden = i !== j; });
  const c = tabs[i].parentElement;
  if (c.scrollWidth > c.clientWidth) c.scrollTo({ left: tabs[i].offsetLeft - (c.clientWidth - tabs[i].offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
tabs.forEach((t, i) => { t.style.setProperty('--sel', getComputedStyle(hojas[i]).getPropertyValue('--papel')); t.onclick = () => abre(i); });
$('[role=tablist]').addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement), j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
  if (i < 0 || j === undefined) return;
  e.preventDefault(); const k = (j + tabs.length) % tabs.length; abre(k); tabs[k].focus();
});

/* Reserva y cuenta */
const PRECIO = { 0: 0, 201: 35500, 202: 42000, 203: 43500 };
const form = $('#f'), F = n => form.elements[n], aviso = $('.aviso');
const suma = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const diaDe = iso => new Date(iso + 'T12:00:00Z').getUTCDay(), feriado = iso => FERIADOS.includes(iso.slice(5).split('-').map(Number).join('/'));
const hoy = santiago().iso;
let primero = suma(hoy, 1); while (!CIERRE[diaDe(primero)] || feriado(primero)) primero = suma(primero, 1);
F('dia').min = hoy; F('dia').max = suma(hoy, 365); F('dia').value = primero;
function horas() {
  const iso = F('dia').value, c = iso ? CIERRE[diaDe(iso)] : 1020, antes = F('hora').value || '13:00', s = santiago(), l = [];
  for (let m = ABRE; m <= Math.min(c - 60, 1410); m += 30) if (iso !== s.iso || m > s.t + 30) l.push(hm(m));
  F('hora').replaceChildren(...l.map(h => new Option(h, h))); if (l.length) F('hora').value = l.includes(antes) ? antes : l.at(-1);
}
const gente = () => Math.floor(+F('personas').value) || 0, menu = () => +F('menu').value;
function cuenta() {
  const n = gente(), m = menu(), total = n * PRECIO[m];
  $('[data-linea]').textContent = m ? `${n} ${n === 1 ? 'persona' : 'personas'} con menú ${m}\n${n} × ${peso(PRECIO[m])}` : `${n} ${n === 1 ? 'persona' : 'personas'} a la carta`;
  $('[data-total]').textContent = m ? peso(total) : 'Según consumo';
  $('[data-abono]').textContent = m ? `Para reservar se abona la mitad: ${peso(total / 2)}. Propina sugerida aparte.` : 'Sin abono de menú. El restaurante confirma la mesa.';
}
$$('[data-paso]').forEach(b => { b.onclick = () => { F('personas').value = Math.min(400, Math.max(1, gente() + +b.dataset.paso)); cuenta(); }; });
form.addEventListener('input', e => {
  e.target.removeAttribute('aria-invalid'); aviso.textContent = '';
  if (e.target.name === 'dia' && F('dia').value) {
    horas();
    aviso.textContent = !CIERRE[diaDe(F('dia').value)] ? 'Sábado y domingo no abren. Elige de lunes a viernes.' : feriado(F('dia').value) ? 'Ese día es fiesta: el restaurante debe confirmarte si abre.' : '';
  }
  cuenta();
});
horas(); cuenta();
form.addEventListener('submit', e => {
  e.preventDefault();
  const d = F('dia'), n = gente();
  const falla = [
    ['personas', n < 1 || n > 400, 'Indica cuántas personas son, entre 1 y 400.'],
    ['dia', !d.value || d.value < d.min || d.value > d.max, 'Elige un día desde hoy.'],
    ['dia', d.value && !CIERRE[diaDe(d.value)], 'Sábado y domingo no abren. Elige de lunes a viernes.'],
    ['hora', !F('hora').value, 'Para hoy ya no quedan horas. Elige otro día.'],
    ['nombre', !F('nombre').value.trim(), 'Falta el nombre para la reserva.']
  ].find(x => x[1]);
  $$('[aria-invalid]', form).forEach(x => x.removeAttribute('aria-invalid'));
  if (falla) { F(falla[0]).setAttribute('aria-invalid', 'true'); aviso.textContent = falla[2]; F(falla[0]).focus(); return; }
  const m = menu(), t = n * PRECIO[m];
  const texto = ['Hola, quiero reservar en Los Adobes de Argomedo.', `${n} ${n === 1 ? 'persona' : 'personas'}, ${m ? `menú ${m}` : 'a la carta'}`, `Día: ${largo(d.value)}`, `Hora: ${F('hora').value}`, `A nombre de: ${F('nombre').value.trim()}`, m && `Total calculado en la página: ${peso(t)} (abono de la mitad: ${peso(t / 2)})`].filter(Boolean).join('\n');
  open(`https://wa.me/${TEL}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
});
