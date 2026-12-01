import { describe, it, expect } from "vitest";
import { buildFivePointSummary } from "@/components/report/executive-summary";
import type { ResearchReport } from "@/lib/research/types";

function makeBaseReport(overrides: Partial<ResearchReport> = {}): ResearchReport {
  return {
    schemaVersion: "3",
    promptVersion: "2026-12-01.1",
    generatedAt: "2026-12-01T10:00:00.000Z",
    provider: "gemini",
    model: "gemini-3.8-flash",
    webSearchUsed: true,
    droppedUnsupportedFacts: 0,
    promptInjectionDetected: false,
    company: {
      name: null,
      officialUrl: null,
      summary: null,
    },
    role: null,
    recruiter: {
      name: null,
      contact: null,
      corroboration: "not_checked",
      notes: null,
    },
    facts: [],
    submittedClaims: [],
    inferences: [],
    contradictions: [],
    unverifiedClaims: [],
    unknowns: [],
    riskIndicators: [],
    feeOrPaymentRequests: [],
    missingEvidence: [],
    nextSteps: [],
    status: "insufficient_evidence",
    confidence: "low",
    summary: "Limited public records were available for this submission.",
    sources: [],
    ...overrides,
  };
}

describe("buildFivePointSummary", () => {
  it("omits empty sections rather than inventing placeholder facts", () => {
    const empty = buildFivePointSummary(makeBaseReport());
    expect(empty).toEqual([]);
  });

  it("caps output at 5 points and maps real company, opportunity, channel, signals, and next steps", () => {
    const full = makeBaseReport({
      company: {
        name: "Acme Engineering Pvt Ltd",
        officialUrl: "https://acme.example.com",
        summary: "Software consultancy",
        websitePresence: "verified_official_site",
      },
      role: "Frontend Intern",
      opportunityProfile: {
        programName: "Summer Frontend Fellowship",
        compensationOrFeeSummary: "Stipend listed as INR 15,000/month",
        accreditedBodyMentioned: "AICTE",
        accreditationCorroboration: "corroborated",
      },
      recruiter: {
        name: "Priya Nair",
        contact: "priya@acme.example.com",
        corroboration: "corroborated",
        channelType: "corporate_domain",
        notes: null,
      },
      linkInvestigation: {
        submittedUrl: "https://bit.ly/acme-intern",
        finalUrl: "https://acme.example.com/careers",
        shortenerUsed: true,
        thirdPartyFormHosted: false,
        fetchStatus: "retrieved",
        domainAlignment: "matches_claimed_company",
        redirectChain: [],
      },
      facts: [
        {
          statement: "Company operates official portal on acme.example.com",
          quote: "Acme Engineering Pvt Ltd Careers",
          sourceUrl: "https://acme.example.com/careers",
        },
      ],
      riskIndicators: [
        {
          indicator: "Initial outreach used a URL shortener",
          severity: "low",
          basis: "retrieved_source",
        },
      ],
      nextSteps: ["Reply only to @acme.example.com email addresses."],
      status: "needs_caution",
      confidence: "moderate",
    });

    const points = buildFivePointSummary(full);
    expect(points).toHaveLength(5);
    expect(points.map((p) => p.id)).toEqual(["company", "opportunity", "channel", "signals", "action"]);
    expect(points[0]?.detail).toContain("Acme Engineering Pvt Ltd");
    expect(points[0]?.detail).toContain("acme.example.com");
    expect(points[1]?.detail).toContain("Summer Frontend Fellowship");
    expect(points[2]?.detail).toContain("uses a URL shortener");
    expect(points[3]?.detail).toContain("1 confirmed fact");
    expect(points[3]?.detail).toContain("1 caution signal");
    expect(points[4]?.detail).toContain("@acme.example.com");
  });

  it("flags contradictions and fee requests as risk tone", () => {
    const risky = makeBaseReport({
      company: {
        name: "Questionable Org",
        officialUrl: null,
        summary: null,
        websitePresence: "mismatched",
      },
      feeOrPaymentRequests: ["INR 999 registration fee"],
      contradictions: [
        {
          claim: "AICTE approved internship",
          finding: "No record on AICTE portal",
          sourceUrl: null,
        },
      ],
      status: "suspicious_indicators_found",
    });

    const points = buildFivePointSummary(risky);
    const companyPoint = points.find((p) => p.id === "company");
    const signalsPoint = points.find((p) => p.id === "signals");
    expect(companyPoint?.tone).toBe("caution");
    expect(signalsPoint?.tone).toBe("risk");
    expect(signalsPoint?.detail).toContain("payment/fee mention detected");
  });
});
