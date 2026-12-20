"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Info,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import {
  BID_DRAFT_STORAGE_KEY,
  MAX_JV_PARTNERS,
  MAX_RUNNING_CONTRACTS,
  bidPriceDisplay,
  bidPriceWordsValue,
  bidValidityDisplay,
  buildJvName,
  createBoardMemberRow,
  createJVPartner,
  createLitigationRow,
  createRunningContractRow,
  emptyBidSubmission,
  formatNprAmount,
  isBidReady,
  jvPartnerRoleLabel,
  litigationYears,
  missingBidFields,
  normalizeBidSubmission,
  nprAmountInWords,
  todayIso,
  type BidSubmissionData,
  type BoardMemberRow,
  type JVPartner,
  type LitigationRow,
  type RunningContractRow,
} from "@/lib/bidSubmission";
import {
  createBidSubmissionPdfSections,
  type BidSubmissionPdfSection,
} from "@/lib/downloadBidSubmissionPdf";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

const labelClass =
  "mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-ink";

const steps = [
  { number: 1, label: "Tender details" },
  { number: 2, label: "Bidder & signatories" },
  { number: 3, label: "Price & declarations" },
];

const singlePackageItems = [
  "Letter of Bid",
  "Power of Attorney",
  "Declaration by the Bidder",
  "Form ELI-1: Bidder's Information",
  "Form ELI-3: Bidder's Running Contracts",
];

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
      {hint && (
        <span className="mt-1.5 block text-xs leading-relaxed text-muted">
          {hint}
        </span>
      )}
    </label>
  );
}

