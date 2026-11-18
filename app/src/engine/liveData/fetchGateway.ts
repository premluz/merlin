import type { z } from "zod";
import { successEnvelopeSchema } from "../../contracts/liveData";
import { empty, failed, ready, type RemoteData } from "../../contracts/remoteData";
import { requestGatewayJson } from "./gatewayRequest";

function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ");
}

/**
 * Never throws for expected failures. Resolves null when `signal` aborts, so
 * a superseded request can't overwrite newer state.
 */
export async function fetchGateway<T>(
  path: string,
  dataSchema: z.ZodType<T>,
  signal: AbortSignal,
  emptyReason: string,
): Promise<RemoteData<T> | null> {
  const result = await requestGatewayJson(path, signal);
  if (result === null) return null;
  if (!result.ok) return result.error;
  const parsed = successEnvelopeSchema(dataSchema).safeParse(result.json);
  if (!parsed.success) {
    const detail = formatIssues(parsed.error);
    console.error(`gateway: ${path} response failed validation: ${detail}`);
    return failed("invalid-response", `Gateway response from ${path} did not match the expected shape (${detail})`, false);
  }
  const { data, asOf, stale } = parsed.data;
  if (Array.isArray(data) && data.length === 0) return empty(emptyReason);
  return ready(data, asOf, stale);
}
