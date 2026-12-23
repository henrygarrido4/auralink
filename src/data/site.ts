import type { IconName } from '../lib/icons';

/**
 * Verified business facts for Auralink Studio. Anything that appears in
 * metadata, structured data, or shared UI should come from here rather than
 * being retyped in components.
 *
 * Update docs/content-strategy.md when these facts change.
 */
export const site = {
  name: 'Auralink Studio',
  url: 'https://auralinkstudio.com',
  /** Meta description for the home page and default link previews (keep under 160 characters). */
  description:
    'Auralink Studio builds custom static, WordPress, and Shopify websites, designs and automates email marketing, and improves search and AI visibility.',
  /** Longer positioning statement for body copy. */
  summary:
    'Auralink Studio is a web design, development, and marketing agency. We build custom static websites, WordPress and Shopify sites, design and develop email, run lifecycle email automation, and improve visibility in search and AI answer engines.',
  locale: 'en_US',
  language: 'en',
} as const;

/**
 * The studio and the site as every page's structured data refers to them (src/components/seo/): the
 * two nodes the home page's graph describes in full, by the same `@id`, so all pages describe one
 * studio and one site. A page adds only what it shows itself (Sprint 2, 2026-12-23).
 */
export const organization = {
  '@type': 'Organization',
  '@id': `${site.url}/#organization`,
  name: site.name,
  url: `${site.url}/`,
} as const;

export const website = {
  '@type': 'WebSite',
  '@id': `${site.url}/#website`,
  name: site.name,
  url: `${site.url}/`,
} as const;

/** The ways to reach the studio directly, and the call it offers. */
export interface ContactDetails {
  /** The studio's address, as displayed. */
  readonly email: string;
  /** The same address as a `mailto:` link. */
  readonly emailHref: string;
  readonly phone: {
    /** As displayed: `(832) 986-4695`. */
    readonly display: string;
    /** As a `tel:` link, in international form. */
    readonly href: string;
    /**
     * In international form with hyphens, `+1-832-986-4695`: how the home page's structured data
     * writes it, as the owner gave it to Google's Rich Results Test (2026-11-27).
     */
    readonly international: string;
  };
  /** The free discovery call, booked through the owner's Calendly event. */
  readonly booking: {
    /** The Calendly event's page: what the inline embed shows and what the fallback link opens. */
    readonly url: string;
    /** The event's length, as Calendly has it set up. */
    readonly duration: string;
    /** Where the call takes place. */
    readonly platform: string;
    /** What the call is: the owner's description. */
    readonly kind: string;
  };
}

/**
 * Ways to reach the studio directly, approved by the owner for public display on 2026-11-20
 * (docs/content-strategy.md, "Verified facts"): the address, the phone number, and the Calendly
 * event for the free discovery call, a 20-minute call on Google Meet. The contact page shows all
 * three (src/components/sections/ContactOptions.astro), the inquiry form's failure message offers
 * the address and the number (src/components/sections/ProjectInquiryForm.astro), the About page's
 * location line under the founder's story shows both (src/components/sections/AboutStory.astro),
 * the footer's address block shows both on every page beside the city (SiteFooter.astro, audit
 * item F06, 2026-12-05), the hero trust line restates the call's length and platform
 * (`bookingTrustLine`), and the structured data of the contact and About pages carries them.
 * Nothing else states them;
 * change them here and every page follows. The owner's personal addresses are never displayed.
 */
export const contactDetails: ContactDetails = {
  email: 'henry@auralinkstudio.com',
  emailHref: 'mailto:henry@auralinkstudio.com',
  phone: {
    display: '(832) 986-4695',
    href: 'tel:+18329864695',
    international: '+1-832-986-4695',
  },
  booking: {
    url: 'https://calendly.com/henry-auralinkstudio/discovery-call',
    duration: '20 minutes',
    platform: 'Google Meet',
    kind: 'Free introductory call',
  },
};

