import { createDataStreamResponse, embed, streamText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { VECTOR_SEARCH_CONFIG, AI_MODELS } from "@/lib/constants";
import { extractRetrievedSources, type RetrievedSource } from "@/lib/knowledge";
import type { ChunkItem, ChatMessage, SystemPrompt } from "@/lib/types";

type MissingConfigurationError = Error & { code: "NOT_CONFIGURED" };

function requireClients() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!supabaseUrl || !supabaseKey || !openaiKey) {
    const error = new Error(
      "知识服务尚未配置，请设置 OPENAI_API_KEY、SUPABASE_URL 与 SUPABASE_KEY。"
    ) as MissingConfigurationError;
    error.code = "NOT_CONFIGURED";
    throw error;
  }

  return {
    supabase: createClient(supabaseUrl, supabaseKey),
    openai: createOpenAI({
      apiKey: openaiKey,
      baseURL: process.env.OPENAI_API_BASE_URL,
    }),
  };
}

/**
 * 生成文本的向量嵌入
 * @param message 用户消息
 * @returns 向量嵌入数组
 */
async function generateEmbedding(
  openai: ReturnType<typeof createOpenAI>,
  message: string,
  abortSignal: AbortSignal
): Promise<number[]> {
  try {
    const { embedding } = await embed({
      model: openai.embedding(AI_MODELS.embedding),
      value: message,
      abortSignal,
    });
    return embedding;
  } catch (error) {
    console.error("生成向量嵌入失败:", error);
    throw new Error("无法生成文本向量，请稍后重试");
  }
}

/**
 * 从向量数据库检索相关上下文
 * @param embedding 查询向量
 * @returns 格式化的上下文字符串
 */
async function fetchRelevantContext(
  supabase: SupabaseClient,
  embedding: number[]
): Promise<{ context: string; sources: RetrievedSource[] }> {
  try {
    const { data, error } = await supabase.rpc("get_relevant_chunks", {
      query_vector: embedding,
      match_threshold: VECTOR_SEARCH_CONFIG.matchThreshold,
      match_count: VECTOR_SEARCH_CONFIG.matchCount,
    });

    if (error) {
      console.error("向量检索失败:", error);
      throw new Error("无法检索相关上下文信息");
    }

    if (!data || data.length === 0) {
      return { context: "未找到相关上下文信息", sources: [] };
    }

    const chunks = data as ChunkItem[];
    const formattedChunks = chunks.map((item, index) => ({
      index: index + 1,
      content: item.content,
      url: item.url,
      dateUpdated: item.date_updated,
    }));

    return {
      context: JSON.stringify(formattedChunks),
      sources: extractRetrievedSources(chunks),
    };
  } catch (error) {
    console.error("获取相关上下文失败:", error);
    throw error;
  }
}

/**
 * 创建系统提示词
 * @param context 检索到的上下文信息
 * @param userQuestion 用户问题
 * @returns 系统提示消息对象
 */
function createPrompt(context: string, userQuestion: string): SystemPrompt {
  return {
    role: "system",
    content: `
    你是一名严谨、专业的羽毛球知识助手。请优先依据以下检索上下文回答问题：
    ----------------
    上下文开始
    ${context}
    上下文结束
    ----------------
    
    请以 Markdown 格式返回答案。答案应清晰、专业、易于阅读。
    
    重要提示：
    - 当某个结论使用了上下文片段时，在该句或该要点的末尾标注对应序号，例如 [1] 或 [2][3]。
    - 不要编造检索来源、链接、日期或资料中没有的事实。
    - 如果上下文没有提供足够信息，再用你的知识补充，并明确写出"以下补充信息可能不完整或不准确"。
    - 如果用户询问与羽毛球无关的问题，请礼貌说明你只能回答羽毛球相关的问题。
    - 不要在回答末尾重复显示上下文中的更新日期，来源元数据会由界面单独展示。
    
    ----------------
    问题: ${userQuestion}
    ----------------
    `,
  };
}

/**
 * 处理聊天 API 请求
 * @param req 请求对象
 * @returns 流式响应
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const { supabase, openai } = requireClients();

    // 验证请求格式
    const body = await req.json();
    if (!body.messages || !Array.isArray(body.messages)) {
      return new Response(
        JSON.stringify({ error: "无效的请求格式：缺少 messages 字段" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const messages: ChatMessage[] = body.messages;
    if (messages.length === 0) {
      return new Response(JSON.stringify({ error: "消息列表不能为空" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const latestMessage = messages[messages.length - 1];
    if (!latestMessage?.content) {
      return new Response(
        JSON.stringify({ error: "最后一条消息内容不能为空" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // 生成向量嵌入
    const embedding = await generateEmbedding(
      openai,
      latestMessage.content,
      req.signal
    );

    // 检索相关上下文
    const { context, sources } = await fetchRelevantContext(supabase, embedding);

    // 创建提示词
    const prompt = createPrompt(context, latestMessage.content);

    // 生成流式响应
    const result = streamText({
      model: openai(AI_MODELS.llm),
      messages: [prompt, ...messages],
      abortSignal: req.signal,
    });

    return createDataStreamResponse({
      execute(dataStream) {
        dataStream.writeMessageAnnotation({
          kind: "rag-sources",
          sources,
        });
        result.mergeIntoDataStream(dataStream, { sendUsage: false });
      },
      onError(error) {
        console.error("回答流生成失败:", error);
        return "生成回答时发生错误，请稍后重试。";
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error as Partial<MissingConfigurationError>).code === "NOT_CONFIGURED"
    ) {
      return new Response(
        JSON.stringify({
          code: "NOT_CONFIGURED",
          error: "知识服务尚未连接，请先配置本地环境变量。",
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        }
      );
    }

    console.error("聊天 API 处理失败:", error);
    const errorMessage =
      error instanceof Error ? error.message : "服务器内部错误";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: error instanceof SyntaxError ? 400 : 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
}
