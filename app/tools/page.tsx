import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/layout/PageHeader";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FAQ } from "@/components/ui/FAQ";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqSchema, itemListSchema } from "@/lib/schema";
import { createMetadata } from "@/lib/metadata";

export const metadata: Metadata = createMetadata({
  title: "Tools | Public Procurement Nepal",
  description:
    "Practical public procurement tools for Nepal, including the Bid Submission Document builder, bid capacity calculator, live Bolpatra tender search and the average bid calculator with the 30% low-bid check.",
  path: "/tools",
});

const breadcrumbs = [{ name: "Tools", path: "/tools" }];

type Tool = {
  slug: string;
  title: string;
  summary: string;
  scope: string[];
  href?: string;
};

const tools: Tool[] = [
  {
    slug: "average-bid-calculator",
    href: "/tools/average-bid-calculator",
    title: "Average Bid Calculator",
    summary:
      "Apply Nepal's 30% low-bid rule and the engineer's estimate check, then find the responsive-bid average and winner.",
    scope: ["30% low-bid check", "Above-estimate rejection", "PDF result"],
  },
  {
    slug: "bid-submission-document",
    href: "/tools/bid-submission-document",
    title: "Bid Submission Document",
    summary:
      "Prepare a Single Stage Single Envelope (1S1E) bid package for a single firm or a JV and export one merged PDF. Your draft stays in this browser.",
    scope: ["Single firm or JV", "Single merged PDF", "Browser-only draft"],
  },
  {
    slug: "tender-search",
    href: "/tenders",
    title: "Tender Search",
    summary:
      "Search live Bolpatra notices by keyword, category, envelope procedure, status, district and deadline.",
    scope: ["Live Bolpatra feed", "Filters by district", "Official notice links"],
  },
  {
    slug: "bid-capacity-calculator",
    href: "/tools/bid-capacity-calculator",
    title: "Bid Capacity Calculator",
    summary:
      "Calculate bid capacity using A (average annual construction turnover) and B (existing commitments). Supports single entity and JV requirement checks.",
    scope: ["A × 5 − B", "Single or JV", "Commitment (B) check"],
  },
];

const toolFaqs = [
  {
    question: "How does the average bid calculator work?",
    answer:
      "Enter the engineer's estimate and the submitted bid prices. The tool rejects bids above the estimate and bids more than 30% below it, averages only the remaining responsive bids, and treats the bid closest to that average as the winner. Identical closest bids are flagged as a tie.",
  },
  {
    question: "What does the Bid Submission Document tool prepare?",
    answer:
      "For a single firm it prepares the fixed Single Stage Single Envelope (1S1E) set: Letter of Bid, Power of Attorney, Declaration by the Bidder, Form LIT-1 for pending litigation and Form ELI-3 for running contracts. For a JV it also includes the JV Agreement, JV Power of Attorney, and separate company forms for each partner. It exports one merged PDF and keeps the draft in your browser.",
  },
  {
    question: "How does the bid capacity calculator work?",
    answer:
      "Enter the required bid capacity, invitation date, turnover (A), and ongoing commitments (B). The tool calculates Bid Capacity = (5 × A) − B and checks the result for a single entity or JV (combined, 40%, and 25% rules).",
  },
  {
    question: "Does using a tool guarantee a tender award?",
    answer:
      "No. Evaluation and award decisions belong to the procuring entity. These tools help you check numbers and find notices; they do not guarantee any outcome.",
  },
  {
    question: "Where do the tender notices come from?",
    answer:
      "Tender Search shows published notices from the official Bolpatra e-GP portal and links to the original notice. Always verify the details on Bolpatra before submitting.",
  },
];

export default function ToolsPage() {
  return (
    <>
      <JsonLd
        value={[
          itemListSchema({
            name: "Public procurement tools",
            path: "/tools",
            items: tools.map((tool) => ({ name: tool.title, path: tool.href ?? `/tools#${tool.slug}` })),
          }),
          faqSchema(toolFaqs),
        ]}
      />

      <PageHeader
        eyebrow="Tools"
        title="Tools"
        description="Practical tools for contractors working with public tenders in Nepal. More tools will be added here over time."
        breadcrumbs={breadcrumbs}
      />

      <section className="bg-cream py-16 sm:py-20">
        <Container>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool, index) => {
              const content = (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-display text-3xl font-semibold text-gold-600">
                      0{index + 1}
                    </span>
                    {tool.href ? (
                      <ArrowRight
                        aria-hidden="true"
                        className="h-5 w-5 text-muted transition-all group-hover:translate-x-1 group-hover:text-gold-600"
                      />
                    ) : (
                      <span className="rounded-full bg-gold-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-gold-700">
                        Coming soon
                      </span>
                    )}
                  </div>
                  <h2 className="mt-4 text-xl font-bold leading-snug tracking-tight">
                    {tool.title}
                  </h2>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">
                    {tool.summary}
                  </p>
                  <ul className="mt-5 space-y-2 border-t border-line pt-4">
                    {tool.scope.map((item) => (
                      <li key={item} className="flex gap-2 text-xs text-charcoal/80">
                        <CheckCircle2
                          aria-hidden="true"
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              );

              const baseClass =
                "flex h-full flex-col rounded-2xl border border-line bg-surface p-7 shadow-soft";

              if (!tool.href) {
                return (
                  <div key={tool.slug} id={tool.slug} className={baseClass}>
                    {content}
                  </div>
                );
              }

              return (
                <Link
                  key={tool.slug}
                  id={tool.slug}
                  href={tool.href}
                  className={`group ${baseClass} transition-all duration-200 hover:-translate-y-1 hover:border-gold-400/60 hover:shadow-card`}
                >
                  {content}
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      <section className="bg-surface py-16 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <SectionHeading
            eyebrow="Common questions"
            title="Questions about these tools"
            description="Short answers to help you use the tools correctly."
          />
          <FAQ items={toolFaqs} />
        </Container>
      </section>
    </>
  );
}
