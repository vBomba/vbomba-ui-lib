import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import type { VbMenuItem } from './vb-menu-item';

let nextMenuId = 0;

@Component({
  selector: 'vb-menu',
  standalone: true,
  templateUrl: './vb-menu.component.html',
  styleUrl: './vb-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbMenuComponent {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  /** Two-way open state for the dropdown panel. */
  readonly open = model(false);
  readonly items = input<VbMenuItem[]>([]);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input('Menu', { alias: 'aria-label' });
  readonly align = input<'start' | 'end'>('start');

  readonly itemSelect = output<VbMenuItem>();

  protected readonly menuId = `vb-menu-${nextMenuId++}`;
  protected readonly activeIndex = signal(-1);

  /** Ignore the same document click that opened the menu. */
  private ignoreDocumentClick = false;

  constructor() {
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
      host.addEventListener('click', onCaptureClick, true);
      this.destroyRef.onDestroy(() => {
        host.removeEventListener('click', onCaptureClick, true);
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
    event.stopPropagation();
    if (this.disabled()) {
      return;
    }
    if (this.open()) {
      this.close();
      return;
    }
    this.ignoreDocumentClick = true;
    this.open.set(true);
    this.activeIndex.set(this.firstEnabledIndex());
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

  private close(): void {
    this.open.set(false);
    this.activeIndex.set(-1);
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
