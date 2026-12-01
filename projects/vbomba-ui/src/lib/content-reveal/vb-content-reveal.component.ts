import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

/**
 * Crossfades between a skeleton slot and real content.
 * Mark projected nodes with `vbRevealSkeleton` / `vbRevealContent`.
 */
@Component({
  selector: 'vb-content-reveal',
  standalone: true,
  templateUrl: './vb-content-reveal.component.html',
  styleUrl: './vb-content-reveal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbContentRevealComponent {
  readonly loading = input(false, { transform: booleanAttribute });
}
