// Loading/ready/empty/error envelope for data that arrives asynchronously.
// Plain TS, no Zod: it is produced by the app's own data client after the
// wire payload has already been validated, never parsed from JSON itself.
export type RemoteData<T> =
  | { status: "loading" }
  | { status: "ready"; data: T; stale: boolean; asOf: string }
  | { status: "empty"; reason: string }
  | { status: "error"; code: string; message: string; retryable: boolean };

export type RemoteError = Extract<RemoteData<never>, { status: "error" }>;

export function loading(): { status: "loading" } {
  return { status: "loading" };
}

export function ready<T>(data: T, asOf: string, stale = false): RemoteData<T> {
  return { status: "ready", data, stale, asOf };
}

export function empty(reason: string): { status: "empty"; reason: string } {
  return { status: "empty", reason };
}

export function failed(code: string, message: string, retryable: boolean): RemoteError {
  return { status: "error", code, message, retryable };
}
