import type { LiveFundamentals } from "../../contracts/liveData";
import { fetchLiveFundamentals } from "./liveDataClient";
import { createRemoteCache } from "./remoteCache";
import { useRemoteData } from "./useRemoteData";

const FUNDAMENTALS_KEY = "screener-fundamentals-equity";
const fundamentalsCache = createRemoteCache<LiveFundamentals[]>();

/** `enabled` false skips the fetch entirely, so demo mode never touches the gateway. */
export function useLiveFundamentals(enabled: boolean) {
  return useRemoteData(enabled ? FUNDAMENTALS_KEY : null, fetchLiveFundamentals, fundamentalsCache);
}
