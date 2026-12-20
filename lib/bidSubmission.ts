export type BidPriceMode = "boq" | "amount";
export type LitigationStatus = "none" | "pending";
export type RunningContractsStatus = "none" | "listed";
export type BidMode = "single" | "jv";

export type LitigationRow = {
  id: string;
  year: string;
  matter: string;
  claimValue: string;
  netWorthPercent: string;
};

export type RunningContractRow = {
  id: string;
  officeName: string;
  contractId: string;
  sourceOfFund: string;
  acceptanceDate: string;
  takingOverDate: string;
  status: string;
};

export type BoardMemberRow = {
  id: string;
  name: string;
  designation: string;
};

export type JVPartner = {
  id: string;
  companyName: string;
  shortName: string;
  address: string;
  registrationNo: string;
  panNo: string;
  country: string;
  constitutionYear: string;
  fax: string;
  employerSsfNo: string;
  phone: string;
  email: string;
  participationPercent: string;
  signatoryName: string;
  signatoryDesignation: string;
  boardMembers: BoardMemberRow[];
  litigationStatus: LitigationStatus;
  litigationRows: LitigationRow[];
  runningContractsStatus: RunningContractsStatus;
  runningContracts: RunningContractRow[];
};

export type BidSubmissionData = {
  mode: BidMode;
  procuringEntity: string;
  contractName: string;
  ifbNo: string;
  bidDate: string;
  contractorRepresentative: string;
  bidderName: string;
  bidderAddress: string;
  registrationNo: string;
  panNo: string;
  bidderCountry: string;
  bidderConstitutionYear: string;
  bidderFax: string;
  bidderEmployerSsfNo: string;
  bidderPhone: string;
  bidderEmail: string;
  signatoryName: string;
  signatoryDesignation: string;
  boardMembers: BoardMemberRow[];
  bidPriceMode: BidPriceMode;
  bidPrice: string;
  discountOffer: string;
  discountMethodology: string;
  bidPriceWords: string;
  bidSecurityRequired: boolean;
  bidSecurityAmount: string;
  bidSecurityBank: string;
  bidSecurityValidityDays: string;
  litigationStatus: LitigationStatus;
  litigationRows: LitigationRow[];
  runningContractsStatus: RunningContractsStatus;
  runningContracts: RunningContractRow[];
  declarationAccepted: boolean;
  jvName: string;
  jvAddress: string;
  jvPhone: string;
  jvEmail: string;
  jvRepresentativeName: string;
  jvRepresentativeDesignation: string;
  jvRepresentativePartnerCompany: string;
  jvRepresentativePartnerId: string;
  partners: JVPartner[];
};

export const BID_DRAFT_STORAGE_KEY = "ssse-bid-submission-draft-v2";
export const MAX_RUNNING_CONTRACTS = 5;
export const MAX_JV_PARTNERS = 3;

export function jvPartnerRoleLabel(index: number) {
  if (index === 0) return "Lead Partner";
  if (index === 1) return "Sub Partner";
  return "Third Partner";
}

export function buildJvName(partners: JVPartner[]) {
  const names = partners
    .map((partner) => partner.shortName.trim() || partner.companyName.trim())
    .filter(Boolean);
  if (names.length === 0) return "";
  return `${names.join("-")} J/V`;
}

