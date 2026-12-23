import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from './fixtures';
import { contactRoutes, primaryCta, primaryNav } from '../../src/data/site';

/**
 * Site navbar (src/components/sections/Navbar.astro). The viewport is set per
 * group, so every project in the matrix checks both layouts: the full bar at
 * desktop width and the menu dialog it collapses into below the lg breakpoint.
 * Labels and targets come from src/data/site.ts, the same source the navbar reads.
 */
const labels = primaryNav.map((item) => item.label);

const menuDialog = (page: Page) => page.getByRole('dialog', { name: 'Site menu' });
const menuButton = (page: Page) => page.getByRole('button', { name: 'Open menu' });

async function openMenu(page: Page) {
  await page.goto('/');
  await menuButton(page).click();
  await expect(menuDialog(page)).toBeVisible();
  // Let the slide-in finish so later steps act on a settled panel. Only the dialog and its panel
  // count: the call to action's aura keeps a paused animation ready for hover, which never finishes.
  await menuDialog(page).evaluate((dialog) =>
    Promise.all(
      [dialog, ...dialog.children]
        .flatMap((element) => element.getAnimations())
        .map((animation) => animation.finished),
    ),
  );
}

/** End times in ms of the animations playing on an element; Infinity for an endless one. */
const playingUntil = (element: Locator) =>
  element.evaluate((el) =>
    el
      .getAnimations()
      .filter((animation) => animation.playState === 'running')
      .map((animation) => Number(animation.effect?.getComputedTiming().endTime)),
  );

/** Whether the control shows its focus ring: `:focus-visible`, which the bar's controls outline. */
const ringShown = (control: Locator) =>
  control.evaluate(
    (el) => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none',
  );

/** Bar and logo heights in CSS pixels. The dialog's logo is outside `header`, so it is not included. */
const navbarSizes = (page: Page) =>
  page.evaluate(() => {
    const bar = document.querySelector('header .navbar');
    const logo = document.querySelector('header .navbar svg');
    const link = document.querySelector('header nav a');
    return {
      bar: bar?.getBoundingClientRect().height ?? 0,
      logo: logo?.getBoundingClientRect().height ?? 0,
      link: link ? Number.parseFloat(getComputedStyle(link).fontSize) : 0,
      pad: Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
    };
  });

const scrollTo = (page: Page, top: number) =>
  page.evaluate(async (y) => {
    const { scrollingElement } = document;
    const root =
      scrollingElement instanceof HTMLElement ? scrollingElement : document.documentElement;
    const previous = root.style.scrollBehavior;
    // The page smooth-scrolls. Hold `auto` across the jump and the frames that follow, or the
    // ease is still running when the bar is measured and the logo is caught mid-shrink.
    root.style.scrollBehavior = 'auto';
    root.scrollTop = y;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    root.style.scrollBehavior = previous;
    return window.scrollY;
  }, top);