/** "Free 20-minute call on Google Meet", from the booking facts above. */
const callFacts = `Free ${contactDetails.booking.duration.replace(/ minutes$/, '-minute')} call on ${contactDetails.booking.platform}`;

/**
 * The trust line under a hero's "Book a free call" (audit items C-15 and CR-08; S1-2 §8,
 * 2026-12-05). It is built from the booking facts in `contactDetails.booking` (free, 20 minutes,
 * Google Meet), and "the person who builds your site" restates approved copy (`aboutHighlights[0]`,
 * the contact aside's first step). It promises no reply time and no availability. `site` goes on
 * the pages about a website (home, pricing, the three website services, every industry page);
 * `work` on the other six services, where "builds your site" would be wrong. Change both if the
 * booking changes. Proposed copy, awaiting the owner's confirmation.
 */
export const bookingTrustLine = {
  site: `${callFacts} with the person who builds your site.`,
  work: `${callFacts} with the person who does the work.`,
} as const;

/** Which of the two trust lines a page shows. */
export type BookingTrustLine = keyof typeof bookingTrustLine;

/**
 * Where the studio is based. The owner stated the state and the country on 2026-11-22 for the
 * privacy policy (src/data/privacy.ts), which keeps that wording, and the city the same day ("I
 * am based in Houston Texas"), for the About page and the home page introduction
 * (src/components/sections/AboutIntro.astro). `regionCode` and `countryCode` are the same place
 * as structured data writes it. `areaServed` is the owner's statement of 2026-11-27 for the home
 * page's structured data (src/components/seo/HomePageSchema.astro), the only place it appears. No
 * street address is published: the studio is a service-area business, and the address stays
 * private, so no markup carries a `streetAddress` or `postalCode`.
 */
export const businessLocation = {
  locality: 'Houston',
  region: 'Texas',
  regionCode: 'TX',
  country: 'United States',
  countryCode: 'US',
  areaServed: 'Greater Houston',
} as const;

/** The city and the state, as the pages show them. */
export const basedIn = `${businessLocation.locality}, ${businessLocation.region}`;

/**
 * The link-preview image (Open Graph and Twitter cards), the owner's decision of 2026-11-27:
 * `public/og-image.png`, 1200x630, served as-is at its own path. `BaseLayout` sends it for every
 * page that passes no `ogImage` of its own, and the home page's Organization markup names it as
 * the studio's `image`. `npm run og:image` (scripts/og-image/render.mjs) draws it after the home
 * hero, from the navbar logo, the hero's mark, and the site's fonts (the owner's brief, the same
 * day); the alt text says what it shows. Draw it again when any of those change.
 */
export const socialImage = {
  path: '/og-image.png',
  alt: 'Auralink Studio logo with the headline: Your business works hard. Your website should, too.',
  width: 1200,
  height: 630,
} as const;

/**
 * The contact page and its two tabs (ContactOptions.astro), as links. The page opens on the
 * booking tab, so `page` and `bookCall` show the same thing; `bookCall` also lands on the tab
 * control itself. Link a button by its wording: one that offers a call leads to `bookCall`, one
 * that invites a question or a message to `sendMessage`, and a general invitation to `page`.
 */
export const contactRoutes = {
  page: '/contact/',
  bookCall: '/contact/#book-call',
  sendMessage: '/contact/#send-message',
} as const;

/**
 * The person in the home introduction's portrait (src/components/sections/AboutIntro.astro), who
 * speaks in its paragraph and is named on the card over the photo, with the city (`basedIn`) under
 * the name. The card had a "Founder" line between the two until the owner asked for it off
 * (2026-11-22). The owner gave the name for that paragraph on 2026-11-22 ("I'm Henry Garrido,
 * founder of Auralink Studio"). On 2026-12-05 the owner settled the spelling: "Henry Garrido" on
 * every public page, the privacy policy (src/data/privacy.ts) included. The About page's story
 * (src/components/sections/AboutStory.astro) names him too, in its own copy. Without `name` the
 * card is hidden and the paragraph says "I'm the founder".
 */
