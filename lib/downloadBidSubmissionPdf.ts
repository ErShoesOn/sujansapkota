import {
  bidPriceWordsValue,
  bidValidityDisplay,
  formatLongUsDate,
  formatNprAmount,
  formatShortUsDate,
  formatWitnessDate,
  todayIso,
  type BidSubmissionData,
  type JVPartner,
} from "@/lib/bidSubmission";

type Rgb = [number, number, number];

const BLACK: Rgb = [0, 0, 0];
const HEAD_FILL: Rgb = [235, 235, 235];
const GRID: Rgb = [110, 110, 110];

// The source document is US Letter (612 x 792 pt), not A4.
const PAGE_WIDTH = 215.9;
const PAGE_HEIGHT = 279.4;
const MARGIN = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = PAGE_HEIGHT - 12;

function cleanValue(value: string | null | undefined): string {
  return (value || "").trim() || "-";
}

function blankValue(value: string | null | undefined): string {
  return (value || "").trim();
}

function safeFileName(value: string): string {
  return (
    value
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "bid-submission"
  );
}

function bidFileName(data: BidSubmissionData): string {
  const base = safeFileName(
    data.contractName || data.ifbNo || data.bidderName || "bid-submission",
  );
  const date = new Date().toISOString().slice(0, 10);
  return `${base}-ssse-bid-package-${date}.pdf`;
}

type TableColumnStyles = Record<
  number,
  { cellWidth?: number; halign?: "left" | "right" | "center" }
>;

type TextPart = {
  text: string;
  bold?: boolean;
};

type FormKey = "poa" | "declaration" | "eli1" | "eli2" | "eli3";

type PdfSection =
  | "full"
  | "loa"
  | "jv-agreement"
  | "jv-poa"
  | "jv-core"
  | "eli-forms"
  | { form: FormKey; partnerIndex?: number }
  | { partnerDocuments: number[] };

