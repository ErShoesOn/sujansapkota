const BOLPATRA_API = "https://bolpatra.gov.np/api/v1";
const BOLPATRA_SITE = "https://bolpatra.gov.np";

const PAGE_SIZE = 100;
const REVALIDATE_SECONDS = 60 * 60;
const MAX_PAGES = 100;
const BATCH_SIZE = 6;
const MUNICIPALITY_BATCH_SIZE = 10;

type RawEnvelope = {
  envelope: string;
  status: string;
};

type RawTender = {
  id: string;
  reference: string;
  title: string;
  office_name: string;
  category_name: string;
  contract_type_name: string;
  method: string;
  envelope_mode: "SINGLE" | "TWO_ENVELOPE" | string;
  envelopes?: RawEnvelope[];
  status: string;
  location: string;
  publish_at: string;
  deadline: string;
};

type TenderListResponse = {
  count: number;
  results: RawTender[];
};

type RawDistrict = {
  id: number;
  title: string;
};

type DistrictResponse = {
  results: RawDistrict[];
};

type MunicipalityResponse = {
  results: Array<{ title: string }>;
};

type DistrictIndex = {
  districtNames: Map<string, string>;
  municipalityAliases: Map<string, Set<string>>;
};

export type TenderNotice = {
  id: string;
  reference: string;
  title: string;
  officeName: string;
  category: string;
  contractType: string;
  method: string;
  envelopeProcedure: string;
  technicalEnvelope: string | null;
  financialEnvelope: string | null;
  status: string;
  location: string;
  district: string | null;
  publishedAt: string;
  publishedAtIso: string;
  deadlineAt: string;
  deadlineAtIso: string;
  url: string;
};

export type BolpatraFeed = {
  notices: TenderNotice[];
  districts: string[];
  total: number;
  fetchedAt: string;
  error?: string;
};

function formatNepalTime(value: string | null | undefined): string {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return `${new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date)} NST`;
}

