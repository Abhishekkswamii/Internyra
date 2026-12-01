import { z } from "zod";
import type { NormalizedInspectionInput } from "./normalize";

export const PROMPT_VERSION = "2026-12-01.1";
export const REPORT_SCHEMA_VERSION = "3";

export const MAX_TEXT_LENGTH = 8_000;
export const MAX_URL_LENGTH = 500;
export const MAX_SHORT_FIELD = 120;

function firstStringField(o: Record<string, unknown>): string | null {
  const v = o.claim ?? o.text ?? o.statement ?? o.description ?? o.indicator ?? o.action ?? o.detail ?? o.label ?? o.name ?? o.value ?? o.summary ?? o.title ?? o.item ?? o.reason;
  if (typeof v === "string" && v.trim()) return v.trim();
  for (const cand of Object.values(o)) {
    if (typeof cand === "string" && cand.trim()) return cand.trim();
  }
  return null;
}

const coerceTrimmedString = (max: number) =>
  z.preprocess((val) => {
    if (typeof val === "string") return val.trim().slice(0, max);
    if (val && typeof val === "object") {
      const s = firstStringField(val as Record<string, unknown>);
      if (s) return s.slice(0, max);
    }
    return val;
  }, z.string().min(1).max(max));

const coerceStringList = (maxItems: number, itemMax: number) =>
  z.preprocess((val) => {
    if (!Array.isArray(val)) return [];
    const out: string[] = [];
    for (const item of val) {
      if (typeof item === "string") {
        const s = item.trim();
        if (s) out.push(s.slice(0, itemMax));
      } else if (item && typeof item === "object") {
        const s = firstStringField(item as Record<string, unknown>);
        if (s) out.push(s.slice(0, itemMax));
      }
      if (out.length >= maxItems) break;
    }
    return out;
  }, z.array(z.string().max(itemMax)).max(maxItems));

const coerceNullableString = (max: number) =>
  z.preprocess((val) => {
    if (val === undefined || val === null || val === "") return null;
    if (typeof val === "string") return val.trim().slice(0, max) || null;
    return null;
  }, z.string().max(max).nullable());

const FactInputSchema = z.object({
  statement: coerceTrimmedString(450),
  sourceUrl: z.string().url().max(600).optional(),
  sourceId: z.string().max(40).optional(),
  quote: coerceTrimmedString(700),
});

const InferenceInputSchema = z.object({
  statement: coerceTrimmedString(320),
  basis: coerceTrimmedString(320),
});

const RiskIndicatorInputSchema = z.object({
  indicator: coerceTrimmedString(240),
  severity: z.enum(["low", "moderate", "high"]).default("moderate"),
  basis: z.enum(["submitted_text", "retrieved_source", "cross_check"]).default("submitted_text"),
});

const ContradictionInputSchema = z.object({
  claim: coerceTrimmedString(260),
  finding: coerceTrimmedString(320),
  sourceUrl: z.string().max(500).nullable().optional(),
});

export const ModelOutputSchema = z.object({
  company: z
    .object({
      name: coerceNullableString(120),
      officialUrl: coerceNullableString(300),
      summary: coerceNullableString(600),
      headquarters: coerceNullableString(140).optional(),
      industry: coerceNullableString(120).optional(),
      registrationOrCorporateSignals: coerceNullableString(360).optional(),
      websitePresence: z
        .enum(["verified_official_site", "social_or_directory_only", "not_established", "mismatched"])
        .optional(),
    })
    .default({ name: null, officialUrl: null, summary: null }),
  role: coerceNullableString(120),
  opportunityProfile: z
    .object({
      programName: coerceNullableString(180).optional(),
      format: coerceNullableString(120).optional(),
      compensationOrFeeSummary: coerceNullableString(240).optional(),
      applicationChannel: coerceNullableString(180).optional(),
      accreditedBodyMentioned: coerceNullableString(120).optional(),
      accreditationCorroboration: z.enum(["corroborated", "unverified", "contradicted", "not_applicable"]).optional(),
    })
    .optional(),
  recruiter: z
    .object({
      name: coerceNullableString(120),
      contact: coerceNullableString(180),
      corroboration: z.enum(["corroborated", "unverified", "not_corroborated", "contradicted", "not_checked"]).default("not_checked"),
      channelType: z.enum(["corporate_domain", "free_webmail", "messaging_app", "third_party_form", "unknown"]).optional(),
      notes: coerceNullableString(320),
    })
    .default({ name: null, contact: null, corroboration: "not_checked", notes: null }),
  facts: z.array(FactInputSchema).max(16).default([]),
  submittedClaims: coerceStringList(14, 280).default([]),
  inferences: z.array(InferenceInputSchema).max(12).default([]),
  contradictions: z.array(ContradictionInputSchema).max(10).default([]),
  unverifiedClaims: coerceStringList(12, 280).default([]),
  unknowns: coerceStringList(12, 260).default([]),
  riskIndicators: z.array(RiskIndicatorInputSchema).max(12).default([]),
  feeOrPaymentRequests: coerceStringList(8, 220).default([]),
  missingEvidence: coerceStringList(12, 260).default([]),
  nextSteps: coerceStringList(10, 260).default([]),
  status: z.enum(["suspicious_indicators_found", "needs_caution", "insufficient_evidence", "no_major_red_flags_found"]),
  confidence: z.enum(["low", "moderate", "high"]).default("low"),
  summary: z.preprocess((v) => (typeof v === "string" ? v.trim().slice(0, 1_400) : v), z.string().min(10).max(1_400)),
});