async function createBidSubmissionPdfBlob(
  data: BidSubmissionData,
  section: PdfSection = "full",
): Promise<Blob> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "letter",
  });

  const dateIso = data.bidDate || todayIso();
  const shortDate = formatShortUsDate(dateIso);
  const longDate = formatLongUsDate(dateIso);
  const witnessDate = formatWitnessDate(dateIso);
  const amountWords = bidPriceWordsValue(data);

  doc.setProperties({
    title: "Bid Submission Forms - Single Stage Single Envelope (1S1E)",
    subject: cleanValue(data.contractName),
    author: "Er Sujan Sapkota",
    creator: "www.sapkotasujan.com.np",
  });

  function dateAtTop(y: number) {
    doc.setFont("times", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...BLACK);
    doc.text(`Date: ${shortDate}`, PAGE_WIDTH - MARGIN, y, { align: "right" });
  }

  type LetterheadProfile = {
    name: string;
    address: string;
    registrationNo?: string;
    panNo?: string;
    phone?: string;
    email?: string;
  };

  function drawLetterhead(profile?: LetterheadProfile) {
    const p = profile ?? {
      name: data.bidderName,
      address: data.bidderAddress,
      registrationNo: data.registrationNo,
      panNo: data.panNo,
      phone: data.bidderPhone,
      email: data.bidderEmail,
    };
    const centre = PAGE_WIDTH / 2;
    const company = blankValue(p.name) || "Company Name";
    const address = blankValue(p.address);
    const contact = [
      blankValue(p.registrationNo)
        ? `Reg. No.: ${blankValue(p.registrationNo)}`
        : "",
      blankValue(p.panNo) ? `PAN/VAT: ${blankValue(p.panNo)}` : "",
      blankValue(p.phone) ? `Phone: ${blankValue(p.phone)}` : "",
      blankValue(p.email) ? `Email: ${blankValue(p.email)}` : "",
    ]
      .filter(Boolean)
      .join("   |   ");

    let cursor = 15.5;

    doc.setFont("times", "bold");
    doc.setFontSize(13.5);
    doc.setTextColor(...BLACK);
    const companyLines = doc
      .splitTextToSize(company, CONTENT_WIDTH)
      .slice(0, 2);
    doc.text(companyLines, centre, cursor, { align: "center" });
    cursor += companyLines.length > 1 ? 7 : 4.6;

    doc.setFont("times", "normal");

    if (address) {
      doc.setFontSize(7.8);
      const addressLines = doc
        .splitTextToSize(address, CONTENT_WIDTH * 0.9)
        .slice(0, 2);
      doc.text(addressLines, centre, cursor, { align: "center" });
      cursor += addressLines.length * 3;
    }

    if (contact) {
      doc.setFontSize(7.2);
      const contactLines = doc
        .splitTextToSize(contact, CONTENT_WIDTH * 0.98)
        .slice(0, 2);
      doc.text(contactLines, centre, cursor, { align: "center" });
      cursor += contactLines.length * 2.8;
    }

    const lineY = cursor + 1.6;
    doc.setDrawColor(...BLACK);
    doc.setLineWidth(0.5);
    doc.line(MARGIN, lineY, PAGE_WIDTH - MARGIN, lineY);
    doc.setLineWidth(0.15);
    doc.line(MARGIN, lineY + 1, PAGE_WIDTH - MARGIN, lineY + 1);

    return lineY + 5;
  }

  function centered(text: string, y: number, size = 10, bold = true) {
    doc.setFont("times", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...BLACK);
    doc.text(text, PAGE_WIDTH / 2, y, { align: "center" });
    return y + size * 0.55;
  }

  function paragraph(
    text: string,
    y: number,
    options?: {
      size?: number;
      bold?: boolean;
      color?: Rgb;
      indent?: number;
      width?: number;
    },
  ) {
    const size = options?.size ?? 9;
    const indent = options?.indent ?? 0;
    const width = options?.width ?? CONTENT_WIDTH - indent;
    doc.setFont("times", options?.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...(options?.color ?? BLACK));

    const lines = text
      .split(/\r?\n/)
      .flatMap((line) => doc.splitTextToSize(line.trim() || " ", width));
    doc.text(lines, MARGIN + indent, y);
    return y + lines.length * (size * 0.43);
  }

  function richParagraph(
    parts: TextPart[],
    y: number,
    options?: {
      size?: number;
      color?: Rgb;
      indent?: number;
      width?: number;
    },
  ) {
    const size = options?.size ?? 9;
    const indent = options?.indent ?? 0;
    const width = options?.width ?? CONTENT_WIDTH - indent;
    const left = MARGIN + indent;
    const lineHeight = size * 0.43;

    doc.setFontSize(size);
    doc.setTextColor(...(options?.color ?? BLACK));

    const tokens: Array<{
      text: string;
      bold: boolean;
      width: number;
      newline: boolean;
    }> = [];

    parts.forEach((part) => {
      doc.setFont("times", part.bold ? "bold" : "normal");
      const pieces = part.text.match(/\n|[^\S\n]+|\S+/g) ?? [];

      pieces.forEach((text) => {
        if (text === "\n") {
          tokens.push({ text, bold: false, width: 0, newline: true });
          return;
        }

        tokens.push({
          text,
          bold: Boolean(part.bold),
          width: doc.getTextWidth(text),
          newline: false,
        });
      });
    });

    let cursorX = left;
    let cursorY = y;
    let lineHasText = false;

    tokens.forEach((token) => {
      if (token.newline) {
        cursorX = left;
        cursorY += lineHeight;
        lineHasText = false;
        return;
      }

      const isSpace = /^\s+$/.test(token.text);

      if (isSpace && !lineHasText) return;

      if (lineHasText && cursorX + token.width > left + width) {
        cursorX = left;
        cursorY += lineHeight;
        lineHasText = false;
        if (isSpace) return;
      }

      doc.setFont("times", token.bold ? "bold" : "normal");
      doc.text(token.text, cursorX, cursorY);
      cursorX += token.width;
      lineHasText = true;
    });

    return cursorY + lineHeight;
  }

  function inlineField(label: string, value: string, y: number) {
    const valueX = MARGIN + 44;
    const valueWidth = PAGE_WIDTH - MARGIN - valueX;

    doc.setFont("times", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...BLACK);
    doc.text(label, MARGIN, y);

    doc.setFont("times", "bold");
    const lines = doc.splitTextToSize(blankValue(value) || " ", valueWidth);
    doc.text(lines, valueX, y);

    return y + Math.max(4.5, lines.length * 3.9);
  }

  function drawTable(
    y: number,
    head: string[],
    body: string[][],
    columnStyles?: TableColumnStyles,
    options?: { fontSize?: number; headFontSize?: number },
  ) {
    autoTable(doc, {
      startY: y,
      head: [head],
      body,
      theme: "grid",
      margin: { top: 20, left: MARGIN, right: MARGIN, bottom: 14 },
      headStyles: {
        fillColor: HEAD_FILL,
        textColor: BLACK,
        font: "times",
        fontStyle: "bold",
        fontSize: options?.headFontSize ?? 7.4,
        lineColor: GRID,
        lineWidth: 0.2,
      },
      bodyStyles: {
        font: "times",
        fontSize: options?.fontSize ?? 7.8,
        textColor: BLACK,
        valign: "middle",
      },
      styles: {
        font: "times",
        lineColor: GRID,
        lineWidth: 0.2,
        cellPadding: 1.8,
        overflow: "linebreak",
      },
      columnStyles,
    });

    return (
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? y
    );
  }

  function drawInfoRows(
    y: number,
    rows: Array<[string, string]>,
    options?: { labelWidth?: number; fontSize?: number; cellPadding?: number },
  ) {
    autoTable(doc, {
      startY: y,
      body: rows.map(([label, value]) => [label, blankValue(value) || " "]),
      theme: "grid",
      margin: { top: 20, left: MARGIN, right: MARGIN, bottom: 14 },
      styles: {
        font: "times",
        fontSize: options?.fontSize ?? 8.5,
        textColor: BLACK,
        lineColor: GRID,
        lineWidth: 0.2,
        cellPadding: options?.cellPadding ?? 2,
        overflow: "linebreak",
        valign: "middle",
      },
      columnStyles: {
        0: {
          cellWidth: options?.labelWidth ?? 68,
          fontStyle: "bold",
        },
        1: {},
      },
    });

    return (
      (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? y
    );
  }

  function contactLines(
    name: string,
    address: string,
    phone: string,
    fax: string,
    email: string,
  ) {
    return [
      blankValue(name),
      blankValue(address),
      blankValue(phone) ? `Tel: ${blankValue(phone)}` : "",
      blankValue(fax) ? `Fax: ${blankValue(fax)}` : "",
      blankValue(email),
    ]
      .filter(Boolean)
      .join("\n");
  }

  const eliAttachedDocuments = [
    "In case of single entity, articles of incorporation or constitution of the legal entity named above, in accordance with ITB 4.1 and 4.2.",
    "Authorization to represent the firm or JV named in above, in accordance with ITB 20.2.",
    "In case of JV, letter of intent to form JV or JV agreement, in accordance with ITB 4.1.",
    "In case of a government-owned entity, any additional documents not covered under 1 above required to comply with ITB 4.5.",
  ];

  function drawEli1(options: {
    letterhead?: LetterheadProfile;
    jointVentureName: string;
    legalName: string;
    partnerNames: string[];
    country: string;
    constitutionYear: string;
    address: string;
    representative: string;
    employerSsfNo: string;
  }) {
    newPage();
    let cursor = drawLetterhead(options.letterhead);
    cursor = centered("Form ELI – 1: Bidder’s Information Sheet", cursor, 10);
    cursor += 3;

    const eli1Rows: Array<[string, string]> = [];

    if (blankValue(options.jointVentureName)) {
      eli1Rows.push(["Joint Venture Name", options.jointVentureName]);
    }

    eli1Rows.push(
      ["Bidder's legal name", options.legalName],
      [
        "In case of JV, legal name of each partner",
        options.partnerNames.join("\n"),
      ],
      ["Bidder's country of constitution", options.country],
      ["Bidder's year of constitution", options.constitutionYear],
      [
        "Bidder's legal address in country of constitution",
        options.address,
      ],
      [
        "Bidder's authorized representative (name, address, telephone numbers, fax numbers, e-mail address)",
        options.representative,
      ],
      [
        "Employer SSF No.: (mandatory for Eligibility)",
        options.employerSsfNo,
      ],
    );

    cursor = drawInfoRows(cursor, eli1Rows);

    cursor += 4;
    cursor = centered("Bidder's Information", cursor, 9, false);
    cursor += 3;
    cursor = paragraph("Attached are copies of the following original documents.", cursor, {
      size: 8.5,
    });
    cursor += 2;
    eliAttachedDocuments.forEach((document, index) => {
      cursor = paragraph(`${index + 1}. ${document}`, cursor, {
        size: 8.5,
        indent: 2,
      });
      cursor += 1;
    });
  }

  function drawJvEli2() {
    newPage();
    let cursor = drawLetterhead(jvLetterhead);
    cursor = centered("Form ELI – 2: JV Information Sheet", cursor, 10);
    cursor += 3;

    allPartners.forEach((partner, index) => {
      cursor = drawInfoRows(
        cursor,
        [
          ["Joint Venture Name", data.jvName],
          [
            "JV Partner's or Subcontractor's legal name",
            partner.companyName,
          ],
          [
            "JV Partner's or Subcontractor's country of constitution",
            partner.country,
          ],
          [
            "JV Partner's or Subcontractor's year of constitution",
            partner.constitutionYear,
          ],
          [
            "JV Partner's or Subcontractor's legal address in country of constitution",
            partner.address,
          ],
          [
            "JV Partner's or Subcontractor's authorized representative information (name, address, telephone numbers, fax numbers, e-mail address)",
            contactLines(
              partner.signatoryName,
              partner.address,
              partner.phone,
              partner.fax,
              partner.email,
            ),
          ],
          [
            "Employer SSF No.: (mandatory for Eligibility)",
            partner.employerSsfNo,
          ],
        ],
        { labelWidth: 72, fontSize: 6.8, cellPadding: 1.1 },
      );
      if (index < allPartners.length - 1) cursor += 8;
    });
  }

  type SignProfile = {
    signatoryName: string;
    signatoryDesignation: string;
    companyName: string;
  };

  function simpleSignature(y: number, profile?: SignProfile) {
    const p = profile ?? {
      signatoryName: data.signatoryName,
      signatoryDesignation: data.signatoryDesignation,
      companyName: data.bidderName,
    };
    const top = y;
    const name = blankValue(p.signatoryName);
    const designation = blankValue(p.signatoryDesignation);
    const company = blankValue(p.companyName);

    doc.setFontSize(9);
    doc.setTextColor(...BLACK);

    doc.setFont("times", "normal");
    doc.text("Name: ", MARGIN, top);
    doc.setFont("times", "bold");
    doc.text(name, MARGIN + doc.getTextWidth("Name: "), top);

    doc.setFont("times", "normal");
    doc.text("Designation: ", MARGIN, top + 6);
    doc.setFont("times", "normal");
    doc.text(designation, MARGIN + doc.getTextWidth("Designation: "), top + 6);

    doc.setFont("times", "normal");
    doc.text("For and on behalf of", MARGIN, top + 12);

    doc.setFont("times", "bold");
    doc.text(company, MARGIN, top + 18);
  }

  function drawLetterOfBid(options: {
    letterhead: LetterheadProfile;
    signatoryName: string;
    signatoryDesignation: string;
    onBehalfOf: string;
    representativeName: string;
  }) {
    let y = drawLetterhead(options.letterhead);
    dateAtTop(y);

    y += 8;
    y = inlineField("Name of the Contract:", data.contractName, y);
    y += 2;
    y = inlineField("Invitation For Bid No.:", data.ifbNo, y);

    y += 10;
    doc.setFont("times", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...BLACK);
    doc.text("To,", MARGIN, y);
    y += 5;
    y = paragraph(cleanValue(data.procuringEntity), y, { size: 9, bold: true });

    y += 5;
    y = paragraph("We, the undersigned, declare that:", y, {
      size: 9,
      bold: true,
    });
    y += 2;

    const bidPriceClause: string | TextPart[] =
      data.bidPriceMode === "boq"
        ? [
            {
              text: "The total price of our Bid, excluding any discounts offered in item (d) below is: NRs. ________; ",
            },
            { text: "As Per BOQ", bold: true },
            { text: "." },
          ]
        : `The total price of our Bid, excluding any discounts offered in item (d) below is: NRs. ${formatNprAmount(
            data.bidPrice,
          )}${amountWords ? ` (${amountWords})` : ""}.`;

    const discountOffered = Boolean(
      data.discountOffer.trim() || data.discountMethodology.trim(),
    );
    const discountText = discountOffered
      ? [data.discountOffer.trim(), data.discountMethodology.trim()]
          .filter(Boolean)
          .join(" - ")
      : "……………………..";

    const clauses: Array<string | TextPart[]> = [
      "We have examined and have no reservations to the Bidding Documents, including Addenda issued in accordance with Instructions to Bidders (ITB) Clause 8.",
      [
        { text: "We offer to execute in conformity with the Bidding Documents the following Works: " },
        { text: cleanValue(data.contractName), bold: true },
        { text: ", (" },
        { text: cleanValue(data.ifbNo), bold: true },
        { text: ")." },
      ],
      bidPriceClause,
      [
        {
          text: "The discounts offered and the methodology for their application are: ",
        },
        { text: discountText, bold: discountOffered },
      ],
      [
        { text: "Our bid shall be valid for a period of " },
        { text: bidValidityDisplay(), bold: true },
        {
          text: " from the date fixed for the bid submission deadline in accordance with the Bidding Documents, and it shall remain binding upon us and may be accepted at any time before the expiration of that period.",
        },
      ],
      "If our bid is accepted, we commit to obtain a performance security in accordance with the Bidding Document.",
      "Our firm, including any subcontractors or suppliers for any part of the Contract, have nationalities from eligible countries in accordance with ITB 4.2.",
      "We, including any subcontractors or suppliers for any part of the contract, do not have any conflict of interest in accordance with ITB 4.3.",
      "We are not participating, as a Bidder or as a subcontractor, in more than one bid in this bidding process in accordance with ITB 4.3.",
      "Our firm, its affiliates or subsidiaries, including any Subcontractors or Suppliers for any part of the contract, has not been declared ineligible, under the Employer's country laws or official regulations or by an act of compliance with a decision of the United Nations Security Council.",
      "We are not a government owned entity",
      "We understand that this bid, together with your written acceptance thereof included in your notification of award, shall constitute a binding contract between us, until a formal contract is prepared and executed.",
      "We declare that, we have not been black listed as per ITB 3.4 and no conflict of interest in the proposed procurement proceedings and we have not been punished for an offense relating to the concerned profession or business.",
      "We declare that we have not yet secured five (5) number of constructions contracts (in open competitive bidding) as described in ITB Sub-Clause 4.9.",
      "We understand that you are not bound to accept the bid closest to the Average Bid Price or any other bid that you may receive; and",
      [
        {
          text: "If awarded the contract, the person named below shall act as Contractor's Representative: ",
        },
        { text: blankValue(options.representativeName), bold: true },
      ],
      "We agree to permit the Employer/DP or its representatives to inspect our accounts and records and other documents relating to the bid submission and to have them audited by auditors appointed by the Employer.",
      "We declare that we are solely responsible for the authenticity of the documents submitted by us. The document and information submitted by us are true and correct. If any document/information given is found to be concealed at a later date, we shall accept any legal actions by the Employer.",
    ];

    clauses.forEach((clause, index) => {
      const letter = String.fromCharCode(97 + index);
      doc.setFont("times", "bold");
      doc.setFontSize(8.6);
      doc.setTextColor(...BLACK);
      doc.text(`${letter}.`, MARGIN, y);
      y = Array.isArray(clause)
        ? richParagraph(clause, y, { size: 8.6, indent: 7 })
        : paragraph(clause, y, { size: 8.6, indent: 7 });
      y += 0.8;
    });

    const letterSignatureTop = y + 8;
    const signatoryName = blankValue(options.signatoryName);
    const signatoryDesignation = blankValue(options.signatoryDesignation);

    doc.setFontSize(9);
    doc.setTextColor(...BLACK);
    doc.setFont("times", "normal");
    doc.text("Name: ", MARGIN, letterSignatureTop);
    doc.setFont("times", "bold");
    doc.text(signatoryName, MARGIN + doc.getTextWidth("Name: "), letterSignatureTop);

    doc.setFont("times", "normal");
    doc.text(
      `In the capacity of ${signatoryDesignation}`,
      MARGIN,
      letterSignatureTop + 6,
    );
    doc.setDrawColor(...GRID);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, letterSignatureTop + 21, MARGIN + 72, letterSignatureTop + 21);
    doc.text("Signed", MARGIN, letterSignatureTop + 25);
    doc.text(
      `Duly authorized to sign the Bid for and on behalf of ${blankValue(
        options.onBehalfOf,
      )}`,
      MARGIN,
      letterSignatureTop + 31,
    );
    doc.text(`Date: ${longDate}`, MARGIN, letterSignatureTop + 37);
  }

  const singleLetterhead: LetterheadProfile = {
    name: data.bidderName,
    address: data.bidderAddress,
    registrationNo: data.registrationNo,
    panNo: data.panNo,
    phone: data.bidderPhone,
    email: data.bidderEmail,
  };

  const partnerRole = (index: number) => {
    if (index === 0) return "Lead Partner";
    if (index === 1) return "Sub Partner";
    return "Third Partner";
  };

  const jvLetterhead: LetterheadProfile = {
    name: data.jvName,
    address: data.jvAddress,
    phone: data.jvPhone,
    email: data.jvEmail,
  };

  const jvRepresentativeName = data.jvRepresentativeName || data.contractorRepresentative;
  const jvRepresentativeDesignation = "JV Representative";

  const sectionObject =
    typeof section === "object" && section !== null ? section : null;
  const sectionForm: FormKey | null =
    sectionObject && "form" in sectionObject ? sectionObject.form : null;
  const partnerIndexFilter =
    sectionObject &&
    "partnerIndex" in sectionObject &&
    typeof sectionObject.partnerIndex === "number"
      ? sectionObject.partnerIndex
      : null;
  const partnerDocumentIndexes: number[] | null =
    sectionObject && "partnerDocuments" in sectionObject
      ? sectionObject.partnerDocuments
      : null;

  const wantsLoa = section === "full" || section === "loa";
  const wantsJvCore = section === "jv-core";
  const wantsJvAgreement =
    data.mode === "jv" &&
    (section === "full" || section === "jv-agreement" || wantsJvCore);
  const wantsJvPoa =
    data.mode === "jv" &&
    (section === "full" || section === "jv-poa" || wantsJvCore);
  const wantsEliForms = data.mode === "jv" && section === "eli-forms";

  const wantsPartnerDocs =
    data.mode === "jv" &&
    (section === "full" ||
      (partnerIndexFilter !== null && sectionForm !== "eli2") ||
      partnerDocumentIndexes !== null);
  const wantsPartnerPoaDeclarations =
    wantsPartnerDocs &&
    (sectionForm === null ||
      sectionForm === "poa" ||
      sectionForm === "declaration");
  const wantsPartnerEli3 =
    wantsEliForms ||
    (wantsPartnerDocs &&
      partnerDocumentIndexes === null &&
      (sectionForm === null || sectionForm === "eli3"));
  const wantsJvEli1 =
    data.mode === "jv" &&
    (section === "full" || sectionForm === "eli1" || wantsEliForms);
  const wantsJvEli2 =
    data.mode === "jv" &&
    (section === "full" || sectionForm === "eli2" || wantsEliForms);
  const wantsSingleFirmDocs =
    data.mode !== "jv" && (section === "full" || sectionForm !== null);

  let pageUsed = false;
  const newPage = () => {
    if (pageUsed) {
      doc.addPage();
    }
    pageUsed = true;
  };

  if (wantsLoa) {
    newPage();
    if (data.mode === "jv") {
      drawLetterOfBid({
        letterhead: jvLetterhead,
        signatoryName: jvRepresentativeName,
        signatoryDesignation: jvRepresentativeDesignation,
        onBehalfOf: data.jvName || "Joint Venture",
        representativeName: jvRepresentativeName,
      });
    } else {
      drawLetterOfBid({
        letterhead: singleLetterhead,
        signatoryName: data.signatoryName,
        signatoryDesignation: data.signatoryDesignation,
        onBehalfOf: data.bidderName,
        representativeName: data.signatoryName,
      });
    }
  }

  let y = 0;

  if (wantsSingleFirmDocs) {
    if (section === "full" || sectionForm === "poa") {
  // -------------------------------------------------------------------------
  // Page 2 - Power of Attorney
  // -------------------------------------------------------------------------
  newPage();
  y = drawLetterhead();
  dateAtTop(y);

  y += 9;
  y = centered("RE: POWER OF ATTORNEY.", y, 10);

  y += 7;
  y = inlineField("Name of the Contract:", data.contractName, y);
  y += 2;
  y = inlineField("Invitation For Bid No.:", data.ifbNo, y);

  y += 10;
  doc.setFont("times", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...BLACK);
  doc.text("To,", MARGIN, y);
  y += 5;
  y = paragraph(cleanValue(data.procuringEntity), y, { size: 9, bold: true });

  y += 10;
  y = richParagraph(
    [
      {
        text: "As mentioned in the Memorandum of Articles of this Company, We as Board of Directors, hereby delegate Power of Attorney to the Managing Director and Project Manager of this Company ",
      },
      { text: blankValue(data.signatoryName), bold: true },
      {
        text: " (Hereby called the Authorized representative) of this Company is to do and execute all or any of the acts and things mentioned below in connection with the referenced Project.",
      },
    ],
    y,
    { size: 9 },
  );

  y += 5;
  [
    "To sign, submit, deliver, rectify the errors, correspond the rates, and withdraw bidding documents for and on behalf of the company, along with such other documents as may be required from time to time.",
    "To discuss, negotiate, and finalize the contract agreement if the contract is awarded.",
    "To act on behalf of the company in all matters connected with the execution of the Project Packages.",
  ].forEach((clause, index) => {
    y = paragraph(`${String.fromCharCode(97 + index)}. ${clause}`, y, {
      size: 9,
      indent: 30,
    });
    y += 1.5;
  });

  y += 4;
  y = paragraph(
    "And the company hereby agrees that all aforesaid acts, deeds, and things done by the authorized representation shall be conducted as acts, deeds, and things done by the company and undertakes to ratify and confirm all whatsoever the authorized representative shall lawfully do a cause to be done for the company by virtue of the power hereby given.",
    y,
    { size: 9 },
  );

  y += 5;
  y = richParagraph(
    [
      {
        text: `In witness whereof company has executed this deed on ${witnessDate} in the registered office of the company. The specimen signature of `,
      },
      { text: blankValue(data.signatoryName), bold: true },
      { text: ` (${blankValue(data.signatoryDesignation)}) is printed below.` },
    ],
    y,
    { size: 9 },
  );

  const representative = {
    name: blankValue(data.signatoryName),
    designation: blankValue(data.signatoryDesignation),
  };
  const boardMembers = data.boardMembers.map((member) => ({
    name: blankValue(member.name),
    designation: blankValue(member.designation),
  }));
  const primaryBoardMember = boardMembers[0] ?? { name: "", designation: "" };
  const extraBoardMembers = boardMembers
    .slice(1)
    .filter((member) => member.name.trim() || member.designation.trim());

  const columns = [MARGIN, MARGIN + 64, MARGIN + 128];
  const rowGap = 24;
  const placed: Array<{
    name: string;
    designation: string;
    row: number;
    column: number;
  }> = [
    { ...representative, row: 0, column: 0 },
    { ...primaryBoardMember, row: 0, column: 2 },
  ];

  extraBoardMembers.forEach((member, index) => {
    if (index === 0) {
      placed.push({ ...member, row: 0, column: 1 });
      return;
    }
    const overflowIndex = index - 1;
    const row = Math.floor(overflowIndex / columns.length) + 1;
    const column = overflowIndex % columns.length;
    placed.push({ ...member, row, column });
  });

  const signatureRows = placed.reduce((max, entry) => Math.max(max, entry.row + 1), 1);
  const poaTop = Math.max(
    y + 14,
    BOTTOM - 64 - Math.max(0, signatureRows - 1) * rowGap,
  );

  doc.setDrawColor(...GRID);
  doc.setLineWidth(0.3);
  doc.setFontSize(9);
  doc.setTextColor(...BLACK);

  const rightEdge = PAGE_WIDTH - MARGIN;
  placed.forEach((entry) => {
    const isRight = entry.column === 2;
    const x = isRight ? rightEdge : columns[entry.column];
    const lineY = poaTop + entry.row * rowGap;
    if (isRight) {
      doc.line(rightEdge - 52, lineY, rightEdge, lineY);
      doc.setFont("times", "bold");
      doc.text(entry.name, x, lineY + 5, { align: "right" });
      doc.setFont("times", "normal");
      doc.text(entry.designation, x, lineY + 10, { align: "right" });
    } else {
      const left = columns[entry.column];
      doc.line(left, lineY, left + 52, lineY);
      doc.setFont("times", "bold");
      doc.text(entry.name, left, lineY + 5);
      doc.setFont("times", "normal");
      doc.text(entry.designation, left, lineY + 10);
    }
  });

  const companyY = poaTop + (signatureRows - 1) * rowGap + 17;
  doc.setFont("times", "normal");
  doc.text("For & Behalf of:", rightEdge, companyY, { align: "right" });
  doc.setFont("times", "bold");
  doc.text(blankValue(data.bidderName), rightEdge, companyY + 6, { align: "right" });

    }

    if (section === "full" || sectionForm === "declaration") {
  // -------------------------------------------------------------------------
  // Page 3 - Declaration by the Bidder
  // -------------------------------------------------------------------------
  newPage();
  y = drawLetterhead();
  dateAtTop(y);

  y += 9;
  y = centered("RE: DECLARATION BY THE BIDDER.", y, 10);

  y += 7;
  y = inlineField("Name of the Contract:", data.contractName, y);
  y += 2;
  y = inlineField("Invitation For Bid No.:", data.ifbNo, y);

  y += 10;
  doc.setFont("times", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...BLACK);
  doc.text("To,", MARGIN, y);
  y += 5;
  y = paragraph(cleanValue(data.procuringEntity), y, { size: 9, bold: true });

  y += 10;
  y = paragraph(
    `We ${blankValue(
      data.bidderName,
    )} here by Represent that, we have gone through and understood the bidding document and that our bid has been prepared accordingly in compliance with the requirement stipulated in said document.`,
    y,
    { size: 9 },
  );

  y += 6;
  y = paragraph(
    "We are submitting master index of bidding document as part of our bid signed and stamped on each paper in token of our acceptance to the above mention bid document. We undertake that bidding document shall be deemed to form part of our bid and in the event of award of work to us. The same shall be considered for constitution of contract agreement. Further, we shall sign and stamp each page of bid document as a token of acceptance and as a part of contract agreement in the event of award of contract to us.",
    y,
    { size: 9 },
  );

  y += 6;
  y = paragraph(
    "We further conform that we have indicated price in schedule of rates, considering detailed description of items given in schedule of rates. We confirm that rate quoted by us included price for all works/activities/supply etc. As mention in item description in the item in schedule of rates (with detailed item description) which has been issued to us in hard copy of schedule of rates.",
    y,
    { size: 9 },
  );

  y += 6;
  y = paragraph(
    "Moreover, We would like to declare ourselves that our Firm has never been declared as not ineligible for the procurement proceedings, do not have any conflicts of self interest in the proposed procurement proceedings and we have not been punished by any authority in the related profession or business till date.",
    y,
    { size: 9 },
  );

  simpleSignature(y + 30);

    }

    if (section === "full" || sectionForm === "eli1") {
      drawEli1({
        letterhead: {
          name: data.bidderName,
          address: data.bidderAddress,
          registrationNo: data.registrationNo,
          panNo: data.panNo,
          phone: data.bidderPhone,
          email: data.bidderEmail,
        },
        jointVentureName: "",
        legalName: data.bidderName,
        partnerNames: [],
        country: data.bidderCountry,
        constitutionYear: data.bidderConstitutionYear,
        address: data.bidderAddress,
        representative: contactLines(
          data.signatoryName,
          data.bidderAddress,
          data.bidderPhone,
          data.bidderFax,
          data.bidderEmail,
        ),
        employerSsfNo: data.bidderEmployerSsfNo,
      });
    }

    if (section === "full" || sectionForm === "eli3") {
  // -------------------------------------------------------------------------
  // Form ELI-3
  // -------------------------------------------------------------------------
  newPage();
  y = drawLetterhead();
  y += 4;
  y = centered("Form ELI – 3: Bidder’s Running Contracts", y, 10);
  y += 4;
  y = centered("Bidder’s Running Contracts", y, 10);

  y += 5;
  const runningBody =
    data.runningContractsStatus === "none"
      ? [["NONE", "NONE", "NONE", "NONE", "NONE", "NONE"]]
      : data.runningContracts.length > 0
        ? data.runningContracts.map((row) => [
            blankValue(row.officeName),
            blankValue(row.contractId),
            blankValue(row.sourceOfFund),
            blankValue(row.acceptanceDate),
            blankValue(row.takingOverDate),
            blankValue(row.status),
          ])
        : [["", "", "", "", "", ""]];

  y = drawTable(
    y,
    [
      "Name of office",
      "Contract Identification no.",
      "Source of Fund",
      "Date of issuance of Letter of Acceptance",
      "Date of issuance of Taking Over Certificate",
      "Status of contract",
    ],
    runningBody,
    {
      0: { cellWidth: 34 },
      1: { cellWidth: 34 },
      2: { cellWidth: 22 },
      3: { cellWidth: 31 },
      4: { cellWidth: 34 },
      5: { cellWidth: 24 },
    },
    { fontSize: 7.2, headFontSize: 6.7 },
  );

    simpleSignature(y + 30);
    }
  }

  const allPartners = data.partners.slice(0, 3);
  const repCompany = blankValue(
    data.jvRepresentativePartnerCompany || allPartners[0]?.companyName,
  );
  const leftX = MARGIN;
  const rightEdge = PAGE_WIDTH - MARGIN;
  const centreX = PAGE_WIDTH / 2;

  if (wantsJvAgreement) {
    // -----------------------------------------------------------------------
    // JV Agreement
    // -----------------------------------------------------------------------
    newPage();
    y = 20;
    y = centered("JV Agreement", y, 12);
    y += 8;

    const partnerNames = allPartners.map((_, index) => partnerRole(index));
    const partnerNameList =
      partnerNames.length <= 2
        ? partnerNames.join(" & ")
        : `${partnerNames.slice(0, -1).join(", ")} & ${partnerNames[partnerNames.length - 1]}`;

    const introParts: string[] = [];
    allPartners.forEach((partner, index) => {
      const name = blankValue(partner.companyName) || partnerRole(index);
      const address = blankValue(partner.address);
      const shortName = blankValue(partner.shortName) || name;
      const segment = `M/S ${name}; ${address}, shortly known as "${shortName}" (hereinafter called "the ${partnerRole(index).toLowerCase()}")`;
      introParts.push(segment);
    });
    const introText =
      introParts.length === 2
        ? `This Agreement is made on ${longDate} between ${introParts[0]}, and ${introParts[1]}.`
        : `This Agreement is made on ${longDate} between ${introParts[0]}, ${introParts[1]}, and ${introParts[2]}.`;

    y = paragraph(introText, y, { size: 9 });
    y += 4;
    y = paragraph(
      `WHEREAS, ${cleanValue(data.procuringEntity)}, (Hereby called "Employer") invites Open Bids from registered eligible bidders for the construction of Contract Identification No: ${cleanValue(data.ifbNo)} ${cleanValue(data.contractName)} (Hereby called "the works").`,
      y,
      { size: 9 },
    );
    y += 4;
    y = paragraph(
      "The ratio of participation of each joint venturing partner expressed, as a percentage of the total contract value shall be as follows:",
      y,
      { size: 9 },
    );
    y += 2;
    const roman = ["i", "ii", "iii"];
    allPartners.forEach((partner, index) => {
      const pct = blankValue(partner.participationPercent);
      y = centered(
        `${roman[index] || `${index + 1}`}. ${partnerRole(index)} - ${pct ? `${pct}%` : "____%"} of Total Works.`,
        y,
        9,
        false,
      );
      y += 1;
    });

    y += 4;
    y = paragraph(
      `NOW WE UNDERSIGNED, responsible, and authorized representatives of the "Joint Venture Partners: namely ${partnerNameList} Do AGREE as follows:`,
      y,
      { size: 9, bold: true },
    );
    y += 3;

    const jvClauses = [
      "The purpose of the Joint Venture Agreement is to supplement and enhance the technical, financial, and administrative capability of the joint venture partners to successfully participate in the bidding process and to enter into a contract agreement and execution of the Works, in case the Contract is awarded.",
      "Nevertheless, all partners shall be liable jointly and severally for the execution of the Works under the contract.",
      `${blankValue(jvRepresentativeName)}, ${blankValue(jvRepresentativeDesignation)} of M/S ${repCompany} is nominated as an authorized representative of this JV who shall have the exclusive authority to deal with the Employer and incur liabilities and receive instruction for and on behalf of any and all partners, including receive payments and incur expenses, and shall be overall responsible for the entire execution of the Contract.`,
    ];
    jvClauses.forEach((clause, index) => {
      y = paragraph(`${index + 1}. ${clause}`, y, { size: 9, indent: 4 });
      y += 1.5;
    });

    // Clause 4 with JV name/address/contact block (as sample)
    y = paragraph("4. The application for bid shall be submitted in the name of the joint venture, which shall be as follows:", y, { size: 9, indent: 4 });
    y += 2;
    const jvContactLines = [
      blankValue(data.jvName),
      blankValue(data.jvAddress),
      blankValue(data.jvPhone),
      blankValue(data.jvEmail),
    ].filter(Boolean);
    jvContactLines.forEach((line, index) => {
      y = centered(line, y, 9, index === 0);
      y += 0.8;
    });

    y += 1.5;
    y = paragraph("5. All correspondence documents shall be addressed in this name.", y, { size: 9, indent: 4 });

    y += 4;
    y = paragraph(
      "This agreement will come into force from the date of signing of this agreement and shall be enforced till the date of issuance of the Defect Liability Certificate, in case the Contract is awarded to the joint venture.",
      y,
      { size: 9 },
    );
    y += 4;
    y = paragraph(
      "IN WITNESS whereof, the parties there to have caused this Agreement to be executed the day and year first before written.",
      y,
      { size: 9 },
    );

    // JV agreement signatures
    const sigTop = Math.max(y + 30, BOTTOM - 55);
    doc.setFontSize(9);
    doc.setTextColor(...BLACK);

    const drawJvBindingSignature = (
      partner: JVPartner,
      index: number,
      align: "left" | "right" | "center",
      yy: number,
    ) => {
      const x = align === "left" ? leftX : align === "right" ? rightEdge : centreX;
      const lineLeft = align === "left" ? leftX : align === "right" ? rightEdge - 70 : centreX - 35;
      const lineRight = align === "left" ? leftX + 70 : align === "right" ? rightEdge : centreX + 35;
      const opts = align === "left" ? undefined : { align } as const;

      doc.setDrawColor(...GRID);
      doc.setLineWidth(0.3);
      doc.line(lineLeft, yy, lineRight, yy);
      doc.setFont("times", "normal");
      doc.text(`Binding Signature of ${partnerRole(index)}`, x, yy + 5, opts);
      doc.text(`Name: ${blankValue(partner.signatoryName)}`, x, yy + 11, opts);
      doc.text(`Designation: ${blankValue(partner.signatoryDesignation)}`, x, yy + 16, opts);
    };

    if (allPartners.length <= 2) {
      allPartners.forEach((partner, index) => {
        drawJvBindingSignature(partner, index, index === 0 ? "left" : "right", sigTop);
      });
    } else {
      drawJvBindingSignature(allPartners[0], 0, "left", sigTop);
      drawJvBindingSignature(allPartners[1], 1, "right", sigTop);
      drawJvBindingSignature(allPartners[2], 2, "center", sigTop + 28);
    }
  }

  if (wantsJvPoa) {
    // -----------------------------------------------------------------------
    // JV POA
    // -----------------------------------------------------------------------
    newPage();
    y = drawLetterhead(jvLetterhead);
    dateAtTop(y);

    y += 10;
    doc.setFont("times", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...BLACK);
    doc.text("To", MARGIN, y);
    y += 5;
    y = paragraph(cleanValue(data.procuringEntity), y, { size: 9, bold: true });
    y += 6;
    doc.setFont("times", "normal");
    doc.text("Dear Sir/Madam,", MARGIN, y);
    y += 8;
    doc.setFont("times", "bold");
    doc.text("Ref: Power of Attorney", MARGIN, y);
    y += 8;

    y = richParagraph(
      [
        { text: "As mentioned in the Joint Venture (JV) agreement, we as partners of " },
        ...allPartners.flatMap((partner, index) => {
          const parts: TextPart[] = [
            { text: `M/S ${blankValue(partner.companyName)}`, bold: true },
            { text: `, ${blankValue(partner.address)} "the ${partnerRole(index).toLowerCase()}"` },
          ];
          if (index < allPartners.length - 1) parts.push({ text: ", and " });
          return parts;
        }),
        { text: " hereby delegate Power of Attorney to undersigned " },
        { text: `${blankValue(jvRepresentativeName)}, ${blankValue(jvRepresentativeDesignation)}`, bold: true },
        { text: ` of M/S ${repCompany}, hereby called "Authorized Representative" of this JV team to do and execute all or any of the acts and things as mentioned below in acceptance of all parties for the execution of Contract Identification No:` },
        { text: cleanValue(data.ifbNo), bold: true },
        { text: "; " },
        { text: cleanValue(data.contractName), bold: true },
        { text: ". (Hereby called \"the works\")" },
      ],
      y,
      { size: 9 },
    );

    y += 5;
    const poaPowers = [
      "To check related project information:",
      "To discuss, negotiate, finalize, and to all sign the Contract Agreement.",
      "In the event of the award of the contract to the Joint Venture, sign the agreement, submit a performance guarantee, and letter of commitment for the bank's undertaking for a line of credit and advance payment guarantee, execute and maintenance of the contract, submission of Interim Payment Certificate, Final Payment Certificate and receive retention money after completion of the work from the employer.",
      "To open a bank account and operate by his signature or from a person authorized by him and issue VAT/PAN in case of tender is awarded to the Joint Venture.",
    ];
    poaPowers.forEach((clause, index) => {
      y = paragraph(`${index + 1}. ${clause}`, y, { size: 9, indent: 4 });
      y += 1.5;
    });

    y += 4;
    y = paragraph(
      "And the firms hereby agree that all aforesaid acts, deeds, and things done by the authorized representative shall be construed as acts, deeds things done by the firm and undertakes to rectify and confirm all and whatsoever the authorized representative shall lawfully do cause to be done for the firm by the power hereby given.",
      y,
      { size: 9 },
    );
    y += 4;
    y = paragraph(
      `In witness where of the JV executed this deed on ${witnessDate}.`,
      y,
      { size: 9 },
    );

    const jvPoaSigTop = Math.max(y + 8, BOTTOM - 78);
    doc.setFontSize(9);
    doc.setTextColor(...BLACK);
    doc.setDrawColor(...GRID);
    doc.setLineWidth(0.3);

    // Specimen signature of POA holder (center)
    doc.line(centreX - 35, jvPoaSigTop, centreX + 35, jvPoaSigTop);
    doc.setFont("times", "normal");
    doc.text("Specimen Signature of POA Holder", centreX, jvPoaSigTop + 5, { align: "center" });
    doc.setFont("times", "bold");
    doc.text(blankValue(jvRepresentativeName), centreX, jvPoaSigTop + 11, { align: "center" });
    doc.setFont("times", "normal");
    doc.text(blankValue(jvRepresentativeDesignation), centreX, jvPoaSigTop + 16, { align: "center" });

    // Partner binding signatures (same layout as JV agreement)
    const partnerSigTop = jvPoaSigTop + 34;
    const drawJvPoaPartnerSignature = (
      partner: JVPartner,
      index: number,
      align: "left" | "right" | "center",
      yy: number,
    ) => {
      const x = align === "left" ? leftX : align === "right" ? rightEdge : centreX;
      const lineLeft = align === "left" ? leftX : align === "right" ? rightEdge - 70 : centreX - 35;
      const lineRight = align === "left" ? leftX + 70 : align === "right" ? rightEdge : centreX + 35;
      const opts = align === "left" ? undefined : { align } as const;

      doc.line(lineLeft, yy, lineRight, yy);
      doc.setFont("times", "normal");
      doc.text(`Binding Signature of ${partnerRole(index)}`, x, yy + 5, opts);
      doc.text(`Name: ${blankValue(partner.signatoryName)}`, x, yy + 11, opts);
      doc.text(`Designation: ${blankValue(partner.signatoryDesignation)}`, x, yy + 16, opts);
    };

    if (allPartners.length <= 2) {
      allPartners.forEach((partner, index) => {
        drawJvPoaPartnerSignature(partner, index, index === 0 ? "left" : "right", partnerSigTop);
      });
    } else {
      drawJvPoaPartnerSignature(allPartners[0], 0, "left", partnerSigTop);
      drawJvPoaPartnerSignature(allPartners[1], 1, "right", partnerSigTop);
      drawJvPoaPartnerSignature(allPartners[2], 2, "center", partnerSigTop + 28);
    }
  }

  if (wantsPartnerDocs || wantsJvEli1 || wantsJvEli2) {
    // -----------------------------------------------------------------------
    // Per-partner company forms
    // -----------------------------------------------------------------------
    const renderPartnerForm = (partner: JVPartner, partnerIndex: number, form: FormKey) => {
      const profile: LetterheadProfile = {
        name: partner.companyName,
        address: partner.address,
        registrationNo: partner.registrationNo,
        panNo: partner.panNo,
        phone: partner.phone,
        email: partner.email,
      };
      const signProfile: SignProfile = {
        signatoryName: partner.signatoryName,
        signatoryDesignation: partner.signatoryDesignation,
        companyName: partner.companyName,
      };

      if (form === "poa") {
      // Company POA
      newPage();
      y = drawLetterhead(profile);
      dateAtTop(y);
      y += 9;
      y = centered("RE: POWER OF ATTORNEY.", y, 10);
      y += 7;
      y = inlineField("Name of the Contract:", data.contractName, y);
      y += 2;
      y = inlineField("Invitation For Bid No.:", data.ifbNo, y);
      y += 10;
      doc.setFont("times", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...BLACK);
      doc.text("To,", MARGIN, y);
      y += 5;
      y = paragraph(cleanValue(data.procuringEntity), y, { size: 9, bold: true });
      y += 10;
      y = richParagraph(
        [
          { text: "As mentioned in the Memorandum of Articles of this Company, We as Board of Directors, hereby delegate Power of Attorney to the Managing Director and Project Manager of this Company " },
          { text: blankValue(partner.signatoryName), bold: true },
          { text: " (Hereby called the Authorized representative) of this Company is to do and execute all or any of the acts and things mentioned below in connection with the referenced Project." },
        ],
        y,
        { size: 9 },
      );
      y += 5;
      [
        "To sign, submit, deliver, rectify the errors, correspond the rates, and withdraw bidding documents for and on behalf of the company, along with such other documents as may be required from time to time.",
        "To discuss, negotiate, and finalize the contract agreement if the contract is awarded.",
        "To act on behalf of the company in all matters connected with the execution of the Project Packages.",
      ].forEach((clause, index) => {
        y = paragraph(`${String.fromCharCode(97 + index)}. ${clause}`, y, { size: 9, indent: 30 });
        y += 1.5;
      });
      y += 4;
      y = paragraph("And the company hereby agrees that all aforesaid acts, deeds, and things done by the authorized representation shall be conducted as acts, deeds, and things done by the company and undertakes to ratify and confirm all whatsoever the authorized representative shall lawfully do a cause to be done for the company by virtue of the power hereby given.", y, { size: 9 });
      y += 5;
      y = richParagraph(
        [
          { text: `In witness whereof company has executed this deed on ${witnessDate} in the registered office of the company. The specimen signature of ` },
          { text: blankValue(partner.signatoryName), bold: true },
          { text: ` (${blankValue(partner.signatoryDesignation)}) is printed below.` },
        ],
        y,
        { size: 9 },
      );

      const representative = { name: blankValue(partner.signatoryName), designation: blankValue(partner.signatoryDesignation) };
      const boardMembers = partner.boardMembers.map((member) => ({ name: blankValue(member.name), designation: blankValue(member.designation) }));
      const primaryBoardMember = boardMembers[0] ?? { name: "", designation: "" };
      const extraBoardMembers = boardMembers.slice(1).filter((member) => member.name.trim() || member.designation.trim());
      const columns = [MARGIN, MARGIN + 64, MARGIN + 128];
      const rowGap = 24;
      const placed: Array<{ name: string; designation: string; row: number; column: number }> = [
        { ...representative, row: 0, column: 0 },
        { ...primaryBoardMember, row: 0, column: 2 },
      ];
      extraBoardMembers.forEach((member, index) => {
        if (index === 0) { placed.push({ ...member, row: 0, column: 1 }); return; }
        const overflowIndex = index - 1;
        const row = Math.floor(overflowIndex / columns.length) + 1;
        const column = overflowIndex % columns.length;
        placed.push({ ...member, row, column });
      });
      const signatureRows = placed.reduce((max, entry) => Math.max(max, entry.row + 1), 1);
      const poaTop = Math.max(y + 14, BOTTOM - 64 - Math.max(0, signatureRows - 1) * rowGap);
      doc.setDrawColor(...GRID);
      doc.setLineWidth(0.3);
      doc.setFontSize(9);
      doc.setTextColor(...BLACK);
      const rightEdge = PAGE_WIDTH - MARGIN;
      placed.forEach((entry) => {
        const isRight = entry.column === 2;
        const lineY = poaTop + entry.row * rowGap;
        if (isRight) {
          doc.line(rightEdge - 52, lineY, rightEdge, lineY);
          doc.setFont("times", "bold");
          doc.text(entry.name, rightEdge, lineY + 5, { align: "right" });
          doc.setFont("times", "normal");
          doc.text(entry.designation, rightEdge, lineY + 10, { align: "right" });
        } else {
          const x = columns[entry.column];
          doc.line(x, lineY, x + 52, lineY);
          doc.setFont("times", "bold");
          doc.text(entry.name, x, lineY + 5);
          doc.setFont("times", "normal");
          doc.text(entry.designation, x, lineY + 10);
        }
      });
      const companyY = poaTop + (signatureRows - 1) * rowGap + 17;
      doc.setFont("times", "normal");
      doc.text("For & Behalf of:", rightEdge, companyY, { align: "right" });
      doc.setFont("times", "bold");
      doc.text(blankValue(partner.companyName), rightEdge, companyY + 6, { align: "right" });
      }

      if (form === "declaration") {
      // Declaration
      newPage();
      y = drawLetterhead(profile);
      dateAtTop(y);
      y += 9;
      y = centered("RE: DECLARATION BY THE BIDDER.", y, 10);
      y += 7;
      y = inlineField("Name of the Contract:", data.contractName, y);
      y += 2;
      y = inlineField("Invitation For Bid No.:", data.ifbNo, y);
      y += 10;
      doc.setFont("times", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...BLACK);
      doc.text("To,", MARGIN, y);
      y += 5;
      y = paragraph(cleanValue(data.procuringEntity), y, { size: 9, bold: true });
      y += 10;
      y = paragraph(`We ${blankValue(partner.companyName)} here by Represent that, we have gone through and understood the bidding document and that our bid has been prepared accordingly in compliance with the requirement stipulated in said document.`, y, { size: 9 });
      y += 6;
      y = paragraph("We are submitting master index of bidding document as part of our bid signed and stamped on each paper in token of our acceptance to the above mention bid document. We undertake that bidding document shall be deemed to form part of our bid and in the event of award of work to us. The same shall be considered for constitution of contract agreement. Further, we shall sign and stamp each page of bid document as a token of acceptance and as a part of contract agreement in the event of award of contract to us.", y, { size: 9 });
      y += 6;
      y = paragraph("We further conform that we have indicated price in schedule of rates, considering detailed description of items given in schedule of rates. We confirm that rate quoted by us included price for all works/activities/supply etc. As mention in item description in the item in schedule of rates (with detailed item description) which has been issued to us in hard copy of schedule of rates.", y, { size: 9 });
      y += 6;
      y = paragraph("Moreover, We would like to declare ourselves that our Firm has never been declared as not ineligible for the procurement proceedings, do not have any conflicts of self interest in the proposed procurement proceedings and we have not been punished by any authority in the related profession or business till date.", y, { size: 9 });
      simpleSignature(y + 30, signProfile);
      }

      if (form === "eli3") {
      // ELI-3
      newPage();
      y = drawLetterhead(profile);
      y += 4;
      y = centered("Form ELI – 3: Bidder’s Running Contracts", y, 10);
      y += 4;
      y = centered("Bidder’s Running Contracts", y, 10);
      y += 5;
      const runningBody = partner.runningContractsStatus === "none"
        ? [["NONE", "NONE", "NONE", "NONE", "NONE", "NONE"]]
        : partner.runningContracts.length > 0
          ? partner.runningContracts.map((row) => [blankValue(row.officeName), blankValue(row.contractId), blankValue(row.sourceOfFund), blankValue(row.acceptanceDate), blankValue(row.takingOverDate), blankValue(row.status)])
          : [["", "", "", "", "", ""]];
      y = drawTable(y, ["Name of office", "Contract Identification no.", "Source of Fund", "Date of issuance of Letter of Acceptance", "Date of issuance of Taking Over Certificate", "Status of contract"], runningBody, { 0: { cellWidth: 34 }, 1: { cellWidth: 34 }, 2: { cellWidth: 22 }, 3: { cellWidth: 31 }, 4: { cellWidth: 34 }, 5: { cellWidth: 24 } }, { fontSize: 7.2, headFontSize: 6.7 });
      simpleSignature(y + 30, signProfile);
      }
    };

    const partnersToRender =
      partnerDocumentIndexes !== null
        ? partnerDocumentIndexes
            .filter((index) => index >= 0 && index < allPartners.length)
            .map((index) => allPartners[index])
        : partnerIndexFilter !== null
          ? allPartners.filter((_, index) => index === partnerIndexFilter)
          : allPartners;
    const renderForms = (forms: FormKey[]) => {
      partnersToRender.forEach((partner, index) => {
        const originalIndex = allPartners.indexOf(partner);
        forms.forEach((form) =>
          renderPartnerForm(partner, originalIndex >= 0 ? originalIndex : index, form),
        );
      });
    };

    if (wantsPartnerPoaDeclarations) {
      renderForms(sectionForm ? [sectionForm] : ["poa", "declaration"]);
    }

    if (wantsJvEli1) {
      const representativePartner =
        data.partners.find((partner) => partner.id === data.jvRepresentativePartnerId) ??
        allPartners[0];
      drawEli1({
        letterhead: jvLetterhead,
        jointVentureName: data.jvName,
        legalName: blankValue(repCompany) || representativePartner?.companyName || data.jvName,
        partnerNames: allPartners.map((partner) => partner.companyName),
        country: representativePartner?.country || "Nepal",
        constitutionYear: representativePartner?.constitutionYear || "",
        address: representativePartner?.address || data.jvAddress,
        representative: contactLines(
          jvRepresentativeName,
          representativePartner?.address || data.jvAddress,
          representativePartner?.phone || data.jvPhone,
          representativePartner?.fax || "",
          representativePartner?.email || data.jvEmail,
        ),
        employerSsfNo: representativePartner?.employerSsfNo || "",
      });
    }

    if (wantsJvEli2) {
      drawJvEli2();
    }

    if (wantsPartnerEli3) {
      renderForms(["eli3"]);
    }
  }

  return doc.output("blob") as Blob;
}

