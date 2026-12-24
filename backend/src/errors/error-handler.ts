import { ZodError } from "zod";
import { AppError } from "./app-error";

export interface StandardErrorResponse {
  message: string;
  code: string;
  statusCode: number;
  details?: unknown;
}

export function normalizeError(error: unknown): StandardErrorResponse {
  if (error instanceof AppError) {
    return {
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
      details: error.details,
    };
  }

  if (error instanceof ZodError) {
    const formattedIssues = error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    return {
      message: formattedIssues[0]?.message || "Input validation failed",
      code: "VALIDATION_ERROR",
      statusCode: 400,
      details: formattedIssues,
    };
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  ) {
    const meta = (error as { meta?: { target?: unknown } }).meta;
    const targets = Array.isArray(meta?.target) ? meta.target.map(String) : [];
    const fieldLabel = targets.includes("contactNo")
      ? "Contact number"
      : targets.includes("username")
        ? "Username"
        : targets.includes("email")
          ? "Email"
          : targets.length > 0
            ? targets.join(", ")
            : "Value";

    return {
      message: `${fieldLabel} is already in use by another account`,
      code: "CONFLICT",
      statusCode: 409,
    };
  }

  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED") {
      return {
        message: "You must be signed in to perform this action",
        code: "UNAUTHORIZED",
        statusCode: 401,
      };
    }
    if (error.message === "FORBIDDEN") {
      return {
        message: "You do not have permission to perform this action",
        code: "FORBIDDEN",
        statusCode: 403,
      };
    }
    if (error.message.startsWith("Access denied:")) {
      return {
        message: error.message,
        code: "FORBIDDEN",
        statusCode: 403,
      };
    }

    const isDev = process.env.NODE_ENV === "development";
    return {
      message: isDev ? error.message : "An unexpected server error occurred",
      code: "INTERNAL_SERVER_ERROR",
      statusCode: 500,
      details: isDev ? error.stack : undefined,
    };
  }

  const isDev = process.env.NODE_ENV === "development";
  return {
    message: "An unknown error occurred",
    code: "UNKNOWN_ERROR",
    statusCode: 500,
    details: isDev ? String(error) : undefined,
  };
}
