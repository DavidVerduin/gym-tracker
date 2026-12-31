import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { MAPS } from '@shared/src/map.js';
import { Maps, type Zone } from '../core/maps';
import { Toast } from '../core/toast';
import { Back } from '../ui/back';
import { Icon } from '../ui/icon';
import { RouteMap } from '../ui/route-map';

const day = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
/** Los mapas guardados para verlos sin cobertura: se elige el sitio moviendo el mapa. */
@Component({
  selector: 'page-maps', imports: [Back, Icon, RouteMap], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/ajustes"/><h1>Mapas</h1></header><main class="page">
    <p class="muted">La ruta se graba igual sin cobertura, pero el mapa hay que tenerlo guardado. Mueve el mapa hasta donde sueles correr y guárdalo con wifi.</p>
    <div class="view"><route-map #map label="Elegir la zona"/><i aria-hidden="true"></i></div>
    @if (maps.saving(); as s) { <div class="panel" role="status"><p><b>Guardando el mapa: {{ maps.percent() }} %</b></p><progress [value]="s.done" [max]="s.total" aria-label="Mapa guardado"></progress><button type="button" class="btn" (click)="maps.cancel()">Cancelar</button></div> }
    @else { <button type="button" class="btn primary" [disabled]="map.plain()" (click)="save()"><ui-icon name="download"/>Guardar {{ km() }} km a la redonda</button> }
    @if (maps.zones().length) { <section class="panel"><h2>Guardados</h2><ul>@for (z of maps.zones(); track z.id) { <li><button type="button" class="go" (click)="map.go(z)"><b>{{ z.name }}</b><small>{{ about(z) }}</small></button><button type="button" class="btn icon" [attr.aria-label]="'Borrar el mapa de ' + z.name" (click)="remove(z)"><ui-icon name="trash"/></button></li> }</ul></section> }</main>`,
  styles: `.view{position:relative} route-map{height:min(52dvh,480px);border-radius:20px} .view i{position:absolute;left:50%;top:50%;width:26px;height:26px;translate:-50% -50%;pointer-events:none;background:linear-gradient(var(--text),var(--text)) center/2.5px 100% no-repeat,linear-gradient(var(--text),var(--text)) center/100% 2.5px no-repeat;filter:drop-shadow(0 0 2px var(--surface)) drop-shadow(0 0 1px var(--surface))}
    progress{width:100%;height:10px;accent-color:var(--accent)} ul{display:grid;gap:8px;padding:0;list-style:none} li{display:flex;align-items:center;gap:8px} .go{flex:1;min-width:0;min-height:48px;padding:4px 0;border:0;background:none;text-align:left} .go :is(b,small){display:block;overflow-wrap:anywhere} small{color:var(--muted)}`,
})
export class MapsPage {
  readonly maps = inject(Maps); private readonly toast = inject(Toast); private readonly map = viewChild.required<RouteMap>('map');
  readonly km = computed(() => MAPS[this.maps.view().base].km);
  about(z: Zone) { return `${MAPS[z.base].name}, ${z.km} km a la redonda. ${Math.max(1, Math.round(z.bytes / 1e6))} MB${z.cut ? ', sin el detalle de lo más lejano' : ''}`; }
  save() { void this.toast.try(async () => { const m = this.map(), at = m.centre(); if (!at) return; const base = this.maps.view().base; await this.maps.save(base, at, m.near() || `Zona del ${day.format(new Date())}`); }); }
  remove(z: Zone) { void this.toast.try(() => this.maps.remove(z)); }
}
