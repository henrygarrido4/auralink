import { expect, test } from './fixtures';
import { builtRoutes } from './routes';

const SITE = 'https://auralinkstudio.com';

/**
 * Every built page must ship the metadata search engines and AI answer
 * engines rely on. Keep this in sync with docs/seo-aeo-geo.md.
 */
test('every built page has valid SEO basics', async ({ page }) => {
  const routes = builtRoutes();
  expect(routes.length, 'the build produced at least one page').toBeGreaterThan(0);
  // One visit per page, so the time grows with the site: 2 seconds per page.
  test.setTimeout(routes.length * 2_000);
  const titles: string[] = [];

  for (const route of routes) {
    await test.step(route, async () => {
      const response = await page.goto(route);
      expect(response?.status(), `${route} responds 200`).toBe(200);

      const title = await page.title();
      expect(title.length, `${route} title length`).toBeGreaterThanOrEqual(10);
      expect(title.length, `${route} title length`).toBeLessThanOrEqual(70);
      titles.push(title);
      await expect(page.locator('meta[property="og:title"]'), `${route} og:title`).toHaveAttribute(
        'content',
        title,
      );

      const description = await page.locator('meta[name="description"]').getAttribute('content');
      expect(description, `${route} has a meta description`).toBeTruthy();
      expect(description!.length, `${route} description length`).toBeGreaterThanOrEqual(50);
      expect(description!.length, `${route} description length`).toBeLessThanOrEqual(160);

      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical, `${route} canonical`).toMatch(new RegExp(`^${SITE}`));

      await expect(page.locator('html'), `${route} lang`).toHaveAttribute('lang', /^[a-z]{2}/);
      await expect(page.locator('meta[name="viewport"]'), `${route} viewport`).toHaveCount(1);
      await expect(page.locator('h1'), `${route} has exactly one h1`).toHaveCount(1);

      const imagesMissingAlt = await page.locator('img:not([alt])').count();
      expect(imagesMissingAlt, `${route} images without alt attribute`).toBe(0);

      const jsonLdBlocks = await page
        .locator('script[type="application/ld+json"]')
        .allTextContents();
      for (const block of jsonLdBlocks) {
        expect(() => JSON.parse(block), `${route} JSON-LD parses`).not.toThrow();
      }
    });
  }
  const repeated = titles.filter((title, index) => titles.indexOf(title) !== index);
  expect(repeated, 'titles used on more than one page').toEqual([]);
});

/**
 * The hub and studio pages say in a search result what they hold, not only their name in the
 * navigation ("Services", "Our Work"), which stays the page's own label (Sprint 2, 2026-12-23).
 */
test('the services, industries, work, and about pages have titles a searcher can choose by', async ({
  page,
}) => {
  for (const [route, title] of [
    ['/services/', 'Website and Digital Marketing Services'],
    ['/industries/', 'Industries We Build Websites For'],
    ['/work/', 'Live Websites and Design Concepts'],
    ['/about/', 'Meet Henry Garrido, Founder and Developer'],
  ]) {
    await page.goto(route);
    await expect(page, route).toHaveTitle(`${title} | Auralink Studio`);
  }
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'Meet Henry Garrido, the Houston developer behind Auralink Studio. Learn how he works with you to plan, design, and build your website.',
  );
});

/**
 * The home page's structured data (`src/components/seo/HomePageSchema.astro`): the studio as an
 * `Organization` and the site as a `WebSite`, in one graph, in exactly one script. Google's Rich
 * Results Test found "No items detected" on the page until 2026-11-27; one script, so the layout
 * never doubles it.
 */
test('the home page carries the Organization and WebSite graph once', async ({ page }) => {
  await page.goto('/');
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(blocks, 'one JSON-LD block').toHaveLength(1);
  const { '@graph': graph } = JSON.parse(blocks[0]) as { '@graph': Record<string, unknown>[] };
  const organization = graph.find((node) => node['@type'] === 'Organization');
  expect(organization?.['@id'], 'the Organization and its id').toBe(`${SITE}/#organization`);
  expect(
    graph.some((node) => node['@type'] === 'WebSite'),
    'a WebSite node',
  ).toBe(true);
});

type Node = Record<string, unknown>;

/** Every object in a JSON-LD document, however deep, with the property that holds it. */
const nodesOf = (value: unknown, property = ''): { property: string; node: Node }[] => {
  if (Array.isArray(value)) return value.flatMap((entry) => nodesOf(entry, property));
  if (typeof value !== 'object' || value === null) return [];
  return [
    { property, node: value as Node },
    ...Object.entries(value).flatMap(([key, entry]) => nodesOf(entry, key)),
  ];
};

/**
 * One studio and one site on every page (Sprint 2, 2026-12-23): the ids the home page's graph
 * defines, on every reference to either, at any depth. An id somewhere in the script is not
 * enough: until then the hubs, pricing, and work pages named the studio 17 times without one.
 */
