"use client";

import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Link from "next/link";

import { GenerativePart } from "@/components/chat/generative/GenerativePart";
import type { MessagePart, ToolPartStatus } from "@/lib/ai/stream-parts";

type AssistantMessageProps = {
  parts: MessagePart[];
  isStreaming?: boolean;
};

function toolLabel(name: string, status: ToolPartStatus): string {
  const readable = name.replaceAll("_", " ");
  if (status === "running") {
    return `Running ${readable}…`;
  }
  if (status === "failed") {
    return `${readable} failed`;
  }
  if (status === "awaiting_approval") {
    return `${readable} needs approval`;
  }
  return `${readable} finished`;
}

export function AssistantMessage({
  parts,
  isStreaming = false,
}: AssistantMessageProps) {
  return (
    <div className="flex justify-start">
      <div className="flex max-w-[85%] flex-col gap-2 text-sm leading-relaxed">
        {parts.map((part, index) => {
          const open = isStreaming && index === parts.length - 1;
          const referenceNumber =
            parts.slice(0, index + 1).filter((item) => item.kind === "citation")
              .length;
          if (part.kind === "text") {
            if (part.text.length === 0 && !open) {
              return null;
            }
            return (
              <div
                key={part.id}
                className="prose prose-sm dark:prose-invert max-w-none rounded-2xl rounded-tl-sm bg-muted px-4 py-2"
              >
                {part.text.length > 0 ? (
                  <Markdown remarkPlugins={[remarkGfm]}>{part.text}</Markdown>
                ) : null}
                {open ? <span className="ml-0.5">▌</span> : null}
              </div>
            );
          }
          if (part.kind === "citation") {
            const body = (
              <>
                <p className="font-medium">Reference {referenceNumber}</p>
                <p className="text-xs text-muted-foreground">
                  {part.citation.title || "Untitled"}
                </p>
              </>
            );
            if (!part.citation.note_id) {
              return (
                <div
                  key={part.id}
                  className="rounded-md border bg-background px-3 py-2"
                >
                  {body}
                </div>
              );
            }
            return (
              <Link
                key={part.id}
                href={`/notes/${part.citation.note_id}`}
                className="rounded-md border bg-background px-3 py-2"
              >
                {body}
              </Link>
            );
          }
          if (part.kind === "tool") {
            return (
              <div
                key={part.id}
                data-tool-status={part.status}
                className="rounded-md border bg-background px-3 py-2"
              >
                {toolLabel(part.name, part.status)}
              </div>
            );
          }
          if (part.kind === "approval") {
            return (
              <div key={part.id} className="rounded-md border bg-background px-3 py-2">
                <p className="font-medium">Approval required</p>
                <p className="text-muted-foreground">
                  {part.tool.replaceAll("_", " ")}
                </p>
              </div>
            );
          }
          return <GenerativePart key={part.id} name={part.name} props={part.props} />;
        })}
      </div>
    </div>
  );
}
