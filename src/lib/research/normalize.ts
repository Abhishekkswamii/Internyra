import "server-only";
import type { RedirectHop, SafeFetchResult } from "@/lib/security/fetch-guard";
import { analyzeText } from "@/lib/engine/text";

export interface NormalizedInspectionInput {
  kind: "link" | "message" | "document";
  submittedUrl?: string;
  submittedHost?: string;
  finalUrl?: string;
  finalHost?: string;
  redirectChain: RedirectHop[];
  isShortener: boolean;
  isGoogleForm: boolean;
  isThirdPartyHost: boolean;
  companyName?: string;
  programName?: string;
  roleTitle?: string;
  pageTitle?: string;
  pageText?: string;
  fetchCode?: string;
  fetchError?: string;
  fetchStatusCode?: number;
  contentHash?: string;
  /** Non-PII public corporate/recruiter domains found in the submission or page. */
  mentionedDomains: string[];
  /** Extracted contact channels without raw personal addresses/phones. */
  contactChannels: string[];
  /** True when AICTE, government, university, or accredited scheme is mentioned. */
  mentionsAccreditedBody: boolean;
  accreditationTerms: string[];
  mentionsFeeOrPayment: boolean;
  feeSignals: string[];
  /** PII-redacted concise summary safe for search query construction and caching. */
  safeTextSummary: string;
}

const SHORTENER_HOSTS = new Set([
  "tinyurl.com",
  "bit.ly",
  "forms.gle",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "lnkd.in",
  "shorturl.at",
  "cutt.ly",
  "rb.gy",
]);

const THIRD_PARTY_FORM_OR_PORTAL_HOSTS = new Set([
  "docs.google.com",
  "forms.gle",
  "forms.office.com",
  "forms.microsoft.com",
  "typeform.com",
  "airtable.com",
  "jotform.com",
  "notion.so",
  "notion.site",
]);

const FREE_MAIL_DOMAINS = new Set([
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "proton.me",
  "protonmail.com",
  "icloud.com",
  "rediffmail.com",
]);

const EMAIL_RE = /\b([a-z0-9._%+-]+)@([a-z0-9.-]+\.[a-z]{2,})\b/gi;
const PHONE_RE = /(?:\+?\d[\d\s\-().]{7,}\d)/g;
const ACCREDITED_RE = /\b(aicte|nptel|ugc|ministry\s+of\s+education|nsdc|skill\s+india|nasscom|niit|iso\s*\d{4})\b/gi;

function safeHost(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return undefined;
  }
}

export function stripPii(text: string): string {
  return text
    .replace(EMAIL_RE, (_m, _local, domain: string) => {
      const lower = domain.toLowerCase();
      return FREE_MAIL_DOMAINS.has(lower) ? `[redacted-email@${lower}]` : `[contact@${lower}]`;
    })
    .replace(PHONE_RE, "[redacted-phone]");
}

/**
 * Attempts to split structured form/job titles such as:
 * "AICTE Skill Building Program 2026 | Uplyx Solutions"
 * or "Data Analyst Intern - Northwind Labs"
 */
export function extractEntityFromTitle(title?: string): { company?: string; program?: string } {
  if (!title) return {};
  const cleaned = title.replace(/\s+/g, " ").trim();
  const pipeParts = cleaned.split(/\s*[|]\s*/).filter(Boolean);
  if (pipeParts.length >= 2) {
    const right = pipeParts[pipeParts.length - 1].trim();
    const left = pipeParts.slice(0, -1).join(" | ").trim();
    if (right.length >= 2 && right.length <= 70 && !/google forms|microsoft forms|typeform|careers/i.test(right)) {
      return { program: left, company: right };
    }
    return { program: left };
  }
  const dashParts = cleaned.split(/\s+[-\u2013\u2014]\s+/).filter(Boolean);
  if (dashParts.length >= 2) {
    const last = dashParts[dashParts.length - 1].trim();
    if (last.length >= 2 && last.length <= 70 && !/google forms|apply|careers|jobs/i.test(last)) {
      return { program: dashParts[0].trim(), company: last };
    }
  }
  return {};
}

