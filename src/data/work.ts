import type { IconName } from '../lib/icons';
import type { ProjectId } from '../lib/project-screenshots';
import type { Invitation } from './detail-pages';
import { industryPages } from './industry-pages';
import { servicePages } from './service-pages';
import {
  basedIn,
  contactRoutes,
  primaryCta,
  site,
  type ServiceCardId,
  type ServicesPageCardId,
} from './site';

/**
 * The owner confirmed PR Barber Studio was live on 2026-12-23. The other two businesses
 * neither hired the studio nor use the concept sites (owner, 2026-11-26). The studio's own
 * site appears only on the work page. See docs/content-strategy.md for sources.
 *
 * Describe what a visitor can check on each site. These are portfolio entries, with no
 * testimonials, performance claims or reported outcomes.
 */

/** Something a visitor can see on the project's site, as checked there. */
export interface ProjectFeature {
  readonly icon: IconName;
  readonly text: string;
}

/** One choice behind a website, listed under "The solution": what was done, then why it matters. */
export interface ProjectChoice {
  /** A few words, set in bold before a colon. */
  readonly title: string;
  /** The rest of the sentence, after the colon. */
  readonly text: string;
}

export interface WorkProject {
  /** Lowercase and hyphenated, unique. Element ids and the page's anchors derive from it. */
  readonly id: ProjectId;
  /** The name the project itself displays. */
  readonly name: string;
  /** How it is built: "Custom static website", "WordPress website". */
  readonly platform: string;
  /** The kind of business, for the line under the name. */
  readonly industry: string;
  /** Where the business is, as its site states it. */
  readonly location?: string;
  /** Determines the visible label, services heading, and whether to link out. */
  readonly kind: 'live' | 'concept' | 'studio';
  /** An older #fragment shared before the project changed its name. */
  readonly previousId?: string;
  /** The lead paragraph on the work page: what the business is and who the website serves. */
  readonly description: string;
  /** What a business like this needs its website to do, and for whom. */
  readonly challenge: string;
  /**
   * How the design and build answer it, feature by feature: a paragraph, or a list of the choices
   * behind the site.
   */
  readonly solution: string | readonly ProjectChoice[];
  /** Related services, each a link to its page. */
  readonly services: readonly (ServiceCardId | ServicesPageCardId)[];
  /** Three things a visitor can see on the site, shown under the screenshot. */
  readonly features: readonly [ProjectFeature, ProjectFeature, ProjectFeature];
  readonly link: {
    /** The address the owner supplied for the project. */
    readonly href: string;
    /** Names the destination. */
    readonly label: string;
  };
  /** Alt text for the homepage screenshot: what the picture shows, as a screenshot. */
  readonly screenshotAlt: string;
}

