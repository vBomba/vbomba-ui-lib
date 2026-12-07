import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

let nextFormFieldId = 0;

/**
 * Label + control + hint/error shell for `vb-input`, `vb-select`, `vb-datepicker`, `vb-textarea`, `vb-search-field`.
 */
@Component({
  selector: 'vb-form-field',
  standalone: true,
  templateUrl: './vb-form-field.component.html',
  styleUrl: './vb-form-field.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VbFormFieldComponent {
  readonly label = input('');
  readonly hint = input('');
  /** When set, replaces hint and marks the field invalid. */
  readonly error = input('');
  /** Associates the label with a control `id`. */
  readonly forId = input<string | undefined>(undefined);
  readonly required = input(false, { transform: booleanAttribute });

  protected readonly supportId = `vb-form-field-support-${nextFormFieldId++}`;
}
