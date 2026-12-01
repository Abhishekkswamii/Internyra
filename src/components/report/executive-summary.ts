import type { ResearchReport } from "@/lib/research/types";

export interface ExecutivePoint {
  id: "company" | "opportunity" | "channel" | "signals" | "action";
  label: string;
  detail: string;
  tone: "neutral" | "positive" | "caution" | "risk";
}

function hostFromUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

/**
 * Distill up to 5 evidence-backed executive takeaways strictly from observed
 * research fields. Dimensions with no real data are omitted rather than invented.
 */
export function buildFivePointSummary(research: ResearchReport): ExecutivePoint[] {
  const points: ExecutivePoint[] = [];

  // 1. Company verification
  const companyParts: string[] = [];
  if (research.company.name) companyParts.push(research.company.name);
  const officialHost = hostFromUrl(research.company.officialUrl);
  if (officialHost) {
    companyParts.push(`official domain verified as ${officialHost}`);
  } else if (research.company.websitePresence) {
    companyParts.push(`web presence: ${research.company.websitePresence.replace(/_/g, " ")}`);
  }
  if (research.company.summary && companyParts.length === 0) {
    companyParts.push(research.company.summary);
  }
  if (companyParts.length > 0) {
    points.push({
      id: "company",
      label: "Company & identity",
      detail: companyParts.join(" — "),
      tone: officialHost
        ? "positive"
        : research.company.websitePresence === "mismatched" || research.company.websitePresence === "not_established"
          ? "caution"
          : "neutral",
    });
  }

  // 2. Opportunity & affiliation
  const opp = research.opportunityProfile;
  const oppParts: string[] = [];
  if (opp?.programName || research.role) {
    oppParts.push(opp?.programName || research.role || "");
  }
  if (opp?.compensationOrFeeSummary) {
    oppParts.push(opp.compensationOrFeeSummary);
  }
  if (opp?.accreditedBodyMentioned) {
    const corr = (opp.accreditationCorroboration ?? "unverified").replace(/_/g, " ");
    oppParts.push(`affiliation (${opp.accreditedBodyMentioned}): ${corr}`);
  }
  if (oppParts.length > 0) {
    points.push({
      id: "opportunity",
      label: "Opportunity scope",
      detail: oppParts.join(" · "),
      tone: opp?.accreditationCorroboration === "contradicted" ? "risk" : "neutral",
    });
  }

  // 3. Recruiter & link trace
  const link = research.linkInvestigation;
  const channelParts: string[] = [];
  if (research.recruiter.name) {
    channelParts.push(`${research.recruiter.name} (${research.recruiter.corroboration.replace(/_/g, " ")})`);
  } else if (research.recruiter.channelType && research.recruiter.channelType !== "unknown") {
    channelParts.push(`Outreach channel: ${research.recruiter.channelType.replace(/_/g, " ")}`);
  }
  if (link?.submittedUrl) {
    if (link.shortenerUsed) channelParts.push("uses a URL shortener");
    if (link.thirdPartyFormHosted) channelParts.push("routes to a third-party form");
    if (link.domainAlignment && link.domainAlignment !== "unknown") {
      channelParts.push(`domain alignment: ${link.domainAlignment.replace(/_/g, " ")}`);
    }
  }
  if (channelParts.length > 0) {
    const isRiskyChannel = Boolean(
      link?.shortenerUsed ||
      link?.domainAlignment === "different_domain" ||
      research.recruiter.corroboration === "contradicted" ||
      research.recruiter.corroboration === "not_corroborated"
    );
    points.push({
      id: "channel",
      label: "Channel & link trace",
      detail: channelParts.join(" · "),
      tone: isRiskyChannel ? "caution" : "neutral",
    });
  }

  // 4. Evidence & risk balance
  const factsCount = research.facts.length;
  const riskCount = research.riskIndicators.length;
  const contraCount = research.contradictions?.length ?? 0;
  const feeCount = research.feeOrPaymentRequests.length;
  if (factsCount > 0 || riskCount > 0 || contraCount > 0 || feeCount > 0) {
    const metrics: string[] = [];
    if (factsCount > 0) metrics.push(`${factsCount} confirmed fact${factsCount === 1 ? "" : "s"}`);
    if (riskCount > 0) metrics.push(`${riskCount} caution signal${riskCount === 1 ? "" : "s"}`);
    if (contraCount > 0) metrics.push(`${contraCount} contradiction${contraCount === 1 ? "" : "s"}`);
    if (feeCount > 0) metrics.push("payment/fee mention detected");
    points.push({
      id: "signals",
      label: "Evidence & risk balance",
      detail: metrics.join(" · "),
      tone: contraCount > 0 || feeCount > 0 ? "risk" : riskCount > 0 ? "caution" : "positive",
    });
  }

  // 5. Primary next step
  if (research.nextSteps.length > 0 && research.nextSteps[0]) {
    points.push({
      id: "action",
      label: "Suggested next step",
      detail: research.nextSteps[0],
      tone: "neutral",
    });
  }

  return points.slice(0, 5);
}