export const workProjects: readonly WorkProject[] = [
  {
    id: 'pr-barber-studio',
    previousId: 'johnnys-exclusive-barbershop',
    kind: 'live',
    name: 'PR Barber Studio',
    platform: 'Custom static website',
    industry: 'Barbershop',
    location: 'Humble, Texas',
    description:
      'Johnny Cuevas cuts hair at PR Barber Studio in Humble, Texas. We built his website in English and Spanish so customers can browse his work, compare prices and find a time for a cut.',
    challenge:
      "Someone picking a fade wants to see Johnny's work. A parent planning two haircuts needs to know how to book both. And the same cut can cost a different amount online and in the shop.",
    solution:
      "We paired photos of Johnny's cuts with links to the matching services. The menu shows SQUIRE and in-shop prices side by side, with booking links beside each service. A family page explains how to book separate appointments for an adult and a child. The shop's hours, address and directions sit just below the main photo.",
    services: ['custom-websites', 'local-seo'],
    features: [
      { icon: 'globe', text: 'English and Spanish pages with a language switcher' },
      { icon: 'tag', text: 'Online and in-shop prices side by side' },
      { icon: 'calendar-check', text: 'Booking links to PR Barber Studio on SQUIRE' },
    ],
    link: { href: 'https://prbarberstudio.com/', label: 'View live website' },
    screenshotAlt:
      'PR Barber Studio homepage with a green barber chair beside “Barbershop in Humble, TX” and buttons to book on SQUIRE or see prices.',
  },
  {
    id: 'villas-at-foxbrick',
    kind: 'concept',
    name: 'The Villas @ Foxbrick',
    platform: 'WordPress website',
    industry: 'Apartment community',
    location: 'Humble, Texas',
    description:
      'The Villas @ Foxbrick is a gated community of one- and two-bedroom homes in Humble, Texas. Our concept website is built for a renter comparing homes on a phone: floor plans with pricing, amenities, a gallery, the neighborhood, and a Schedule a Tour button in the header.',
    challenge:
      'A renter comparing apartments on a phone needs the rent, floor plan, nearby amenities, and a way to book a tour. Residents need quick access to rent payments and maintenance requests.',
    solution:
      'A WordPress website a leasing office can keep current. The home page answers the first questions in order: bedrooms, square footage, starting rent, and a Now Leasing bar with the phone number. Each of the four floor plans has its own page, the amenities are shown as full-width photos, and a neighborhood map lists groceries, parks, and dining by distance. Schedule a Tour stays in the header. The top bar has separate links for Apply Online, Pay Rent, and Resident Center.',
    services: ['wordpress-websites', 'seo'],
    features: [
      { icon: 'layout-grid', text: 'Four floor plans, each with its own page and pricing' },
      {
        icon: 'map-pin',
        text: 'A neighborhood map with distances to groceries, parks, and dining',
      },
      {
        icon: 'key-round',
        text: 'Apply online, pay rent, and resident center links in the top bar',
      },
    ],
    link: { href: 'https://villas-foxbrick-demo.instawp.site/', label: 'View concept' },
    screenshotAlt:
      'Homepage of our concept for The Villas @ Foxbrick: yellow three-storey apartment buildings behind a lawn, with the headline Luxury living, right here in Humble and a Find Your Home button',
  },
  {
    id: 'freight-solutions',
    kind: 'concept',
    name: 'Freight Solutions LLC',
    platform: 'Custom static website',
    industry: 'Flatbed trucking and logistics',
    location: 'Houston, Texas',
    description:
      'Freight Solutions LLC hauls flatbed, step-deck, heavy-haul, and oilfield loads. Our concept website is built for the two people who arrive on it: a shipper deciding whether to request a quote, and a driver deciding whether to apply.',
    challenge:
      'A shipper needs to check whether a carrier can handle a load. They want to see the equipment, the kinds of loads it handles, and a sign that the company is established before they pick up the phone. A carrier with the fleet and the experience needs a website that shows both clearly, works on a phone in a truck yard, and gives drivers a quick way to apply.',
    solution:
      "A bold, dark design in the company's red, built around the call. The phone number and email sit in the header of every page, and the home page says plainly that quotes come by phone. Eleven services, from flatbed and stretch trailers to heavy haul and rig-site deliveries, run as a numbered list so a shipper finds their load type at a glance. A Why Choose Us section and a note on GPS tracking answer the trust questions, a featured-projects gallery shows loads on the road, and an Online Driver Application link in the main navigation sends drivers straight to the company's application form.",
    services: ['custom-websites', 'seo'],
    features: [
      { icon: 'phone', text: 'Phone number and email in the header of every page' },
      { icon: 'clipboard-list', text: 'Eleven services laid out as a numbered list' },
      { icon: 'user-plus', text: 'A driver application link in the main navigation' },
    ],
    link: { href: 'https://freightsolutions.netlify.app/', label: 'View concept' },
    screenshotAlt:
      'Homepage of our concept for Freight Solutions LLC: the red and white headline To Every Direction over a night-time photo of pipe stacked on a flatbed trailer, with a View Services button',
  },
  {
    id: 'auralink-studio',
    name: site.name,
    platform: 'Custom static website',
    industry: 'Web design and marketing studio',
    location: basedIn,
    kind: 'studio',
    description:
      "This isn't a client project. It's our own website, custom-built to turn visitors into booked calls.",
    challenge:
      'Business owners judge a web studio by its own website before they ever get in touch. Ours had to load fast on a phone, answer the questions buyers ask, show what a website costs, make booking a call easy, and help us compare inquiries with the visits we can track.',
    solution: [
      {
        title: 'Speed checks',
        text: 'we use Lighthouse to check how pages load in mobile and desktop lab tests.',
      },
      {
        title: 'Booking built in',
        text: 'visitors can book a free 20-minute call or send a message from the contact page.',
      },
      {
        title: 'Prices up front',
        text: "visitors can compare the three website packages, see what each costs, and check what's included before booking.",
      },
      {
        title: 'Inquiry tracking',
        text: "we can tell messages from booked calls in the site's tracking data, though the source of a visit isn't always recorded.",
      },
      {
        title: 'Buyer questions',
        text: `our ${servicePages.length} service pages and ${industryPages.length} industry pages each answer four common questions.`,
      },
    ],
    services: ['custom-websites', 'seo', 'aeo-geo'],
    features: [
      { icon: 'calendar-check', text: 'A free 20-minute call booked right on the contact page' },
      { icon: 'tag', text: 'Prices for every package on the pricing page' },
      {
        icon: 'layout-grid',
        text: `A page for each of ${servicePages.length} services and ${industryPages.length} industries`,
      },
    ],
    link: { href: `${site.url}/`, label: 'View website' },
    screenshotAlt:
      "Homepage of Auralink Studio: the white and yellow headline Your business works hard. Your website should, too. on black, beside the studio's yellow mark in a ring of benefit badges, with a Book a free call button",
  },
];

