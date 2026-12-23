import auralinkStudio from '../assets/work/auralink-studio.webp';
import freightSolutions from '../assets/work/freight-solutions.webp';
import prBarberStudio from '../assets/work/pr-barber-studio.webp';
import villasAtFoxbrick from '../assets/work/villas-at-foxbrick.webp';

/**
 * The screenshot of each project's homepage, by project id (`workProjects` in src/data/work.ts,
 * which holds each screenshot's alt text). Kept apart from the data so that module stays free of
 * image imports: the Playwright specs import it in Node.
 *
 * Each capture is a desktop 1440x1080 viewport at 2x, saved at 1920x1440 (4:3) as WebP.
 * Capture dates and sources are in src/assets/CREDITS.md. The home cards and the work
 * page's index crop them to 16:10 from the top; the work page's project panels show the full
 * frame. Capture them again when a site changes.
 */
export const projectScreenshots = {
  'pr-barber-studio': prBarberStudio,
  'freight-solutions': freightSolutions,
  'villas-at-foxbrick': villasAtFoxbrick,
  'auralink-studio': auralinkStudio,
};

export type ProjectId = keyof typeof projectScreenshots;
