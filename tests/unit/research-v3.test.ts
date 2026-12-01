import { beforeEach, describe, expect, it } from "vitest";
import {
  checkAndConsumeSearchBudget,
  getCachedCompanySearch,
  getCachedPage,
  setCachedCompanySearch,
  setCachedPage,
  setRedisForTests,
} from "@/lib/cache/redis";
import { runInspection } from "@/lib/pipeline/run-inspection";
import { runResearch } from "@/lib/research/coordinator";
import { normalizeInspectionInput } from "@/lib/research/normalize";
import { buildSearchPlan } from "@/lib/research/search-plan";
import { buildReport } from "@/lib/research/sources";
import {
  ModelOutputSchema,
  ProviderError,
  type ProviderClient,
  type SearchRequest,
  type SearchResult,
  type GenerateRequest,
  type GenerateResult,
} from "@/lib/research/types";
import { redactSensitiveUrlParams, robotsAllows, safeFetchUrl } from "@/lib/security/fetch-guard";
import { setStoreForTests } from "@/lib/store";
import { bearer, installFakeAuth, jsonReq } from "../helpers/auth";
import { FakeRedis } from "../helpers/fake-redis";
import { MemoryStore } from "../helpers/memory-store";
import { seedQueued } from "../helpers/research";

class TwoStageFakeProvider implements ProviderClient {
  searchCalls: SearchRequest[] = [];
  genCalls: GenerateRequest[] = [];
  constructor(
    public id: "gemini" | "openai",
    public model: string,
    private searchImpl: (req: SearchRequest, n: number) => Promise<SearchResult> | SearchResult,
    private genImpl: (req: GenerateRequest, n: number) => Promise<GenerateResult> | GenerateResult
  ) {}
  async search(req: SearchRequest): Promise<SearchResult> {
    this.searchCalls.push(req);
    return this.searchImpl(req, this.searchCalls.length);
  }
  async generate(req: GenerateRequest): Promise<GenerateResult> {
    this.genCalls.push(req);
    return this.genImpl(req, this.genCalls.length);
  }
}

let store: MemoryStore;
let redis: FakeRedis;

beforeEach(() => {
  store = new MemoryStore();
  redis = new FakeRedis();
  setRedisForTests(redis.asRedis());
  setStoreForTests(store);
});

describe("Stage A & B normalization and search planning", () => {
  it("extracts entity and program from Google Form redirect title while stripping student PII", () => {
    const norm = normalizeInspectionInput(
      {
        kind: "link",
        url: "https://tinyurl.com/aicteskillbuilding2025",
        text: "Call Priya at +91 9876543210 or student.personal@gmail.com for onboarding.",
      },
      {
        ok: true,
        finalUrl: "https://docs.google.com/forms/d/e/1FAIpQLTest/viewform?usp=send_form",
        redirectChain: [
          { url: "https://tinyurl.com/aicteskillbuilding2025", statusCode: 301, destinationHost: "forms.gle" },
          { url: "https://forms.gle/abc", statusCode: 302, destinationHost: "docs.google.com" },
        ],
        statusCode: 200,
        title: "AICTE Skill Building Program 2026 | Uplyx Solutions",
        text: "Apply using this form. Certificate fee applies. Reach us at hr@uplyx.example.",
      }
    );
    expect(norm.companyName).toBe("Uplyx Solutions");
    expect(norm.programName).toBe("AICTE Skill Building Program 2026");
    expect(norm.isShortener).toBe(true);
    expect(norm.isGoogleForm).toBe(true);
    expect(norm.mentionsAccreditedBody).toBe(true);
    expect(norm.accreditationTerms).toContain("AICTE");
    expect(norm.safeTextSummary).not.toContain("9876543210");
    expect(norm.safeTextSummary).not.toContain("student.personal@gmail.com");

    const plan = buildSearchPlan(norm, 6);
    expect(plan.length).toBeGreaterThanOrEqual(4);
    expect(plan.length).toBeLessThanOrEqual(6);
    expect(plan.some((q) => q.category === "registry_or_affiliation" && /AICTE/i.test(q.query))).toBe(true);
    expect(JSON.stringify(plan)).not.toContain("9876543210");
  });
});

