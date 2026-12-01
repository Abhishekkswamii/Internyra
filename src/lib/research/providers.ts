import "server-only";
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import { getServerConfig } from "@/lib/config/env";
import {
  classifyHttpStatus,
  ProviderError,
  type Citation,
  type GenerateRequest,
  type GenerateResult,
  type ProviderClient,
  type ProviderId,
  type SearchRequest,
  type SearchResult,
} from "./types";

function statusOf(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const e = err as { status?: number; statusCode?: number; cause?: { status?: number } };
  return e.status ?? e.statusCode ?? e.cause?.status;
}

export class OpenAIProvider implements ProviderClient {
  readonly id = "openai" as const;
  constructor(private apiKey: string, public model: string) {}

  async generate(req: GenerateRequest): Promise<GenerateResult> {
    const client = new OpenAI({ apiKey: this.apiKey, timeout: req.timeoutMs, maxRetries: 0 });
    try {
      const response = await client.responses.create({
        model: this.model,
        instructions: req.system,
        input: req.user,
        max_output_tokens: req.maxOutputTokens,
        ...(req.webSearch
          ? { tools: [{ type: "web_search" as const }], include: ["web_search_call.action.sources"] }
          : {
              text: {
                format: req.jsonSchema
                  ? { type: "json_schema" as const, name: "internyra_report", strict: false, schema: req.jsonSchema }
                  : { type: "json_object" as const },
              },
            }),
      } as never);

      const output = (response as {
        output_text?: string;
        output?: {
          type?: string;
          action?: { query?: string; queries?: string[]; sources?: { url?: string; title?: string }[] };
          content?: {
            annotations?: { type?: string; url?: string; title?: string; start_index?: number; end_index?: number }[];
          }[];
        }[];
      });

      const { citations, queries, webSearchUsed } = extractOpenAiSearchMeta(output);
      return {
        text: output.output_text ?? "",
        model: this.model,
        webSearchUsed: req.webSearch && webSearchUsed,
        searchQueries: queries,
        citations,
      };
    } catch (err) {
      if (err instanceof ProviderError) throw err;
      throw classifyHttpStatus(statusOf(err), "openai", (err as { name?: string })?.name);
    }
  }

  async search(req: SearchRequest): Promise<SearchResult> {
    const client = new OpenAI({ apiKey: this.apiKey, timeout: req.timeoutMs, maxRetries: 0 });
    try {
      const response = await client.responses.create({
        model: this.model,
        instructions: req.system,
        input: req.user,
        max_output_tokens: req.maxOutputTokens,
        tools: [{ type: "web_search" as const }],
        include: ["web_search_call.action.sources"],
      } as never);

      const output = response as {
        output_text?: string;
        output?: {
          type?: string;
          action?: { query?: string; queries?: string[]; sources?: { url?: string; title?: string }[] };
          content?: {
            annotations?: { type?: string; url?: string; title?: string }[];
          }[];
        }[];
      };
      const meta = extractOpenAiSearchMeta(output);
      return {
        notes: output.output_text ?? "",
        model: this.model,
        webSearchUsed: meta.webSearchUsed || meta.citations.length > 0,
        queriesExecuted: meta.queries.length > 0 ? meta.queries : req.plannedQueries,
        citations: meta.citations,
      };
    } catch (err) {
      if (err instanceof ProviderError) throw err;
      throw classifyHttpStatus(statusOf(err), "openai", (err as { name?: string })?.name);
    }
  }
}

function extractOpenAiSearchMeta(output: {
  output?: {
    type?: string;
    action?: { query?: string; queries?: string[]; sources?: { url?: string; title?: string }[] };
    content?: {
      annotations?: { type?: string; url?: string; title?: string }[];
    }[];
  }[];
}): { citations: Citation[]; queries: string[]; webSearchUsed: boolean } {
  const seen = new Set<string>();
  const citations: Citation[] = [];
  const queries: string[] = [];
  let webSearchUsed = false;

  for (const item of output.output ?? []) {
    if (item.type === "web_search_call") {
      webSearchUsed = true;
      if (item.action?.query) queries.push(item.action.query);
      if (Array.isArray(item.action?.queries)) {
        for (const q of item.action.queries) if (q) queries.push(q);
      }
      for (const s of item.action?.sources ?? []) {
        if (s.url && !seen.has(s.url)) {
          seen.add(s.url);
          citations.push({ url: s.url, title: s.title });
        }
      }
    }
    for (const part of item.content ?? []) {
      for (const a of part.annotations ?? []) {
        if (a.type === "url_citation" && a.url && !seen.has(a.url)) {
          seen.add(a.url);
          citations.push({ url: a.url, title: a.title });
        }
      }
    }
  }
  return { citations, queries: [...new Set(queries)], webSearchUsed };
}

export class GeminiProvider implements ProviderClient {
  readonly id = "gemini" as const;
  constructor(private apiKey: string, public model: string) {}