export const owner: { readonly name?: string } = {
  name: 'Henry Garrido',
};

/** Service catalogue. Slugs match the `serviceSlug` enum in src/content.config.ts. */
export const services = [
  { slug: 'static-websites', name: 'Custom static websites', group: 'website-development' },
  {
    slug: 'wordpress-development',
    name: 'WordPress website development',
    group: 'website-development',
  },
  {
    slug: 'shopify-development',
    name: 'Shopify website development',
    group: 'website-development',
  },
  { slug: 'email-design-development', name: 'Email design and development', group: 'email' },
  {
    slug: 'lifecycle-email-marketing',
    name: 'Lifecycle email marketing and automation',
    group: 'email',
  },
  { slug: 'seo', name: 'Search engine optimization (SEO)', group: 'search-visibility' },
  { slug: 'aeo', name: 'Answer engine optimization (AEO)', group: 'search-visibility' },
  { slug: 'geo', name: 'Generative engine optimization (GEO)', group: 'search-visibility' },
] as const;

/** A catalogue service's slug. */
export type ServiceSlug = (typeof services)[number]['slug'];

/**
 * Planned information architecture. These are the intended routes; a page is
 * only linked from navigation once it exists and passes the quality checks.
 * See docs/content-strategy.md for the full plan.
 */
export const plannedRoutes = [
  { path: '/', label: 'Home' },
  { path: '/services/', label: 'Services' },
  { path: '/industries/', label: 'Industries' },
  { path: '/industries/[slug]/', label: 'Industry pages (src/data/industry-pages/)' },
  { path: '/pricing/', label: 'Pricing' },
  { path: '/blog/', label: 'Blog' },
  { path: '/services/website-development/', label: 'Website Development' },
  { path: '/services/static-websites/', label: 'Custom Websites' },
  { path: '/services/wordpress-development/', label: 'WordPress Websites' },
  { path: '/services/shopify-development/', label: 'Shopify Stores' },
  { path: '/services/email-marketing/', label: 'Email & Automation' },
  { path: '/services/seo/', label: 'SEO' },
  { path: '/services/aeo-geo/', label: 'AEO & GEO' },
  { path: '/services/local-seo/', label: 'Local SEO + Google Business Profile' },
  { path: '/services/meta-google-ads/', label: 'Meta + Google Ads' },
  { path: '/services/gohighlevel/', label: 'GoHighLevel' },
  { path: '/work/', label: 'Work' },
  { path: '/about/', label: 'About' },
  { path: '/insights/', label: 'Insights' },
  { path: '/contact/', label: 'Contact' },
] as const;

/** A navigation entry. Without an `href` it renders as a label instead of a link. */
export interface NavItem {
  label: string;
  href?: string;
}

/**
 * Navbar links, in display order. Add an entry's `href` when its page ships
 * (planned paths are listed above), so the site never links to a missing page. Pricing joined
 * the bar with its page (the owner's brief, 2026-11-20), after the two hubs and before About.
 * Work joined with its page (the owner's request, 2026-11-21), after the two hubs and before
 * Pricing, so a visitor sees the work before the prices; the position is a proposal. Blog left
 * the bar and the footer on 2026-11-21; `/blog/` stays in `plannedRoutes` until editorial
 * content is ready to publish.
 */
export const primaryNav: readonly NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services/' },
  { label: 'Industries', href: '/industries/' },
  { label: 'Work', href: '/work/' },
  { label: 'Pricing', href: '/pricing/' },
  { label: 'About', href: '/about/' },
];

/**
 * "Book a free call". The home hero and the closing banner use the label and link to the contact
 * page itself (`contactRoutes.page`), as does the home directory's "Let's talk". The navbar's
 * button, at every width since audit item S1-3 (2026-12-05; "Book a call" below 640px), its menu's
 * button, and the service, industry, and pricing heroes (`heroBooking`) lead to the booking tab,
 * this address, which is also the service cards' inquiry fallback (src/lib/service-cards.ts).
 */
