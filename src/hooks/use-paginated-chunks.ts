import { useMemo, useState } from "react";

export function usePaginatedChunks<T>(items: readonly T[], pageSize: number) {
  const [page, setPage] = useState(0);
  const [seenPageSize, setSeenPageSize] = useState(pageSize);

  if (pageSize !== seenPageSize) {
    setSeenPageSize(pageSize);
    setPage(0);
  }

  const pages = useMemo(() => {
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += pageSize) {
      chunks.push(items.slice(i, i + pageSize) as T[]);
    }
    return chunks.length > 0 ? chunks : [[]];
  }, [items, pageSize]);

  const totalPages = pages.length;
  const maxPage = Math.max(0, totalPages - 1);
  const safePage = Math.min(page, maxPage);

  if (page !== safePage) {
    setPage(safePage);
  }

  return { page: safePage, setPage, pages, totalPages };
}
