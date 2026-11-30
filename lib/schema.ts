import { site } from "./site";

export type BreadcrumbItem = { name: string; path: string };

const personId = `${site.url}/#person`;
const webSiteId = `${site.url}/#website`;
const organizationId = `${site.url}/#organization`;

function absolute(path: string) {
  return new URL(path, `${site.url}/`).toString();
}

export function personSchema() {
  return {
    "@type": "Person",
    "@id": personId,
    name: site.name,
    alternateName: ["Sujan Sapkota", "Er. Sujan Sapkota"],
    url: site.url,
    jobTitle: site.role,
    email: site.contact.email,
    telephone: site.contact.phoneUrl,
    sameAs: [site.youtubeUrl, site.facebookUrl, site.tiktokUrl],
    description:
      "Public Procurement Consultant with 10+ years of experience helping contractors and businesses navigate Nepal's public procurement system.",
    knowsAbout: [
      "Public Procurement in Nepal",
      "Tendering and Bid Preparation",
      "e-GP and Bolpatra",
      "Contract Management",
      "Procurement Training",
      "Average Bid Calculation",
      "Nepal Public Procurement Act and Regulations",
    ],
    hasCredential: [
      {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "degree",
        name: "MBA (Project Management)",
      },
      {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "degree",
        name: "Bachelor in Engineering",
      },
    ],
    worksFor: {
      "@type": "Organization",
      "@id": organizationId,
      name: site.name,
      url: site.url,
      sameAs: [site.youtubeUrl, site.facebookUrl, site.tiktokUrl],
    },
  };
}

export function webSiteSchema() {
  return {
    "@type": "WebSite",
    "@id": webSiteId,
    name: site.name,
    alternateName: "Sujan Sapkota",
    url: site.url,
    description: site.description,
    inLanguage: "en",
    publisher: { "@id": personId },
  };
}

export function siteGraphSchema() {
  return {
    "@context": "https://schema.org",
    "@graph": [personSchema(), webSiteSchema()],
  };
}

export function breadcrumbSchema(items: BreadcrumbItem[]) {
  const list = [
    { name: "Home", path: "/" },
    ...items.filter((item) => item.path !== "/"),
  ];

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: list.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

export function itemListSchema({
  name,
  path,
  items,
}: {
  name: string;
  path: string;
  items: { name: string; path: string }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${absolute(path)}#items`,
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: absolute(item.path),
    })),
  };
}

export function serviceSchema({
  name,
  description,
  path,
}: {
  name: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${absolute(path)}#service`,
    name,
    description,
    url: absolute(path),
    provider: {
      "@id": personId,
      "@type": "Person",
      name: site.name,
      url: site.url,
    },
    areaServed: {
      "@type": "Country",
      name: "Nepal",
    },
  };
}

export function articleSchema(article: {
  title: string;
  description: string;
  slug: string;
  publishedAt: string;
  updatedAt?: string | null;
  author: string;
  category?: string;
  keywords?: string[];
  imageAlt?: string | null;
}) {
  const url = absolute(`/blog/${article.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": url,
    headline: article.title,
    description: article.description,
    mainEntityOfPage: url,
    url,
    image: absolute("/opengraph-image"),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    articleSection: article.category,
    keywords: article.keywords?.join(", "),
    author: {
      "@id": personId,
      "@type": "Person",
      name: article.author,
      url: site.url,
      jobTitle: site.role,
    },
    publisher: {
      "@id": personId,
      "@type": "Person",
      name: site.name,
      url: site.url,
    },
    inLanguage: "en",
  };
}

export function faqSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export function videoSchema(video: {
  title: string;
  description: string;
  videoId: string;
  publishedAt: string;
  thumbnailUrl: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: video.title,
    description: video.description,
    thumbnailUrl: video.thumbnailUrl,
    uploadDate: video.publishedAt,
    embedUrl: `https://www.youtube-nocookie.com/embed/${video.videoId}`,
    url: `https://www.youtube.com/watch?v=${video.videoId}`,
  };
}
