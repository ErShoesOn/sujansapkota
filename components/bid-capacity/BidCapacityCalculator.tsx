"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { Download, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/utils";
import {
  createBidCapacityPdfView,
  type BidCapacityPdfView,
} from "@/lib/downloadBidCapacityPdf";
import {
  calculateBidCapacity,
  defaultBidCapacityInput,
  defaultContractor,
  defaultOngoingContractRow,
  formatMillions,
  PRICE_ADJUSTMENT_FACTORS,
  type BidCapacityContractor,
  type BidCapacityInput,
  type OngoingContractRow,
  type TurnoverRow,
} from "@/lib/bidCapacity";

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20";

const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted";

export function BidCapacityCalculator() {
  const [input, setInput] = useState<BidCapacityInput>(defaultBidCapacityInput());
  const [viewingPdf, setViewingPdf] = useState(false);
  const [pdfView, setPdfView] = useState<BidCapacityPdfView | null>(null);
  const [pdfError, setPdfError] = useState("");
  const pdfTriggerRef = useRef<HTMLButtonElement>(null);
  const closePdfButtonRef = useRef<HTMLButtonElement>(null);

  const result = useMemo(() => calculateBidCapacity(input), [input]);

  useEffect(() => {
    if (!pdfView) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [pdfView]);

  useEffect(() => {
    return () => {
      if (pdfView) URL.revokeObjectURL(pdfView.url);
    };
  }, [pdfView]);

  useEffect(() => {
    if (!pdfView) {
      pdfTriggerRef.current?.focus();
      return;
    }
    closePdfButtonRef.current?.focus();
  }, [pdfView]);

  async function handleViewPdf(event: ReactMouseEvent<HTMLButtonElement>) {
    pdfTriggerRef.current = event.currentTarget;
    setViewingPdf(true);
    setPdfError("");
    try {
      if (pdfView) URL.revokeObjectURL(pdfView.url);
      const view = await createBidCapacityPdfView(input);
      setPdfView(view);
    } catch (error) {
      console.error("Failed to prepare PDF", error);
      setPdfError("Could not open the PDF preview. Please try again.");
    } finally {
      setViewingPdf(false);
    }
  }

  function update<K extends keyof BidCapacityInput>(key: K, value: BidCapacityInput[K]) {
    setInput((prev) => ({ ...prev, [key]: value }));
  }

  function setBidderType(type: "single" | "jv") {
    setInput((prev) => {
      const contractors =
        type === "single"
          ? [prev.contractors[0] ?? defaultContractor("")]
          : prev.contractors.length >= 2
            ? prev.contractors.slice(0, 3)
            : [...prev.contractors, defaultContractor("Partner 2")].slice(0, 3);
      return { ...prev, bidderType: type, contractors };
    });
  }

  function updateContractor(id: string, patch: Partial<BidCapacityContractor>) {
    setInput((prev) => ({
      ...prev,
      contractors: prev.contractors.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }

  function addContractor() {
    setInput((prev) => {
      if (prev.contractors.length >= 3) return prev;
      return {
        ...prev,
        bidderType: "jv",
        contractors: [...prev.contractors, defaultContractor(`Partner ${prev.contractors.length + 1}`)],
      };
    });
  }

  function removeContractor(id: string) {
    setInput((prev) => {
      if (prev.contractors.length <= 1) return prev;
      const contractors = prev.contractors.filter((c) => c.id !== id);
      return { ...prev, contractors, bidderType: contractors.length === 1 ? "single" : prev.bidderType };
    });
  }

  function updateTurnover(contractorId: string, rowId: string, patch: Partial<TurnoverRow>) {
    setInput((prev) => ({
      ...prev,
      contractors: prev.contractors.map((c) =>
        c.id === contractorId
          ? {
              ...c,
              turnovers: c.turnovers.map((t) => {
                if (t.id !== rowId) return t;
                const next = { ...t, ...patch };
                if (patch.fiscalYear !== undefined) {
                  const key = patch.fiscalYear.trim();
                  const known = PRICE_ADJUSTMENT_FACTORS[key];
                  if (known) next.factor = known;
                }
                return next;
              }),
            }
          : c,
      ),
    }));
  }

  function addTurnover(contractorId: string) {
    setInput((prev) => ({
      ...prev,
      contractors: prev.contractors.map((c) =>
        c.id === contractorId
          ? { ...c, turnovers: [...c.turnovers, { id: `fy-${Math.random().toString(36).slice(2, 8)}`, fiscalYear: "", turnover: "", factor: "1" }] }
          : c,
      ),
    }));
  }

  function removeTurnover(contractorId: string, rowId: string) {
    setInput((prev) => ({
      ...prev,
      contractors: prev.contractors.map((c) =>
        c.id === contractorId ? { ...c, turnovers: c.turnovers.filter((t) => t.id !== rowId) } : c,
      ),
    }));
  }

  function updateOngoing(contractorId: string, rowId: string, patch: Partial<OngoingContractRow>) {
    setInput((prev) => ({
      ...prev,
      contractors: prev.contractors.map((c) =>
        c.id === contractorId
          ? {
              ...c,
              ongoingContracts: c.ongoingContracts.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
            }
          : c,
      ),
    }));
  }

  function addOngoing(contractorId: string) {
    setInput((prev) => ({
      ...prev,
      contractors: prev.contractors.map((c) =>
        c.id === contractorId ? { ...c, ongoingContracts: [...c.ongoingContracts, defaultOngoingContractRow()] } : c,
      ),
    }));
  }

  function removeOngoing(contractorId: string, rowId: string) {
    setInput((prev) => ({
      ...prev,
      contractors: prev.contractors.map((c) =>
        c.id === contractorId
          ? { ...c, ongoingContracts: c.ongoingContracts.filter((r) => r.id !== rowId) }
          : c,
      ),
    }));
  }

  function reset() {
    setInput(defaultBidCapacityInput());
  }

  function loadSample() {
    setInput({
      contractId: "IDONUWAKOT/W/NCB/1/2083-84",
      nameOfWork: "Upgrading of Ranipauwa Chaturale Dhandfedi Gangate Road, Nuwakot",
      requiredCapacity: "43.54",
      bidderType: "single",
      invitationYear: "2083",
      invitationMonth: "8",
      invitationDay: "3",
      contractors: [
        {
          ...defaultContractor("TRAILOKYA BUILDERS & CONSULTANTS PVT. LTD."),
          pan: "609553165",
          yearOfEstablishment: "2076",
          turnovers: [
            { id: "s1", fiscalYear: "2081/82", turnover: "43.611888", factor: "1.0425314515614024" },
            { id: "s2", fiscalYear: "2080/81", turnover: "40.218281", factor: "1.0826314742356922" },
            { id: "s3", fiscalYear: "2079/80", turnover: "45.585453", factor: "1.125008614154779" },
            { id: "s4", fiscalYear: "2078/79", turnover: "24.337083", factor: "1.2202870384212887" },
            { id: "s5", fiscalYear: "2077/78", turnover: "4.986081", factor: "1.3363621480026195" },
          ],
          ongoingContracts: [
            {
              id: "so1",
              contractId: "GOMUN/NCB/W/082-83/08",
              nameOfWork: "Road Upgradation Works from BanGaun to Bhimdev Adharbhut School",
              sharePercent: "100",
              contractAmount: "16.721",
              contractYear: "2082",
              contractMonth: "12",
              durationMonths: "10",
              outstandingWorks: "10",
            },
            {
              id: "so2",
              contractId: "MTM/NCB/Works/07/082/083",
              nameOfWork: "Construction of Sampada Marga from Ward No. 3 to Ward No. 9",
              sharePercent: "40",
              contractAmount: "33.258",
              contractYear: "2082",
              contractMonth: "12",
              durationMonths: "10",
              outstandingWorks: "25",
            },
          ],
        },
      ],
    });
  }

  return (
    <>
      <Container>
        <div className="grid gap-6 lg:grid-cols-[1fr_0.36fr] lg:items-start">
        <div className="space-y-6">
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-ink">Bid capacity calculator</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Based on the common Nepal bid-capacity form: <span className="font-semibold text-ink">Bid Capacity = (5 × A) − B</span>.
                  A is the average annual construction turnover from the best 3 years of the last 10 entered fiscal years (adjusted by price adjustment factors), and B is the annual value of existing commitments.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={loadSample} className="rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold-500">
                  Load sample
                </button>
                <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold-500">
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass}>Name of work</label>
                <input className={inputClass} value={input.nameOfWork} onChange={(e) => update("nameOfWork", e.target.value)} placeholder="Project / contract name" />
              </div>
              <div>
                <label className={labelClass}>Contract ID / IFB No.</label>
                <input className={inputClass} value={input.contractId} onChange={(e) => update("contractId", e.target.value)} placeholder="Contract identification" />
              </div>
              <div>
                <label className={labelClass}>Required bid capacity (NPR Millions)</label>
                <input className={inputClass} value={input.requiredCapacity} onChange={(e) => update("requiredCapacity", e.target.value)} placeholder="e.g. 43.54" inputMode="decimal" />
              </div>
              <div>
                <label className={labelClass}>Bid invitation date (BS)</label>
                <div className="grid grid-cols-3 gap-2">
                  <input className={inputClass} value={input.invitationYear} onChange={(e) => update("invitationYear", e.target.value)} placeholder="Year" inputMode="numeric" />
                  <input className={inputClass} value={input.invitationMonth} onChange={(e) => update("invitationMonth", e.target.value)} placeholder="Month" inputMode="numeric" />
                  <input className={inputClass} value={input.invitationDay} onChange={(e) => update("invitationDay", e.target.value)} placeholder="Day" inputMode="numeric" />
                </div>
              </div>
              <div>
                <label className={labelClass}>Bidder type</label>
                <div className="flex gap-2">
                  {(["single", "jv"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setBidderType(type)}
                      className={cn(
                        "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                        input.bidderType === type ? "bg-navy-900 text-white" : "border border-line bg-cream text-ink hover:border-gold-500",
                      )}
                    >
                      {type === "single" ? "Single entity" : "JV"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {input.contractors.map((contractor, index) => {
            const cResult = result.contractors.find((r) => r.id === contractor.id);
            return (
              <div key={contractor.id} className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {input.bidderType === "jv" ? `Partner ${index + 1}` : "Contractor details"}
                    </p>
                    <p className="mt-1 text-xs text-muted">Enter turnover (A) and ongoing commitments (B) for this contractor.</p>
                  </div>
                  {input.bidderType === "jv" && input.contractors.length > 1 && (
                    <button type="button" onClick={() => removeContractor(contractor.id)} className="text-xs font-semibold text-muted hover:text-ink">
                      Remove partner
                    </button>
                  )}
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-1">
                    <label className={labelClass}>Contractor name</label>
                    <input className={inputClass} value={contractor.name} onChange={(e) => updateContractor(contractor.id, { name: e.target.value })} placeholder="Company name" />
                  </div>
                  <div>
                    <label className={labelClass}>PAN</label>
                    <input className={inputClass} value={contractor.pan} onChange={(e) => updateContractor(contractor.id, { pan: e.target.value })} placeholder="PAN/VAT" />
                  </div>
                  <div>
                    <label className={labelClass}>Year of establishment</label>
                    <input className={inputClass} value={contractor.yearOfEstablishment} onChange={(e) => updateContractor(contractor.id, { yearOfEstablishment: e.target.value })} placeholder="e.g. 2076" />
                  </div>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">Annual construction turnover (A)</p>
                      <p className="mt-1 text-xs text-muted">Enter annual turnover in NPR Millions for the last 10 fiscal years. A uses the average of the best 3 adjusted years.</p>
                    </div>
                    <button type="button" onClick={() => addTurnover(contractor.id)} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold-500">
                      <Plus className="h-3.5 w-3.5" /> Add year
                    </button>
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-line text-left text-xs uppercase tracking-[0.08em] text-muted">
                          <th className="py-2 pr-3">Fiscal year</th>
                          <th className="py-2 pr-3">Turnover (Millions)</th>
                          <th className="py-2 pr-3">Price adjustment factor</th>
                          <th className="py-2 pr-3">Adjusted (Millions)</th>
                          <th className="py-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {contractor.turnovers.map((t) => {
                          const turnover = Number(t.turnover.replace(/,/g, ""));
                          const factor = Number(t.factor.replace(/,/g, ""));
                          const adjusted = Number.isFinite(turnover) && t.turnover.trim() ? turnover * (Number.isFinite(factor) && t.factor.trim() ? factor : 1) : null;
                          return (
                            <tr key={t.id} className="border-b border-line/60 align-middle">
                              <td className="py-2 pr-3"><input className={inputClass} value={t.fiscalYear} onChange={(e) => updateTurnover(contractor.id, t.id, { fiscalYear: e.target.value })} placeholder="2081/82" /></td>
                              <td className="py-2 pr-3"><input className={inputClass} value={t.turnover} onChange={(e) => updateTurnover(contractor.id, t.id, { turnover: e.target.value })} placeholder="0.00" inputMode="decimal" /></td>
                              <td className="py-2 pr-3"><input className={inputClass} value={t.factor} onChange={(e) => updateTurnover(contractor.id, t.id, { factor: e.target.value })} placeholder="1.00" inputMode="decimal" /></td>
                              <td className="py-2 pr-3 text-charcoal">{adjusted !== null ? formatMillions(adjusted) : "-"}</td>
                              <td className="py-2">
                                <button type="button" onClick={() => removeTurnover(contractor.id, t.id)} className="rounded-md p-2 text-muted hover:bg-cream hover:text-ink" aria-label="Remove year">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3 rounded-xl bg-cream px-4 py-3 text-sm">
                    <span className="text-muted">A (average of best 3 of last 10 entered): </span>
                    <span className="font-semibold text-ink">{formatMillions(cResult?.a ?? null)} Millions</span>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">Existing commitments / ongoing works (B)</p>
                      <p className="mt-1 text-xs text-muted">Outstanding works in NPR Millions (excluding VAT). B = 12 × total monthly cash flow.</p>
                    </div>
                    <button type="button" onClick={() => addOngoing(contractor.id)} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-gold-500">
                      <Plus className="h-3.5 w-3.5" /> Add contract
                    </button>
                  </div>
                  <div className="mt-3 space-y-3">
                    {contractor.ongoingContracts.map((oc, ocIndex) => {
                      const ocResult = cResult?.ongoing.find((o) => o.id === oc.id);
                      return (
                        <div key={oc.id} className="rounded-xl border border-line bg-cream/40 p-4">
                          <div className="mb-3 flex items-center justify-between gap-3">
                            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Contract {ocIndex + 1}</p>
                            <button type="button" onClick={() => removeOngoing(contractor.id, oc.id)} className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-ink" aria-label="Remove contract">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                              <label className={labelClass}>Contract ID</label>
                              <input className={inputClass} value={oc.contractId} onChange={(e) => updateOngoing(contractor.id, oc.id, { contractId: e.target.value })} />
                            </div>
                            <div className="sm:col-span-2 lg:col-span-3">
                              <label className={labelClass}>Name of work</label>
                              <input className={inputClass} value={oc.nameOfWork} onChange={(e) => updateOngoing(contractor.id, oc.id, { nameOfWork: e.target.value })} />
                            </div>
                            <div>
                              <label className={labelClass}>Share % (a)</label>
                              <input className={inputClass} value={oc.sharePercent} onChange={(e) => updateOngoing(contractor.id, oc.id, { sharePercent: e.target.value })} inputMode="decimal" />
                            </div>
                            <div>
                              <label className={labelClass}>Contract amount excl. VAT (Millions) (b)</label>
                              <input className={inputClass} value={oc.contractAmount} onChange={(e) => updateOngoing(contractor.id, oc.id, { contractAmount: e.target.value })} inputMode="decimal" />
                            </div>
                            <div>
                              <label className={labelClass}>Contract date (BS year / month)</label>
                              <div className="grid grid-cols-2 gap-2">
                                <input className={inputClass} value={oc.contractYear} onChange={(e) => updateOngoing(contractor.id, oc.id, { contractYear: e.target.value })} placeholder="Year" inputMode="numeric" />
                                <input className={inputClass} value={oc.contractMonth} onChange={(e) => updateOngoing(contractor.id, oc.id, { contractMonth: e.target.value })} placeholder="Month" inputMode="numeric" />
                              </div>
                            </div>
                            <div>
                              <label className={labelClass}>Duration (months) (d)</label>
                              <input className={inputClass} value={oc.durationMonths} onChange={(e) => updateOngoing(contractor.id, oc.id, { durationMonths: e.target.value })} inputMode="numeric" />
                            </div>
                            <div>
                              <label className={labelClass}>Outstanding works (Millions) (e)</label>
                              <input className={inputClass} value={oc.outstandingWorks} onChange={(e) => updateOngoing(contractor.id, oc.id, { outstandingWorks: e.target.value })} inputMode="decimal" />
                            </div>
                            <div>
                              <label className={labelClass}>Months to complete (f)</label>
                              <div className={cn(inputClass, "bg-cream text-charcoal")}>{ocResult?.monthsToComplete ?? "-"}</div>
                            </div>
                            <div>
                              <label className={labelClass}>Monthly cash flow (g)</label>
                              <div className={cn(inputClass, "bg-cream text-charcoal")}>{formatMillions(ocResult?.monthlyCashFlow ?? null)}</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-cream px-4 py-3 text-sm">
                      <span className="text-muted">Total monthly cash flow: </span>
                      <span className="font-semibold text-ink">{formatMillions(cResult?.totalMonthlyCashFlow ?? null)} Millions</span>
                    </div>
                    <div className="rounded-xl bg-cream px-4 py-3 text-sm">
                      <span className="text-muted">B (annual commitments): </span>
                      <span className="font-semibold text-ink">{formatMillions(cResult?.b ?? null)} Millions</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {input.bidderType === "jv" && input.contractors.length < 3 && (
            <button type="button" onClick={addContractor} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-surface px-4 py-3 text-sm font-semibold text-ink hover:border-gold-500">
              <Plus className="h-4 w-4" /> Add JV partner
            </button>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-ink">Result</p>
              <button
                type="button"
                onClick={handleViewPdf}
                disabled={viewingPdf}
                aria-busy={viewingPdf}
                className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
              >
                {viewingPdf ? "Preparing PDF..." : "View PDF"}
              </button>
            </div>
            {pdfError && <p className="mt-3 text-xs text-red-700">{pdfError}</p>}
            <div className="mt-4 space-y-3 text-sm">
              {result.contractors.map((c, i) => (
                <div key={c.id} className="rounded-xl bg-cream px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                    {input.bidderType === "jv" ? `Partner ${i + 1}` : "Contractor"}
                  </p>
                  <p className="mt-1 text-charcoal">A = <span className="font-semibold text-ink">{formatMillions(c.a)}</span> M</p>
                  <p className="text-charcoal">B = <span className="font-semibold text-ink">{formatMillions(c.b)}</span> M</p>
                  <p className="mt-1 text-charcoal">Bid capacity = <span className="font-semibold text-ink">{formatMillions(c.bidCapacity)}</span> M</p>
                </div>
              ))}
              {input.bidderType === "jv" && (
                <div className="rounded-xl border border-line px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Combined</p>
                  <p className="mt-1 text-lg font-bold text-ink">{formatMillions(result.totalBidCapacity)} <span className="text-sm font-semibold text-muted">Millions</span></p>
                </div>
              )}
              <div className="rounded-xl border border-line px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Required</p>
                <p className="mt-1 text-lg font-bold text-ink">{formatMillions(result.required)} <span className="text-sm font-semibold text-muted">Millions</span></p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <p className="text-sm font-semibold text-ink">Requirement check</p>
            <div className="mt-4 space-y-3">
              {result.checks.map((check) => (
                <div key={check.label} className="rounded-xl bg-cream px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-ink">{check.label}</p>
                    <span className={cn(
                      "rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide",
                      check.ok === null ? "bg-line text-muted" : check.ok ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700",
                    )}>
                      {check.ok === null ? "Pending" : check.ok ? "Satisfied" : "Not satisfied"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">{check.detail}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-muted">
              Check the specific tender/standard form rules before submission. This calculator follows the common bid-capacity form structure (A = average of best 3 of last 10 entered fiscal years, adjusted by price adjustment factors; B from ongoing commitments).
            </p>
          </div>
        </aside>
      </div>
    </Container>

      {pdfView && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8"
          role="presentation"
        >
          <div
            className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm"
            onClick={() => setPdfView(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bid-capacity-pdf-title"
            className="relative flex h-full max-h-[920px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface shadow-float"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
              <div>
                <h3
                  id="bid-capacity-pdf-title"
                  className="text-lg font-bold tracking-tight text-ink"
                >
                  Bid capacity PDF
                </h3>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  Preview the form below. Download it only if you need a copy.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={pdfView.url}
                  download={pdfView.filename}
                  className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-800"
                >
                  <Download aria-hidden="true" className="h-3.5 w-3.5" />
                  Download PDF
                </a>
                <button
                  ref={closePdfButtonRef}
                  type="button"
                  onClick={() => setPdfView(null)}
                  aria-label="Close PDF preview"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-gold-500 hover:text-ink"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe
              src={pdfView.url}
              title="Bid capacity PDF preview"
              className="min-h-0 w-full flex-1 border-0 bg-navy-950"
            />
          </div>
        </div>
      )}
    </>
  );
}
