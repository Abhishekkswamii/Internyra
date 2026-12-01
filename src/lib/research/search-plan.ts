import "server-only";
import type { NormalizedInspectionInput } from "./normalize";

export type SearchQueryCategory =
  | "official"
  | "registry_or_affiliation"
  | "careers_or_posting"
  | "community_reviews"
  | "risk_reports"
  | "domain_footprint";

export interface PlannedSearchQuery {
  id: string;
  category: SearchQueryCategory;
  query: string;
  purpose: string;
}

function quoteTerm(value: string): string {
  const safe = value.replace(/["\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return `"${safe}"`;
}

/**
 * Deterministic public-web search planner (Stage B).
 * Bounded by `maxQueries` and contains zero personal student PII.
 */
export function buildSearchPlan(norm: NormalizedInspectionInput, maxQueries = 6): PlannedSearchQuery[] {
  const cap = Math.min(Math.max(maxQueries, 1), 10);
  const queries: PlannedSearchQuery[] = [];
  const push = (category: SearchQueryCategory, query: string, purpose: string) => {
    const clean = query.replace(/\s+/g, " ").trim();
    if (!clean || queries.some((q) => q.query.toLowerCase() === clean.toLowerCase()) || queries.length >= cap) return;
    queries.push({ id: `q_${queries.length + 1}`, category, query: clean, purpose });
  };

  const company = norm.companyName;
  const domain = norm.mentionedDomains.find((d) => !d.includes("google.") && !d.includes("tinyurl."));

  if (company) {
    push(
      "official",
      `${quoteTerm(company)} official website about careers`,
      `Locate the official website and public company profile for ${company}.`
    );
    push(
      "registry_or_affiliation",
      `${quoteTerm(company)} company registration LinkedIn`,
      `Check corporate footprint and public company directory listings for ${company}.`
    );
    if (norm.mentionsAccreditedBody && norm.accreditationTerms.length > 0) {
      push(
        "registry_or_affiliation",
        `${quoteTerm(company)} ${norm.accreditationTerms[0]} internship program verification`,
        `Verify claimed ${norm.accreditationTerms[0]} affiliation or partnership.`
      );
    }
    push(
      "careers_or_posting",
      norm.roleTitle
        ? `${quoteTerm(company)} ${quoteTerm(norm.roleTitle)} internship`
        : norm.programName
          ? `${quoteTerm(company)} ${quoteTerm(norm.programName)}`
          : `${quoteTerm(company)} internship program`,
      "Find independent or official job postings and program pages."
    );
    push(
      "community_reviews",
      `${quoteTerm(company)} internship review reddit OR quora`,
      `Check public student experiences and community discussions mentioning ${company}.`
    );
    push(
      "risk_reports",
      `${quoteTerm(company)} internship fee OR certificate OR scam OR complaint`,
      `Check for fee-based internship complaints or public risk reports mentioning ${company}.`
    );
  }

  if (domain) {
    push(
      "domain_footprint",
      `site:${domain} internship OR careers OR about OR contact`,
      `Inspect public pages indexed under ${domain}.`
    );
  }

  if (queries.length === 0 && norm.programName) {
    push(
      "careers_or_posting",
      `${quoteTerm(norm.programName)} official internship`,
      "Identify the organization and official source behind the submitted program."
    );
    push(
      "risk_reports",
      `${quoteTerm(norm.programName)} review OR fee OR scam`,
      "Check public feedback or warnings for the program."
    );
  }

  if (queries.length === 0 && norm.submittedUrl) {
    const host = norm.finalHost ?? norm.submittedHost;
    if (host) {
      push("domain_footprint", `${host} internship verification`, "Search public references to the submitted link host.");
    }
  }

  return queries.slice(0, cap);
}
