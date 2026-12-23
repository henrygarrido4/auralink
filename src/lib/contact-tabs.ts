/**
 * The contact page's two tabs (src/components/sections/ContactOptions.astro): "Book a free call",
 * which shows the Calendly scheduler, and "Send a message", which shows the inquiry form. Two
 * independent ways in: a visitor takes either, never both, and nothing here submits anything.
 *
 * Without this script the page shows both panels, one after the other, under their own headings,
 * and the tab bar stays hidden. This script turns them into a WAI-ARIA tab interface
 * (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/): the bar becomes a `tablist` of `tab` buttons,
 * each panel a `tabpanel` labelled by its tab, and the panel not chosen is `hidden`, so its
 * controls leave the tab order and the accessibility tree while keeping everything they hold (what
 * was typed, a message shown, the scheduler already loaded). Choosing a tab never moves focus or
 * scrolls the page. Activation is manual, as the pattern allows: Left and Right arrows, Home, and
 * End move focus along the tabs (wrapping at the ends) and Enter or Space, the button's own
 * activation, chooses one; `tabindex` follows the chosen tab, so Tab leaves the bar into the shown
 * panel.
 *
 * The chosen tab is the URL's fragment. `/contact/#book-call` and `/contact/#send-message` open on
 * that tab (each id is the tab's own, so the browser also scrolls to the bar); choosing a tab
 * writes its fragment with `pushState`, so Back and Forward move between tabs. The page opens on
 * the first tab when the fragment names none; after that such a fragment ("Back to top", "Skip to
 * main content") keeps the tab on show. The entry's `history.state` notes that tab, so Back,
 * Forward, and a reload return to it. If Back or Forward hides the panel that holds focus, focus
 * moves to the tab they choose; anywhere else it is left alone. A fragment's name is its part
 * before any `&` or `?`, since Facebook adds its click id after the fragment
 * (`#book-call&fbclid=…`); the component's inline script mends such a link, and Instagram's
 * percent-encoded one, before this module runs (the owner's decision, 2026-11-24), and reads the
 * name the same way, so `hashchange` and `popstate` agree with it. A `contact-tabs:change` event
 * bubbles from the container each time a tab is chosen, with the tab's id in `detail`, which is how
 * the scheduler knows its panel is on show (src/lib/booking-embed.ts).
 *
 * A link on this page that leads to this page (the header's and the menu's "Book a free call", the
 * footer's `/contact/`, the confirmation's button) is followed in place (S2-1): with a query in the
 * address, `/contact/#book-call` is another document, and loading it would drop the draft, the
 * chosen package, and the query. The tab it names is chosen, focused, and scrolled to, as the
 * browser does for a fragment, and a dialog the link sits in (the navbar's menu) closes first. A
 * plain `/contact/` names no tab, so it leads to the one on show. A press that opens a new tab or
 * window, a link with a query of its own, and every link to another page are left to the browser.
 *
 * The component's own inline script applies the first choice while the HTML is still parsing, so
 * the page never paints both panels and then hides one; this module takes over from there.
 */

/** The id of the tab chosen, in the event's `detail`. */
export interface ContactTabsChange {
  id: string;
}

const KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);

/** `decodeURIComponent`, or an empty string, which names no tab, for a malformed `%` sequence. */
function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return '';
  }
}

