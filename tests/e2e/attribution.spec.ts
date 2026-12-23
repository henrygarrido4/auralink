import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from './fixtures';
import { inquiryPackages, pricingPackages, websiteCare } from '../../src/data/pricing';
import { contactDetails, contactRoutes } from '../../src/data/site';
import { watchConsole } from './console';

/**
 * Lead attribution, the booking event, contact clicks, the service boxes, and the package field
 * (audit item S1-1, 2026-12-05; docs/architecture.md, "Analytics: lead attribution, the booking
 * event, and contact clicks"): src/lib/attribution.ts, src/lib/lead-tracking.ts,
 * src/lib/inquiry-form.ts, src/lib/booking-embed.ts, and ProjectInquiryForm.astro.
 *
 * As in contact.spec.ts, neither Netlify nor Calendly is reached: the form's POST is answered by
 * the test, Calendly's widget script by a stub that merges the page, URL and option tags, and the
 * booking page by a blank document, from which the test posts Calendly's messages itself. No
 * inquiry is sent and nothing is booked.
 */

const ENDPOINT = '**/';
const WIDGET = 'https://assets.calendly.com/**';
const CALENDLY = 'https://calendly.com/**';

const WIDGET_STUB = `
  window.Calendly = {
    initInlineWidget(options) {
      const frame = document.createElement('iframe');
      const src = new URL(options.url);
      const host = new URLSearchParams(location.search);
      // Calendly inherits tags from the host page. The widget URL overrides them, then utm wins.
      for (const [key, name] of Object.entries({
        utmSource: 'utm_source', utmMedium: 'utm_medium', utmCampaign: 'utm_campaign',
        utmContent: 'utm_content', utmTerm: 'utm_term', salesforceUuid: 'salesforce_uuid',
      })) {
        const value = options.utm?.[key] ?? src.searchParams.get(name) ?? host.get(name);
        if (value !== null) src.searchParams.set(name, value);
      }
      frame.src = src.href;
      frame.title = 'Select a Date & Time - Calendly';
      frame.addEventListener('load', () => {
        if (options.resize) options.parentElement.style.height = '602px';
      });
      options.parentElement.appendChild(frame);
    },
  };
`;

/** Every tag a link from an ad can carry, with values unlike one another. */
const TAGS = {
  utm_source: 'facebook',
  utm_medium: 'paid_social',
  utm_campaign: 'website_packages',
  utm_content: 'carousel_a',
  utm_term: 'houston web design',
  fbclid: 'IwAR0abc123',
} as const;
const UTM_NAMES = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
const HIDDEN = [...Object.keys(TAGS), 'landing_page'];
const query = (tags: Record<string, string>) => new URLSearchParams(tags).toString();

const form = (page: Page) => page.locator('form[name="project-inquiry"]');
const embed = (page: Page) => page.locator('[data-booking-embed]');
const packageField = (page: Page) => page.getByLabel('Which package are you considering?');

/** Answers the form's POST in place of Netlify and records each body. */
async function answerPosts(page: Page) {
  const bodies: URLSearchParams[] = [];
  await page.route(ENDPOINT, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    bodies.push(new URLSearchParams(route.request().postData() ?? ''));
    await route.fulfill({ status: 200, contentType: 'text/html', body: '' });
  });
  return bodies;
}

/** Fills the required fields and sends; waits for the confirmation. */
async function sendMessage(page: Page) {
  await page.getByLabel('Your name').fill('Jamie Rivera');
  await page.getByLabel('Email address').fill('jamie@example.com');
  await page.getByLabel('Tell us about your project').fill('We need a new website for our clinic.');
  await form(page).getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('heading', { name: 'Message sent.' })).toBeVisible();
}

/** The `dataLayer` entries with the given event name, as pushed (with any `event_id`). */
const rawPushes = (page: Page, event: string) =>
  page.evaluate(
    (name) =>
      ((window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []).filter(
        (entry) => (entry as { event?: unknown } | null)?.event === name,
      ) as Record<string, unknown>[],
    event,
  );

/** The same entries without their random `event_id`, for exact comparison. */
const pushes = async (page: Page, event: string) =>
  (await rawPushes(page, event)).map(({ event_id: _id, ...rest }) => rest);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Posts a Calendly event from the stubbed booking frame, as Calendly's page does. */
async function postFromCalendly(page: Page, name: string) {
  const calendly = page.frame({ url: /^https:\/\/calendly\.com\// });
  expect(calendly, 'the booking page is framed from Calendly').toBeTruthy();
  await calendly!.evaluate((event) => parent.postMessage({ event, payload: {} }, '*'), name);
}

test.beforeEach(async ({ page }) => {
  await page.route(WIDGET, (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: WIDGET_STUB }),
  );
  await page.route(CALENDLY, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><title>Calendly</title><p>Booking page</p>',
    }),
  );
});

