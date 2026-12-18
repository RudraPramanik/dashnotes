import type { CardProps } from "@/lib/ai/stream-parts";

export function GenerativeCard({ title, body }: CardProps) {
  if (title.length === 0 || body.length === 0) {
    return null;
  }
  return (
    <div className="rounded-md border bg-background px-3 py-2 text-sm">
      <p className="font-medium">{title}</p>
      <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{body}</p>
    </div>
  );
}
