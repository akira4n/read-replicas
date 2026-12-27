import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import type { HttpError } from '../shared/errors/http-error.js';
import { logger } from '../infrastructure/logging/index.js';

type ValidationIssue = {
  path: string;
  message: string;
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const error = err as HttpError;

  let status = error.status || 500;
  let message = error.message || 'Internal Server Error';
  let errors: ValidationIssue[] | undefined;

  if (err instanceof ZodError) {
    status = 400;
    message = err.issues[0]?.message || 'Invalid request payload';
    errors = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
  }

  if (status >= 500) {
    message = 'Internal Server Error';
    const reqLogger = req.log ?? logger;
    reqLogger.error({ err }, 'Unexpected request error');
  }

  res.status(status).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};