export const emptyBidSubmission: BidSubmissionData = {
  mode: "single",
  procuringEntity: "",
  contractName: "",
  ifbNo: "",
  bidDate: "",
  contractorRepresentative: "",
  bidderName: "",
  bidderAddress: "",
  registrationNo: "",
  panNo: "",
  bidderCountry: "Nepal",
  bidderConstitutionYear: "",
  bidderFax: "",
  bidderEmployerSsfNo: "",
  bidderPhone: "",
  bidderEmail: "",
  signatoryName: "",
  signatoryDesignation: "",
  boardMembers: [{ id: "board-primary", name: "", designation: "" }],
  bidPriceMode: "boq",
  bidPrice: "",
  discountOffer: "",
  discountMethodology: "",
  bidPriceWords: "",
  bidSecurityRequired: false,
  bidSecurityAmount: "",
  bidSecurityBank: "",
  bidSecurityValidityDays: "",
  litigationStatus: "none",
  litigationRows: [],
  runningContractsStatus: "none",
  runningContracts: [],
  declarationAccepted: true,
  jvName: "",
  jvAddress: "",
  jvPhone: "",
  jvEmail: "",
  jvRepresentativeName: "",
  jvRepresentativeDesignation: "JV Representative",
  jvRepresentativePartnerCompany: "",
  jvRepresentativePartnerId: "",
  partners: [],
};

export const coreBidFields: Array<keyof BidSubmissionData> = [
  "procuringEntity",
  "contractName",
  "ifbNo",
  "bidderName",
  "bidderAddress",
  "signatoryName",
  "signatoryDesignation",
];

let rowCounter = 0;

function nextRowId(prefix: string) {
  rowCounter += 1;
  return `${prefix}-${Date.now()}-${rowCounter}`;
}

export function createLitigationRow(year = ""): LitigationRow {
  return {
    id: nextRowId("litigation"),
    year,
    matter: "",
    claimValue: "",
    netWorthPercent: "",
  };
}

export function createRunningContractRow(): RunningContractRow {
  return {
    id: nextRowId("contract"),
    officeName: "",
    contractId: "",
    sourceOfFund: "",
    acceptanceDate: "",
    takingOverDate: "",
    status: "Running",
  };
}

export function createBoardMemberRow(): BoardMemberRow {
  return {
    id: nextRowId("board"),
    name: "",
    designation: "",
  };
}

export function createJVPartner(label = ""): JVPartner {
  return {
    id: nextRowId("partner"),
    companyName: "",
    shortName: label,
    address: "",
    registrationNo: "",
    panNo: "",
    country: "Nepal",
    constitutionYear: "",
    fax: "",
    employerSsfNo: "",
    phone: "",
    email: "",
    participationPercent: "",
    signatoryName: "",
    signatoryDesignation: "",
    boardMembers: [createBoardMemberRow()],
    litigationStatus: "none",
    litigationRows: [],
    runningContractsStatus: "none",
    runningContracts: [],
  };
}

function normalizeBoardMembers(
  source: Partial<BidSubmissionData> & {
    boardSignatoryName?: string;
    boardSignatoryDesignation?: string;
    chairmanName?: string;
    chairmanDesignation?: string;
  },
): BoardMemberRow[] {
  if (Array.isArray(source.boardMembers) && source.boardMembers.length > 0) {
    return source.boardMembers.map((row) => ({
      id: row.id || nextRowId("board"),
      name: row.name || "",
      designation: row.designation || "",
    }));
  }

  const legacy: BoardMemberRow[] = [];
  if (
    source.boardSignatoryName?.trim() ||
    source.boardSignatoryDesignation?.trim()
  ) {
    legacy.push({
      id: nextRowId("board"),
      name: source.boardSignatoryName || "",
      designation: source.boardSignatoryDesignation || "",
    });
  }
  if (source.chairmanName?.trim() || source.chairmanDesignation?.trim()) {
    legacy.push({
      id: nextRowId("board"),
      name: source.chairmanName || "",
      designation: source.chairmanDesignation || "",
    });
  }

  return legacy.length > 0
    ? legacy
    : [{ id: "board-primary", name: "", designation: "" }];
}

function normalizeBoardMemberRows(rows: unknown): BoardMemberRow[] {
  if (!Array.isArray(rows) || rows.length === 0) {
    return [createBoardMemberRow()];
  }
  return rows.map((row) => {
    const value = (row ?? {}) as Partial<BoardMemberRow>;
    return {
      id: value.id || nextRowId("board"),
      name: value.name || "",
      designation: value.designation || "",
    };
  });
}

