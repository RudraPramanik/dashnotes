import { parseAllowlistedUi } from "@/lib/ai/stream-parts";
import { GenerativeCard } from "@/components/chat/generative/GenerativeCard";
import { GenerativeChart } from "@/components/chat/generative/GenerativeChart";
import { GenerativeComparison } from "@/components/chat/generative/GenerativeComparison";
import { GenerativeGraph } from "@/components/chat/generative/GenerativeGraph";
import { GenerativeList } from "@/components/chat/generative/GenerativeList";

type GenerativePartProps = {
  name: string;
  props: unknown;
};

export function GenerativePart({ name, props }: GenerativePartProps) {
  let parsed: ReturnType<typeof parseAllowlistedUi> = null;
  try {
    parsed = parseAllowlistedUi(name, props);
  } catch {
    return null;
  }
  if (!parsed) {
    return null;
  }
  if (parsed.name === "card") {
    return <GenerativeCard title={parsed.props.title} body={parsed.props.body} />;
  }
  if (parsed.name === "list") {
    return <GenerativeList items={parsed.props.items} />;
  }
  if (parsed.name === "graph") {
    return (
      <GenerativeGraph nodes={parsed.props.nodes} edges={parsed.props.edges} />
    );
  }
  if (parsed.name === "chart") {
    return (
      <GenerativeChart variant={parsed.props.variant} series={parsed.props.series} />
    );
  }
  return <GenerativeComparison items={parsed.props.items} />;
}
