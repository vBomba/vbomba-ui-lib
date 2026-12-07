import { NgStyle } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injector,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { VbDropdownDismissService } from '../overlay/vb-dropdown-dismiss.service';
import type { VbMenuItem } from './vb-menu-item';

const PANEL_TRIGGER_GAP_PX = 6;
const PANEL_VIEWPORT_GAP_PX = 8;
const PANEL_ESTIMATED_HEIGHT_PX = 280;

let nextMenuId = 0;

@Component({
  selector: 'vb-menu',
  standalone: true,
  imports: [NgStyle],
  templateUrl: './vb-menu.component.html',
  styleUrl: './vb-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbMenuComponent {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly dropdownDismiss = inject(VbDropdownDismissService);

  /** Two-way open state for the dropdown panel. */
  readonly open = model(false);
  readonly items = input<VbMenuItem[]>([]);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input('Menu', { alias: 'aria-label' });
  readonly align = input<'start' | 'end'>('start');

  readonly itemSelect = output<VbMenuItem>();

  protected readonly menuId = `vb-menu-${nextMenuId++}`;
  protected readonly activeIndex = signal(-1);
  protected readonly panelStyle = signal<Record<string, string>>({});

  /** Ignore the same document click that opened the menu. */
  private ignoreDocumentClick = false;
  private readonly dismissToken = Symbol('vb-menu');

  constructor() {
    this.dropdownDismiss.dismissals$.pipe(takeUntilDestroyed()).subscribe((source) => {
      if (source !== this.dismissToken && this.open()) {
        this.close();
      }
    });

    // Capture-phase so Material button handlers cannot swallow the open toggle.
    afterNextRender(() => {
      const host = this.elementRef.nativeElement;
      const onCaptureClick = (event: MouseEvent): void => {
        const target = event.target as HTMLElement | null;
        if (!target || target.closest('.vb-menu__panel')) {
          return;
        }
        this.toggle(event);
      };
      const onScroll = (event: Event): void => {
        if (!this.open()) {
          return;
        }
        const panel = document.getElementById(this.menuId);
        const target = event.target;
        if (panel && (target === panel || (target instanceof Node && panel.contains(target)))) {
          return;
        }
        this.close();
      };
      host.addEventListener('click', onCaptureClick, true);
      window.addEventListener('scroll', onScroll, true);
      this.destroyRef.onDestroy(() => {
        host.removeEventListener('click', onCaptureClick, true);
        window.removeEventListener('scroll', onScroll, true);
        const panel = document.getElementById(this.menuId);
        if (panel?.parentElement === document.body) {
          panel.remove();
        }
      });
    });
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (this.ignoreDocumentClick) {
      this.ignoreDocumentClick = false;
      return;
    }
    if (!this.open()) {
      return;
    }
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      const panel = document.getElementById(this.menuId);
      if (panel?.contains(event.target as Node)) {
        return;
      }
      this.close();
    }
  }

  @HostListener('window:resize')
  protected onWindowResize(): void {
    if (this.open()) {
      this.close();
    }
  }

  @HostListener('document:keydown', ['$event'])
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.open()) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }

    const enabled = this.enabledItems();
    if (!enabled.length) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.moveActive(1, enabled);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.moveActive(-1, enabled);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      const active = enabled[this.activeIndex()];
      if (active) {
        event.preventDefault();
        this.selectItem(active);
      }
    }
  }

  protected toggle(event: Event): void {
    event.preventDefault();
    // Do not stopPropagation — sibling dropdowns need document:click to close.
    if (this.disabled()) {
      return;
    }
    if (this.open()) {
      this.close();
      return;
    }
    this.openMenu();
  }

  protected selectItem(item: VbMenuItem): void {
    if (item.disabled) {
      return;
    }
    this.itemSelect.emit(item);
    this.close();
  }

  protected isActive(item: VbMenuItem): boolean {
    const enabled = this.enabledItems();
    const active = enabled[this.activeIndex()];
    return !!active && active.id === item.id;
  }

  protected onItemHover(item: VbMenuItem): void {
    if (item.disabled) {
      return;
    }
    this.activeIndex.set(this.enabledItems().findIndex((entry) => entry.id === item.id));
  }

  protected enabledItems(): VbMenuItem[] {
    return this.items().filter((item) => !item.disabled);
  }

  private openMenu(): void {
    this.dropdownDismiss.dismissOthers(this.dismissToken);
    this.ignoreDocumentClick = true;
    this.updatePanelPosition(PANEL_ESTIMATED_HEIGHT_PX);
    this.open.set(true);
    this.activeIndex.set(this.firstEnabledIndex());
    afterNextRender(() => this.attachPanelToBody(), { injector: this.injector });
  }

  private close(): void {
    this.open.set(false);
    this.activeIndex.set(-1);
    this.panelStyle.set({});
  }

  private attachPanelToBody(): void {
    if (!this.open()) {
      return;
    }
    const panel = document.getElementById(this.menuId);
    if (!panel) {
      return;
    }
    if (panel.parentElement !== document.body) {
      document.body.appendChild(panel);
    }
    this.updatePanelPosition(panel.getBoundingClientRect().height);
  }

  private updatePanelPosition(panelHeightPx: number): void {
    const trigger =
      this.elementRef.nativeElement.querySelector('.vb-menu__trigger') ??
      this.elementRef.nativeElement;
    const rect = trigger.getBoundingClientRect();
    const gap = PANEL_TRIGGER_GAP_PX;
    const edge = PANEL_VIEWPORT_GAP_PX;
    const minWidth = Math.max(Math.round(rect.width), 216);

    const spaceBelow = window.innerHeight - rect.bottom - gap - edge;
    const spaceAbove = rect.top - gap - edge;
    const placeAbove =
      panelHeightPx > spaceBelow &&
      spaceAbove > spaceBelow &&
      spaceAbove >= Math.min(panelHeightPx, 120);

    let top: number;
    if (placeAbove) {
      top = Math.max(edge, Math.round(rect.top - gap - panelHeightPx));
    } else {
      top = Math.round(rect.bottom + gap);
      if (top + panelHeightPx > window.innerHeight - edge) {
        top = Math.max(edge, window.innerHeight - panelHeightPx - edge);
      }
    }

    const style: Record<string, string> = {
      top: `${top}px`,
      minWidth: `${minWidth}px`,
    };

    if (this.align() === 'end') {
      const right = Math.round(window.innerWidth - rect.right);
      style['left'] = 'auto';
      style['right'] = `${Math.max(edge, right)}px`;
    } else {
      let left = Math.round(rect.left);
      const maxLeft = Math.max(edge, window.innerWidth - minWidth - edge);
      left = Math.min(Math.max(edge, left), maxLeft);
      style['left'] = `${left}px`;
      style['right'] = 'auto';
    }

    this.panelStyle.set(style);
  }

  private firstEnabledIndex(): number {
    return this.enabledItems().length ? 0 : -1;
  }

  private moveActive(delta: number, enabled: VbMenuItem[]): void {
    const count = enabled.length;
    if (!count) {
      return;
    }
    const current = this.activeIndex();
    const next = current < 0 ? 0 : (current + delta + count) % count;
    this.activeIndex.set(next);
  }
}
