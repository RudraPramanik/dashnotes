import type { ComparisonProps } from "@/lib/ai/stream-parts";

export function GenerativeComparison({ items }: ComparisonProps) {
  if (items.length < 2) {
    return null;
  }
  return (
    <div className="grid gap-2 rounded-md border bg-background p-2 text-sm sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="rounded-md bg-muted px-3 py-2">
          <p className="font-medium">{item.label}</p>
          <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
            {item.body}
          </p>
        </div>
      ))}
    </div>
  );
}
