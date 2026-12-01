import { z } from "zod";
import flexXml from "../../../universe/fixtures/sample-portfolio.ibkr-flex.xml?raw";
import positionsCsv from "../../../universe/fixtures/sample-portfolio.positions.csv?raw";
import pricesJson from "../../../universe/fixtures/sample-portfolio.prices.json";
import { EarningsEventSchema, LiveAssetSummarySchema, type LiveAssetSummary } from "../../contracts/liveData";
import { parseHoldingsFile } from "../holdingsImport/parseHoldingsFile";
import type { PortfolioMarket } from "./portfolioMarket";
import { hasStoredHoldings, useImportedHoldingsStore, type ImportedAccountInput } from "../stores/importedHoldingsStore";

// The sample portfolio ships as broker files (scripts/generate-sample-
// portfolio.mjs) and is read by the same parsers as a user's own import, so
// loading it exercises the real import path.
const SAMPLE_FILES = [
  { label: "Sample brokerage (IBKR Flex)", fileName: "sample-portfolio.ibkr-flex.xml", text: flexXml },
  { label: "Sample exchange (positions CSV)", fileName: "sample-portfolio.positions.csv", text: positionsCsv },
] as const;

const SamplePricesSchema = z.object({
  asOf: z.iso.datetime(),
  note: z.string().min(1),
  assets: z.array(LiveAssetSummarySchema).min(1),
  sectors: z.record(z.string(), z.string().min(1)),
  dividendYieldPct: z.record(z.string(), z.number().nonnegative()),
  earnings: z.array(EarningsEventSchema),
});

export interface SamplePrices {
  asOf: string;
  note: string;
  assets: LiveAssetSummary[];
  market: PortfolioMarket;
}

/** Parses the bundled files; a file that no longer parses cleanly is a build defect, so it throws. */
export function buildSampleAccounts(): ImportedAccountInput[] {
  return SAMPLE_FILES.map(({ label, fileName, text }) => {
    const result = parseHoldingsFile(fileName, text);
    if (!result.ok) throw new Error(`samplePortfolio: ${fileName} did not parse: ${result.reason}`);
    if (result.skipped.length > 0) {
      const reasons = result.skipped.map((row) => row.reason).join("; ");
      throw new Error(`samplePortfolio: ${fileName} has ${result.skipped.length} unreadable row(s): ${reasons}`);
    }
    const transactions = result.transactions === undefined ? {} : { transactions: result.transactions };
    return { label, format: result.format, positions: result.positions, isSample: true, ...transactions };
  });
}

/** Illustrative prices for demo mode; never market data. */
export function readSamplePrices(): SamplePrices {
  const parsed = SamplePricesSchema.parse(pricesJson);
  return { asOf: parsed.asOf, note: parsed.note, assets: parsed.assets, market: { sectors: new Map(Object.entries(parsed.sectors)), dividendYields: new Map(Object.entries(parsed.dividendYieldPct)), earnings: parsed.earnings } };
}

export function hasSamplePortfolio(): boolean {
  return useImportedHoldingsStore.getState().accounts.some((account) => account.isSample === true);
}

/** Adds the sample accounts to the stored holdings; a second call is a no-op. */
export function loadSamplePortfolio(): void {
  if (hasSamplePortfolio()) return;
  const { addAccount } = useImportedHoldingsStore.getState();
  for (const account of buildSampleAccounts()) addAccount(account);
}

export function removeSamplePortfolio(): void {
  const { accounts, removeAccount } = useImportedHoldingsStore.getState();
  for (const account of accounts) if (account.isSample === true) removeAccount(account.id);
}

/** Boot: the sample fills the page on a first visit only; once anything is stored, even a removed sample, the stored list wins. */
export function loadSamplePortfolioOnFirstVisit(): void {
  if (!hasStoredHoldings()) loadSamplePortfolio();
}
