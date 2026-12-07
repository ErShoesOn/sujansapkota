import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FAQ } from "@/components/ui/FAQ";
import { BidCapacityCalculator } from "@/components/bid-capacity/BidCapacityCalculator";
import { JsonLd } from "@/components/seo/JsonLd";
import { createMetadata } from "@/lib/metadata";
import { faqSchema } from "@/lib/schema";

export const metadata: Metadata = createMetadata({
  title: "Bid Capacity Calculator | Public Procurement Nepal",
  description:
    "Calculate bid capacity for Nepal public procurement using A (average annual construction turnover) and B (existing commitments). Supports single entity and JV checks.",
  path: "/tools/bid-capacity-calculator",
});

const faqs = [
  {
    question: "How is bid capacity calculated?",
    answer:
      "This calculator uses the common form: Bid Capacity = (5 × A) − B, where A is the average annual construction turnover (from the best 3 years of the last 10 entered fiscal years, adjusted by price adjustment factors) and B is the annual value of existing commitments/ongoing works to be completed.",
  },
  {
    question: "How is B (existing commitments) calculated?",
    answer:
      "For each ongoing contract, the tool estimates months to complete outstanding works from the contract date, duration, and bid invitation date, then calculates monthly cash flow and annualizes it (B = 12 × total monthly cash flow). This follows the sample commitment form structure.",
  },
  {
    question: "Does this support JV bidders?",
    answer:
      "Yes. You can add JV partners and the tool shows each partner's capacity plus combined/40%/25% requirement checks. Always confirm the exact qualification criteria in the specific bidding document.",
  },
];

export default function BidCapacityCalculatorPage() {
  return (
    <>
      <JsonLd value={faqSchema(faqs)} />
      <PageHeader
        eyebrow="Calculator"
        title="Bid capacity calculator"
        description="Calculate bid capacity from annual construction turnover (A) and existing commitments (B). Supports single-entity and JV checks."
        breadcrumbs={[
          { name: "Tools", path: "/tools" },
          { name: "Bid Capacity Calculator", path: "/tools/bid-capacity-calculator" },
        ]}
      />

      <section className="bg-cream py-16 sm:py-20">
        <BidCapacityCalculator />
      </section>

      <section className="bg-surface py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <SectionHeading
            eyebrow="Common questions"
            title="Questions about bid capacity"
            description="How this calculator applies the sample bid-capacity form."
          />
          <FAQ items={faqs} />
        </Container>
      </section>
    </>
  );
}