function normalizePartner(raw: unknown, index: number): JVPartner {
  const source = (raw ?? {}) as Partial<JVPartner>;
  return {
    id: source.id || nextRowId("partner"),
    companyName: source.companyName || "",
    shortName: source.shortName || `Partner ${index + 1}`,
    address: source.address || "",
    registrationNo: source.registrationNo || "",
    panNo: source.panNo || "",
    country: source.country || "Nepal",
    constitutionYear: source.constitutionYear || "",
    fax: source.fax || "",
    employerSsfNo: source.employerSsfNo || "",
    phone: source.phone || "",
    email: source.email || "",
    participationPercent: source.participationPercent || "",
    signatoryName: source.signatoryName || "",
    signatoryDesignation: source.signatoryDesignation || "",
    boardMembers: normalizeBoardMemberRows(source.boardMembers),
    litigationStatus: source.litigationStatus === "pending" ? "pending" : "none",
    litigationRows: Array.isArray(source.litigationRows)
      ? source.litigationRows.map((row) => {
          const value = (row ?? {}) as Partial<LitigationRow>;
          return {
            id: value.id || nextRowId("litigation"),
            year: value.year || "",
            matter: value.matter || "",
            claimValue: value.claimValue || "",
            netWorthPercent: value.netWorthPercent || "",
          };
        })
      : [],
    runningContractsStatus:
      source.runningContractsStatus === "listed" ? "listed" : "none",
    runningContracts: Array.isArray(source.runningContracts)
      ? source.runningContracts.slice(0, MAX_RUNNING_CONTRACTS).map((row) => {
          const value = (row ?? {}) as Partial<RunningContractRow>;
          return {
            id: value.id || nextRowId("contract"),
            officeName: value.officeName || "",
            contractId: value.contractId || "",
            sourceOfFund: value.sourceOfFund || "",
            acceptanceDate: value.acceptanceDate || "",
            takingOverDate: value.takingOverDate || "",
            status: value.status || "Running",
          };
        })
      : [],
  };
}

function normalizePartners(value: unknown): JVPartner[] {
  if (!Array.isArray(value) || value.length === 0) {
    return [createJVPartner("Partner 1"), createJVPartner("Partner 2")];
  }
  const partners = value
    .slice(0, MAX_JV_PARTNERS)
    .map((item, index) => normalizePartner(item, index));
  return partners.length >= 2
    ? partners
    : [...partners, createJVPartner(`Partner ${partners.length + 1}`)];
}

export function normalizeBidSubmission(
  value: Partial<BidSubmissionData> | null | undefined,
): BidSubmissionData {
  const source = (value ?? {}) as Partial<BidSubmissionData> & {
    boardSignatoryName?: string;
    boardSignatoryDesignation?: string;
    chairmanName?: string;
    chairmanDesignation?: string;
  };
  const mode: BidMode = source.mode === "jv" ? "jv" : "single";

  const partners = normalizePartners(source.partners);
  const jvRepresentativePartnerId =
    typeof source.jvRepresentativePartnerId === "string"
      ? source.jvRepresentativePartnerId
      : "";

  return {
    ...emptyBidSubmission,
    ...source,
    mode,
    jvRepresentativeDesignation:
      source.jvRepresentativeDesignation?.trim() || "JV Representative",
    jvRepresentativePartnerId,
    boardMembers: normalizeBoardMembers(source),
    bidderCountry: source.bidderCountry || "Nepal",
    bidderConstitutionYear: source.bidderConstitutionYear || "",
    bidderFax: source.bidderFax || "",
    bidderEmployerSsfNo: source.bidderEmployerSsfNo || "",
    bidPriceMode: source.bidPriceMode === "amount" ? "amount" : "boq",
    litigationStatus: source.litigationStatus === "pending" ? "pending" : "none",
    runningContractsStatus:
      source.runningContractsStatus === "listed" ? "listed" : "none",
    litigationRows: Array.isArray(source.litigationRows)
      ? source.litigationRows
      : [],
    runningContracts: Array.isArray(source.runningContracts)
      ? source.runningContracts.slice(0, MAX_RUNNING_CONTRACTS)
      : [],
    partners,
  };
}

