/**
 * Where a visit came from, kept for the length of the visit so a lead can say so (audit item
 * S1-1, C-12: without it, cost per booked call from Meta cannot be measured outside GA4 and Meta).
 *
 * On the first page of a visit, `captureAttribution()` (run on every page from BaseLayout.astro)
 * reads the campaign tags from the address, `utm_source`, `utm_medium`, `utm_campaign`,
 * `utm_content`, `utm_term`, and Meta's click id `fbclid`, and notes the page's path as
 * `landing_page`. That first record is kept in `sessionStorage` for the rest of the visit (the
 * tab's session; a new tab or a later visit starts again) and is never overwritten by a later
 * page, so the record is first touch within the visit. Nothing else is stored: no name, address,
 * or anything typed.
 *
 * Storage may be blocked (private modes, strict settings) or throw; every access is wrapped, and
 * the page then falls back to what its own address says, so a visitor who lands on the contact
 * page from an ad is still attributed. The contact page's inline script mends a link Facebook or
 * Instagram changed (ContactOptions.astro) while the HTML is parsed, before this module runs, so
 * the tags are read from the mended address.
 *
 * Two readers: the inquiry form's hidden fields (src/lib/inquiry-form.ts) and the Calendly
 * scheduler and fallback link (src/lib/booking-embed.ts), which take the five `utm_*` tags only.
 */

/** The address's campaign tags this site keeps, in the order the form declares them. */
export const ATTRIBUTION_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'fbclid',
] as const;

export type AttributionParam = (typeof ATTRIBUTION_PARAMS)[number];
export type AttributionField = AttributionParam | 'landing_page';
export type Attribution = Partial<Record<AttributionField, string>>;

const KEY = 'auralink:attribution';
/** Calendly drops a UTM value longer than this; the same cap keeps the form's fields tidy. */
const MAX_LENGTH = 255;

/** Drop a cut-off surrogate pair so Calendly can encode even a tag ending in an emoji. */
function capped(value: string): string {
  return value.slice(0, MAX_LENGTH).replace(/[\uD800-\uDBFF]$/, '');
}

/** What this page's own address says: its tags, and its path as the landing page. */
function fromAddress(): Attribution {
  const params = new URLSearchParams(location.search);
  const record: Attribution = { landing_page: location.pathname };
  for (const name of ATTRIBUTION_PARAMS) {
    const value = params.get(name)?.trim();
    if (value) record[name] = capped(value);
  }
  return record;
}

function read(): Attribution | undefined {
  try {
    const stored = window.sessionStorage.getItem(KEY);
    if (!stored) return undefined;
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object') return undefined;
    const record: Attribution = {};
    for (const [name, value] of Object.entries(parsed)) {
      if (typeof value === 'string' && value) {
        record[name as AttributionField] = capped(value);
      }
    }
    return record;
  } catch {
    return undefined;
  }
}

/** Notes the visit's first page and tags once; later pages of the visit keep that record. */
export function captureAttribution(): void {
  if (read()) return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(fromAddress()));
  } catch {
    // Storage is blocked: `getAttribution` falls back to the current address.
  }
}

/** The visit's record, or, with storage blocked or empty, what this page's address says. */
export function getAttribution(): Attribution {
  return read() ?? fromAddress();
}

/** The address with the visit's `utm_*` tags set on it, for Calendly. Others are left as they are. */
export function withUtm(url: string): string {
  const attribution = getAttribution();
  const target = new URL(url);
  for (const name of ATTRIBUTION_PARAMS) {
    const value = attribution[name];
    if (name.startsWith('utm_') && value) target.searchParams.set(name, value);
  }
  return target.href;
}
