import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FAQ } from "@/components/ui/FAQ";
import { AverageBidCalculator } from "@/components/calculator/AverageBidCalculator";
import { JsonLd } from "@/components/seo/JsonLd";
import { createMetadata } from "@/lib/metadata";
import { faqSchema } from "@/lib/schema";

export const metadata: Metadata = createMetadata({
  title: "Average Bid Calculator | Public Procurement Nepal",
  description:
    "Calculate the average of responsive bids using an automatic 30% low-bid check and rejection of bids above the engineer's estimate, identify the winner, see how far the winning bid is below the estimate and view the result as a PDF.",
  path: "/tools/average-bid-calculator",
});

const calculatorFaqs = [
  {
    question: "What does the average bid calculator check automatically?",
    answer:
      "It rejects any bid above the engineer's estimate and any bid more than 30% below the estimate. Only the remaining responsive bids are counted in the average.",
  },
  {
    question: "How is the winner selected?",
    answer:
      "The responsive bid closest to the rounded average is shown as the winner. If two bids are equally close, the lower bid is preferred; if two identical bids are equally close, the result is flagged as a tie.",
  },
  {
    question: "Does the calculator decide the tender award?",
    answer:
      "No. It is a checking and learning tool. The procuring entity evaluates bids and decides the award under the tender document and applicable rules.",
  },
];

export default function AverageBidCalculatorPage() {
  return (
    <>
      <JsonLd value={faqSchema(calculatorFaqs)} />
      <PageHeader
        eyebrow="Calculator"
        title="Average bid calculator"
        description="Apply the automatic 30% low-bid check and rejection of bids above the estimate, calculate the average, identify the winner, see how far below the estimate the winning bid is and view the result as PDF."
        breadcrumbs={[
          { name: "Tools", path: "/tools" },
          { name: "Average Bid Calculator", path: "/tools/average-bid-calculator" },
        ]}
      />

      <section className="bg-cream py-16 sm:py-20">
        <AverageBidCalculator />
      </section>

      <section className="bg-surface py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <SectionHeading
            eyebrow="Common questions"
            title="Questions about the calculation"
            description="The rules applied by this calculator, in plain language."
          />
          <FAQ items={calculatorFaqs} />
        </Container>
      </section>
    </>
  );
}
