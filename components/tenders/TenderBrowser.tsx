"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import type { BolpatraFeed, TenderNotice } from "@/lib/bolpatra";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

type SortKey =
  | "published-desc"
  | "published-asc"
  | "deadline-asc"
  | "deadline-desc"
  | "reference-asc"
  | "reference-desc"
  | "title-asc"
  | "title-desc";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "published-desc", label: "Published: newest first" },
  { value: "published-asc", label: "Published: oldest first" },
  { value: "deadline-asc", label: "Deadline: earliest first" },
  { value: "deadline-desc", label: "Deadline: latest first" },
  { value: "reference-asc", label: "IFB No.: A–Z" },
  { value: "reference-desc", label: "IFB No.: Z–A" },
  { value: "title-asc", label: "Project name: A–Z" },
  { value: "title-desc", label: "Project name: Z–A" },
];

const statusLabels: Record<string, string> = {
  PUBLISHED: "Open",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

function statusLabel(status: string) {
  return statusLabels[status] ?? status;
}

function statusStyles(status: string) {
  if (status === "PUBLISHED") {
    return "bg-emerald-50 text-emerald-800 ring-emerald-600/20";
  }
  if (status === "CANCELLED") {
    return "bg-red-50 text-red-800 ring-red-600/20";
  }
  return "bg-slate-100 text-slate-700 ring-slate-500/20";
}

function formatCheckedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return `${new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date)} NST`;
}