export type BidSubmissionPdfView = {
  url: string;
  filename: string;
};

export type BidSubmissionPdfSection = {
  key: string;
  label: string;
  url: string;
  filename: string;
};

function makeView(blob: Blob, filename: string): BidSubmissionPdfView {
  return { url: URL.createObjectURL(blob), filename };
}

function sectionFileName(name: string) {
  const safe = name.replace(/[\\/:*?"<>|]+/g, "-").trim() || "document";
  return `${safe}.pdf`;
}

export async function createBidSubmissionPdfView(
  data: BidSubmissionData,
): Promise<BidSubmissionPdfView> {
  const blob = await createBidSubmissionPdfBlob(data, "full");
  return makeView(blob, bidFileName(data));
}

export async function createBidSubmissionPdfSections(
  data: BidSubmissionData,
): Promise<BidSubmissionPdfSection[]> {
  const full = await createBidSubmissionPdfView(data);

  if (data.mode !== "jv") {
    const defs: Array<{
      key: string;
      label: string;
      section: PdfSection;
    }> = [
      { key: "loa", label: "Letter of Bid", section: "loa" },
      { key: "poa", label: "Power of Attorney", section: { form: "poa" } },
      {
        key: "declaration",
        label: "Declaration by the Bidder",
        section: { form: "declaration" },
      },
      {
        key: "eli1",
        label: "Form ELI-1: Bidder's Information",
        section: { form: "eli1" },
      },
      {
        key: "eli3",
        label: "Form ELI-3: Running Contracts",
        section: { form: "eli3" },
      },
    ];

    const sections = await Promise.all(
      defs.map(async ({ key, label, section }) => ({
        key,
        label,
        ...makeView(
          await createBidSubmissionPdfBlob(data, section),
          sectionFileName(label),
        ),
      })),
    );

    return [...sections, { key: "full", label: "Full bid package", ...full }];
  }

  const defs: Array<{
    key: string;
    label: string;
    section: PdfSection;
    filename: string;
  }> = [
    {
      key: "loa",
      label: "Letter of Bid",
      section: "loa",
      filename: "Letter of Bid",
    },
    {
      key: "jv-core",
      label: "JV Agreement and JV POA",
      section: "jv-core",
      filename: "JV Agreement and JV POA",
    },
  ];

  const partnerInfo = data.partners.map((partner, index) => ({
    role:
      index === 0 ? "Lead Partner" : index === 1 ? "Sub Partner" : "Third Partner",
    name: partner.shortName?.trim() || partner.companyName?.trim() || "",
    index,
  }));

  partnerInfo.forEach(({ role, name, index }) => {
    defs.push({
      key: `${role.toLowerCase().replace(/\s+/g, "-")}-document`,
      label: `${role} Document`,
      section: { partnerDocuments: [index] },
      filename: `${role} Document${name ? ` ${name}` : ""}`,
    });
  });

  defs.push({
    key: "eli-forms",
    label: "ELI Forms",
    section: "eli-forms",
    filename: "ELI Forms",
  });

  const sections = await Promise.all(
    defs.map(async ({ key, label, section, filename }) => ({
      key,
      label,
      ...makeView(
        await createBidSubmissionPdfBlob(data, section),
        sectionFileName(filename),
      ),
    })),
  );

  return [...sections, { key: "full", label: "Full bid package", ...full }];
}
