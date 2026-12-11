"use client";

import { useState } from "react";

export interface PaginationOptions {
  /** Number of items shown per page. Defaults to 10. */
  pageSize?: number;
  /** Change this value when filters change to jump back to the first page. */
  resetKey?: string;
}

export interface PaginationResult<T> {
  /** The slice of the source array for the current page. */
  items: T[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalItems: number;
  /** 1-based index of the first item on the current page (0 when empty). */
  rangeStart: number;
  /** 1-based index of the last item on the current page (0 when empty). */
  rangeEnd: number;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
}

/**
 * Client-side pagination for in-memory lists (desks and other snapshot-backed views).
 * Filter changes and shrinking collections adjust the page during render, so
 * a filtered view never shows an out-of-range or stale page.
 */
export function usePagination<T>(
  source: T[],
  { pageSize: initialPageSize = 10, resetKey = "" }: PaginationOptions = {},
): PaginationResult<T> {
  const [page, setPageState] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [seenResetKey, setSeenResetKey] = useState(resetKey);

  // React's documented "adjust state when props change" pattern: this is a
  // render-phase update of this hook's own state, not a side effect.
  if (seenResetKey !== resetKey) {
    // oxlint-disable-next-line react/set-state-in-render
    setSeenResetKey(resetKey);
    // oxlint-disable-next-line react/set-state-in-render
    setPageState(1);
  }

  const totalItems = source.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  if (currentPage !== page) {
    // oxlint-disable-next-line react/set-state-in-render
    setPageState(currentPage);
  }

  const rangeStart = totalItems ? (currentPage - 1) * pageSize + 1 : 0;
  const rangeEnd = Math.min(currentPage * pageSize, totalItems);
  const items = source.slice(rangeStart - 1, rangeEnd);

  return {
    items,
    page: currentPage,
    pageSize,
    totalPages,
    totalItems,
    rangeStart,
    rangeEnd,
    setPage: setPageState,
    setPageSize: (nextPageSize) => {
      setPageSizeState(nextPageSize);
      setPageState(1);
    },
  };
}