export const primaryCta: NavItem = { label: 'Book a free call', href: contactRoutes.bookCall };

/**
 * The dark heroes' call to action on the service, industry, and pricing pages (audit item S1-3,
 * 2026-12-05; src/components/ui/HeroActions.astro): "Book a free call" to the booking tab, and a
 * quiet text link beside it (`heroSecondary`, S1-2 §8). "See website prices" links to /pricing/
 * without quoting a figure: prices still appear only there.
 */
export const heroBooking: Required<NavItem> = {
  label: primaryCta.label,
  href: contactRoutes.bookCall,
};

/**
 * The heroes' secondary links (S1-2 §8). `included` is the service pages' deliverables section;
 * `shopify` is the retail page's, whose stores the website packages leave out (Sprint 2,
 * 2026-12-23).
 */
export const heroSecondary = {
  prices: { label: 'See website prices', href: '/pricing/' },
  included: { label: "What's included", href: '#deliverables' },
  packages: { label: 'Compare the packages', href: '#packages' },
  shopify: { label: 'See our Shopify service', href: '/services/shopify-development/' },
} as const satisfies Record<string, Required<NavItem>>;

/**
 * The home introduction's call to action, under its text, links to the built About page. The
 * label says where it leads (the owner, 2026-11-22, replacing "Learn more").
 */
export const aboutCta: NavItem = { label: 'More about the studio', href: '/about/' };

/** One of the six points under the home introduction's paragraph (AboutIntro.astro). */
export interface AboutHighlight {
  /** Short enough for one line beside its mark. */
  readonly title: string;
  /** One sentence. */
  readonly description: string;
}

/**
 * The six points the home introduction makes after its paragraph (the owner's request,
 * 2026-11-20: a section like the reference's "What we offer", with the owner's own facts). Five
 * restate approved copy in one line: the pillars in `whyPillars` and the service cards'
 * sentences. The third, Custom-built for your business, is the owner's replacement the same day
 * for Web and email together. None states a price, a client, a statistic, a result, or a
 * guarantee; prices belong only on the pricing page.
 */
export const aboutHighlights: readonly AboutHighlight[] = [
  {
    title: 'Direct communication',
    description: 'Work directly with the person planning, designing, and building your project.',
  },
  {
    title: 'Clear scope and timelines',
    description: 'You know what is included and when to expect it before the work begins.',
  },
  {
    title: 'Custom-built for your business',
    description:
      'Every website is thoughtfully designed around your brand, your customers, and what you want to achieve.',
  },
  {
    title: 'Built for search and AI',
    description:
      'Useful content and technical foundations that help search and answer engines understand your website.',
  },
  {
    title: 'Testing and reporting',
    description: 'Decisions guided by testing and performance tracking, not guesswork.',
  },
  {
    title: 'Support beyond launch',
    description: 'Practical, ongoing improvements after your website goes live.',
  },
];

/**
 * The home services introduction links to the services hub, which reuses the approved catalogue.
 */
export const servicesCta: NavItem = { label: 'View all services', href: '/services/' };

/**
 * The six home service cards' ids, which the service pages (src/data/service-pages/) and the
 * industry pages' related services refer to. The services page's three other cards have their own
 * ids (`ServicesPageCardId`, below).
 */
export type ServiceCardId =
  | 'custom-websites'
  | 'wordpress-websites'
  | 'shopify-stores'
  | 'email-automation'
  | 'seo'
  | 'aeo-geo';