test.describe('navbar at desktop width', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('shows the logo, every navigation entry, and the call to action', async ({ page }) => {
    await page.goto('/');
    const banner = page.getByRole('banner');
    await expect(banner.getByRole('link', { name: /Auralink Studio home/i })).toHaveAttribute(
      'href',
      '/',
    );

    const nav = banner.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('listitem')).toHaveText(labels);
    await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', '/');
    // Since S1-3 the button offers the call itself, so it leads to the booking tab.
    const cta = banner.getByRole('link', { name: primaryCta.label, exact: true });
    await expect(cta).toHaveAttribute('href', contactRoutes.bookCall);
    // From lg it is the desktop button as before: 40px tall, not the compact 44px form.
    const box = (await cta.boundingBox())!;
    expect(box.height, 'the desktop button keeps its 40px height').toBeGreaterThan(39);
    expect(box.height).toBeLessThan(41);
    await expect(menuButton(page)).toBeHidden();
  });

  test('the logo and the bar shrink from their designed size over the first 100px of scroll, then grow back', async ({
    page,
  }) => {
    await page.goto('/');
    const supported = await page.evaluate(() =>
      CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)'),
    );
    test.skip(!supported, 'this engine has no scroll-driven animations');

    const resting = await navbarSizes(page);
    expect(resting.bar, 'bar starts at its designed 5rem').toBeGreaterThan(78);
    expect(resting.bar).toBeLessThan(82);
    expect(resting.logo, 'logo starts at its designed 3rem, no larger').toBeGreaterThan(46);
    expect(resting.logo).toBeLessThan(50);
    expect(resting.pad, 'focused content clears the bar').toBeGreaterThan(78);

    const linkSize = resting.link;
    const midY = await scrollTo(page, 50);
    const mid = await navbarSizes(page);
    expect(midY, 'partway down the range').toBeGreaterThan(20);
    expect(midY).toBeLessThan(80);
    expect(mid.logo, 'the logo is between its two sizes').toBeGreaterThan(40);
    expect(mid.logo).toBeLessThan(resting.logo);
    expect(mid.bar).toBeGreaterThan(64);
    expect(mid.bar).toBeLessThan(resting.bar);
    expect(mid.link, 'the links do not shrink').toBe(linkSize);

    // Shrinking the bar gives a little of the scroll back, so the jump overshoots 100px.
    expect(await scrollTo(page, 160), 'past the end of the range').toBeGreaterThanOrEqual(100);
    const shut = await navbarSizes(page);
    expect(shut.bar, 'scrolled bar is 4rem').toBeGreaterThan(62);
    expect(shut.bar).toBeLessThan(66);
    expect(shut.logo, 'scrolled logo is 2.5rem').toBeGreaterThan(38);
    expect(shut.logo).toBeLessThan(42);
    expect(shut.pad, 'focus clearance stays at the taller bar').toBeGreaterThan(78);
    expect(shut.pad).toBeLessThan(82);

    expect(await scrollTo(page, 0), 'scrolled back to the top').toBe(0);
    const again = await navbarSizes(page);
    expect(again.logo, 'scrolling back restores the logo').toBeGreaterThan(46);
    expect(again.logo).toBeLessThan(50);
    expect(again.bar).toBeGreaterThan(78);
    expect(again.bar).toBeLessThan(82);
  });

  test('links only the entries whose pages exist', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('banner').getByRole('navigation', { name: 'Primary' });
    for (const item of primaryNav) {
      const link = nav.getByRole('link', { name: item.label, exact: true });
      if (item.href) await expect(link).toHaveAttribute('href', item.href);
      else await expect(link, `${item.label} has no page yet`).toHaveCount(0);
    }
  });

  test("the call to action's aura stops after one lap and runs again under the pointer", async ({
    page,
  }) => {
    await page.goto('/');
    const banner = page.getByRole('banner');
    const aura = banner.locator('.aura');

    // WCAG 2.2.2: motion that starts on its own has to end within five seconds.
    const onLoad = await playingUntil(aura);
    expect(onLoad, 'the lap plays on load').not.toHaveLength(0);
    expect(Math.max(...onLoad), 'the lap ends on its own').toBeLessThanOrEqual(5000);

    // The endless light is the visitor's doing: it runs under the pointer and pauses without it.
    if (!(await page.evaluate(() => matchMedia('(hover: hover)').matches))) return;
    await banner.getByText(primaryCta.label, { exact: true }).hover();
    await expect.poll(() => playingUntil(aura)).toContain(Infinity);
    await page.mouse.move(0, 400);
    await expect.poll(() => playingUntil(aura)).not.toContain(Infinity);
  });

  test("the call to action's light fades through its strength, never its colour", async ({
    page,
  }) => {
    // When the pointer leaves, the light stops and fades. A fade of `color` changes only the
    // gradient's currentColor, which Safari without WebKit's fix of 2026-10-09 never repaints: the
    // light stayed on. Playwright's WebKit has that fix, so this checks the mechanism instead (see
    // `aura-lap` in src/styles/global.css).
    await page.goto('/');
    if (!(await page.evaluate(() => matchMedia('(hover: hover)').matches))) return;
    const banner = page.getByRole('banner');
    const aura = banner.locator('.aura');
    const light = () =>
      aura.evaluate((el) => {
        const style = getComputedStyle(el);
        return { strength: style.getPropertyValue('--aura-light'), colour: style.color };
      });

    // Skip the lap, which also moves the strength.
    await aura.evaluate((el) =>
      el.getAnimations({ subtree: true }).forEach((animation) => {
        if ((animation as CSSAnimation).animationName === 'aura-lap') animation.finish();
      }),
    );
    const unlit = await light();
    expect(unlit.strength).toBe('0%');

    await banner.getByText(primaryCta.label, { exact: true }).hover();
    await expect.poll(light).toEqual({ ...unlit, strength: '100%' });
    await page.mouse.move(0, 400);
    await expect.poll(light).toEqual(unlit);
  });
});

/**
 * The header's "Book a call" below lg (audit item S1-3, C-02, CR-06): beside the logo and the menu
 * button at every narrow width, a 44px target, named by its visible text, between them in tab
 * order, with no overlap and no sideways scroll.
 */