export function BidSubmissionBuilder() {
  const [data, setData] = useState<BidSubmissionData>(emptyBidSubmission);
  const [step, setStep] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [pdfSections, setPdfSections] = useState<BidSubmissionPdfSection[]>([]);
  const [activePdfKey, setActivePdfKey] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState("");
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let next = { ...emptyBidSubmission };

    try {
      const raw = window.localStorage.getItem(BID_DRAFT_STORAGE_KEY);
      if (raw) {
        next = normalizeBidSubmission(
          JSON.parse(raw) as Partial<BidSubmissionData>,
        );
      }
    } catch (error) {
      console.error("Could not load the saved bid draft", error);
    }

    if (!next.bidDate) {
      next = { ...next, bidDate: todayIso() };
    }

    setData(next);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(BID_DRAFT_STORAGE_KEY, JSON.stringify(data));
      setSaved(true);
      const timer = window.setTimeout(() => setSaved(false), 1800);
      return () => window.clearTimeout(timer);
    } catch (error) {
      console.error("Could not save the bid draft", error);
    }
  }, [data, loaded]);

  useEffect(() => {
    if (pdfSections.length === 0) return;

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setPdfSections([]);
        setActivePdfKey(null);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      pdfSections.forEach((section) => URL.revokeObjectURL(section.url));
      requestAnimationFrame(() => triggerRef.current?.focus());
    };
  }, [pdfSections]);

  function update<K extends keyof BidSubmissionData>(
    field: K,
    value: BidSubmissionData[K],
  ) {
    setData((current) => ({ ...current, [field]: value }));
  }

  function resetDraft() {
    if (!window.confirm("Clear the saved draft and start again?")) return;
    setData({ ...emptyBidSubmission, bidDate: todayIso() });
    setStep(1);
    setPdfError("");
    try {
      window.localStorage.removeItem(BID_DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }

  function setLitigationStatus(status: BidSubmissionData["litigationStatus"]) {
    setData((current) => ({
      ...current,
      litigationStatus: status,
      litigationRows:
        status === "pending" && current.litigationRows.length === 0
          ? [createLitigationRow(litigationYears()[0])]
          : current.litigationRows,
    }));
  }

  function addLitigationRow() {
    setData((current) => ({
      ...current,
      litigationStatus: "pending",
      litigationRows: [
        ...current.litigationRows,
        createLitigationRow(litigationYears()[0]),
      ],
    }));
  }

  function updateLitigationRow<K extends keyof LitigationRow>(
    id: string,
    field: K,
    value: LitigationRow[K],
  ) {
    setData((current) => ({
      ...current,
      litigationRows: current.litigationRows.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    }));
  }

  function removeLitigationRow(id: string) {
    setData((current) => ({
      ...current,
      litigationRows: current.litigationRows.filter((row) => row.id !== id),
    }));
  }

  function setRunningContractsStatus(
    status: BidSubmissionData["runningContractsStatus"],
  ) {
    setData((current) => ({
      ...current,
      runningContractsStatus: status,
      runningContracts:
        status === "listed" && current.runningContracts.length === 0
          ? [createRunningContractRow()]
          : current.runningContracts,
    }));
  }

  function addRunningContract() {
    setData((current) => ({
      ...current,
      runningContractsStatus: "listed",
      runningContracts:
        current.runningContracts.length >= MAX_RUNNING_CONTRACTS
          ? current.runningContracts
          : [...current.runningContracts, createRunningContractRow()],
    }));
  }

  function updateRunningContract<K extends keyof RunningContractRow>(
    id: string,
    field: K,
    value: RunningContractRow[K],
  ) {
    setData((current) => ({
      ...current,
      runningContracts: current.runningContracts.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    }));
  }

  function removeRunningContract(id: string) {
    setData((current) => ({
      ...current,
      runningContracts: current.runningContracts.filter((row) => row.id !== id),
    }));
  }

  function addBoardMember() {
    setData((current) => ({
      ...current,
      boardMembers: [...current.boardMembers, createBoardMemberRow()],
    }));
  }

  function updateBoardMember<K extends keyof BoardMemberRow>(
    id: string,
    field: K,
    value: BoardMemberRow[K],
  ) {
    setData((current) => ({
      ...current,
      boardMembers: current.boardMembers.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    }));
  }

  function removeBoardMember(id: string) {
    setData((current) => ({
      ...current,
      boardMembers:
        current.boardMembers.length > 1
          ? current.boardMembers.filter((row) => row.id !== id)
          : current.boardMembers,
    }));
  }

  function setMode(mode: BidSubmissionData["mode"]) {
    setData((current) => {
      if (mode === current.mode) return current;
      if (mode === "jv") {
        return {
          ...current,
          mode,
          jvRepresentativeName:
            current.jvRepresentativeName || current.contractorRepresentative || current.signatoryName,
          jvRepresentativeDesignation: "JV Representative",
          partners:
            current.partners.length >= 2
              ? current.partners.slice(0, MAX_JV_PARTNERS)
              : [createJVPartner("Partner 1"), createJVPartner("Partner 2")],
        };
      }
      return { ...current, mode };
    });
  }

  function addPartner() {
    setData((current) => ({
      ...current,
      partners:
        current.partners.length >= MAX_JV_PARTNERS
          ? current.partners
          : [...current.partners, createJVPartner(`Partner ${current.partners.length + 1}`)],
    }));
  }

  function removePartner(id: string) {
    setData((current) => {
      if (current.partners.length <= 2) return current;
      const partners = current.partners.filter((partner) => partner.id !== id);
      const next: BidSubmissionData = { ...current, partners };
      const prevAuto = buildJvName(current.partners);
      const nextAuto = buildJvName(partners);
      if (!current.jvName.trim() || current.jvName === prevAuto) next.jvName = nextAuto;
      if (current.jvRepresentativePartnerId === id) {
        next.jvRepresentativePartnerId = "";
        next.jvRepresentativeName = "";
        next.jvRepresentativePartnerCompany = "";
        next.contractorRepresentative = "";
      }
      if (!partners.some((p) => p.address === current.jvAddress)) {
        // keep manual address; no-op
      }
      return next;
    });
  }

  function updatePartner<K extends keyof JVPartner>(
    id: string,
    field: K,
    value: JVPartner[K],
  ) {
    setData((current) => {
      const partners = current.partners.map((partner) =>
        partner.id === id ? { ...partner, [field]: value } : partner,
      );
      const next: BidSubmissionData = { ...current, partners };

      // Auto-suggest JV name from short names when short name/company changes.
      if (field === "shortName" || field === "companyName") {
        const prevAuto = buildJvName(current.partners);
        const nextAuto = buildJvName(partners);
        if (!current.jvName.trim() || current.jvName === prevAuto) {
          next.jvName = nextAuto;
        }
      }

      // Keep selected JV representative in sync if that partner was edited.
      if (
        current.jvRepresentativePartnerId === id &&
        (field === "signatoryName" || field === "companyName")
      ) {
        const selected = partners.find((p) => p.id === id);
        if (selected) {
          next.jvRepresentativeName = selected.signatoryName;
          next.jvRepresentativePartnerCompany = selected.companyName;
          next.contractorRepresentative = selected.signatoryName;
        }
      }

      // If selected JV address belonged to this partner, keep it synced.
      if (field === "address" && current.jvAddress === (current.partners.find((p) => p.id === id)?.address ?? "")) {
        next.jvAddress = String(value ?? "");
      }

      return next;
    });
  }

  function addPartnerBoardMember(partnerId: string) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? { ...partner, boardMembers: [...partner.boardMembers, createBoardMemberRow()] }
          : partner,
      ),
    }));
  }

  function updatePartnerBoardMember(
    partnerId: string,
    boardId: string,
    field: keyof BoardMemberRow,
    value: string,
  ) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? {
              ...partner,
              boardMembers: partner.boardMembers.map((row) =>
                row.id === boardId ? { ...row, [field]: value } : row,
              ),
            }
          : partner,
      ),
    }));
  }

  function removePartnerBoardMember(partnerId: string, boardId: string) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? {
              ...partner,
              boardMembers:
                partner.boardMembers.length > 1
                  ? partner.boardMembers.filter((row) => row.id !== boardId)
                  : partner.boardMembers,
            }
          : partner,
      ),
    }));
  }

  function setPartnerLitigationStatus(partnerId: string, status: JVPartner["litigationStatus"]) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? {
              ...partner,
              litigationStatus: status,
              litigationRows:
                status === "pending" && partner.litigationRows.length === 0
                  ? [createLitigationRow(litigationYears()[0])]
                  : partner.litigationRows,
            }
          : partner,
      ),
    }));
  }

  function addPartnerLitigationRow(partnerId: string) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? {
              ...partner,
              litigationStatus: "pending",
              litigationRows: [...partner.litigationRows, createLitigationRow("")],
            }
          : partner,
      ),
    }));
  }

  function updatePartnerLitigationRow(
    partnerId: string,
    rowId: string,
    field: keyof LitigationRow,
    value: string,
  ) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? {
              ...partner,
              litigationRows: partner.litigationRows.map((row) =>
                row.id === rowId ? { ...row, [field]: value } : row,
              ),
            }
          : partner,
      ),
    }));
  }

  function removePartnerLitigationRow(partnerId: string, rowId: string) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? { ...partner, litigationRows: partner.litigationRows.filter((row) => row.id !== rowId) }
          : partner,
      ),
    }));
  }

  function setPartnerRunningStatus(partnerId: string, status: JVPartner["runningContractsStatus"]) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? {
              ...partner,
              runningContractsStatus: status,
              runningContracts:
                status === "listed" && partner.runningContracts.length === 0
                  ? [createRunningContractRow()]
                  : partner.runningContracts,
            }
          : partner,
      ),
    }));
  }

  function addPartnerRunningContract(partnerId: string) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? {
              ...partner,
              runningContractsStatus: "listed",
              runningContracts:
                partner.runningContracts.length >= MAX_RUNNING_CONTRACTS
                  ? partner.runningContracts
                  : [...partner.runningContracts, createRunningContractRow()],
            }
          : partner,
      ),
    }));
  }

  function updatePartnerRunningContract(
    partnerId: string,
    rowId: string,
    field: keyof RunningContractRow,
    value: string,
  ) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? {
              ...partner,
              runningContracts: partner.runningContracts.map((row) =>
                row.id === rowId ? { ...row, [field]: value } : row,
              ),
            }
          : partner,
      ),
    }));
  }

  function removePartnerRunningContract(partnerId: string, rowId: string) {
    setData((current) => ({
      ...current,
      partners: current.partners.map((partner) =>
        partner.id === partnerId
          ? { ...partner, runningContracts: partner.runningContracts.filter((row) => row.id !== rowId) }
          : partner,
      ),
    }));
  }

  async function generatePdf() {
    if (!isBidReady(data)) {
      setPdfError(`Please complete: ${missingBidFields(data).join(", ")}.`);
      return;
    }

    setGenerating(true);
    setPdfError("");

    try {
      const sections = await createBidSubmissionPdfSections(data);
      setPdfSections(sections);
      setActivePdfKey(sections[0]?.key ?? null);
    } catch (error) {
      console.error("Could not generate the bid package", error);
      setPdfError("Could not generate the PDF. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  const missing = missingBidFields(data);
  const amountWords = bidPriceWordsValue(data);
  const packageItems =
    data.mode === "jv"
      ? [
          "Letter of Bid",
          "JV Agreement and JV POA",
          "Lead Partner Document",
          "Sub Partner Document",
          ...(data.partners.length > 2 ? ["Third Partner Document"] : []),
          "ELI Forms",
        ]
      : singlePackageItems;

  return (
    <>
      <Container>
        <div className="grid gap-6 lg:grid-cols-[1fr_0.34fr] lg:items-start">
          <div>
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Bid Submission Document</p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-ink sm:text-2xl">
                    Single Stage Single Envelope (1S1E)
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted">
                  {saved ? (
                    <>
                      <Check
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-green-600"
                      />
                      Saved on this device
                    </>
                  ) : (
                    "Draft saves automatically"
                  )}
                </div>
              </div>

              <ol className="mt-6 grid gap-2 sm:grid-cols-3">
                {steps.map((item) => {
                  const active = step === item.number;
                  const complete = step > item.number;
                  return (
                    <li key={item.number}>
                      <button
                        type="button"
                        onClick={() => setStep(item.number)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors",
                          active
                            ? "border-gold-500 bg-gold-500/10 text-ink"
                            : complete
                              ? "border-green-200 bg-green-50 text-green-800"
                              : "border-line bg-cream text-muted hover:border-navy-600",
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px]",
                            active
                              ? "bg-gold-500 text-navy-950"
                              : complete
                                ? "bg-green-600 text-white"
                                : "bg-line text-muted",
                          )}
                        >
                          {complete ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            item.number
                          )}
                        </span>
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-7">
                {step === 1 && (
                  <div className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Procuring entity">
                        <input
                          type="text"
                          value={data.procuringEntity}
                          onChange={(event) =>
                            update("procuringEntity", event.target.value)
                          }
                          placeholder="e.g. Chandragiri Municipality"
                          className={inputClass}
                        />
                      </Field>
                      <Field label="IFB / tender number">
                        <input
                          type="text"
                          value={data.ifbNo}
                          onChange={(event) =>
                            update("ifbNo", event.target.value)
                          }
                          placeholder="e.g. CM/WORKS/NCB-3/2083/084"
                          className={inputClass}
                        />
                      </Field>
                    </div>

                    <Field label="Contract name">
                      <input
                        type="text"
                        value={data.contractName}
                        onChange={(event) =>
                          update("contractName", event.target.value)
                        }
                        placeholder="e.g. Upgrading of Tinthana Machhenarayan Road"
                        className={inputClass}
                      />
                    </Field>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        label="Bid date"
                        hint="The date printed on the forms."
                      >
                        <input
                          type="date"
                          value={data.bidDate}
                          onChange={(event) =>
                            update("bidDate", event.target.value)
                          }
                          className={inputClass}
                        />
                      </Field>
                    </div>


                    <div className="rounded-xl border border-line bg-cream p-4">
                      <p className="text-sm font-semibold text-ink">
                        Fixed method
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        This package is prepared for Single Stage Single
                        Envelope (1S1E) procurement. {data.mode === "jv" ? "JV mode generates Letter of Bid, JV Agreement, JV POA, and separate company forms for each partner." : "The document set follows the required forms in the bid submission document."}
                      </p>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5">
                    <Field label="Bid type">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setMode("single")}
                          className={cn(
                            "rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors",
                            data.mode === "single"
                              ? "border-gold-500 bg-gold-500/10 text-ink"
                              : "border-line bg-surface text-muted hover:border-gold-500/50",
                          )}
                        >
                          Single firm
                        </button>
                        <button
                          type="button"
                          onClick={() => setMode("jv")}
                          className={cn(
                            "rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors",
                            data.mode === "jv"
                              ? "border-gold-500 bg-gold-500/10 text-ink"
                              : "border-line bg-surface text-muted hover:border-gold-500/50",
                          )}
                        >
                          Joint Venture (JV)
                        </button>
                      </div>
                    </Field>
                    {data.mode !== "jv" ? (
                      <>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="Employer SSF No." hint="Mandatory for eligibility. Printed in Form ELI-1.">
                            <input type="text" value={data.bidderEmployerSsfNo} onChange={(event) => update("bidderEmployerSsfNo", event.target.value)} placeholder="SSF number" className={inputClass} />
                          </Field>
                          <Field label="Bidder / firm name">
                            <input type="text" value={data.bidderName} onChange={(event) => update("bidderName", event.target.value)} placeholder="e.g. ABC Construction Pvt. Ltd." className={inputClass} />
                          </Field>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="Registration number">
                            <input type="text" value={data.registrationNo} onChange={(event) => update("registrationNo", event.target.value)} placeholder="Company registration no." className={inputClass} />
                          </Field>
                          <Field label="Address">
                            <input type="text" value={data.bidderAddress} onChange={(event) => update("bidderAddress", event.target.value)} placeholder="Company address" className={inputClass} />
                          </Field>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="PAN/VAT number">
                            <input type="text" value={data.panNo} onChange={(event) => update("panNo", event.target.value)} placeholder="PAN/VAT number" className={inputClass} />
                          </Field>
                          <Field label="Phone">
                            <input type="text" value={data.bidderPhone} onChange={(event) => update("bidderPhone", event.target.value)} placeholder="+977 ..." className={inputClass} />
                          </Field>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="Email">
                            <input type="email" value={data.bidderEmail} onChange={(event) => update("bidderEmail", event.target.value)} placeholder="company@email.com" className={inputClass} />
                          </Field>
                          <Field label="Country of constitution" hint="Used in Form ELI-1.">
                            <input type="text" value={data.bidderCountry} onChange={(event) => update("bidderCountry", event.target.value)} placeholder="Nepal" className={inputClass} />
                          </Field>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="Year of constitution" hint="Used in Form ELI-1.">
                            <input type="text" value={data.bidderConstitutionYear} onChange={(event) => update("bidderConstitutionYear", event.target.value)} placeholder="e.g. 2019" className={inputClass} />
                          </Field>
                          <Field label="Fax (optional)" hint="Printed in the authorized representative block.">
                            <input type="text" value={data.bidderFax} onChange={(event) => update("bidderFax", event.target.value)} placeholder="Fax number" className={inputClass} />
                          </Field>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="POA holder" hint="Signs the Letter of Bid, Power of Attorney and Declaration.">
                            <input type="text" value={data.signatoryName} onChange={(event) => update("signatoryName", event.target.value)} placeholder="Full name" className={inputClass} />
                          </Field>
                          <Field label="Signatory designation">
                            <input type="text" value={data.signatoryDesignation} onChange={(event) => update("signatoryDesignation", event.target.value)} placeholder="e.g. Managing Director" className={inputClass} />
                          </Field>
                        </div>
                        <div className="rounded-xl border border-line bg-cream p-4">
                          <p className="text-sm font-semibold text-ink">Board members</p>
                          <p className="mt-1 text-xs leading-relaxed text-muted">The first board member is required and signs the Power of Attorney. Add more if required.</p>
                          <div className="mt-4 space-y-3">
                            {data.boardMembers.map((member, index) => (
                              <div key={member.id} className="rounded-lg border border-line bg-surface p-3">
                                <div className="mb-3 flex items-center justify-between gap-3">
                                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink">{index === 0 ? "Board member (required)" : `Board member ${index + 1}`}</p>
                                  {index > 0 && <button type="button" onClick={() => removeBoardMember(member.id)} className="text-xs font-semibold text-muted transition-colors hover:text-ink">Remove</button>}
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                  <Field label="Name"><input type="text" value={member.name} onChange={(event) => updateBoardMember(member.id, "name", event.target.value)} placeholder="Full name" className={inputClass} /></Field>
                                  <Field label="Designation"><input type="text" value={member.designation} onChange={(event) => updateBoardMember(member.id, "designation", event.target.value)} placeholder="e.g. Chairman / Director" className={inputClass} /></Field>
                                </div>
                              </div>
                            ))}
                          </div>
                          <button type="button" onClick={addBoardMember} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface px-3 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-gold-500"><Plus aria-hidden="true" className="h-4 w-4" />Add board member (optional)</button>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-line bg-cream p-4">
                          <p className="text-sm font-semibold text-ink">JV partners</p>
                          <p className="mt-1 text-xs leading-relaxed text-muted">Add each partner firm (maximum {MAX_JV_PARTNERS}). The tool generates one document per partner (POA + Declaration) and one combined ELI Forms PDF with ELI-1, ELI-2 and ELI-3.</p>
                        </div>
                        {data.partners.map((partner, index) => {
                          const role = jvPartnerRoleLabel(index);
                          return (
                          <div key={partner.id} className="rounded-xl border border-line bg-surface p-4">
                            <div className="mb-4 flex items-center justify-between gap-3">
                              <p className="text-sm font-semibold text-ink">{role}{partner.shortName ? ` (${partner.shortName})` : ""}</p>
                              {data.partners.length > 2 && <button type="button" onClick={() => removePartner(partner.id)} className="text-xs font-semibold text-muted transition-colors hover:text-ink">Remove partner</button>}
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                              <Field label="Employer SSF No." hint="Mandatory for eligibility. Used in ELI-1 and ELI-2."><input type="text" value={partner.employerSsfNo} onChange={(e) => updatePartner(partner.id, "employerSsfNo", e.target.value)} placeholder="SSF number" className={inputClass} /></Field>
                              <Field label="Company name"><input type="text" value={partner.companyName} onChange={(e) => updatePartner(partner.id, "companyName", e.target.value)} className={inputClass} /></Field>
                              <Field label="Short name" hint="Used in JV name."><input type="text" value={partner.shortName} onChange={(e) => updatePartner(partner.id, "shortName", e.target.value)} placeholder="e.g. Baral" className={inputClass} /></Field>
                              <Field label="Address"><input type="text" value={partner.address} onChange={(e) => updatePartner(partner.id, "address", e.target.value)} className={inputClass} /></Field>
                              <Field label="Participation %"><input type="text" value={partner.participationPercent} onChange={(e) => updatePartner(partner.id, "participationPercent", e.target.value)} placeholder="e.g. 51" className={inputClass} /></Field>
                              <Field label="Registration no."><input type="text" value={partner.registrationNo} onChange={(e) => updatePartner(partner.id, "registrationNo", e.target.value)} className={inputClass} /></Field>
                              <Field label="PAN/VAT"><input type="text" value={partner.panNo} onChange={(e) => updatePartner(partner.id, "panNo", e.target.value)} className={inputClass} /></Field>
                              <Field label="Country of constitution" hint="Used in ELI-1 and ELI-2."><input type="text" value={partner.country} onChange={(e) => updatePartner(partner.id, "country", e.target.value)} className={inputClass} /></Field>
                              <Field label="Year of constitution" hint="Used in ELI-1 and ELI-2."><input type="text" value={partner.constitutionYear} onChange={(e) => updatePartner(partner.id, "constitutionYear", e.target.value)} placeholder="e.g. 2019" className={inputClass} /></Field>
                              <Field label="Phone"><input type="text" value={partner.phone} onChange={(e) => updatePartner(partner.id, "phone", e.target.value)} className={inputClass} /></Field>
                              <Field label="Email"><input type="email" value={partner.email} onChange={(e) => updatePartner(partner.id, "email", e.target.value)} className={inputClass} /></Field>
                              <Field label="Fax (optional)" hint="Used in the ELI representative block."><input type="text" value={partner.fax} onChange={(e) => updatePartner(partner.id, "fax", e.target.value)} className={inputClass} /></Field>
                              <Field label="POA holder"><input type="text" value={partner.signatoryName} onChange={(e) => updatePartner(partner.id, "signatoryName", e.target.value)} className={inputClass} /></Field>
                              <Field label="Signatory designation"><input type="text" value={partner.signatoryDesignation} onChange={(e) => updatePartner(partner.id, "signatoryDesignation", e.target.value)} className={inputClass} /></Field>
                            </div>
                            <div className="mt-4 rounded-lg border border-line bg-cream p-3">
                              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink">Board members</p>
                              <div className="mt-3 space-y-3">
                                {partner.boardMembers.map((member, boardIndex) => (
                                  <div key={member.id} className="rounded-lg border border-line bg-surface p-3">
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                      <p className="text-xs font-semibold text-ink">{boardIndex === 0 ? "Board member (required)" : `Board member ${boardIndex + 1}`}</p>
                                      {boardIndex > 0 && <button type="button" onClick={() => removePartnerBoardMember(partner.id, member.id)} className="text-xs font-semibold text-muted transition-colors hover:text-ink">Remove</button>}
                                    </div>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                      <Field label="Name"><input type="text" value={member.name} onChange={(e) => updatePartnerBoardMember(partner.id, member.id, "name", e.target.value)} className={inputClass} /></Field>
                                      <Field label="Designation"><input type="text" value={member.designation} onChange={(e) => updatePartnerBoardMember(partner.id, member.id, "designation", e.target.value)} className={inputClass} /></Field>
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <button type="button" onClick={() => addPartnerBoardMember(partner.id)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-surface px-3 py-2 text-sm font-semibold text-ink transition-colors hover:border-gold-500"><Plus aria-hidden="true" className="h-4 w-4" />Add board member (optional)</button>
                            </div>
                          </div>
                          );
                        })}
                        <button
                          type="button"
                          onClick={addPartner}
                          disabled={data.partners.length >= MAX_JV_PARTNERS}
                          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-cream px-3 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line"
                        >
                          <Plus aria-hidden="true" className="h-4 w-4" />
                          {data.partners.length >= MAX_JV_PARTNERS ? "Maximum 3 JV partners added" : "Add JV partner"}
                        </button>

                        <div className="space-y-5 rounded-xl border border-line bg-cream p-4">
                          <div>
                            <p className="text-sm font-semibold text-ink">JV detail</p>
                            <p className="mt-1 text-xs leading-relaxed text-muted">
                              JV name is based on partner short names. JV address and authorized representative can be selected from partner details.
                            </p>
                          </div>
                          <div className="grid gap-5 sm:grid-cols-2">
                            <Field label="JV name" hint="Auto-suggested from partner short names.">
                              <input
                                type="text"
                                value={data.jvName}
                                onChange={(e) => update("jvName", e.target.value)}
                                placeholder={buildJvName(data.partners) || "e.g. BARAL-EKAKSHAR J/V"}
                                className={inputClass}
                              />
                              {buildJvName(data.partners) && data.jvName !== buildJvName(data.partners) && (
                                <button type="button" onClick={() => update("jvName", buildJvName(data.partners))} className="mt-2 text-xs font-semibold text-gold-700 underline underline-offset-2">
                                  Use {buildJvName(data.partners)}
                                </button>
                              )}
                            </Field>
                            <Field label="JV address" hint="Select a partner address or type manually.">
                              <select
                                value={data.partners.some((p) => p.address && p.address === data.jvAddress) ? data.jvAddress : ""}
                                onChange={(e) => update("jvAddress", e.target.value)}
                                className={inputClass}
                              >
                                <option value="">Select partner address</option>
                                {data.partners.map((partner, index) => (
                                  partner.address.trim() ? (
                                    <option key={partner.id} value={partner.address}>
                                      {jvPartnerRoleLabel(index)}: {partner.address}
                                    </option>
                                  ) : null
                                ))}
                              </select>
                              <input type="text" value={data.jvAddress} onChange={(e) => update("jvAddress", e.target.value)} placeholder="JV address" className={cn(inputClass, "mt-2")} />
                            </Field>
                            <Field label="JV phone" hint="Select a partner phone number or type manually.">
                              <select
                                value={data.partners.some((p) => p.phone && p.phone === data.jvPhone) ? data.jvPhone : ""}
                                onChange={(e) => update("jvPhone", e.target.value)}
                                className={inputClass}
                              >
                                <option value="">Select partner phone</option>
                                {data.partners.map((partner, index) => (
                                  partner.phone.trim() ? (
                                    <option key={partner.id} value={partner.phone}>
                                      {jvPartnerRoleLabel(index)}: {partner.phone}
                                    </option>
                                  ) : null
                                ))}
                              </select>
                              <input type="text" value={data.jvPhone} onChange={(e) => update("jvPhone", e.target.value)} placeholder="JV phone" className={cn(inputClass, "mt-2")} />
                            </Field>
                            <Field label="JV email" hint="Select a partner email address or type manually.">
                              <select
                                value={data.partners.some((p) => p.email && p.email === data.jvEmail) ? data.jvEmail : ""}
                                onChange={(e) => update("jvEmail", e.target.value)}
                                className={inputClass}
                              >
                                <option value="">Select partner email</option>
                                {data.partners.map((partner, index) => (
                                  partner.email.trim() ? (
                                    <option key={partner.id} value={partner.email}>
                                      {jvPartnerRoleLabel(index)}: {partner.email}
                                    </option>
                                  ) : null
                                ))}
                              </select>
                              <input type="email" value={data.jvEmail} onChange={(e) => update("jvEmail", e.target.value)} placeholder="JV email" className={cn(inputClass, "mt-2")} />
                            </Field>
                            <Field label="POA holder (JV)" hint="Select any one POA holder from the JV partners. Designation: JV Representative.">
                              <select
                                value={data.jvRepresentativePartnerId}
                                onChange={(e) => {
                                  const partner = data.partners.find((p) => p.id === e.target.value);
                                  if (!partner) {
                                    setData((current) => ({ ...current, jvRepresentativePartnerId: "", jvRepresentativeName: "", jvRepresentativePartnerCompany: "", contractorRepresentative: "" }));
                                    return;
                                  }
                                  setData((current) => ({
                                    ...current,
                                    jvRepresentativePartnerId: partner.id,
                                    jvRepresentativeName: partner.signatoryName,
                                    jvRepresentativePartnerCompany: partner.companyName,
                                    contractorRepresentative: partner.signatoryName,
                                    jvRepresentativeDesignation: "JV Representative",
                                  }));
                                }}
                                className={inputClass}
                              >
                                <option value="">Select representative</option>
                                {data.partners.map((partner, index) => {
                                  const name = partner.signatoryName.trim() || "(POA holder not set)";
                                  const company = partner.companyName.trim() || jvPartnerRoleLabel(index);
                                  return (
                                    <option key={partner.id} value={partner.id}>
                                      {name} — {company}
                                    </option>
                                  );
                                })}
                              </select>
                              {data.jvRepresentativeName && (
                                <p className="mt-2 text-xs text-muted">
                                  Selected: <span className="font-semibold text-ink">{data.jvRepresentativeName}</span> ({data.jvRepresentativePartnerCompany || "Partner company"})
                                </p>
                              )}
                            </Field>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        label="Bid price basis"
                        hint="Most works tenders use the priced BOQ, so the Letter of Bid can say 'As Per BOQ'."
                      >
                        <select
                          value={data.bidPriceMode}
                          onChange={(event) =>
                            update(
                              "bidPriceMode",
                              event.target
                                .value as BidSubmissionData["bidPriceMode"],
                            )
                          }
                          className={inputClass}
                        >
                          <option value="boq">As per BOQ</option>
                          <option value="amount">Specific amount</option>
                        </select>
                      </Field>
                      {data.bidPriceMode === "amount" && (
                        <Field label="Bid price (NPR)">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            inputMode="decimal"
                            value={data.bidPrice}
                            onChange={(event) =>
                              update("bidPrice", event.target.value)
                            }
                            placeholder="0"
                            className={inputClass}
                          />
                        </Field>
                      )}
                    </div>

                    {data.bidPriceMode === "amount" && (
                      <>
                        <div className="rounded-xl border border-line bg-cream p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                                Bid price
                              </p>
                              <p className="mt-1 text-lg font-bold text-ink">
                                NPR {formatNprAmount(data.bidPrice)}
                              </p>
                            </div>
                            <p className="max-w-md text-xs leading-relaxed text-muted">
                              {amountWords ||
                                "Amount in words will be generated automatically."}
                            </p>
                          </div>
                        </div>

                        <Field
                          label="Amount in words (optional)"
                          hint="Leave blank to generate from the bid price, or write the exact wording required by the tender."
                        >
                          <textarea
                            value={data.bidPriceWords}
                            onChange={(event) =>
                              update("bidPriceWords", event.target.value)
                            }
                            placeholder={
                              nprAmountInWords(data.bidPrice) ||
                              "Amount in words"
                            }
                            rows={2}
                            className={inputClass}
                          />
                        </Field>
                      </>
                    )}

                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        label="Discount offered (optional)"
                        hint="Use text if the discount is a percentage or a conditional offer."
                      >
                        <input
                          type="text"
                          value={data.discountOffer}
                          onChange={(event) =>
                            update("discountOffer", event.target.value)
                          }
                          placeholder="e.g. None, or 2% of the bid price"
                          className={inputClass}
                        />
                      </Field>
                      <Field label="Discount methodology (optional)">
                        <input
                          type="text"
                          value={data.discountMethodology}
                          onChange={(event) =>
                            update("discountMethodology", event.target.value)
                          }
                          placeholder="How the discount is applied"
                          className={inputClass}
                        />
                      </Field>
                    </div>

                    <div className="rounded-xl border border-line bg-surface p-4">
                      <label className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={data.bidSecurityRequired}
                          onChange={(event) =>
                            update(
                              "bidSecurityRequired",
                              event.target.checked,
                            )
                          }
                          className="mt-1 h-4 w-4 rounded border-line accent-gold-600"
                        />
                        <span>
                          <span className="block text-sm font-semibold text-ink">
                            Bid security is required
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-muted">
                            The actual bank guarantee or bid-securing
                            declaration must still be attached separately.
                          </span>
                        </span>
                      </label>

                      {data.bidSecurityRequired && (
                        <div className="mt-4 grid gap-4 sm:grid-cols-3">
                          <Field label="Bid security amount (NPR)">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              inputMode="decimal"
                              value={data.bidSecurityAmount}
                              onChange={(event) =>
                                update(
                                  "bidSecurityAmount",
                                  event.target.value,
                                )
                              }
                              placeholder="0"
                              className={inputClass}
                            />
                          </Field>
                          <Field label="Issuing bank">
                            <input
                              type="text"
                              value={data.bidSecurityBank}
                              onChange={(event) =>
                                update(
                                  "bidSecurityBank",
                                  event.target.value,
                                )
                              }
                              placeholder="Bank name"
                              className={inputClass}
                            />
                          </Field>
                          <Field label="Validity (days)">
                            <input
                              type="number"
                              min="1"
                              inputMode="numeric"
                              value={data.bidSecurityValidityDays}
                              onChange={(event) =>
                                update(
                                  "bidSecurityValidityDays",
                                  event.target.value,
                                )
                              }
                              placeholder="120"
                              className={inputClass}
                            />
                          </Field>
                        </div>
                      )}
                    </div>

                    {data.mode !== "jv" ? (
                      <>
                        <div className="rounded-xl border border-line bg-surface p-4">
                          <Field label="Running contracts" hint="Form ELI-3 lists contracts that are still running. Maximum 5.">
                            <select value={data.runningContractsStatus} onChange={(event) => setRunningContractsStatus(event.target.value as BidSubmissionData["runningContractsStatus"])} className={inputClass}>
                              <option value="none">No running contracts</option>
                              <option value="listed">List running contracts</option>
                            </select>
                          </Field>
                          {data.runningContractsStatus === "listed" && (
                            <div className="mt-4 space-y-3">
                              {data.runningContracts.map((row, index) => (
                                <div key={row.id} className="rounded-lg border border-line bg-cream p-3">
                                  <div className="mb-3 flex items-center justify-between gap-3">
                                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Contract {index + 1}</p>
                                    <button type="button" onClick={() => removeRunningContract(row.id)} className="text-xs font-semibold text-muted transition-colors hover:text-ink">Remove</button>
                                  </div>
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <Field label="Name of office"><input type="text" value={row.officeName} onChange={(e) => updateRunningContract(row.id, "officeName", e.target.value)} className={inputClass} /></Field>
                                    <Field label="Contract identification no."><input type="text" value={row.contractId} onChange={(e) => updateRunningContract(row.id, "contractId", e.target.value)} className={inputClass} /></Field>
                                    <Field label="Source of fund"><input type="text" value={row.sourceOfFund} onChange={(e) => updateRunningContract(row.id, "sourceOfFund", e.target.value)} className={inputClass} /></Field>
                                    <Field label="Date of issuance of Letter of Acceptance"><input type="text" value={row.acceptanceDate} onChange={(e) => updateRunningContract(row.id, "acceptanceDate", e.target.value)} placeholder="YYYY-MM-DD / BS date" className={inputClass} /></Field>
                                    <Field label="Date of issuance of Taking Over Certificate"><input type="text" value={row.takingOverDate} onChange={(e) => updateRunningContract(row.id, "takingOverDate", e.target.value)} placeholder="If applicable" className={inputClass} /></Field>
                                    <Field label="Status of contract"><input type="text" value={row.status} onChange={(e) => updateRunningContract(row.id, "status", e.target.value)} placeholder="Running" className={inputClass} /></Field>
                                  </div>
                                </div>
                              ))}
                              <button type="button" onClick={addRunningContract} disabled={data.runningContracts.length >= MAX_RUNNING_CONTRACTS} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line"><Plus aria-hidden="true" className="h-3.5 w-3.5" />{data.runningContracts.length >= MAX_RUNNING_CONTRACTS ? "Maximum 5 contracts added" : "Add contract"}</button>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-line bg-cream p-4">
                          <p className="text-sm font-semibold text-ink">Per-partner running contracts</p>
                          <p className="mt-1 text-xs leading-relaxed text-muted">ELI Forms are generated together: ELI-1, a single-page ELI-2 sheet listing all partners, and ELI-3 for each partner.</p>
                        </div>
                        {data.partners.map((partner, index) => (
                          <div key={partner.id} className="rounded-xl border border-line bg-surface p-4">
                            <p className="text-sm font-semibold text-ink">{jvPartnerRoleLabel(index)}: {partner.companyName || partner.shortName || jvPartnerRoleLabel(index)}</p>
                            <div className="mt-4 space-y-4">
                              <Field label="Running contracts" hint="Form ELI-3 lists contracts that are still running. Maximum 5.">
                                <select value={partner.runningContractsStatus} onChange={(e) => setPartnerRunningStatus(partner.id, e.target.value as JVPartner["runningContractsStatus"])} className={inputClass}>
                                  <option value="none">No running contracts</option>
                                  <option value="listed">List running contracts</option>
                                </select>
                              </Field>
                              {partner.runningContractsStatus === "listed" && (
                                <div className="space-y-3">
                                  {partner.runningContracts.map((row, rowIndex) => (
                                    <div key={row.id} className="rounded-lg border border-line bg-cream p-3">
                                      <div className="mb-2 flex items-center justify-between gap-3"><p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Contract {rowIndex + 1}</p><button type="button" onClick={() => removePartnerRunningContract(partner.id, row.id)} className="text-xs font-semibold text-muted transition-colors hover:text-ink">Remove</button></div>
                                      <div className="grid gap-3 sm:grid-cols-2">
                                        <Field label="Name of office"><input type="text" value={row.officeName} onChange={(e) => updatePartnerRunningContract(partner.id, row.id, "officeName", e.target.value)} className={inputClass} /></Field>
                                        <Field label="Contract identification no."><input type="text" value={row.contractId} onChange={(e) => updatePartnerRunningContract(partner.id, row.id, "contractId", e.target.value)} className={inputClass} /></Field>
                                        <Field label="Source of fund"><input type="text" value={row.sourceOfFund} onChange={(e) => updatePartnerRunningContract(partner.id, row.id, "sourceOfFund", e.target.value)} className={inputClass} /></Field>
                                        <Field label="Date of issuance of Letter of Acceptance"><input type="text" value={row.acceptanceDate} onChange={(e) => updatePartnerRunningContract(partner.id, row.id, "acceptanceDate", e.target.value)} placeholder="YYYY-MM-DD / BS date" className={inputClass} /></Field>
                                        <Field label="Date of issuance of Taking Over Certificate"><input type="text" value={row.takingOverDate} onChange={(e) => updatePartnerRunningContract(partner.id, row.id, "takingOverDate", e.target.value)} placeholder="If applicable" className={inputClass} /></Field>
                                        <Field label="Status of contract"><input type="text" value={row.status} onChange={(e) => updatePartnerRunningContract(partner.id, row.id, "status", e.target.value)} placeholder="Running" className={inputClass} /></Field>
                                      </div>
                                    </div>
                                  ))}
                                  <button type="button" onClick={() => addPartnerRunningContract(partner.id)} disabled={partner.runningContracts.length >= MAX_RUNNING_CONTRACTS} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-gold-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line"><Plus aria-hidden="true" className="h-3.5 w-3.5" />{partner.runningContracts.length >= MAX_RUNNING_CONTRACTS ? "Maximum 5 contracts added" : "Add contract"}</button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="rounded-xl border border-line bg-cream p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                        Summary
                      </p>
                      <p className="mt-2 text-sm text-charcoal/90">
                        Bid price: <strong>{bidPriceDisplay(data)}</strong>
                      </p>
                      <p className="mt-1 text-sm text-charcoal/90">
                        Bid validity: <strong>{bidValidityDisplay()}</strong>
                      </p>
                    </div>

                    <label className="flex items-start gap-3 rounded-xl border border-gold-500/40 bg-gold-500/5 p-4">
                      <input
                        type="checkbox"
                        checked={data.declarationAccepted}
                        onChange={(event) =>
                          update(
                            "declarationAccepted",
                            event.target.checked,
                          )
                        }
                        className="mt-1 h-4 w-4 rounded border-line accent-gold-600"
                      />
                      <span className="text-sm leading-relaxed text-charcoal/90">
                        I confirm that the information entered is accurate and
                        that I will verify the complete package against the
                        bidding document, its amendments, the priced BOQ and the
                        current e-GP requirements before submission.
                      </span>
                    </label>

                    {missing.length > 0 && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                        <p className="font-semibold">
                          Still needed before export:
                        </p>
                        <p className="mt-1">{missing.join(" · ")}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                <div className="flex items-center gap-2">
                  {step > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setStep((current) => Math.max(1, current - 1))
                      }
                      className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-navy-600"
                    >
                      <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                      Back
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetDraft}
                    className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:text-ink"
                  >
                    <RotateCcw aria-hidden="true" className="h-4 w-4" />
                    Reset
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setStep((current) => Math.min(3, current + 1))
                      }
                      className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
                    >
                      Next
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      ref={triggerRef}
                      type="button"
                      onClick={generatePdf}
                      disabled={generating}
                      aria-busy={generating}
                      className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-5 py-2.5 text-sm font-bold text-navy-950 shadow-soft transition-all hover:-translate-y-0.5 hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {generating ? (
                        <>
                          <Loader2
                            aria-hidden="true"
                            className="h-4 w-4 animate-spin"
                          />
                          Preparing PDF...
                        </>
                      ) : (
                        <>
                          <FileText
                            aria-hidden="true"
                            className="h-4 w-4"
                          />
                          Generate PDF package
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {pdfError && (
                <p
                  role="alert"
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {pdfError}
                </p>
              )}
            </div>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
              <p className="eyebrow">Package includes</p>
              <ul className="mt-4 space-y-2.5">
                {packageItems.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2 text-sm text-charcoal/85"
                  >
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-gold-600"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            <div className="flex items-start gap-3 rounded-xl border border-line bg-cream p-4">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 text-gold-600"
              />
              <p className="text-xs leading-relaxed text-charcoal/85">
                Your draft stays in this browser. Nothing is uploaded or stored
                on a server. The generated PDF is a draft and must be checked
                against the bidding document before submission.
              </p>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
              <Info
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 text-gold-600"
              />
              <p className="text-xs leading-relaxed text-muted">
                The priced BOQ, bid security instrument, registration and tax
                documents, and technical proposal are not generated here. Attach
                them separately as required by the tender.
              </p>
            </div>
          </aside>
        </div>
      </Container>

      {pdfSections.length > 0 && (() => {
        const active =
          pdfSections.find((s) => s.key === activePdfKey) ?? pdfSections[0];
        return (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-8"
          role="presentation"
        >
          <div
            className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm"
            onClick={() => { setPdfSections([]); setActivePdfKey(null); }}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bid-pdf-title"
            className="relative flex h-full max-h-[920px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface shadow-float"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
              <div>
                <h3
                  id="bid-pdf-title"
                  className="text-lg font-bold tracking-tight text-ink"
                >
                  Bid submission package
                </h3>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  Download each PDF separately. Select a section to preview it.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {active && (
                  <a
                    href={active.url}
                    download={active.filename}
                    className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                  >
                    <Download aria-hidden="true" className="h-3.5 w-3.5" />
                    Download PDF
                  </a>
                )}
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => { setPdfSections([]); setActivePdfKey(null); }}
                  aria-label="Close PDF preview"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-gold-500 hover:text-ink"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="border-b border-line bg-cream/60 px-5 py-4 sm:px-7">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Download PDFs</p>
              <div className="mt-3 grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3">
                {pdfSections.map((section, index) => {
                  const isActive = section.key === active?.key;
                  return (
                    <div
                      key={section.key}
                      className={`rounded-xl border px-3 py-3 ${isActive ? "border-gold-500 bg-surface" : "border-line bg-surface/70"}`}
                    >
                      <button
                        type="button"
                        onClick={() => setActivePdfKey(section.key)}
                        className="text-left"
                      >
                        <p className="text-sm font-semibold text-ink">{index + 1}. {section.label}</p>
                        <p className="mt-1 text-[11px] text-muted">{isActive ? "Previewing" : "Click to preview"}</p>
                      </button>
                      <a
                        href={section.url}
                        download={section.filename}
                        className="mt-3 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-gold-500"
                      >
                        <Download aria-hidden="true" className="h-3.5 w-3.5" />
                        Download
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>

            {active && (
              <iframe
                src={active.url}
                title={`${active.label} PDF`}
                className="min-h-0 w-full flex-1 border-0 bg-navy-950"
              />
            )}
          </div>
        </div>
        );
      })()}
    </>
  );
}
