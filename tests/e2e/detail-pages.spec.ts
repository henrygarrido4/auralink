import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from './fixtures';
import {
  industryPath,
  serviceCardById,
  servicePath,
  type Module,
  type PathsBlock,
} from '../../src/data/detail-pages';
import { industryPages } from '../../src/data/industry-pages';
import { servicePages } from '../../src/data/service-pages';
import {
  contactRoutes,
  heroSecondary,
  serviceCards,
  servicesPageCards,
  site,
} from '../../src/data/site';

/**
 * The industry and service detail pages (src/pages/industries/[slug].astro,
 * src/pages/services/[slug].astro; the owner's brief of 2026-11-20): one page per entry in
 * src/data/industry-pages/ and src/data/service-pages/ (one service page per card on the
 * services page: the six home cards and the three cards only that page shows), each with the
 * shared hero, its sections in the brief's order, four native FAQ disclosures that open from the
 * keyboard, the page's invitation, and the shared contact banner, which closes the page (the
 * owner removed the "Explore our services" navigation that followed it on 2026-11-20). The
 * JSON-LD on each page carries a BreadcrumbList that repeats the visible trail, a FAQPage whose
 * questions and answers are the visible ones, and a Service (service pages) or WebPage (industry
 * pages). An industry page's recommended services link to service pages, and the actions its paths
 * quote are examples, which nothing dresses as links. Page-level metadata, layout, and
 * accessibility are covered by the site-wide suites.
 */
const serviceRoutes = servicePages.map((page) => ({ page, route: servicePath(page.slug) }));
const industryRoutes = industryPages.map((page) => ({ page, route: industryPath(page.slug) }));

/** WebKit's Tab skips links, as Safari's does by default: Option+Tab reaches them. */
const tabKey = (browserName: string) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

const faqs = (page: Page) => page.locator('#faq details');

/** The page's JSON-LD graph, parsed. */
const graph = async (page: Page) => {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(blocks, 'one JSON-LD block').toHaveLength(1);
  const data = JSON.parse(blocks[0]) as { '@graph': Record<string, unknown>[] };
  return data['@graph'];
};

test('every service and industry page exists, with the shared hero and the sections in order', async ({
  page,
}) => {
  expect(servicePages, 'one service page per card').toHaveLength(
    serviceCards.length + servicesPageCards.length,
  );
  expect(industryRoutes, 'sixteen industry pages').toHaveLength(16);

  for (const { route } of [...serviceRoutes, ...industryRoutes]) {
    await test.step(route, async () => {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      const ids = await page.evaluate(() =>
        Array.from(document.querySelectorAll('main > section[id]'), (element) => element.id),
      );
      // The hero (no id) comes first; the invitation and the banner close the page.
      expect(ids.slice(-2)).toEqual(['next-step', 'project-contact']);
      await expect(page.locator('main > nav')).toHaveCount(0);
      expect(ids).toContain('approach');
      expect(ids).toContain('faq');
      await expect(page.locator('main > section').first()).toHaveAttribute(
        'aria-labelledby',
        'page-title',
      );
    });
  }
});