function timeValue(value: string) {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function deadlineRemaining(deadlineIso: string, now: number) {
  const deadline = new Date(deadlineIso).getTime();
  if (Number.isNaN(deadline)) return null;

  const difference = deadline - now;
  if (difference <= 0) {
    return { label: "Deadline passed", tone: "expired" as const };
  }

  const days = Math.ceil(difference / 86_400_000);
  if (days <= 0) {
    return { label: "Less than 1 day left", tone: "soon" as const };
  }

  return {
    label: days === 1 ? "1 day left" : `${days} days left`,
    tone: days <= 2 ? ("soon" as const) : ("upcoming" as const),
  };
}

function remainingStyles(tone: "upcoming" | "soon" | "expired") {
  if (tone === "expired") return "text-red-700";
  if (tone === "soon") return "text-amber-700";
  return "text-muted";
}

function DeadlineRemaining({
  deadlineIso,
  now,
}: {
  deadlineIso: string;
  now: number;
}) {
  const remaining = deadlineRemaining(deadlineIso, now);
  if (!remaining) return null;

  return (
    <p
      className={cn(
        "mt-0.5 text-[11px] font-medium",
        remainingStyles(remaining.tone),
      )}
    >
      {remaining.label}
    </p>
  );
}

function sortNotices(notices: TenderNotice[], sort: SortKey) {
  const sorted = [...notices];

  switch (sort) {
    case "published-desc":
      return sorted.sort(
        (a, b) => timeValue(b.publishedAtIso) - timeValue(a.publishedAtIso),
      );
    case "published-asc":
      return sorted.sort(
        (a, b) => timeValue(a.publishedAtIso) - timeValue(b.publishedAtIso),
      );
    case "deadline-asc":
      return sorted.sort(
        (a, b) => timeValue(a.deadlineAtIso) - timeValue(b.deadlineAtIso),
      );
    case "deadline-desc":
      return sorted.sort(
        (a, b) => timeValue(b.deadlineAtIso) - timeValue(a.deadlineAtIso),
      );
    case "reference-asc":
      return sorted.sort((a, b) => a.reference.localeCompare(b.reference));
    case "reference-desc":
      return sorted.sort((a, b) => b.reference.localeCompare(a.reference));
    case "title-asc":
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
    case "title-desc":
      return sorted.sort((a, b) => b.title.localeCompare(a.title));
    default:
      return sorted;
  }
}

function pageWindow(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  const visible = [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const result: Array<number | "ellipsis"> = [];
  visible.forEach((page, index) => {
    if (index > 0 && page - visible[index - 1] > 1) {
      result.push("ellipsis");
    }
    result.push(page);
  });

  return result;
}

const selectClassName =
  "h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy-900 transition-colors hover:border-navy-600 focus:border-gold-500 focus:outline-none";

export function TenderBrowser({ feed }: { feed: BolpatraFeed }) {
  const [query, setQuery] = useState("");
  const [envelope, setEnvelope] = useState("all");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [district, setDistrict] = useState("all");
  const [sort, setSort] = useState<SortKey>("published-desc");
  const [page, setPage] = useState(1);
  const [now, setNow] = useState(() => new Date(feed.fetchedAt).getTime());

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [feed.fetchedAt]);

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          feed.notices
            .map((notice) => notice.category)
            .filter((value) => value && value !== "—"),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [feed.notices],
  );

  const statusOptions = useMemo(() => {
    const order = ["PUBLISHED", "CLOSED", "CANCELLED"];
    return Array.from(
      new Set(feed.notices.map((notice) => notice.status).filter(Boolean)),
    ).sort((a, b) => {
      const aIndex = order.indexOf(a);
      const bIndex = order.indexOf(b);
      if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });
  }, [feed.notices]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const districtNeedle = district === "all" ? "" : district.toLocaleLowerCase();

    const matches = feed.notices.filter((notice) => {
      if (needle) {
        const haystack = [
          notice.title,
          notice.reference,
          notice.officeName,
          notice.location,
          notice.category,
        ]
          .join(" ")
          .toLocaleLowerCase();
        if (!haystack.includes(needle)) return false;
      }

      if (envelope === "two" && notice.envelopeProcedure !== "Two envelopes") {
        return false;
      }
      if (envelope === "single" && notice.envelopeProcedure !== "Single envelope") {
        return false;
      }
      if (category !== "all" && notice.category !== category) return false;
      if (status !== "all" && notice.status !== status) return false;
      if (
        districtNeedle &&
        notice.district !== district &&
        ![
          notice.location,
          notice.title,
          notice.officeName,
          notice.reference,
        ]
          .join(" ")
          .toLocaleLowerCase()
          .includes(districtNeedle)
      ) {
        return false;
      }

      return true;
    });

    return sortNotices(matches, sort);
  }, [feed.notices, query, envelope, category, status, district, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageNotices = filtered.slice(start, start + PAGE_SIZE);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    envelope !== "all" ||
    category !== "all" ||
    status !== "all" ||
    district !== "all" ||
    sort !== "published-desc";

  function clearFilters() {
    setQuery("");
    setEnvelope("all");
    setCategory("all");
    setStatus("all");
    setDistrict("all");
    setSort("published-desc");
    setPage(1);
  }

  return (
    <div>
      <div className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-navy-900">
            <SlidersHorizontal aria-hidden="true" className="h-5 w-5 text-gold-600" />
            Filter notices
          </h2>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-sm text-sm font-semibold text-navy-700 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-navy-900"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="md:col-span-2 lg:col-span-3">
            <label
              htmlFor="tender-search"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Search
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              />
              <input
                id="tender-search"
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Project name, IFB No. or public entity"
                className="h-11 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy-900 placeholder:text-muted/80 hover:border-navy-600 focus:border-gold-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tender-category"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Procurement category
            </label>
            <select
              id="tender-category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className={selectClassName}
            >
              <option value="all">All categories</option>
              {categoryOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tender-envelope"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Envelope procedure
            </label>
            <select
              id="tender-envelope"
              value={envelope}
              onChange={(event) => {
                setEnvelope(event.target.value);
                setPage(1);
              }}
              className={selectClassName}
            >
              <option value="all">All envelopes</option>
              <option value="two">Two envelopes</option>
              <option value="single">Single envelope</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="tender-status"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Status
            </label>
            <select
              id="tender-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={selectClassName}
            >
              <option value="all">All statuses</option>
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {statusLabel(option)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tender-district"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              District
            </label>
            <select
              id="tender-district"
              value={district}
              onChange={(event) => {
                setDistrict(event.target.value);
                setPage(1);
              }}
              className={selectClassName}
            >
              <option value="all">All districts</option>
              {feed.districts.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tender-sort"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Sort by
            </label>
            <select
              id="tender-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as SortKey);
                setPage(1);
              }}
              className={selectClassName}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <div
          className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted"
          aria-live="polite"
        >
          <p>
            Showing{" "}
            <strong className="font-semibold text-navy-900">
              {filtered.length === 0 ? 0 : start + 1}–
              {Math.min(start + PAGE_SIZE, filtered.length)}
            </strong>{" "}
            of{" "}
            <strong className="font-semibold text-navy-900">
              {filtered.length.toLocaleString()}
            </strong>{" "}
            loaded notices
          </p>
          <p className="text-xs">
            Last checked {formatCheckedAt(feed.fetchedAt)}
            {feed.total > 0 && ` · Source lists ${feed.total.toLocaleString()} projects`}
          </p>
        </div>

        {feed.error ? (
          <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-soft">
            <p className="font-semibold text-navy-900">{feed.error}</p>
            <p className="mt-2 text-sm text-muted">
              Please check the official Bolpatra e-GP portal directly.
            </p>
            <a
              href="https://bolpatra.gov.np/projects"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-700 hover:text-navy-900"
            >
              Open Bolpatra projects
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
          </div>
        ) : pageNotices.length === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-soft">
            <p className="font-semibold text-navy-900">
              No notices match these filters.
            </p>
            <p className="mt-2 text-sm text-muted">
              Try a different search term or clear the filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-2xl border border-line bg-white shadow-soft md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse text-left">
                  <thead className="bg-navy-900 text-white">
                    <tr>
                      <th
                        scope="col"
                        className="w-[180px] px-4 py-3 text-xs font-semibold uppercase tracking-wide"
                      >
                        IFB No.
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-semibold uppercase tracking-wide"
                      >
                        Notice
                      </th>
                      <th
                        scope="col"
                        className="w-[140px] px-4 py-3 text-xs font-semibold uppercase tracking-wide"
                      >
                        Category
                      </th>
                      <th
                        scope="col"
                        className="w-[150px] px-4 py-3 text-xs font-semibold uppercase tracking-wide"
                      >
                        Envelope
                      </th>
                      <th
                        scope="col"
                        className="w-[170px] px-4 py-3 text-xs font-semibold uppercase tracking-wide"
                      >
                        Deadline
                      </th>
                      <th
                        scope="col"
                        className="w-[100px] px-4 py-3 text-xs font-semibold uppercase tracking-wide"
                      >
                        Status
                      </th>
                      <th
                        scope="col"
                        className="w-[88px] px-4 py-3 text-xs font-semibold uppercase tracking-wide"
                      >
                        Link
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageNotices.map((notice) => (
                      <tr
                        key={notice.id}
                        className="border-t border-line align-top transition-colors hover:bg-cream/70"
                      >
                        <td className="px-4 py-4">
                          <p className="font-mono text-xs font-semibold text-navy-900">
                            {notice.reference}
                          </p>
                          <p className="mt-1 text-[11px] text-muted">
                            Published {notice.publishedAt}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <a
                            href={notice.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${notice.title} on Bolpatra`}
                            className="font-semibold text-navy-900 hover:text-navy-700 hover:underline"
                          >
                            {notice.title}
                          </a>
                          <p className="mt-1 text-xs text-muted">{notice.officeName}</p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                            {notice.location}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-xs text-muted">
                          <p className="font-semibold text-navy-900">{notice.category}</p>
                          <p className="mt-1">{notice.method}</p>
                          <p className="mt-0.5 line-clamp-2">{notice.contractType}</p>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                              notice.envelopeProcedure === "Two envelopes"
                                ? "bg-gold-500/10 text-gold-600 ring-gold-500/25"
                                : "bg-slate-100 text-slate-700 ring-slate-500/20",
                            )}
                          >
                            {notice.envelopeProcedure}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-xs text-navy-900">
                          {notice.deadlineAt}
                          <DeadlineRemaining
                            deadlineIso={notice.deadlineAtIso}
                            now={now}
                          />
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                              statusStyles(notice.status),
                            )}
                          >
                            {statusLabel(notice.status)}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <a
                            href={notice.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${notice.reference} on Bolpatra`}
                            className="inline-flex items-center gap-1 rounded-sm text-xs font-semibold text-navy-700 hover:text-navy-900"
                          >
                            View
                            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <ul className="grid gap-4 md:hidden">
              {pageNotices.map((notice) => (
                <li
                  key={notice.id}
                  className="rounded-xl border border-line bg-white p-4 shadow-soft"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                        statusStyles(notice.status),
                      )}
                    >
                      {statusLabel(notice.status)}
                    </span>
                    <span className="text-[11px] font-medium text-muted">
                      {notice.category}
                    </span>
                  </div>

                  <a
                    href={notice.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View ${notice.title} on Bolpatra`}
                    className="mt-3 block font-semibold leading-snug text-navy-900 hover:text-navy-700 hover:underline"
                  >
                    {notice.title}
                  </a>
                  <p className="mt-1 font-mono text-xs text-muted">{notice.reference}</p>
                  <p className="mt-1 text-xs text-muted">{notice.officeName}</p>

                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div>
                      <dt className="text-muted">Envelope</dt>
                      <dd className="mt-0.5 font-medium text-navy-900">
                        {notice.envelopeProcedure}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Method</dt>
                      <dd className="mt-0.5 font-medium text-navy-900">
                        {notice.method}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted">Deadline</dt>
                      <dd className="mt-0.5 font-medium text-navy-900">
                        {notice.deadlineAt}
                        <DeadlineRemaining
                          deadlineIso={notice.deadlineAtIso}
                          now={now}
                        />
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted">Location</dt>
                      <dd className="mt-0.5 font-medium text-navy-900">
                        {notice.location}
                      </dd>
                    </div>
                  </dl>

                  <a
                    href={notice.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-700 hover:text-navy-900"
                  >
                    View on Bolpatra
                    <ExternalLink aria-hidden="true" className="h-4 w-4" />
                  </a>
                </li>
              ))}
            </ul>

            <nav
              aria-label="Tender results pages"
              className="mt-6 flex flex-wrap items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={currentPage === 1}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-sm font-semibold text-navy-900 transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                Previous
              </button>

              <div className="flex items-center gap-1">
                {pageWindow(currentPage, totalPages).map((item, index) =>
                  item === "ellipsis" ? (
                    <span
                      key={`ellipsis-${index}`}
                      className="px-2 text-sm text-muted"
                      aria-hidden="true"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item)}
                      aria-current={item === currentPage ? "page" : undefined}
                      className={cn(
                        "inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2.5 text-sm font-semibold transition-colors",
                        item === currentPage
                          ? "bg-navy-900 text-white"
                          : "text-muted hover:bg-white hover:text-navy-900",
                      )}
                    >
                      {item}
                    </button>
                  ),
                )}
              </div>

              <button
                type="button"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={currentPage === totalPages}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-sm font-semibold text-navy-900 transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </nav>
          </>
        )}
      </div>

      <p className="mt-6 text-xs leading-relaxed text-muted">
        Source:{" "}
        <a
          href="https://bolpatra.gov.np/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-navy-700 underline decoration-gold-500 decoration-2 underline-offset-2 hover:text-navy-900"
        >
          Bolpatra e-GP, Public Procurement Monitoring Office
        </a>
        . Information is provided for convenience only. Always verify details and
        deadlines on the official portal before submitting a bid.
      </p>
    </div>
  );
}