test('the attribution fields are declared in the built form, so Netlify detects them', () => {
  const html = readFileSync(join(process.cwd(), 'dist/contact/index.html'), 'utf8');
  const markup = /<form[^>]*name="project-inquiry"[\s\S]*?<\/form>/.exec(html)?.[0] ?? '';
  expect(markup).not.toBe('');
  for (const name of HIDDEN) {
    expect(markup, `${name} is a hidden input`).toMatch(
      new RegExp(
        `<input[^>]*type="hidden"[^>]*name="${name}"|<input[^>]*name="${name}"[^>]*type="hidden"`,
      ),
    );
  }
  expect(markup).toMatch(/<select[^>]*name="package"/);
});

test('the first page and its tags travel with a message sent later in the visit, with the package chosen', async ({
  page,
}) => {
  const watched = watchConsole(page);
  const bodies = await answerPosts(page);
  await page.goto(`/pricing/?${query(TAGS)}`);
  // The studio's pick, whose button names the Business package.
  const business = pricingPackages.find((pkg) => pkg.id === 'business')!;
  await page.getByRole('link', { name: business.cta, exact: true }).click();
  await expect(page).toHaveURL(/\/contact\/\?package=business$/);

  // The scheduler, on show first, carries the visit's UTM tags and never the click id.
  const frame = embed(page).locator('iframe');
  await expect(frame).toHaveCount(1);
  const src = new URL((await frame.getAttribute('src'))!);
  expect(`${src.origin}${src.pathname}`).toBe(contactDetails.booking.url);
  for (const name of UTM_NAMES) expect(src.searchParams.get(name), name).toBe(TAGS[name]);
  expect(src.searchParams.get('fbclid')).toBeNull();
  expect(src.searchParams.get('hide_event_type_details')).toBe('1');
  // So does the link to Calendly's own page, hidden behind the loaded scheduler.
  const fallback = new URL((await page.locator('a[data-booking-link]').getAttribute('href'))!);
  expect(`${fallback.origin}${fallback.pathname}`).toBe(contactDetails.booking.url);
  for (const name of UTM_NAMES) expect(fallback.searchParams.get(name), name).toBe(TAGS[name]);
  expect(fallback.searchParams.get('fbclid')).toBeNull();

  await page.getByRole('tab', { name: 'Send a message' }).click();
  await expect(packageField(page)).toHaveValue('Business');
  await sendMessage(page);
  expect(bodies).toHaveLength(1);
  const sent = bodies[0]!;
  for (const [name, value] of Object.entries(TAGS)) expect(sent.get(name), name).toBe(value);
  expect(sent.get('landing_page'), 'the first page of the visit').toBe('/pricing/');
  expect(sent.get('package')).toBe('Business');
  expect(sent.get('form-name')).toBe('project-inquiry');
  expect(watched.errors, 'no console or page errors').toEqual([]);
});

test('a later page with other tags does not replace the first record of the visit', async ({
  page,
}) => {
  const bodies = await answerPosts(page);
  await page.goto(`/services/?${query({ utm_source: 'google', utm_medium: 'cpc' })}`);
  await page.goto(`/contact/?${query({ utm_source: 'newsletter' })}#send-message`);
  await sendMessage(page);
  const sent = bodies[0]!;
  expect(sent.get('utm_source')).toBe('google');
  expect(sent.get('utm_medium')).toBe('cpc');
  expect(sent.get('utm_campaign')).toBe('');
  expect(sent.get('fbclid')).toBe('');
  expect(sent.get('landing_page')).toBe('/services/');
});

