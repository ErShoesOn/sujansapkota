import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/layout/PageHeader";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllArticles } from "@/lib/content";
import { createMetadata } from "@/lib/metadata";
import { itemListSchema } from "@/lib/schema";

export const metadata: Metadata = createMetadata({
  title: "Blog | Public Procurement Guides for Nepal",
  description:
    "Articles, guides and practical notes on public procurement in Nepal — e-GP, Bolpatra, tender preparation and contract management.",
  path: "/blog",
});

export default function BlogPage() {
  const articles = getAllArticles().map(({ slug, title, description, category, publishedAt }) => ({
    slug,
    title,
    description,
    category,
    publishedAt,
  }));

  return (
    <>
      <JsonLd
        value={itemListSchema({
          name: "Public procurement articles",
          path: "/blog",
          items: articles.map((article) => ({
            name: article.title,
            path: `/blog/${article.slug}`,
          })),
        })}
      />

      <PageHeader
        eyebrow="Articles"
        title="Blog"
        description="Articles, guides and practical notes on public procurement in Nepal — e-GP, Bolpatra, tender preparation and contract management."
        breadcrumbs={[{ name: "Blog", path: "/blog" }]}
      />

      <section className="bg-cream py-16 sm:py-20">
        <Container>
          {articles.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => (
                <ArticleCard key={article.slug} article={article} headingLevel="h2" />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-line bg-surface p-8 text-sm text-muted">
              Articles are being prepared. Please check back soon.
            </p>
          )}
        </Container>
      </section>
    </>
  );
}
