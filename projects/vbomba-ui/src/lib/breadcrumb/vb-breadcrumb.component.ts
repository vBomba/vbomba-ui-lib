import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { VbBreadcrumbItem } from './vb-breadcrumb-item';

@Component({
  selector: 'vb-breadcrumb',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './vb-breadcrumb.component.html',
  styleUrl: './vb-breadcrumb.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbBreadcrumbComponent {
  readonly items = input<VbBreadcrumbItem[]>([]);
  readonly ariaLabel = input('Breadcrumb', { alias: 'aria-label' });

  protected isCurrent(index: number): boolean {
    const items = this.items();
    const item = items[index];
    if (!item) {
      return false;
    }
    return index === items.length - 1 || !item.path;
  }
}
