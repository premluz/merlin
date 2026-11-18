import { CompanyFactsSchema, type CompanyFacts } from "./edgarSchemas.ts";
import { fetchJson } from "./httpJson.ts";
import type { RateLimiter } from "./rateLimit.ts";

export const SEC_EDGAR_SOURCE = "sec-edgar";
export const SEC_EDGAR_BASE_URL = "https://data.sec.gov/api/xbrl/companyfacts";
// SEC fair-access policy allows at most 10 requests per second.
export const SEC_EDGAR_MIN_INTERVAL_MS = 150;
export const COMPANY_FACTS_TTL_MS = 24 * 60 * 60_000;
const CIK_DIGITS = 10;

export type EdgarClient = {
  companyFacts(cik: string): Promise<CompanyFacts>;
};

export function createEdgarClient(limiter: RateLimiter, userAgent: string): EdgarClient {
  return {
    async companyFacts(cik) {
      await limiter.wait(SEC_EDGAR_SOURCE);
      const padded = cik.padStart(CIK_DIGITS, "0");
      return fetchJson(`${SEC_EDGAR_BASE_URL}/CIK${padded}.json`, SEC_EDGAR_SOURCE, CompanyFactsSchema, {
        "user-agent": userAgent,
      });
    },
  };
}
