// Cálculos puros. Importes en céntimos enteros y fechas como 'AAAA-MM-DD'.

// Cada categoría: [icono de iconos.js, color].
export const CATEGORIAS = {
  gasto: {
    Supermercado: ['carrito', '#6fd08c'], Restaurantes: ['cubiertos', '#f2a65a'], Transporte: ['coche', '#6cb4f0'],
    Vivienda: ['casa', '#c9a27a'], Suministros: ['bombilla', '#f0d264'], Compras: ['bolsa', '#c98be0'],
    Ocio: ['entrada', '#f07f8f'], Suscripciones: ['tele', '#9a93f0'], Salud: ['corazon', '#f28b82'],
    Deporte: ['pesa', '#5fd0c5'], Viajes: ['avion', '#7fc8f5'], Educación: ['libro', '#e0b36c'],
    'Impuestos y comisiones': ['recibo', '#a9b8ae'], 'Otros gastos': ['caja', '#a9b8ae'],
  },
  ingreso: {
    Nómina: ['billete', '#34d06f'], 'Bizum y amigos': ['personas', '#5fd0c5'], Ventas: ['etiqueta', '#f2a65a'],
    Devoluciones: ['volver', '#f07fa0'], Intereses: ['grafica', '#6cb4f0'], Ayudas: ['banco', '#e0b36c'],
    Regalos: ['regalo', '#c98be0'], 'Otros ingresos': ['moneda', '#a9d86e'],
  },
};

// Manda lo que haya elegido el usuario; las categorías escritas por él empiezan con una etiqueta.
export function estiloCategoria(tipo, cat, estilos = {}) {
  const e = estilos[`${tipo}:${cat}`];
  return e ? [e.icono, e.color] : (Object.hasOwn(CATEGORIAS[tipo], cat) ? CATEGORIAS[tipo][cat] : ['etiqueta', '#8fd3b0']);
}

export function categorias(datos, tipo) {
  const propias = [...todos(datos), ...datos.frecuentes].filter((m) => m.tipo === tipo).map((m) => m.cat);
  return [...new Set([...Object.keys(CATEGORIAS[tipo]), ...propias.sort((a, b) => a.localeCompare(b, 'es'))])];
}

// Se comparan palabras completas, sin acentos: «gas» no coincide con «gasolina».
const PALABRAS = {
  gasto: {
    Supermercado: 'mercadona,lidl,carrefour,aldi,eroski,dia,alcampo,consum,hipercor,bm,supermercado,super,fruteria,panaderia,carniceria,pescaderia',
    Restaurantes: 'restaurante,bar,cafe,cafeteria,cena,comida,desayuno,almuerzo,cerveza,cervezas,copas,pizza,kebab,hamburguesa,mcdonalds,burger king,telepizza,glovo,just eat,uber eats,pintxos,tapas',
    Suscripciones: 'netflix,spotify,hbo,disney,prime,icloud,youtube,dazn,suscripcion,chatgpt,claude',
    Transporte: 'gasolina,gasolinera,diesel,repsol,cepsa,bp,metro,bus,autobus,tren,renfe,taxi,uber,cabify,parking,aparcamiento,peaje,bilbobus,bizkaibus,barik,taller',
    Vivienda: 'alquiler,hipoteca,comunidad,ikea,leroy merlin,muebles',
    Suministros: 'luz,agua,gas,electricidad,internet,fibra,telefono,movil,iberdrola,endesa,naturgy,movistar,vodafone,orange,euskaltel,digi',
    Salud: 'farmacia,medico,dentista,hospital,clinica,gafas,optica,fisio,psicologo',
    Deporte: 'gimnasio,gym,padel,futbol,decathlon,piscina',
    Viajes: 'vuelo,vuelos,hotel,airbnb,booking,ryanair,vueling,iberia,viaje,hostal',
    Educación: 'universidad,matricula,curso,libro,libros,academia,colegio,master',
    Ocio: 'cine,concierto,entradas,teatro,museo,fiesta,discoteca,steam,playstation,juego,videojuego',
    Compras: 'amazon,zara,ropa,zapatos,zapatillas,zalando,aliexpress,shein,temu,primark,el corte ingles,mediamarkt,regalo,peluqueria',
    'Impuestos y comisiones': 'impuesto,impuestos,hacienda,multa,comision,ibi,seguro',
  },
  ingreso: {
    Nómina: 'nomina,salario,sueldo,paga',
    'Bizum y amigos': 'bizum',
    Ventas: 'venta,wallapop,vinted',
    Devoluciones: 'devolucion,reembolso',
    Intereses: 'intereses,interes,dividendo,dividendos',
    Ayudas: 'beca,ayuda,subsidio,paro,pension',
    Regalos: 'regalo,cumpleanos,navidad',
  },
};

