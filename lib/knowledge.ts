export const KNOWLEDGE_CATALOG = [
  {
    id: "badminton",
    label: "羽毛球运动",
    url: "https://en.wikipedia.org/wiki/Badminton",
  },
  {
    id: "rules",
    label: "竞赛规则",
    url: "https://en.wikipedia.org/wiki/Badminton_rules",
  },
  {
    id: "techniques",
    label: "击球技术",
    url: "https://en.wikipedia.org/wiki/Badminton_techniques",
  },
  {
    id: "shuttlecock",
    label: "羽毛球装备",
    url: "https://en.wikipedia.org/wiki/Shuttlecock",
  },
  {
    id: "olympics",
    label: "奥运赛事",
    url: "https://en.wikipedia.org/wiki/Badminton_at_the_Summer_Olympics",
  },
  {
    id: "players",
    label: "运动员索引",
    url: "https://en.wikipedia.org/wiki/List_of_badminton_players",
  },
] as const;

export type KnowledgeCatalogEntry = (typeof KNOWLEDGE_CATALOG)[number];

export const SUGGESTED_QUESTIONS = [
  {
    id: "scoring",
    category: "规则",
    question: "羽毛球比赛通常采用怎样的计分制？",
  },
  {
    id: "clear",
    category: "技术",
    question: "高远球的发力，应该怎样从脚传到手上？",
  },
  {
    id: "racket",
    category: "装备",
    question: "选球拍时，拍重和平衡点会怎样影响打法？",
  },
] as const;

export type SuggestedQuestion = (typeof SUGGESTED_QUESTIONS)[number];

export type RetrievedSource = {
  id: string;
  index: number;
  title: string;
  url: string | null;
  domain: string;
  updatedAt: string | null;
  similarity: number | null;
};

export interface ChatFailure {
  title: string;
  detail: string;
}

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, "").toLowerCase();
}

function findCatalogEntry(url: string | null) {
  if (!url) return undefined;
  const normalized = normalizeUrl(url);
  return KNOWLEDGE_CATALOG.find((entry) => normalizeUrl(entry.url) === normalized);
}

function hostnameOf(url: string | null): string {
  if (!url) return "knowledge-base";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "knowledge-base";
  }
}

export function extractRetrievedSources(raw: unknown): RetrievedSource[] {
  if (!Array.isArray(raw)) return [];

  return raw.flatMap((item, index): RetrievedSource[] => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    if (typeof record.content !== "string" || record.content.trim().length === 0) {
      return [];
    }

    const rawUrl = typeof record.url === "string" ? record.url.trim() : null;
    const url = rawUrl && /^https?:\/\//i.test(rawUrl) ? rawUrl : null;
    const catalogEntry = findCatalogEntry(url);
    const rawSimilarity = record.similarity;
    const similarity =
      typeof rawSimilarity === "number" && Number.isFinite(rawSimilarity)
        ? Math.max(0, Math.min(1, rawSimilarity))
        : null;

    return [
      {
        id:
          typeof record.id === "string" && record.id
            ? record.id
            : `chunk-${index + 1}`,
        index: index + 1,
        title: catalogEntry?.label ?? hostnameOf(url),
        url,
        domain: hostnameOf(url),
        updatedAt:
          typeof record.date_updated === "string" ? record.date_updated : null,
        similarity,
      },
    ];
  });
}

export function readRetrievedSources(annotations: unknown): {
  annotated: boolean;
  sources: RetrievedSource[];
} {
  if (!Array.isArray(annotations)) return { annotated: false, sources: [] };

  let latest: RetrievedSource[] = [];
  let annotated = false;
  for (const annotation of annotations) {
    if (
      !annotation ||
      typeof annotation !== "object" ||
      (annotation as Record<string, unknown>).kind !== "rag-sources"
    ) {
      continue;
    }

    const sources = (annotation as Record<string, unknown>).sources;
    if (!Array.isArray(sources)) continue;

    annotated = true;
    latest = sources.flatMap((source, index): RetrievedSource[] => {
      if (!source || typeof source !== "object") return [];
      const record = source as Record<string, unknown>;
      if (typeof record.title !== "string" || !record.title.trim()) return [];
      const url =
        typeof record.url === "string" && /^https?:\/\//i.test(record.url)
          ? record.url
          : null;
      const similarity = record.similarity;
      return [
        {
          id: typeof record.id === "string" ? record.id : `source-${index + 1}`,
          index:
            typeof record.index === "number" && Number.isFinite(record.index)
              ? record.index
              : index + 1,
          title: record.title,
          url,
          domain:
            typeof record.domain === "string" && record.domain
              ? record.domain
              : hostnameOf(url),
          updatedAt:
            typeof record.updatedAt === "string" ? record.updatedAt : null,
          similarity:
            typeof similarity === "number" && Number.isFinite(similarity)
              ? Math.max(0, Math.min(1, similarity))
              : null,
        },
      ];
    });
  }

  return { annotated, sources: latest };
}

export function findRetrievedSources(annotations: unknown): RetrievedSource[] {
  return readRetrievedSources(annotations).sources;
}

export function describeChatError(rawMessage?: string): ChatFailure {
  if (!rawMessage) {
    return {
      title: "这次检索没有完成",
      detail: "知识服务暂时没有返回结果，请稍后重试。",
    };
  }

  let detail = rawMessage;
  let code = "";
  try {
    const parsed = JSON.parse(rawMessage) as { error?: unknown; code?: unknown };
    if (typeof parsed.error === "string") detail = parsed.error;
    if (typeof parsed.code === "string") code = parsed.code;
  } catch {
    // 网络层或代理层错误通常不是 JSON。
  }

  if (code === "NOT_CONFIGURED" || /尚未配置|NOT_CONFIGURED/.test(detail)) {
    return {
      title: "知识服务尚未连接",
      detail:
        "请在本地环境变量中配置 OPENAI_API_KEY、SUPABASE_URL 与 SUPABASE_KEY，然后重试。",
    };
  }

  if (/Failed to fetch|NetworkError|Load failed|fetch failed|network/i.test(detail)) {
    return {
      title: "暂时无法连接知识服务",
      detail: "请检查网络连接后重试，你的问题仍保留在当前对话里。",
    };
  }

  return {
    title: "这次检索没有完成",
    detail: "知识服务暂时没有返回结果，请稍后重试。",
  };
}

export function formatSimilarity(similarity: number | null): string | null {
  if (similarity === null) return null;
  return `相似度 ${Math.round(similarity * 100)}%`;
}

export function formatSourceDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `更新于 ${year}-${month}-${day}`;
}
