export type BidderType = "single" | "jv";

export type TurnoverRow = {
  id: string;
  fiscalYear: string;
  turnover: string; // millions
  factor: string;
};

export type OngoingContractRow = {
  id: string;
  contractId: string;
  nameOfWork: string;
  sharePercent: string;
  contractAmount: string; // millions, excl VAT
  contractYear: string;
  contractMonth: string;
  durationMonths: string;
  outstandingWorks: string; // millions
};

export type BidCapacityContractor = {
  id: string;
  name: string;
  pan: string;
  yearOfEstablishment: string;
  turnovers: TurnoverRow[];
  ongoingContracts: OngoingContractRow[];
};

export type BidCapacityInput = {
  contractId: string;
  nameOfWork: string;
  requiredCapacity: string; // millions
  bidderType: BidderType;
  invitationYear: string;
  invitationMonth: string;
  invitationDay: string;
  contractors: BidCapacityContractor[];
};

export type OngoingContractResult = {
  id: string;
  monthsToComplete: number | null;
  monthlyCashFlow: number | null;
};

export type ContractorResult = {
  id: string;
  a: number | null;
  b: number | null;
  bidCapacity: number | null;
  ongoing: OngoingContractResult[];
  totalMonthlyCashFlow: number | null;
};

export type BidCapacityResult = {
  contractors: ContractorResult[];
  totalBidCapacity: number | null;
  required: number | null;
  checks: {
    label: string;
    ok: boolean | null;
    detail: string;
  }[];
};

let _id = 0;
export function uid(prefix = "id") {
  _id += 1;
  return `${prefix}-${_id}-${Math.random().toString(36).slice(2, 8)}`;
}

export const PRICE_ADJUSTMENT_FACTORS: Record<string, string> = {
  "2082/83": "1.000",
  "2081/82": "1.043",
  "2080/81": "1.083",
  "2079/80": "1.125",
  "2078/79": "1.220",
  "2077/78": "1.336",
  "2076/77": "1.438",
  "2075/76": "1.537",
  "2074/75": "1.633",
  "2073/74": "1.661",
};

export function defaultTurnoverRows(): TurnoverRow[] {
  // Recent fiscal years with default price adjustment factors (user can edit)
  return [
    { id: uid("fy"), fiscalYear: "2082/83", turnover: "", factor: "1.000" },
    { id: uid("fy"), fiscalYear: "2081/82", turnover: "", factor: "1.043" },
    { id: uid("fy"), fiscalYear: "2080/81", turnover: "", factor: "1.083" },
    { id: uid("fy"), fiscalYear: "2079/80", turnover: "", factor: "1.125" },
    { id: uid("fy"), fiscalYear: "2078/79", turnover: "", factor: "1.220" },
    { id: uid("fy"), fiscalYear: "2077/78", turnover: "", factor: "1.336" },
    { id: uid("fy"), fiscalYear: "2076/77", turnover: "", factor: "1.438" },
    { id: uid("fy"), fiscalYear: "2075/76", turnover: "", factor: "1.537" },
    { id: uid("fy"), fiscalYear: "2074/75", turnover: "", factor: "1.633" },
    { id: uid("fy"), fiscalYear: "2073/74", turnover: "", factor: "1.661" },
  ];
}

export function defaultOngoingContractRow(): OngoingContractRow {
  return {
    id: uid("oc"),
    contractId: "",
    nameOfWork: "",
    sharePercent: "100",
    contractAmount: "",
    contractYear: "",
    contractMonth: "",
    durationMonths: "",
    outstandingWorks: "",
  };
}

export function defaultContractor(name = ""): BidCapacityContractor {
  return {
    id: uid("contractor"),
    name,
    pan: "",
    yearOfEstablishment: "",
    turnovers: defaultTurnoverRows(),
    ongoingContracts: [defaultOngoingContractRow()],
  };
}

export function defaultBidCapacityInput(): BidCapacityInput {
  return {
    contractId: "",
    nameOfWork: "",
    requiredCapacity: "",
    bidderType: "single",
    invitationYear: "2083",
    invitationMonth: "",
    invitationDay: "",
    contractors: [defaultContractor("")],
  };
}

