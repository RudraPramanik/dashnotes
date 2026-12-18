import { renderToStaticMarkup } from "react-dom/server";

import { GenerativeChart } from "../components/chat/generative/GenerativeChart";
import { GenerativePart } from "../components/chat/generative/GenerativePart";
import {
  chartLayout,
  parseAllowlistedUi,
  partsFromSseFrames,
  partsIncludeUiName,
} from "../lib/ai/stream-parts";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

const layout = chartLayout({
  variant: "bar",
  series: [{ label: "Mar", value: 3 }],
});
assert(layout !== null && layout.bars.length === 1, "valid chart layout");
assert(
  chartLayout({ variant: "bar", series: [] }) === null,
  "chart without series has no layout",
);

const chartHtml = renderToStaticMarkup(
  <GenerativeChart variant="bar" series={[{ label: "Mar", value: 3 }]} />,
);
assert(chartHtml.includes("<svg"), "valid chart renders");
assert(
  renderToStaticMarkup(
    <GenerativeChart variant="line" series={[]} />,
  ) === "",
  "chart without series renders nothing",
);

let unknownThrew = false;
try {
  const unknownHtml = renderToStaticMarkup(
    <GenerativePart name="not-a-part" props={{}} />,
  );
  assert(unknownHtml === "", "unknown name renders nothing");
} catch {
  unknownThrew = true;
}
assert(!unknownThrew, "unknown name does not throw");
assert(parseAllowlistedUi("nope", { title: "T", body: "B" }) === null, "unknown parse");

const parts = partsFromSseFrames([
  { type: "token", content: "Hello" },
  { type: "token", content: " there" },
  {
    type: "ui",
    id: "c1",
    name: "chart",
    props: { variant: "bar", series: [{ label: "Mar", value: 1 }] },
  },
  { type: "ui", name: "list", props: { items: ["a"] } },
  { type: "ui", name: "graph", props: { nodes: [{ id: "a", label: "A" }] } },
  {
    type: "ui",
    name: "comparison_card",
    props: {
      items: [
        { label: "A", body: "one" },
        { label: "B", body: "two" },
      ],
    },
  },
  { type: "ui", name: "card", props: { title: "T", body: "B" } },
]);

assert(
  parts.some((part) => part.kind === "text" && part.text === "Hello there"),
  "tokens append into the text part",
);

const failedTool = partsFromSseFrames([
  { type: "tool_start", tool: "create_note" },
  {
    type: "tool_end",
    tool: "create_note",
    result: "error: checkpointer unavailable",
  },
]).find((part) => part.kind === "tool");
assert(
  failedTool?.kind === "tool" && failedTool.status === "failed",
  "failed tool_end stays failed",
);

const finishedTool = partsFromSseFrames([
  { type: "tool_start", tool: "search_notes" },
  { type: "tool_end", tool: "search_notes", result: "no hits" },
]).find((part) => part.kind === "tool");
assert(
  finishedTool?.kind === "tool" && finishedTool.status === "complete",
  "tool_end marks the card finished",
);
for (const name of ["card", "list", "graph", "chart", "comparison_card"] as const) {
  assert(!partsIncludeUiName(parts, name), `text-only stream has no ${name}`);
}

console.log("stream part fixtures ok");
