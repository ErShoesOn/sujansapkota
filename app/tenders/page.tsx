import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/layout/PageHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { TenderBrowser } from "@/components/tenders/TenderBrowser";
import { getBolpatraFeed } from "@/lib/bolpatra";
import { createMetadata } from "@/lib/metadata";
import { breadcrumbSchema } from "@/lib/schema";

export const revalidate = 3600;

export const metadata: Metadata = createMetadata({
  title: "Bolpatra Tender Notices in Nepal | Er Sujan Sapkota",
  description:
    "Browse published tender notices from Nepal e-GP Bolpatra. Filter by envelope procedure, category, status and district, and open each notice on the official portal.",
  path: "/tenders",
});

const breadcrumbs = [{ name: "Tenders", path: "/tenders" }];

export default async function TendersPage() {
  const feed = await getBolpatraFeed();

  return (
    <>
      <PageHeader
        eyebrow="Bolpatra tenders"
        title="Published tender notices"
        description="Search tender notices published on Nepal e-GP. Filter by envelope procedure, category, status and district, then open the official notice on Bolpatra."
        breadcrumbs={breadcrumbs}
      >
        <p className="mt-6 text-sm text-muted">
          Live feed from the official Bolpatra e-GP portal, refreshed hourly.
          Always verify details on Bolpatra before submitting.
        </p>
      </PageHeader>

      <section className="bg-cream py-12 sm:py-16">
        <Container>
          <TenderBrowser feed={feed} />
        </Container>
      </section>

      <JsonLd value={breadcrumbSchema(breadcrumbs)} />
    </>
  );
}
