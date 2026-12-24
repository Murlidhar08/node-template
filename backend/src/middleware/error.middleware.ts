import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { apiError } from "../utils/api-response";
import { ValidationError } from "../errors";

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return apiError(
        res,
        new ValidationError("File size exceeds the maximum allowed limit (10MB)")
      );
    }
    return apiError(res, new ValidationError(error.message));
  }

  return apiError(res, error);
}
