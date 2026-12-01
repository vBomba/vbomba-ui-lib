import { FocusTrap, FocusTrapFactory } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';

let nextPopupId = 0;

@Component({
  selector: 'vb-popup',
  standalone: true,
  templateUrl: './vb-popup.component.html',
  styleUrl: './vb-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbPopupComponent {
  private readonly focusTrapFactory = inject(FocusTrapFactory);
  private readonly destroyRef = inject(DestroyRef);

  readonly open = model(false);
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly closeAriaLabel = input('Close popup', { alias: 'close-aria-label' });
  readonly closeOnBackdrop = input(true, { transform: booleanAttribute });

  readonly closed = output<void>();

  protected readonly titleId = `vb-popup-title-${nextPopupId++}`;
  protected readonly shown = signal(false);
  protected readonly exiting = signal(false);

  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private focusTrap: FocusTrap | null = null;
  private previouslyFocused: HTMLElement | null = null;
  private exitFallbackTimer: number | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.clearExitFallback();
      this.teardownFocusTrap();
    });

    effect(() => {
      const shouldOpen = this.open();
      if (shouldOpen) {
        this.exiting.set(false);
        this.shown.set(true);
        return;
      }
      if (this.shown() && !this.exiting()) {
        this.beginExit();
      }
    });

    effect(() => {
      const panel = this.panelRef()?.nativeElement;
      const active = this.shown() && !this.exiting();
      if (!active || !panel) {
        if (!active) {
          this.teardownFocusTrap();
        }
        return;
      }
      this.setupFocusTrap(panel);
    });
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.shown() && !this.exiting()) {
      this.close();
    }
  }

  protected close(): void {
    if (!this.shown() || this.exiting()) {
      return;
    }
    if (this.open()) {
      this.open.set(false);
      return;
    }
    this.beginExit();
  }

  protected onBackdropClick(): void {
    if (this.closeOnBackdrop()) {
      this.close();
    }
  }

  protected onPanelAnimationEnd(event: AnimationEvent): void {
    if (!this.exiting()) {
      return;
    }
    if (event.target !== event.currentTarget) {
      return;
    }
    this.finishExit();
  }

  private beginExit(): void {
    this.exiting.set(true);
    this.clearExitFallback();
    this.exitFallbackTimer = window.setTimeout(() => this.finishExit(), 320);
  }

  private finishExit(): void {
    if (!this.exiting() && !this.shown()) {
      return;
    }
    this.clearExitFallback();
    this.teardownFocusTrap(true);
    this.exiting.set(false);
    this.shown.set(false);
    if (this.open()) {
      this.open.set(false);
    }
    this.closed.emit();
  }

  private setupFocusTrap(panel: HTMLElement): void {
    if (this.focusTrap) {
      return;
    }
    this.previouslyFocused = document.activeElement as HTMLElement | null;
    this.focusTrap = this.focusTrapFactory.create(panel);
    void this.focusTrap.focusInitialElementWhenReady();
  }

  private teardownFocusTrap(restoreFocus = false): void {
    this.focusTrap?.destroy();
    this.focusTrap = null;
    if (restoreFocus) {
      this.previouslyFocused?.focus?.();
      this.previouslyFocused = null;
    }
  }

  private clearExitFallback(): void {
    if (this.exitFallbackTimer != null) {
      window.clearTimeout(this.exitFallbackTimer);
      this.exitFallbackTimer = null;
    }
  }
}
