import type { ChatCitation } from "../api/types";
import {
  parseCitations,
  readStringField,
  type SseJsonPayload,
} from "../api/sse-parser";

/**
 * False while `docs/backend-frontend-contract.md` lists the generative SSE
 * part as deferred. Flip only when OpenAPI lists that payload.
 */
export const GENERATIVE_UI_PARTS_LIVE = false;

export const UI_PART_NAMES = [
  "card",
  "list",
  "graph",
  "chart",
  "comparison_card",
] as const;

export type UiPartName = (typeof UI_PART_NAMES)[number];

export type TextPart = { kind: "text"; id: string; text: string };

export type CitationPart = {
  kind: "citation";
  id: string;
  citation: ChatCitation;
};

export type ToolPartStatus =
  | "running"
  | "complete"
  | "failed"
  | "awaiting_approval";

export type ToolPart = {
  kind: "tool";
  id: string;
  name: string;
  status: ToolPartStatus;
};

export type ApprovalPart = { kind: "approval"; id: string; tool: string };

export type CardProps = { title: string; body: string };
export type ListProps = { items: string[] };
export type GraphNode = { id: string; label: string };
export type GraphEdge = { from: string; to: string };
export type GraphProps = { nodes: GraphNode[]; edges: GraphEdge[] };
export type ChartPoint = { label: string; value: number };
export type ChartProps = { variant: "bar" | "line"; series: ChartPoint[] };
export type ComparisonItem = { label: string; body: string };
export type ComparisonProps = { items: ComparisonItem[] };

export type UiProps =
  | CardProps
  | ListProps
  | GraphProps
  | ChartProps
  | ComparisonProps;

export type UiPart = {
  kind: "ui";
  id: string;
  name: UiPartName;
  props: UiProps;
};

export type MessagePart =
  | TextPart
  | CitationPart
  | ToolPart
  | ApprovalPart
  | UiPart;

export type ParsedUiPart =
  | { name: "card"; props: CardProps }
  | { name: "list"; props: ListProps }
  | { name: "graph"; props: GraphProps }
  | { name: "chart"; props: ChartProps }
  | { name: "comparison_card"; props: ComparisonProps };

export type ToolEndOutcome = "failed" | "mutation_success" | "complete";

export type BarMark = {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  value: number;
};

export type ChartLayout = {
  variant: "bar" | "line";
  width: number;
  height: number;
  bars: BarMark[];
  linePoints: string;
};

let partSeq = 0;

export function partId(prefix: string): string {
  partSeq += 1;
  return `${prefix}-${partSeq}-${Math.random().toString(16).slice(2)}`;
}

export function storedTextPart(messageId: string, content: string): TextPart {
  return { kind: "text", id: `${messageId}-text`, text: content };
}