export type ModelOutput = z.infer<typeof ModelOutputSchema>;

export const SourceCategorySchema = z.enum([
  "official",
  "corporate_registry",
  "job_board",
  "academic_or_government",
  "community_discussion",
  "news_or_review",
  "submitted_target",
  "other",
]);
export type SourceCategory = z.infer<typeof SourceCategorySchema>;

export const RetrievalOutcomeSchema = z.enum([
  "retrieved",
  "citation_only",
  "blocked",
  "robots_disallowed",
  "timeout",
  "http_error",
  "network",
]);

export const ResearchSourceSchema = z.object({
  id: z.string().max(40).optional(),
  url: z.string().url().max(1_000),
  title: z.preprocess((v) => (typeof v === "string" ? v.trim().slice(0, 220) : v), z.string().max(220)),
  origin: z.enum(["retrieved_page", "provider_search", "submitted"]),
  retrievedAt: z.string(),
  category: SourceCategorySchema.optional(),
  trustTier: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  domain: z.string().max(180).optional(),
  publisher: z.string().max(140).optional(),
  publishedAt: z.string().max(60).optional(),
  httpStatus: z.number().int().optional(),
  retrievalOutcome: RetrievalOutcomeSchema.optional(),
  contentHash: z.string().max(64).optional(),
  excerpt: z.preprocess((v) => (typeof v === "string" ? v.trim().slice(0, 480) : v), z.string().max(480)).optional(),
  searchQueries: z.array(z.string().max(180)).max(8).optional(),
  anecdotal: z.boolean().optional(),
});

export type ResearchSource = z.infer<typeof ResearchSourceSchema>;

export const RedirectHopSchema = z.object({
  url: z.string().max(500),
  statusCode: z.number().int(),
  destinationHost: z.string().max(180),
});

export const LinkInvestigationSchema = z.object({
  submittedUrl: z.string().max(500).optional(),
  finalUrl: z.string().max(500).optional(),
  redirectChain: z.array(RedirectHopSchema).max(6).default([]),
  shortenerUsed: z.boolean().default(false),
  thirdPartyFormHosted: z.boolean().default(false),
  fetchStatus: z.enum(["retrieved", "failed", "not_applicable"]),
  fetchCode: z.string().max(60).optional(),
  fetchError: z.string().max(240).optional(),
  pageTitle: z.string().max(220).optional(),
  domainAlignment: z.enum(["matches_claimed_company", "third_party_platform", "different_domain", "unknown"]).default("unknown"),
});

export const ResearchCoverageSchema = z.object({
  queriesPlanned: z.array(z.string().max(220)).max(12).default([]),
  queriesExecuted: z.array(z.string().max(220)).max(20).default([]),
  sourceCategoriesChecked: z.array(z.string().max(80)).max(10).default([]),
  pagesAttempted: z.number().int().nonnegative().default(0),
  pagesRetrieved: z.number().int().nonnegative().default(0),
  inaccessibleSources: z.array(z.object({ url: z.string().max(500), reason: z.string().max(180) })).max(12).default([]),
  notCheckedAreas: z.array(z.string().max(180)).max(10).default([]),
  webSearchExecuted: z.boolean().default(false),
  budgetBlocked: z.boolean().optional(),
  budgetReason: z.string().max(160).optional(),
  fallbackUsed: z.boolean().optional(),
  fallbackReason: z.string().max(120).optional(),
});

export type ResearchCoverage = z.infer<typeof ResearchCoverageSchema>;

