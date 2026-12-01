export interface VbBreadcrumbItem {
  label: string;
  /** Router path for navigable crumbs; omit (or leave empty) for the current page. */
  path?: string;
  /** Optional Boxicons classes, e.g. `bx bx-home-alt`. */
  iconClass?: string;
}
