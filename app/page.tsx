"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { useChat } from "@ai-sdk/react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpenText,
  ChevronDown,
  CircleAlert,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { CourtFlight, ShuttleMark } from "@/components/BrandArt";
import ChatInput from "@/components/ChatInput";
import ChatOutput from "@/components/ChatOutput";
import { AI_MODELS, VECTOR_SEARCH_CONFIG } from "@/lib/constants";
import {
  describeChatError,
  KNOWLEDGE_CATALOG,
  SUGGESTED_QUESTIONS,
} from "@/lib/knowledge";

function WelcomeDesk({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div className="empty-desk">
      <div className="empty-intro">
        <h3>先问一个具体的问题。</h3>
        <p>
          把你在球场上遇到的疑问交给知识台。回答会优先使用检索片段，并把依据与边界一并交代清楚。
        </p>
      </div>

      <section className="prompt-group" aria-labelledby="prompt-group-title">
        <div className="desk-section-heading">
          <h4 id="prompt-group-title">从这些问题开始</h4>
          <span>点击即提问</span>
        </div>
        <div className="prompt-list">
          {SUGGESTED_QUESTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="prompt-button"
              onClick={() => onAsk(item.question)}
            >
              <span className="prompt-tag">{item.category}</span>
              <span className="prompt-question">{item.question}</span>
              <ArrowUpRight
                className="prompt-arrow"
                size={18}
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </section>

      <section className="scope-note" id="scope" aria-labelledby="scope-title">
        <div className="scope-heading">
          <ShieldCheck size={17} strokeWidth={2} aria-hidden="true" />
          <h4 id="scope-title">回答边界</h4>
        </div>
        <p>
          聚焦羽毛球的规则、技术、装备与赛事。检索资料不足时会标注“可能不完整或不准确”，与羽毛球无关的问题会被礼貌拒绝。
        </p>
      </section>

      <section
        className="source-preview"
        aria-labelledby="source-preview-title"
      >
        <div className="desk-section-heading">
          <h4 id="source-preview-title">引用如何呈现</h4>
          <span>检索依据分三层抵达</span>
        </div>
        <ol className="source-layers">
          <li>
            <span className="layer-number" aria-hidden="true">
              01
            </span>
            <div>
              <strong>相关片段</strong>
              <span>本次实际命中的知识库上下文</span>
            </div>
          </li>
          <li>
            <span className="layer-number" aria-hidden="true">
              02
            </span>
            <div>
              <strong>可追溯出处</strong>
              <span>条目标题、原文链接、更新时间</span>
            </div>
          </li>
          <li>
            <span className="layer-number" aria-hidden="true">
              03
            </span>
            <div>
              <strong>边界提示</strong>
              <span>资料不足或超出范围时明确标注</span>
            </div>
          </li>
        </ol>
      </section>

      <details className="source-directory" id="directory">
        <summary>
          <span className="directory-title">
            <BookOpenText size={16} strokeWidth={2} aria-hidden="true" />
            预设知识目录
          </span>
          <span className="directory-meta">
            {KNOWLEDGE_CATALOG.length} 条种子来源
            <ChevronDown
              className="directory-chevron"
              size={17}
              aria-hidden="true"
            />
          </span>
        </summary>
        <ul className="directory-list">
          {KNOWLEDGE_CATALOG.map((source) => (
            <li key={source.id}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{source.label}</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function ChatFailure({
  message,
  onRetry,
  onReset,
}: {
  message?: string;
  onRetry: () => void;
  onReset: () => void;
}) {
  const failure = describeChatError(message);

  return (
    <div className="chat-failure" role="alert">
      <span className="failure-icon" aria-hidden="true">
        <CircleAlert size={19} strokeWidth={2} />
      </span>
      <div className="failure-copy">
        <h3>{failure.title}</h3>
        <p>{failure.detail}</p>
        <div className="failure-actions">
          <button type="button" className="retry-button" onClick={onRetry}>
            <RotateCcw size={15} aria-hidden="true" />
            重新检索
          </button>
          <button type="button" className="reset-button" onClick={onReset}>
            开始新对话
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const {
    input,
    messages,
    status,
    error,
    setInput,
    setMessages,
    handleSubmit,
    append,
    reload,
    stop,
  } = useChat();
  const deskScrollRef = useRef<HTMLDivElement>(null);
  const isBusy = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (messages.length === 0) return;
    const container = deskScrollRef.current;
    if (!container) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [messages, status]);

  function focusComposer() {
    const inputElement = document.getElementById("question-input");
    if (!inputElement) return;
    const targetTop =
      inputElement.getBoundingClientRect().top +
      window.scrollY -
      Math.max((window.innerHeight - 80) * 0.5, 0);
    window.scrollTo({ top: Math.max(0, targetTop), behavior: "auto" });
    inputElement.focus({ preventScroll: true });
  }

  function askSuggested(question: string) {
    if (isBusy) return;
    setInput("");
    void append({ role: "user", content: question });
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        if (window.scrollY < maxScroll) {
          window.scrollTo({ top: maxScroll, behavior: "auto" });
        }
      });
    });
  }

  function submitQuestion(event: FormEvent<HTMLFormElement>) {
    if (isBusy || input.trim().length === 0) {
      event.preventDefault();
      return;
    }
    handleSubmit(event);
  }

  function resetConversation() {
    if (isBusy) stop();
    setInput("");
    setMessages([]);
    window.requestAnimationFrame(() => {
      document.getElementById("question-input")?.focus({ preventScroll: true });
    });
  }

  return (
    <>
      <a className="skip-link" href="#desk">
        跳到知识台
      </a>
      <main className="site" id="top">
        <div className="court-ambient" aria-hidden="true" />

        <header className="topbar">
          <a className="brand" href="#top" aria-label="RAGShuttle 羽智 RAG 首页">
            <span className="brand-mark">
              <ShuttleMark size={29} />
            </span>
            <span className="brand-word">RAGShuttle</span>
            <span className="brand-cn">羽智 RAG</span>
          </a>

          <nav className="main-nav" aria-label="页面导航">
            <a href="#desk">知识台</a>
            <a href="#scope">知识边界</a>
            <a href="#directory">知识目录</a>
          </nav>

          <button
            type="button"
            className="header-action"
            onClick={focusComposer}
          >
            开始提问
            <ArrowDownRight size={17} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </header>

        <div className="workspace">
          <section className="editorial" aria-labelledby="hero-title">
            <div className="hero-copy">
              <h1 id="hero-title">
                <span>把每个球路，</span>
                <span className="hero-highlight">问到出处。</span>
              </h1>
              <p className="hero-lede">
                专为羽毛球而建的 AI 知识台。覆盖规则、技术、装备与赛事，
                <strong>先检索知识库，再组织回答</strong>
                ，把依据与边界一并摆在你面前。
              </p>
            </div>

            <div className="hero-art">
              <CourtFlight />
            </div>

            <dl className="specs" aria-label="知识台规格">
              <div className="spec">
                <dt>单次检索上限</dt>
                <dd>
                  <strong>{VECTOR_SEARCH_CONFIG.matchCount}</strong>
                  <span>段上下文</span>
                </dd>
              </div>
              <div className="spec">
                <dt>最低相似度阈值</dt>
                <dd>
                  <strong>{VECTOR_SEARCH_CONFIG.matchThreshold.toFixed(1)}</strong>
                  <span>相似度</span>
                </dd>
              </div>
              <div className="spec">
                <dt>预设知识目录</dt>
                <dd>
                  <strong>{KNOWLEDGE_CATALOG.length}</strong>
                  <span>条种子来源</span>
                </dd>
              </div>
            </dl>
          </section>

          <section
            className={`desk${messages.length > 0 ? " desk--active" : ""}`}
            id="desk"
            aria-labelledby="desk-title"
          >
            <header className="desk-header">
              <div className="desk-identity">
                <span className="desk-badge">
                  <ShuttleMark size={20} />
                </span>
                <h2 id="desk-title">知识台</h2>
              </div>
              <button
                type="button"
                className="new-chat"
                onClick={resetConversation}
                disabled={messages.length === 0}
              >
                <RotateCcw size={15} strokeWidth={2} aria-hidden="true" />
                新对话
              </button>
            </header>

            <div className="desk-scroll" ref={deskScrollRef}>
              {messages.length === 0 ? (
                <WelcomeDesk onAsk={askSuggested} />
              ) : (
                <>
                  <ChatOutput messages={messages} status={status} />
                  {status === "error" && error ? (
                    <ChatFailure
                      message={error.message}
                      onRetry={() => void reload()}
                      onReset={resetConversation}
                    />
                  ) : null}
                </>
              )}
            </div>

            <ChatInput
              input={input}
              isBusy={isBusy}
              onInputChange={setInput}
              onSubmit={submitQuestion}
              onStop={stop}
            />
          </section>
        </div>
      </main>
    </>
  );
}
