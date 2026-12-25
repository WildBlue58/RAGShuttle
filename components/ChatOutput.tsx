"use client";

import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import type { Message } from "ai";
import ReactMarkdown from "react-markdown";
import {
  BookOpenText,
  Check,
  ChevronDown,
  CircleAlert,
  Copy,
  ExternalLink,
  FileText,
  ShieldAlert,
} from "lucide-react";
import {
  formatSimilarity,
  formatSourceDate,
  readRetrievedSources,
  type RetrievedSource,
} from "@/lib/knowledge";
import { ShuttleMark } from "@/components/BrandArt";

interface ChatOutputProps {
  messages: Message[];
  status: string;
}

function cleanAnswer(content: string): string {
  return content
    .replace(/\n*\s*信息最后更新日期[：:]\s*\d{4}年\d{1,2}月\s*\n*/gi, "\n")
    .replace(/\n*\s*最后更新[：:]\s*\d{4}年\d{1,2}月\s*\n*/gi, "\n")
    .replace(/\n*\s*信息最后更新[：:]\s*\d{4}年\d{1,2}月\s*\n*/gi, "\n")
    .replace(/\n*\s*Date Updated[：:]\s*\d{4}[-/]\d{1,2}\s*\n*/gi, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function renderCitationText(
  text: string,
  sourceIndices: Set<number>,
  anchorPrefix: string
): ReactNode {
  const pattern = /\[(\d+)\]/g;
  const parts: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const sourceIndex = Number(match[1]);
    if (!sourceIndices.has(sourceIndex)) continue;
    if (match.index > cursor) parts.push(text.slice(cursor, match.index));
    const matchEnd = match.index + match[0].length;
    const punctuation =
      /^[。，、；：？！）》」』】.,;:!?]/.exec(text.slice(matchEnd))?.[0] ?? "";
    parts.push(
      <span
        key={`citation-${match.index}-${sourceIndex}`}
        className="citation-cluster"
      >
        <a
          href={`#${anchorPrefix}-source-${sourceIndex}`}
          className="inline-citation"
          aria-label={`查看第 ${sourceIndex} 条来源`}
        >
          {sourceIndex}
        </a>
        {punctuation}
      </span>
    );
    cursor = matchEnd + punctuation.length;
  }

  if (parts.length === 0) return text;
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <Fragment>{parts}</Fragment>;
}

function injectCitations(
  children: ReactNode,
  sourceIndices: Set<number>,
  anchorPrefix: string
): ReactNode {
  if (sourceIndices.size === 0) return children;

  return Children.map(children, (child) => {
    if (typeof child === "string") {
      return renderCitationText(child, sourceIndices, anchorPrefix);
    }
    if (
      isValidElement(child) &&
      (child.type === "strong" || child.type === "em" || child.type === "del")
    ) {
      const element = child as ReactElement<{ children?: ReactNode }>;
      return cloneElement(
        element,
        undefined,
        injectCitations(element.props.children, sourceIndices, anchorPrefix)
      );
    }
    return child;
  });
}

function SourceList({
  sources,
  anchorPrefix,
}: {
  sources: RetrievedSource[];
  anchorPrefix: string;
}) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <details
      className="sources"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="sources-summary">
        <span className="sources-summary-title">
          <BookOpenText size={16} strokeWidth={2} aria-hidden="true" />
          本次检索来源
          <span className="sources-count">{sources.length} 条</span>
        </span>
        <ChevronDown
          className="sources-chevron"
          size={17}
          aria-hidden="true"
        />
      </summary>
      <ol className="sources-list">
        {sources.map((source) => {
          const similarity = formatSimilarity(source.similarity);
          const updated = formatSourceDate(source.updatedAt);
          const content = (
            <>
              <span className="source-index" aria-hidden="true">
                {source.index}
              </span>
              <span className="source-main">
                <span className="source-title">{source.title}</span>
                <span className="source-meta">
                  <span>{source.domain}</span>
                  {similarity ? <span>{similarity}</span> : null}
                  {updated ? <span>{updated}</span> : null}
                </span>
              </span>
              {source.url ? (
                <ExternalLink
                  className="source-external"
                  size={15}
                  aria-hidden="true"
                />
              ) : (
                <FileText
                  className="source-external"
                  size={15}
                  aria-hidden="true"
                />
              )}
            </>
          );

          return (
            <li
              key={`${source.id}-${source.index}`}
              id={`${anchorPrefix}-source-${source.index}`}
              className="source-item"
            >
              {source.url ? (
                <a
                  className="source-link"
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${source.title}，在新窗口打开来源`}
                >
                  {content}
                </a>
              ) : (
                <div className="source-link">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </details>
  );
}

function CopyAnswerButton({ content }: { content: string }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle"
  );
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) {
        window.clearTimeout(resetTimer.current);
      }
    };
  }, []);

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(content);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
    if (resetTimer.current !== null) {
      window.clearTimeout(resetTimer.current);
    }
    resetTimer.current = window.setTimeout(() => setCopyState("idle"), 1800);
  }

  const label =
    copyState === "copied"
      ? "已复制"
      : copyState === "error"
        ? "复制失败"
        : "复制回答";

  return (
    <button
      type="button"
      className={`copy-answer${
        copyState !== "idle" ? ` copy-answer--${copyState}` : ""
      }`}
      onClick={() => void copyAnswer()}
      aria-label={label}
    >
      <span aria-live="polite">
        {copyState === "copied" ? (
          <Check size={14} strokeWidth={2.2} aria-hidden="true" />
        ) : copyState === "error" ? (
          <CircleAlert size={14} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <Copy size={14} strokeWidth={2} aria-hidden="true" />
        )}
        {label}
      </span>
    </button>
  );
}

function AssistantMessage({
  message,
  isLast,
  isStreaming,
}: {
  message: Message;
  isLast: boolean;
  isStreaming: boolean;
}) {
  const content = cleanAnswer(message.content);
  const { annotated, sources } = readRetrievedSources(message.annotations);
  const sourceIndices = new Set(sources.map((source) => source.index));
  const anchorPrefix = `answer-${message.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const canCopy = Boolean(content) && (!isLast || !isStreaming);

  if (!content && sources.length === 0) return null;

  return (
    <article className="message-assistant" aria-label="羽智 RAG 的回答">
      <div className="message-assistant-head">
        <span className="assistant-dot">
          <ShuttleMark size={15} />
        </span>
        <span>羽智 RAG</span>
        {isLast && isStreaming ? (
          <span className="answer-status">正在生成</span>
        ) : null}
        {canCopy ? <CopyAnswerButton content={content} /> : null}
      </div>
      {content ? (
        <div className="message-copy">
          <ReactMarkdown
            components={{
              h1: ({ children }) => (
                <h4>
                  {injectCitations(children, sourceIndices, anchorPrefix)}
                </h4>
              ),
              h2: ({ children }) => (
                <h4>
                  {injectCitations(children, sourceIndices, anchorPrefix)}
                </h4>
              ),
              h3: ({ children }) => (
                <h4>
                  {injectCitations(children, sourceIndices, anchorPrefix)}
                </h4>
              ),
              h4: ({ children }) => (
                <h4>
                  {injectCitations(children, sourceIndices, anchorPrefix)}
                </h4>
              ),
              p: ({ children }) => (
                <p>
                  {injectCitations(children, sourceIndices, anchorPrefix)}
                </p>
              ),
              li: ({ children }) => (
                <li>
                  {injectCitations(children, sourceIndices, anchorPrefix)}
                </li>
              ),
              td: ({ children }) => (
                <td>
                  {injectCitations(children, sourceIndices, anchorPrefix)}
                </td>
              ),
              th: ({ children }) => (
                <th>
                  {injectCitations(children, sourceIndices, anchorPrefix)}
                </th>
              ),
              a: ({ href, children }) => (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {children}
                </a>
              ),
              code: ({ className, children, ...props }) => {
                const isInline = !className;
                return isInline ? (
                  <code {...props}>{children}</code>
                ) : (
                  <code className={className} {...props}>
                    {children}
                  </code>
                );
              },
              table: ({ children }) => (
                <div className="answer-table-scroll">
                  <table>{children}</table>
                </div>
              ),
            }}
          >
            {content}
          </ReactMarkdown>
        </div>
      ) : null}
      {annotated && sources.length === 0 && content ? (
        <div className="grounding-warning" role="note">
          <ShieldAlert size={17} strokeWidth={2} aria-hidden="true" />
          <div>
            <strong>本次未命中知识库片段</strong>
            <span>回答缺少可追溯来源，请把结论视为待核实信息。</span>
          </div>
        </div>
      ) : null}
      {sources.length > 0 ? (
        <SourceList sources={sources} anchorPrefix={anchorPrefix} />
      ) : null}
    </article>
  );
}

function PendingAnswer() {
  return (
    <div className="pending-answer" role="status" aria-live="polite">
      <span className="assistant-dot">
        <ShuttleMark size={15} />
      </span>
      <div>
        <p>正在检索知识库并组织回答…</p>
        <span className="typing-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}

export default function ChatOutput({ messages, status }: ChatOutputProps) {
  const lastMessage = messages[messages.length - 1];
  const hasVisibleAnswer =
    lastMessage?.role === "assistant" &&
    (lastMessage.content.trim().length > 0 ||
      readRetrievedSources(lastMessage.annotations).sources.length > 0);
  const showPending = status === "submitted" || (status === "streaming" && !hasVisibleAnswer);

  return (
    <div className="messages" aria-live="polite" aria-label="对话消息">
      {messages.map((message, index) => {
        if (message.role === "user") {
          return (
            <article
              key={message.id ?? `user-${index}`}
              className="message-user"
              aria-label="你的问题"
            >
              <p>{message.content}</p>
            </article>
          );
        }

        if (message.role !== "assistant") return null;
        return (
          <AssistantMessage
            key={message.id ?? `assistant-${index}`}
            message={message}
            isLast={index === messages.length - 1}
            isStreaming={status === "streaming"}
          />
        );
      })}
      {showPending ? <PendingAnswer /> : null}
    </div>
  );
}
