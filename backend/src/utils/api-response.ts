import type { Response } from "express";
import { normalizeError } from "../errors/error-handler";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
    details?: unknown;
  };
}

export function apiSuccess<T>(
  res: Response,
  data: T,
  meta?: Record<string, unknown>,
  status: number = 200
) {
  return res.status(status).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
  } satisfies ApiSuccessResponse<T>);
}

export function apiError(res: Response, error: unknown, statusOverride?: number) {
  const normalized = normalizeError(error);
  const status = statusOverride ?? normalized.statusCode;

  return res.status(status).json({
    success: false,
    error: {
      message: normalized.message,
      code: normalized.code,
      ...(normalized.details ? { details: normalized.details } : {}),
    },
  } satisfies ApiErrorResponse);
}