  async generate(req: GenerateRequest): Promise<GenerateResult> {
    const ai = new GoogleGenAI({ apiKey: this.apiKey });
    try {
      const config: Record<string, unknown> = {
        systemInstruction: req.system,
        temperature: 0.15,
        maxOutputTokens: req.maxOutputTokens,
        httpOptions: { timeout: req.timeoutMs },
      };
      if (req.webSearch) {
        config.tools = [{ googleSearch: {} }];
      } else {
        config.responseMimeType = "application/json";
        if (req.jsonSchema) config.responseJsonSchema = req.jsonSchema;
      }

      const res = await ai.models.generateContent({
        model: this.model,
        contents: req.user,
        config: config as never,
      } as never);

      const { citations, queries, webSearchUsed } = extractGeminiGrounding(res);
      return {
        text: res.text ?? "",
        model: this.model,
        webSearchUsed: req.webSearch && webSearchUsed,
        searchQueries: queries,
        citations,
      };
    } catch (err) {
      if (err instanceof ProviderError) throw err;
      throw classifyHttpStatus(statusOf(err), "gemini", (err as { name?: string })?.name);
    }
  }

  async search(req: SearchRequest): Promise<SearchResult> {
    const ai = new GoogleGenAI({ apiKey: this.apiKey });
    try {
      const res = await ai.models.generateContent({
        model: this.model,
        contents: req.user,
        config: {
          systemInstruction: req.system,
          temperature: 0.15,
          maxOutputTokens: req.maxOutputTokens,
          httpOptions: { timeout: Math.max(req.timeoutMs, 35_000) },
          tools: [{ googleSearch: {} }],
        } as never,
      } as never);

      const meta = extractGeminiGrounding(res);
      return {
        notes: res.text ?? "",
        model: this.model,
        webSearchUsed: meta.webSearchUsed || meta.citations.length > 0,
        queriesExecuted: meta.queries.length > 0 ? meta.queries : req.plannedQueries,
        citations: meta.citations,
      };
    } catch (err) {
      if (err instanceof ProviderError) throw err;
      throw classifyHttpStatus(statusOf(err), "gemini", (err as { name?: string })?.name);
    }
  }
}

function extractGeminiGrounding(res: unknown): { citations: Citation[]; queries: string[]; webSearchUsed: boolean } {
  const candidates = (res as { candidates?: unknown[] })?.candidates ?? [];
  const meta = (candidates[0] as {
    groundingMetadata?: {
      webSearchQueries?: string[];
      groundingChunks?: { web?: { uri?: string; title?: string; domain?: string } }[];
      groundingSupports?: { segment?: { text?: string }; groundingChunkIndices?: number[] }[];
    };
  })?.groundingMetadata;

  const snippetsByIndex = new Map<number, string>();
  for (const sup of meta?.groundingSupports ?? []) {
    const text = sup.segment?.text?.trim();
    if (!text) continue;
    for (const idx of sup.groundingChunkIndices ?? []) {
      if (!snippetsByIndex.has(idx)) snippetsByIndex.set(idx, text.slice(0, 320));
    }
  }

  const seen = new Set<string>();
  const citations: Citation[] = [];
  (meta?.groundingChunks ?? []).forEach((c, idx) => {
    const url = c.web?.uri;
    if (!url || seen.has(url)) return;
    seen.add(url);
    citations.push({
      url,
      title: c.web?.title || c.web?.domain,
      snippet: snippetsByIndex.get(idx),
    });
  });

  const queries = (meta?.webSearchQueries ?? []).filter((q): q is string => typeof q === "string" && q.trim().length > 0);
  const webSearchUsed = Boolean(queries.length || citations.length);
  return { citations, queries, webSearchUsed };
}

export function configuredProviders(env: NodeJS.ProcessEnv = process.env): {
  providers: ProviderClient[];
  geminiConfigured: boolean;
  openaiConfigured: boolean;
  webSearch: boolean;
  timeoutMs: number;
} {
  const cfg = getServerConfig(env);
  const byId = new Map<ProviderId, ProviderClient>();
  if (cfg.GEMINI_API_KEY) byId.set("gemini", new GeminiProvider(cfg.GEMINI_API_KEY, cfg.GEMINI_MODEL));
  if (cfg.OPENAI_API_KEY) byId.set("openai", new OpenAIProvider(cfg.OPENAI_API_KEY, cfg.OPENAI_MODEL));

  const order = cfg.AI_PROVIDER_ORDER.split(",")
    .map((s) => s.trim().toLowerCase() as ProviderId)
    .filter((id, i, all) => (id === "gemini" || id === "openai") && all.indexOf(id) === i);

  const providers: ProviderClient[] = [];
  for (const id of order) {
    const p = byId.get(id);
    if (p) providers.push(p);
  }
  for (const [id, p] of byId) if (!order.includes(id)) providers.push(p);

  return {
    providers,
    geminiConfigured: Boolean(cfg.GEMINI_API_KEY),
    openaiConfigured: Boolean(cfg.OPENAI_API_KEY),
    webSearch: cfg.AI_WEB_SEARCH_ENABLED,
    timeoutMs: cfg.AI_TIMEOUT_MS,
  };
}
