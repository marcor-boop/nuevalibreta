import { ES_SECRETO, anotar, aportes, saldoBote, balances, deudas, fusionar, mio, nombreGrupo, nombrePersona, personas, repartir, sinCuenta, todos, aCentimos, aCSV, aTexto, aplicarFrecuentes, aplicarMeses, burbujas, buscar, categorias, deCSV, esFecha, estiloCategoria, fechaLocal, gastosPorDia, moverMes, normalizar, ocurrencia, patrimonioMeses, porCategoria, resumen, resumenSobrante, saldo, sugerirCategoria, taeDeTin, tinDeTae, vacio, validar } from './logic.js';
import { abrirGrupo, cifrar, crearLlave, descifrar, esContrasena, esCopia, nuevoSecreto } from './cripto.js';
import { COLORES, ICONOS, icono, insignia, ultimoEmoji } from './iconos.js';
import { bajar, subir } from './nube.js';

// La versión anterior comparte dirección (marcor-boop.github.io): los nombres son distintos para no mezclarse.
const CLAVE = 'nuevalibreta-datos';
const CLAVE_COPIA = 'nuevalibreta-copia'; // fecha de la última copia
const CLAVE_DESDE = 'nuevalibreta-desde'; // primer uso: cuenta el primer mes sin copia
const CLAVE_NOMBRE = 'nuevalibreta-nombre';
const CLAVE_LLAVE = 'nuevalibreta-llave'; // para cifrar las copias; la contraseña no se guarda
const CLAVE_CERROJO = 'nuevalibreta-cerrojo'; // bloqueo al entrar: { id } de Face ID, o id nulo si solo hay contraseña
const CLAVE_FALLOS = 'nuevalibreta-fallos'; // contraseñas equivocadas al entrar
const CLAVE_DANADO = 'nuevalibreta-datos-danados';
const CLAVE_FUERA = 'nuevalibreta-fuera-inicio'; // cuentas que no suman en Inicio; las nuevas suman siempre
const CLAVE_CUENTA = 'nuevalibreta-cuenta'; // la última que elegiste al apuntar algo
const CLAVE_OCULTO = 'nuevalibreta-oculto'; // el ojo: está en todas las pestañas, tapa solo Patrimonio
const CLAVE_TEMA = 'nuevalibreta-tema'; // lo aplica tema.js antes de pintar
const TEMAS = { verde: 'Verde', azul: 'Azul', morado: 'Morado', rojo: 'Rojo', rosa: 'Rosa', negro: 'Negro', blanco: 'Blanco' };
const TITULOS = { gasto: 'gasto', ingreso: 'ingreso', transferencia: 'transferencia' };
const CADA = { semana: 'Cada semana', mes: 'Cada mes', año: 'Cada año' };

const $ = (s) => document.querySelector(s);
const vista = $('#vista'), hoja = $('#hoja'), menu = $('#menu'), cerrojo = $('#cerrojo'), archivo = $('#archivo');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
const eur = (c) => euros.format(c / 100);
const conSigno = (s, c) => (c ? s : '') + eur(c);
// La cifra encoge para caber siempre en una línea.
const cifra = (c) => `<span class="total" style="--n:${eur(c).length}">${eur(c)}</span>`;
const oculto = () => Boolean(localStorage.getItem(CLAVE_OCULTO));
// Debajo del borrón no va la cifra real: ni forzando la vista ni por lo larga que sea se adivina.
const TAPADA = '<span class="tapada" role="img" aria-label="Cifra oculta">0.000,00 €</span>';
const discreta = (c) => (oculto() ? TAPADA : eur(c));
const fechaTexto = (f, op) => new Intl.DateTimeFormat('es-ES', { ...op, timeZone: 'UTC' }).format(new Date(f));
const nombreMes = (m) => fechaTexto(`${m}-01`, { month: 'long', year: 'numeric' });
const hoy = () => fechaLocal();

let datos = vacio();
let ilegible = false;
let tab = 'inicio';
let mes = hoy().slice(0, 7);
let mesActual = mes;
let diaActual = hoy();
let filtro = new Set(); // vacío = todas las cuentas
let clase = 'gasto'; // lo que muestra Análisis
let busca = '';
let todosFrecuentes = false;
let ordenando = false;
const TANDA = 30;
let cuantos = TANDA; // filas a la vista en el grupo y en el buscador
let nubeVista = ''; // último mes en el que ya se han bajado los grupos
let grupoVisto = ''; // el grupo abierto en Compartido

function aviso(t) {
  $('#aviso').textContent = t;
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => { $('#aviso').textContent = ''; }, 4000);
}

// Trabaja sobre una copia: si el iPhone no puede guardar, no se cambia nada en pantalla.
function guardar(cambio, repintar = true) {
  const copia = structuredClone(datos);
  try {
    cambio(copia);
    validar(copia); // lo mismo que se exige al abrir: nunca se guarda algo que luego no se pueda leer
  } catch {
    alert('Hay un dato que no es válido. No se ha cambiado nada.');
    return false;
  }
  try {
    if (ilegible) localStorage.setItem(CLAVE_DANADO, localStorage.getItem(CLAVE));
    localStorage.setItem(CLAVE, JSON.stringify(copia));
  } catch {
    alert('No se ha podido guardar: el iPhone no deja espacio a la app. Haz una copia de seguridad.');
    return false;
  }
  datos = copia;
  if (repintar) pintar();
  return true;
}

function ponerAlDia() {
  if (ilegible) return;
  const pendiente = datos.frecuentes.some((f) => ocurrencia(f, f.n) <= hoy()) || [datos.sobrante, ...datos.cuentas.map((c) => c.interes)].some((x) => x?.desde < hoy().slice(0, 7));
  if (!pendiente) return pintar();
  // Antes de cerrar un mes con ahorro se baja lo que falte de los grupos, para restar también esos gastos. Sin conexión se cierra igual.
  const este = hoy().slice(0, 7);
  if (datos.sobrante?.desde < este && datos.grupos.length && nubeVista !== este) {
    pintar();
    sincronizar().then(() => { nubeVista = este; ponerAlDia(); });
    return;
  }
  let n = 0, ahorro = 0;
  // Los meses se cierran después, sobre el saldo ya al día; los intereses no se avisan.
  const ok = guardar((d) => { n = aplicarFrecuentes(d, hoy()); ahorro = aplicarMeses(d, hoy()); });
  if (!ok) pintar();
  else if (ahorro) aviso('Se ha apuntado tu ahorro de fin de mes');
  else if (n) aviso(n === 1 ? 'Se ha añadido 1 movimiento recurrente' : `Se han añadido ${n} movimientos recurrentes`);
}

const cuenta = (id) => datos.cuentas.find((c) => c.id === id);
// La que sale puesta al apuntar algo nuevo. No vale la del último movimiento: pudo añadirlo la app sola.
const cuentaHabitual = () => cuenta(localStorage.getItem(CLAVE_CUENTA))?.id ?? datos.cuentas[0].id;
function recordarCuenta(id) {
  try { localStorage.setItem(CLAVE_CUENTA, id); } catch { /* solo es una comodidad: lo apuntado ya está guardado */ }
}
const recientes = (l) => l.map((m, i) => [m, i]).sort(([a, i], [b, j]) => b.fecha.localeCompare(a.fecha) || j - i).map(([m]) => m);
const delMes = (m) => todos(datos).filter((x) => x.fecha.startsWith(m));
const hechos = (l) => l.filter((m) => m.fecha <= hoy());

// Las cuentas que suman en Inicio. Si no queda ninguna, suman todas.
function enInicio() {
  let fuera = [];
  try { fuera = JSON.parse(localStorage.getItem(CLAVE_FUERA)) ?? []; } catch { /* preferencia dañada: suman todas */ }
  const dentro = datos.cuentas.filter((c) => !fuera.includes(c.id));
  return dentro.length ? dentro : datos.cuentas;
}
// Los movimientos ya hechos del mes que cuentan en la pestaña abierta.
function contados(m = mes) {
  const ids = tab === 'inicio' ? new Set(enInicio().map((c) => c.id)) : new Set(filtro);
  if (ids.size === datos.cuentas.length) ids.add(''); // lo que pagó otra persona no tiene cuenta: solo suma con todas
  return hechos(delMes(m)).filter((x) => !ids.size || ids.has(x.cuenta));
}

const corta = (f) => fechaTexto(f, { day: 'numeric', month: 'short' });

function filaMov(m, pie, a = 'editar-mov') {
  const trans = ['transferencia', 'aporte'].includes(m.tipo);
  const [ico, color] = trans ? ['transferencia', 'var(--suave)'] : estiloCategoria(m.tipo, m.cat, datos.estilos);
  return `<li><button type="button" class="item" data-a="${a}" data-id="${esc(m.id)}">${insignia(ico, color)}<span class="fila">
    <span class="txt"><b>${esc(m.desc || (trans ? 'Transferencia' : m.cat))}</b><small>${esc(pie)}</small></span>
    <span class="imp ${m.tipo}">${m.tipo === 'ingreso' ? '+' : trans ? '' : '−'}${eur(mio(m))}</span></span></button></li>`;
}
function dondeGrupo(m) {
  const { g, x } = cosaDe(m.comp);
  if (x.tipo !== 'gasto') return `${nombreGrupo(g)} · ${cuenta(m.cuenta || m.destino).nombre}`;
  return `${nombreGrupo(g)} · ${x.paga !== g.yo ? `pagó ${nombrePersona(g, x.paga)}` : m.cuenta ? `pagaste ${eur(x.importe)} con ${cuenta(m.cuenta).nombre}` : 'falta la cuenta'}`;
}
const donde = (m) => (m.comp ? dondeGrupo(m) : m.destino ? `${cuenta(m.cuenta).nombre} → ${cuenta(m.destino).nombre}` : cuenta(m.cuenta).nombre);

const cabecera = (titulo) => `<header class="saludo"><h1>${titulo}</h1><button data-a="ojo" aria-label="${oculto() ? 'Mostrar' : 'Ocultar'} las cifras de Patrimonio">${icono(oculto() ? 'ojono' : 'ojo')}</button><button data-a="ajustes" class="${copiaPendiente() ? 'toca' : ''}" aria-label="Ajustes y copia de seguridad">${icono('engranaje')}</button></header>`;
const colorCuenta = (c) => c.color ?? COLORES[0];

const flecha = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const selectorMes = (tope) => `<div class="meses">
  <button data-a="mes" data-n="-1" aria-label="Mes anterior">${flecha('M15 5l-7 7 7 7')}</button>
  <button class="mes" data-a="elegir-mes" data-anio="${mes.slice(0, 4)}">${nombreMes(mes).replace(mes.startsWith(hoy().slice(0, 4)) ? / de \d+$/ : / de(?= \d)/, '')} ${flecha('M7 10l5 5 5-5')}</button>
  <button data-a="mes" data-n="1" aria-label="Mes siguiente" ${tope && mes >= hoy().slice(0, 7) ? 'disabled' : ''}>${flecha('M9 5l7 7-7 7')}</button></div>`;

const sinCuentas = () => `<section class="caja"><p>Empieza añadiendo tus cuentas con el saldo que tienen ahora: banco, efectivo, ahorro…</p>
  <button class="principal" data-a="nueva-cuenta">Añadir cuenta</button></section>`;

const dosTotales = ({ ingresos, gastos }) => `<div class="dos"><div><span>Ingresos</span><b class="ingreso">${conSigno('+', ingresos)}</b></div><div><span>Gastos</span><b>${conSigno('−', gastos)}</b></div></div>`;

const copiaPendiente = () => datos.cuentas.length && ocurrencia({ inicio: localStorage.getItem(CLAVE_COPIA) ?? localStorage.getItem(CLAVE_DESDE) ?? hoy(), cada: 'mes' }, 1) <= hoy();