for (const [width, label] of [
  [360, 'Book a call'],
  [390, 'Book a call'],
  [768, primaryCta.label],
] as const) {
  test.describe(`header call to action at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('sits between the logo and the menu button, 44px tall, to the booking tab', async ({
      page,
      browserName,
    }) => {
      // WebKit mirrors Safari: plain Tab skips links; Option+Tab (Alt+Tab) reaches them.
      const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      await page.goto('/');
      const banner = page.getByRole('banner');
      const logo = banner.getByRole('link', { name: /Auralink Studio home/i });
      const cta = banner.getByRole('link', { name: /^Book a (free )?call$/ });
      await expect(cta).toHaveCount(1);
      await expect(cta).toBeVisible();
      await expect(cta).toHaveAccessibleName(label);
      await expect(cta).toHaveAttribute('href', contactRoutes.bookCall);

      const [l, c, m] = await Promise.all([
        logo.boundingBox(),
        cta.boundingBox(),
        menuButton(page).boundingBox(),
      ]);
      expect(c!.height, 'a 44px target').toBeGreaterThanOrEqual(44);
      expect(c!.width).toBeGreaterThanOrEqual(44);
      expect(c!.x, 'clear of the logo').toBeGreaterThanOrEqual(l!.x + l!.width);
      expect(c!.x + c!.width, 'clear of the menu button').toBeLessThanOrEqual(m!.x);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, 'no sideways scroll').toBeLessThanOrEqual(0);

      // Tab order: logo, then the call to action, then the menu button, each with its ring.
      await logo.focus();
      await page.keyboard.press(tab);
      await expect(cta).toBeFocused();
      expect(await ringShown(cta), 'the call to action wears the ring').toBe(true);
      await page.keyboard.press(tab);
      await expect(menuButton(page)).toBeFocused();
    });
  });
}

test.describe('navbar below the desktop breakpoint', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('collapses the links into a menu button', async ({ page }) => {
    await page.goto('/');
    await expect(menuButton(page)).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
    await expect(menuDialog(page)).toBeHidden();
  });

  test('opens the menu from the keyboard and Escape returns focus to the button', async ({
    page,
  }) => {
    await page.goto('/');
    await menuButton(page).focus();
    await page.keyboard.press('Enter');

    const dialog = menuDialog(page);
    await expect(dialog).toBeVisible();
    const close = dialog.getByRole('button', { name: 'Close menu' });
    await expect(close).toBeFocused();
    // From the keyboard, the ring travels with focus: onto the close button, and back.
    expect(await ringShown(close), 'the close button wears the ring').toBe(true);
    await expect(dialog.getByRole('listitem')).toHaveText(labels);
    // One call to action in the panel, to the booking tab (S1-3).
    const panelCta = dialog.getByRole('link', { name: /^Book a (free )?call$/ });
    await expect(panelCta).toHaveCount(1);
    await expect(panelCta).toHaveAccessibleName(primaryCta.label);
    await expect(panelCta).toHaveAttribute('href', contactRoutes.bookCall);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
    expect(await ringShown(menuButton(page)), 'the menu button wears the ring').toBe(true);
  });

  test('closes from the close button and returns focus to the menu button', async ({ page }) => {
    await openMenu(page);
    await menuDialog(page).getByRole('button', { name: 'Close menu' }).click();
    await expect(menuDialog(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  });

  test('opened and closed by a pointer, focus moves the same way but without a ring', async ({
    page,
    hasTouch,
  }) => {
    // The owner saw a white circle around the X on a phone (2026-11-21): WebKit puts the
    // `:focus-visible` ring on the button `showModal()` focuses even after a tap (its bug 247416),
    // and on the one a script focuses afterwards. The navbar's script moves focus without the ring
    // when the last act was a pointer; after a key (the test above) the ring stays.
    await page.goto('/');
    const close = menuDialog(page).getByRole('button', { name: 'Close menu' });
    const press = (control: Locator) => (hasTouch ? control.tap() : control.click());

    await press(menuButton(page));
    await expect(menuDialog(page)).toBeVisible();
    await expect(close).toBeFocused();
    expect(await ringShown(close), 'no ring on the close button after a pointer').toBe(false);

    await press(close);
    await expect(menuDialog(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
    expect(await ringShown(menuButton(page)), 'no ring on the menu button after a pointer').toBe(
      false,
    );

    // Opened again the same way, the X is still bare.
    await press(menuButton(page));
    await expect(close).toBeFocused();
    expect(await ringShown(close), 'still no ring the second time').toBe(false);
  });

  test('closes when the viewport grows to the desktop layout', async ({ page }) => {
    await openMenu(page);
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(menuDialog(page)).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  });

  test('the open menu passes automated WCAG 2.2 AA checks', async ({ page }) => {
    await openMenu(page);
    const results = await new AxeBuilder({ page })
      .include('#site-menu')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const summary = results.violations.map(
      (v) =>
        `${v.id} (${v.impact}): ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
    );
    expect(summary, 'menu dialog accessibility violations').toEqual([]);
  });
});

