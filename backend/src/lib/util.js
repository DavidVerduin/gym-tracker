import crypto from 'node:crypto';

export class HttpError extends Error {
  constructor(status, message, code) { super(message); this.status = status; this.code = code; }
}
export const fail = (status, message, code) => { throw new HttpError(status, message, code); };
export const need = (cond, message, status = 400) => { if (!cond) fail(status, message); };
/** 128 bits aleatorios: los identificadores no se pueden adivinar. */
export const newId = () => crypto.randomBytes(16).toString('base64url');
export const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
