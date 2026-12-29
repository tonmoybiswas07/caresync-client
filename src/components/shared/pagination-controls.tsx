"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

export interface PaginationControlsProps {
  /** Current 1-based page. Values outside 1…totalPages are clamped. */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Optional item count used for the "Showing X–Y of Z" summary. */
  totalItems?: number;
  pageSize?: number;
  disabled?: boolean;
  className?: string;
}

type PageItem = number | "ellipsis-start" | "ellipsis-end";

/** Builds a compact page list: first, last, neighbours and ellipses. */
export function getPaginationItems(page: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  let start = Math.max(2, page - 1);
  let end = Math.min(totalPages - 1, page + 1);

  // Keep at least three consecutive pages visible next to each edge.
  if (start <= 3) {
    end = Math.max(end, Math.min(totalPages - 1, 4));
  }
  if (end >= totalPages - 2) {
    start = Math.min(start, Math.max(2, totalPages - 3));
  }
  if (start <= 3) {
    start = 2;
  }
  if (end >= totalPages - 2) {
    end = totalPages - 1;
  }

  const items: PageItem[] = [1];
  if (start > 2) {
    items.push("ellipsis-start");
  }
  for (let current = start; current <= end; current += 1) {
    items.push(current);
  }
  if (end < totalPages - 1) {
    items.push("ellipsis-end");
  }
  items.push(totalPages);
  return items;
}

/**
 * Controlled pagination bar for dashboards and search results.
 * Uses semantic navigation landmarks, `aria-current` for the active page and
 * disables controls while a page is loading.
 */
export function PaginationControls({
  page,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  disabled = false,
  className,
}: PaginationControlsProps) {
  const safeTotalPages = Math.max(1, Math.floor(totalPages));
  const currentPage = Math.min(Math.max(1, Math.floor(page)), safeTotalPages);
  const items = getPaginationItems(currentPage, safeTotalPages);

  if (safeTotalPages <= 1 && totalItems === undefined) {
    return null;
  }

  const summary = (() => {
    if (totalItems !== undefined && pageSize !== undefined && pageSize > 0) {
      if (totalItems === 0) {
        return "No results";
      }
      const first = (currentPage - 1) * pageSize + 1;
      const last = Math.min(currentPage * pageSize, totalItems);
      return `Showing ${first}–${last} of ${totalItems}`;
    }
    return `Page ${currentPage} of ${safeTotalPages}`;
  })();

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-between",
        className,
      )}
    >
      <p className="text-sm whitespace-nowrap text-muted-foreground" aria-live="polite">
        {summary}
      </p>

      {safeTotalPages > 1 ? (
        <Pagination aria-label="Pagination" className="mx-0 w-auto justify-start">
          <PaginationContent className="gap-1">
            <PaginationItem>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={disabled || currentPage <= 1}
                aria-label="Go to previous page"
                className="px-2.5"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Previous</span>
              </Button>
            </PaginationItem>

            {items.map((item) =>
              typeof item === "number" ? (
                <PaginationItem key={`page-${item}`} className="hidden sm:block">
                  <Button
                    type="button"
                    variant={item === currentPage ? "outline" : "ghost"}
                    size="icon-sm"
                    onClick={() => onPageChange(item)}
                    disabled={disabled}
                    aria-label={`Page ${item}`}
                    aria-current={item === currentPage ? "page" : undefined}
                    className={cn(
                      "tabular-nums",
                      item === currentPage && "border-primary-strong text-primary-strong",
                    )}
                  >
                    {item}
                  </Button>
                </PaginationItem>
              ) : (
                <PaginationItem key={item} className="hidden sm:block">
                  <PaginationEllipsis />
                </PaginationItem>
              ),
            )}

            <PaginationItem className="sm:hidden">
              <span className="px-2 text-sm font-medium text-foreground tabular-nums">
                {currentPage} / {safeTotalPages}
              </span>
            </PaginationItem>

            <PaginationItem>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={disabled || currentPage >= safeTotalPages}
                aria-label="Go to next page"
                className="px-2.5"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      ) : null}
    </div>
  );
}