/**
 * On the contact page the menu's "Book a free call" leads to a place on the same page (S2-1). The
 * tab changed behind the open menu, which stayed on top of it. The menu now closes and focus goes
 * to the tab (src/lib/contact-tabs.ts); closed any other way it still returns to the menu button.
 */
for (const viewport of [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
]) {
  test.describe(`the menu on the contact page at ${viewport.width}px`, () => {
    test.use({ viewport });

    const bookTab = (page: Page) => page.getByRole('tab', { name: primaryCta.label });
    const menuCta = (page: Page) =>
      menuDialog(page).getByRole('link', { name: primaryCta.label, exact: true });

    test.beforeEach(({ page }) => page.route(/calendly\.com/, (route) => route.abort()));

    async function expectBookingTabReached(page: Page) {
      await expect(menuDialog(page)).toBeHidden();
      await expect(bookTab(page)).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator('#book-call-panel')).toBeVisible();
      await expect(bookTab(page)).toBeFocused();
      await expect(bookTab(page)).toBeInViewport({ ratio: 1 });
      await expect(page).toHaveURL(/#book-call$/);
    }

    for (const from of [contactRoutes.sendMessage, contactRoutes.page]) {
      test(`from ${from}, "Book a free call" closes it and leads to the booking tab`, async ({
        page,
        hasTouch,
      }) => {
        await page.goto(from);
        const press = (control: Locator) => (hasTouch ? control.tap() : control.click());
        await press(menuButton(page));
        await press(menuCta(page));
        await expectBookingTabReached(page);
        await expect(bookTab(page), 'no ring after a pointer').toHaveCSS('outline-style', 'none');

        // Followed once, the menu still gives focus back when it is only closed.
        await press(menuButton(page));
        await expect(menuDialog(page)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(menuDialog(page)).toBeHidden();
        await expect(menuButton(page)).toBeFocused();

        await press(menuButton(page));
        await press(menuDialog(page).getByRole('button', { name: 'Close menu' }));
        await expect(menuDialog(page)).toBeHidden();
        await expect(menuButton(page)).toBeFocused();

        // On a phone the panel covers the scrim; from sm the left edge of the viewport is scrim.
        if (viewport.width < 640) return;
        await press(menuButton(page));
        await expect(menuDialog(page)).toBeVisible();
        await page.mouse.click(40, 512);
        await expect(menuDialog(page)).toBeHidden();
        await expect(menuButton(page)).toBeFocused();
      });
    }

    test('from the keyboard: Tab goes through the menu in order, Enter reaches the tab', async ({
      page,
      browserName,
    }) => {
      // WebKit mirrors Safari: plain Tab skips links; Option+Tab (Alt+Tab) reaches them.
      const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      await page.goto(contactRoutes.sendMessage);
      await menuButton(page).focus();
      await page.keyboard.press('Enter');
      const dialog = menuDialog(page);
      await expect(dialog.getByRole('button', { name: 'Close menu' })).toBeFocused();
      for (const label of labels) {
        await page.keyboard.press(tab);
        await expect(dialog.getByRole('link', { name: label, exact: true })).toBeFocused();
      }
      await page.keyboard.press(tab);
      await expect(menuCta(page)).toBeFocused();
      await page.keyboard.press('Enter');
      await expectBookingTabReached(page);
      // Check the rendered outline. Firefox sometimes drops :focus-visible as a dialog closes.
      await expect(bookTab(page)).toHaveCSS('outline-style', 'solid');
      await expect(bookTab(page)).toHaveCSS('outline-width', '2px');
      await expect(bookTab(page)).toHaveCSS('outline-offset', '2px');
      await page.keyboard.press(tab);
      await expect(page.locator('#book-call-panel')).toBeFocused();
      await expect(bookTab(page)).toHaveCSS('outline-style', 'none');
    });
  });
}

test.describe('navbar with reduced motion', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } });

  test('keeps the compact logo and bar at the top of the page', async ({ page }) => {
    await page.goto('/');
    const size = await navbarSizes(page);
    expect(size.bar, 'stays at the designed size when motion is reduced').toBeGreaterThan(78);
    expect(size.bar).toBeLessThan(82);
    expect(size.logo).toBeGreaterThan(46);
    expect(size.logo).toBeLessThan(50);
    expect(size.pad).toBeGreaterThan(78);
    expect(size.pad).toBeLessThan(82);
  });
});

test.describe('navbar at tablet width', () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test('closes the menu when the scrim beside the panel is clicked', async ({ page }) => {
    await openMenu(page);
    // The panel is 28rem wide on the right; the left edge of the viewport is scrim.
    await page.mouse.click(40, 512);
    await expect(menuDialog(page)).toBeHidden();
  });
});