test.describe('questions', () => {
  test('four disclosures per page open from the keyboard and close again', async ({ page }) => {
    for (const route of [serviceRoutes[0].route, industryRoutes[5].route]) {
      await test.step(route, async () => {
        await page.goto(route);
        const items = faqs(page);
        await expect(items).toHaveCount(4);
        for (let i = 0; i < 4; i += 1) {
          const details = items.nth(i);
          const summary = details.locator('summary');
          await expect(details).toHaveJSProperty('open', false);
          await expect(summary).toHaveCSS('min-height', '44px');
          await summary.focus();
          await expect(summary).toBeFocused();
          await page.keyboard.press('Enter');
          await expect(details).toHaveJSProperty('open', true);
          await expect(details.locator('p')).toBeVisible();
          await page.keyboard.press('Space');
          await expect(details).toHaveJSProperty('open', false);
        }
      });
    }
  });

  test('the FAQ markup repeats the visible questions and answers', async ({ page }) => {
    // Every page, since its copy changes on its own (Sprint 2, 2026-12-23).
    test.setTimeout((serviceRoutes.length + industryRoutes.length) * 2_000);
    for (const { page: data, route } of [...serviceRoutes, ...industryRoutes]) {
      await test.step(route, async () => {
        await page.goto(route);
        const nodes = await graph(page);
        const faq = nodes.find((node) => node['@type'] === 'FAQPage') as {
          mainEntity: { name: string; acceptedAnswer: { text: string } }[];
        };
        expect(faq.mainEntity.map((entry) => entry.name)).toEqual(
          data.faqs.items.map((item) => item.question),
        );
        expect(faq.mainEntity.map((entry) => entry.acceptedAnswer.text)).toEqual(
          data.faqs.items.map((item) => item.answer),
        );
        await expect(faqs(page).locator('summary h3')).toHaveText(
          data.faqs.items.map((item) => item.question),
        );
        await expect(faqs(page).locator('p')).toHaveText(
          data.faqs.items.map((item) => item.answer),
        );
      });
    }
  });

  test('a service page describes a Service by its card; an industry page a WebPage for that audience', async ({
    page,
  }) => {
    test.setTimeout((serviceRoutes.length + industryRoutes.length) * 2_000);
    // The same studio and the same site as the home page's (audit items F16 and S2-2).
    const studio = { '@id': `${site.url}/#organization`, name: site.name };
    const isPartOf = { '@id': `${site.url}/#website`, name: site.name };
    for (const { page: data, route } of serviceRoutes) {
      await test.step(route, async () => {
        await page.goto(route);
        const name = serviceCardById(data.card).title;
        const url = `${site.url}${route}`;
        // The page belongs to the site; the service is what the page is about.
        expect((await graph(page))[0]).toMatchObject({
          '@type': 'Service',
          name,
          serviceType: name,
          description: data.metaDescription,
          url,
          provider: studio,
          mainEntityOfPage: { '@type': 'WebPage', name, url, isPartOf },
        });
      });
    }
    for (const { page: data, route } of industryRoutes) {
      await test.step(route, async () => {
        await page.goto(route);
        expect((await graph(page))[0]).toMatchObject({
          '@type': 'WebPage',
          name: data.name,
          description: data.metaDescription,
          url: `${site.url}${route}`,
          isPartOf,
          about: studio,
          audience: { '@type': 'BusinessAudience', name: data.name },
        });
      });
    }
  });
});

/**
 * The hero's trail (Sprint 2, 2026-12-23): below xl its last step is the page's yellow label, so it
 * has to be the whole name, in view, and still the current page rather than a link.
 */
test('the trail in view and the BreadcrumbList agree on every page, down to the canonical URL', async ({
  page,
}) => {
  test.setTimeout((serviceRoutes.length + industryRoutes.length) * 2_000);
  for (const { route } of [...serviceRoutes, ...industryRoutes]) {
    await test.step(route, async () => {
      await page.goto(route);
      const trail = page.getByRole('navigation', { name: 'Breadcrumb' });
      const links = trail.getByRole('link');
      await expect(links).toHaveCount(2);
      const current = trail.locator('[aria-current="page"]');
      await expect(current).toHaveCount(1);
      await expect(current).toBeVisible();
      await expect(current.locator('xpath=ancestor-or-self::a')).toHaveCount(0);

      const crumbs = (await graph(page)).find((node) => node['@type'] === 'BreadcrumbList') as {
        itemListElement: { position: number; name: string; item: string }[];
      };
      const [home, hub, last] = crumbs.itemListElement;
      expect(crumbs.itemListElement.map((crumb) => crumb.position)).toEqual([1, 2, 3]);
      await expect(links).toHaveText([home.name, hub.name]);
      await expect(current).toHaveText(last.name);
      for (const [index, crumb] of [home, hub].entries()) {
        const href = (await links.nth(index).getAttribute('href'))!;
        expect(new URL(href, site.url).href).toBe(crumb.item);
      }
      expect(last.item).toBe(`${site.url}${route}`);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', last.item);
    });
  }
});