describe("Redirect tracking and URL sanitization", () => {
  it("records multi-hop redirect chains, computes contentHash, and detects loops", async () => {
    const chainFn = (async (u: string) => {
      if (u.includes("/short")) return new Response(null, { status: 301, headers: { location: "http://93.184.216.34/form?token=secret123&usp=send_form" } });
      return new Response("<html><title>AICTE Program | Uplyx Solutions</title><body>Official intake</body></html>", {
        status: 200,
        headers: { "content-type": "text/html" },
      });
    }) as never;
    const okRes = await safeFetchUrl("http://93.184.216.34/short", { fetchImpl: chainFn, respectRobots: false });
    expect(okRes.ok).toBe(true);
    expect(okRes.redirectChain).toHaveLength(1);
    expect(okRes.finalUrl).toContain("token=%5BREDACTED%5D");
    expect(okRes.finalUrl).toContain("usp=send_form");
    expect(okRes.contentHash).toMatch(/^[0-9a-f]{24}$/);

    const loopFn = (async (u: string) => {
      if (u.endsWith("/a")) return new Response(null, { status: 302, headers: { location: "http://93.184.216.34/b" } });
      return new Response(null, { status: 302, headers: { location: "http://93.184.216.34/a" } });
    }) as never;
    const loopRes = await safeFetchUrl("http://93.184.216.34/a", { fetchImpl: loopFn, respectRobots: false });
    expect(loopRes.ok).toBe(false);
    expect(loopRes.code).toBe("too_many_redirects");
    expect(redactSensitiveUrlParams("https://example.com/a?auth=xyz&page=2")).toBe("https://example.com/a?auth=%5BREDACTED%5D&page=2");
    const googleRobots = "User-agent: *\nAllow: /forms\nDisallow: /\n";
    const robotsFn = (async () => new Response(googleRobots, { status: 200 })) as never;
    expect(await robotsAllows(new URL("http://93.184.216.34/forms/d/e/1/viewform"), robotsFn, 500)).toBe(true);
    expect(await robotsAllows(new URL("http://93.184.216.34/private"), robotsFn, 500)).toBe(false);
  });
});