export const vacio = () => ({ v: 1, cuentas: [], movs: [], frecuentes: [], reglas: {}, estilos: {}, sobrante: null, grupos: [] });

export const normalizar = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export function sugerirCategoria(desc, tipo, reglas) {
  const n = normalizar(desc);
  const clave = `${tipo}:${n}`;
  if (Object.hasOwn(reglas, clave)) return reglas[clave];
  for (const [cat, lista] of Object.entries(PALABRAS[tipo])) {
    if (lista.split(',').some((p) => ` ${n} `.includes(` ${p} `))) return cat;
  }
  return '';
}

export function aCentimos(texto) {
  let t = texto.replace(/[\s€]/g, '');
  if (t.includes(',')) {
    if (!/^(\d+|\d{1,3}(\.\d{3})+),\d{1,2}$/.test(t)) return null;
    t = t.replaceAll('.', '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replaceAll('.', '');
  }
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

export const fechaLocal = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const iso = (a, m, d) => new Date(Date.UTC(a, m, d)).toISOString().slice(0, 10);

export function moverMes(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  return iso(a, m - 1 + n, 1).slice(0, 7);
}

// Se calcula siempre desde el inicio para que un día 31 vuelva a ser 31 tras febrero.
export function ocurrencia({ inicio, cada }, k) {
  const [a, m, d] = inicio.split('-').map(Number);
  if (cada === 'semana') return iso(a, m - 1, d + 7 * k);
  const mes = m - 1 + k * (cada === 'año' ? 12 : 1);
  const ultimo = new Date(Date.UTC(a, mes + 1, 0)).getUTCDate();
  return iso(a, mes, Math.min(d, ultimo));
}

// Añade los movimientos vencidos. `n` es el siguiente por generar: así no se duplican.
export function aplicarFrecuentes(datos, hoy) {
  let nuevos = 0;
  for (const f of datos.frecuentes) {
    for (let fecha; (fecha = ocurrencia(f, f.n)) <= hoy; f.n++, nuevos++) {
      const { tipo, importe, cuenta, destino, desc, cat } = f;
      if (tipo === 'aporte') { aportar(datos.grupos.find((g) => g.id === destino), f, fecha); continue; }
      const m = { id: `${f.id}-${fecha}-${crypto.randomUUID()}`, tipo, importe, cuenta, desc, fecha };
      datos.movs.push(tipo === 'transferencia' ? { ...m, destino } : { ...m, cat });
    }
  }
  return nuevos;
}

export function saldo(datos, id, hoy) {
  let s = datos.cuentas.find((c) => c.id === id).inicial;
  for (const m of todos(datos)) {
    if (m.fecha > hoy) continue;
    if (m.cuenta === id) s += m.tipo === 'ingreso' ? m.importe : -m.importe;
    if (m.destino === id) s += m.importe;
  }
  return s;
}

const total = (movs, tipo) => movs.reduce((s, m) => s + (m.tipo === tipo ? mio(m) : 0), 0);
export const resumen = (movs) => ({ ingresos: total(movs, 'ingreso'), gastos: total(movs, 'gasto') });

export function porCategoria(movs, tipo) {
  const t = new Map();
  for (const m of movs) if (m.tipo === tipo && mio(m)) t.set(m.cat, (t.get(m.cat) ?? 0) + mio(m));
  return [...t].sort((x, y) => y[1] - x[1]);
}

// Ahorro de fin de mes: { origen, destino, ingresos, gastos, desde }. Suma los ingresos de unas cuentas y resta los gastos de otras.
// Con todas las cuentas elegidas cuentan también los gastos compartidos que pagó otra persona, que no tienen cuenta.
export const resumenSobrante = (s, movs, cuentas) => ({
  ingresos: total(movs.filter((m) => s.ingresos.includes(m.cuenta)), 'ingreso'),
  gastos: total(movs.filter((m) => s.gastos.includes(m.cuenta) || (!m.cuenta && s.gastos.length === cuentas)), 'gasto'),
});

// TIN y TAE en centésimas de punto (2,50 % = 250), con abono mensual.
export const taeDeTin = (tin) => Math.round(((1 + tin / 120000) ** 12 - 1) * 10000);
export const tinDeTae = (tae) => Math.round(((1 + tae / 10000) ** (1 / 12) - 1) * 120000);

// Abona cada mes terminado: saldo del último día × TIN / 12, menos el 19 % si el banco lo retiene. `desde` es el siguiente mes por abonar.
export function aplicarIntereses(datos, hoy) {
  let nuevos = 0;
  for (const c of datos.cuentas) {
    if (!c.interes) continue;
    for (; c.interes.desde < hoy.slice(0, 7); c.interes.desde = moverMes(c.interes.desde, 1)) {
      const [a, m] = c.interes.desde.split('-').map(Number);
      const fecha = iso(a, m, 0);
      const bruto = Math.round(saldo(datos, c.id, fecha) * c.interes.tin / 120000);
      const importe = bruto - (c.interes.retencion ? Math.round(bruto * 0.19) : 0);
      if (importe <= 0) continue;
      datos.movs.push({ id: crypto.randomUUID(), tipo: 'ingreso', importe, cuenta: c.id, desc: `Intereses ${c.nombre}`, cat: 'Intereses', fecha });
      nuevos++;
    }
  }
  return nuevos;
}

// Cierra los meses terminados: primero los intereses y, el día 1, pasa lo que sobró de `sobrante.origen` a `sobrante.destino`.
export function aplicarMeses(datos, hoy) {
  const s = datos.sobrante;
  let nuevos = 0;
  for (; s && s.desde < hoy.slice(0, 7); s.desde = moverMes(s.desde, 1)) {
    const fecha = `${moverMes(s.desde, 1)}-01`;
    aplicarIntereses(datos, fecha);
    const { ingresos, gastos } = resumenSobrante(s, todos(datos).filter((m) => m.fecha.startsWith(s.desde)), datos.cuentas.length);
    if (ingresos <= gastos) continue;
    datos.movs.push({ id: crypto.randomUUID(), tipo: 'transferencia', importe: ingresos - gastos, cuenta: s.origen, destino: s.destino, desc: 'Ahorro de fin de mes', fecha });
    nuevos++;
  }
  aplicarIntereses(datos, hoy);
  return nuevos;
}

// Total de todas las cuentas al acabar cada mes, un año como mucho. El primer punto, sin mes, son los saldos iniciales.
export function patrimonioMeses(datos, hoy) {
  const actual = hoy.slice(0, 7), tope = moverMes(actual, -11);
  const primero = todos(datos).reduce((a, m) => (m.fecha < a ? m.fecha : a), hoy).slice(0, 7);
  const puntos = primero < tope ? [] : [{ mes: null, total: datos.cuentas.reduce((s, c) => s + c.inicial, 0) }];
  for (let mes = primero < tope ? tope : primero; mes <= actual; mes = moverMes(mes, 1)) {
    const fecha = mes === actual ? hoy : `${mes}-31`;
    puntos.push({ mes, total: datos.cuentas.reduce((s, c) => s + saldo(datos, c.id, fecha), 0) });
  }
  return puntos;
}

const esTexto = (x) => typeof x === 'string';
export const esFecha = (x) => {
  if (!esTexto(x) || !/^(19|20|21)\d\d-\d\d-\d\d$/.test(x)) return false;
  const [a, m, d] = x.split('-').map(Number);
  return m >= 1 && m <= 12 && iso(a, m - 1, d) === x;
};

// Comprueba una copia antes de aceptarla; lanza un error si algo no cuadra.
export function validar(d) {
  const exige = (ok) => { if (!ok) throw new Error('El archivo no es una copia válida de Libreta.'); };
  exige(d && d.v === 1 && [d.cuentas, d.movs, d.frecuentes].every(Array.isArray));
  exige(d.reglas && typeof d.reglas === 'object' && !Array.isArray(d.reglas));
  // Los datos y copias anteriores a esta versión no los traen.
  d.estilos ??= {};
  d.sobrante ??= null;
  d.grupos ??= [];
  exige(typeof d.estilos === 'object' && !Array.isArray(d.estilos));
  // El color acaba dentro de un atributo style: solo se admite #rrggbb.
  const color = (x) => esTexto(x) && /^#[0-9a-f]{6}$/i.test(x);
  const tasa = (x) => Number.isSafeInteger(x) && x >= 0 && x <= 10000;
  const cat = (x) => esTexto(x) && x.trim() !== '';
  const unicos = (l) => l.every((x) => x && esTexto(x.id) && x.id) && new Set(l.map((x) => x.id)).size === l.length;
  exige(unicos(d.cuentas) && unicos(d.movs) && unicos(d.frecuentes));
  exige(d.cuentas.every((c) => esTexto(c.nombre) && esTexto(c.icono) && (c.color === undefined || color(c.color)) && Number.isSafeInteger(c.inicial) &&
    (c.interes === undefined || (tasa(c.interes.tin) && tasa(c.interes.tae) && typeof c.interes.retencion === 'boolean' && esFecha(`${c.interes.desde}-01`)))));
  const ids = new Set(d.cuentas.map((c) => c.id));
  const operacion = (m) =>
    Number.isSafeInteger(m.importe) && m.importe > 0 && ids.has(m.cuenta) && esTexto(m.desc) &&
    (m.tipo === 'transferencia'
      ? ids.has(m.destino) && m.destino !== m.cuenta
      : Object.hasOwn(CATEGORIAS, m.tipo) && cat(m.cat) && m.destino === undefined);
  exige(d.movs.every((m) => operacion(m) && esFecha(m.fecha)));
  // En una aportación periódica al bote, `destino` es el grupo.
  const aporte = (f) => ES_ID.test(f.id) && Number.isSafeInteger(f.importe) && f.importe > 0 && ids.has(f.cuenta) && esTexto(f.desc) && d.grupos.some((g) => g?.id === f.destino);
  exige(Array.isArray(d.grupos) && d.frecuentes.every((f) =>
    (f.tipo === 'aporte' ? aporte(f) : operacion(f)) && esFecha(f.inicio) && ['semana', 'mes', 'año'].includes(f.cada) && Number.isSafeInteger(f.n) && f.n >= 0));
  exige(Object.entries(d.reglas).every(([k, c]) => {
    const tipo = k.split(':')[0];
    return Object.hasOwn(CATEGORIAS, tipo) && cat(c);
  }));
  exige(Object.entries(d.estilos).every(([k, e]) => Object.hasOwn(CATEGORIAS, k.split(':')[0]) && e && esTexto(e.icono) && color(e.color)));
  // Antes salía siempre de «Cuenta corriente», con sus ingresos y los gastos de todas: se convierte tal cual.
  if (d.sobrante && d.sobrante.origen === undefined) {
    const corrientes = d.cuentas.filter((c) => ` ${normalizar(c.nombre)} `.includes(' cuenta corriente ')).map((c) => c.id);
    exige(ids.has(d.sobrante.destino));
    d.sobrante = corrientes.length && corrientes[0] !== d.sobrante.destino ? { ...d.sobrante, origen: corrientes[0], ingresos: corrientes, gastos: [...ids] } : null;
  }
  const s = d.sobrante;
  exige(s === null || (ids.has(s.origen) && ids.has(s.destino) && s.origen !== s.destino && esFecha(`${s.desde}-01`) &&
    [s.ingresos, s.gastos].every((l) => Array.isArray(l) && new Set(l).size === l.length && l.every((id) => ids.has(id)))));
  // Una versión anterior de la app pudo descartar cosas que no entendía: al actualizar se baja todo el grupo otra vez.
  for (const g of d.grupos) if (g && g.formato !== FORMATO) { g.formato = FORMATO; g.hasta = 0; }
  exige(unicos(d.grupos) && d.grupos.every((g) => /^[0-9a-f]{32}$/.test(g.id) && ES_SECRETO.test(g.secreto) && Number.isSafeInteger(g.hasta) &&
    Array.isArray(g.cosas) && g.cosas.every(esCosa) && unicos(g.cosas) && personas(g).some((p) => p.id === g.yo) &&
    Array.isArray(g.pendientes) && g.pendientes.every((id) => g.cosas.some((x) => x.id === id)) &&
    g.cuentas && typeof g.cuentas === 'object' && Object.entries(g.cuentas).every(([x, c]) => ES_ID.test(x) && ids.has(c))));
  return d;
}

export const aTexto = (c) => `${c < 0 ? '-' : ''}${(Math.abs(c) / 100).toFixed(2).replace('.', ',')}`;

// Copia en un solo CSV. Lo anterior a un año se suma al saldo inicial de cada cuenta: el dinero cuadra y ocupa menos.
const COLUMNAS = ['registro', 'id', 'tipo', 'importe', 'cuenta', 'destino', 'descripcion', 'categoria', 'fecha', 'repite', 'hechos', 'icono', 'tin', 'tae', 'retencion', 'desde', 'color'];
const COLUMNAS_ANTES = COLUMNAS.slice(0, -1); // copias hechas antes de poder elegir color

export function aCSV(datos, hoy) {
  const [a, m, d] = hoy.split('-').map(Number);
  const corte = iso(a - 1, m - 1, d);
  const vispera = iso(a - 1, m - 1, d - 1);
  const op = (x) => ({ id: x.id, tipo: x.tipo, importe: aTexto(x.importe), cuenta: x.cuenta, destino: x.destino, descripcion: x.desc, categoria: x.cat });
  const filas = [
    ...datos.cuentas.map((c) => ({ registro: 'cuenta', id: c.id, descripcion: c.nombre, importe: aTexto(saldo({ ...datos, grupos: [] }, c.id, vispera)), icono: c.icono, color: c.color,
      ...(c.interes && { tin: aTexto(c.interes.tin), tae: aTexto(c.interes.tae), retencion: c.interes.retencion ? 'si' : 'no', desde: c.interes.desde }) })),
    ...datos.movs.filter((x) => x.fecha >= corte).map((x) => ({ registro: 'movimiento', ...op(x), fecha: x.fecha })),
    ...datos.frecuentes.map((f) => ({ registro: 'frecuente', ...op(f), fecha: f.inicio, repite: f.cada, hechos: f.n })),
    ...Object.entries(datos.reglas).map(([id, categoria]) => ({ registro: 'regla', id, categoria })),
    ...Object.entries(datos.estilos).map(([id, e]) => ({ registro: 'estilo', id, ...e })),
    ...(datos.sobrante ? [{ registro: 'sobrante', cuenta: datos.sobrante.origen, destino: datos.sobrante.destino, desde: datos.sobrante.desde,
      descripcion: JSON.stringify(datos.sobrante.ingresos), categoria: JSON.stringify(datos.sobrante.gastos) }] : []),
    // Los grupos van enteros: sus gastos no se resumen en el saldo inicial porque volverían a bajar de la nube.
    ...datos.grupos.map((g) => ({ registro: 'grupo', id: g.id, descripcion: JSON.stringify(g) })),
  ];
  const celda = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  // El BOM inicial hace que Excel muestre bien los acentos.
  return '\ufeff' + [COLUMNAS, ...filas.map((f) => COLUMNAS.map((c) => f[c]))].map((f) => f.map(celda).join(';')).join('\r\n') + '\r\n';
}

export function deCSV(texto) {
  const filas = [[]];
  for (const [, celda, fin] of texto.replace(/^\ufeff/, '').matchAll(/("(?:[^"]|"")*"|[^;\r\n]*)(;|\r?\n|$)/g)) {
    filas.at(-1).push(celda.startsWith('"') ? celda.slice(1, -1).replaceAll('""', '"') : celda);
    if (fin !== ';') filas.push([]);
  }
  const [cabecera, ...resto] = filas.filter((f) => f.length > 1);
  if (![COLUMNAS, COLUMNAS_ANTES].some((c) => c.join() === cabecera?.join())) throw new Error('No es una copia de Libreta.');
  const d = vacio();
  for (const fila of resto) {
    if (fila.length !== cabecera.length) throw new Error('Hay una fila incompleta.');
    const x = Object.fromEntries(cabecera.map((c, i) => [c, fila[i]]));
    const abs = aCentimos(x.importe.replace(/^-/, ''));
    const importe = abs && x.importe.startsWith('-') ? -abs : abs;
    // Excel puede cambiar las fechas a dd/mm/aaaa al volver a guardar.
    const fecha = x.fecha.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, '$3-$2-$1');
    const op = { id: x.id, tipo: x.tipo, importe, cuenta: x.cuenta, desc: x.descripcion, ...(['transferencia', 'aporte'].includes(x.tipo) ? { destino: x.destino } : { cat: x.categoria }) };
    if (x.registro === 'cuenta') d.cuentas.push({ id: x.id, nombre: x.descripcion, icono: x.icono, inicial: importe, ...(x.color && { color: x.color }),
      ...(x.desde && { interes: { tin: aCentimos(x.tin), tae: aCentimos(x.tae), retencion: { si: true, no: false }[x.retencion], desde: x.desde } }) });
    else if (x.registro === 'movimiento') d.movs.push({ ...op, fecha });
    else if (x.registro === 'frecuente') d.frecuentes.push({ ...op, cada: x.repite, inicio: fecha, n: /^\d+$/.test(x.hechos) ? Number(x.hechos) : NaN });
    else if (x.registro === 'regla') d.reglas[x.id] = x.categoria;
    else if (x.registro === 'estilo') d.estilos[x.id] = { icono: x.icono, color: x.color };
    else if (x.registro === 'sobrante') d.sobrante = { destino: x.destino, desde: x.desde, ...(x.cuenta && { origen: x.cuenta, ingresos: JSON.parse(x.descripcion), gastos: JSON.parse(x.categoria) }) };
    else if (x.registro === 'grupo') d.grupos.push(JSON.parse(x.descripcion));
    else throw new Error('Hay una fila desconocida.');
  }
  return validar(d);
}

// Busca todas las palabras, sin distinguir acentos ni mayúsculas.
export function buscar(datos, texto) {
  const palabras = normalizar(texto).split(' ');
  const nombre = (id) => datos.cuentas.find((c) => c.id === id)?.nombre ?? '';
  return todos(datos).filter((m) => {
    const t = normalizar([m.desc, m.cat ?? 'transferencia', nombre(m.cuenta), nombre(m.destino), aTexto(m.importe)].join(' '));
    return palabras.every((p) => t.includes(p));
  });
}

// Círculos sin solaparse para valores ya ordenados de mayor a menor. Devuelve centros y radios en % del ancho, y el alto que ocupan.
export function burbujas(valores) {
  const HUECO = 0.03;
  const puestas = [];
  for (const v of valores) {
    const r = Math.max(Math.sqrt(v / valores[0]), 0.36); // los más pequeños crecen para poder leerse y tocarse
    let mejor = { x: 0, y: 0 }, nota = Infinity;
    const prueba = (x, y) => {
      const n = Math.hypot(x, y * 1.5);
      if (n < nota && puestas.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r + HUECO - 1e-9)) { nota = n; mejor = { x, y }; }
    };
    // Alrededor de la mayor, para repartirlas a ambos lados.
    if (puestas.length) for (let i = 0; i < 40; i++) prueba(Math.cos(0.45 + i * Math.PI / 20) * (1 + r + HUECO), -Math.sin(0.45 + i * Math.PI / 20) * (1 + r + HUECO));
    // Tocando a la vez a cada pareja ya puesta, por sus dos lados.
    puestas.forEach((a, i) => puestas.slice(i + 1).forEach((b) => {
      const A = a.r + r + HUECO, B = b.r + r + HUECO, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      const t = (A * A - B * B + d * d) / (2 * d), h = Math.sqrt(A * A - t * t);
      if (!(h >= 0)) return;
      for (const s of [h, -h]) prueba(a.x + (t * dx - s * dy) / d, a.y + (t * dy + s * dx) / d);
    }));
    puestas.push({ ...mejor, r });
  }
  const lado = (f, g) => g(...puestas.map(f));
  const x0 = lado((p) => p.x - p.r, Math.min), x1 = lado((p) => p.x + p.r, Math.max);
  const y0 = lado((p) => p.y - p.r, Math.min), y1 = lado((p) => p.y + p.r, Math.max);
  const escala = Math.min(100 / (x1 - x0), 88 / (y1 - y0), 30);
  return {
    alto: (y1 - y0) * escala,
    circulos: puestas.map((p) => ({ x: 50 + (p.x - (x0 + x1) / 2) * escala, y: (p.y - y0) * escala, r: p.r * escala })),
  };
}

