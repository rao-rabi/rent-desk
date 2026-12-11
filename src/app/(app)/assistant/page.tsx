"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/ui";
import { answer, SUGGESTIONS, type Answer } from "@/lib/assistant";
import { Button, Input, PageHeader } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Message = { from: "user"; text: string } | { from: "bot"; answer: Answer };

export default function AssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  const ask = (text: string) => {
    const question = text.trim();
    if (!question || thinking) return;
    setMessages((m) => [...m, { from: "user", text: question }]);
    setDraft("");
    setThinking(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const reply = answer(question, useStore.getState());
      setMessages((m) => [...m, { from: "bot", answer: reply }]);
      setThinking(false);
    }, 700);
  };

  const chips = (
    <div className="flex flex-wrap gap-2">
      {SUGGESTIONS.map((s) => (
        <button key={s} onClick={() => ask(s)} disabled={thinking} className="rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-medium hover:border-brand hover:text-brand disabled:opacity-50">
          {s}
        </button>
      ))}
    </div>
  );

  return (
    <div>
      <PageHeader
        title="AI assistant"
        sub="Ask about your properties in plain words"
        actions={messages.length > 0 && <Button icon="refresh" disabled={thinking} onClick={() => setMessages([])}>New chat</Button>}
      />
      <section className="flex h-[calc(100dvh-230px)] min-h-[440px] flex-col rounded-xl border border-line bg-white">
        <div className="flex items-start gap-2 border-b border-line px-4 py-2.5 text-xs text-muted">
          <Icon name="info" size={14} className="mt-px" />
          AI example: answers come from preset rules over the sample data. The full product would connect to a live AI model.
        </div>
        <div ref={log} className="flex-1 space-y-4 overflow-y-auto px-4 py-5" role="log" aria-live="polite" aria-label="Conversation">
          {messages.length === 0 && (
            <div className="mx-auto max-w-xl pt-4 md:pt-8">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
                <Icon name="sparkle" size={21} />
              </span>
              <h2 className="text-[17px] font-bold">What would you like to know?</h2>
              <p className="mb-4 mt-1 text-muted">I can look up rent, contracts, expenses and repairs, and draft messages to tenants.</p>
              {chips}
            </div>
          )}
          {messages.map((m, i) =>
            m.from === "user" ? (
              <div key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-white">{m.text}</div>
            ) : (
              <Reply key={i} answer={m.answer} />
            ),
          )}
          {thinking && (
            <div className="flex w-fit gap-1.5 rounded-2xl rounded-bl-md bg-canvas px-4 py-3.5" aria-label="Thinking">
              {[0, 150, 300].map((d) => (
                <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d}ms` }} />
              ))}
            </div>
          )}
        </div>
        <form
          className="flex gap-2 border-t border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            ask(draft);
          }}
        >
          <label htmlFor="ask" className="sr-only">
            Ask a question
          </label>
          <Input id="ask" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask a question" autoComplete="off" />
          <Button type="submit" variant="primary" icon="send" disabled={!draft.trim() || thinking}>
            Ask
          </Button>
        </form>
      </section>
      {messages.length > 0 && <div className="mt-3">{chips}</div>}
    </div>
  );
}

function Reply({ answer: a }: { answer: Answer }) {
  const [arabic, setArabic] = useState(false);
  const body = a.draft && (arabic ? a.draft.arabic : a.draft.english);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(body ?? "");
      toast("Message copied");
    } catch {
      toast("Couldn't copy. Select the text and copy it instead.", "error");
    }
  };
  return (
    <div className="anim-up w-full max-w-[560px] rounded-2xl rounded-bl-md bg-canvas px-4 py-3">
      <p>{a.text}</p>
      {!!a.items?.length && (
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
          {a.items.map((it, i) => {
            const row = (
              <>
                <span className="min-w-0">
                  <b className="block font-semibold">{it.label}</b>
                  {it.note && <span className="text-xs text-muted">{it.note}</span>}
                </span>
                <span className="tabular shrink-0 font-semibold">{it.value}</span>
              </>
            );
            const cls = "flex items-center justify-between gap-3 px-3.5 py-2.5";
            return <li key={i}>{it.href ? <Link href={it.href} className={`${cls} hover:bg-[#f8f9fa]`}>{row}</Link> : <div className={cls}>{row}</div>}</li>;
          })}
        </ul>
      )}
      {a.draft && (
        <div className="mt-3 rounded-lg border border-line bg-white p-3.5">
          <div className="mb-3 flex gap-1.5" role="group" aria-label="Language">
            {[false, true].map((ar) => (
              <button key={String(ar)} aria-pressed={arabic === ar} onClick={() => setArabic(ar)} className={`rounded-md px-2.5 py-1 text-xs font-semibold ${arabic === ar ? "bg-brand-soft text-brand" : "text-muted hover:text-ink"}`}>
                {ar ? "العربية" : "English"}
              </button>
            ))}
          </div>
          <p className="whitespace-pre-line text-[13px]" dir={arabic ? "rtl" : "ltr"} lang={arabic ? "ar" : "en"}>
            {body}
          </p>
          <div className="mt-3.5 flex gap-2">
            <Button size="sm" onClick={copy}>Copy</Button>
            <Button size="sm" variant="primary" icon="send" onClick={() => toast(`Message sent to ${a.draft?.to} (demo)`, "info")}>
              Send
            </Button>
          </div>
        </div>
      )}
      {a.link && (
        <Link href={a.link.href} className="mt-3 inline-flex items-center gap-1 rounded text-[13px] font-semibold text-brand hover:underline">
          {a.link.label} <Icon name="chevronRight" size={14} />
        </Link>
      )}
    </div>
  );
}
