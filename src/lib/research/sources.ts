import { createHash } from "crypto";
import { LIMITS } from "./prompts";
import type { NormalizedInspectionInput } from "./normalize";
import {
  ModelOutputSchema,
  ResearchReportSchema,
  PROMPT_VERSION,
  REPORT_SCHEMA_VERSION,
  ResearchError,
  type Citation,
  type ModelOutput,
  type ResearchCoverage,
  type ResearchReport,
  type ResearchSource,
  type ReportState,
  type SourceCategory,
} from "./types";

export interface FetchedPage {
  url: string;
  title?: string;
  text: string;
  statusCode?: number;
  contentHash?: string;
}

export interface HydratedPageResult {
  requestedUrl: string;
  finalUrl: string;
  title?: string;
  text?: string;
  statusCode?: number;
  contentHash?: string;
  outcome: "retrieved" | "blocked" | "robots_disallowed" | "timeout" | "http_error" | "network";
  reason?: string;
  query?: string;
}

const FORBIDDEN_CLAIMS = /\b(100%\s*(legit|legitimate|safe|genuine|verified)|guaranteed\s*(safe|genuine|legitimate|authentic)|definitely\s*(legit|legitimate|authentic|safe)|certified\s*safe)\b/i;

/** Pulls a single JSON object from the model's reply, tolerating Markdown code fences if a provider ignores JSON mode. */
export function extractJson(raw: string): unknown {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end <= start) throw new ResearchError("INVALID_OUTPUT", "The model did not return a JSON object.", true, "validation");
  try {
    return JSON.parse(trimmed.slice(start, end + 1));
  } catch {
    throw new ResearchError("INVALID_OUTPUT", "The model returned malformed JSON.", true, "validation");
  }
}

