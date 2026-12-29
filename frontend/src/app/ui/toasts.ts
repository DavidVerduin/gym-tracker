import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Toast } from '../core/toast';

@Component({
  selector: 'ui-toasts', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div role="status">@for (i of t.items(); track i.id) { <p [class.bad]="i.bad"><span>{{ i.text }}</span>@if (i.action; as a) { <button type="button" (click)="t.close(i.id); a.run()">{{ a.name }}</button> }</p> }</div>`,
  styles: `div{position:fixed;inset:auto 16px calc(12px + var(--bottom) + var(--dock,0px));z-index:8;display:grid;gap:8px;max-width:560px;margin:0 auto;pointer-events:none}
    p{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:52px;padding:6px 6px 6px 16px;border-radius:16px;background:var(--text);color:var(--bg);font-weight:600;font-size:.9375rem;line-height:1.3;pointer-events:auto} .bad{background:var(--bad);color:var(--surface)}
    button{min-height:44px;padding:0 14px;border:0;border-radius:12px;background:var(--bg);color:var(--text);font-weight:700}`,
})
export class Toasts { readonly t = inject(Toast); }