function graficoDias() {
  const dias = gastosPorDia(contados(), mes);
  const max = Math.max(...dias, 1);
  const dia = mes === hoy().slice(0, 7) ? Number(hoy().slice(8)) : 0;
  const ult = dias.length;
  const nombre = nombreMes(mes).slice(0, 3);
  return `<div class="dias" role="img" aria-label="Gasto de cada día del mes. El día de más gasto suma ${eur(Math.max(...dias))}">${dias.map((v, i) => `<i class="${i + 1 === dia ? 'hoy' : dia && i + 1 > dia ? 'futuro' : ''}" style="height:${v / max * 85}%"></i>`).join('')}</div>
    <div class="eje" aria-hidden="true">${dia === 1 ? '' : `<span>1 ${nombre}</span>`}<i style="flex:${dia ? dia - 1 : 1}"></i>${dia ? `<b>Hoy · ${dia}</b><i style="flex:${ult - dia}"></i>` : ''}${dia === ult ? '' : `<span>${ult} ${nombre}</span>`}</div>`;
}

const porciento = (v, total) => `${Math.round(v / total * 100)} %`;
const barras = (tipo, cats, total) => `<ul class="lista">${cats.map(([c, v]) => {
  const [ico, color] = estiloCategoria(tipo, c, datos.estilos);
  return `<li><button class="item" data-a="categoria" data-tipo="${tipo}" data-cat="${esc(c)}" aria-label="${esc(c)}: ${eur(v)}, ${porciento(v, total)}. Ver movimientos">${insignia(ico, color)}<span class="barra"><span><b>${esc(c)}</b><span class="imp">${eur(v)}</span></span>
    <span><i style="--c:${color};width:calc((100% - 58px) * ${v / cats[0][1]})"></i><small>${porciento(v, total)}</small></span></span></button></li>`;
}).join('')}</ul>`;

// Un círculo por categoría, las siete mayores y el resto junto. El tamaño va con el importe.
function globos(tipo, cats) {
  const partes = cats.length > 8 ? cats.slice(0, 7) : cats;
  const lista = partes.map(([c, v]) => [c, v, ...estiloCategoria(tipo, c, datos.estilos)]);
  if (cats.length > 8) lista.push(['', cats.slice(7).reduce((s, [, v]) => s + v, 0), 'caja', '#a9b8ae']);
  lista.sort((a, b) => b[1] - a[1]);
  const { alto, circulos } = burbujas(lista.map(([, v]) => v));
  return `<div class="globos" style="aspect-ratio:100/${alto}">${lista.map(([c, v, ico, color], i) => {
    const { x, y, r } = circulos[i];
    const cifra = v < 1000 ? eur(v) : `${Math.round(v / 100).toLocaleString('es-ES', { useGrouping: 'always' })} €`;
    // Medidas en % del ancho (cqw): el texto encoge con el círculo y con lo larga que sea la cifra.
    const letra = Math.min(r * 0.34, r * 1.6 / (cifra.length * 0.6));
    return `<button ${c ? `data-a="categoria" data-tipo="${tipo}" data-cat="${esc(c)}"` : 'disabled'} aria-label="${esc(c || 'Resto de categorías')}: ${eur(v)}" style="--c:${color};left:${x - r}%;top:${(y - r) / alto * 100}%;width:${2 * r}%;font-size:${letra}cqw;--ancho:${r * 1.7}cqw">${icono(ico)}<b>${cifra}</b>${r > 13 ? `<span>${esc(c || 'Resto')}</span>` : ''}</button>`;
  }).join('')}</div>`;
}

// Compara con el mes anterior hasta el mismo día; un mes terminado se compara entero.
function comparacion(tipo, total) {
  if (mes > hoy().slice(0, 7)) return '';
  const previo = moverMes(mes, -1), actual = mes === hoy().slice(0, 7);
  const antes = resumen(contados(previo).filter((m) => !actual || m.fecha.slice(8) <= hoy().slice(8)))[tipo === 'gasto' ? 'gastos' : 'ingresos'];
  if (!antes) return '';
  const cambio = total - antes;
  return `<p class="compara">${cambio ? `${eur(Math.abs(cambio))} ${cambio > 0 ? 'más' : 'menos'} que` : 'Lo mismo que'} ${actual ? 'a estas alturas de' : 'en'} ${nombreMes(previo).split(' ')[0]}</p>`;
}

function graficoMeses() {
  const puntos = patrimonioMeses(datos, hoy());
  if (puntos.length < 2 || !todos(datos).some((m) => m.fecha <= hoy())) return '<p class="nota">Cuando apuntes movimientos verás aquí cómo cambia mes a mes.</p>';
  const totales = puntos.map((p) => p.total);
  const min = Math.min(...totales), max = Math.max(...totales);
  const x = (i) => (i + 0.5) / puntos.length * 100;
  const y = (v) => (max === min ? 50 : 90 - (v - min) / (max - min) * 80);
  const linea = puntos.map((p, i) => `${x(i)},${y(p.total)}`).join(' ');
  const cambio = totales.at(-1) - totales.at(-2);
  const nombre = (p) => (p.mes ? nombreMes(p.mes) : 'Saldo inicial');
  return `<p class="nota" id="lectura" aria-live="polite">${cambio ? `${oculto() ? TAPADA : `${cambio < 0 ? '−' : '+'}${eur(Math.abs(cambio))}`} este mes` : 'Sin cambios este mes'}</p>
    <div class="linea"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="${x(0)},100 ${linea} ${x(puntos.length - 1)},100"/><polyline points="${linea}"/></svg>
      ${puntos.map((p, i) => `<button data-a="punto" data-texto="${esc(`${nombre(p)}: ${discreta(p.total)}`)}" aria-label="${nombre(p)}: ${oculto() ? 'cifra oculta' : eur(p.total)}" aria-pressed="${i === puntos.length - 1}"><i style="top:${y(p.total)}%"></i></button>`).join('')}</div>
    <div class="ejemeses" aria-hidden="true">${puntos.map((p) => `<span>${p.mes ? fechaTexto(`${p.mes}-01`, { month: puntos.length > 7 ? 'narrow' : 'short' }) : puntos.length > 7 ? '·' : 'Inicio'}</span>`).join('')}</div>`;
}

const hallados = () => recientes(normalizar(busca) ? buscar(datos, busca) : delMes(mes));
function totales() {
  const lista = hallados();
  return `${normalizar(busca) ? `<p class="nota">${lista.length === 1 ? '1 resultado' : `${lista.length} resultados`} en todos los meses</p>` : ''}${dosTotales(resumen(hechos(lista)))}`;
}

const verMas = (lista) => (lista.length > cuantos ? '<button class="secundario" data-a="ver-mas">Ver más</button>' : '');
const nada = (ico, texto) => `<div class="nada">${icono(ico)}<p>${texto}</p></div>`;

function resultados() {
  const buscando = normalizar(busca);
  const lista = hallados();
  const dias = new Map();
  for (const m of buscando ? lista.slice(0, cuantos) : lista) dias.set(m.fecha, [...(dias.get(m.fecha) ?? []), m]);
  const formato = { weekday: 'long', day: 'numeric', month: 'long', ...(buscando && { year: 'numeric' }) };
  return `${lista.length ? [...dias].map(([f, ms]) => `<section><h2 class="dia">${fechaTexto(f, formato)}</h2><ul class="caja lista entera">${ms.map((m) => filaMov(m, `${m.fecha > hoy() ? 'Pendiente · ' : ''}${m.cat ? `${m.cat} · ` : ''}${donde(m)}`)).join('')}</ul></section>`).join('')
      : `<section class="caja">${buscando ? nada('recibo', 'No hay movimientos que coincidan.') : nada('recibo', `No hay movimientos en ${nombreMes(mes)}. Pulsa + para apuntar uno.`)}</section>`}${buscando ? verMas(lista) : ''}`;
}