export function gastosPorDia(movs, mes) {
  const [a, m] = mes.split('-').map(Number);
  const dias = Array(new Date(Date.UTC(a, m, 0)).getUTCDate()).fill(0);
  for (const x of movs) if (x.tipo === 'gasto' && x.fecha.startsWith(mes)) dias[Number(x.fecha.slice(8)) - 1] += mio(x);
  return dias;
}

// ---- Gastos compartidos ----
// Súbelo cada vez que cambie lo que acepta esCosa().
const FORMATO = 2;
// Grupo: { id, secreto, yo, hasta, cosas, pendientes, cuentas }. `cosas` es lo que se comparte, cifrado; `cuentas`
// (de qué cuenta mía salió o en cuál entró cada cosa) no sale nunca del móvil.
const ES_ID = /^(grupo|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;
export const ES_SECRETO = /^LIB-[A-Za-z0-9_-]{22}$/;

// Lo que llega de la nube lo ha escrito otro móvil: se comprueba antes de aceptarlo.
export function esCosa(x) {
  const texto = (t, max) => esTexto(t) && t.trim() !== '' && t.length <= max;
  const dinero = (n) => Number.isSafeInteger(n) && n > 0;
  if (!x || typeof x !== 'object' || !ES_ID.test(x.id) || !dinero(x.v)) return false;
  if (x.borrado === true) return true;
  if (x.tipo === 'grupo') return x.id === 'grupo' && texto(x.nombre, 40);
  if (x.tipo === 'persona') return texto(x.nombre, 30);
  if (x.tipo === 'pago') return dinero(x.importe) && esFecha(x.fecha) && ES_ID.test(x.de) && ES_ID.test(x.a) && x.de !== x.a;
  if (x.tipo === 'aporte') return dinero(x.importe) && esFecha(x.fecha) && ES_ID.test(x.de);
  return x.tipo === 'gasto' && dinero(x.importe) && esFecha(x.fecha) && esTexto(x.desc) && x.desc.length <= 80 && texto(x.cat, 60) && (x.paga === 'bote' || ES_ID.test(x.paga)) &&
    Boolean(x.partes) && typeof x.partes === 'object' && Object.entries(x.partes).every(([id, n]) => ES_ID.test(id) && dinero(n)) &&
    Object.values(x.partes).reduce((s, n) => s + n, 0) === x.importe;
}

export const personas = (g) => g.cosas.filter((x) => x.tipo === 'persona');
export const nombrePersona = (g, id) => (id === g.yo ? 'Tú' : id === 'bote' ? 'el bote' : personas(g).find((p) => p.id === id)?.nombre ?? 'Alguien');
export const nombreGrupo = (g) => g.cosas.find((x) => x.tipo === 'grupo')?.nombre ?? 'Grupo';

// Lo que me toca a mí de un movimiento: en un gasto compartido que pagué yo, el resto es dinero prestado.
export const mio = (m) => m.importe - (m.ajeno ?? 0);

// Los gastos y pagos del grupo, vistos como movimientos míos. `cuenta` vacía: no ha tocado ninguna de mis cuentas.
export const movsGrupo = (g) => g.cosas.flatMap((x) => {
  const cuenta = Object.hasOwn(g.cuentas, x.id) ? g.cuentas[x.id] : '';
  const m = { id: `${g.id}/${x.id}`, comp: [g.id, x.id], fecha: x.fecha };
  if (x.tipo === 'gasto') {
    const parte = x.partes[g.yo] ?? 0, pague = x.paga === g.yo && cuenta;
    if (!pague && !parte) return [];
    return [{ ...m, tipo: 'gasto', desc: x.desc, cat: x.cat, ...(pague ? { cuenta, importe: x.importe, ajeno: x.importe - parte } : { cuenta: '', importe: parte }) }];
  }
  if (x.tipo === 'aporte' && x.de === g.yo && cuenta) return [{ ...m, tipo: 'transferencia', importe: x.importe, desc: 'Aportación al bote', cuenta, destino: '' }];
  if (x.tipo !== 'pago' || !cuenta || ![x.de, x.a].includes(g.yo)) return [];
  return [{ ...m, tipo: 'transferencia', importe: x.importe, desc: x.de === g.yo ? `Pago a ${nombrePersona(g, x.a)}` : `Pago de ${nombrePersona(g, x.de)}`,
    ...(x.de === g.yo ? { cuenta, destino: '' } : { cuenta: '', destino: cuenta }) }];
});
export const todos = (datos) => (datos.grupos.length ? [...datos.movs, ...datos.grupos.flatMap(movsGrupo)] : datos.movs);

// Gastos que pagué yo, aportaciones mías y pagos en los que intervengo, sin decir aún de qué cuenta.
export const sinCuenta = (g) => g.cosas.filter((x) => !Object.hasOwn(g.cuentas, x.id) && (x.tipo === 'gasto' ? x.paga === g.yo : ['pago', 'aporte'].includes(x.tipo) && [x.de, x.a].includes(g.yo)));

// Reparto igual en céntimos: los que sobran van a los primeros, uno a cada uno.
export function repartir(importe, ids) {
  const base = Math.floor(importe / ids.length), sobran = importe % ids.length;
  return Object.fromEntries(ids.map((id, i) => [id, base + (i < sobran ? 1 : 0)]).filter(([, n]) => n));
}

// ---- Bote: dinero común. Lo que se paga con él no crea deudas entre las personas. ----
export const aportes = (g) => g.cosas.filter((x) => x.tipo === 'aporte');
export const saldoBote = (g) => g.cosas.reduce((s, x) => s + (x.tipo === 'aporte' ? x.importe : x.tipo === 'gasto' && x.paga === 'bote' ? -x.importe : 0), 0);

// Apunta una aportación periódica. El id sale de la fecha y la versión es la mínima: si se repite, por ejemplo tras
// restaurar una copia, no se duplica ni pisa lo que ya se hubiera corregido o borrado.
function aportar(g, f, fecha) {
  const id = f.id.slice(0, 28) + fecha.replaceAll('-', '');
  const ya = g.cosas.find((x) => x.id === id);
  if (!ya) { g.cosas.push({ id, tipo: 'aporte', de: g.yo, importe: f.importe, fecha, v: 1 }); g.pendientes.push(id); }
  if (!ya?.borrado) g.cuentas[id] ??= f.cuenta;
}

// Positivo: le deben. Negativo: debe.
export function balances(g) {
  const b = new Map(personas(g).map((p) => [p.id, 0]));
  const suma = (id, n) => b.set(id, (b.get(id) ?? 0) + n);
  for (const x of g.cosas) {
    if (x.tipo === 'gasto' && x.paga !== 'bote') {
      suma(x.paga, x.importe);
      for (const [id, n] of Object.entries(x.partes)) suma(id, -n);
    } else if (x.tipo === 'pago') { suma(x.de, x.importe); suma(x.a, -x.importe); }
  }
  return b;
}

// Pagos que dejan a todos en paz: quien más debe paga a quien más le deben.
export function deudas(g) {
  const b = [...balances(g)].filter(([, n]) => n);
  const pagos = [];
  while (b.length > 1) {
    b.sort((x, y) => x[1] - y[1]);
    const debe = b[0], cobra = b.at(-1), importe = Math.min(-debe[1], cobra[1]);
    if (importe <= 0) break;
    pagos.push({ de: debe[0], a: cobra[0], importe });
    debe[1] += importe; cobra[1] -= importe;
    for (const x of [debe, cobra]) if (!x[1]) b.splice(b.indexOf(x), 1);
  }
  return pagos;
}

// Apunta un cambio mío y lo deja pendiente de enviar.
export function anotar(g, cosa) {
  const i = g.cosas.findIndex((x) => x.id === cosa.id);
  const nueva = { ...cosa, v: Math.max(Date.now(), (g.cosas[i]?.v ?? 0) + 1) };
  if (i < 0) g.cosas.push(nueva); else g.cosas[i] = nueva;
  if (!g.pendientes.includes(cosa.id)) g.pendientes.push(cosa.id);
}

// Junta lo que llega con lo que hay: gana la última edición, y todos los móviles acaban igual. Devuelve si ha cambiado algo.
export function fusionar(g, llegan) {
  const gana = (a, b) => (a.v === b.v ? JSON.stringify(a) > JSON.stringify(b) : a.v > b.v);
  let cambia = false;
  for (const x of llegan) {
    const i = g.cosas.findIndex((y) => y.id === x.id);
    if (i < 0) g.cosas.push(x);
    // Las personas y el grupo no se borran: sin ellos no se entenderían los gastos.
    else if (['persona', 'grupo'].includes(g.cosas[i].tipo) && x.tipo !== g.cosas[i].tipo) continue;
    else if (gana(x, g.cosas[i])) { g.cosas[i] = x; g.pendientes = g.pendientes.filter((id) => id !== x.id); }
    // La nube tiene una versión más vieja que la mía: se vuelve a enviar.
    else if (gana(g.cosas[i], x) && !g.pendientes.includes(x.id)) g.pendientes.push(x.id);
    else continue;
    cambia = true;
  }
  return cambia;
}
