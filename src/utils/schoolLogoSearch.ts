export interface SchoolLogo {
  id: string;
  name: string;
  nameEn: string;
  country: string;
  src: string;
  source: string;
}

export interface SchoolLogoPage {
  schools: SchoolLogo[];
  page: number;
  hasNext: boolean;
}

export const SCHOOL_SEARCH_DELAY = 300;
export const SCHOOL_RESULTS_PER_VIEW = 6;
export const SCHOOL_RESULTS_PER_REQUEST = 12;

/**
 * Offline school logo catalog.
 *
 * The original build proxied a third-party logo search API through the Node
 * server, because that upstream requires forged `Origin`/`Referer` headers the
 * browser refuses to set. This build is fully local, so it ships a small
 * hand-picked catalogue instead: currently only the school this resume targets.
 */
const SCHOOL_LOGOS: SchoolLogo[] = [
  {
    id: "csuft",
    name: "中南林业科技大学",
    nameEn: "Central South University of Forestry and Technology",
    country: "CN",
    src: "/school-logos/csuft.png",
    source: "csuft.edu.cn"
  }
];

function normalizeTerm(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

export function createSchoolLogoSearch(
  _fetcher?: typeof fetch,
  _now = Date.now
) {
  return async (query: string, page: number, signal: AbortSignal): Promise<SchoolLogoPage> => {
    const term = normalizeTerm(query);
    if (signal.aborted) throw signal.reason;
    if (term.length < 2) return { schools: [], page: 1, hasNext: false };

    const matches = SCHOOL_LOGOS.filter(
      (school) =>
        normalizeTerm(school.name).includes(term) ||
        normalizeTerm(school.nameEn).includes(term) ||
        school.id.includes(term)
    );

    const start = Math.max(0, (page - 1) * SCHOOL_RESULTS_PER_REQUEST);
    const schools = matches.slice(start, start + SCHOOL_RESULTS_PER_REQUEST).map((school) => ({
      ...school,
      // The drawer fetches the logo with `new URL(...)`, so hand it an absolute URL.
      src: new URL(school.src, window.location.origin).href
    }));
    if (signal.aborted) throw signal.reason;

    return {
      schools,
      page,
      hasNext: start + schools.length < matches.length
    };
  };
}

export const searchSchoolLogos = createSchoolLogoSearch();
