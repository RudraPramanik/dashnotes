"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { deleteThread, renameThread } from "@/lib/api/ai/threads";
import { useThreads } from "@/lib/hooks/ai/use-threads";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/lib/stores/auth-store";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";

type SessionListProps = {
  sheetOpen?: boolean;
  onSheetOpenChange?: (open: boolean) => void;
};

export function SessionList({
  sheetOpen = false,
  onSheetOpenChange,
}: SessionListProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const workspaceId = useAuthStore((state) => state.workspaceId);
  const { threads, isLoading, isError, isEmpty, refetch } = useThreads();
  const [mounted, setMounted] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  function closeSheet(): void {
    onSheetOpenChange?.(false);
  }

  async function confirmDelete(): Promise<void> {
    if (!pendingDelete) {
      return;
    }
    try {
      await deleteThread(pendingDelete);
      if (workspaceId) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.threads(workspaceId),
        });
      }
      toast.success("Session deleted");
      if (pathname.includes(pendingDelete)) {
        router.push("/agents/workspace-assistant");
      }
      closeSheet();
    } catch {
      toast.error("Could not delete session");
    } finally {
      setPendingDelete(null);
    }
  }

  async function handleRename(
    threadId: string,
    currentTitle: string | null,
  ): Promise<void> {
    const next = window.prompt("Rename session", currentTitle || "New session");
    if (next === null) {
      return;
    }
    const title = next.trim();
    if (!title) {
      toast.error("Title must not be empty");
      return;
    }
    try {
      await renameThread(threadId, title);
      if (workspaceId) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.threads(workspaceId),
        });
      }
      toast.success("Session renamed");
    } catch {
      toast.error("Could not rename session");
    }
  }

  function renderBody(actionsAlwaysVisible: boolean): ReactNode {
    if (!mounted || isLoading) {
      return (
        <div className="space-y-2 p-3">
          <Skeleton className="h-6 w-full" />
        </div>
      );
    }

    if (isError) {
      return (
        <div className="space-y-2 p-3">
          <p className="text-sm text-destructive">Could not load sessions.</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      );
    }

    return (
      <>
        <div className="flex items-center justify-between p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Sessions
          </p>
          <Button size="sm" variant="outline" asChild>
            <Link href="/agents/workspace-assistant" onClick={closeSheet}>
              New
            </Link>
          </Button>
        </div>
        {isEmpty ? (
          <p className="px-3 text-sm text-muted-foreground">No sessions yet.</p>
        ) : (
          <nav className="flex-1 overflow-y-auto px-2 pb-3">
            {threads.map((thread) => {
              const href = `/agents/workspace-assistant/${thread.id}`;
              const active = pathname === href;
              return (
                <div
                  key={thread.id}
                  className={`group flex items-center rounded-md ${active ? "bg-muted" : ""}`}
                >
                  <Link
                    href={href}
                    className="min-w-0 flex-1 truncate px-2 py-1.5 text-sm hover:underline"
                    onClick={closeSheet}
                  >
                    {thread.title || "New session"}
                  </Link>
                  <button
                    type="button"
                    className={
                      actionsAlwaysVisible
                        ? "px-1 text-xs"
                        : "hidden px-1 text-xs group-hover:block"
                    }
                    aria-label="Rename session"
                    onClick={() => void handleRename(thread.id, thread.title)}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    className={
                      actionsAlwaysVisible
                        ? "px-2 text-xs"
                        : "hidden px-2 text-xs group-hover:block"
                    }
                    aria-label="Delete session"
                    onClick={() => setPendingDelete(thread.id)}
                  >
                    🗑
                  </button>
                </div>
              );
            })}
          </nav>
        )}
      </>
    );
  }

  return (
    <>
      <div className="hidden h-full w-60 shrink-0 flex-col border-r md:flex">
        {renderBody(false)}
      </div>
      {onSheetOpenChange ? (
        <Sheet open={sheetOpen} onOpenChange={onSheetOpenChange}>
          <SheetContent side="left" className="w-[min(100%,20rem)] p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>Sessions</SheetTitle>
              <SheetDescription>
                Your agent sessions in this workspace
              </SheetDescription>
            </SheetHeader>
            <div className="flex h-full flex-col pt-10">
              {renderBody(true)}
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPendingDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete session?</AlertDialogTitle>
            <AlertDialogDescription>
              This hides the session from your list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => void confirmDelete()}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