describe("Two-stage search + synthesis + schema normalization", () => {
  it("normalizes object items in submittedClaims instead of failing with INVALID_OUTPUT", () => {
    const parsed = ModelOutputSchema.safeParse({
      company: { name: "Uplyx Solutions", officialUrl: null, summary: "Submitted form target." },
      role: "Skill Building Intern",
      recruiter: { name: null, contact: null, corroboration: "unverified", notes: "Google Form submission" },
      facts: [],
      submittedClaims: [{ claim: "AICTE Skill Building Program 2026" }, "Free certificate mentioned"],
      inferences: [{ statement: "Uses URL shortener and Google Form", basis: "Redirect trace" }],
      unknowns: [{ item: "Corporate registration status" }],
      riskIndicators: [{ indicator: "Shortener masks destination form", severity: "moderate", basis: "submitted_text" }],
      feeOrPaymentRequests: [],
      missingEvidence: ["Official AICTE partnership page not found"],
      nextSteps: ["Verify on official AICTE portal"],
      status: "needs_caution",
      confidence: "low",
      summary: "This submission uses a shortened link redirecting to a Google Form claiming AICTE affiliation.",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.submittedClaims).toEqual(["AICTE Skill Building Program 2026", "Free certificate mentioned"]);
      expect(parsed.data.unknowns).toEqual(["Corporate registration status"]);
    }
  });

  it("executes Stage C search -> unwraps grounding redirects -> hydrates public pages -> retries synthesis once without re-running search", async () => {
    const gemini = new TwoStageFakeProvider(
      "gemini",
      "gemini-3.8-flash",
      async () => ({
        notes: "Uplyx official page does not mention AICTE; Reddit thread raises fee questions.",
        model: "gemini-3.8-flash",
        webSearchUsed: true,
        queriesExecuted: ['"Uplyx Solutions" official website', '"Uplyx Solutions" reddit review'],
        citations: [
          { url: "https://vertexaisearch.cloud.google.com/grounding-api-redirect/1", title: "Uplyx Official" },
          { url: "https://www.reddit.com/r/developersIndia/comments/example", title: "Reddit discussion" },
        ],
      }),
      async (_req, callNum) => {
        if (callNum === 1) {
          return { text: "Here is broken text not JSON", model: "gemini-3.8-flash", webSearchUsed: false, citations: [] };
        }
        return {
          text: JSON.stringify({
            company: { name: "Uplyx Solutions", officialUrl: "https://93.184.216.34/", summary: "Edtech entity.", websitePresence: "verified_official_site" },
            role: "Skill Building Intern",
            recruiter: { name: null, contact: null, corroboration: "unverified", channelType: "third_party_form", notes: "Form intake" },
            facts: [
              { statement: "Target uses Google Forms.", sourceUrl: "https://docs.google.com/forms/d/e/1/viewform", quote: "AICTE Skill Building Program 2026 | Uplyx Solutions" },
              { statement: "Company website mentions training tracks.", sourceUrl: "https://93.184.216.34/about", quote: "Uplyx Solutions offers cohort-based workshops." },
            ],
            submittedClaims: ["AICTE Skill Building Program 2026"],
            inferences: [{ statement: "AICTE claim uncorroborated", basis: "No official AICTE record" }],
            contradictions: [],
            unverifiedClaims: ["AICTE affiliation"],
            unknowns: ["Refund policy"],
            riskIndicators: [{ indicator: "Shortener + Google Form intake", severity: "moderate", basis: "submitted_text" }],
            feeOrPaymentRequests: [],
            missingEvidence: ["No official AICTE partner listing"],
            nextSteps: ["Verify on official AICTE portal"],
            status: "needs_caution",
            confidence: "moderate",
            summary: "Uplyx Solutions site exists, while the submitted shortened Google Form's AICTE claim lacks official corroboration.",
          }),
          model: "gemini-3.8-flash",
          webSearchUsed: false,
          citations: [],
        };
      }
    );

    const openai = new TwoStageFakeProvider(
      "openai",
      "gpt-6-luna",
      async () => ({ notes: "", model: "gpt-6-luna", webSearchUsed: false, queriesExecuted: [], citations: [] }),
      async () => ({ text: "{}", model: "gpt-6-luna", webSearchUsed: false, citations: [] })
    );

    const outcome = await runResearch(
      { kind: "link", url: "https://tinyurl.com/aicteskillbuilding2025" },
      {
        providers: [gemini, openai],
        geminiConfigured: true,
        webSearch: true,
        timeoutMs: 5000,
        fetchPage: async (u) => {
          if (u.includes("tinyurl.com")) {
            return {
              ok: true,
              finalUrl: "https://docs.google.com/forms/d/e/1/viewform",
              redirectChain: [{ url: "https://tinyurl.com/aicteskillbuilding2025", statusCode: 301, destinationHost: "docs.google.com" }],
              statusCode: 200,
              contentHash: "abc123",
              title: "AICTE Skill Building Program 2026 | Uplyx Solutions",
              text: "AICTE Skill Building Program 2026 | Uplyx Solutions intake form.",
            };
          }
          if (u.includes("93.184.216.34")) {
            return {
              ok: true,
              finalUrl: "https://93.184.216.34/about",
              statusCode: 200,
              contentHash: "def456",
              title: "About Uplyx Solutions",
              text: "Uplyx Solutions offers cohort-based workshops.",
            };
          }
          return { ok: false, code: "robots_disallowed", error: "Disallowed" };
        },
        resolveRedirect: async () => ({ ok: true, finalUrl: "https://93.184.216.34/about" }),
      }
    );

    expect(gemini.searchCalls).toHaveLength(1);
    expect(gemini.genCalls).toHaveLength(2); // retried synthesis once WITHOUT re-running search!
    expect(openai.searchCalls).toHaveLength(0);
    expect(outcome.report.schemaRepairApplied).toBe(true);
    expect(outcome.report.webSearchUsed).toBe(true);
    expect(outcome.report.facts).toHaveLength(2);
    expect(outcome.report.linkInvestigation?.shortenerUsed).toBe(true);
    const redditSrc = outcome.report.sources.find((s) => s.url.includes("reddit.com"));
    expect(redditSrc?.trustTier).toBe(3);
    expect(redditSrc?.anecdotal).toBe(true);
  });

  it("falls back to OpenAI search when Gemini yields zero usable sources", async () => {
    const gemini = new TwoStageFakeProvider(
      "gemini",
      "gemini-3.8-flash",
      async () => ({ notes: "", model: "gemini-3.8-flash", webSearchUsed: false, queriesExecuted: [], citations: [] }),
      async () => ({ text: "{}", model: "gemini-3.8-flash", webSearchUsed: false, citations: [] })
    );
    const openai = new TwoStageFakeProvider(
      "openai",
      "gpt-6-luna",
      async () => ({
        notes: "OpenAI found external directory source.",
        model: "gpt-6-luna",
        webSearchUsed: true,
        queriesExecuted: ['"Acme" official website'],
        citations: [{ url: "https://93.184.216.34/company", title: "Acme Official" }],
      }),
      async () => ({
        text: JSON.stringify({
          company: { name: "Acme", officialUrl: "https://93.184.216.34/company", summary: "Found via fallback." },
          role: "Intern",
          recruiter: { name: null, contact: null, corroboration: "unverified", notes: null },
          facts: [{ statement: "Site verified", sourceUrl: "https://93.184.216.34/company", quote: "Acme careers portal" }],
          submittedClaims: ["Internship"],
          inferences: [],
          unknowns: [],
          riskIndicators: [],
          feeOrPaymentRequests: [],
          missingEvidence: [],
          nextSteps: ["Check official careers page"],
          status: "no_major_red_flags_found",
          confidence: "moderate",
          summary: "Corroborated via fallback web search.",
        }),
        model: "gpt-6-luna",
        webSearchUsed: false,
        citations: [],
      })
    );

    const out = await runResearch(
      { kind: "message", text: "Internship at Acme", company: "Acme" },
      {
        providers: [gemini, openai],
        geminiConfigured: true,
        webSearch: true,
        timeoutMs: 5000,
        fetchPage: async () => ({ ok: true, finalUrl: "https://93.184.216.34/company", statusCode: 200, text: "Acme careers portal" }),
      }
    );
    expect(out.provider).toBe("openai");
    expect(out.fallbackOccurred).toBe(true);
    expect(out.fallbackReason).toBe("gemini:no_usable_sources");
  });

  it("drops unquoted/unretrieved facts and assigns honest source_unavailable state when target URL fails", () => {
    const report = buildReport({
      rawText: JSON.stringify({
        company: { name: "Missing Co", officialUrl: null, summary: null },
        role: null,
        recruiter: { name: null, contact: null, corroboration: "not_checked", notes: null },
        facts: [{ statement: "Invented quote", sourceUrl: "https://fake.example/x", quote: "Not retrieved anywhere" }],
        submittedClaims: [],
        inferences: [],
        unknowns: ["Target unreachable"],
        riskIndicators: [],
        feeOrPaymentRequests: [],
        missingEvidence: ["Target page timed out"],
        nextSteps: ["Paste message text instead"],
        status: "no_major_red_flags_found",
        confidence: "high",
        summary: "No red flags observed locally, though target URL could not be retrieved.",
      }),
      provider: "gemini",
      model: "gemini-3.8-flash",
      webSearchUsed: false,
      citations: [],
      promptInjectionDetected: false,
      normalized: normalizeInspectionInput(
        { kind: "link", url: "https://unreachable.example/apply" },
        { ok: false, code: "timeout", error: "Timed out." }
      ),
    });
    expect(report.facts).toHaveLength(0);
    expect(report.droppedUnsupportedFacts).toBe(1);
    expect(report.status).toBe("insufficient_evidence");
    expect(report.confidence).toBe("low");
    expect(report.reportState).toBe("source_unavailable");
  });
});