// The home grid has room for three cards. Our own website stays on the work page.
export const featuredWork = workProjects.filter((project) => project.kind !== 'studio');
if (featuredWork.length !== 3) {
  throw new Error('The home page shows exactly three projects (the owner, 2026-11-21).');
}

const projectLabels = {
  live: { status: 'Live website', services: 'Related services' },
  concept: { status: 'Concept', services: "What we'd manage" },
  studio: { status: 'Our own website', services: 'What we manage' },
} as const;

export const statusOf = (project: WorkProject) => projectLabels[project.kind].status;
export const servicesHeadingOf = (project: WorkProject) => projectLabels[project.kind].services;

/**
 * How the studio's own website ends on the work page, where the others have a button to their
 * site: the closing line of the entry the owner approved (2026-11-26), then the navbar's "Book a
 * free call", to the contact page, which opens on the booking tab.
 */
export const ownSiteCta = {
  lead: 'Want a site that works this hard for you?',
  label: primaryCta.label,
  href: contactRoutes.page,
} as const;

/** The work page's own copy: the hero, the overview, and the closing invitation. */
export const workPage = {
  metaTitle: 'Live Websites and Design Concepts',
  metaDescription:
    "Explore PR Barber Studio's bilingual website, our apartment and trucking concepts, and the design choices behind Auralink Studio's own site.",
  title: 'Live websites and design concepts.',
  highlight: 'design concepts.',
  description:
    "Visit PR Barber Studio's bilingual website and see how we built our own. The apartment and trucking projects are design concepts. Those businesses aren't clients and don't use these sites.",
  overview: {
    eyebrow: 'Four projects',
    heading: 'How to read these projects.',
    intro:
      'Start with a project that matches your business. Open the site, then see why we put each feature where we did.',
    legend: [
      {
        title: 'The challenge',
        text: 'What a business like this needs its website to do, and for whom.',
      },
      {
        title: 'The solution',
        text: 'How the design and build answer it, feature by feature.',
      },
      {
        title: 'The services',
        text: 'Explore the services behind each site and what we would offer for each concept.',
      },
    ],
  },
  invitation: {
    heading: 'Your business could be next.',
    text: "Tell us what you want more of, whether that's calls, bookings, applications, or orders, and we'll show you what a website built around it could look like.",
    bring: [
      'What you want the website to do for your business',
      'Your current website and profiles, if you have them',
      'One or two websites you like, and why',
    ],
  } satisfies Invitation,
} as const;