export function normalizeInspectionInput(
  input: { kind: "link" | "message" | "document"; url?: string; text?: string; company?: string; role?: string },
  page?: SafeFetchResult
): NormalizedInspectionInput {
  const submittedHost = safeHost(input.url);
  const finalUrl = page?.finalUrl ?? input.url;
  const finalHost = safeHost(finalUrl);
  const redirectChain = page?.redirectChain ?? [];

  const isShortener = Boolean(
    (submittedHost && SHORTENER_HOSTS.has(submittedHost)) ||
      redirectChain.some((h) => SHORTENER_HOSTS.has(safeHost(h.url) ?? ""))
  );
  const isGoogleForm = Boolean(
    finalHost === "docs.google.com" && (finalUrl ?? "").includes("/forms")
  ) || finalHost === "forms.gle";
  const isThirdPartyHost = Boolean(
    finalHost && (THIRD_PARTY_FORM_OR_PORTAL_HOSTS.has(finalHost) || SHORTENER_HOSTS.has(finalHost))
  );

  const combinedText = [input.text, page?.title, page?.text].filter(Boolean).join("\n");
  const localSignals = combinedText ? analyzeText(combinedText) : null;
  const titleParsed = extractEntityFromTitle(page?.title);

  const companyName =
    input.company?.trim() ||
    titleParsed.company ||
    localSignals?.organizationNames?.[0] ||
    undefined;

  const programName =
    titleParsed.program ||
    (isGoogleForm && page?.title ? page.title.trim() : undefined) ||
    undefined;

  const mentionedDomains = new Set<string>();
  const contactChannels = new Set<string>();
  for (const m of combinedText.matchAll(EMAIL_RE)) {
    const domain = m[2].toLowerCase();
    if (FREE_MAIL_DOMAINS.has(domain)) {
      contactChannels.add(`Free webmail address (@${domain})`);
    } else {
      mentionedDomains.add(domain);
      contactChannels.add(`Email domain @${domain}`);
    }
  }
  if (/whatsapp|wa\.me/i.test(combinedText)) contactChannels.add("WhatsApp");
  if (/telegram|t\.me/i.test(combinedText)) contactChannels.add("Telegram");
  if (isGoogleForm) contactChannels.add("Google Forms intake");
  if (finalHost && !THIRD_PARTY_FORM_OR_PORTAL_HOSTS.has(finalHost) && !SHORTENER_HOSTS.has(finalHost)) {
    mentionedDomains.add(finalHost);
  }

  const accreditationTerms = Array.from(
    new Set(Array.from(combinedText.matchAll(ACCREDITED_RE), (m) => m[1].toUpperCase().replace(/\s+/g, " ")))
  );

  const feeSignals = (localSignals?.paymentRequests ?? []).map((p) => stripPii(p.excerpt).slice(0, 140));
  const safeBaseText = stripPii([page?.title, input.text, page?.text].filter(Boolean).join("\n")).replace(/\s+/g, " ").trim();

  return {
    kind: input.kind,
    submittedUrl: input.url,
    submittedHost,
    finalUrl,
    finalHost,
    redirectChain,
    isShortener,
    isGoogleForm,
    isThirdPartyHost,
    companyName,
    programName,
    roleTitle: input.role?.trim() || undefined,
    pageTitle: page?.title,
    pageText: page?.text,
    fetchCode: page?.code,
    fetchError: page?.error,
    fetchStatusCode: page?.statusCode,
    contentHash: page?.contentHash,
    mentionedDomains: [...mentionedDomains].slice(0, 5),
    contactChannels: [...contactChannels],
    mentionsAccreditedBody: accreditationTerms.length > 0,
    accreditationTerms,
    mentionsFeeOrPayment: feeSignals.length > 0,
    feeSignals,
    safeTextSummary: safeBaseText.slice(0, 700),
  };
}
