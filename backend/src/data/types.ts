// The data-access contract the rest of the app codes against.
//
// WHY an interface: the template ships TWO interchangeable implementations —
// SQLite (default, zero-config) and Supabase (when keys are present). Routes
// depend ONLY on this interface, so switching drivers (or adding a new one) is a
// config change, not a rewrite.
//
// HOW to extend (Claude, read this):
//   1. Add the method here (e.g. `deleteItem(id): Promise<void>`).
//   2. Implement it in BOTH src/data/sqlite.ts and src/data/supabase.ts.
//   3. Use it from a route via `getStore()`.
// Keep methods async even in SQLite (which is sync) so the interface is uniform
// and the Supabase impl (which is async) fits without changing call sites.

export interface Item {
  id: string;
  title: string;
  done: boolean;
  created_at: string; // ISO timestamp
}

export interface NewItem {
  title: string;
  done?: boolean;
}

export interface Store {
  /** Name of the active driver — handy for /api/health and debugging. */
  readonly driver: "sqlite" | "supabase";

  /** Run any one-time setup (create tables, etc.). Safe to call repeatedly. */
  init(): Promise<void>;

  listItems(): Promise<Item[]>;
  createItem(input: NewItem): Promise<Item>;
  toggleItem(id: string): Promise<Item | null>;
  deleteItem(id: string): Promise<boolean>;
}