export const ReportStateSchema = z.enum([
  "completed",
  "partial",
  "needs_review",
  "source_unavailable",
  "validation_failed",
  "provider_unavailable",
]);
export type ReportState = z.infer<typeof ReportStateSchema>;

export const ResearchReportSchema = ModelOutputSchema.extend({
  reportState: ReportStateSchema.optional(),
  sources: z.array(ResearchSourceSchema),
  linkInvestigation: LinkInvestigationSchema.optional(),
  coverage: ResearchCoverageSchema.optional(),
  promptInjectionDetected: z.boolean(),
  droppedUnsupportedFacts: z.number().int().nonnegative(),
  webSearchUsed: z.boolean(),
  provider: z.enum(["gemini", "openai"]),
  model: z.string(),
  generatedAt: z.string(),
  schemaVersion: z.string(),
  promptVersion: z.string(),
  schemaRepairApplied: z.boolean().optional(),
});

export type ResearchReport = z.infer<typeof ResearchReportSchema>;
export type ResearchStatus = ResearchReport["status"];

export const STATUS_LABEL: Record<ResearchStatus, string> = {
  suspicious_indicators_found: "Suspicious indicators found",
  needs_caution: "Needs caution",
  insufficient_evidence: "Insufficient evidence",
  no_major_red_flags_found: "No major red flags found",
};

export interface ResearchInput {
  kind: "link" | "message" | "document";
  url?: string;
  text?: string;
  company?: string;
  role?: string;
}

export type ProviderId = "gemini" | "openai";

export type FailureStage =
  | "normalization"
  | "fetch_target"
  | "search_plan"
  | "web_search"
  | "source_hydration"
  | "synthesis"
  | "validation"
  | "cache"
  | "storage"
  | "provider";

export type ProviderErrorKind = "transient" | "quota" | "auth" | "config" | "bad_request" | "unknown";

export class ProviderError extends Error {
  constructor(
    public kind: ProviderErrorKind,
    public provider: ProviderId,
    public status?: number,
    message?: string
  ) {
    super(message ?? `${provider}:${kind}`);
    this.name = "ProviderError";
  }
  get fallbackEligible(): boolean {
    return this.kind === "transient" || this.kind === "quota" || this.kind === "auth" || this.kind === "config";
  }
}

export interface Citation {
  url: string;
  title?: string;
  snippet?: string;
  publishedAt?: string;
  query?: string;
}

export interface GenerateRequest {
  system: string;
  user: string;
  webSearch: boolean;
  timeoutMs: number;
  maxOutputTokens: number;
  jsonSchema?: Record<string, unknown>;
}

export interface GenerateResult {
  text: string;
  model: string;
  webSearchUsed: boolean;
  searchQueries?: string[];
  citations: Citation[];
}

export interface SearchRequest {
  system: string;
  user: string;
  plannedQueries: string[];
  timeoutMs: number;
  maxOutputTokens: number;
  normalized?: NormalizedInspectionInput;
}

export interface SearchResult {
  notes: string;
  model: string;
  webSearchUsed: boolean;
  queriesExecuted: string[];
  citations: Citation[];
}

export interface ProviderClient {
  readonly id: ProviderId;
  readonly model: string;
  generate(req: GenerateRequest): Promise<GenerateResult>;
  search?(req: SearchRequest): Promise<SearchResult>;
}

export class ResearchError extends Error {
  constructor(
    public code: "NO_PROVIDER" | "PROVIDER_FAILED" | "INVALID_OUTPUT" | "BAD_REQUEST" | "SOURCE_UNAVAILABLE" | "BUDGET_EXCEEDED",
    message: string,
    public retryable: boolean,
    public stage: FailureStage = "provider",
    public correlationId?: string
  ) {
    super(message);
    this.name = "ResearchError";
  }
}

export function classifyHttpStatus(status: number | undefined, provider: ProviderId, name?: string): ProviderError {
  if (name === "AbortError" || name === "TypeError" || name === "APIConnectionError" || name === "APIConnectionTimeoutError") {
    return new ProviderError("transient", provider, status, `${provider}:transient_network`);
  }
  if (status === 429) return new ProviderError("quota", provider, status);
  if (status === 401 || status === 403) return new ProviderError("auth", provider, status);
  if (status === 400 || status === 422) return new ProviderError("bad_request", provider, status);
  if (status === 404) return new ProviderError("config", provider, status);
  if (status !== undefined && status >= 500) return new ProviderError("transient", provider, status);
  return new ProviderError("unknown", provider, status);
}
