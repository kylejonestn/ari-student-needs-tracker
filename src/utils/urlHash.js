/* ==========================================
   Aegis Gifted Tracker - URL Hash Anchor Helper
   ========================================== */

export const VALID_TABS = new Set([
  "dashboard",
  "students",
  "screening",
  "iep",
  "progress",
  "sel",
  "pdf-diff",
  "insights",
  "settings",
]);

export const EDITABLE_TABS = new Set([
  "students",
  "screening",
  "iep",
  "progress",
  "sel",
]);

/**
 * Parse a location.hash string like "#students/stu_123" into { tab, itemId }.
 */
export function parseUrlHash(hashStr = "") {
  const clean = String(hashStr || "").replace(/^#\/?/, "").trim();
  if (!clean) return { tab: "dashboard", itemId: null };

  const slashIdx = clean.indexOf("/");
  const rawTab = slashIdx === -1 ? clean : clean.slice(0, slashIdx);
  const rawItem = slashIdx === -1 ? "" : clean.slice(slashIdx + 1);

  const tab = VALID_TABS.has(rawTab) ? rawTab : "dashboard";
  let itemId = null;
  if (rawItem) {
    try {
      itemId = decodeURIComponent(rawItem);
    } catch {
      itemId = rawItem;
    }
  }
  return { tab, itemId };
}

/**
 * Build a URL hash anchor like "#students/stu_123" or "#dashboard".
 */
export function buildUrlHash(tab, itemId = null) {
  const safeTab = VALID_TABS.has(tab) ? tab : "dashboard";
  if (itemId) {
    return `#${safeTab}/${encodeURIComponent(itemId)}`;
  }
  return `#${safeTab}`;
}
