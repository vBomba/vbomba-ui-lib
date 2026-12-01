import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  input,
  model,
  output,
} from '@angular/core';

@Component({
  selector: 'vb-search-field',
  standalone: true,
  templateUrl: './vb-search-field.component.html',
  styleUrl: './vb-search-field.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbSearchFieldComponent {
  /** Two-way bound search query. */
  readonly value = model<string>('');

  readonly placeholder = input('Search…');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly clearable = input(true, { transform: booleanAttribute });
  readonly id = input<string | undefined>(undefined);
  readonly name = input<string | undefined>(undefined);
  readonly ariaLabel = input('Search', { alias: 'aria-label' });
  readonly clearAriaLabel = input('Clear search', { alias: 'clear-aria-label' });
  /** Boxicons classes for the leading icon. */
  readonly iconClass = input('bx bx-search');

  /** Emits the current value when Enter is pressed. */
  readonly search = output<string>();
  readonly cleared = output<void>();

  protected onInput(raw: Event): void {
    this.value.set((raw.target as HTMLInputElement).value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.search.emit(this.value());
    }
  }

  protected clear(): void {
    if (this.disabled() || !this.value()) {
      return;
    }
    this.value.set('');
    this.cleared.emit();
  }
}