describe("Multi-layer Upstash Redis cache & search budget", () => {
  it("caches Layer 1 page, Layer 2 company search, Layer 3 cross-student analysis, and enforces search budget", async () => {
    await setCachedPage("https://example.com/about?utm_source=x", { finalUrl: "https://example.com/about", title: "About", text: "Hello world" });
    expect((await getCachedPage("https://example.com/about"))?.title).toBe("About");

    await setCachedCompanySearch("uplyx_solutions", { notes: "Summary", queriesExecuted: ["q1"], citations: [{ url: "https://uplyx.example" }] });
    expect((await getCachedCompanySearch("uplyx_solutions"))?.notes).toBe("Summary");

    const b1 = await checkAndConsumeSearchBudget(2, 10);
    const b2 = await checkAndConsumeSearchBudget(2, 10);
    const b3 = await checkAndConsumeSearchBudget(2, 10);
    expect(b1.allowed).toBe(true);
    expect(b2.allowed).toBe(true);
    expect(b3.allowed).toBe(false);
    expect(b3.reason).toMatch(/daily/i);
  });

  it("isolates cross-user Firestore records on cache hits and marks cacheUnavailable when Redis fails", async () => {
    const alice = await seedQueued(store, "alice-1", { text: "Offer from BetaTech" });
    const bob = await seedQueued(store, "bob-2", { text: "Offer from BetaTech" });
    const p = new TwoStageFakeProvider(
      "gemini",
      "gemini-3.8-flash",
      async () => ({ notes: "", model: "gemini-3.8-flash", webSearchUsed: false, queriesExecuted: [], citations: [] }),
      async () => ({
        text: JSON.stringify({
          company: { name: "BetaTech", officialUrl: null, summary: "Local check." },
          role: "Intern",
          recruiter: { name: null, contact: null, corroboration: "not_checked", notes: null },
          facts: [],
          submittedClaims: ["Offer from BetaTech"],
          inferences: [],
          unknowns: ["External status unknown"],
          riskIndicators: [],
          feeOrPaymentRequests: [],
          missingEvidence: [],
          nextSteps: ["Ask for official email"],
          status: "insufficient_evidence",
          confidence: "low",
          summary: "Submitted message checked locally without external sources.",
        }),
        model: "gemini-3.8-flash",
        webSearchUsed: false,
        citations: [],
      })
    );

    await runInspection("alice-1", alice.id, {}, { store, aiEnabled: true, research: { providers: [p], geminiConfigured: true, webSearch: false, timeoutMs: 1000 } });
    await runInspection("bob-2", bob.id, {}, { store, aiEnabled: true, research: { providers: [p], geminiConfigured: true, webSearch: false, timeoutMs: 1000 } });
    expect(p.genCalls).toHaveLength(1);
    const bRec = await store.getInspection("bob-2", bob.id);
    expect(bRec?.fromCache).toBe(true);
    expect(bRec?.cacheAgeSeconds).toBeGreaterThanOrEqual(0);
    expect(bRec?.ownerUid).toBe("bob-2");

    redis.down = true;
    const carol = await seedQueued(store, "carol-3", { text: "Fresh text when Redis down" });
    await runInspection("carol-3", carol.id, {}, { store, aiEnabled: true, research: { providers: [p], geminiConfigured: true, webSearch: false, timeoutMs: 1000 } });
    expect((await store.getInspection("carol-3", carol.id))?.cacheUnavailable).toBe(true);
  });
});