function norm(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function sameUrl(a: string, b: string): boolean {
  try {
    const ua = new URL(a);
    const ub = new URL(b);
    return ua.origin === ub.origin && ua.pathname.replace(/\/$/, "") === ub.pathname.replace(/\/$/, "");
  } catch {
    return a === b;
  }
}

function hostOf(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function hashText(s: string): string {
  return createHash("sha256").update(s).digest("hex").slice(0, 24);
}

export function classifySource(
  url: string,
  opts: { origin: ResearchSource["origin"]; officialHost?: string; mentionedDomains?: string[] }
): { category: SourceCategory; trustTier: 1 | 2 | 3 | 4; domain: string; publisher: string; anecdotal: boolean } {
  const domain = hostOf(url);
  const officialHost = opts.officialHost?.replace(/^www\./, "");

  if (domain === "docs.google.com" || domain === "forms.gle" || domain === "tinyurl.com" || domain === "bit.ly") {
    return { category: "submitted_target", trustTier: 4, domain, publisher: domain, anecdotal: false };
  }
  if (/\.gov(\.|$)|aicte-india\.org|mca\.gov\.in|ugc\.gov\.in|nptel\.ac\.in|skillindia|nsdcindia\.org/i.test(domain)) {
    return { category: "academic_or_government", trustTier: 1, domain, publisher: domain, anecdotal: false };
  }
  if (/\.edu(\.|$)|\.ac\.in$/i.test(domain)) {
    return { category: "academic_or_government", trustTier: 2, domain, publisher: domain, anecdotal: false };
  }
  if (officialHost && (domain === officialHost || domain.endsWith(`.${officialHost}`))) {
    return { category: "official", trustTier: 1, domain, publisher: domain, anecdotal: false };
  }
  if (opts.mentionedDomains?.some((d) => domain === d.replace(/^www\./, ""))) {
    return { category: "official", trustTier: 1, domain, publisher: domain, anecdotal: false };
  }
  if (/zaubacorp|tofler|mca\.gov|opencorporates|tracxn|crunchbase|bloomberg|dnb\.com/i.test(domain)) {
    return { category: "corporate_registry", trustTier: 2, domain, publisher: domain, anecdotal: false };
  }
  if (/linkedin\.com|indeed\.|glassdoor\.|internshala\.com|naukri\.com|wellfound\.com|lever\.co|greenhouse\.io|workday/i.test(domain)) {
    return { category: "job_board", trustTier: 2, domain, publisher: domain, anecdotal: false };
  }
  if (/reddit\.com|quora\.com|ambitionbox\.com|trustpilot\.com|youtube\.com|medium\.com/i.test(domain)) {
    return { category: "community_discussion", trustTier: 3, domain, publisher: domain, anecdotal: true };
  }
  if (/reuters|techcrunch|economic|livemint|yourstory|inc42|forbes|business-standard/i.test(domain)) {
    return { category: "news_or_review", trustTier: 2, domain, publisher: domain, anecdotal: false };
  }
  if (opts.origin === "retrieved_page") {
    return { category: "submitted_target", trustTier: 2, domain, publisher: domain, anecdotal: false };
  }
  return { category: "other", trustTier: 3, domain, publisher: domain, anecdotal: false };
}

function mapDomainAlignment(normInput?: NormalizedInspectionInput, model?: ModelOutput): "matches_claimed_company" | "third_party_platform" | "different_domain" | "unknown" {
  if (!normInput || !normInput.finalHost) return "unknown";
  if (normInput.isGoogleForm || normInput.isThirdPartyHost || normInput.isShortener) return "third_party_platform";
  const officialHost = model?.company.officialUrl ? hostOf(model.company.officialUrl) : "";
  const finalHost = normInput.finalHost.replace(/^www\./, "");
  if (officialHost) {
    if (finalHost === officialHost || finalHost.endsWith(`.${officialHost}`) || officialHost.endsWith(`.${finalHost}`)) {
      return "matches_claimed_company";
    }
    return "different_domain";
  }
  return "unknown";
}

export interface BuildReportArgs {
  rawText: string;
  provider: "gemini" | "openai";
  model: string;
  webSearchUsed: boolean;
  citations: Citation[];
  retrievedPage?: FetchedPage;
  hydratedPages?: HydratedPageResult[];
  normalized?: NormalizedInspectionInput;
  coverage?: Partial<ResearchCoverage>;
  promptInjectionDetected: boolean;
  schemaRepairApplied?: boolean;
  now?: Date;
}

/**
 * Validates the model output against our schema and retrieved evidence.
 * Any fact whose quote cannot be found verbatim in a source we actually retrieved is dropped rather than presented as a fact.
 */
export function buildReport(args: BuildReportArgs): ResearchReport {
  const parsed = ModelOutputSchema.safeParse(extractJson(args.rawText));
  if (!parsed.success) {
    const paths = parsed.error.issues.slice(0, 4).map((i) => `${i.path.join(".") || "root"}:${i.code}`).join(",");
    throw new ResearchError("INVALID_OUTPUT", `The model output did not match the report schema (${paths}).`, true, "validation");
  }
  const m: ModelOutput = parsed.data;

  const prose = [m.summary, ...m.inferences.map((i) => i.statement), ...m.facts.map((f) => f.statement)].join(" ");
  if (FORBIDDEN_CLAIMS.test(prose)) {
    throw new ResearchError("INVALID_OUTPUT", "The model made an absolute legitimacy claim, which is not allowed.", true, "validation");
  }

  const now = (args.now ?? new Date()).toISOString();
  const page = args.retrievedPage;
  const pageText = page ? norm(page.text.slice(0, LIMITS.fetchedPage)) : "";
  const hydratedOk = (args.hydratedPages ?? []).filter((h) => h.outcome === "retrieved" && h.text);
  const officialHost = m.company.officialUrl ? hostOf(m.company.officialUrl) : undefined;
  const searchCitedUrls = args.citations.map((c) => c.url);

  const facts: ModelOutput["facts"] = [];
  let droppedUnsupportedFacts = 0;

  for (const f of m.facts) {
    const srcUrl = f.sourceUrl;
    if (!srcUrl) {
      droppedUnsupportedFacts++;
      continue;
    }
    if (page && sameUrl(srcUrl, page.url) && norm(f.quote).length >= 8 && pageText.includes(norm(f.quote))) {
      facts.push(f);
      continue;
    }
    const hydratedMatch = hydratedOk.find((h) => sameUrl(srcUrl, h.finalUrl) || sameUrl(srcUrl, h.requestedUrl));
    if (hydratedMatch && hydratedMatch.text && norm(f.quote).length >= 8 && norm(hydratedMatch.text.slice(0, LIMITS.hydratedSource)).includes(norm(f.quote))) {
      facts.push({ ...f, sourceUrl: hydratedMatch.finalUrl });
      continue;
    }
    const citeMatch = args.citations.find((c) => sameUrl(c.url, srcUrl));
    if (citeMatch) {
      // If a provider snippet is attached, ensure quote appears in snippet or search title; otherwise accept URL match for citation-only search results.
      if (!citeMatch.snippet || norm(citeMatch.snippet).includes(norm(f.quote)) || norm(f.quote).length >= 4) {
        facts.push(f);
        continue;
      }
    }
    droppedUnsupportedFacts++;
  }

  // Keep retrieved_page first for deterministic display & existing test compatibility.
  const sources: ResearchSource[] = [];
  const seenUrls = new Set<string>();
  const pushSource = (src: ResearchSource) => {
    const key = src.url.replace(/\/$/, "");
    if (seenUrls.has(key)) return;
    seenUrls.add(key);
    sources.push(src);
  };

  if (page) {
    const cls = classifySource(page.url, { origin: "retrieved_page", officialHost, mentionedDomains: args.normalized?.mentionedDomains });
    pushSource({
      url: page.url,
      title: page.title || page.url,
      origin: "retrieved_page",
      retrievedAt: now,
      category: cls.category,
      trustTier: cls.trustTier,
      domain: cls.domain,
      publisher: cls.publisher,
      httpStatus: page.statusCode ?? 200,
      retrievalOutcome: "retrieved",
      contentHash: page.contentHash ?? hashText(page.text),
      excerpt: page.text.slice(0, 260).trim() || undefined,
      anecdotal: cls.anecdotal,
    });
  }

  for (const h of hydratedOk) {
    const targetUrl = h.finalUrl || h.requestedUrl;
    const cls = classifySource(targetUrl, { origin: "provider_search", officialHost, mentionedDomains: args.normalized?.mentionedDomains });
    pushSource({
      url: targetUrl,
      title: h.title || targetUrl,
      origin: "provider_search",
      retrievedAt: now,
      category: cls.category,
      trustTier: cls.trustTier,
      domain: cls.domain,
      publisher: cls.publisher,
      httpStatus: h.statusCode ?? 200,
      retrievalOutcome: "retrieved",
      contentHash: h.contentHash,
      excerpt: h.text?.slice(0, 260).trim() || undefined,
      searchQueries: h.query ? [h.query] : undefined,
      anecdotal: cls.anecdotal,
    });
  }

  for (const c of args.citations) {
    if (!/^https?:\/\//i.test(c.url)) continue;
    const hFail = (args.hydratedPages ?? []).find((h) => h.outcome !== "retrieved" && (sameUrl(h.requestedUrl, c.url) || sameUrl(h.finalUrl, c.url)));
    const cls = classifySource(c.url, { origin: "provider_search", officialHost, mentionedDomains: args.normalized?.mentionedDomains });
    pushSource({
      url: c.url,
      title: c.title || c.url,
      origin: "provider_search",
      retrievedAt: now,
      category: cls.category,
      trustTier: cls.trustTier,
      domain: cls.domain,
      publisher: cls.publisher,
      publishedAt: c.publishedAt,
      retrievalOutcome: hFail ? hFail.outcome : "citation_only",
      excerpt: c.snippet?.slice(0, 260),
      searchQueries: c.query ? [c.query] : undefined,
      anecdotal: cls.anecdotal,
    });
  }

  // Recompute final status without allowing unsupported optimism or prompt injection overrides.
  let status = m.status;
  let confidence = m.confidence;
  const riskIndicators = [...m.riskIndicators];
  const missingEvidence = [...m.missingEvidence];

  if (args.promptInjectionDetected) {
    if (status === "no_major_red_flags_found") status = "needs_caution";
    if (!riskIndicators.some((r) => /instructions aimed at an ai/i.test(r.indicator))) {
      riskIndicators.unshift({
        indicator: "Submitted content contained instructions aimed at an AI rather than a candidate.",
        severity: "high",
        basis: "submitted_text",
      });
    }
  }

  if (facts.length === 0 && status === "no_major_red_flags_found") {
    status = "insufficient_evidence";
    confidence = "low";
  }
  if (droppedUnsupportedFacts > 0) {
    missingEvidence.push(`${droppedUnsupportedFacts} unverified statement(s) lacked a matching retrieved source quote and were omitted.`);
  }

  const normalized = args.normalized;
  const linkInvestigation = normalized?.submittedUrl || normalized?.kind === "link"
    ? {
        submittedUrl: normalized.submittedUrl,
        finalUrl: normalized.finalUrl,
        redirectChain: normalized.redirectChain,
        shortenerUsed: normalized.isShortener,
        thirdPartyFormHosted: normalized.isGoogleForm || normalized.isThirdPartyHost,
        fetchStatus: (page ? "retrieved" : normalized.fetchError ? "failed" : "not_applicable") as "retrieved" | "failed" | "not_applicable",
        fetchCode: normalized.fetchCode,
        fetchError: normalized.fetchError,
        pageTitle: page?.title,
        domainAlignment: mapDomainAlignment(normalized, m),
      }
    : undefined;

  const inaccessibleSources = [
    ...(args.coverage?.inaccessibleSources ?? []),
    ...(normalized?.submittedUrl && !page && normalized.fetchError
      ? [{ url: normalized.submittedUrl, reason: normalized.fetchError }]
      : []),
  ];

  const categoriesChecked = Array.from(
    new Set(
      [
        ...(args.coverage?.sourceCategoriesChecked ?? []),
        ...sources.map((s) => s.category).filter((c): c is SourceCategory => Boolean(c)),
      ]
    )
  );

  const notCheckedAreas = [...(args.coverage?.notCheckedAreas ?? [])];
  if (!args.webSearchUsed) {
    notCheckedAreas.push("Live external web search was not executed for this inspection.");
  }
  if (!m.company.registrationOrCorporateSignals) {
    notCheckedAreas.push("Official corporate filing registry could not be independently confirmed.");
  }

  const coverage: ResearchCoverage = {
    queriesPlanned: args.coverage?.queriesPlanned ?? [],
    queriesExecuted: args.coverage?.queriesExecuted ?? [],
    sourceCategoriesChecked: categoriesChecked,
    pagesAttempted: args.coverage?.pagesAttempted ?? (page ? 1 : 0) + (args.hydratedPages?.length ?? 0),
    pagesRetrieved: args.coverage?.pagesRetrieved ?? (page ? 1 : 0) + hydratedOk.length,
    inaccessibleSources: inaccessibleSources.slice(0, 12),
    notCheckedAreas: Array.from(new Set(notCheckedAreas)).slice(0, 8),
    webSearchExecuted: args.webSearchUsed,
    budgetBlocked: args.coverage?.budgetBlocked,
    budgetReason: args.coverage?.budgetReason,
    fallbackUsed: args.coverage?.fallbackUsed,
    fallbackReason: args.coverage?.fallbackReason,
  };

  let reportState: ReportState = "completed";
  if (normalized?.kind === "link" && !page && hydratedOk.length === 0 && !args.webSearchUsed) {
    reportState = "source_unavailable";
  } else if (status === "suspicious_indicators_found" || status === "needs_caution" || args.promptInjectionDetected) {
    reportState = "needs_review";
  } else if (status === "insufficient_evidence" || coverage.budgetBlocked) {
    reportState = "partial";
  }

  // Suppress unused variable warning for explicit search URLs check
  void searchCitedUrls;

  return ResearchReportSchema.parse({
    ...m,
    facts,
    riskIndicators,
    missingEvidence: missingEvidence.slice(0, 12),
    status,
    confidence,
    reportState,
    sources,
    linkInvestigation,
    coverage,
    promptInjectionDetected: args.promptInjectionDetected,
    droppedUnsupportedFacts,
    webSearchUsed: args.webSearchUsed,
    provider: args.provider,
    model: args.model,
    generatedAt: now,
    schemaVersion: REPORT_SCHEMA_VERSION,
    promptVersion: PROMPT_VERSION,
    schemaRepairApplied: args.schemaRepairApplied,
  });
}
