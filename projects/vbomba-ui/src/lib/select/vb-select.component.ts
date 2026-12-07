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
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { VbDropdownDismissService } from '../overlay/vb-dropdown-dismiss.service';

export interface VbSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

const PANEL_TRIGGER_GAP_PX = 6;
const PANEL_VIEWPORT_GAP_PX = 8;
const PANEL_ESTIMATED_HEIGHT_PX = 224;

let nextSelectId = 0;

@Component({
  selector: 'vb-select',
  standalone: true,
  imports: [NgStyle],
  templateUrl: './vb-select.component.html',
  styleUrl: './vb-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbSelectComponent {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly dropdownDismiss = inject(VbDropdownDismissService);

  /** Two-way bound option value. */
  readonly value = model<string>('');

  /** When non-empty, options are rendered from this list; otherwise use projected `<option>` / `<optgroup>`. */
  readonly options = input<VbSelectOption[]>([]);

  readonly placeholder = input<string>('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly id = input<string | undefined>(undefined);
  readonly name = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  protected readonly open = signal(false);
  protected readonly listboxId = `vb-select-listbox-${nextSelectId++}`;
  protected readonly panelStyle = signal<Record<string, string>>({});

  private ignoreDocumentClick = false;
  private readonly dismissToken = Symbol('vb-select');

  protected readonly selectedOption = computed(() =>
    this.options().find((opt) => opt.value === this.value()),
  );

  protected readonly displayLabel = computed(
    () => this.selectedOption()?.label ?? this.placeholder() ?? '',
  );

  protected readonly isPlaceholder = computed(() => !this.selectedOption());

  constructor() {
    this.dropdownDismiss.dismissals$.pipe(takeUntilDestroyed()).subscribe((source) => {
      if (source !== this.dismissToken && this.open()) {
        this.close();
      }
    });

    afterNextRender(() => {
      const onScroll = (event: Event): void => {
        if (!this.open()) {
          return;
        }
        // Capture-phase window scroll also sees the panel's own overflow scroll;
        // keep the panel open while the user scrolls options inside it.
        const panel = document.getElementById(this.listboxId);
        const target = event.target;
        if (panel && (target === panel || (target instanceof Node && panel.contains(target)))) {
          return;
        }
        this.close();
      };
      window.addEventListener('scroll', onScroll, true);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', onScroll, true);
        const panel = document.getElementById(this.listboxId);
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
    const target = event.target as Node;
    if (this.elementRef.nativeElement.contains(target)) {
      return;
    }
    const panel = document.getElementById(this.listboxId);
    if (panel?.contains(target)) {
      return;
    }
    this.close();
  }

  @HostListener('window:resize')
  protected onWindowResize(): void {
    if (this.open()) {
      this.close();
    }
  }

  protected onChange(sel: HTMLSelectElement): void {
    this.value.set(sel.value);
  }

  protected toggleOpen(): void {
    if (this.disabled()) {
      return;
    }
    if (this.open()) {
      this.close();
      return;
    }
    this.openPanel();
  }

  protected selectOption(option: VbSelectOption): void {
    if (option.disabled) {
      return;
    }

    this.value.set(option.value);
    this.close();
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }

    if (event.key === 'Escape') {
      this.close();
      return;
    }

    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.openPanel();
    }
  }

  private openPanel(): void {
    this.dropdownDismiss.dismissOthers(this.dismissToken);
    this.ignoreDocumentClick = true;
    this.updatePanelPosition(PANEL_ESTIMATED_HEIGHT_PX);
    this.open.set(true);
    afterNextRender(() => this.attachPanelToBody(), { injector: this.injector });
  }

  private close(): void {
    this.open.set(false);
    this.panelStyle.set({});
  }

  private attachPanelToBody(): void {
    if (!this.open()) {
      return;
    }
    const panel = document.getElementById(this.listboxId);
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
      this.elementRef.nativeElement.querySelector('.vb-select__trigger') ??
      this.elementRef.nativeElement;
    const rect = trigger.getBoundingClientRect();
    const gap = PANEL_TRIGGER_GAP_PX;
    const edge = PANEL_VIEWPORT_GAP_PX;
    const panelWidth = Math.round(rect.width);

    let left = Math.round(rect.left);
    const maxLeft = Math.max(edge, window.innerWidth - panelWidth - edge);
    left = Math.min(Math.max(edge, left), maxLeft);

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

    this.panelStyle.set({
      top: `${top}px`,
      left: `${left}px`,
      width: `${panelWidth}px`,
    });
  }
}