function normalizeText(value: string | null | undefined): string {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function containsTerm(haystack: string, term: string): boolean {
  if (!term) return false;
  return ` ${haystack} `.includes(` ${term} `);
}

function nameAliases(value: string): string[] {
  const normalized = normalizeText(value);
  if (!normalized) return [];

  const aliases = new Set([normalized]);
  // Bolpatra sometimes spells a local body as "Khaniyabash" while the
  // notice says "Khaniyabas", so accept the trailing-s spelling as well.
  if (normalized.endsWith("sh")) aliases.add(normalized.slice(0, -1));

  return [...aliases];
}

function envelopeProcedure(mode: string): string {
  return mode === "TWO_ENVELOPE" ? "Two envelopes" : "Single envelope";
}

function envelopeStatus(envelopes: RawEnvelope[] | undefined, name: string) {
  return envelopes?.find((envelope) => envelope.envelope === name)?.status ?? null;
}

async function buildDistrictIndex(districts: RawDistrict[]): Promise<DistrictIndex> {
  const districtNames = new Map<string, string>();
  const municipalityAliases = new Map<string, Set<string>>();

  districts.forEach((district) => {
    if (district.title) districtNames.set(normalizeText(district.title), district.title);
  });

  for (let index = 0; index < districts.length; index += MUNICIPALITY_BATCH_SIZE) {
    const batch = districts.slice(index, index + MUNICIPALITY_BATCH_SIZE);
    const lists = await Promise.all(
      batch.map(async (district) => {
        try {
          return await fetchBolpatraJson<MunicipalityResponse>(
            `/federal/municipalities?district=${district.id}`,
          );
        } catch {
          return { results: [] };
        }
      }),
    );

    lists.forEach((list, listIndex) => {
      const districtTitle = batch[listIndex]?.title;
      if (!districtTitle) return;

      (list.results ?? []).forEach((municipality) => {
        nameAliases(municipality.title).forEach((alias) => {
          const districtsForAlias = municipalityAliases.get(alias) ?? new Set<string>();
          districtsForAlias.add(districtTitle);
          municipalityAliases.set(alias, districtsForAlias);
        });
      });
    });
  }

  return { districtNames, municipalityAliases };
}

function resolveDistrict(tender: RawTender, index: DistrictIndex): string | null {
  const haystack = normalizeText(
    [tender.location, tender.office_name, tender.title, tender.reference].join(" "),
  );

  for (const [key, title] of index.districtNames) {
    if (containsTerm(haystack, key)) return title;
  }

  const candidates = new Set<string>();
  index.municipalityAliases.forEach((districts, alias) => {
    if (containsTerm(haystack, alias)) {
      districts.forEach((district) => candidates.add(district));
    }
  });

  if (candidates.size === 1) return [...candidates][0];

  if (candidates.size > 1) {
    for (const [key, title] of index.districtNames) {
      if (candidates.has(title) && containsTerm(haystack, key)) return title;
    }
  }

  return null;
}

function normalizeTender(tender: RawTender, districtIndex: DistrictIndex): TenderNotice {
  return {
    id: tender.id,
    reference: tender.reference || "—",
    title: tender.title || "Untitled notice",
    officeName: tender.office_name || "—",
    category: tender.category_name || "—",
    contractType: tender.contract_type_name || "—",
    method: tender.method || "—",
    envelopeProcedure: envelopeProcedure(tender.envelope_mode),
    technicalEnvelope: envelopeStatus(tender.envelopes, "TECHNICAL"),
    financialEnvelope: envelopeStatus(tender.envelopes, "FINANCIAL"),
    status: tender.status || "—",
    location: tender.location || "—",
    district: resolveDistrict(tender, districtIndex),
    publishedAt: formatNepalTime(tender.publish_at),
    publishedAtIso: tender.publish_at,
    deadlineAt: formatNepalTime(tender.deadline),
    deadlineAtIso: tender.deadline,
    url: `${BOLPATRA_SITE}/projects/${tender.id}`,
  };
}

async function fetchBolpatraJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BOLPATRA_API}${path}`, {
    cache: "force-cache",
    next: {
      revalidate: REVALIDATE_SECONDS,
      tags: ["bolpatra-tenders"],
    },
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Bolpatra API responded with ${response.status}`);
  }

  return (await response.json()) as T;
}

function tenderPageUrl(page: number): string {
  return `/tenders?ordering=newest&page=${page}&status=ALL&page_size=${PAGE_SIZE}`;
}

export async function getBolpatraFeed(): Promise<BolpatraFeed> {
  const fetchedAt = new Date().toISOString();

  try {
    const [firstPage, districtData] = await Promise.all([
      fetchBolpatraJson<TenderListResponse>(tenderPageUrl(1)),
      fetchBolpatraJson<DistrictResponse>("/federal/districts"),
    ]);

    const districtPromise = buildDistrictIndex(districtData.results ?? []);

    const totalPages = Math.min(
      Math.max(1, Math.ceil(firstPage.count / PAGE_SIZE)),
      MAX_PAGES,
    );
    const remainingPages = Array.from(
      { length: Math.max(0, totalPages - 1) },
      (_, index) => index + 2,
    );

    const rawTenders: RawTender[] = [...(firstPage.results ?? [])];

    for (let index = 0; index < remainingPages.length; index += BATCH_SIZE) {
      const batch = remainingPages.slice(index, index + BATCH_SIZE);
      const pages = await Promise.all(
        batch.map((page) =>
          fetchBolpatraJson<TenderListResponse>(tenderPageUrl(page)),
        ),
      );
      pages.forEach((page) => rawTenders.push(...(page.results ?? [])));
    }

    const districtIndex = await districtPromise;

    return {
      notices: rawTenders.map((tender) => normalizeTender(tender, districtIndex)),
      districts: (districtData.results ?? [])
        .map((district) => district.title)
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
      total: firstPage.count,
      fetchedAt,
    };
  } catch {
    return {
      notices: [],
      districts: [],
      total: 0,
      fetchedAt,
      error: "The live Bolpatra feed is unavailable right now.",
    };
  }
}
