import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  input,
  output,
  signal,
} from '@angular/core';

export type VbAlertTone = 'neutral' | 'info' | 'success' | 'warn' | 'error';

@Component({
  selector: 'vb-alert',
  standalone: true,
  templateUrl: './vb-alert.component.html',
  styleUrl: './vb-alert.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbAlertComponent {
  /** Visual emphasis and default ARIA role (see template). */
  readonly tone = input<VbAlertTone>('neutral');
  readonly title = input<string>('');
  readonly dismissible = input(false, { transform: booleanAttribute });
  /** Accessible name for the dismiss control. */
  readonly dismissAriaLabel = input('Dismiss');

  readonly dismiss = output<void>();

  protected readonly exiting = signal(false);
  private exitFallbackTimer: number | null = null;

  protected alertRole(): 'alert' | 'status' {
    return this.tone() === 'error' ? 'alert' : 'status';
  }

  protected onDismissClick(): void {
    if (this.exiting()) {
      return;
    }
    this.exiting.set(true);
    this.clearExitFallback();
    this.exitFallbackTimer = window.setTimeout(() => this.finishDismiss(), 280);
  }

  protected onAnimationEnd(event: AnimationEvent): void {
    if (!this.exiting()) {
      return;
    }
    if (event.target !== event.currentTarget) {
      return;
    }
    this.finishDismiss();
  }

  private finishDismiss(): void {
    if (!this.exiting()) {
      return;
    }
    this.clearExitFallback();
    this.dismiss.emit();
  }

  private clearExitFallback(): void {
    if (this.exitFallbackTimer != null) {
      window.clearTimeout(this.exitFallbackTimer);
      this.exitFallbackTimer = null;
    }
  }
}
