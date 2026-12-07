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

export interface VbDatepickerDayCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  disabled: boolean;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Compact calendar width — do not stretch to the trigger field. */
const PANEL_WIDTH_PX = 280;
const PANEL_VIEWPORT_GAP_PX = 8;
const PANEL_TRIGGER_GAP_PX = 6;
/** Used before the panel is measured for flip-above placement. */
const PANEL_ESTIMATED_HEIGHT_PX = 320;

let nextDatepickerId = 0;

function parseIsoDate(value: string): Date | null {
  if (!ISO_DATE.test(value)) {
    return null;
  }
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return null;
  }
  return date;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + delta);
  return next;
}

/** Monday = 0 … Sunday = 6 */
function mondayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/** Monday-first short weekday labels for the active locale. */
function weekdayLabelsForLocale(locale: string | undefined): string[] {
  // 2024-01-01 is a Monday.
  const monday = new Date(2024, 0, 1);
  const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return fmt.format(day);
  });
}

@Component({
  selector: 'vb-datepicker',
  standalone: true,
  imports: [NgStyle],
  templateUrl: './vb-datepicker.component.html',
  styleUrl: './vb-datepicker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbDatepickerComponent {
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly dropdownDismiss = inject(VbDropdownDismissService);

  /** Two-way bound ISO date `YYYY-MM-DD` (empty string when cleared). */
  readonly value = model<string>('');

  readonly placeholder = input<string>('Select date');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly id = input<string | undefined>(undefined);
  readonly name = input<string | undefined>(undefined);
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  /** Inclusive lower bound as ISO `YYYY-MM-DD`. */
  readonly min = input<string | undefined>(undefined);
  /** Inclusive upper bound as ISO `YYYY-MM-DD`. */
  readonly max = input<string | undefined>(undefined);
  /** BCP 47 locale for month title, weekdays, and display value. */
  readonly locale = input<string | undefined>(undefined);

  protected readonly open = signal(false);
  protected readonly panelId = `vb-datepicker-panel-${nextDatepickerId++}`;
  protected readonly panelStyle = signal<Record<string, string>>({});
  protected readonly viewMonth = signal(startOfMonth(new Date()));
  /** Roving focus target inside the day grid (`YYYY-MM-DD`). */
  protected readonly activeIso = signal('');

  private ignoreDocumentClick = false;
  private readonly dismissToken = Symbol('vb-datepicker');

  private readonly resolvedLocale = computed(() => this.locale() || undefined);

  protected readonly weekdayLabels = computed(() => weekdayLabelsForLocale(this.resolvedLocale()));

  protected readonly displayLabel = computed(() => {
    const parsed = parseIsoDate(this.value());
    if (!parsed) {
      return this.placeholder();
    }
    return new Intl.DateTimeFormat(this.resolvedLocale(), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(parsed);
  });

  protected readonly isPlaceholder = computed(() => !parseIsoDate(this.value()));

  protected readonly monthTitle = computed(() =>
    new Intl.DateTimeFormat(this.resolvedLocale(), {
      month: 'long',
      year: 'numeric',
    }).format(this.viewMonth()),
  );

  protected readonly dayCells = computed((): VbDatepickerDayCell[] => {
    const view = this.viewMonth();
    const selected = this.value();
    const todayIso = toIsoDate(new Date());
    const minIso = this.min();
    const maxIso = this.max();

    const first = startOfMonth(view);
    const gridStart = new Date(first);
    gridStart.setDate(first.getDate() - mondayIndex(first));

    const cells: VbDatepickerDayCell[] = [];
    for (let i = 0; i < 42; i++) {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + i);
      const iso = toIsoDate(date);
      const inCurrentMonth = date.getMonth() === view.getMonth();
      const beforeMin = !!minIso && iso < minIso;
      const afterMax = !!maxIso && iso > maxIso;
      cells.push({
        iso,
        day: date.getDate(),
        inCurrentMonth,
        isToday: iso === todayIso,
        isSelected: iso === selected,
        disabled: beforeMin || afterMax,
      });
    }
    return cells;
  });

  constructor() {
    this.dropdownDismiss.dismissals$.pipe(takeUntilDestroyed()).subscribe((source) => {
      if (source !== this.dismissToken && this.open()) {
        this.close({ restoreFocus: false });
      }
    });

    afterNextRender(() => {
      const onScroll = (event: Event): void => {
        if (!this.open()) {
          return;
        }
        const panel = document.getElementById(this.panelId);
        const target = event.target;
        if (panel && (target === panel || (target instanceof Node && panel.contains(target)))) {
          return;
        }
        this.close({ restoreFocus: false });
      };
      window.addEventListener('scroll', onScroll, true);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', onScroll, true);
        const panel = document.getElementById(this.panelId);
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
    const panel = document.getElementById(this.panelId);
    if (panel?.contains(target)) {
      return;
    }
    this.close({ restoreFocus: false });
  }

  @HostListener('window:resize')
  protected onWindowResize(): void {
    if (this.open()) {
      this.close({ restoreFocus: false });
    }
  }

  protected toggleOpen(): void {
    if (this.disabled()) {
      return;
    }
    if (this.open()) {
      this.close({ restoreFocus: true });
      return;
    }
    this.openPanel();
  }

  protected selectDay(cell: VbDatepickerDayCell): void {
    if (cell.disabled) {
      return;
    }
    this.activeIso.set(cell.iso);
    this.value.set(cell.iso);
    this.close({ restoreFocus: true });
  }

  protected shiftMonth(delta: number): void {
    const active = parseIsoDate(this.activeIso());
    const view = this.viewMonth();
    const nextMonth = addMonths(view, delta);
    const day = active && active.getMonth() === view.getMonth() ? active.getDate() : 1;
    let candidate = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), day);
    if (candidate.getMonth() !== nextMonth.getMonth()) {
      candidate = endOfMonth(nextMonth);
    }
    this.setActiveDate(candidate, { focus: true });
  }

  protected goToToday(): void {
    const today = new Date();
    const iso = toIsoDate(today);
    const minIso = this.min();
    const maxIso = this.max();
    if ((minIso && iso < minIso) || (maxIso && iso > maxIso)) {
      this.setActiveDate(today, { focus: true });
      return;
    }
    this.viewMonth.set(startOfMonth(today));
    this.activeIso.set(iso);
    this.value.set(iso);
    this.close({ restoreFocus: true });
  }

  protected dayTabIndex(cell: VbDatepickerDayCell): number {
    return cell.iso === this.activeIso() ? 0 : -1;
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }

    if (event.key === 'Escape') {
      this.close({ restoreFocus: true });
      return;
    }

    if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.openPanel();
    }
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    if (!this.open()) {
      return;
    }

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        this.close({ restoreFocus: true });
        return;
      case 'ArrowLeft':
        event.preventDefault();
        this.moveActiveByDays(-1);
        return;
      case 'ArrowRight':
        event.preventDefault();
        this.moveActiveByDays(1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        this.moveActiveByDays(-7);
        return;
      case 'ArrowDown':
        event.preventDefault();
        this.moveActiveByDays(7);
        return;
      case 'Home':
        event.preventDefault();
        this.moveActiveToMonthEdge('start');
        return;
      case 'End':
        event.preventDefault();
        this.moveActiveToMonthEdge('end');
        return;
      case 'PageUp':
        event.preventDefault();
        this.shiftMonth(event.shiftKey ? -12 : -1);
        return;
      case 'PageDown':
        event.preventDefault();
        this.shiftMonth(event.shiftKey ? 12 : 1);
        return;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const cell = this.dayCells().find((entry) => entry.iso === this.activeIso());
        if (cell) {
          this.selectDay(cell);
        }
        return;
      }
      default:
        return;
    }
  }

  private openPanel(): void {
    this.dropdownDismiss.dismissOthers(this.dismissToken);
    this.ignoreDocumentClick = true;
    const selected = parseIsoDate(this.value());
    this.viewMonth.set(startOfMonth(selected ?? new Date()));
    this.activeIso.set(this.resolveInitialActiveIso());
    this.updatePanelPosition(PANEL_ESTIMATED_HEIGHT_PX);
    this.open.set(true);
    // Escape card/shell `backdrop-filter` containing blocks by hosting on `document.body`.
    afterNextRender(() => this.attachPanelToBody(), { injector: this.injector });
  }

  private close(options: { restoreFocus: boolean }): void {
    this.open.set(false);
    this.panelStyle.set({});
    this.activeIso.set('');
    if (options.restoreFocus) {
      queueMicrotask(() => {
        const trigger = this.elementRef.nativeElement.querySelector(
          '.vb-datepicker__trigger',
        ) as HTMLButtonElement | null;
        trigger?.focus({ preventScroll: true });
      });
    }
  }

  private attachPanelToBody(): void {
    if (!this.open()) {
      return;
    }
    const panel = document.getElementById(this.panelId);
    if (!panel) {
      return;
    }
    if (panel.parentElement !== document.body) {
      document.body.appendChild(panel);
    }
    this.updatePanelPosition(panel.getBoundingClientRect().height);
    this.focusActiveDay();
  }

  private resolveInitialActiveIso(): string {
    const selected = parseIsoDate(this.value());
    if (selected && !this.isIsoDisabled(toIsoDate(selected))) {
      return toIsoDate(selected);
    }

    const todayIso = toIsoDate(new Date());
    if (!this.isIsoDisabled(todayIso)) {
      return todayIso;
    }

    const firstEnabled = this.dayCells().find((cell) => cell.inCurrentMonth && !cell.disabled);
    if (firstEnabled) {
      return firstEnabled.iso;
    }

    const minIso = this.min();
    if (minIso) {
      return minIso;
    }
    return todayIso;
  }

  private isIsoDisabled(iso: string): boolean {
    const minIso = this.min();
    const maxIso = this.max();
    return (!!minIso && iso < minIso) || (!!maxIso && iso > maxIso);
  }

  private moveActiveByDays(delta: number): void {
    const current =
      parseIsoDate(this.activeIso()) ?? parseIsoDate(this.value()) ?? this.viewMonth();
    this.setActiveDate(addDays(current, delta), { focus: true });
  }

  private moveActiveToMonthEdge(edge: 'start' | 'end'): void {
    const view = this.viewMonth();
    const target = edge === 'start' ? startOfMonth(view) : endOfMonth(view);
    this.setActiveDate(target, { focus: true });
  }

  private setActiveDate(date: Date, options: { focus: boolean }): void {
    let next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    let iso = toIsoDate(next);
    const minIso = this.min();
    const maxIso = this.max();

    if (minIso && iso < minIso) {
      const parsed = parseIsoDate(minIso);
      if (parsed) {
        next = parsed;
        iso = minIso;
      }
    }
    if (maxIso && iso > maxIso) {
      const parsed = parseIsoDate(maxIso);
      if (parsed) {
        next = parsed;
        iso = maxIso;
      }
    }

    this.viewMonth.set(startOfMonth(next));
    this.activeIso.set(iso);
    if (options.focus) {
      this.focusActiveDay();
    }
  }

  private focusActiveDay(): void {
    afterNextRender(
      () => {
        const panel = document.getElementById(this.panelId);
        const active = this.activeIso();
        const button = panel?.querySelector(
          `.vb-datepicker__day[data-iso="${active}"]`,
        ) as HTMLButtonElement | null;
        button?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  private updatePanelPosition(panelHeightPx: number): void {
    const trigger =
      this.elementRef.nativeElement.querySelector('.vb-datepicker__trigger') ??
      this.elementRef.nativeElement;
    const rect = trigger.getBoundingClientRect();
    const panelWidth = PANEL_WIDTH_PX;
    const gap = PANEL_TRIGGER_GAP_PX;
    const edge = PANEL_VIEWPORT_GAP_PX;

    let left = Math.round(rect.left);
    const maxLeft = Math.max(edge, window.innerWidth - panelWidth - edge);
    left = Math.min(Math.max(edge, left), maxLeft);

    const spaceBelow = window.innerHeight - rect.bottom - gap - edge;
    const spaceAbove = rect.top - gap - edge;
    const placeAbove =
      panelHeightPx > spaceBelow &&
      spaceAbove > spaceBelow &&
      spaceAbove >= Math.min(panelHeightPx, 160);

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