function toNum(v: string): number | null {
  const t = v.trim().replace(/,/g, "");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatMillions(n: number | null | undefined) {
  if (n === null || n === undefined || !Number.isFinite(n)) return "-";
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function calculateBidCapacity(input: BidCapacityInput): BidCapacityResult {
  const invYear = toNum(input.invitationYear);
  const invMonth = toNum(input.invitationMonth);
  const invIndex =
    invYear !== null && invMonth !== null ? invYear * 12 + invMonth : null;

  const contractorResults: ContractorResult[] = input.contractors.map((c) => {
    // A: average of best 3 adjusted annual turnovers from entered fiscal years (last 10)
    const adjusted = c.turnovers
      .map((t) => {
        const turnover = toNum(t.turnover);
        const factor = toNum(t.factor);
        if (turnover === null) return null;
        return turnover * (factor ?? 1);
      })
      .filter((v): v is number => v !== null);

    const aValues = [...adjusted].sort((x, y) => y - x).slice(0, 3);
    const a = aValues.length > 0 ? aValues.reduce((s, v) => s + v, 0) / aValues.length : null;

    const ongoing: OngoingContractResult[] = c.ongoingContracts.map((oc) => {
      const share = toNum(oc.sharePercent);
      const outstanding = toNum(oc.outstandingWorks);
      const cy = toNum(oc.contractYear);
      const cm = toNum(oc.contractMonth);
      const duration = toNum(oc.durationMonths);

      if (share === null || share === 0 || outstanding === null) {
        return { id: oc.id, monthsToComplete: null, monthlyCashFlow: null };
      }

      let monthsToComplete: number | null = null;
      if (invIndex !== null && cy !== null && cm !== null && duration !== null) {
        const raw = cy * 12 + cm + duration - invIndex;
        // Excel: if raw < -12 then 12 else ABS(raw)
        monthsToComplete = raw < -12 ? 12 : Math.abs(raw);
        if (monthsToComplete === 0) monthsToComplete = 1; // avoid divide by zero
      }

      const f = monthsToComplete;
      let monthlyCashFlow: number | null = null;
      if (f !== null) {
        const denom = f < 12 ? 12 : f;
        monthlyCashFlow = (outstanding * share) / (denom * 100);
      }

      return { id: oc.id, monthsToComplete, monthlyCashFlow };
    });

    const monthlyVals = ongoing
      .map((o) => o.monthlyCashFlow)
      .filter((v): v is number => v !== null);
    const totalMonthlyCashFlow = monthlyVals.length > 0 ? monthlyVals.reduce((s, v) => s + v, 0) : 0;
    const b = round2(totalMonthlyCashFlow * 12);
    const bidCapacity = a !== null ? round2(a * 5 - b) : null;

    return {
      id: c.id,
      a: a !== null ? round2(a) : null,
      b,
      bidCapacity,
      ongoing,
      totalMonthlyCashFlow: round2(totalMonthlyCashFlow),
    };
  });

  const capacities = contractorResults
    .map((r) => r.bidCapacity)
    .filter((v): v is number => v !== null);
  const totalBidCapacity = capacities.length > 0 ? round2(capacities.reduce((s, v) => s + v, 0)) : null;
  const required = toNum(input.requiredCapacity);

  const checks: BidCapacityResult["checks"] = [];
  if (input.bidderType === "single") {
    const cap = contractorResults[0]?.bidCapacity ?? null;
    checks.push({
      label: "Bidder as Single Entity",
      ok: cap !== null && required !== null ? cap >= required : null,
      detail:
        cap !== null && required !== null
          ? `${formatMillions(cap)} >= ${formatMillions(required)} Millions`
          : "Enter required capacity and contractor turnover/commitments.",
    });
  } else {
    const allOk = totalBidCapacity !== null && required !== null ? totalBidCapacity >= required : null;
    const oneReq = required !== null ? required * 0.4 : null;
    const eachReq = required !== null ? required * 0.25 : null;
    const maxCap = capacities.length > 0 ? Math.max(...capacities) : null;
    const minCap = capacities.length > 0 ? Math.min(...capacities) : null;

    checks.push({
      label: "All Partners Combined",
      ok: allOk,
      detail:
        totalBidCapacity !== null && required !== null
          ? `${formatMillions(totalBidCapacity)} >= ${formatMillions(required)} Millions`
          : "Enter required capacity and partner details.",
    });
    checks.push({
      label: "One Partner (>= 40%)",
      ok: maxCap !== null && oneReq !== null ? maxCap >= oneReq : null,
      detail:
        maxCap !== null && oneReq !== null
          ? `${formatMillions(maxCap)} >= ${formatMillions(oneReq)} Millions`
          : "Enter partner capacities.",
    });
    checks.push({
      label: "Each Partner (>= 25%)",
      ok: minCap !== null && eachReq !== null ? minCap >= eachReq : null,
      detail:
        minCap !== null && eachReq !== null
          ? `${formatMillions(minCap)} >= ${formatMillions(eachReq)} Millions`
          : "Enter partner capacities.",
    });
  }

  return { contractors: contractorResults, totalBidCapacity, required, checks };
}