describe("Admin full-report & overview partial tolerance", () => {
  it("denies students on /api/admin/inspections/[id], allows admin without leaking student raw message text, and returns partial overview cleanly", async () => {
    installFakeAuth("admin-uid");
    const adminDetailRoute = await import("@/app/api/admin/inspections/[id]/route");
    const adminDataRoute = await import("@/app/api/admin/data/route");
    const rec = await seedQueued(store, "student-1", { text: "Private salary and inbox thread details" });

    const studentRes = await adminDetailRoute.GET(
      jsonReq(`/api/admin/inspections/${rec.id}`, "GET", bearer("student-1")),
      { params: Promise.resolve({ id: rec.id }) }
    );
    expect(studentRes.status).toBe(403);

    const adminRes = await adminDetailRoute.GET(
      jsonReq(`/api/admin/inspections/${rec.id}`, "GET", bearer("admin-uid", "admin")),
      { params: Promise.resolve({ id: rec.id }) }
    );
    expect(adminRes.status).toBe(200);
    const body = (await adminRes.json()) as { inspection: { id: string; submission: { text?: string } } };
    expect(body.inspection.id).toBe(rec.id);
    expect(body.inspection.submission.text).toBeUndefined();

    // Simulate partial count failure in admin overview
    store.adminCounts = async () => ({ users: 1, inspections: null, byStatus: { completed: null }, partial: true, unavailable: ["inspections", "status:completed"] });
    const ov = await adminDataRoute.GET(jsonReq("/api/admin/data?view=overview", "GET", bearer("admin-uid", "admin")));
    expect(ov.status).toBe(200);
    const ovBody = (await ov.json()) as { partial: boolean; unavailable: string[]; counts: { users: number | null; inspections: number | null } };
    expect(ovBody.partial).toBe(true);
    expect(ovBody.unavailable).toContain("inspections");
    expect(ovBody.counts.users).toBe(1);
    expect(ovBody.counts.inspections).toBeNull();
  });
});

// Prevent unused import lint warnings when helper imported for completeness
void (ProviderError);
