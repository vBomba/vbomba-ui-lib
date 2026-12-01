export interface VbMenuItem {
  /** Stable id used for tracking and selection events. */
  id: string;
  label: string;
  /** Boxicons classes, e.g. `bx bx-edit`. */
  iconClass?: string;
  disabled?: boolean;
  /** Styles the item as a destructive action. */
  danger?: boolean;
  /** Renders a separator line above this item. */
  dividerBefore?: boolean;
}
