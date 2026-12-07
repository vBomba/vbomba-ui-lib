import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Coordinates exclusive open state across vb-menu / vb-select / vb-datepicker (and similar) dropdowns.
 * Opening one layer should dismiss every other layer still open.
 */
@Injectable({ providedIn: 'root' })
export class VbDropdownDismissService {
  private readonly dismissSubject = new Subject<unknown>();

  /** Emits the opener identity so that opener can ignore its own dismiss broadcast. */
  readonly dismissals$ = this.dismissSubject.asObservable();

  dismissOthers(source: unknown): void {
    this.dismissSubject.next(source);
  }
}
