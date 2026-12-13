import { useLanguage } from "./LanguageProvider";
import { useChat, type Chat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { ArrowUp, Square, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { KLASS_LABEL } from "@/lib/hydro/format";

import { AgentMark, Box } from "./bits";
import { saveChat } from "./chat-store";

export type AgentSession = {
  key: string;
  title: string;
  subtitle: string;
  suggestions: string[];
  chat: Chat<UIMessage>;
};

const TOOL_TITLE: Record<string, string> = {
  get_plant: "Slår upp ett verk",
  search_plants: "Söker bland verken",
  nearby_plants: "Hämtar närliggande verk",
  top_candidates: "Hämtar undersökningslistan",
  web_search: "Söker på webben",
};

const rowsSchema = z.object({
  note: z.string().optional(),
  plants: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      country: z.string(),
      verdict: z.enum(["promising", "uncertain", "check", "unsuitable"]),
      probability_pct: z.number(),
      median_flow_m3s: z.number(),
      distance_km: z.number().optional(),
    }),
  ),
});

/** Plant lists from the agent's lookups, as rows that jump to the plant on the map. */
function PlantRows({ output, onSelect }: { output: unknown; onSelect: (id: string) => void }) {
  const { t, f } = useLanguage();
  const parsed = rowsSchema.safeParse(output);
  if (!parsed.success) return <ToolOutput output={output} errorText={undefined} />;
  const { plants, note } = parsed.data;
  return (
    <div className="text-xs">
      {note ? <p className="mb-1 text-muted-foreground">{t(note)}</p> : null}
      {plants.length === 0 ? (
        <p className="text-muted-foreground">{t("Inga verk hittades.")}</p>
      ) : null}
      <ul className="divide-y divide-border">
        {plants.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onSelect(p.id)}
              className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] gap-2 py-1 text-left hover:bg-secondary"
            >
              <span className="truncate">
                {t(p.name)} <span className="text-muted-foreground">{p.country}</span>
              </span>
              <span className="text-muted-foreground">
                {p.distance_km != null ? t("{{0}} km · ", [f(p.distance_km, 1)]) : ""}
                {p.verdict === "unsuitable" || p.verdict === "check"
                  ? t(KLASS_LABEL[p.verdict])
                  : t("P {{0}} %", [f(p.probability_pct)])}{" "}
                {t("· Q50 ")}
                {f(p.median_flow_m3s)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AgentMessage({
  message,
  onSelect,
  compact = false,
}: {
  message: UIMessage;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  return (
    <Message from={message.role}>
      <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
        {message.parts.map((part, i) => {
          const key = `${message.id}-${i}`;
          if (part.type === "text") {
            return message.role === "user" ? (
              <span key={key}>{part.text}</span>
            ) : (
              <div key={key}>
                <div className={compact && !expanded ? "line-clamp-8" : undefined}>
                  <MessageResponse>{part.text}</MessageResponse>
                </div>
                {compact ? (
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="mt-1 cursor-pointer text-xs font-medium text-primary underline"
                  >
                    {expanded ? t("Visa kortfattat") : t("Visa hela svaret och källor")}
                  </button>
                ) : null}
              </div>
            );
          }
          if (part.type === "dynamic-tool") {
            return (
              <Tool key={key} defaultOpen={false} className="mb-0">
                <ToolHeader
                  type="dynamic-tool"
                  state={part.state}
                  toolName={part.toolName}
                  title={t(TOOL_TITLE[part.toolName] ?? part.toolName)}
                />
                <ToolContent>
                  <ToolInput input={part.input} />
                  {part.state === "output-available" ? (
                    <PlantRows output={part.output} onSelect={onSelect} />
                  ) : null}
                  {part.state === "output-error" ? (
                    <ToolOutput output={undefined} errorText={part.errorText} />
                  ) : null}
                </ToolContent>
              </Tool>
            );
          }
          return null;
        })}
      </MessageContent>
    </Message>
  );
}

/** The agent's chat for one location, in a side sheet. */
export function AgentPanel({
  session,
  onClose,
  onSelectPlant,
  onSaved,
  inline = false,
}: {
  session: AgentSession;
  onClose: () => void;
  onSelectPlant: (id: string) => void;
  onSaved: () => void;
  inline?: boolean;
}) {
  const { t } = useLanguage();
  const { messages, status, error, sendMessage, stop, setMessages, regenerate, clearError } =
    useChat({
      chat: session.chat,
    });
  const [question, setQuestion] = useState("");
  const busy = status === "submitted" || status === "streaming";
  const last = messages.at(-1);
  const waiting =
    busy && (last?.role !== "assistant" || !last.parts.some((p) => p.type === "text" && p.text));
  const lastAnswer = messages.findLast((m) => m.role === "assistant");
  const noSearchAnswer = lastAnswer?.parts.some(
    (p) =>
      p.type === "text" &&
      (p.text.includes("Ingen webbsökning utfördes") ||
        p.text.includes("No web search was performed")),
  );

  useEffect(() => {
    if (status !== "ready") return;
    saveChat(session.key, messages);
    onSaved();
  }, [status, messages, session.key, onSaved]);

  const submit = (message: PromptInputMessage) => {
    const text = message.text.trim();
    if (text && !busy) void sendMessage({ text });
  };

  const content = (
    <>
      {inline && noSearchAnswer && !busy ? (
        <div className="mt-3 rounded-lg bg-caution p-2 text-xs">
          <p>
            {t(
              "Det sparade svaret saknar webbsökning. Uppdatera för en ny bedömning med källor (kostar AI-credits).",
            )}
          </p>
          <button
            type="button"
            className="mt-1 cursor-pointer font-semibold text-primary underline"
            onClick={() =>
              sendMessage({
                text: "Uppdatera platsens sammanfattning med webbsökning och hämtade källor. Högst 60 ord, viktigaste osäkerheten och nästa mätning. Märk slutsatser och länka källor.",
              })
            }
          >
            {t("Uppdatera med webbsökning")}
          </button>
        </div>
      ) : null}
      {!inline ? (
        <SheetHeader className="shrink-0 border-b border-border px-4 py-3 text-left">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 pr-8">
            <AgentMark className="size-9 shrink-0" />
            <div className="min-w-0">
              <SheetTitle className="truncate font-display text-base">{session.title}</SheetTitle>
              <SheetDescription className="truncate text-xs">{session.subtitle}</SheetDescription>
            </div>
            {messages.length > 0 && !busy ? (
              <button
                type="button"
                title={t("Rensa analysen")}
                aria-label={t("Rensa analysen")}
                onClick={() => {
                  clearError();
                  setMessages([]);
                }}
                className="cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Trash2 className="size-4" />
              </button>
            ) : null}
          </div>
        </SheetHeader>
      ) : null}

      <Conversation className={inline ? "h-[min(420px,55dvh)] min-h-0 flex-none" : "min-h-0 flex-1"}>
        <ConversationContent scrollClassName="overflow-y-auto overscroll-y-contain" className={inline ? "gap-3 p-0 py-3" : "gap-4 p-4"}>
          {messages.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <AgentMark className="size-14" />
              <p className="max-w-xs text-sm text-muted-foreground">
                {t(
                  "Agenten läser screeningens tal och söker på webben efter det som inte syns i datan, med källor. Den verifierar inget i fält.",
                )}
              </p>
              <div className="flex flex-col gap-1.5">
                {session.suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void sendMessage({ text: s })}
                    className="cursor-pointer rounded-lg border border-primary px-3 py-1.5 text-sm text-primary hover:bg-primary hover:text-primary-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {messages
            .filter((m, i) => !inline || i !== 0 || m.role !== "user")
            .map((m, i) => (
              <AgentMessage
                key={m.id}
                message={m}
                onSelect={onSelectPlant}
                compact={inline && i === 0}
              />
            ))}
          {waiting ? (
            <Shimmer className="text-sm">{t("Agenten går igenom datan och söker källor…")}</Shimmer>
          ) : null}
          {error ? (
            <Box warn className="my-0 text-sm">
              {error.message || t("Agenten kunde inte svara just nu.")}{" "}
              <button
                type="button"
                className="cursor-pointer font-semibold text-primary underline"
                onClick={() => {
                  clearError();
                  void regenerate();
                }}
              >
                {t("Försök igen")}
              </button>
            </Box>
          ) : null}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className={inline ? "shrink-0 border-t border-border pt-3" : "shrink-0 border-t border-border p-3"}>
        {inline ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!question.trim() || busy) return;
              submit({ text: question });
              setQuestion("");
            }}
            className="flex items-center gap-2 rounded-xl border border-input bg-background p-2 focus-within:ring-2 focus-within:ring-ring/40"
          >
            <input
              aria-label={t("Fråga agenten om platsen")}
              placeholder={t("Fråga om platsen…")}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="min-w-0 flex-1 bg-transparent px-1 text-sm outline-hidden"
            />
            <button
              type={busy ? "button" : "submit"}
              aria-label={busy ? t("Stoppa") : t("Skicka")}
              disabled={!busy && !question.trim()}
              onClick={busy ? () => void stop() : undefined}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary text-primary-foreground disabled:cursor-default disabled:opacity-40"
            >
              {busy ? <Square className="size-3.5" /> : <ArrowUp className="size-4" />}
            </button>
          </form>
        ) : (
          <PromptInput onSubmit={submit}>
            <PromptInputTextarea
              autoFocus={!inline}
              aria-label={t("Fråga agenten om platsen")}
              placeholder={t("Fråga agenten om platsen…")}
              className={inline ? "min-h-10 text-sm" : undefined}
            />
            <PromptInputFooter className="justify-end">
              <PromptInputSubmit status={status} onStop={() => void stop()} />
            </PromptInputFooter>
          </PromptInput>
        )}
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          {t("AI-genererat · ej fältverifierat. Sparas i den här webbläsaren.")}
        </p>
      </div>
    </>
  );
  if (inline) return content;
  return (
    <Sheet open onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">{content}</SheetContent>
    </Sheet>
  );
}