for (const landing of ['/services/', '/services/?utm_source=google&utm_term=a%2Bb%20studio']) {
  test(`booking and inquiry keep the campaign from ${landing} when a later link adds tags`, async ({
    page,
  }) => {
    await page.goto(landing);
    const contact = `/contact/?${query(TAGS)}&salesforce_uuid=ignored#book-call`;
    await page.goto(contact);
    await expect(embed(page)).toHaveAttribute('data-booking-state', 'ready');
    expect(new URL(page.url()).search).toBe(new URL(contact, page.url()).search);
    const frame = new URL((await embed(page).locator('iframe').getAttribute('src'))!);
    const link = new URL((await page.locator('a[data-booking-link]').getAttribute('href'))!);
    const first = new URL(landing, page.url()).searchParams;
    for (const name of UTM_NAMES) {
      const value = first.get(name) ?? '';
      await expect(form(page).locator(`input[name="${name}"]`)).toHaveValue(value);
      expect(frame.searchParams.get(name) ?? '', name).toBe(value);
      expect(link.searchParams.get(name), name).toBe(first.get(name));
    }
    for (const url of [frame, link]) {
      expect(url.searchParams.get('salesforce_uuid') ?? '').toBe('');
      expect(url.searchParams.has('fbclid')).toBe(false);
      expect(url.searchParams.has('landing_page')).toBe(false);
    }
  });
}

test('a visit with no tags sends the landing page and empty tags', async ({ page }) => {
  const bodies = await answerPosts(page);
  await page.goto(contactRoutes.sendMessage);
  await sendMessage(page);
  const sent = bodies[0]!;
  for (const name of Object.keys(TAGS)) expect(sent.get(name), name).toBe('');
  expect(sent.get('landing_page')).toBe('/contact/');
  expect(sent.get('package')).toBe('');
});

test('the campaign length cap keeps the booking and form tags encodable', async ({ page }) => {
  const prefix = 'a'.repeat(254);
  await page.goto(`/contact/?${query({ utm_content: prefix + '📣' })}`);
  await expect(embed(page)).toHaveAttribute('data-booking-state', 'ready');
  await expect(form(page).locator('input[name="utm_content"]')).toHaveValue(prefix);
  const frame = new URL((await embed(page).locator('iframe').getAttribute('src'))!);
  expect(frame.searchParams.get('utm_content')).toBe(prefix);
});

test("an Instagram bio link's mended tags and a Facebook click id after the fragment are kept", async ({
  page,
}) => {
  const bodies = await answerPosts(page);
  // Facebook adds its click id after the fragment; the contact page moves it into the query.
  await page.goto(`/contact/?utm_source=instagram&utm_content=bio_link%23send-message`);
  await expect(page).toHaveURL(/\?utm_source=instagram&utm_content=bio_link#send-message$/);
  await sendMessage(page);
  expect(bodies[0]!.get('utm_content'), 'the value without the encoded fragment').toBe('bio_link');
  expect(bodies[0]!.get('utm_source')).toBe('instagram');

  const context = page.context();
  const second = await context.newPage();
  const more = await answerPosts(second);
  await second.goto('/contact/#send-message&fbclid=FBCLICK42');
  await expect(second).toHaveURL(/\/contact\/\?fbclid=FBCLICK42#send-message$/);
  await sendMessage(second);
  expect(more[0]!.get('fbclid')).toBe('FBCLICK42');
  await second.close();
});

test('with storage blocked, the page still sends the tags its own address carries', async ({
  page,
}) => {
  const watched = watchConsole(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new DOMException('Storage is blocked.', 'SecurityError');
      },
    });
  });
  const bodies = await answerPosts(page);
  await page.goto(`/contact/?${query({ utm_source: 'facebook', fbclid: 'IwAR9' })}#send-message`);
  await page.getByRole('tab', { name: 'Book a free call' }).click();
  await expect(embed(page)).toHaveAttribute('data-booking-state', 'ready');
  const frame = new URL((await embed(page).locator('iframe').getAttribute('src'))!);
  expect(frame.searchParams.get('utm_source')).toBe('facebook');
  expect(frame.searchParams.has('fbclid')).toBe(false);
  await page.getByRole('tab', { name: 'Send a message' }).click();
  await sendMessage(page);
  expect(bodies[0]!.get('utm_source')).toBe('facebook');
  expect(bodies[0]!.get('fbclid')).toBe('IwAR9');
  expect(bodies[0]!.get('landing_page')).toBe('/contact/');
  expect(watched.errors, 'no console or page errors').toEqual([]);
});

