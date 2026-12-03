// The path of a request without its query string. Logs keep the path and drop
// the query, which can hold what a visitor searched for.
export const requestPath = (req: { originalUrl?: string }): string =>
  (req.originalUrl ?? "").split("?")[0];
