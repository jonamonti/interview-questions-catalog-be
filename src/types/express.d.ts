declare global {
  namespace Express {
    interface Request {
      // Set by the request-id middleware on every request
      requestId: string;
      validated: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

export {};