test("the link to Calendly's own page carries the visit's UTM tags too", async ({ page }) => {
  // Refused, so the placeholder and its link stay on show.
  await page.route(WIDGET, (route) => route.abort());
  await page.goto(`/contact/?${query(TAGS)}`);
  await expect(embed(page)).toHaveAttribute('data-booking-state', 'failed');
  const link = page.getByRole('link', { name: /^Open booking calendar/ });
  await expect(link).toBeVisible();
  const href = new URL((await link.getAttribute('href'))!);
  expect(`${href.origin}${href.pathname}`).toBe(contactDetails.booking.url);
  for (const name of UTM_NAMES) expect(href.searchParams.get(name), name).toBe(TAGS[name]);
  expect(href.searchParams.get('fbclid')).toBeNull();
});

test('a confirmed booking from Calendly pushes book_discovery_call once, after its lead, and nothing else does', async ({
  page,
}) => {
  await page.goto(contactRoutes.bookCall);
  await expect(embed(page)).toHaveAttribute('data-booking-state', 'ready');
  expect(await pushes(page, 'book_discovery_call'), 'none on arrival').toEqual([]);

  // The same message from the page's own origin is not Calendly's.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        window.addEventListener('message', (e) => e.data === 'settled' && resolve());
        window.postMessage({ event: 'calendly.event_scheduled', payload: {} }, '*');
        window.postMessage('settled', '*');
      }),
  );
  expect(await pushes(page, 'book_discovery_call'), 'not from another origin').toEqual([]);

  const post = (name: string) => postFromCalendly(page, name);
  await post('calendly.event_type_viewed');
  await post('calendly.date_and_time_selected');
  expect(await pushes(page, 'book_discovery_call'), 'a time chosen is not a booking').toEqual([]);
  await post('calendly.event_scheduled');
  await expect
    .poll(() => pushes(page, 'book_discovery_call'))
    .toEqual([{ event: 'book_discovery_call' }]);
  // The lead signal is unchanged, and comes first.
  const order = await page.evaluate(() =>
    ((window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [])
      .map((entry) => (entry as { event?: unknown } | null)?.event)
      .filter((event) => event === 'generate_lead' || event === 'book_discovery_call'),
  );
  expect(order).toEqual(['generate_lead', 'book_discovery_call']);
  expect(await pushes(page, 'generate_lead')).toEqual([
    { event: 'generate_lead', lead_source: 'discovery_call' },
  ]);
});

test('every lead and booking push carries its own event_id, a UUID, for Meta to deduplicate on', async ({
  page,
}) => {
  await answerPosts(page);
  await page.goto(contactRoutes.sendMessage);
  await sendMessage(page);
  await page.getByRole('tab', { name: 'Book a free call' }).click();
  await expect(embed(page)).toHaveAttribute('data-booking-state', 'ready');
  await postFromCalendly(page, 'calendly.event_scheduled');
  await expect.poll(async () => (await rawPushes(page, 'book_discovery_call')).length).toBe(1);
  await postFromCalendly(page, 'calendly.event_scheduled');
  await expect.poll(async () => (await rawPushes(page, 'book_discovery_call')).length).toBe(2);

  const leads = await rawPushes(page, 'generate_lead');
  const bookings = await rawPushes(page, 'book_discovery_call');
  // The event names and sources are unchanged; only the id is added.
  expect(leads.map((lead) => lead.lead_source)).toEqual([
    'inquiry_form',
    'discovery_call',
    'discovery_call',
  ]);
  const ids = [...leads, ...bookings].map((entry) => entry.event_id);
  for (const id of ids) expect(id, 'a non-empty UUID').toMatch(UUID);
  expect(new Set(ids).size, 'every push has its own id').toBe(ids.length);
});

test('without crypto.randomUUID the pushes still carry distinct UUIDs', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined });
  });
  await page.goto(contactRoutes.bookCall);
  await expect(embed(page)).toHaveAttribute('data-booking-state', 'ready');
  expect(await page.evaluate(() => typeof crypto.randomUUID)).toBe('undefined');
  await postFromCalendly(page, 'calendly.event_scheduled');
  await expect.poll(async () => (await rawPushes(page, 'book_discovery_call')).length).toBe(1);
  const ids = [
    ...(await rawPushes(page, 'generate_lead')),
    ...(await rawPushes(page, 'book_discovery_call')),
  ].map((entry) => entry.event_id);
  expect(ids).toHaveLength(2);
  for (const id of ids) expect(id).toMatch(UUID);
  expect(ids[0]).not.toBe(ids[1]);
});

