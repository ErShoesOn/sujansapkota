import type { Metadata } from "next";
import { CheckCircle2, FileText, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FAQ } from "@/components/ui/FAQ";
import { BidSubmissionBuilder } from "@/components/bid-builder/BidSubmissionBuilder";
import { JsonLd } from "@/components/seo/JsonLd";
import { createMetadata } from "@/lib/metadata";
import { faqSchema } from "@/lib/schema";

export const metadata: Metadata = createMetadata({
  title: "Bid Submission Document | Public Procurement Nepal",
  description:
    "Prepare a Single Stage Single Envelope (1S1E) bid submission package for single firms or JV. Generate Letter of Bid, JV documents, Power of Attorney, Declaration and ELI-1, ELI-2 and ELI-3 forms. Your draft stays in your browser.",
  path: "/tools/bid-submission-document",
});

const builderFaqs = [
  {
    question: "Which documents does the Bid Submission Document tool prepare?",
    answer:
      "For a single firm it prepares the Single Stage Single Envelope (1S1E) set: Letter of Bid, Power of Attorney, Declaration by the Bidder, Form ELI-1 and Form ELI-3 for running contracts. For a JV the PDFs are grouped as Letter of Bid; JV Agreement and JV POA; Lead Partner Document; Sub Partner Document; and ELI Forms containing ELI-1, a single-page ELI-2 sheet and ELI-3 for each partner.",
  },
  {
    question: "Can I use it for a Joint Venture (JV)?",
    answer:
      "Yes. Select JV, enter the JV details and authorized representative, then add each partner's company details, board members and running contracts. Downloads are grouped into the JV agreement/POA PDF, one document per partner, and a combined ELI Forms PDF.",
  },
  {
    question: "Does the tool use my document format?",
    answer:
      "Yes. The package follows the fixed format used in the bid submission documents, including the form order and declarations. The priced BOQ, bid security and supporting documents must still be attached separately.",
  },
  {
    question: "Can I show the bid price as per BOQ?",
    answer:
      "Yes. Select As per BOQ and the Letter of Bid will state that the bid price is the amount indicated in the Bill of Quantities. You can also enter a specific amount and the builder will write it in figures and words.",
  },
  {
    question: "Is my draft uploaded anywhere?",
    answer:
      "No. The draft is saved only in your browser using local storage. The generated PDF is created in your browser and is not uploaded to a server.",
  },
  {
    question: "Is the generated PDF ready to submit?",
    answer:
      "No. It is a draft package. Check every entry against the bidding document, its addenda, the priced BOQ and the current e-GP requirements, then sign, stamp and attach the remaining documents before submission.",
  },
];

const beforeYouStart = [
  {
    title: "What you need",
    icon: FileText,
    items: [
      "Procuring entity, contract name, IFB and bid date",
      "Single firm: company, signatory and board details",
      "JV: JV details, authorized representative and each partner's details",
      "Running contract information",
    ],
  },
  {
    title: "What it produces",
    icon: CheckCircle2,
    items: [
      "Letter of Bid with declarations (a) to (r)",
      "JV Agreement and JV POA in one PDF (JV mode)",
      "One Lead/Sub/Third Partner Document per firm (JV mode)",
      "Combined ELI Forms PDF: ELI-1, ELI-2 and ELI-3",
    ],
  },
  {
    title: "What it does not replace",
    icon: ShieldCheck,
    items: [
      "The bidding document and its addenda",
      "The priced Bill of Quantities",
      "The bid security instrument",
      "Registration, tax and technical documents",
    ],
  },
];

export default function BidSubmissionBuilderPage() {
  return (
    <>
      <JsonLd value={faqSchema(builderFaqs)} />

      <PageHeader
        eyebrow="Bid submission"
        title="Bid Submission Document"
        description="Prepare a Single Stage Single Envelope (1S1E) bid package for a single firm or a JV. Fill the details, review the forms and export one merged PDF. Your draft stays in this browser."
        breadcrumbs={[
          { name: "Tools", path: "/tools" },
          { name: "Bid Submission Document", path: "/tools/bid-submission-document" },
        ]}
      />

      <section className="bg-cream py-16 sm:py-20">
        <BidSubmissionBuilder />
      </section>

      <section className="bg-surface py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Before you start"
            title="What the tool covers"
            description="A quick check of the inputs, the output and the limits of the tool."
          />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {beforeYouStart.map((group) => {
              const Icon = group.icon;
              return (
                <div
                  key={group.title}
                  className="rounded-2xl border border-line bg-cream p-6 shadow-soft"
                >
                  <Icon
                    aria-hidden="true"
                    className="h-6 w-6 text-gold-600"
                  />
                  <h3 className="mt-4 text-lg font-bold tracking-tight text-ink">
                    {group.title}
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="flex gap-2 text-sm leading-relaxed text-charcoal/85"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      <section className="bg-cream py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <SectionHeading
            eyebrow="Common questions"
            title="Questions about the bid package"
            description="How the builder works and what you still need to check."
          />
          <FAQ items={builderFaqs} />
        </Container>
      </section>
    </>
  );
}
