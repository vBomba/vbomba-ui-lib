import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'vb-page-header',
  standalone: true,
  templateUrl: './vb-page-header.component.html',
  styleUrl: './vb-page-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbPageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input<string>('');
  /** Optional short label above the title. */
  readonly eyebrow = input<string>('');
}
