import type { Request, Response, RequestHandler } from "express";

type AsyncRouteHandler = (req: Request, res: Response) => Promise<unknown>;

/** Forwards rejected promises to Express `next` (Express 4 compatibility). */
export function asyncRoute(handler: AsyncRouteHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}
