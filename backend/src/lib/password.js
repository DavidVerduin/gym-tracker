import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { HttpError } from './util.js';

/** Cada cálculo cuesta a propósito unas décimas de segundo y 32 MB. Van de dos en dos y con cola corta: una avalancha de intentos no deja sin sitio a lo demás. */
const AT_ONCE = 2, QUEUE = 30;
let busy = 0;
const waiting = [];
async function inTurn(fn) {
  if (busy < AT_ONCE) busy++;
  else if (waiting.length >= QUEUE) throw new HttpError(429, 'Hay demasiada gente entrando a la vez. Prueba dentro de unos segundos');
  else await new Promise((go) => waiting.push(go)); // quien termina cede su sitio
  try { return await fn(); } finally { const next = waiting.shift(); if (next) next(); else busy--; }
}

const derive = promisify(crypto.scrypt);
const scrypt = (...args) => inTurn(() => derive(...args));
/** Lo que recomienda OWASP para scrypt con 32 MB: tres pasadas. Las primeras cuentas se guardaron con una. */
const PASSES = 3, opts = (p) => ({ N: 32768, r: 8, p, maxmem: 64 * 1024 * 1024 });
/** El mismo acento se puede escribir de dos formas según el teclado: se guarda siempre igual. */
const text = (v) => String(v ?? '').normalize('NFC').slice(0, 200);

export async function hashPassword(plain) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(text(plain), salt, 32, opts(PASSES));
  return `scrypt${PASSES}$${salt.toString('base64')}$${key.toString('base64')}`;
}

// Si el usuario no existe se compara con este hash para que el tiempo de respuesta no lo revele.
const dummy = hashPassword(crypto.randomBytes(12).toString('hex'));

export async function verifyPassword(plain, stored) {
  const [kind, salt, key] = (stored || (await dummy)).split('$');
  const got = await scrypt(text(plain), Buffer.from(salt, 'base64'), 32, opts(Number(kind.slice(6)) || 1));
  return crypto.timingSafeEqual(got, Buffer.from(key, 'base64')) && Boolean(stored);
}
/** Guardada con menos pasadas de las de ahora: se rehace al entrar, que es cuando se sabe la contraseña. */
export const isOld = (stored) => !stored.startsWith(`scrypt${PASSES}$`);
