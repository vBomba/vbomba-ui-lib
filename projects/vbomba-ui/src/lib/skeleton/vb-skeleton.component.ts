import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
} from '@angular/core';

export type VbSkeletonVariant = 'text' | 'title' | 'avatar' | 'rect' | 'button';

@Component({
  selector: 'vb-skeleton',
  standalone: true,
  templateUrl: './vb-skeleton.component.html',
  styleUrl: './vb-skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-busy]': 'true',
    '[class.vb-skeleton-host--animated]': 'animated()',
  },
})
export class VbSkeletonComponent {
  readonly variant = input<VbSkeletonVariant>('text');
  /** CSS length (e.g. `12rem`, `60%`). */
  readonly width = input<string | undefined>(undefined);
  /** CSS length (e.g. `1rem`, `48px`). */
  readonly height = input<string | undefined>(undefined);
  /** Number of text lines when `variant` is `text` or `title`. */
  readonly lines = input(1, { transform: numberAttribute });
  readonly animated = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input('Loading', { alias: 'aria-label' });

  protected readonly lineIndexes = computed(() => {
    const count = Math.max(1, Math.floor(this.lines()) || 1);
    return Array.from({ length: count }, (_, index) => index);
  });
}