export function emptyTextPart(id: string): TextPart {
  return { kind: "text", id, text: "" };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNonEmpty(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

export function parseAllowlistedUi(
  name: string,
  props: unknown,
): ParsedUiPart | null {
  if (!isRecord(props)) {
    return null;
  }
  if (name === "card") {
    const title = readNonEmpty(props.title);
    const body = readNonEmpty(props.body);
    if (!title || !body) {
      return null;
    }
    return { name: "card", props: { title, body } };
  }
  if (name === "list") {
    if (!Array.isArray(props.items)) {
      return null;
    }
    const items = props.items.filter(
      (item): item is string => typeof item === "string" && item.length > 0,
    );
    if (items.length === 0) {
      return null;
    }
    return { name: "list", props: { items } };
  }
  if (name === "graph") {
    if (!Array.isArray(props.nodes)) {
      return null;
    }
    const nodes: GraphNode[] = [];
    for (const node of props.nodes) {
      if (!isRecord(node)) {
        continue;
      }
      const id = readNonEmpty(node.id);
      const label = readNonEmpty(node.label);
      if (id && label) {
        nodes.push({ id, label });
      }
    }
    if (nodes.length === 0) {
      return null;
    }
    const edges: GraphEdge[] = [];
    if (Array.isArray(props.edges)) {
      const ids = new Set(nodes.map((node) => node.id));
      for (const edge of props.edges) {
        if (!isRecord(edge)) {
          continue;
        }
        const from = readNonEmpty(edge.from);
        const to = readNonEmpty(edge.to);
        if (from && to && ids.has(from) && ids.has(to)) {
          edges.push({ from, to });
        }
      }
    }
    return { name: "graph", props: { nodes, edges } };
  }
  if (name === "chart") {
    const variant = props.variant === "line" ? "line" : props.variant === "bar" ? "bar" : null;
    if (!variant || !Array.isArray(props.series)) {
      return null;
    }
    const series: ChartPoint[] = [];
    for (const point of props.series) {
      if (!isRecord(point)) {
        continue;
      }
      const label = readNonEmpty(point.label);
      const value = point.value;
      if (label && typeof value === "number" && Number.isFinite(value)) {
        series.push({ label, value });
      }
    }
    if (series.length === 0) {
      return null;
    }
    return { name: "chart", props: { variant, series } };
  }
  if (name === "comparison_card") {
    if (!Array.isArray(props.items)) {
      return null;
    }
    const items: ComparisonItem[] = [];
    for (const item of props.items) {
      if (!isRecord(item)) {
        continue;
      }
      const label = readNonEmpty(item.label);
      const body = readNonEmpty(item.body);
      if (label && body) {
        items.push({ label, body });
      }
    }
    if (items.length < 2) {
      return null;
    }
    return { name: "comparison_card", props: { items } };
  }
  return null;
}

export function chartLayout(props: ChartProps): ChartLayout | null {
  if (props.series.length === 0) {
    return null;
  }
  if (props.variant !== "bar" && props.variant !== "line") {
    return null;
  }
  const width = 320;
  const height = 140;
  const pad = 28;
  const max = Math.max(...props.series.map((point) => point.value), 1);
  const slot = (width - pad * 2) / props.series.length;
  const bars: BarMark[] = props.series.map((point, index) => {
    const barHeight = Math.max(2, ((height - pad * 2) * point.value) / max);
    return {
      x: pad + index * slot + slot * 0.15,
      y: height - pad - barHeight,
      width: Math.max(4, slot * 0.7),
      height: barHeight,
      label: point.label,
      value: point.value,
    };
  });
  const linePoints = bars
    .map((bar) => `${bar.x + bar.width / 2},${bar.y}`)
    .join(" ");
  return {
    variant: props.variant,
    width,
    height,
    bars,
    linePoints,
  };
}

export function toolResultText(result: unknown): string {
  if (typeof result === "string") {
    return result;
  }
  if (result == null) {
    return "";
  }
  try {
    return JSON.stringify(result);
  } catch {
    return "";
  }
}

export function classifyToolEnd(
  name: string,
  resultText: string,
): ToolEndOutcome {
  const resultLower = resultText.toLowerCase();
  const mutationTool = name === "create_note" || name === "update_note";
  const mutationFailed =
    mutationTool &&
    (resultLower.includes("error:") ||
      resultLower.includes("checkpointer") ||
      resultLower.includes("mutation blocked") ||
      resultLower.includes("rejected by user") ||
      resultLower.includes("note creation failed") ||
      resultLower.includes("note update failed"));
  if (mutationFailed) {
    return "failed";
  }
  if (
    mutationTool &&
    /note (created|updated) successfully/i.test(resultText)
  ) {
    return "mutation_success";
  }
  return "complete";
}

export function appendToken(parts: MessagePart[], chunk: string): MessagePart[] {
  if (chunk.length === 0) {
    return parts;
  }
  const last = parts[parts.length - 1];
  if (last && last.kind === "text") {
    const next = parts.slice();
    next[next.length - 1] = { ...last, text: last.text + chunk };
    return next;
  }
  return [...parts, { kind: "text", id: partId("text"), text: chunk }];
}

export function appendCitationCards(
  parts: MessagePart[],
  citations: ChatCitation[],
): MessagePart[] {
  if (parts.some((part) => part.kind === "citation") || citations.length === 0) {
    return parts;
  }
  const cards: CitationPart[] = citations.map((citation) => ({
    kind: "citation",
    id: `cite-${citation.note_id}-${citation.chunk_id}`,
    citation,
  }));
  return [...parts, ...cards];
}

export function appendToolStart(parts: MessagePart[], name: string): MessagePart[] {
  return [
    ...parts,
    { kind: "tool", id: partId("tool"), name, status: "running" },
  ];
}

export function updateToolStatus(
  parts: MessagePart[],
  name: string,
  status: ToolPartStatus,
): MessagePart[] {
  const index = [...parts]
    .reverse()
    .findIndex(
      (part) =>
        part.kind === "tool" &&
        part.name === name &&
        (part.status === "running" || part.status === "awaiting_approval"),
    );
  if (index < 0) {
    return parts;
  }
  const realIndex = parts.length - 1 - index;
  const current = parts[realIndex];
  if (current.kind !== "tool") {
    return parts;
  }
  const next = parts.slice();
  next[realIndex] = { ...current, status };
  return next;
}

export function appendApproval(parts: MessagePart[], tool: string): MessagePart[] {
  return [...parts, { kind: "approval", id: partId("approval"), tool }];
}

function appendParsedUi(
  parts: MessagePart[],
  payload: SseJsonPayload,
): MessagePart[] {
  const name = readStringField(payload, "name");
  if (!name) {
    return parts;
  }
  const parsed = parseAllowlistedUi(name, payload.props);
  if (!parsed) {
    return parts;
  }
  const id = readStringField(payload, "id") ?? partId("ui");
  return [...parts, { kind: "ui", id, name: parsed.name, props: parsed.props }];
}

export function applySseFrame(
  parts: MessagePart[],
  payload: SseJsonPayload,
): MessagePart[] {
  if (payload.type === "token") {
    const content = readStringField(payload, "content");
    return content ? appendToken(parts, content) : parts;
  }
  if (payload.type === "metadata") {
    return appendCitationCards(parts, parseCitations(payload.citations));
  }
  if (payload.type === "tool_start") {
    return appendToolStart(parts, readStringField(payload, "tool") ?? "tool");
  }
  if (payload.type === "tool_end") {
    const name = readStringField(payload, "tool") ?? "tool";
    const outcome = classifyToolEnd(name, toolResultText(payload.result));
    return updateToolStatus(
      parts,
      name,
      outcome === "failed" ? "failed" : "complete",
    );
  }
  if (payload.type === "approval_required") {
    const tool = readStringField(payload, "tool") ?? "tool";
    return appendApproval(updateToolStatus(parts, tool, "awaiting_approval"), tool);
  }
  if (payload.type === "ui") {
    if (!GENERATIVE_UI_PARTS_LIVE) {
      return parts;
    }
    return appendParsedUi(parts, payload);
  }
  return parts;
}

export function partsFromSseFrames(frames: SseJsonPayload[]): MessagePart[] {
  let parts: MessagePart[] = [emptyTextPart("live-text")];
  for (const frame of frames) {
    parts = applySseFrame(parts, frame);
  }
  return parts;
}

export function partsIncludeUiName(
  parts: MessagePart[],
  name: UiPartName,
): boolean {
  return parts.some((part) => part.kind === "ui" && part.name === name);
}
