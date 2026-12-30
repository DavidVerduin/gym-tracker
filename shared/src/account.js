/** Reglas de las cuentas: las mismas avisan mientras se escribe y deciden en el servidor. */
import { serverUrl } from './server.js';

export const PASSWORD_MIN = 10, PASSWORD_MAX = 200;

/** Con espacios alrededor o en mayúsculas es el mismo usuario. @param {unknown} v */
export const cleanUser = (v) => String(v ?? '').trim().toLowerCase().slice(0, 60);
/** Qué le pasa a un nombre de usuario, o nulo si vale. @param {string} name */
export const userProblem = (name) => (/^[a-z0-9._-]{3,30}$/.test(name) ? null : 'Usuario: de 3 a 30 letras sin acento, números, punto y guiones');

// Lo primero que se prueba al adivinar. No hace falta una lista enorme: estas piezas cuentan como una sola letra, vayan solas o con números detrás.
const EASY = 'entrenamiento administrador contraseña contrasena qwertyuiop asdfghjkl realmadrid bienvenido barcelona ogagymapp iloveyou gimnasio entrenar password passw0rd tequiero princesa princess superman pokemon usuario zxcvbnm letmein welcome secreto tracker futbol qwerty asdfgh ogagym madrid españa espana dragon monkey sevilla verano clave admin teamo hola casa gym'.split(' ').sort((a, b) => b.length - a.length);

/** Cuántas letras hay que adivinar de verdad: una palabra fácil, una repetición («aaaa») o una serie («1234», «dcba») valen por una. @param {string} text @param {string} username */
function effort(text, username) {
  let t = text; for (const w of [username, ...EASY]) if (w.length > 2) t = t.replaceAll(w, '\u0000');
  let n = 0;
  for (let i = 0; i < t.length; n++) {
    let end = i + 1; const step = t.charCodeAt(end) - t.charCodeAt(i);
    if (Math.abs(step) <= 1) while (end < t.length && t.charCodeAt(end) - t.charCodeAt(end - 1) === step) end++;
    i = end - i >= 3 ? end : i + 1;
  }
  return n;
}
/** Qué le pasa a una contraseña, o nulo si vale. Pide largo y que no sea fácil; no obliga a mezclar símbolos, que solo la hace más difícil de recordar. @param {unknown} v @param {string} [username] */
export function passwordProblem(v, username = '') {
  if (typeof v !== 'string' || v.length < PASSWORD_MIN) return `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres`;
  if (v.length > PASSWORD_MAX) return 'La contraseña es demasiado larga';
  const t = v.normalize('NFC').toLowerCase();
  if (new Set(t).size < 5 || effort(t, cleanUser(username)) < 7) return 'Es fácil de adivinar. Prueba con tres o cuatro palabras que no tengan que ver entre sí';
  return null;
}

/** Los códigos de invitación no usan I, L, O ni U: al dictarlos o copiarlos se confunden. */
export const CODE_LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', CODE_LENGTH = 12;
/** El código tal como se guarda, o nulo si no puede ser uno. Da igual cómo se escriba: minúsculas, guiones, una O por un cero… @param {unknown} v */
export function cleanCode(v) {
  if (typeof v !== 'string') return null;
  const t = v.slice(0, 100).toUpperCase().replace(/[^0-9A-Z]/g, '').replaceAll('O', '0').replace(/[IL]/g, '1');
  return t.length === CODE_LENGTH && [...t].every((c) => CODE_LETTERS.includes(c)) ? t : null;
}
/** De cuatro en cuatro. @param {string} code */
export const showCode = (code) => code.match(/.{1,4}/g)?.join('-') ?? '';

/** El código va detrás de «#»: el navegador no lo manda al servidor, así que no queda en ningún registro. @param {string} server @param {string} code */
export const inviteLink = (server, code) => `${server}/invitacion#${showCode(code)}`;
/** El mismo enlace, pero para que Android abra la aplicación. @param {string} server @param {string} code */
export const appLink = (server, code) => `ogagym://invitacion?servidor=${encodeURIComponent(server)}&codigo=${showCode(code)}`;
/** Busca una invitación en lo que se ha pegado, aunque venga con más texto alrededor. @param {string} text @returns {{ server: string, code: string } | null} */
export function readInvite(text) {
  const web = /(https?:\/\/[^\s/#]+)\/invitacion#([\w-]+)/i.exec(text), app = /ogagym:\/\/invitacion\/?\?servidor=([^&\s]+)&codigo=([\w-]+)/i.exec(text), m = web ?? app;
  if (!m) return null;
  try { const code = cleanCode(m[2]); return code === null ? null : { server: serverUrl(app === m ? decodeURIComponent(m[1]) : m[1]).url, code }; } catch { return null; }
}
