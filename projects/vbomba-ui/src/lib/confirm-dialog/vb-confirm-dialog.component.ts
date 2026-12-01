import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  input,
  model,
  output,
} from '@angular/core';
import { VbButtonComponent } from '../button/vb-button.component';
import { VbPopupComponent } from '../popup/vb-popup.component';

export type VbConfirmTone = 'primary' | 'danger';

@Component({
  selector: 'vb-confirm-dialog',
  standalone: true,
  imports: [VbPopupComponent, VbButtonComponent],
  templateUrl: './vb-confirm-dialog.component.html',
  styleUrl: './vb-confirm-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbConfirmDialogComponent {
  readonly open = model(false);
  readonly title = input<string>('Confirm');
  readonly message = input<string>('');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly confirmTone = input<VbConfirmTone>('primary');
  readonly closeOnBackdrop = input(true, { transform: booleanAttribute });
  readonly closeAriaLabel = input('Close dialog', { alias: 'close-aria-label' });

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private settledByAction = false;

  protected onConfirm(): void {
    this.settledByAction = true;
    this.open.set(false);
    this.confirmed.emit();
  }

  protected onCancel(): void {
    this.settledByAction = true;
    this.open.set(false);
    this.cancelled.emit();
  }

  /** Backdrop, Escape, or header close — not the footer action buttons. */
  protected onClosed(): void {
    if (this.settledByAction) {
      this.settledByAction = false;
      return;
    }
    this.cancelled.emit();
  }
}
