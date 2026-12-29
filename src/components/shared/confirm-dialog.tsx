"use client";

import { CircleHelp, TriangleAlert } from "lucide-react";
import { useState, type ReactElement } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { cn } from "@/lib/utils";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  /** Label of the confirming action button. Defaults to "Confirm". */
  confirmLabel?: string;
  /** Label of the cancel button. Defaults to "Cancel". */
  cancelLabel?: string;
  /**
   * Called when the user confirms. The dialog closes only if the returned
   * promise resolves, so failed requests keep the dialog open.
   */
  onConfirm: () => void | Promise<void>;
  /** Controlled loading state (in addition to the internal pending state). */
  isLoading?: boolean;
  /** `destructive` uses the red action style for irreversible actions. */
  tone?: "default" | "destructive";
  /** Optional element that opens the dialog (rendered as an accessible trigger). */
  trigger?: ReactElement;
  className?: string;
}

/**
 * Accessible confirmation dialog built on AlertDialog.
 * Replaces `window.confirm()` with a typed, styled, keyboard-friendly flow.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  isLoading = false,
  tone = "default",
  trigger,
  className,
}: ConfirmDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const isBusy = isLoading || isPending;
  const Icon = tone === "destructive" ? TriangleAlert : CircleHelp;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!isBusy) {
      onOpenChange(nextOpen);
    }
  };

  const handleConfirm = async () => {
    if (isBusy) {
      return;
    }

    setIsPending(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      // Keep the dialog open; callers surface the failure (e.g. via a toast).
    } finally {
      setIsPending(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {trigger ? (
        <AlertDialogTrigger render={trigger as ReactElement<Record<string, unknown>>} />
      ) : null}
      <AlertDialogContent size="sm" className={cn("sm:max-w-md", className)}>
        <AlertDialogHeader className="place-items-start text-left">
          <div
            className={cn(
              "mb-1 flex size-11 items-center justify-center rounded-full",
              tone === "destructive"
                ? "bg-destructive-subtle text-destructive"
                : "bg-primary-subtle text-primary-strong",
            )}
            aria-hidden="true"
          >
            <Icon className="size-5" />
          </div>
          <AlertDialogTitle className="text-lg">{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          {/* Kept focusable via aria-disabled while busy: native `disabled`
              would drop keyboard focus to <body> and let Tab escape the modal. */}
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            aria-disabled={isBusy}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={tone === "destructive" ? "destructive" : "default"}
            onClick={() => void handleConfirm()}
            aria-disabled={isBusy}
            aria-busy={isBusy}
          >
            {isBusy ? <LoadingSpinner label="" size="sm" className="text-current" /> : null}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
