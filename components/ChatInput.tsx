"use client";

import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUp, Square } from "lucide-react";

interface ChatInputProps {
  input: string;
  isBusy: boolean;
  onInputChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onStop: () => void;
}

export default function ChatInput({
  input,
  isBusy,
  onInputChange,
  onSubmit,
  onStop,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canSubmit = input.trim().length > 0 && !isBusy;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(Math.max(textarea.scrollHeight, 52), 144)}px`;
  }, [input]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!canSubmit) {
      event.preventDefault();
      return;
    }
    onSubmit(event);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const nativeEvent = event.nativeEvent;
    const isComposing =
      nativeEvent.isComposing || nativeEvent.keyCode === 229;

    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !isComposing &&
      canSubmit
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <div className="desk-composer">
      <form
        className="composer-form"
        onSubmit={handleSubmit}
        aria-busy={isBusy}
      >
        <label className="composer-label" htmlFor="question-input">
          向知识台提问
        </label>
        <div className="composer-row">
          <textarea
            ref={textareaRef}
            id="question-input"
            name="question"
            className="composer-input"
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="例如：双打发球有哪些落点限制？"
            rows={1}
            autoComplete="off"
            enterKeyHint="send"
            aria-describedby="composer-hint"
            spellCheck={false}
          />
          {isBusy ? (
            <button
              type="button"
              className="send-button send-button--stop"
              onClick={onStop}
              aria-label="停止生成"
            >
              <Square size={16} strokeWidth={2.4} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              className="send-button"
              disabled={!canSubmit}
              aria-label="发送问题"
            >
              <ArrowUp size={21} strokeWidth={2.4} aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="composer-hint" id="composer-hint">
          <span className="hint-desktop">Enter 发送 · Shift + Enter 换行</span>
          <span className="hint-mobile">输入法选词时不会误发</span>
          <span className="composer-scope">仅限羽毛球相关提问</span>
        </p>
      </form>
    </div>
  );
}