test('following a phone or email link pushes contact_click with its method, and the link still works', async ({
  page,
}) => {
  await page.goto('/contact/');
  // Stands in for the dialler, the mail app, and navigation: records whether the page let a link
  // through, then keeps the browser on the page. It listens on the window, after the site's
  // listener on the document has run.
  await page.evaluate(() => {
    const seen: boolean[] = [];
    (window as unknown as { __defaultPrevented: boolean[] }).__defaultPrevented = seen;
    window.addEventListener('click', (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('a[href]')) return;
      seen.push(event.defaultPrevented);
      event.preventDefault();
    });
  });
  const main = page.locator('main');
  const phone = main.locator(`a[href="${contactDetails.phone.href}"]`).first();
  const mail = main.locator(`a[href="${contactDetails.emailHref}"]`).first();
  await expect(phone).toBeVisible();
  await expect(mail).toBeVisible();

  await phone.click();
  await mail.click();
  expect(await pushes(page, 'contact_click')).toEqual([
    { event: 'contact_click', method: 'phone' },
    { event: 'contact_click', method: 'email' },
  ]);
  expect(
    await page.evaluate(
      () => (window as unknown as { __defaultPrevented: boolean[] }).__defaultPrevented,
    ),
    'the site never stops the link',
  ).toEqual([false, false]);
  await expect(phone).toHaveAttribute('href', contactDetails.phone.href);
  await expect(mail).toHaveAttribute('href', contactDetails.emailHref);

  // Any other link pushes nothing.
  await page.locator('footer a[href="/privacy/"]').first().click();
  expect(await pushes(page, 'contact_click')).toHaveLength(2);
});

test('the interest boxes cover every service page in reading order, then Not sure yet', async ({
  page,
}) => {
  await page.goto(contactRoutes.sendMessage);
  const values = await form(page)
    .locator('input[type="checkbox"][name="services"]')
    .evaluateAll((els) => els.map((el) => (el as HTMLInputElement).value));
  expect(values).toEqual([
    'Custom Websites',
    'WordPress Websites',
    'Shopify Stores',
    'SEO',
    'Local SEO + Google Business Profile',
    'AEO & GEO',
    'Meta + Google Ads',
    'Email & Automation',
    'GoHighLevel',
    'Not sure yet',
  ]);
  // Each box is named by its label, and the new ones are sent like the old.
  const bodies = await answerPosts(page);
  await page.getByRole('checkbox', { name: 'Local SEO + Google Business Profile' }).check();
  await page.getByRole('checkbox', { name: 'Meta + Google Ads' }).check();
  await page.getByRole('checkbox', { name: 'GoHighLevel' }).check();
  await sendMessage(page);
  expect(bodies[0]!.getAll('services')).toEqual([
    'Local SEO + Google Business Profile',
    'Meta + Google Ads',
    'GoHighLevel',
  ]);
});

test('every pricing button opens the form with its package chosen, which the visitor can change', async ({
  page,
}) => {
  expect(inquiryPackages.map((option) => option.id)).toEqual([
    ...pricingPackages.map((pkg) => pkg.id),
    websiteCare.id,
  ]);
  for (const option of inquiryPackages) {
    await page.goto(`/contact/?package=${option.id}#send-message`);
    await expect(packageField(page), option.id).toHaveValue(option.name);
  }
  // `care`, the id the Meta proposal's links use (CR-03), names Website Care too.
  await page.goto('/contact/?package=care#send-message');
  await expect(packageField(page)).toHaveValue('Website Care');
  // An unknown id chooses nothing.
  await page.goto('/contact/?package=enterprise#send-message');
  await expect(packageField(page)).toHaveValue('');

  // Chosen, changed, sent; "Send another message" keeps the package from the address.
  const bodies = await answerPosts(page);
  await page.goto('/contact/?package=growth#send-message');
  await expect(packageField(page)).toHaveValue('Growth');
  await packageField(page).selectOption('Starter');
  await sendMessage(page);
  expect(bodies[0]!.get('package')).toBe('Starter');
  await page.getByRole('button', { name: 'Send another message' }).click();
  await expect(packageField(page)).toHaveValue('Growth');
});