test('every page refers to the same studio and the same site, by the home page ids', async ({
  request,
}) => {
  const studio = { '@type': 'Organization', '@id': `${SITE}/#organization` };
  const site = { '@type': 'WebSite', '@id': `${SITE}/#website` };
  const shared = { name: 'Auralink Studio', url: `${SITE}/` };
  /** The properties that hold the studio, and the one that holds the site. */
  const studioProperties = ['about', 'provider', 'seller', 'creator'];
  const pageTypes = ['WebPage', 'AboutPage', 'CollectionPage', 'ContactPage', 'FAQPage'];
  const studioReferences: Record<string, number> = {};

  const routes = builtRoutes();
  expect(routes, 'every page of the site').toHaveLength(33);
  for (const route of routes) {
    await test.step(route, async () => {
      const html = await (await request.get(route)).text();
      const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
      expect(blocks, 'one JSON-LD block').toHaveLength(1);
      const nodes = nodesOf(JSON.parse(blocks[0][1]));
      const typed = (type: string) => nodes.filter(({ node }) => node['@type'] === type);

      expect(typed('Organization').length, 'names the studio').toBeGreaterThan(0);
      expect(typed('WebSite').length, 'names the site').toBeGreaterThan(0);
      for (const { node } of typed('Organization')) {
        expect(node).toMatchObject({ ...studio, ...shared });
      }
      for (const { node } of typed('WebSite')) expect(node).toMatchObject({ ...site, ...shared });

      for (const { property, node } of nodes) {
        if (studioProperties.includes(property)) expect(node, property).toMatchObject(studio);
        if (property === 'isPartOf') expect(node, property).toMatchObject(site);
        if (property === 'publisher') expect(node, property).toEqual({ '@id': studio['@id'] });
        // A page says which site it belongs to, the questions included.
        if (pageTypes.includes(node['@type'] as string)) {
          expect(node.isPartOf, `${String(node['@type'])} belongs to the site`).toBeTruthy();
        }
        // The studio's street address stays private, and nothing is claimed that no page shows.
        for (const key of ['streetAddress', 'postalCode', 'sameAs', 'aggregateRating', 'review']) {
          expect(node, `no ${key}`).not.toHaveProperty(key);
        }
      }
      if (route !== '/pricing/') expect(typed('Offer'), 'prices only on /pricing/').toEqual([]);
      studioReferences[route] = typed('Organization').length;
    });
  }

  // The references that carried no id before, still there and still one per role.
  expect(studioReferences).toMatchObject({
    '/about/': 1,
    '/contact/': 1,
    '/industries/': 1,
    '/privacy/': 1,
    '/services/': 1,
    // The page, two providers, three packages, and the monthly plan.
    '/pricing/': 7,
    // The page and the maker of each of the four projects.
    '/work/': 5,
  });
});

/**
 * Claims the site no longer makes, since nothing on record supports them (Sprint 2, 2026-12-23;
 * docs/content-strategy.md): speed scores, why visitors stay, how fast buyers decide, which ad or
 * visit brought a lead, and that hosting is optional. Read from each page's whole HTML, so the
 * metadata, the structured data, the closed answers, and the alt text are covered with the visible
 * copy.
 */
const RETIRED = [
  '100/100',
  "Google's speed test",
  'Every lead counted',
  'where leads come from',
  'fits their budget',
  'which visits turn into leads',
  'send buyers our way',
  'a dozen communities',
  'find their path in a second',
  'most of its business starts with a phone call',
  'vet a carrier in minutes',
  'so you know which ad brought it',
  'which inquiries became customers',
  'tracking that ties spend to inquiries',
  'Follow up every inquiry',
  'the first call decides the job',
  'decides in a minute',
  'we review which pages bring inquiries',
  'render well everywhere',
  'looks right in every inbox',
  'never hunts for the button',
  'is the only other ongoing cost',
  'Hosting and Website Care are separate and optional',
  'we can distinguish messages from booked calls',
  'Some inquiries have no recorded source',
  'Some sources stay unknown',
  'It works when the goal is specific',
  'so paid attention is not wasted',
  'Creates demand among people who fit',
  'ads that earn attention',
  'it sends them elsewhere',
  'Live with inquiry tracking',
  'which capabilities draw inquiries',
  'The fastest, lightest site possible',
  'pages that load instantly',
  'makes sure a person follows up',
  'pages for each service and area, so nearby homeowners',
];

test('no page repeats a claim the studio cannot show', async ({ request }) => {
  const plain = (text: string) => text.replace(/&#39;|&#x27;|’/g, "'").replace(/\s+/g, ' ');
  for (const route of builtRoutes()) {
    const html = plain(await (await request.get(route)).text());
    const found = RETIRED.filter((claim) => html.includes(claim));
    expect(found, `${route}: retired claims`).toEqual([]);
  }
});