function hasText(value: string | undefined | null) {
  return Boolean(value && value.trim());
}

function missingPartnerFields(partner: JVPartner, index: number) {
  const prefix = `Partner ${index + 1}`;
  const missing: string[] = [];
  if (!hasText(partner.companyName)) missing.push(`${prefix} company name`);
  if (!hasText(partner.address)) missing.push(`${prefix} address`);
  if (!hasText(partner.participationPercent)) missing.push(`${prefix} participation %`);
  if (!hasText(partner.signatoryName)) missing.push(`${prefix} POA holder`);
  if (!hasText(partner.signatoryDesignation)) missing.push(`${prefix} signatory designation`);
  const primaryBoardMember = partner.boardMembers[0];
  if (!primaryBoardMember || !hasText(primaryBoardMember.name)) {
    missing.push(`${prefix} board member name`);
  }
  if (!primaryBoardMember || !hasText(primaryBoardMember.designation)) {
    missing.push(`${prefix} board member designation`);
  }
  return missing;
}

export function isBidReady(data: BidSubmissionData) {
  if (!data.declarationAccepted) return false;
  if (data.bidPriceMode === "amount" && !hasText(data.bidPrice)) return false;

  const commonRequired = [data.procuringEntity, data.contractName, data.ifbNo];
  if (commonRequired.some((value) => !hasText(value))) return false;

  if (data.mode === "jv") {
    if (
      !hasText(data.jvName) ||
      !hasText(data.jvAddress) ||
      !hasText(data.jvRepresentativeName)
    ) {
      return false;
    }
    if (
      !Array.isArray(data.partners) ||
      data.partners.length < 2 ||
      data.partners.length > MAX_JV_PARTNERS
    ) {
      return false;
    }
    return data.partners.every(
      (partner, index) => missingPartnerFields(partner, index).length === 0,
    );
  }

  if (coreBidFields.some((field) => !hasText(String(data[field])))) {
    return false;
  }
  const primaryBoardMember = data.boardMembers[0];
  if (
    !primaryBoardMember ||
    !hasText(primaryBoardMember.name) ||
    !hasText(primaryBoardMember.designation)
  ) {
    return false;
  }
  return true;
}

export function missingBidFields(data: BidSubmissionData) {
  const labels: Partial<Record<keyof BidSubmissionData, string>> = {
    procuringEntity: "Procuring entity",
    contractName: "Contract name",
    ifbNo: "IFB number",
    bidderName: "Bidder name",
    bidderAddress: "Bidder address",
    signatoryName: "POA holder",
    signatoryDesignation: "Signatory designation",
  };

  const missing: string[] = [];
  for (const field of ["procuringEntity", "contractName", "ifbNo"] as const) {
    if (!hasText(data[field])) missing.push(labels[field] ?? field);
  }

  if (data.mode === "jv") {
    if (!hasText(data.jvName)) missing.push("JV name");
    if (!hasText(data.jvAddress)) missing.push("JV address");
    if (!hasText(data.jvRepresentativeName)) missing.push("JV authorized representative");
    if (data.partners.length < 2) missing.push("At least 2 JV partners");
    if (data.partners.length > MAX_JV_PARTNERS) missing.push("Maximum 3 JV partners");
    data.partners.forEach((partner, index) => {
      missing.push(...missingPartnerFields(partner, index));
    });
  } else {
    for (const field of coreBidFields) {
      if (!hasText(String(data[field]))) missing.push(labels[field] ?? String(field));
    }
    const primaryBoardMember = data.boardMembers[0];
    if (!primaryBoardMember || !hasText(primaryBoardMember.name)) {
      missing.push("Board member name");
    }
    if (!primaryBoardMember || !hasText(primaryBoardMember.designation)) {
      missing.push("Board member designation");
    }
  }

  if (data.bidPriceMode === "amount" && !hasText(data.bidPrice)) {
    missing.push("Bid price");
  }

  if (data.mode === "single") {
    if (data.runningContractsStatus === "listed") {
      data.runningContracts.forEach((row, index) => {
        if (!hasText(row.contractId) && !hasText(row.officeName)) {
          missing.push(`Running contract ${index + 1}`);
        }
      });
    }
  } else {
    data.partners.forEach((partner, index) => {
      if (partner.runningContractsStatus === "listed") {
        partner.runningContracts.forEach((row, rowIndex) => {
          if (!hasText(row.contractId) && !hasText(row.officeName)) {
            missing.push(`Partner ${index + 1} running contract ${rowIndex + 1}`);
          }
        });
      }
    });
  }

  if (!data.declarationAccepted) {
    missing.push("Declaration confirmation");
  }

  return Array.from(new Set(missing));
}

