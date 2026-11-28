import type { EngineError, EngineErrorCode, EngineResult } from "./types.js";

export function ok<T>(value: T): EngineResult<T> {
  return { ok: true, value };
}

export function err(code: EngineErrorCode, message: string): EngineError {
  return { code, message };
}

export function fail<T = never>(code: EngineErrorCode, message: string): EngineResult<T> {
  return { ok: false, error: err(code, message) };
}
