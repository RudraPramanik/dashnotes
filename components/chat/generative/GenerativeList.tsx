import type { ListProps } from "@/lib/ai/stream-parts";

export function GenerativeList({ items }: ListProps) {
  if (items.length === 0) {
    return null;
  }
  return (
    <ul className="list-disc space-y-1 rounded-md border bg-background px-5 py-2 text-sm">
      {items.map((item, index) => (
        <li key={`${index}-${item}`}>{item}</li>
      ))}
    </ul>
  );
}
