import type { AppErrorCode } from "./app-error.types.js";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly errorCode: AppErrorCode,
    options?: { cause?: unknown }
  ) {
    super(message, options);
    this.name = "AppError";
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}
