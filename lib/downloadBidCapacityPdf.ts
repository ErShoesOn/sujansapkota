import {
  calculateBidCapacity,
  formatMillions,
  type BidCapacityInput,
} from "@/lib/bidCapacity";

type Rgb = [number, number, number];
const NAVY: Rgb = [10, 28, 51];
const GOLD: Rgb = [197, 154, 69];
const LIGHT: Rgb = [246, 247, 249];
const BORDER: Rgb = [220, 225, 231];
const MUTED: Rgb = [92, 103, 115];
const WHITE: Rgb = [255, 255, 255];

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = PAGE_HEIGHT - 14;

function clean(v: string | null | undefined) {
  return (v || "").replace(/—/g, "-").trim() || "-";
}

function safeFileName(value: string) {
  return (
    value.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 60) ||
    "bid-capacity"
  );
}

export type BidCapacityPdfView = {
  url: string;
  filename: string;
};

async function createBidCapacityPdfBlob(input: BidCapacityInput): Promise<Blob> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const result = calculateBidCapacity(input);
  const generatedAt = new Date().toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  let y = 16;

  const ensureSpace = (needed: number) => {
    if (y + needed > BOTTOM) {
      doc.addPage();
      y = 16;
    }
  };

  const title = (text: string, size = 11) => {
    ensureSpace(10);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(size);
    doc.setTextColor(...NAVY);
    doc.text(text, MARGIN, y);
    y += 6;
  };

  const labelValue = (label: string, value: string) => {
    ensureSpace(8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(label, MARGIN, y);
    doc.setTextColor(20, 20, 20);
    const lines = doc.splitTextToSize(value, CONTENT_WIDTH - 45);
    doc.text(lines, MARGIN + 45, y);
    y += Math.max(5, lines.length * 4.5);
  };

  // Header
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, PAGE_WIDTH, 28, "F");
  doc.setFillColor(...GOLD);
  doc.rect(0, 28, PAGE_WIDTH, 1.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...WHITE);
  doc.text("Bid Capacity Calculation", MARGIN, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(220, 228, 236);
  doc.text("Form FIN - 4 & FIN - 5 (Sample format)", MARGIN, 19);
  doc.text(`Generated: ${generatedAt}`, PAGE_WIDTH - MARGIN, 19, { align: "right" });

  y = 38;
  labelValue("Name of work:", clean(input.nameOfWork));
  labelValue("Contract ID:", clean(input.contractId));
  labelValue("Invitation date (BS):", `${clean(input.invitationYear)}/${clean(input.invitationMonth)}/${clean(input.invitationDay)}`);
  labelValue("Required bid capacity:", `${formatMillions(result.required)} Millions`);
  labelValue("Bidder type:", input.bidderType === "jv" ? "Joint Venture (JV)" : "Single Entity");
  y += 2;

  input.contractors.forEach((contractor, index) => {
    const cResult = result.contractors.find((r) => r.id === contractor.id);
    const partnerLabel = input.bidderType === "jv" ? ` (Partner ${index + 1})` : "";

    ensureSpace(20);
    title(`Form FIN - 4: Bid Capacity${partnerLabel}`, 11);
    labelValue("Name of Bidder:", clean(contractor.name));
    labelValue("PAN / Year of establishment:", `${clean(contractor.pan)} / ${clean(contractor.yearOfEstablishment)}`);

    const turnoverBody = contractor.turnovers.map((t) => {
      const turnover = Number(t.turnover.replace(/,/g, ""));
      const factor = Number(t.factor.replace(/,/g, ""));
      const adjusted =
        Number.isFinite(turnover) && t.turnover.trim()
          ? turnover * (Number.isFinite(factor) && t.factor.trim() ? factor : 1)
          : null;
      return [
        clean(t.fiscalYear),
        t.turnover.trim() ? formatMillions(turnover) : "-",
        clean(t.factor),
        formatMillions(adjusted),
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [["Fiscal Year", "Annual Turnover (Millions)", "Price Adjustment Factor", "Adjusted Annual Turnover (Millions)"]],
      body: turnoverBody.length ? turnoverBody : [["-", "-", "-", "-"]],
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8, cellPadding: 2, lineColor: BORDER, lineWidth: 0.2, textColor: [20, 20, 20] },
      headStyles: { fillColor: LIGHT, textColor: NAVY, fontStyle: "bold" },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 4;

    const summaryBody = [
      ["A = Average annual construction turnover (best 3 years of last 10 entered fiscal years, adjusted by price adjustment factors), in Millions", formatMillions(cResult?.a ?? null)],
      ["B = Annual Value of the existing commitments and works (ongoing) to be completed, in Millions", formatMillions(cResult?.b ?? null)],
      ["Bid Capacity = [(5 x A) – B], in Millions", formatMillions(cResult?.bidCapacity ?? null)],
    ];
    autoTable(doc, {
      startY: y,
      body: summaryBody,
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.5, lineColor: BORDER, lineWidth: 0.2 },
      columnStyles: { 0: { cellWidth: 135, textColor: [20, 20, 20] }, 1: { cellWidth: CONTENT_WIDTH - 135, fontStyle: "bold", textColor: NAVY, halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 8;

    ensureSpace(20);
    title(`Form FIN- 5: Current Contract Commitments / Work In Progress${partnerLabel}`, 11);
    labelValue("Name of Bidder:", clean(contractor.name));

    const ongoingBody = contractor.ongoingContracts.map((oc, i) => {
      const ocResult = cResult?.ongoing.find((o) => o.id === oc.id);
      return [
        String(i + 1),
        clean(oc.contractId),
        clean(oc.nameOfWork),
        clean(oc.sharePercent),
        oc.contractAmount || "-",
        `${clean(oc.contractYear)}-${clean(oc.contractMonth)}`,
        clean(oc.durationMonths),
        oc.outstandingWorks || "-",
        ocResult?.monthsToComplete?.toString() ?? "-",
        formatMillions(ocResult?.monthlyCashFlow ?? null),
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [["SN", "Contract ID", "Name of Work", "Share % (a)", "Amount excl. VAT (M) (b)", "Contract Date", "Duration (d)", "Outstanding (M) (e)", "Months (f)", "Monthly Cash Flow (M) (g)"]],
      body: ongoingBody.length ? ongoingBody : [["1", "-", "-", "-", "-", "-", "-", "-", "-", "-"]],
      theme: "grid",
      styles: { font: "helvetica", fontSize: 6.8, cellPadding: 1.8, lineColor: BORDER, lineWidth: 0.2, textColor: [20, 20, 20], overflow: "linebreak" },
      headStyles: { fillColor: LIGHT, textColor: NAVY, fontStyle: "bold", fontSize: 6.5 },
      columnStyles: {
        0: { cellWidth: 8 },
        1: { cellWidth: 24 },
        2: { cellWidth: 38 },
        3: { cellWidth: 10 },
        4: { cellWidth: 16 },
        5: { cellWidth: 16 },
        6: { cellWidth: 12 },
        7: { cellWidth: 16 },
        8: { cellWidth: 12 },
        9: { cellWidth: 20 },
      },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 4;

    autoTable(doc, {
      startY: y,
      body: [
        ["Total of Expected per month Cash Flow (In Millions)", formatMillions(cResult?.totalMonthlyCashFlow ?? null)],
        ["Average Annual Value of the existing commitments and works (ongoing) to be completed (B in Millions)", formatMillions(cResult?.b ?? null)],
      ],
      theme: "grid",
      styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.5, lineColor: BORDER, lineWidth: 0.2 },
      columnStyles: { 0: { cellWidth: 145, textColor: [20, 20, 20] }, 1: { cellWidth: CONTENT_WIDTH - 145, fontStyle: "bold", textColor: NAVY, halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc as any).lastAutoTable.finalY + 10;
  });

  // Final summary / checks
  ensureSpace(30);
  title("Summary / Requirement Check", 11);
  const checkBody = result.checks.map((c) => [c.label, c.detail, c.ok === null ? "Pending" : c.ok ? "Satisfied" : "Not satisfied"]);
  autoTable(doc, {
    startY: y,
    head: [["Check", "Detail", "Status"]],
    body: checkBody,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.5, lineColor: BORDER, lineWidth: 0.2 },
    headStyles: { fillColor: LIGHT, textColor: NAVY, fontStyle: "bold" },
    margin: { left: MARGIN, right: MARGIN },
  });

  return doc.output("blob") as Blob;
}

function reportFileName(input: BidCapacityInput): string {
  const base = safeFileName(input.nameOfWork || input.contractId || "bid-capacity");
  const date = new Date().toISOString().slice(0, 10);
  return `${base}-bid-capacity-${date}.pdf`;
}

export async function createBidCapacityPdfView(
  input: BidCapacityInput,
): Promise<BidCapacityPdfView> {
  const blob = await createBidCapacityPdfBlob(input);
  return {
    url: URL.createObjectURL(blob),
    filename: reportFileName(input),
  };
}