/** A card in the home page's services section (src/components/sections/Services.astro). */
export interface ServiceCard {
  /** Lowercase and hyphenated, unique among the cards; the card's element ids derive from it. */
  readonly id: ServiceCardId;
  readonly title: string;
  readonly description: string;
  readonly icon: IconName;
  /** The catalogue services this card presents. */
  readonly services: readonly ServiceSlug[];
  /**
   * The card's own service page (src/pages/services/[slug].astro, one per card since 2026-11-20).
   * With it the card links there, labelled "Learn more"; without it the card leads to the inquiry
   * page, `primaryCta.href`, with no action label; with neither, it is not a link
   * (src/lib/service-cards.ts). The industry pages' recommended services lead to the same
   * destinations (src/components/sections/DetailRelatedServices.astro).
   */
  readonly href?: string;
}

/**
 * The home page's service cards, in display order. Titles and descriptions are the owner's
 * (2026-11-17). Together the cards present every catalogue service above exactly once;
 * tests/e2e/services.spec.ts checks this, so a new service needs a card. The first four
 * destinations are the routes planned in docs/content-strategy.md; SEO and AEO & GEO, planned
 * to share one page, have one each (the owner's brief, 2026-11-20).
 */
export const serviceCards: readonly ServiceCard[] = [
  {
    id: 'custom-websites',
    title: 'Custom Websites',
    description: 'Fast, responsive websites shaped around your business and your customers.',
    icon: 'code-xml',
    services: ['static-websites'],
    href: '/services/static-websites/',
  },
  {
    id: 'wordpress-websites',
    title: 'WordPress Websites',
    description: 'Flexible websites that make managing and growing your content easier.',
    icon: 'file-pen-line',
    services: ['wordpress-development'],
    href: '/services/wordpress-development/',
  },
  {
    id: 'shopify-stores',
    title: 'Shopify Stores',
    description: 'Thoughtful storefronts that make browsing and buying easier.',
    icon: 'shopping-bag',
    services: ['shopify-development'],
    href: '/services/shopify-development/',
  },
  {
    id: 'email-automation',
    title: 'Email & Automation',
    description: 'Branded emails and customer journeys that keep your audience connected.',
    icon: 'mail-clock',
    services: ['email-design-development', 'lifecycle-email-marketing'],
    href: '/services/email-marketing/',
  },
  {
    id: 'seo',
    title: 'SEO',
    description:
      'Useful content and technical foundations that help search engines understand your website.',
    icon: 'search',
    services: ['seo'],
    href: '/services/seo/',
  },
  {
    id: 'aeo-geo',
    title: 'AEO & GEO',
    description:
      'Clear, structured content that supports discovery in answer engines and AI search.',
    icon: 'sparkles',
    services: ['aeo', 'geo'],
    href: '/services/aeo-geo/',
  },
];

/** The three services-page cards' ids, which their service pages refer to. */
export type ServicesPageCardId = 'local-seo' | 'meta-google-ads' | 'gohighlevel';

/**
 * Cards for the services page (owner, 2026-11-19). They are not catalogue services, so they stay
 * off the home page. Since 2026-12-05 they are boxes on the inquiry form too, like every service
 * page (audit item S1-1, F08), so a lead can say it came for one. Since 2026-11-20 each has its own
 * page (src/data/service-pages/, at its `href`, which the card and the footer link to), like the
 * six home cards. The sentences describe the work and wait for the owner to confirm the wording.
 */
export interface ServicesPageCard {
  readonly id: ServicesPageCardId;
  readonly title: string;
  readonly description: string;
  readonly icon: IconName;
  /** The card's own service page; see `ServiceCard.href`. */
  readonly href?: string;
}

export const servicesPageCards: readonly ServicesPageCard[] = [
  {
    id: 'local-seo',
    title: 'Local SEO + Google Business Profile',
    description:
      'A Google Business Profile and local pages that describe your business and where you work.',
    icon: 'map-pin',
    href: '/services/local-seo/',
  },
  {
    id: 'meta-google-ads',
    title: 'Meta + Google Ads',
    description: 'Ads on Google, Facebook, and Instagram for the services you want to promote.',
    icon: 'megaphone',
    href: '/services/meta-google-ads/',
  },
  {
    id: 'gohighlevel',
    title: 'GoHighLevel',
    description: 'A GoHighLevel setup for enquiries, follow-up, and booking.',
    icon: 'workflow',
    href: '/services/gohighlevel/',
  },
];

