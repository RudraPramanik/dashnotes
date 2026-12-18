export type TokenBatcher = {
  push: (chunk: string) => void;
  flushNow: () => void;
  cancel: () => void;
};

export function createTokenBatcher(apply: (chunk: string) => void): TokenBatcher {
  let pending = "";
  let frame: number | null = null;

  const flush = (): void => {
    frame = null;
    if (pending.length === 0) {
      return;
    }
    const chunk = pending;
    pending = "";
    apply(chunk);
  };

  return {
    push(chunk: string): void {
      if (chunk.length === 0) {
        return;
      }
      pending += chunk;
      if (typeof requestAnimationFrame !== "function") {
        flush();
        return;
      }
      if (frame === null) {
        frame = requestAnimationFrame(flush);
      }
    },
    flushNow(): void {
      if (frame !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(frame);
      }
      flush();
    },
    cancel(): void {
      if (frame !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(frame);
      }
      frame = null;
      pending = "";
    },
  };
}
