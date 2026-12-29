// Iconos de línea, 24×24.
const TRAZOS = {
  carrito: 'M3 4h2l2.4 11h10.2L20 7H6M9 19.5h.01M17 19.5h.01',
  cubiertos: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5s1-6 3-6z',
  coche: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2.5M17 16v2.5',
  casa: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  bombilla: 'M8.5 15a6 6 0 1 1 7 0v2h-7zM10 20.5h4',
  bolsa: 'M5 8h14v12H5zM9 8V7a3 3 0 0 1 6 0v1',
  entrada: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10',
  tele: 'M4 8h16v11H4zM8 3l4 5 4-5',
  corazon: 'M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  pesa: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  avion: 'M21 4L3 11l6 3 3 6zM21 4L9 14',
  libro: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14',
  recibo: 'M6 3v18l3-2 3 2 3-2 3 2V3zM9 8h6M9 12h6',
  caja: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  billete: 'M3 6h18v10H3zM5 20h14M12 8.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5',
  personas: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6',
  etiqueta: 'M4 4h8l8 8-8 8-8-8zM8 8h.01',
  volver: 'M9 5l-6 6 6 6v-4c5 0 9 1 12 6 0-7-4-10-12-10z',
  grafica: 'M4 17l5-6 4 4 7-9M15 6h5v5',
  banco: 'M4 9l8-5 8 5zM6 9v8M10 9v8M14 9v8M18 9v8M4 20h16',
  regalo: 'M4 8h16v4H4zM6 12v8h12v-8M12 8v12M12 8c-5 0-5-5-2-5 2 0 2 5 2 5zM12 8c5 0 5-5 2-5-2 0-2 5-2 5z',
  moneda: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5a4.5 4.5 0 1 0 0 7M7.5 11h5M7.5 13h5',
  tarjeta: 'M3 6h18v12H3zM3 10h18M7 15h3',
  hucha: 'M5 11a7 5.5 0 0 1 7-5h2l3-2v3.5l2 2.5h2v4h-2l-2 2v3h-3v-2h-4v2H7v-4a6 6 0 0 1-2-4zM15 10h.01',
  cartera: 'M4 7h16v12H4zM4 7l11-3v3M16 13h.01',
  fuerte: 'M4 4h16v14H4zM7 18v3M17 18v3M11 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM17 9v4',
  movil: 'M7 3h10v18H7zM11 18h2',
  birrete: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5',
  estrella: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z',
  diana: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h.01',
  trofeo: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3 5M17 6h3c0 3-1 5-3 5M12 15v5M8 20h8',
  escudo: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4',
  ojo: 'M2.5 12C5 7.5 8.3 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.8 6.5-9.5 6.5S5 16.5 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  ojono: 'M2.5 12C5 7.5 8.3 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.8 6.5-9.5 6.5S5 16.5 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 4l16 16',
  candado: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3',
  llave: 'M15 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11.5 12.5L4 20M6.5 17.5l2 2',
  maletin: 'M3 8h18v11H3zM9 8V5h6v3M3 13h18',
  ordenador: 'M5 5h14v10H5zM2 19h20',
  globo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z',
  reloj: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2',
  tren: 'M6 3h12v13H6zM6 10h12M9 13h.01M15 13h.01M8 16l-2 5M16 16l2 5',
  bici: 'M6 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM18 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM6 14.5l4-7h5l3 7M10 7.5l3 7H6M14.5 5H17',
  cafe: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1a2.5 2.5 0 0 1 0 5h-1M8 3v3M12 3v3',
  copa: 'M6 4h12l-1 5a5 5 0 0 1-10 0zM12 14v6M8 20h8',
  mando: 'M7 7h10a4 4 0 0 1 4 4l1 5c0 2.5-3 3-4 .8L16.5 14h-9L6 16.8C5 19 2 18.5 2 16l1-5a4 4 0 0 1 4-4zM8 9.5v2.5M6.7 10.7h2.6M16 10.7h.01',
  musica: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  camara: 'M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  camiseta: 'M8 4L3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z',
  tijeras: 'M6 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 15a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8 8l12 10M8 16L20 6',
  huella: 'M12 12c-3 0-5.5 3-5.5 5.5S9 20 12 19s5.5 1 5.5-1.5S15 12 12 12zM5 10v1M9 5v2M15 5v2M19 10v1',
  planta: 'M12 21v-9M12 14c-5 0-7-3-7-7 5 0 7 3 7 7zM12 12c0-5 3-7 8-7 0 5-3 7-8 7z',
  sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5',
  luna: 'M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z',
  rayo: 'M13 3L5 14h6l-1 7 8-11h-6z',
  transferencia: 'M4 8h15l-4-4M20 16H5l4 4',
  engranaje: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
};

export const ICONOS = Object.keys(TRAZOS).filter((n) => !['transferencia', 'engranaje', 'volver', 'ojo', 'ojono'].includes(n));
export const COLORES = ['#35d271', '#5fd0c5', '#6cb4f0', '#5b8def', '#9a93f0', '#c98be0', '#f07fa0', '#ef6461', '#f2a65a', '#f0d264', '#c9a27a', '#a9b8ae'];

// Lo que se acepta aquí se pinta tal cual en la página: ninguno de estos caracteres puede formar HTML.
const esEmoji = (t) => /^[\p{Emoji}\p{Emoji_Component}]{1,16}$/u.test(t) && /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(t);
// El último, para que al escribir otro sustituya al que había.
export const ultimoEmoji = (t) => [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(t)].map((x) => x.segment).findLast(esEmoji) ?? '';

export const icono = (nombre, color = 'currentColor') => (esEmoji(nombre) ? `<span class="ico emoji" aria-hidden="true">${nombre}</span>`
  : `<svg class="ico" viewBox="0 0 24 24" style="--c:${color}" aria-hidden="true"><path d="${Object.hasOwn(TRAZOS, nombre) ? TRAZOS[nombre] : TRAZOS.banco}"/></svg>`);
export const insignia = (nombre, color) => `<span class="insignia" style="--c:${color}">${icono(nombre, color)}</span>`;
