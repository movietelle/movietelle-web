export function parseListParams(query: Record<string, unknown>): {
  page: number;
  pageSize: number;
  offset: number;
  query: string;
  propertyId: string;
} {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, Number(query.pageSize) || Number(query.limit) || 10),
  );
  const offset = (page - 1) * pageSize;
  const search =
    typeof query.q === "string"
      ? query.q.trim()
      : typeof query.query === "string"
        ? query.query.trim()
        : "";
  const propertyId =
    typeof query.propertyId === "string" && query.propertyId
      ? query.propertyId
      : "all";
  return { page, pageSize, offset, query: search, propertyId };
}

export function listMeta(total: number, page: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const rangeStart = total ? (safePage - 1) * pageSize + 1 : 0;
  const rangeEnd = Math.min(safePage * pageSize, total);
  return {
    total,
    page: safePage,
    pageSize,
    totalPages,
    rangeStart,
    rangeEnd,
  };
}