test('the hero works from the keyboard: trail, booking, then prices, and Enter opens the booking tab', async ({
  page,
  browserName,
}) => {
  // Calendly is never reached.
  await page.route(/calendly\.com/, (route) => route.abort());
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const tab = tabKey(browserName);
  await page.goto('/industries/dental/');
  const band = page.locator('[aria-labelledby="page-title"]');
  const stops = ['Home', 'Industries', 'Book a free call', heroSecondary.prices.label].map((name) =>
    band.getByRole('link', { name, exact: true }),
  );
  const reached = async (index: number) => {
    await expect(stops[index]).toBeFocused();
    await expect(stops[index], 'a visible ring').not.toHaveCSS('outline-style', 'none');
    await expect
      .poll(
        () =>
          stops[index].evaluate(
            (link) =>
              link.getBoundingClientRect().top -
              document.querySelector('header')!.getBoundingClientRect().bottom,
          ),
        { message: 'clear of the navbar' },
      )
      .toBeGreaterThanOrEqual(0);
  };

  await stops[0].focus();
  for (const index of [1, 2, 3]) {
    await page.keyboard.press(tab);
    await reached(index);
  }
  for (const index of [2, 1, 0]) {
    await page.keyboard.press(`Shift+${tab}`);
    await reached(index);
  }

  // Start far enough down that the breadcrumbs are off screen. With no pause between keys,
  // a smooth scroll can be interrupted before it catches up with keyboard focus.
  await stops[3].focus();
  await stops[3].evaluate((link) => link.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect(stops[0]).not.toBeInViewport();
  for (let i = 0; i < 3; i++) await page.keyboard.press(`Shift+${tab}`);
  await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
  await reached(0);
  await expect(stops[0]).toBeInViewport({ ratio: 1 });

  await stops[2].focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(contactRoutes.bookCall);
  const booking = page.getByRole('tab', { name: 'Book a free call' });
  await expect(booking).toHaveAttribute('aria-selected', 'true');
  await expect(booking).toBeFocused();
});

/**
 * The actions in a module's paths ("Find a store near you") are what a client's site could offer,
 * not links on this one. With an arrow and bold type they looked like links that did nothing, so
 * they are now quoted under "Example action" (Sprint 2, 2026-12-23).
 */
test.describe('example actions', () => {
  const LABEL = 'Example action';
  const examples = (page: Page) => page.locator('#approach p', { hasText: LABEL });
  /** The actions of a page's paths, in order; most pages have none. */
  const actionsOf = (module: Module) =>
    module.blocks
      .filter((block): block is PathsBlock => block.kind === 'paths')
      .flatMap((block) => block.items.flatMap((item) => item.action ?? []));
  /** The arrow's own path, which marks a link everywhere else on the site. */
  const arrow = /\sd="(m[^"]+)"/.exec(
    readFileSync(join(process.cwd(), 'src/assets/icons/arrow-right.svg'), 'utf8'),
  )![1];

  test('every action is quoted under its label, and nothing on the page looks like a link but is not one', async ({
    page,
  }) => {
    const pages = [...serviceRoutes, ...industryRoutes];
    test.setTimeout(pages.length * 2_000);
    const quoted = pages.filter(({ page: data }) => actionsOf(data.module).length > 0);
    expect(quoted, 'the pages with example actions').toHaveLength(14);
    expect(quoted.flatMap(({ page: data }) => actionsOf(data.module))).toHaveLength(41);

    for (const { page: data, route } of pages) {
      await test.step(route, async () => {
        await page.goto(route);
        // The label and the quoted words, exactly, and no label where a path has no action.
        await expect(examples(page)).toHaveText(
          actionsOf(data.module).map((action) => `${LABEL} “${action}”`),
        );
        const dressed = await examples(page).evaluateAll((elements) =>
          elements
            .filter((element) => {
              const style = getComputedStyle(element);
              return (
                element.querySelector('svg, a, button, [role], [tabindex]') ||
                element.closest('a, button, [role="link"], [role="button"], [tabindex="0"]') ||
                style.textDecorationLine !== 'none' ||
                style.cursor === 'pointer'
              );
            })
            .map((element) => element.textContent?.trim()),
        );
        expect(dressed, 'examples dressed as links or controls').toEqual([]);

        // The arrow says "this leads somewhere", so on these pages only links carry it.
        const stray = await page.locator('main').evaluate(
          (main, d) =>
            Array.from(main.querySelectorAll('path'))
              .filter((path) => path.getAttribute('d') === d && !path.closest('a, button'))
              .map((path) => path.closest('svg')!.parentElement!.textContent?.trim()),
          arrow,
        );
        expect(stray, 'arrows outside a link').toEqual([]);
      });
    }
  });

  test('an example does not react to the pointer', async ({ page }) => {
    await page.goto('/industries/retail-consumer-brands/');
    const example = examples(page).last();
    const look = () =>
      example.evaluate((element) => {
        const card = element.closest('li')!;
        return [element, card].map((node) => {
          const { color, backgroundColor, borderColor, boxShadow, textDecorationLine, cursor } =
            getComputedStyle(node);
          return [color, backgroundColor, borderColor, boxShadow, textDecorationLine, cursor];
        });
      });
    await example.scrollIntoViewIfNeeded();
    const resting = await look();
    await example.hover();
    expect(await look()).toEqual(resting);
  });
});