const VISTAS = {
  inicio() {
    const actual = mes === hoy().slice(0, 7);
    const r = resumen(contados());
    const suman = enInicio();
    const quedan = gastosPorDia([], mes).length - Number(hoy().slice(8));
    const ultimos = recientes(hechos(delMes(mes))).slice(0, 3);
    const frec = datos.frecuentes.map((f) => [ocurrencia(f, f.n), f]).sort(([a], [b]) => a.localeCompare(b));
    // En iOS, Safari y la app instalada guardan los datos por separado.
    const instalar = /iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches
      ? '<section class="caja"><b>Instálala antes de meter tus datos</b><p class="nota">En Safari, pulsa Compartir y luego «Añadir a pantalla de inicio». Ábrela siempre desde ese icono: lo que apuntes aquí no pasa a la app instalada.</p></section>' : '';
    const nombre = localStorage.getItem(CLAVE_NOMBRE);
    const cats = porCategoria(contados(), 'gasto');
    return `${cabecera(`Bienvenido${nombre ? `, ${esc(nombre)}` : ''}`)}
      ${instalar}<section class="heroe toque" data-a="ver-mes"><div class="cab">${selectorMes(true)}${actual ? `<span class="nota">${quedan ? `Queda${quedan === 1 ? '' : 'n'} ${quedan} día${quedan === 1 ? '' : 's'}` : 'Último día'}</span>` : ''}</div>
        <button class="cuerpo" data-a="ver-mes"><span class="nota">${actual ? 'Te queda' : 'Te quedó'}${suman.length < datos.cuentas.length ? ` en ${esc(suman.map((c) => c.nombre).join(', '))}` : ''}</span>${cifra(r.ingresos - r.gastos)}${graficoDias()}${dosTotales(r)}<span class="nota pie">Ver los movimientos del mes</span></button></section>
      ${copiaPendiente() ? '<section class="caja"><b>Toca la copia de este mes</b><button class="secundario" data-a="ajustes">Hacer la copia</button></section>' : ''}
      ${!datos.cuentas.length ? sinCuentas() : `<section class="caja"><div class="cab"><h2 class="lema">Últimos movimientos</h2>${ultimos.length ? '<button class="enlace" data-a="tab" data-tab="movimientos">Ver todos</button>' : ''}</div>
        ${ultimos.length ? `<ul class="lista">${ultimos.map((m) => filaMov(m, `${m.cat ?? donde(m)} · ${corta(m.fecha)}`)).join('')}</ul>` : '<p class="hueco">Pulsa + para apuntar el primero.</p>'}</section>
      ${cats.length ? `<section class="caja"><div class="cab"><h2 class="lema">Donde más gastas</h2><button class="enlace" data-a="ver-analisis">Ver análisis</button></div>${barras('gasto', cats.slice(0, 3), r.gastos)}</section>` : ''}
      <section class="caja"><div class="cab"><h2 class="lema">Recurrentes</h2>${frec.length > 3 ? `<button class="enlace" data-a="ver-frec">${todosFrecuentes ? 'Ver menos' : 'Ver todos'}</button>` : ''}</div>
        ${frec.length ? `<ul class="lista">${frec.slice(0, todosFrecuentes ? undefined : 3).map(([f, x]) => filaMov(x, `${CADA[x.cada]} · ${corta(f)}`, 'editar-frec')).join('')}</ul>` : '<p class="hueco">Tu nómina, el alquiler o un ahorro fijo. Pulsa + y elige cada cuánto se repite.</p>'}</section>`}`;
  },

  movimientos: () => `${cabecera('Movimientos')}<section class="heroe"><div id="selector" ${normalizar(busca) ? 'hidden' : ''}>${selectorMes()}</div><div id="totales">${totales()}</div></section>
    <input type="search" id="buscar" placeholder="Buscar movimientos" aria-label="Buscar movimientos" autocomplete="off" enterkeyhint="search" value="${esc(busca)}">
    <div id="resultados" class="pila">${resultados()}</div>`,

  patrimonio() {
    const saldos = datos.cuentas.map((c) => saldo(datos, c.id, hoy()));
    if (datos.cuentas.length < 2) ordenando = false;
    const ordenar = (c, i) => `<span class="orden"><button data-a="mover" data-id="${esc(c.id)}" data-n="-1" aria-label="Subir ${esc(c.nombre)}" ${i ? '' : 'disabled'}>${flecha('M6 15l6-6 6 6')}</button><button data-a="mover" data-id="${esc(c.id)}" data-n="1" aria-label="Bajar ${esc(c.nombre)}" ${i < datos.cuentas.length - 1 ? '' : 'disabled'}>${flecha('M6 9l6 6 6-6')}</button></span>`;
    const fila = (c, i) => `${insignia(c.icono, colorCuenta(c))}<span class="fila"><span class="txt"><b>${esc(c.nombre)}</b>${c.interes ? `<small>Remunerada, ${aTexto(c.interes.tae)} % TAE</small>` : ''}</span>${ordenando ? ordenar(c, i) : `<span class="imp">${discreta(saldos[i])}</span>`}</span>`;
    const s = datos.sobrante;
    const sobra = s && sobraAhora(s);
    return `${cabecera('Patrimonio')}<section class="heroe"><p class="nota">Liquidez total</p>${oculto() ? `<span class="total" style="--n:10">${TAPADA}</span>` : cifra(saldos.reduce((a, b) => a + b, 0))}${datos.cuentas.length ? graficoMeses() : ''}</section>
      ${datos.cuentas.length ? `<section class="caja"><div class="cab"><h2 class="lema">Cuentas</h2>${datos.cuentas.length > 1 ? `<button class="enlace" data-a="ordenar">${ordenando ? 'Listo' : 'Ordenar'}</button>` : ''}</div>
        <ul class="lista">${datos.cuentas.map((c, i) => `<li>${ordenando ? `<div class="item">${fila(c, i)}</div>` : `<button class="item" data-a="editar-cuenta" data-id="${esc(c.id)}">${fila(c, i)}</button>`}</li>`).join('')}</ul>
        <button class="secundario" data-a="nueva-cuenta">Añadir cuenta</button></section>
      <section class="caja"><label class="cab interruptor"><span class="lema">Ahorro de fin de mes</span><input type="checkbox" data-a="alternar-sobrante" ${s ? 'checked' : ''}></label>
        <p class="hueco">${s ? `El día 1 pasa de ${esc(cuenta(s.origen).nombre)} a ${esc(cuenta(s.destino).nombre)} lo que te sobre del mes. ${sobra > 0 ? `Ahora mismo serían ${discreta(sobra)}.` : 'Ahora mismo no sobra nada.'}` : 'Actívalo para pasar cada mes a otra cuenta lo que te sobre. Eliges qué cuentas se tienen en cuenta, de cuál sale y a cuál va.'}</p>
        ${s ? '<button class="secundario" data-a="sobrante">Cambiar</button>' : ''}</section>` : sinCuentas()}`;
  },

  analisis() {
    filtro = new Set([...filtro].filter(cuenta));
    const movs = contados();
    const r = resumen(movs);
    const titulo = clase === 'gasto' ? 'Gastos' : 'Ingresos', total = clase === 'gasto' ? r.gastos : r.ingresos;
    const cats = porCategoria(movs, clase);
    return `${cabecera('Análisis')}<section class="heroe">${selectorMes()}${dosTotales(r)}</section>
      <div class="fichas" role="group" aria-label="Cuentas"><button data-a="filtro" data-id="" aria-pressed="${!filtro.size}">Todas</button>${datos.cuentas.map((c) => `<button data-a="filtro" data-id="${esc(c.id)}" aria-pressed="${filtro.has(c.id)}">${icono(c.icono, colorCuenta(c))}<span>${esc(c.nombre)}</span></button>`).join('')}</div>
      <div class="tramos" role="group" aria-label="Qué ver">${[['gasto', 'Gastos'], ['ingreso', 'Ingresos']].map(([t, n]) => `<button data-a="clase" data-tipo="${t}" aria-pressed="${t === clase}">${n}</button>`).join('')}</div>
      ${cats.length ? `${globos(clase, cats)}
      <section class="cuanto"><h2 class="nota">${titulo} de ${nombreMes(mes).split(' ')[0]}</h2><b>${eur(total)}</b>${comparacion(clase, total)}</section>
      <section class="caja"><h2 class="lema">${clase === 'gasto' ? 'Donde más gastas' : 'De dónde viene'}</h2>${barras(clase, cats, total)}</section>`
        : `<section class="caja">${nada('grafica', `Sin ${titulo.toLowerCase()} en ${nombreMes(mes)}.`)}</section>`}
      <p class="queda"><span>${mes < hoy().slice(0, 7) ? 'Te quedó' : 'Te queda para gastar'} en ${nombreMes(mes).split(' ')[0]}</span><b>${eur(r.ingresos - r.gastos)}</b></p>
`;
  },

  compartido() {
    const g = grupoActual();
    const entrar = '<button class="principal" data-a="nuevo-grupo">Crear un grupo</button><button class="secundario" data-a="unirse">Tengo un código</button>';
    if (!g) return `${cabecera('Compartido')}<section class="caja">${nada('personas', 'Reparte gastos con tu pareja, tus amigos o tu piso. Cada uno los ve en su Libreta y sabéis quién debe a quién.')}${entrar}
      <p class="nota hueco">Solo se envía a internet lo que apuntes en el grupo, y va cifrado. Tus cuentas y el resto de tus movimientos no salen de tu iPhone.</p></section>`;
    const saldoMio = balances(g).get(g.yo) ?? 0;
    const faltan = sinCuenta(g), pagos = deudas(g);
    const cosas = recientes(g.cosas.filter((x) => ['gasto', 'pago', 'aporte'].includes(x.tipo)));
    const bote = aportes(g).length || g.cosas.some((x) => x.paga === 'bote') || datos.frecuentes.some((f) => f.destino === g.id), enBote = saldoBote(g);
    const deuda = saldoMio ? `${saldoMio > 0 ? 'Te deben' : 'Debes'} ${eur(Math.abs(saldoMio))}` : '';
    return `${cabecera('Compartido')}
      ${datos.grupos.length > 1 ? `<div class="fichas" role="group" aria-label="Grupos">${datos.grupos.map((x) => `<button data-a="ver-grupo" data-id="${x.id}" aria-pressed="${x === g}"><span>${esc(nombreGrupo(x))}</span></button>`).join('')}</div>` : ''}
      <section class="heroe"><div class="cab"><h2 class="lema">${esc(nombreGrupo(g))}</h2><button class="enlace claro" data-a="ajustes-grupo">Editar grupo</button></div>
        <p class="nota">${bote ? (enBote < 0 ? 'Faltan en el bote' : 'Queda en el bote') : saldoMio > 0 ? 'Te deben' : saldoMio < 0 ? 'Debes' : 'Estás en paz'}</p>${cifra(Math.abs(bote ? enBote : saldoMio))}
        ${bote && deuda ? `<p><b>${deuda}</b> <span class="nota">fuera del bote</span></p>` : ''}<p class="nota" id="estado">${estadoNube(g)}</p></section>
      ${tarjetaBote(g, bote)}
      ${faltan.length ? `<section class="caja"><h2 class="lema">Falta la cuenta</h2><p class="nota">Toca cada uno para decir de qué cuenta tuya salió o en cuál entró.</p><ul class="lista entera">${faltan.map((x) => filaCosa(g, x)).join('')}</ul></section>` : ''}
      ${pagos.length ? `<section class="caja"><h2 class="lema">Para quedar en paz</h2><ul class="lista">${pagos.map((p) => `<li><button class="item" data-a="saldar" data-de="${p.de}" data-a-quien="${p.a}" data-importe="${p.importe}">${insignia('transferencia', 'var(--suave)')}<span class="fila"><span class="txt"><b>${esc(frasePago(g, p))}</b><small>Toca cuando esté pagado</small></span><span class="imp">${eur(p.importe)}</span></span></button></li>`).join('')}</ul></section>` : ''}
      <section class="caja"><div class="cab"><h2 class="lema">Movimientos del grupo</h2><button class="enlace" data-a="gasto-grupo">Añadir gasto</button></div>
        ${cosas.length ? `<ul class="lista entera">${cosas.slice(0, cuantos).map((x) => filaCosa(g, x)).join('')}</ul>${verMas(cosas)}` : '<p class="hueco">Todavía no hay ninguno.</p>'}</section>
      ${personas(g).length < 2 || !cosas.length ? '<section class="caja"><b>Invita a tu gente</b><p class="nota">Pásales el código para que vean el grupo en su Libreta.</p><button class="secundario" data-a="invitar">Enviar el código</button></section>' : ''}
      <section class="caja"><h2 class="lema">Otro grupo</h2>${entrar.replace('principal', 'secundario')}</section>`;
  },
};

