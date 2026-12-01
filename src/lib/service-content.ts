// Service page content only the owner can supply that has no Service column
// yet. Keep this module free of database imports (sections import it).
//
// DESIGN.md "Layout": service pages list what goes and what stays, with
// owner-confirmed items only. Which items the business takes or refuses is an
// owner fact (CLAUDE.md "No fake data"), so every service starts without lists
// and its page shows a clearly marked placeholder. When the owner supplies the
// lists, add them here by service slug, in the owner's words. A later schema
// change can move them into Service columns (with the Phase 4 service editor).

export type ServiceItemLists = {
  /** Items the crew takes for this service. */
  goes: readonly string[];
  /** Items the crew does not take, or leaves in place. */
  stays: readonly string[];
};

export const SERVICE_ITEM_LISTS: Readonly<Record<string, ServiceItemLists>> = {};

/** The owner's lists for a service, or null until supplied (blank entries dropped). */
export function getServiceItemLists(
  slug: string,
  lists: Readonly<Record<string, ServiceItemLists>> = SERVICE_ITEM_LISTS,
): ServiceItemLists | null {
  if (!Object.hasOwn(lists, slug)) return null;
  const clean = (items: readonly string[]) => items.map((item) => item.trim()).filter(Boolean);
  const entry = { goes: clean(lists[slug].goes), stays: clean(lists[slug].stays) };
  return entry.goes.length > 0 || entry.stays.length > 0 ? entry : null;
}