test('an industry page recommends three or four services, each linked to its own page', async ({
  page,
}) => {
  for (const { page: industry, route } of industryRoutes) {
    await test.step(route, async () => {
      await page.goto(route);
      const links = page.locator('#services').getByRole('list').getByRole('link');
      expect(industry.services.items.length).toBeGreaterThanOrEqual(3);
      expect(industry.services.items.length).toBeLessThanOrEqual(4);
      await expect(links).toHaveCount(industry.services.items.length);
      for (const [index, item] of industry.services.items.entries()) {
        await expect(links.nth(index)).toHaveAttribute('href', serviceCardById(item.card).href!);
      }
      await expect(page.locator('#challenges').getByRole('list').getByRole('listitem')).toHaveCount(
        3,
      );
    });
  }
});

/**
 * The links a service page adds (audit item S1-4, 2026-12-05, S1-2 §3): its invitation's pages
 * worth reading first and its questions' answer links, every one a page that is built (200) and,
 * for /work/, an anchor that exists there, with a concept called a concept. Every service page now
 * names the city and links to at least two pages beyond the home page, the hub, and contact.
 */
test('a service page names the city and links on to related pages that exist', async ({ page }) => {
  test.setTimeout(serviceRoutes.length * 4_000);
  const checked = new Map<string, number>();
  for (const { page: service, route } of serviceRoutes) {
    await test.step(route, async () => {
      await page.goto(route);
      await expect(page.locator('main')).toContainText('Houston');
      const invitation = page.locator('#next-step');
      const expected = service.invitation.links ?? [];
      expect(expected.length, 'two to four pages worth reading').toBeGreaterThanOrEqual(2);
      expect(expected.length).toBeLessThanOrEqual(4);
      const links = invitation.getByRole('list').first().getByRole('link');
      await expect(links).toHaveText(expected.map((link) => link.label));
      const answers = service.faqs.items.flatMap((faq) => (faq.link ? [faq.link] : []));
      for (const [index, link] of expected.entries()) {
        await expect(links.nth(index)).toHaveAttribute('href', link.href);
      }
      const onward = new Set(
        [...expected, ...answers]
          .map((link) => link.href.split('#')[0])
          .filter((href) => !['/', '/services/', '/contact/', ''].includes(href)),
      );
      expect(onward.size, 'at least two onward pages').toBeGreaterThanOrEqual(2);
      for (const link of [...expected, ...answers]) {
        if (link.href === '/work/#pr-barber-studio') {
          expect(link.label).toMatch(/PR Barber Studio.*live website/i);
        } else if (link.href.startsWith('/work/')) {
          expect(link.label).toMatch(/concept|our own website/i);
        }
        const [path, anchor] = link.href.split('#');
        if (!checked.has(path)) checked.set(path, (await page.request.get(path)).status());
        expect(checked.get(path), `${link.href} is built`).toBe(200);
        if (anchor) {
          const html = await (await page.request.get(path)).text();
          expect(html, `${link.href}: the anchor exists`).toContain(`id="${anchor}"`);
        }
      }
    });
  }
});

/**
 * A question can lead on to the page that answers it further. On the service pages those links are
 * checked with the invitation's, above; the industry pages have had them since Sprint 2
 * (2026-12-23), first on construction: the areas a trade covers, and which package has a page per
 * trade.
 */
