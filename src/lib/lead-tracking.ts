/**
 * Tells Google Tag Manager, and Microsoft Clarity, that a visitor has become a lead. The owner
 * asked for conversion tracking on 2026-11-21, once the GA4 tag and the Meta pixel were live in
 * the container (docs/architecture.md, "Analytics: Google Tag Manager").
 *
 * The contact page has no thank-you page to watch for: the inquiry form confirms in its own card
 * (src/lib/inquiry-form.ts) and a booking stays inside Calendly's frame (src/lib/booking-embed.ts),
 * so the URL never changes when a lead happens. This push is the signal instead: one entry on
 * `dataLayer`, `{ event: 'generate_lead', lead_source }`, named after GA4's recommended event
 * (https://developers.google.com/analytics/devguides/collection/ga4/reference/events#generate_lead).
 * The container listens for it with a Custom Event trigger and sends the GA4 event and Meta's
 * `Lead` event; which tags fire, and on which hostnames, is the container's configuration, not
 * this file's. Only the source travels: never the visitor's name, address, number, message, or
 * anything from the booking.
 *
 * `dataLayer` is created by the snippet in BaseLayout's head. When that script was blocked the
 * array is made here instead, and the push waits in it for nothing, harmlessly.
 *
 * Since 2026-11-26 the same call tells Microsoft Clarity, whose tag the same head script loads on
 * the live site: the source is set as a custom tag on the session, `generate_lead` is sent as a
 * custom event, and the session is upgraded so Clarity keeps its recording in full. `window.clarity`
 * is the queue stub from that head script, so a call made before the tag loads waits in it; when
 * the script was blocked there is no stub, and nothing is called.
 *
 * Two more signals since 2026-12-05 (audit item S1-1), each its own `dataLayer` event so the
 * container can map it on its own; neither changes `generate_lead`, which GA4's key event and
 * Meta's `Lead` depend on. `trackBooking()` pushes `{ event: 'book_discovery_call' }` after the
 * lead push of a booked call, so a booking can be counted apart from a message (Meta's `Schedule`,
 * once the owner maps it in the container). `trackContactClicks()` pushes
 * `{ event: 'contact_click', method: 'phone' | 'email' }` when any `tel:` or `mailto:` link on the
 * page is followed; it only listens, so the link works as it always did. Neither carries the
 * number, the address, or anything else. The container mappings the owner has to add are listed
 * in docs/architecture.md, "Analytics".
 *
 * Each lead and booking push also carries an `event_id`, a random UUID made for that push alone
 * (`crypto.randomUUID()`, or, where it is missing, a version 4 UUID from `getRandomValues`), so the
 * container can pass it to Meta as `eventID` and a later Conversions API setup can deduplicate the
 * browser's event against the server's (Meta's proposal review, CR-05, 2026-12-05). It identifies
 * the event, not the visitor, and is never stored. The event names and `lead_source` values are
 * unchanged.
 */

/** Where the lead came from: the inquiry form, or a discovery call booked in Calendly. */
export type LeadSource = 'inquiry_form' | 'discovery_call';

declare global {
  interface Window {
    dataLayer?: unknown[];
    /** Microsoft Clarity's API, or, until its tag loads, the queue stub from BaseLayout's head. */
    clarity?: { (method: string, ...args: unknown[]): void; q?: unknown[] };
  }
}

/** A fresh random UUID for one push. */
export function eventId(): string {
  try {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch {
    // Outside a secure context `randomUUID` is missing; the fallback below needs none.
  }
  const bytes = new Uint8Array(16);
  try {
    crypto.getRandomValues(bytes);
  } catch {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function trackLead(source: LeadSource): void {
  (window.dataLayer ??= []).push({
    event: 'generate_lead',
    lead_source: source,
    event_id: eventId(),
  });
  window.clarity?.('set', 'lead_source', source);
  window.clarity?.('event', 'generate_lead');
  window.clarity?.('upgrade', 'generate_lead');
}

/**
 * A discovery call booked in Calendly: its own event, pushed beside the call's `generate_lead`, with
 * its own `event_id` (Meta's `Lead` and `Schedule` are two events, each deduplicated on its own).
 */
export function trackBooking(): void {
  (window.dataLayer ??= []).push({ event: 'book_discovery_call', event_id: eventId() });
}

let listening = false;

/**
 * Signals each followed `tel:` or `mailto:` link on the page, wherever it is, with one listener on
 * the document. Nothing is prevented: the browser opens the dialler or mail app as before.
 */
export function trackContactClicks(): void {
  if (listening) return;
  listening = true;
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest<HTMLAnchorElement>('a[href]');
    const href = link?.getAttribute('href')?.trim().toLowerCase() ?? '';
    const method = href.startsWith('tel:') ? 'phone' : href.startsWith('mailto:') ? 'email' : null;
    if (method) (window.dataLayer ??= []).push({ event: 'contact_click', method });
  });
}