const ones = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const tens = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigits(value: number): string {
  if (value < 20) return ones[value];
  const ten = Math.floor(value / 10);
  const one = value % 10;
  return `${tens[ten]}${one ? ` ${ones[one]}` : ""}`;
}

function threeDigits(value: number): string {
  const hundred = Math.floor(value / 100);
  const rest = value % 100;
  const parts: string[] = [];
  if (hundred) parts.push(`${ones[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));
  return parts.join(" ");
}

export function nprAmountInWords(value: string): string {
  const normalized = value.replace(/,/g, "").trim();
  if (!normalized) return "";

  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0) return "";

  const rupees = Math.floor(amount);
  const paisa = Math.round((amount - rupees) * 100);

  if (rupees === 0 && paisa === 0) return "Zero Rupees Only";

  const parts: string[] = [];
  let remaining = rupees;

  const crore = Math.floor(remaining / 10000000);
  remaining %= 10000000;
  if (crore) parts.push(`${threeDigits(crore)} Crore`);

  const lakh = Math.floor(remaining / 100000);
  remaining %= 100000;
  if (lakh) parts.push(`${threeDigits(lakh)} Lakh`);

  const thousand = Math.floor(remaining / 1000);
  remaining %= 1000;
  if (thousand) parts.push(`${threeDigits(thousand)} Thousand`);

  if (remaining) parts.push(threeDigits(remaining));

  const rupeeText = `${parts.join(" ")} Rupees`;
  const paisaText = paisa ? ` and ${twoDigits(paisa)} Paisa` : "";

  return `${rupeeText}${paisaText} Only`;
}

export function formatBidDate(value: string) {
  if (!value) return "-";
  const [year, month, day] = value.split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthName = months[Number(month) - 1];
  if (!year || !monthName || !day) return value;
  return `${day} ${monthName} ${year}`;
}

export function formatLongBidDate(value: string) {
  if (!value) return "-";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatShortUsDate(value: string) {
  if (!value) return "-";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
  });
}

export function formatLongUsDate(value: string) {
  if (!value) return "-";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatWitnessDate(value: string) {
  if (!value) return "-";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatNprAmount(value: string) {
  const amount = Number(value.replace(/,/g, "").trim());
  if (!Number.isFinite(amount)) return "-";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function bidPriceDisplay(data: BidSubmissionData) {
  if (data.bidPriceMode === "boq") {
    return "As per Bill of Quantities (BOQ)";
  }
  return `NPR ${formatNprAmount(data.bidPrice)}`;
}

export function bidPriceWordsValue(data: BidSubmissionData) {
  if (data.bidPriceMode === "boq") return "";
  return data.bidPriceWords.trim() || nprAmountInWords(data.bidPrice);
}

export function bidValidityDisplay() {
  return "as specified in ITB 15.1";
}

export function litigationYears() {
  const current = new Date().getFullYear();
  return Array.from({ length: 5 }, (_, index) => String(current - index));
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}
