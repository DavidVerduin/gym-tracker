import { computed, Injectable, signal } from '@angular/core';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { serverUrl } from '@shared/src/server.js';

export interface User { id: string; username: string; admin?: boolean }
/** Lo que se recuerda para seguir sin red. En la web, el servidor es el suyo y la llave es una cookie que aquí no se ve. */
export interface Access { user: User; server: string; key: string }
export interface Device { id: string; kind: 'web' | 'app'; label: string; createdAt: number; lastSeen: number; current: boolean }
export class ApiError extends Error { constructor(readonly status: number, message: string, readonly code?: string) { super(message); } }

const KEY = 'gym.cuenta';
/** Nombre para reconocer este dispositivo en la lista: el modelo si es un móvil Android, o el sistema y el navegador. */
export function deviceName(u = navigator.userAgent) {
  const model = /Android [\d.]+; ([^;)]+?)(?: Build|\))/.exec(u)?.[1];
  const os = model && model !== 'K' ? model : ['iPhone', 'iPad', 'Android', 'Windows', 'Mac', 'Linux'].find((x) => u.includes(x)) ?? 'Dispositivo';
  const web = /; wv\)/.test(u) ? 'app' : /Edg/.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : '';
  return (web ? `${os} · ${web}` : os).slice(0, 60);
}

/** La cuenta de este dispositivo y las peticiones a su servidor. La app funciona también sin cuenta: solo hace falta para sincronizar. */
@Injectable({ providedIn: 'root' })
export class Account {
  readonly native = Capacitor.isNativePlatform();
  readonly access = signal<Access | null>(this.read()); readonly user = computed(() => this.access()?.user ?? null);

  // En otra pestaña se ha entrado o salido: los datos que hay aquí ya no son los que tocan.
  constructor() { addEventListener('storage', (e) => { if (e.key === KEY) location.reload(); }); }
  private read(): Access | null { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } }
  keep(a: Access | null) { this.access.set(a); if (a) localStorage.setItem(KEY, JSON.stringify(a)); else localStorage.removeItem(KEY); }

  /** Petición al servidor. Solo falla si no se llega a él. La APK la hace desde Android: la interfaz no puede llamar a otras direcciones. */
  async send(method: string, path: string, body?: unknown, to: Pick<Access, 'server' | 'key'> | null = this.access()): Promise<{ status: number; body: any }> {
    const headers: Record<string, string> = { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(to?.key ? { authorization: `Bearer ${to.key}` } : {}) };
    try {
      if (this.native) { const r = await CapacitorHttp.request({ url: `${to?.server}/api${path}`, method, headers, data: body, connectTimeout: 10_000, readTimeout: 60_000, disableRedirects: true }); return { status: r.status, body: r.data }; }
      const r = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: r.status, body: await r.json().catch(() => null) };
    } catch { throw new ApiError(0, 'No se llega al servidor. Comprueba la conexión'); }
  }
  async call<T = any>(method: string, path: string, body?: unknown, to?: Pick<Access, 'server' | 'key'>): Promise<T> {
    const r = await this.send(method, path, body, to);
    if (r.status !== 200) throw new ApiError(r.status, r.body?.error ?? `El servidor ha contestado con un error (${r.status})`, r.body?.code);
    return r.body as T;
  }
  /** Una foto del servidor, o nulo si no la tiene. */
  async photo(id: string): Promise<ArrayBuffer | null> {
    const a = this.access()!, path = `/api/photos/${id}`, fail = (status: number) => { throw new ApiError(status, 'No se ha podido descargar la foto'); };
    if (this.native) {
      const r = await CapacitorHttp.request({ url: a.server + path, method: 'GET', headers: { authorization: `Bearer ${a.key}` }, responseType: 'blob', connectTimeout: 10_000, readTimeout: 30_000, disableRedirects: true });
      return r.status === 404 ? null : r.status === 200 ? Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0)).buffer : fail(r.status);
    }
    const r = await fetch(path); return r.status === 404 ? null : r.ok ? r.arrayBuffer() : fail(r.status);
  }
  /** Entra, pero aún no lo recuerda: antes hay que ver si los datos de aquí son de otra cuenta. */
  login(server: string, username: string, password: string) { return this.join('login', server, { username, password }); }
  /** Lo mismo, creando la cuenta con una invitación. */
  register(server: string, code: string, username: string, password: string) { return this.join('register', server, { code, username, password }); }
  /** Lo mismo, poniendo otra contraseña con el enlace que da quien administra. */
  reset(server: string, code: string, password: string) { return this.join('reset', server, { code, password }); }
  private to(server: string) { return { server: this.native ? serverUrl(server).url : '', key: '' }; }
  private async join(how: string, server: string, what: Record<string, string>): Promise<Access> {
    const to = this.to(server), b = await this.call('POST', `/auth/${how}`, { ...what, app: this.native, label: deviceName() }, to);
    if (!b?.user?.id || (this.native && !b.key)) throw new ApiError(502, 'Ahí no contesta Ogagym. Revisa la dirección');
    return { ...to, user: b.user, key: b.key ?? '' };
  }
  /** Para qué es una invitación. Falla con `invite` si ya no vale. */
  invite(server: string, code: string) { return this.call<{ kind: 'account' | 'password'; username: string | null }>('POST', '/auth/invite', { code }, this.to(server)); }
  /** Quien administra ha podido cambiar el nombre o los permisos de esta cuenta. */
  async refresh() { const a = this.access(); if (!a) return; const { user } = await this.call<{ user: User | null }>('GET', '/auth/session'); if (user?.id === a.user.id && JSON.stringify(user) !== JSON.stringify(a.user)) this.keep({ ...a, user }); }
  /** Vuelve a comprobar la contraseña de quien ya está dentro: administrar las cuentas lo pide. */
  confirm(password: string) { return this.call('POST', '/auth/confirm', { password }); }
  logout(a?: Access) { return this.call('POST', '/auth/logout', {}, a); }
  async devices() { return (await this.call<{ devices: Device[] }>('GET', '/auth/devices')).devices; }
  retire(id: string) { return this.call('DELETE', `/auth/devices/${id}`); }
  password(current: string, password: string) { return this.call('PATCH', '/auth/password', { current, password }); }
}
