import type { NextFunction, Request, Response } from 'express';
import {
  httpRequestDurationSeconds,
  httpRequestsTotal,
} from '../infrastructure/metrics/index.js';

function resolveRouteLabel(req: Request): string {
  const routePath = req.route?.path;

  if (typeof routePath !== 'string') {
    return 'unmatched';
  }

  let baseUrl = req.baseUrl;

  // Express resets req.baseUrl to '' after unwinding out of a sub-router on next(err)
  if (!baseUrl) {
    const pathname = req.originalUrl.split('?')[0] ?? '';
    const originalSegments = pathname.split('/').filter(Boolean);
    const routeSegments = routePath.split('/').filter(Boolean);

    if (originalSegments.length > routeSegments.length) {
      baseUrl = `/${originalSegments
        .slice(0, originalSegments.length - routeSegments.length)
        .join('/')}`;
    }
  }

  const fullPath = `${baseUrl}${routePath}`;
  return fullPath === '/' ? '/' : fullPath.replace(/\/$/, '');
}

export function metricsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (req.path === '/metrics') {
    next();
    return;
  }

  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const durationSeconds =
      Number(process.hrtime.bigint() - startTime) / 1_000_000_000;

    const labels = {
      method: req.method,
      route: resolveRouteLabel(req),
      status_code: String(res.statusCode),
    };

    httpRequestsTotal.inc(labels);
    httpRequestDurationSeconds.observe(labels, durationSeconds);
  });

  next();
}
