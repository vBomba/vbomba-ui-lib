import { NgStyle } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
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
      const onScroll = (): void => {
        if (this.open()) {
          this.close();
        }
      };
      window.addEventListener('scroll', onScroll, true);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', onScroll, true);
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
    this.updatePanelPosition();
    this.open.set(true);
  }

  private close(): void {
    this.open.set(false);
    this.panelStyle.set({});
  }

  private updatePanelPosition(): void {
    const trigger =
      this.elementRef.nativeElement.querySelector('.vb-select__trigger') ??
      this.elementRef.nativeElement;
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    this.panelStyle.set({
      top: `${Math.round(rect.bottom + gap)}px`,
      left: `${Math.round(rect.left)}px`,
      width: `${Math.round(rect.width)}px`,
    });
  }
}