function enhance(root: HTMLElement): void {
  const list = root.querySelector<HTMLElement>('[data-contact-tablist]');
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-contact-tab]'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-contact-panel]'));
  if (!list || tabs.length === 0 || panels.length !== tabs.length) return;

  const ids = tabs.map((tab) => tab.dataset.contactTab ?? '');
  const panelFor = (id: string) => panels.find((panel) => panel.dataset.contactPanel === id);
  if (ids.some((id, index) => !id || tabs[index]!.id !== id || !panelFor(id))) return;

  /**
   * The tab a fragment (`#…`) names, if any. The name is the fragment's part before any `&` or
   * `?`. The inline script in ContactOptions.astro reads it the same way, and `noted` too, and
   * cannot import this module: the two must match.
   */
  const named = (hash: string) => {
    const id = decode(hash.slice(1).split(/[&?]/)[0]);
    return ids.includes(id) ? id : undefined;
  };

  /** The tab noted on this history entry, whose fragment names none. */
  const noted = () => {
    const id = (history.state as { contactTab?: string } | null)?.contactTab;
    return id && ids.includes(id) ? id : undefined;
  };

  /** Notes the tab on show on this history entry, unless its fragment already names one. */
  const note = () => {
    const contactTab = root.dataset.contactSelected;
    if (named(location.hash) || noted() === contactTab) return;
    history.replaceState({ ...history.state, contactTab }, '');
  };

  const select = (id: string) => {
    for (const tab of tabs) {
      const chosen = tab.dataset.contactTab === id;
      tab.setAttribute('aria-selected', String(chosen));
      tab.tabIndex = chosen ? 0 : -1;
    }
    for (const panel of panels) panel.hidden = panel.dataset.contactPanel !== id;
    root.dataset.contactSelected = id;
    root.dispatchEvent(
      new CustomEvent<ContactTabsChange>('contact-tabs:change', { detail: { id }, bubbles: true }),
    );
  };

  /** Chooses a tab and writes its fragment, as an entry of its own unless it is there already. */
  const choose = (id: string) => {
    note();
    select(id);
    // Written, not navigated to: the page stays where it is, and Back returns to the other tab.
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
  };

  list.hidden = false;
  list.setAttribute('role', 'tablist');
  for (const tab of tabs) {
    const id = tab.dataset.contactTab!;
    const panel = panelFor(id)!;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    // Focusable, so a keyboard user arrives at the panel's start and reads its heading first.
    if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0;

    tab.addEventListener('click', () => choose(id));
    const clearRing = () => delete tab.dataset.keyboardFocus;
    tab.addEventListener('blur', clearRing);
    tab.addEventListener('pointerdown', clearRing);
  }

  list.addEventListener('keydown', (event) => {
    if (!KEYS.has(event.key)) return;
    const current = tabs.indexOf(event.target as HTMLButtonElement);
    if (current < 0) return;
    event.preventDefault();
    const last = tabs.length - 1;
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? last
          : event.key === 'ArrowRight'
            ? (current + 1) % tabs.length
            : (current + last) % tabs.length;
    tabs[next]!.focus();
  });

  // Firefox can drop :focus-visible when focus leaves a dialog or a hidden panel. Keep
  // the keyboard outline on this tab until focus moves or the visitor uses a pointer.
  const focusTab = (tab: HTMLButtonElement, keyboard: boolean) => {
    tab.focus({ preventScroll: true, focusVisible: keyboard });
    tab.toggleAttribute('data-keyboard-focus', keyboard && document.activeElement === tab);
  };

  /** Whether following the link would only lead back to this page, whatever query it now has. */
  const leadsHere = (link: HTMLAnchorElement) => {
    const path = (pathname: string) => pathname.replace(/\/$/, '');
    return (
      link.origin === location.origin &&
      path(link.pathname) === path(location.pathname) &&
      (!link.search || link.search === location.search) &&
      (!link.target || link.target === '_self') &&
      !link.hasAttribute('download')
    );
  };

  document.addEventListener('click', (event) => {
    // Anything but a plain press (a new tab, a new window, a download) is the browser's.
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link || !leadsHere(link)) return;
    const id = link.hash ? named(link.hash) : root.dataset.contactSelected;
    if (!id) return;

    event.preventDefault();
    if (link.hash) choose(id);
    // An open modal keeps focus from everything outside it, so it closes before focus moves. The
    // value tells the navbar's menu that focus has somewhere to go (Navbar.astro).
    link.closest('dialog')?.close('followed');
    const tab = tabs[ids.indexOf(id)]!;
    // Firefox counts Enter on a link as a click with detail 1, but leaves pointerType empty.
    // Browsers that still dispatch a MouseEvent use the click count instead.
    focusTab(tab, event.pointerType === '' || event.detail === 0);
    // At once, as on arrival below: from the top of the page the navbar shrinks as the page moves,
    // and WebKit then drops a smooth scroll part-way, with the tab still off screen.
    tab.scrollIntoView({ block: 'start', behavior: 'instant' });
  });

  // Firefox blurs a focused control after updating the address but before popstate. Remember
  // that handoff only when the new entry is about to hide this panel. An ordinary blur or a
  // move to another control must not pull focus back to the tabs on a later history change.
  let blurredFor: string | undefined;
  for (const panel of panels) {
    panel.addEventListener(
      'blur',
      (event) => {
        const id = named(location.hash) ?? noted();
        blurredFor = !event.relatedTarget && id !== panel.dataset.contactPanel ? id : undefined;
      },
      true,
    );
  }

  const follow = () => {
    const id = named(location.hash) ?? noted();
    if (id) {
      const tab = tabs[ids.indexOf(id)]!;
      // Hiding the panel that holds focus would drop it to the page's start, so the chosen tab
      // takes it first. Focus anywhere else stays where it is.
      const held =
        (blurredFor === id && document.activeElement === document.body) ||
        panels.some(
          (panel) => panel.dataset.contactPanel !== id && panel.contains(document.activeElement),
        );
      blurredFor = undefined;
      if (held) focusTab(tab, true);
      select(id);
      // Once the browser has done its own part: Chromium follows the entry's fragment after
      // `popstate`, which clears focus when it names nothing focusable (`#top`), and WebKit focuses
      // the tab by itself, then may drop the smooth scroll that should bring it into view.
      requestAnimationFrame(() => {
        if (held && document.activeElement === document.body) focusTab(tab, true);
        if (document.activeElement === tab) {
          // WebKit can move focus from the calendar frame itself, without a visible ring.
          tab.toggleAttribute('data-keyboard-focus', true);
          tab.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        }
      });
    }
    note();
  };
  window.addEventListener('hashchange', follow);
  window.addEventListener('popstate', follow);

  const first = named(location.hash) ?? noted() ?? ids[0]!;
  select(first);
  note();
  // The page opened on a tab's fragment, but the bar was hidden while the browser looked for its
  // target, or the address came changed by an app and named nothing until the inline script
  // mended it, so it may not have scrolled there: bring the bar into view, at once, where the
  // browser would have (the tab's scroll margin keeps the card's edge and the navbar clear).
  if (location.hash === `#${first}`) {
    requestAnimationFrame(() =>
      tabs[ids.indexOf(first)]!.scrollIntoView({ block: 'start', behavior: 'instant' }),
    );
  }
  root.dataset.contactTabs = 'ready';
}

/**
 * Enhances every tab container (`[data-contact-tabs]`) inside `root`, the whole page by default.
 * Safe to call more than once: a container already enhanced is skipped.
 */
export function enhanceContactTabs(root: ParentNode = document): void {
  for (const container of root.querySelectorAll<HTMLElement>('[data-contact-tabs]')) {
    if (container.dataset.contactTabs === 'ready') continue;
    enhance(container);
  }
}