/** A benefit chip around the logo's mark in the home hero (src/components/ui/ServiceOrbit.astro). */
export interface HeroBenefit {
  /** Lowercase and hyphenated, unique among the chips. */
  readonly id: string;
  /** Two words at most, so the label stays on one or two lines. */
  readonly label: string;
  readonly icon: IconName;
  /** Yellow circle. The others are white. */
  readonly accent: boolean;
}

/**
 * Benefit labels for the chips around the logo's mark in the home hero (owner, 2026-11-18; around
 * the laptop and phone until 2026-11-22). They say what the work is for. They are not measured
 * results: no figures, client names, or notifications belong here. The service cards still list
 * the services. Each chip keeps the place of the service it replaced;
 * that order lives in ServiceOrbit.
 */
export const heroBenefits: readonly HeroBenefit[] = [
  { id: 'more-sales', label: 'More sales', icon: 'trending-up', accent: true },
  { id: 'new-inquiries', label: 'New inquiries', icon: 'message-circle', accent: false },
  { id: 'more-bookings', label: 'More bookings', icon: 'calendar-check', accent: false },
  { id: 'new-subscribers', label: 'New subscribers', icon: 'user-plus', accent: false },
  { id: 'repeat-customers', label: 'Repeat customers', icon: 'repeat', accent: true },
  { id: 'time-saved', label: 'Time saved', icon: 'clock', accent: false },
];

/**
 * The home page's selected work section (src/components/sections/FeaturedWork.astro) ends with
 * this link to the work page, which shows every project (src/data/work.ts).
 */
export const workCta: NavItem = { label: 'View all projects', href: '/work/' };

/**
 * One pillar in the home page's "Why Auralink Studio?" section
 * (src/components/sections/WhyAuralink.astro) and the About page's "How we work"
 * (AboutPrinciples.astro). Copy is the owner's: the first and third pillars from the approved
 * mockup of 2026-11-19, and the middle pillar (Website performance) as the owner rewrote it on
 * 2026-11-20. It describes how the studio works. It names no client, price, statistic, or result.
 */
export interface WhyPillar {
  readonly id: string;
  readonly category: string;
  /** Two lines, in order. Each stays its own line. */
  readonly title: readonly [string, string];
  readonly description: string;
  readonly points: readonly string[];
  /** Decorative, at the top of the home card; the category and title carry the meaning. */
  readonly icon: IconName;
}

/**
 * The three pillars, in display order. The home cards are alike (the owner's request of
 * 2026-11-20 for cards after the reference's "Why choose us"); the yellow centre card of the
 * 2026-11-19 mockup went with that change.
 */
export const whyPillars: readonly WhyPillar[] = [
  {
    id: 'personal-partnership',
    category: 'Personal partnership',
    title: ['Direct access.', 'Clear answers.'],
    description: 'Work directly with the person planning, designing, and building your project.',
    points: ['Direct communication', 'Clear scope and timelines', 'Support beyond launch'],
    icon: 'handshake',
  },
  {
    id: 'website-performance',
    category: 'Website performance',
    title: ['Built to impress.', 'Designed to perform.'],
    description:
      'A professional website built for speed, search visibility, and a better customer experience.',
    points: [
      'Custom website design and development',
      'SEO and search visibility',
      'Fast, responsive, mobile-friendly websites',
    ],
    icon: 'link',
  },
  {
    id: 'purposeful-execution',
    category: 'Purposeful execution',
    title: ['Clear goals.', 'Measurable progress.'],
    description:
      'Build around your business goals, with testing and reporting to guide what comes next.',
    points: [
      'Conversion-focused decisions',
      'Testing and performance tracking',
      'Practical, ongoing improvements',
    ],
    icon: 'target',
  },
];

