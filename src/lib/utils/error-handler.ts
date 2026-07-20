import { NextResponse } from "next/server";

/**
 * Custom application error class with HTTP status code and clean client message.
 */
export class AppError extends Error {
  public statusCode: number;
  public isClientSafe: boolean;

  constructor(message: string, statusCode = 400, isClientSafe = true) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.isClientSafe = isClientSafe;
  }
}

/**
 * Centralized API Error Handler (Issue 14: Secure Error Handling)
 * 
 * Never exposes database SQL errors, internal stack traces, or system paths to clients.
 * Logs detailed error information internally for auditing and debugging.
 */
export function handleApiError(
  error: unknown,
  fallbackMessage = "An internal server error occurred. Please try again later.",
  defaultStatus = 500
): NextResponse {
  // Log detailed internal error for DevSecOps/backend monitoring
  console.error("[API_ERROR_AUDIT]", {
    timestamp: new Date().toISOString(),
    error: error instanceof Error ? {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...((error as any).code ? { code: (error as any).code } : {}),
      ...((error as any).detail ? { detail: (error as any).detail } : {}),
    } : error,
  });

  // Handle known client-safe AppErrors
  if (error instanceof AppError && error.isClientSafe) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }

  // Handle Supabase/Postgrest or Postgres SQL errors safely without leaking schema/SQL details
  if (error && typeof error === "object") {
    const errObj = error as any;
    
    // Check for common auth status codes or safe messages
    if (errObj.status === 401 || errObj.statusCode === 401) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }
    if (errObj.status === 403 || errObj.statusCode === 403) {
      return NextResponse.json({ error: "Forbidden: Access denied" }, { status: 403 });
    }
    if (errObj.status === 404 || errObj.statusCode === 404) {
      return NextResponse.json({ error: "Requested resource not found" }, { status: 404 });
    }

    // Check if error message explicitly says Unauthorized or Forbidden
    if (typeof errObj.message === "string") {
      const msgLower = errObj.message.toLowerCase();
      if (msgLower.includes("unauthorized") || msgLower.includes("jwt")) {
        return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
      }
      if (msgLower.includes("forbidden") || msgLower.includes("permission denied") || msgLower.includes("not allowed")) {
        return NextResponse.json({ error: "Forbidden: Access denied" }, { status: 403 });
      }
    }
  }

  // Never return raw SQL error syntax or internal stack trace
  return NextResponse.json(
    { error: fallbackMessage },
    { status: defaultStatus }
  );
}

/**
 * Standard sanitized JSON success response helper
 */
export function apiResponse<T = unknown>(data: T, status = 200, headers?: Record<string, string>): NextResponse {
  return NextResponse.json(data, { status, headers });
}