test("an industry page's answers lead to pages that exist, from the keyboard", async ({
  page,
  browserName,
}) => {
  const linked = industryRoutes.flatMap(({ page: industry, route }) =>
    industry.faqs.items.flatMap((faq) => (faq.link ? [{ route, faq, link: faq.link }] : [])),
  );
  expect(linked.map(({ link }) => link.href)).toEqual([
    '/services/local-seo/',
    '/pricing/#compare',
  ]);
  for (const { route, faq, link } of linked) {
    await test.step(faq.question, async () => {
      await page.goto(route);
      const item = faqs(page).filter({ hasText: faq.question });
      const answer = item.getByRole('link', { name: link.label, exact: true });
      await expect(answer).toBeHidden();
      await item.locator('summary').focus();
      await page.keyboard.press('Enter');
      await expect(answer).toBeVisible();
      await expect(answer).toHaveAttribute('href', link.href);
      await page.keyboard.press(tabKey(browserName));
      await expect(answer).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(link.href);
      const [, anchor] = link.href.split('#');
      if (anchor) await expect(page.locator(`#${anchor}`)).toBeInViewport();
    });
  }
});

/**
 * The website packages leave online stores out, so both pages a store owner lands on say that a
 * store is quoted separately and lead to the message form (Sprint 2, 2026-12-23). The heroes' two
 * links are page-hero.spec.ts's.
 */
test('the retail and Shopify pages say stores are quoted separately and open the message form', async ({
  page,
}) => {
  // Calendly is never reached.
  await page.route(/calendly\.com/, (route) => route.abort());
  for (const route of ['/industries/retail-consumer-brands/', '/services/shopify-development/']) {
    await test.step(route, async () => {
      await page.goto(route);
      await expect(page.locator('main')).toContainText(
        /quote .+ separately from our website packages/,
      );
      const quote = page
        .locator('#next-step')
        .getByRole('link', { name: 'Request a custom Shopify quote', exact: true });
      await expect(quote).toHaveAttribute('href', contactRoutes.sendMessage);
      await quote.click();
      await expect(page).toHaveURL(contactRoutes.sendMessage);
      await expect(page.getByRole('tab', { name: 'Send a message' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      // Nothing is chosen for the visitor.
      await expect(page.locator('select[name="package"]')).toHaveValue('');
      await expect(page.locator('input[name="services"]:checked')).toHaveCount(0);
    });
  }
});

/**
 * Since S1-4 the industry pages can recommend the services page's cards too (S1-2 §7): Local SEO
 * on the eight priority pages, and Meta + Google Ads on three of them.
 */
test('the priority industry pages recommend Local SEO, and three of them Meta + Google Ads', async ({
  page,
}) => {
  const ads = ['construction-home-services', 'med-spas-salons-wellness', 'automotive'];
  const priority = [
    ...ads,
    'dental',
    'healthcare-medical',
    'lawyers-law-firms',
    'veterinary-pet-care',
    'food-hospitality',
  ];
  for (const slug of priority) {
    await test.step(slug, async () => {
      await page.goto(`/industries/${slug}/`);
      const services = page.locator('#services');
      await expect(services.locator('a[href="/services/local-seo/"]')).toHaveCount(1);
      await expect(services.locator('a[href="/services/meta-google-ads/"]')).toHaveCount(
        ads.includes(slug) ? 1 : 0,
      );
    });
  }
});

test('a service page lists four to six deliverables and a four-step process', async ({ page }) => {
  for (const { page: service, route } of serviceRoutes) {
    await test.step(route, async () => {
      await page.goto(route);
      expect(service.deliverables.items.length).toBeGreaterThanOrEqual(4);
      expect(service.deliverables.items.length).toBeLessThanOrEqual(6);
      await expect(page.locator('#deliverables').getByRole('listitem')).toHaveCount(
        service.deliverables.items.length,
      );
      await expect(page.locator('#process').getByRole('listitem')).toHaveCount(4);
      await expect(page.locator('#process').getByRole('heading', { level: 3 })).toHaveText(
        service.engagement.steps.map((step, index) => `Step ${index + 1}. ${step.title}`),
      );
    });
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the disclosures still open, and the page needs no script', async ({ page }) => {
    await page.goto(industryRoutes[0].route);
    await expect(page.locator('main astro-island')).toHaveCount(0);
    const first = faqs(page).first();
    const answer = first.locator('p');
    await expect(answer).toBeHidden();
    await first.locator('summary').click();
    // Read the state from the `open` attribute the browser sets and from the answer showing, not
    // from the `open` property: `toHaveJSProperty` is the one matcher Playwright evaluates in the
    // page's own script world, which Firefox does not provide while JavaScript is off, so it never
    // answers and the test ran into its timeout in CI (run 44825131550, 2026-11-20).
    await expect(first).toHaveAttribute('open', '');
    await expect(answer).toBeVisible();
  });
});
