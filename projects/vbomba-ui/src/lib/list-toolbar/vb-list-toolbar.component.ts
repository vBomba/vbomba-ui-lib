import { ChangeDetectionStrategy, Component, booleanAttribute, input, model } from '@angular/core';
import { VbButtonComponent } from '../button/vb-button.component';

export type VbListToolbarDensity = 'comfortable' | 'compact';

/**
 * Chrome above a data list/table: search, filters, actions, optional density toggle.
 */
@Component({
  selector: 'vb-list-toolbar',
  standalone: true,
  imports: [VbButtonComponent],
  templateUrl: './vb-list-toolbar.component.html',
  styleUrl: './vb-list-toolbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.vb-list-toolbar-host--compact]': 'density() === "compact"',
  },
})
export class VbListToolbarComponent {
  readonly density = model<VbListToolbarDensity>('comfortable');
  readonly showDensityToggle = input(false, { transform: booleanAttribute });
  readonly densityAriaLabel = input('Toggle list density', { alias: 'density-aria-label' });

  protected toggleDensity(): void {
    this.density.update((value) => (value === 'comfortable' ? 'compact' : 'comfortable'));
  }
}