/** A kind of business in the home page's "Who we work with" directory. */
export interface Industry {
  readonly name: string;
  /**
   * The owner's short form of `name` (2026-11-23), shown only in the strip under the home hero
   * (src/components/sections/IndustryStrip.astro). Every other place shows `name`.
   */
  readonly stripLabel: string;
  /** Decorative, beside the name; the name carries the meaning. */
  readonly icon: IconName;
}

/**
 * The kinds of business in the home page's "Who we work with" directory
 * (src/components/sections/WhoWeWorkWith.astro), in display order, read left to right across the
 * rows (owner, 2026-11-19), each with its icon. They are businesses Auralink Studio can help, not a
 * client list: no client names, logos, results, or claims of past work belong here. Each name
 * links to its industry page (src/data/industry-pages/, matched by name) once that page exists.
 * The strip under the home hero (src/components/sections/IndustryStrip.astro) shows them in the
 * same order, by their `stripLabel`, in place of the service-card titles it showed until the
 * owner asked for the industries there (2026-11-23).
 */
export const industries: readonly Industry[] = [
  { name: 'Construction & Home Services', stripLabel: 'Home Services', icon: 'hard-hat' },
  { name: 'Healthcare & Medical', stripLabel: 'Healthcare', icon: 'activity' },
  { name: 'Dental', stripLabel: 'Dental', icon: 'tooth' },
  { name: 'Veterinary & Pet Care', stripLabel: 'Pet Care', icon: 'paw-print' },
  { name: 'Med Spas, Salons & Wellness', stripLabel: 'Beauty & Wellness', icon: 'leaf' },
  { name: 'Automotive', stripLabel: 'Automotive', icon: 'car' },
  { name: 'Food & Hospitality', stripLabel: 'Food & Hospitality', icon: 'utensils' },
  { name: 'Real Estate & Property Management', stripLabel: 'Real Estate', icon: 'house' },
  { name: 'Retail & Consumer Brands', stripLabel: 'Retail', icon: 'shopping-bag' },
  { name: 'Manufacturing & Industrial', stripLabel: 'Manufacturing', icon: 'factory' },
  { name: 'Arts, Culture & Entertainment', stripLabel: 'Arts & Entertainment', icon: 'palette' },
  {
    name: 'Education & Community Organizations',
    stripLabel: 'Education',
    icon: 'graduation-cap',
  },
  { name: 'Nonprofits & Associations', stripLabel: 'Nonprofits', icon: 'heart-handshake' },
  { name: 'Lawyers & Law Firms', stripLabel: 'Legal Services', icon: 'scale' },
  {
    name: 'Financial & Professional Services',
    stripLabel: 'Financial Services',
    icon: 'briefcase',
  },
  { name: 'Technology & SaaS', stripLabel: 'Technology & SaaS', icon: 'code' },
];

/**
 * One step in the home page's process section (src/components/sections/Process.astro), in order.
 * Each step shows an icon, its number, and its title, as the reference the owner named does
 * (fdicreative.com, "4 Easy Steps to Launch!"). The titles reword the owner's own (Free quote, A
 * clear plan, We do the work, You see the results) with synonyms, at the owner's request
 * (2026-11-18); the wording is a proposal. The owner's original titles and longer descriptions are
 * kept in docs/content-strategy.md.
 */
export interface ProcessStep {
  readonly title: string;
  /** Decorative, above the number; the title carries the meaning. */
  readonly icon: IconName;
}

/** The four steps, in the order they happen. */
export const processSteps: readonly ProcessStep[] = [
  { title: 'Free estimate', icon: 'messages-square' },
  { title: 'A simple roadmap', icon: 'clipboard-list' },
  { title: 'We get it done', icon: 'monitor-cog' },
  { title: 'You track the outcomes', icon: 'chart-column' },
];