// ---- Compartido ----
const grupoActual = () => datos.grupos.find((g) => g.id === grupoVisto) ?? datos.grupos[0];
const cosaDe = ([grupo, id]) => { const g = datos.grupos.find((x) => x.id === grupo); return { g, x: g.cosas.find((y) => y.id === id) }; };
const gentes = (g, sel) => personas(g).map((p) => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(nombrePersona(g, p.id))}</option>`).join('');
const frasePago = (g, { de, a }) => (de === g.yo ? `Pagas a ${nombrePersona(g, a)}` : a === g.yo ? `${nombrePersona(g, de)} te paga` : `${nombrePersona(g, de)} paga a ${nombrePersona(g, a)}`);

// Cuánto ha puesto cada uno, en qué queda y mis aportaciones periódicas.
function tarjetaBote(g, usado) {
  if (!usado) return '<section class="caja"><h2 class="lema">Bote común</h2><p class="hueco">Poned dinero en común, por ejemplo 30 € al mes cada uno, y pagad con él los gastos de los dos.</p><button class="secundario" data-a="aportar">Aportar al bote</button></section>';
  const puesto = (id) => aportes(g).reduce((s, x) => s + (x.de === id ? x.importe : 0), 0);
  const mias = datos.frecuentes.filter((f) => f.tipo === 'aporte' && f.destino === g.id);
  const total = aportes(g).reduce((s, x) => s + x.importe, 0);
  return `<section class="caja"><h2 class="lema">Bote común</h2>
    <dl class="puesto">${personas(g).map((p) => `<div><dt>${p.id === g.yo ? 'Has puesto' : `Ha puesto ${esc(p.nombre)}`}</dt><dd>${eur(puesto(p.id))}</dd></div>`).join('')}<div><dt>Gastado del bote</dt><dd>${conSigno('−', total - saldoBote(g))}</dd></div></dl>
    ${mias.length ? `<ul class="lista">${mias.map((f) => filaMov({ ...f, desc: 'Tu aportación' }, `${CADA[f.cada]} · próxima ${corta(ocurrencia(f, f.n))}`, 'editar-frec')).join('')}</ul>` : ''}
    <button class="secundario" data-a="aportar">Aportar al bote</button></section>`;
}

function filaCosa(g, x) {
  const pago = x.tipo !== 'gasto';
  return filaMov(pago ? { ...x, tipo: 'transferencia', desc: x.tipo === 'aporte' ? (x.de === g.yo ? 'Aportas al bote' : `${nombrePersona(g, x.de)} aporta al bote`) : frasePago(g, x) } : x,
    `${corta(x.fecha)}${pago ? '' : ` · ${x.paga === g.yo ? 'pagaste tú' : `pagó ${nombrePersona(g, x.paga)}`} · tu parte ${eur(x.partes[g.yo] ?? 0)}`}`, 'cosa');
}

function editarCosa(g, x) {
  if (x.tipo === 'pago') hojaPago(g, x);
  else if (x.tipo === 'aporte') hojaAporte(g, x);
  else hojaMov('gasto', { ...x, cuenta: g.cuentas[x.id] ?? '' }, null, g);
}

function hojaPago(g, x) {
  if (!datos.cuentas.length) { aviso('Primero añade una cuenta'); return hojaCuenta(); }
  const id = x.id ?? crypto.randomUUID();
  const actual = g.cuentas[id] ?? (x.id ? '' : cuentaHabitual());
  const form = abrirHoja(x.id ? 'Editar pago' : 'Apuntar pago', `
    <label class="cantidad">Importe en euros<input class="importe" name="importe" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${aTexto(x.importe)}"></label>
    <div class="grupo"><label>Paga<select name="de">${gentes(g, x.de)}</select></label><label>Recibe<select name="a">${gentes(g, x.a)}</select></label>
      <label id="fila-cuenta"><span id="sentido"></span><select name="cuenta">${actual ? '' : '<option value="">Elige una cuenta</option>'}${opciones(actual)}</select></label>
      <label>Fecha<input type="date" name="fecha" ${x.id ? '' : 'data-hoy'} value="${x.fecha ?? hoy()}"></label></div>
    <p class="nota">Libreta solo lo apunta: el dinero de verdad lo mandáis vosotros, por ejemplo por Bizum.</p>
    ${x.id ? `<button type="button" class="borrar" data-a="borrar-cosa" data-id="${id}" data-grupo="${g.id}">Borrar pago</button>` : ''}`,
  (c) => {
    const importe = aCentimos(c.importe.value), de = c.de.value, a = c.a.value, mia = [de, a].includes(g.yo);
    if (!importe) return 'Escribe un importe válido, por ejemplo 12,50.';
    if (de === a) return 'Elige dos personas distintas.';
    if (!esFecha(c.fecha.value)) return 'Elige una fecha válida.';
    if (mia && !c.cuenta.value) return 'Elige una cuenta.';
    if (!guardar((d) => {
      const y = d.grupos.find((z) => z.id === g.id);
      anotar(y, { id, tipo: 'pago', de, a, importe, fecha: c.fecha.value });
      if (mia) y.cuentas[id] = c.cuenta.value; else delete y.cuentas[id];
    })) return 'No se ha podido guardar.';
    if (mia && !x.id) recordarCuenta(c.cuenta.value);
    aviso('Pago guardado');
    sincronizar();
  });
  form.elements.fecha.oninput = (e) => e.target.removeAttribute('data-hoy');
  form.onchange = () => {
    const { de, a } = form.elements;
    $('#fila-cuenta').hidden = ![de.value, a.value].includes(g.yo);
    $('#sentido').textContent = de.value === g.yo ? 'Sale de' : 'Entra en';
  };
  form.onchange();
}

// Aportación al bote: nueva, ya hecha (`x`) o periódica (`f`).
function hojaAporte(g, x, f) {
  if (!datos.cuentas.length) { aviso('Primero añade una cuenta'); return hojaCuenta(); }
  const previo = x ?? f, mia = !x || x.de === g.yo;
  const proxima = f && ocurrencia(f, f.n);
  const actual = f?.cuenta ?? (x ? g.cuentas[x.id] ?? '' : cuentaHabitual());
  const form = abrirHoja(f ? 'Aportación periódica' : mia ? 'Aportar al bote' : `Aportación de ${nombrePersona(g, x.de)}`, `
    <label class="cantidad">Importe en euros<input class="importe" name="importe" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${previo ? aTexto(previo.importe) : ''}" ${previo ? '' : 'autofocus'}></label>
    <div class="grupo">${mia ? `<label>Sale de<select name="cuenta">${actual ? '' : '<option value="">Elige una cuenta</option>'}${opciones(actual)}</select></label>` : ''}
      <label>${f ? 'Próxima fecha' : 'Fecha'}<input type="date" name="fecha" ${previo ? '' : 'data-hoy'} value="${proxima ?? x?.fecha ?? hoy()}"></label>
      ${x ? '' : `<label>Se repite<select name="cada">${f ? '' : '<option value="">No se repite</option>'}${Object.entries(CADA).map(([v, t]) => `<option value="${v}" ${v === (f?.cada ?? 'mes') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}</div>
    <p class="nota">Cada uno pone aquí lo suyo, desde su Libreta. Libreta solo lo apunta: el dinero de verdad lo pasáis vosotros a la cuenta conjunta.</p>
    ${previo ? `<button type="button" class="borrar" data-a="${f ? 'borrar-frec' : 'borrar-cosa'}" data-id="${esc(previo.id)}" data-grupo="${g.id}">${f ? 'Dejar de aportar' : 'Borrar aportación'}</button>` : ''}`,
  (c) => {
    const importe = aCentimos(c.importe.value), fecha = c.fecha.value, cada = c.cada?.value;
    if (!importe) return 'Escribe un importe válido, por ejemplo 30,00.';
    if (mia && !c.cuenta.value) return 'Elige una cuenta.';
    if (!esFecha(fecha)) return 'Elige una fecha válida.';
    const cambiaRitmo = f && (fecha !== proxima || cada !== f.cada);
    if (cambiaRitmo && fecha < hoy()) return 'La próxima fecha no puede ser anterior a hoy.';
    if (!guardar((d) => {
      const y = d.grupos.find((z) => z.id === g.id);
      if (f) Object.assign(d.frecuentes.find((z) => z.id === f.id), { importe, cuenta: c.cuenta.value }, cambiaRitmo ? { cada, inicio: fecha, n: 0 } : {});
      else if (cada) d.frecuentes.push({ id: crypto.randomUUID(), tipo: 'aporte', importe, cuenta: c.cuenta.value, destino: g.id, desc: `Bote de ${nombreGrupo(g)}`, cada, inicio: fecha, n: 0 });
      else {
        const id = x?.id ?? crypto.randomUUID();
        anotar(y, { id, tipo: 'aporte', de: x?.de ?? g.yo, importe, fecha });
        if (mia) y.cuentas[id] = c.cuenta.value;
      }
      aplicarFrecuentes(d, hoy());
    })) return 'No se ha podido guardar.';
    if (!previo) recordarCuenta(c.cuenta.value);
    aviso(cada && fecha > hoy() ? `Guardado: se añadirá el ${fechaTexto(fecha, { day: 'numeric', month: 'long' })}` : 'Aportación guardada');
    sincronizar();
  });
  form.elements.fecha.oninput = (e) => e.target.removeAttribute('data-hoy');
}

const nuevaPersona = (nombre) => ({ id: crypto.randomUUID(), tipo: 'persona', nombre });

function hojaGrupo() {
  abrirHoja('Nuevo grupo', `<div class="grupo"><label>Nombre del grupo<input name="nombre" maxlength="40" autocomplete="off" placeholder="Casa"></label>
      <label>Tu nombre<input name="yo" maxlength="30" autocomplete="given-name" value="${esc(localStorage.getItem(CLAVE_NOMBRE) ?? '')}"></label>
      <label>Con quién<input name="otros" maxlength="200" autocomplete="off" placeholder="Ana, Luis"></label></div>
    <p class="nota">Separa los nombres con comas. Los nombres del grupo se envían cifrados; solo los lee quien tenga el código.</p>`,
  async (c) => {
    const nombre = c.nombre.value.trim(), yo = c.yo.value.trim();
    const otros = [...new Set(c.otros.value.split(',').map((x) => x.trim()).filter(Boolean))];
    if (!nombre) return 'Ponle un nombre al grupo.';
    if (!yo) return 'Escribe tu nombre.';
    if (otros.some((x) => x.length > 30)) return 'Hay un nombre demasiado largo.';
    const secreto = nuevoSecreto(), { id } = await abrirGrupo(secreto), mia = nuevaPersona(yo);
    if (!guardar((d) => {
      const g = { id, secreto, yo: mia.id, hasta: 0, cosas: [], pendientes: [], cuentas: {} };
      for (const x of [{ id: 'grupo', tipo: 'grupo', nombre }, mia, ...otros.map(nuevaPersona)]) anotar(g, x);
      d.grupos.push(g);
      grupoVisto = id;
    })) return 'No se ha podido guardar.';
    aviso('Grupo creado');
    sincronizar();
  }, 'Crear');
}

function hojaUnirse() {
  abrirHoja('Unirme a un grupo', `<div class="grupo"><label>Código<input name="codigo" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="LIB-…"></label></div>
    <p class="nota">Puedes pegar el mensaje entero que te han enviado: Libreta encuentra el código.</p>`,
  async (c) => {
    const secreto = c.codigo.value.match(/LIB-[A-Za-z0-9_-]{22}/)?.[0];
    if (!secreto || !ES_SECRETO.test(secreto)) return 'Ese código no es válido. Cópialo entero.';
    if (datos.grupos.some((g) => g.secreto === secreto)) return 'Ya estás en ese grupo.';
    let nube;
    try { nube = await bajar(secreto, 0); } catch { return 'No se ha podido conectar. Comprueba internet e inténtalo otra vez.'; }
    if (!nube.cosas.some((x) => x.tipo === 'persona')) return 'Ese grupo no existe o aún no se ha enviado. Pide que abran Libreta con internet.';
    hojaQuien({ id: nube.id, secreto, yo: '', hasta: nube.hasta, cosas: nube.cosas, pendientes: [], cuentas: {} });
  }, 'Seguir');
}

function hojaQuien(g) {
  const form = abrirHoja(nombreGrupo(g), `<fieldset><legend>¿Quién eres?</legend><div class="grupo">${personas(g).map((p) => `<label><span class="cual">${esc(p.nombre)}</span><input type="radio" name="quien" value="${p.id}"></label>`).join('')}
      <label>No estoy en la lista<input type="radio" name="quien" value="+"></label><label id="otra" hidden>Tu nombre<input name="nombre" maxlength="30" autocomplete="given-name"></label></div></fieldset>`,
  (c) => {
    const quien = c.quien.value, nombre = c.nombre.value.trim();
    if (!quien) return 'Elige quién eres.';
    if (quien === '+' && !nombre) return 'Escribe tu nombre.';
    if (!guardar((d) => {
      const x = structuredClone(g);
      if (quien === '+') { const p = nuevaPersona(nombre); anotar(x, p); x.yo = p.id; } else x.yo = quien;
      d.grupos.push(x);
      grupoVisto = g.id;
    })) return 'No se ha podido guardar.';
    aviso('Ya estás en el grupo');
    sincronizar();
  }, 'Entrar');
  form.onchange = () => { $('#otra').hidden = form.elements.quien.value !== '+'; };
}

function hojaAjustesGrupo() {
  const g = grupoActual();
  abrirHoja('Editar grupo', `<div class="grupo"><label>Nombre<input name="nombre" maxlength="40" autocomplete="off" value="${esc(nombreGrupo(g))}"></label></div>
    <fieldset><legend>Personas</legend><div class="grupo">${personas(g).map((p) => `<label>${p.id === g.yo ? 'Tú' : 'Nombre'}<input name="p-${p.id}" maxlength="30" autocomplete="off" value="${esc(p.nombre)}"></label>`).join('')}
      <label>Añadir<input name="otra" maxlength="30" autocomplete="off" placeholder="Nombre"></label></div></fieldset>
    <section class="caja"><h2 class="lema">Código del grupo</h2><p class="codigo">${esc(g.secreto)}</p><p class="nota">Quien lo tenga puede ver y cambiar los gastos del grupo. Pásalo solo a quien vaya a entrar.</p>
      <button type="button" class="secundario" data-a="invitar">Enviar el código</button></section>
    <button type="button" class="borrar" data-a="salir-grupo">Salir del grupo</button>`,
  (c) => {
    const nombre = c.nombre.value.trim(), otra = c.otra.value.trim();
    const cambios = personas(g).map((p) => ({ ...p, nombre: c[`p-${p.id}`].value.trim() }));
    if (!nombre || cambios.some((p) => !p.nombre)) return 'Ningún nombre puede quedar vacío.';
    if (!guardar((d) => {
      const x = d.grupos.find((y) => y.id === g.id);
      if (nombre !== nombreGrupo(g)) anotar(x, { id: 'grupo', tipo: 'grupo', nombre });
      for (const p of cambios) if (p.nombre !== personas(g).find((y) => y.id === p.id).nombre) anotar(x, p);
      if (otra) anotar(x, nuevaPersona(otra));
    })) return 'No se ha podido guardar.';
    aviso('Grupo guardado');
    sincronizar();
  });
}

async function invitar() {
  const g = grupoActual();
  const text = `Únete a «${nombreGrupo(g)}» en Libreta.\n1. Abre ${location.origin}${location.pathname} en Safari y añádela a la pantalla de inicio.\n2. Ábrela desde su icono, entra en Compartido y pulsa «Tengo un código».\n3. Pega este mensaje: ${g.secreto}`;
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); aviso('Mensaje copiado'); }
  } catch (e) {
    if (e.name !== 'AbortError') alert(`Copia este código y envíalo: ${g.secreto}`);
  }
}

function salirGrupo() {
  const g = grupoActual();
  if (!confirm(`${g.pendientes.length ? 'Hay cambios que aún no se han enviado y se perderán. ' : ''}¿Salir de «${nombreGrupo(g)}» en este iPhone? Tus saldos no cambian, pero sus gastos dejarán de salir en Movimientos y Análisis. Los demás conservan el grupo.`)) return;
  if (guardar((d) => {
    const antes = d.cuentas.map((c) => saldo(d, c.id, hoy()));
    d.grupos = d.grupos.filter((x) => x.id !== g.id);
    d.frecuentes = d.frecuentes.filter((f) => f.destino !== g.id);
    d.cuentas.forEach((c, i) => { c.inicial += antes[i] - saldo(d, c.id, hoy()); });
  })) { hoja.close(); aviso('Has salido del grupo'); }
}

let enviando = false, repetir = false, sinRed = false;
function estadoNube(g) {
  const causa = navigator.onLine ? 'No se ha podido conectar' : 'Sin conexión';
  if (g.pendientes.length) return sinRed ? `${causa}: se enviará en cuanto se pueda` : 'Enviando…';
  return sinRed ? `${causa}: puede faltar algún gasto nuevo` : 'Al día';
}

// Baja lo nuevo de cada grupo y envía lo pendiente. Sin grupos no se conecta a nada.
async function sincronizar() {
  if (ilegible || !datos.grupos.length) return;
  if (enviando) { repetir = true; return; }
  enviando = true;
  // Repintar cerraría el teclado de quien esté buscando.
  const aplicar = (id, f) => guardar((d) => { const g = d.grupos.find((x) => x.id === id); if (g) f(g); }, document.activeElement?.id !== 'buscar');
  do {
    repetir = false;
    sinRed = false;
    for (const { id, secreto, hasta } of datos.grupos) {
      try {
        const nube = await bajar(secreto, hasta);
        const g = datos.grupos.find((x) => x.id === id);
        if (!g) continue;
        if (fusionar(structuredClone(g), nube.cosas) || nube.hasta !== g.hasta) aplicar(id, (x) => { fusionar(x, nube.cosas); x.hasta = nube.hasta; });
        const { cosas, pendientes } = datos.grupos.find((x) => x.id === id);
        const envio = cosas.filter((x) => pendientes.includes(x.id));
        if (!envio.length) continue;
        await subir(secreto, envio);
        // Lo que se haya vuelto a cambiar mientras se enviaba sigue pendiente.
        aplicar(id, (x) => { x.pendientes = x.pendientes.filter((p) => !envio.some((e) => e.id === p && e.v === x.cosas.find((y) => y.id === p).v)); });
      } catch { sinRed = true; }
    }
  } while (repetir);
  enviando = false;
  if (tab === 'compartido' && $('#estado')) $('#estado').textContent = estadoNube(grupoActual());
}
setInterval(() => { if (!document.hidden && (tab === 'compartido' || datos.grupos.some((g) => g.pendientes.length))) sincronizar(); }, 30000);
addEventListener('online', sincronizar);

function mostrarHoja() {
  if (!hoja.open) hoja.showModal();
  if (cerrojo.open) { cerrojo.close(); cerrojo.showModal(); } // el bloqueo siempre queda encima
}

function hojaMes(anio) {
  hoja.innerHTML = `<div class="cab"><button class="enlace" data-a="elegir-mes" data-anio="${anio - 1}" aria-label="Año anterior">${flecha('M15 5l-7 7 7 7')}</button><h2 id="titulo">${anio}</h2>
    <button class="enlace" data-a="elegir-mes" data-anio="${anio + 1}" aria-label="Año siguiente">${flecha('M9 5l7 7-7 7')}</button></div>
    <div class="doce">${Array.from({ length: 12 }, (_, i) => `${anio}-${String(i + 1).padStart(2, '0')}`).map((m) => `<button data-a="poner-mes" data-mes="${m}" ${m === mes ? 'aria-current="true"' : ''} ${tab === 'inicio' && m > hoy().slice(0, 7) ? 'disabled style="opacity:.35"' : ''}>${fechaTexto(`${m}-01`, { month: 'long' })}</button>`).join('')}</div>
    ${tab === 'inicio' && datos.cuentas.length > 1 ? `<fieldset class="suman"><legend>Cuentas que suman en Inicio</legend><div class="grupo">${datos.cuentas.map((c) => `<label><span class="cual">${icono(c.icono, colorCuenta(c))}${esc(c.nombre)}</span><input type="checkbox" name="suma" value="${esc(c.id)}" ${enInicio().includes(c) ? 'checked' : ''}></label>`).join('')}</div></fieldset>` : ''}
    <button class="secundario" data-a="cerrar">Listo</button>`;
  mostrarHoja();
}

function pintar() {
  if (ilegible) {
    vista.innerHTML = `<h1>No se pueden leer tus datos</h1><p>No se ha borrado nada. Importa tu última copia de seguridad para seguir.</p>
      <button class="principal" data-a="restaurar">Importar una copia</button>`;
    return;
  }
  vista.innerHTML = VISTAS[tab]();
  document.querySelectorAll('nav [data-tab]').forEach((b) => {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
}

const opciones = (sel) => datos.cuentas.map((c) => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('');

function abrirHoja(titulo, cuerpo, alGuardar, boton = 'Guardar') {
  hoja.innerHTML = `<form novalidate><header class="tope">${boton ? '<button type="button" class="enlace" data-a="cerrar">Cancelar</button>' : '<span></span>'}<h2 id="titulo">${esc(titulo)}</h2>
    ${boton ? `<button class="enlace guardar">${boton}</button>` : '<button type="button" class="enlace guardar" data-a="cerrar">Listo</button>'}<p class="error" role="alert"></p></header>
    ${cuerpo}</form>`;
  const form = hoja.querySelector('form');
  const enviar = form.querySelector('.guardar');
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (enviar.disabled) return;
    enviar.disabled = true;
    try {
      const error = await alGuardar(form.elements);
      if (error) form.querySelector('.error').textContent = error;
      else if (form.isConnected) hoja.close();
    } finally {
      enviar.disabled = false;
    }
  };
  mostrarHoja();
  hoja.scrollTop = 0;
  return form;
}

// `g`: el grupo, si se edita un gasto ya compartido.
function hojaMov(tipo, mov, frec, g) {
  const previo = mov || frec;
  const trans = tipo === 'transferencia';
  if (!datos.cuentas.length || (trans && datos.cuentas.length < 2)) {
    aviso(trans ? 'Para transferir necesitas al menos dos cuentas' : 'Primero añade una cuenta');
    return hojaCuenta();
  }
  const origen = (g ? previo.cuenta || (previo.paga === g.yo ? '' : null) : previo?.cuenta) ?? cuentaHabitual();
  const destino = previo?.destino ?? datos.cuentas.find((c) => c.id !== origen)?.id;
  const proxima = frec && ocurrencia(frec, frec.n);
  const compartible = tipo === 'gasto' && !frec && !g && datos.grupos.length > 0;
  const form = abrirHoja(g ? `Gasto en ${nombreGrupo(g)}` : frec ? 'Editar recurrente' : `${mov ? 'Editar' : trans ? 'Nueva' : 'Nuevo'} ${TITULOS[tipo]}`, `
    <label class="cantidad">Importe en euros<input class="importe" name="importe" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${previo ? aTexto(previo.importe) : ''}" autofocus></label>
    <div class="grupo"><label id="fila-cuenta">${trans ? 'Desde' : 'Cuenta'}<select name="cuenta">${origen ? '' : '<option value="">Elige una cuenta</option>'}${opciones(origen)}</select></label>
    ${trans ? `<label>Hacia<select name="destino">${opciones(destino)}</select></label>` : ''}
    <label>Descripción<input name="desc" maxlength="80" autocomplete="off" placeholder="Opcional" value="${esc(previo?.desc ?? '')}"></label>
    ${trans ? '' : `<label>Categoría<select name="cat"><option value="">Elige una categoría</option>${[...new Set([...categorias(datos, tipo), ...(previo?.cat ? [previo.cat] : [])])].map((c) => `<option value="${esc(c)}" ${c === previo?.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="+">Escribir categoría</option></select></label>
    <label id="otra" hidden>Nueva categoría<input name="otra" maxlength="30" autocomplete="off"></label>`}
    <label>${frec ? 'Próxima fecha' : 'Fecha'}<input type="date" name="fecha" ${previo ? '' : 'data-hoy'} value="${proxima || mov?.fecha || hoy()}"></label>
    ${mov ? '' : `<label id="fila-cada">Se repite<select name="cada">${frec ? '' : '<option value="">No se repite</option>'}${Object.entries(CADA).map(([v, t]) => `<option value="${v}" ${v === frec?.cada ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}
    ${compartible ? `<label>Compartir<select name="grupo"><option value="">No</option>${datos.grupos.map((x) => `<option value="${x.id}">${esc(nombreGrupo(x))}</option>`).join('')}</select></label>` : ''}</div>
    <div id="reparto" class="pila" hidden></div>
    ${previo ? `<button type="button" class="borrar" data-a="${g ? 'borrar-cosa' : frec ? 'borrar-frec' : 'borrar-mov'}" data-id="${esc(previo.id)}" ${g ? `data-grupo="${g.id}"` : ''}>${frec ? 'Dejar de repetir' : 'Borrar movimiento'}</button>` : ''}`,
  (c) => {
    const importe = aCentimos(c.importe.value);
    const en = grupoDe(), fecha = c.fecha.value, cada = en ? '' : c.cada?.value;
    if (!importe) return 'Escribe un importe válido, por ejemplo 12,50.';
    if (trans && c.cuenta.value === c.destino.value) return 'Elige dos cuentas distintas.';
    let cat = trans ? '' : c.cat.value;
    if (cat === '+') {
      const escrita = c.otra.value.trim();
      if (!escrita) return 'Escribe el nombre de la categoría.';
      cat = categorias(datos, tipo).find((x) => normalizar(x) === normalizar(escrita)) ?? escrita;
    }
    if (!trans && !cat) return 'Elige una categoría.';
    if (!esFecha(fecha)) return 'Elige una fecha válida.';
    if (en) return guardarGasto(c, en, { importe, desc: c.desc.value.trim(), cat, fecha });
    const cambiaRitmo = frec && (fecha !== proxima || cada !== frec.cada);
    if (cambiaRitmo && fecha < hoy()) return 'La próxima fecha no puede ser anterior a hoy.';
    const op = { id: previo?.id ?? crypto.randomUUID(), tipo, importe, cuenta: c.cuenta.value, desc: c.desc.value.trim(), ...(trans ? { destino: c.destino.value } : { cat }) };
    let nuevos = 0;
    const ok = guardar((d) => {
      if (elegida && normalizar(op.desc)) d.reglas[`${tipo}:${normalizar(op.desc)}`] = op.cat;
      if (frec) Object.assign(d.frecuentes.find((f) => f.id === frec.id), op, cambiaRitmo ? { cada, inicio: fecha, n: 0 } : {});
      else if (mov) Object.assign(d.movs.find((m) => m.id === mov.id), op, { fecha });
      else if (cada) d.frecuentes.push({ ...op, cada, inicio: fecha, n: 0 });
      else d.movs.push({ ...op, fecha });
      nuevos = aplicarFrecuentes(d, hoy());
    });
    if (!ok) return 'No se ha podido guardar.';
    if (!previo) recordarCuenta(op.cuenta);
    aviso(nuevos > 1 ? `Guardado: ${nuevos} movimientos hasta hoy` : cada && !nuevos ? `Guardado: se añadirá el ${fechaTexto(fecha, { day: 'numeric', month: 'long' })}` : 'Guardado');
  });
  // ---- Compartir ----
  const grupoDe = () => g ?? datos.grupos.find((x) => x.id === form.elements.grupo?.value);
  // Solo quien sale en el formulario: alguien puede entrar en el grupo mientras está abierto.
  const visibles = (c, en) => personas(en).filter((p) => c[`va-${p.id}`]);
  const leerPartes = (c, en, importe) => (c.paga.value === 'bote' ? repartir(importe, visibles(c, en).map((p) => p.id)) : c.modo.value === 'igual' ? repartir(importe, visibles(c, en).map((p) => p.id).filter((id) => c[`va-${id}`].checked))
    : Object.fromEntries(visibles(c, en).map((p) => [p.id, aCentimos(c[`de-${p.id}`].value || '0')]).filter(([, n]) => n !== 0)));
  const reparto = form.querySelector('#reparto');
  const ajustarReparto = () => {
    const en = grupoDe(), c = form.elements;
    if (!en || !c.modo) return; // recién elegido el grupo, el reparto aún no está pintado
    const igual = c.modo.value === 'igual', importe = aCentimos(c.importe.value) ?? 0;
    $('#fila-cuenta').hidden = c.paga.value !== en.yo;
    const bote = c.paga.value === 'bote';
    $('#fila-modo').hidden = $('#fila-partes').hidden = bote;
    $('#del-bote').hidden = !bote;
    for (const p of visibles(c, en)) { c[`va-${p.id}`].hidden = !igual; c[`de-${p.id}`].hidden = igual; }
    const partes = Object.values(leerPartes(c, en, importe)), falta = importe - partes.reduce((s, n) => s + n, 0);
    $('#reparte').textContent = igual ? (partes.length && importe ? `${eur(Math.max(...partes))} por persona` : '') : falta ? `${falta > 0 ? 'Faltan' : 'Sobran'} ${eur(Math.abs(falta))}` : 'El reparto cuadra';
  };
  const pintarReparto = () => {
    const en = grupoDe();
    reparto.hidden = !en;
    reparto.innerHTML = '';
    $('#fila-cuenta').hidden = false;
    if ($('#fila-cada')) $('#fila-cada').hidden = Boolean(en);
    if (!en) return;
    const gente = personas(en), partes = g?.cosas && previo.partes;
    // En un grupo con bote, lo normal es pagar con él; un gasto mío que se comparte lo pagué yo.
    const paga = previo?.paga ?? (!mov && aportes(en).length ? 'bote' : en.yo);
    const iguales = partes && repartir(previo.importe, gente.map((p) => p.id).filter((id) => partes[id]));
    const igual = !partes || gente.every((p) => iguales[p.id] === partes[p.id]);
    reparto.innerHTML = `<div class="grupo"><label>Ha pagado<select name="paga">${gentes(en, paga)}<option value="bote" ${paga === 'bote' ? 'selected' : ''}>El bote</option></select></label>
      <label id="fila-modo">Reparto<select name="modo"><option value="igual">A partes iguales</option><option value="importes" ${igual ? '' : 'selected'}>Con importes</option></select></label></div>
      <fieldset id="fila-partes"><legend>Para quién es</legend><div class="grupo">${gente.map((p) => `<label><span class="cual">${esc(nombrePersona(en, p.id))}</span><input type="checkbox" name="va-${p.id}" ${!partes || partes[p.id] ? 'checked' : ''}><input name="de-${p.id}" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${partes?.[p.id] ? aTexto(partes[p.id]) : ''}"></label>`).join('')}</div><p class="nota bajo" id="reparte" aria-live="polite"></p></fieldset>
      <p class="nota bajo" id="del-bote">Sale del dinero común, a partes iguales entre todos. Nadie debe nada a nadie.</p>`;
    ajustarReparto();
  };
  const guardarGasto = (c, en, gasto) => {
    const partes = leerPartes(c, en, gasto.importe), paga = c.paga.value;
    if (Object.values(partes).includes(null)) return 'Hay una parte mal escrita.';
    if (!Object.keys(partes).length) return 'Elige al menos una persona.';
    if (Object.values(partes).reduce((s, n) => s + n, 0) !== gasto.importe) return 'Las partes no suman el importe.';
    if (paga === en.yo && !c.cuenta.value) return 'Elige de qué cuenta salió.';
    const id = g ? previo.id : crypto.randomUUID();
    const ok = guardar((d) => {
      if (elegida && normalizar(gasto.desc)) d.reglas[`gasto:${normalizar(gasto.desc)}`] = gasto.cat;
      const x = d.grupos.find((y) => y.id === en.id);
      anotar(x, { id, tipo: 'gasto', ...gasto, paga, partes });
      if (paga === x.yo) x.cuentas[id] = c.cuenta.value; else delete x.cuentas[id];
      if (mov && !g) d.movs = d.movs.filter((m) => m.id !== mov.id); // un gasto mío que pasa a ser compartido
    });
    if (!ok) return 'No se ha podido guardar.';
    if (!previo && paga === en.yo) recordarCuenta(c.cuenta.value);
    aviso('Gasto compartido guardado');
    sincronizar();
  };
  if (compartible) form.elements.grupo.onchange = pintarReparto;
  form.addEventListener('input', ajustarReparto);
  if (g) pintarReparto();
  form.elements.fecha.oninput = (e) => e.target.removeAttribute('data-hoy'); // elegida a mano: ya no cambia
  let elegida = false;
  if (!trans) {
    form.elements.cat.onchange = (e) => {
      elegida = true;
      $('#otra').hidden = e.target.value !== '+';
      if (e.target.value === '+') form.elements.otra.focus();
    };
    if (!previo) form.elements.desc.oninput = (e) => { if (!elegida) form.elements.cat.value = sugerirCategoria(e.target.value, tipo, datos.reglas); };
  }
}

// Icono, emoji propio y color. Se lee con leerIcono().
function elegirIcono(actual, color) {
  const propio = ultimoEmoji(actual);
  const colores = [...new Set([color, ...COLORES])];
  return `<div class="selector" style="--elegido:${color}"><fieldset><legend>Color</legend><div class="colores">${colores.map((c, i) => `<label style="--c:${c}"><input type="radio" name="color" value="${c}" aria-label="Color ${i + 1}" ${c === color ? 'checked' : ''}></label>`).join('')}</div></fieldset>
    <div class="grupo"><label>Emoji propio<input name="emoji" class="campo-emoji" autocomplete="off" placeholder="Teclado de emojis" value="${propio}"></label></div>
    <fieldset><legend>O un icono</legend><div class="iconos">${ICONOS.map((i) => `<label><input type="radio" name="icono" value="${i}" aria-label="Icono ${i}" ${i === actual ? 'checked' : ''}>${icono(i, 'var(--elegido)')}</label>`).join('')}</div></fieldset></div>`;
}
const leerIcono = (f, defecto) => ({ icono: f.emoji.value || f.icono.value || defecto, color: f.color.value });

function hojaCategoria(tipo, cat) {
  const lista = recientes(contados().filter((m) => m.tipo === tipo && m.cat === cat));
  abrirHoja(cat, `<p class="cuantos"><b>${eur(lista.reduce((s, m) => s + mio(m), 0))}</b><span class="nota">${lista.length === 1 ? '1 movimiento' : `${lista.length} movimientos`} en ${nombreMes(mes)}</span></p>
    <ul class="caja lista entera">${lista.map((m) => filaMov(m, `${corta(m.fecha)} · ${donde(m)}`)).join('')}</ul>
    <button type="button" class="secundario" data-a="estilo" data-tipo="${tipo}" data-cat="${esc(cat)}">Cambiar icono y color</button>`, () => {}, null);
}

function hojaEstilo(tipo, cat) {
  const [ico, color] = estiloCategoria(tipo, cat, datos.estilos);
  abrirHoja(cat, elegirIcono(ico, color), (f) => {
    if (!guardar((d) => { d.estilos[`${tipo}:${cat}`] = leerIcono(f, 'etiqueta'); })) return 'No se ha podido guardar.';
    aviso('Categoría guardada');
  });
}

function sobraAhora(s) {
  const r = resumenSobrante(s, hechos(delMes(hoy().slice(0, 7))), datos.cuentas.length);
  return r.ingresos - r.gastos;
}

function hojaSobrante() {
  if (datos.cuentas.length < 2) return aviso('Para el ahorro necesitas al menos dos cuentas');
  const todas = datos.cuentas.map((c) => c.id);
  const s = datos.sobrante ?? { origen: todas[0], destino: todas[1], ingresos: todas, gastos: todas };
  const lista = (campo) => `<div class="grupo">${datos.cuentas.map((c) => `<label><span class="cual">${icono(c.icono, colorCuenta(c))}${esc(c.nombre)}</span><input type="checkbox" name="${campo}" value="${esc(c.id)}" ${s[campo].includes(c.id) ? 'checked' : ''}></label>`).join('')}</div>`;
  const form = abrirHoja('Ahorro de fin de mes', `
    <fieldset><legend>Sumar los ingresos de</legend>${lista('ingresos')}</fieldset>
    <fieldset><legend>Restar los gastos de</legend>${lista('gastos')}</fieldset>
    <fieldset><legend>Transferir lo que sobre</legend><div class="grupo"><label>Desde<select name="origen">${opciones(s.origen)}</select></label>
      <label>Hacia<select name="destino">${opciones(s.destino)}</select></label></div></fieldset>
    <p class="caja" id="previo" aria-live="polite"></p>
    <p class="nota">Se apunta con fecha del día 1 del mes siguiente. Si no sobra nada, no se apunta nada. Libreta solo lo apunta: el dinero de verdad lo mueves tú en tu banco.</p>`,
  (f) => {
    const nuevo = leer();
    if (!nuevo.ingresos.length) return 'Elige al menos una cuenta para sumar ingresos.';
    if (nuevo.origen === nuevo.destino) return 'Elige dos cuentas distintas para transferir.';
    if (!guardar((d) => { d.sobrante = { ...nuevo, desde: datos.sobrante?.desde ?? hoy().slice(0, 7) }; })) return 'No se ha podido guardar.';
    aviso('Ahorro de fin de mes activado');
  });
  const marcadas = (campo) => [...form.querySelectorAll(`[name=${campo}]:checked`)].map((x) => x.value);
  const leer = () => ({ origen: form.elements.origen.value, destino: form.elements.destino.value, ingresos: marcadas('ingresos'), gastos: marcadas('gastos') });
  form.onchange = () => {
    const sobra = sobraAhora(leer());
    form.querySelector('#previo').textContent = sobra > 0 ? `Con lo que llevas este mes se pasarían ${eur(sobra)}.` : 'Con lo que llevas este mes no sobra nada.';
  };
  form.onchange();
}

function hojaCuenta(c) {
  const actual = c ? saldo(datos, c.id, hoy()) : 0;
  const usada = c && ([datos.sobrante?.origen, datos.sobrante?.destino].includes(c.id) || [...todos(datos), ...datos.frecuentes].some((m) => m.cuenta === c.id || m.destino === c.id));
  const form = abrirHoja(c ? 'Editar cuenta' : 'Nueva cuenta', `
    <label class="cantidad">Saldo actual en euros<input class="importe" name="saldo" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${c ? aTexto(actual) : ''}"></label>
    <div class="grupo"><label>Nombre<input name="nombre" maxlength="40" autocomplete="off" placeholder="Cuenta corriente" value="${esc(c?.nombre ?? '')}"></label>
    <label>Cuenta remunerada<input type="checkbox" name="remunerada" ${c?.interes ? 'checked' : ''}></label></div>
    <div id="tasas" ${c?.interes ? '' : 'hidden'}><div class="grupo"><label>TIN %<input name="tin" inputmode="decimal" autocomplete="off" placeholder="2,00" value="${c?.interes ? aTexto(c.interes.tin) : ''}"></label>
      <label>TAE %<input name="tae" inputmode="decimal" autocomplete="off" placeholder="2,02" value="${c?.interes ? aTexto(c.interes.tae) : ''}"></label></div>
      <fieldset><legend>Cómo te paga el banco</legend><div class="grupo">
        <label>Me retiene el 19 %<input type="radio" name="retencion" value="si" ${c?.interes?.retencion === false ? '' : 'checked'}></label>
        <label>Me lo paga íntegro<input type="radio" name="retencion" value="no" ${c?.interes?.retencion === false ? 'checked' : ''}></label></div></fieldset></div>
    ${elegirIcono(c?.icono ?? 'banco', c?.color ?? COLORES[0])}
    ${c ? usada ? '<p class="nota">No se puede borrar porque tiene movimientos o se usa en el ahorro de fin de mes.</p>' : `<button type="button" class="borrar" data-a="borrar-cuenta" data-id="${esc(c.id)}">Borrar cuenta</button>` : ''}`,
  (f) => {
    const nombre = f.nombre.value.trim();
    // Si no se toca, el saldo se queda como está, aunque sea negativo.
    const nuevo = c && f.saldo.value === aTexto(actual) ? actual : aCentimos(f.saldo.value || '0');
    if (!nombre) return 'Ponle un nombre a la cuenta.';
    if (nuevo === null) return 'Escribe un saldo válido, por ejemplo 1250,00.';
    let interes;
    if (f.remunerada.checked) {
      const tin = aCentimos(f.tin.value), tae = aCentimos(f.tae.value);
      if (!tin || !tae || tin > 10000 || tae > 10000) return 'Escribe el TIN y el TAE, por ejemplo 2,00 y 2,02.';
      interes = { tin, tae, retencion: f.retencion.value === 'si', desde: c?.interes?.desde ?? hoy().slice(0, 7) };
    }
    const ok = guardar((d) => {
      let x = d.cuentas.find((y) => y.id === c?.id);
      if (!x) {
        x = { id: crypto.randomUUID(), inicial: 0 };
        // Si el ahorro contaba con todas las cuentas, también con la nueva.
        if (d.sobrante) for (const l of [d.sobrante.ingresos, d.sobrante.gastos]) if (l.length === d.cuentas.length) l.push(x.id);
        d.cuentas.push(x);
      }
      Object.assign(x, { nombre, ...leerIcono(f, 'banco'), inicial: x.inicial + nuevo - actual });
      if (interes) x.interes = interes; else delete x.interes;
    });
    if (!ok) return 'No se ha podido guardar.';
    aviso('Cuenta guardada');
  });
  const { remunerada, tin, tae } = form.elements;
  remunerada.onchange = () => { $('#tasas').hidden = !remunerada.checked; };
  // Al escribir uno se calcula el otro, salvo que ya lo hayas escrito tú.
  let tinPuesto = Boolean(c?.interes), taePuesto = tinPuesto;
  tin.oninput = () => { tinPuesto = true; const v = aCentimos(tin.value); if (!taePuesto) tae.value = v === null ? '' : aTexto(taeDeTin(v)); };
  tae.oninput = () => { taePuesto = true; const v = aCentimos(tae.value); if (!tinPuesto) tin.value = v === null ? '' : aTexto(tinDeTae(v)); };
}

const llave = () => JSON.parse(localStorage.getItem(CLAVE_LLAVE));

function hojaAjustes() {
  const ultima = localStorage.getItem(CLAVE_COPIA);
  const lista = llave();
  const form = abrirHoja('Ajustes', `
    <div class="grupo"><label>Tu nombre<input name="nombre" maxlength="30" autocomplete="given-name" value="${esc(localStorage.getItem(CLAVE_NOMBRE) ?? '')}"></label></div>
    <fieldset><legend>Color de la app</legend><div class="temas">${Object.entries(TEMAS).map(([t, n]) => `<button type="button" data-a="tema" data-tema="${t}" aria-pressed="${t === document.documentElement.dataset.tema}"><i></i>${n}</button>`).join('')}</div></fieldset>
    <div><div class="grupo"><label>Pedir Face ID al entrar<input type="checkbox" name="cerrojo" ${cerradura() ? 'checked' : ''} ${lista ? '' : 'disabled'}></label></div>
      <p class="nota bajo">${!lista ? 'Para activarlo, primero elige una contraseña aquí abajo. Servirá si Face ID falla.' : cerradura() && !cerradura().id ? 'Ahora se pide solo la contraseña. Para usar Face ID, desactívalo y vuelve a activarlo.' : 'Si Face ID falla, podrás entrar con tu contraseña de Libreta.'}</p></div>
    <section class="caja"><h2 class="lema">Copia de seguridad</h2>
      <p class="hueco">${lista ? `El archivo va cifrado: sin tu contraseña no se puede leer. Guárdalo en Archivos, dentro de iCloud Drive. ${ultima ? `Última copia: ${fechaTexto(ultima, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Aún no has hecho ninguna.'}` : 'Primero elige una contraseña. Sin ella nadie podrá leer tus copias.'}</p>
      ${lista ? '<button type="button" class="secundario" data-a="copia">Guardar copia</button>' : ''}
      <button type="button" class="secundario" data-a="contrasena">${lista ? 'Cambiar contraseña' : 'Elegir contraseña'}</button>
      <button type="button" class="secundario" data-a="restaurar">Importar una copia</button></section>`,
  () => {}, null);
  // Se guarda al salir del campo, para no perderlo si se pulsa otro botón de esta hoja.
  form.elements.cerrojo.onchange = (e) => (e.target.checked ? activarCerrojo() : quitarCerrojo());
  form.elements.nombre.onchange = (e) => { localStorage.setItem(CLAVE_NOMBRE, e.target.value.trim()); pintar(); };
}

// ---- Bloqueo al entrar ----
const cerradura = () => (llave() ? JSON.parse(localStorage.getItem(CLAVE_CERROJO)) : null);
const a64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
const de64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const azar = () => crypto.getRandomValues(new Uint8Array(32));

// Face ID lo comprueba el propio iPhone; no interviene ningún servidor.
async function activarCerrojo() {
  let id = null;
  try {
    const c = await navigator.credentials.create({ publicKey: {
      challenge: azar(), rp: { name: 'Libreta' },
      user: { id: new TextEncoder().encode('nuevalibreta'), name: 'Libreta 2', displayName: 'Libreta 2' }, // fijo: al reactivar sustituye a la anterior
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }, timeout: 60000,
    } });
    id = a64(c.rawId);
  } catch {
    if (!confirm('No se ha podido activar Face ID. ¿Quieres que Libreta pida solo tu contraseña al entrar?')) return hojaAjustes();
  }
  localStorage.setItem(CLAVE_CERROJO, JSON.stringify({ id }));
  hojaAjustes();
  aviso('Bloqueo activado');
}
function quitarCerrojo() {
  localStorage.removeItem(CLAVE_CERROJO);
  hojaAjustes();
  aviso('Bloqueo desactivado');
}

let peticion = null, ultimaPeticion = 0;
async function pedirCara(tocado) {
  peticion?.abort();
  const esta = peticion = new AbortController();
  try {
    const r = await navigator.credentials.get({ signal: esta.signal, publicKey: {
      challenge: azar(), allowCredentials: [{ type: 'public-key', id: de64(cerradura().id), transports: ['internal'] }], userVerification: 'required', timeout: 60000,
    } });
    // Bit 4: el iPhone ha comprobado que eres tú, no solo que has tocado la pantalla.
    if (!(new Uint8Array(r.response.authenticatorData)[32] & 4)) throw new Error('Sin verificar');
    abrirCerrojo();
  } catch {
    if (tocado && peticion === esta) cerrojo.querySelector('.error').textContent = 'No se ha podido comprobar. Inténtalo otra vez o usa tu contraseña.';
  } finally {
    if (peticion === esta) { peticion = null; ultimaPeticion = Date.now(); }
  }
}
// Al volver a la app se pide solo, salvo que se acabe de cancelar o se esté escribiendo la contraseña.
function pedirSolo() {
  if (cerrojo.open && cerradura()?.id && !peticion && $('#con-clave').hidden && Date.now() - ultimaPeticion > 1500) pedirCara(false);
}
function bloquear() {
  const c = cerradura();
  if (!c || cerrojo.open) return;
  cerrojo.innerHTML = `${icono('candado')}<h2 id="cerrado">Libreta está bloqueada</h2>
    ${c.id ? '<button class="principal" data-a="cara">Entrar con Face ID</button><button class="enlace" data-a="usar-clave">Usar contraseña</button>' : ''}
    <form id="con-clave" novalidate ${c.id ? 'hidden' : ''}><div class="grupo"><label>Contraseña<input type="password" name="clave" autocomplete="current-password"></label></div><button class="principal">Entrar</button></form>
    <p class="error" role="alert"></p>`;
  $('#con-clave').onsubmit = async (e) => {
    e.preventDefault();
    const boton = e.target.querySelector('button');
    if (boton.disabled) return;
    const fallos = JSON.parse(localStorage.getItem(CLAVE_FALLOS)) ?? { n: 0, hasta: 0 };
    const espera = fallos.hasta - Date.now();
    if (espera > 0 && espera <= 60000) { cerrojo.querySelector('.error').textContent = 'Demasiados intentos. Espera un minuto.'; return; }
    boton.disabled = true;
    const bien = await esContrasena(e.target.elements.clave.value, llave());
    boton.disabled = false;
    if (bien) localStorage.removeItem(CLAVE_FALLOS);
    else localStorage.setItem(CLAVE_FALLOS, JSON.stringify({ n: fallos.n + 1, hasta: (fallos.n + 1) % 5 ? 0 : Date.now() + 60000 })); // cinco intentos por minuto
    if (bien) abrirCerrojo();
    else cerrojo.querySelector('.error').textContent = 'La contraseña no es correcta.';
  };
  cerrojo.showModal();
}
function abrirCerrojo() {
  peticion?.abort();
  cerrojo.close();
  cerrojo.innerHTML = '';
}
cerrojo.addEventListener('cancel', (e) => e.preventDefault());
cerrojo.addEventListener('close', () => { if (cerrojo.innerHTML && !cerrojo.open) cerrojo.showModal(); }); // cerrado sin desbloquear

function hojaContrasena() {
  abrirHoja('Contraseña de Libreta', `
    <p>Protege tus copias y sirve para entrar si activas el bloqueo. Apúntala en un lugar seguro, como la app Contraseñas. <b>Si la olvidas, nadie podrá recuperar tus copias ni entrar si Face ID falla.</b></p>
    <div class="grupo"><label>Contraseña<input type="password" name="una" placeholder="10 caracteres o más" autocomplete="new-password"></label>
    <label>Repítela<input type="password" name="dos" autocomplete="new-password"></label></div>
    <p class="nota">Las copias que ya tengas seguirán usando la contraseña anterior.</p>`,
  async (f) => {
    if (f.una.value.length < 10) return 'Usa al menos 10 caracteres.';
    if (f.una.value !== f.dos.value) return 'Las dos contraseñas no coinciden.';
    localStorage.setItem(CLAVE_LLAVE, JSON.stringify(await crearLlave(f.una.value)));
    hojaAjustes();
    aviso('Contraseña guardada');
  });
}

async function hacerCopia() {
  const nombre = `libreta-${hoy()}.txt`;
  const f = new File([await cifrar(aCSV(datos, hoy()), llave())], nombre, { type: 'text/plain' });
  try {
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: nombre });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
  } catch (e) {
    if (e.name !== 'AbortError') alert('No se ha podido guardar la copia. Inténtalo de nuevo.');
    return;
  }
  localStorage.setItem(CLAVE_COPIA, hoy());
  hoja.close();
  pintar();
  aviso('Copia hecha');
}

archivo.onchange = async () => {
  const f = archivo.files[0];
  archivo.value = '';
  if (!f) return;
  const copia = f.size > 20e6 ? '' : await f.text().catch(() => ''); // una copia ocupa mucho menos
  if (!esCopia(copia)) return alert('Ese archivo no es una copia de Libreta. Tus datos no han cambiado.');
  abrirHoja('Importar una copia', '<p>Escribe la contraseña que usabas cuando hiciste esa copia.</p><div class="grupo"><label>Contraseña<input type="password" name="una" autocomplete="current-password"></label></div>', async (c) => {
    let nuevo, abierta;
    try {
      abierta = await descifrar(copia, c.una.value);
      nuevo = deCSV(abierta.texto);
    } catch {
      return 'La contraseña no es correcta o el archivo está dañado. Tus datos no han cambiado.';
    }
    if (!confirm(`La copia tiene ${nuevo.cuentas.length} cuentas y ${nuevo.movs.length} movimientos. Sustituirá todo lo que hay ahora en la app. ¿Continuar?`)) return 'No se ha importado nada.';
    if (!guardar((d) => { Object.assign(d, nuevo); })) return 'No se ha podido guardar.';
    ilegible = false;
    localStorage.setItem(CLAVE_LLAVE, JSON.stringify(abierta.llave));
    ponerAlDia();
    sincronizar();
    aviso('Copia importada');
  }, 'Importar');
};

function borrar(lista, id, pregunta) {
  if (!confirm(pregunta)) return;
  if (guardar((d) => {
    d[lista] = d[lista].filter((x) => x.id !== id);
    if (lista === 'cuentas') for (const g of d.grupos) for (const x in g.cuentas) if (g.cuentas[x] === id) delete g.cuentas[x];
    if (lista === 'cuentas' && d.sobrante) for (const l of ['ingresos', 'gastos']) d.sobrante[l] = d.sobrante[l].filter((x) => x !== id);
  })) { hoja.close(); aviso('Borrado'); }
}

function abrirMenu(si) {
  if (si) $('#aviso').textContent = '';
  menu.hidden = !si;
  $('#mas').setAttribute('aria-expanded', si);
}

function irA(t, m) {
  const cambia = t !== tab;
  tab = t; mes = m; busca = ''; ordenando = false; cuantos = TANDA;
  pintar();
  vista.scrollTo(0, 0);
  if (cambia && !matchMedia('(prefers-reduced-motion: reduce)').matches) vista.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
}

const ACCIONES = {
  menu: () => abrirMenu(menu.hidden),
  nuevo: (b) => hojaMov(b.tipo),
  tab: (b) => { irA(b.tab, hoy().slice(0, 7)); if (b.tab === 'compartido') sincronizar(); },
  'nuevo-grupo': hojaGrupo,
  unirse: hojaUnirse,
  'ver-grupo': (b) => { grupoVisto = b.id; cuantos = TANDA; pintar(); },
  'ajustes-grupo': hojaAjustesGrupo,
  invitar,
  'salir-grupo': salirGrupo,
  'gasto-grupo': () => {
    hojaMov('gasto');
    const s = hoja.querySelector('[name=grupo]');
    if (s) { s.value = grupoActual().id; s.onchange(); }
  },
  aportar: () => hojaAporte(grupoActual()),
  saldar: (b) => hojaPago(grupoActual(), { de: b.de, a: b.aQuien, importe: Number(b.importe) }),
  cosa: (b) => editarCosa(grupoActual(), grupoActual().cosas.find((x) => x.id === b.id)),
  'borrar-cosa': (b) => {
    if (!confirm('¿Borrarlo para todo el grupo? No se puede deshacer.')) return;
    if (guardar((d) => { const g = d.grupos.find((x) => x.id === b.grupo); anotar(g, { id: b.id, borrado: true }); delete g.cuentas[b.id]; })) { hoja.close(); aviso('Borrado'); sincronizar(); }
  },
  'ver-mes': () => irA('movimientos', mes),
  'ver-analisis': () => irA('analisis', mes),
  categoria: (b) => hojaCategoria(b.tipo, b.cat),
  clase: (b) => { clase = b.tipo; pintar(); },
  estilo: (b) => hojaEstilo(b.tipo, b.cat),
  sobrante: hojaSobrante,
  'alternar-sobrante': (b, el) => {
    if (!datos.sobrante) { el.checked = false; return hojaSobrante(); } // se activa al guardar
    if (guardar((d) => { d.sobrante = null; })) aviso('Ahorro de fin de mes desactivado');
    else el.checked = true;
  },
  ordenar: () => { ordenando = !ordenando; pintar(); },
  mover: (b) => {
    guardar((d) => { const i = d.cuentas.findIndex((c) => c.id === b.id); d.cuentas.splice(i + Number(b.n), 0, ...d.cuentas.splice(i, 1)); });
    [...vista.querySelectorAll('[data-a=mover]')].find((x) => x.dataset.id === b.id && x.dataset.n === b.n)?.focus();
  },
  punto: (b, el) => {
    $('#lectura').innerHTML = b.texto; // solo el mes y la cifra, nada que se escriba a mano
    vista.querySelectorAll('.linea button').forEach((x) => x.setAttribute('aria-pressed', x === el));
  },
  tema: (b, el) => {
    localStorage.setItem(CLAVE_TEMA, b.tema);
    document.documentElement.dataset.tema = b.tema;
    hoja.querySelectorAll('[data-a=tema]').forEach((x) => x.setAttribute('aria-pressed', x === el));
  },
  mes: (b) => { mes = moverMes(mes, Number(b.n)); pintar(); },
  'elegir-mes': (b) => hojaMes(Number(b.anio)),
  'poner-mes': (b) => { mes = b.mes; hoja.close(); pintar(); },
  filtro: (b) => { if (!b.id) filtro.clear(); else if (!filtro.delete(b.id)) filtro.add(b.id); pintar(); },
  'ver-mas': () => { cuantos += TANDA; pintar(); },
  'ver-frec': () => { todosFrecuentes = !todosFrecuentes; pintar(); },
  cerrar: () => hoja.close(),
  'nueva-cuenta': () => hojaCuenta(),
  'editar-cuenta': (b) => hojaCuenta(cuenta(b.id)),
  'editar-mov': (b) => { const m = todos(datos).find((x) => x.id === b.id); if (m.comp) { const { g, x } = cosaDe(m.comp); editarCosa(g, x); } else hojaMov(m.tipo, m); },
  'editar-frec': (b) => { const f = datos.frecuentes.find((x) => x.id === b.id); if (f.tipo === 'aporte') hojaAporte(datos.grupos.find((g) => g.id === f.destino), null, f); else hojaMov(f.tipo, null, f); },
  'borrar-mov': (b) => borrar('movs', b.id, '¿Borrar este movimiento? No se puede deshacer.'),
  'borrar-frec': (b) => borrar('frecuentes', b.id, '¿Dejar de repetirlo? Los movimientos ya apuntados se conservan.'),
  'borrar-cuenta': (b) => borrar('cuentas', b.id, '¿Borrar esta cuenta? No se puede deshacer.'),
  cara: () => pedirCara(true),
  'usar-clave': (b, el) => { peticion?.abort(); el.hidden = true; $('#con-clave').hidden = false; cerrojo.querySelector('input').focus(); },
  ojo: () => {
    if (oculto()) localStorage.removeItem(CLAVE_OCULTO); else localStorage.setItem(CLAVE_OCULTO, '1');
    pintar();
    $('[data-a=ojo]').focus({ preventScroll: true });
  },
  ajustes: hojaAjustes,
  contrasena: hojaContrasena,
  copia: hacerCopia,
  restaurar: () => archivo.click(),
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (b?.dataset.a !== 'menu') abrirMenu(false);
  if (b && !(ilegible && !['restaurar', 'cerrar', 'cara', 'usar-clave'].includes(b.dataset.a))) ACCIONES[b.dataset.a](b.dataset, b);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrirMenu(false); });
vista.addEventListener('input', (e) => {
  if (e.target.id !== 'buscar') return;
  busca = e.target.value;
  cuantos = TANDA;
  $('#selector').hidden = Boolean(normalizar(busca));
  $('#totales').innerHTML = totales();
  $('#resultados').innerHTML = resultados(); // sin repintar el campo, para no perder el teclado
});
hoja.addEventListener('change', (e) => {
  if (e.target.name !== 'suma') return;
  const cuentas = [...hoja.querySelectorAll('[name=suma]')];
  if (!cuentas.some((x) => x.checked)) { e.target.checked = true; return; } // siempre suma alguna
  localStorage.setItem(CLAVE_FUERA, JSON.stringify(cuentas.filter((x) => !x.checked).map((x) => x.value)));
  pintar();
});
// El emoji y el icono se excluyen: vale lo último que se toque.
hoja.addEventListener('input', (e) => {
  const { name, value, form } = e.target;
  if (name === 'color') form.querySelector('.selector').style.setProperty('--elegido', value);
  else if (name === 'icono') form.elements.emoji.value = '';
  else if (name === 'emoji') {
    e.target.value = ultimoEmoji(value);
    if (e.target.value) form.querySelectorAll('[name=icono]').forEach((x) => { x.checked = false; });
  }
});
// Solo números y una coma con dos decimales, también con teclado físico o al pegar.
hoja.addEventListener('input', (e) => {
  if (!e.target.matches('[inputmode=decimal]')) return;
  const v = e.target.value;
  const pegado = e.inputType === 'insertFromPaste' ? aCentimos(v) : null;
  const [entero, ...resto] = v.replace(/[^\d.,]/g, '').replaceAll('.', ',').split(',');
  const limpio = pegado !== null ? aTexto(pegado) : entero.slice(0, 9) + (resto.length ? `,${resto.join('').slice(0, 2)}` : '');
  if (limpio !== v) e.target.value = limpio;
});
// iOS mantiene la app en memoria varios días: al volver, o a medianoche, se pasa al día y mes nuevos y se revisan los frecuentes.
function revisarDia() {
  const m = hoy().slice(0, 7);
  if (mes === mesActual) mes = m;
  mesActual = m;
  diaActual = hoy();
  const fecha = hoja.querySelector('[data-hoy]'); // un gasto a medias sin fecha elegida pasa a hoy
  if (hoja.open && fecha) fecha.value = diaActual;
  ponerAlDia();
}
setInterval(() => { if (!document.hidden && hoy() !== diaActual) revisarDia(); }, 5000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return bloquear(); // al salir, para que no se vea nada al volver
  pedirSolo();
  revisarDia();
  actualizar();
  sincronizar();
});

try {
  const crudo = localStorage.getItem(CLAVE);
  if (crudo) datos = validar(JSON.parse(crudo));
} catch {
  ilegible = true;
}
if (!localStorage.getItem(CLAVE_DESDE)) localStorage.setItem(CLAVE_DESDE, hoy());
bloquear();
if (ilegible) pintar(); else ponerAlDia();
sincronizar();
pedirSolo();
navigator.storage?.persist?.();
// Descarga los archivos de la app. Aparte de esto, solo usan la red los grupos compartidos (nube.js). Si falla, se reintenta al volver a ella o al recuperar la conexión.
const actualizar = () => navigator.serviceWorker?.register('sw.js').then((r) => r.update()).catch(() => {});
addEventListener('online', actualizar);
actualizar();
