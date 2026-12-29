import type { Request, Response, NextFunction } from 'express';
import type { ZodType } from 'zod';

type RequestTarget = 'body' | 'query' | 'params';

export const validate =
  (schema: ZodType, target: RequestTarget = 'body') =>
  (req: Request, _res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse(req[target]);

      if (target === 'query') {
        Object.defineProperty(req, 'query', {
          value: parsed,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      } else {
        req[target] = parsed;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
