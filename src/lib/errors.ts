import { ZodError } from "zod";
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}
export function fail(code: string, message: string, status = 400): never {
  throw new AppError(code, message, status);
}
export function publicError(error: unknown) {
  if (error instanceof AppError)
    return { code: error.code, message: error.message, status: error.status };
  if (error instanceof ZodError)
    return {
      code: "INVALID_INPUT",
      message: "输入不符合格式或大小限制。",
      status: 400,
    };
  return {
    code: "UNAVAILABLE",
    message: "服务暂时不可用，请稍后重试。",
    status: 503,
  };
}
