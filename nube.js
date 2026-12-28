// Lo único que sale del móvil: los grupos compartidos, ya cifrados, a Firestore. Sin grupos no se usa.
import { abrirGrupo, cifrarCosa, descifrarCosa } from './cripto.js';
import { esCosa } from './logic.js';

const PROYECTO = 'app-dinero-cbde1';
const RAIZ = `projects/${PROYECTO}/databases/(default)/documents`;

async function pedir(ruta, cuerpo) {
  const r = await fetch(`https://firestore.googleapis.com/v1/${RAIZ}${ruta}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'omit', body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`Firestore ${r.status}`);
  return r.json();
}

// Lo cambiado desde `hasta` (ms del servidor), con dos minutos de margen por si dos envíos se cruzaron.
export async function bajar(secreto, hasta) {
  const { id, clave } = await abrirGrupo(secreto);
  const filas = await pedir(`/grupos/${id}:runQuery`, { structuredQuery: {
    from: [{ collectionId: 'cosas' }],
    where: { fieldFilter: { field: { fieldPath: 't' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: new Date(Math.max(0, hasta - 120000)).toISOString() } } },
  } });
  const cosas = [];
  for (const { document: d } of filas) {
    if (!d) continue;
    hasta = Math.max(hasta, Date.parse(d.fields.t.timestampValue));
    try {
      const x = await descifrarCosa(d.fields.d.stringValue, d.name.split('/').at(-1), clave);
      if (esCosa(x) && x.v < 5e12) cosas.push(x); // una versión (hora en ms) absurda impediría volver a editarla
    } catch { /* dañado o escrito sin el código: se ignora */ }
  }
  return { id, cosas, hasta };
}

export async function subir(secreto, cosas) {
  const { id, clave } = await abrirGrupo(secreto);
  for (let i = 0; i < cosas.length; i += 100) {
    await pedir(':commit', { writes: await Promise.all(cosas.slice(i, i + 100).map(async (x) => ({
      update: { name: `${RAIZ}/grupos/${id}/cosas/${x.id}`, fields: { d: { stringValue: await cifrarCosa(x, clave) } } },
      updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }],
    }))) });
  }
}
