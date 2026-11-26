import { SignalFeedPropsSchema } from "./props/signal-feed";
import { describe, expect, it } from "vitest";
import { AnalystConsensusSchema } from "./props/analyst-consensus";
import { ValuationComparisonPropsSchema } from "./props/valuation-comparison";
import { PriceTargetChartPropsSchema } from "./props/price-target-chart";
import { SentimentRadarPropsSchema } from "./props/sentiment-radar";
import { EarningsReportListPropsSchema } from "./props/earnings-report-list";
import { EarningsHistoryChartPropsSchema } from "./props/earnings-history-chart";
import { FinancialStatementChartPropsSchema } from "./props/financial-statement-chart";
import { FinancialSummaryPropsSchema } from "./props/financial-summary";
import { earningsOutcome } from "../components/nodes/earningsMath";

const targets = { low: 34.5, average: 44.8, high: 52, current: 40.34 };
const ratings = { strongSell: 0, sell: 1, neutral: 4, buy: 4, strongBuy: 3 };

describe("analysis tab node schemas", () => {
  it("accepts ratings that sum to the distribution", () => {
    const result = AnalystConsensusSchema.safeParse({ asOf: "2026-08-10", distribution: { bearish: 1, neutral: 4, bullish: 7 }, ratings, priceTargets: targets });
    expect(result.success).toBe(true);
  });

  it("rejects ratings that disagree with the distribution", () => {
    const result = AnalystConsensusSchema.safeParse({ asOf: "2026-08-10", distribution: { bearish: 2, neutral: 4, bullish: 7 }, ratings, priceTargets: targets });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/ratings must sum/);
  });

  it("valuation: benchmarks optional, P/E must be positive", () => {
    expect(ValuationComparisonPropsSchema.safeParse({ symbol: "SBOW", pe: 15.6 }).success).toBe(true);
    expect(ValuationComparisonPropsSchema.safeParse({ symbol: "SBOW", pe: -1 }).success).toBe(false);
  });

  it("price target and radar reject malformed props", () => {
    expect(PriceTargetChartPropsSchema.safeParse({ symbol: "SBOW", priceTargets: { ...targets, low: 0 } }).success).toBe(false);
    expect(SentimentRadarPropsSchema.safeParse({ symbol: "SBOW", ratings: { ...ratings, buy: -1 } }).success).toBe(false);
    expect(SentimentRadarPropsSchema.safeParse({ symbol: "SBOW", ratings }).success).toBe(true);
  });

  it("earnings list accepts no upcoming report, and the chart variant is closed", () => {
    expect(EarningsReportListPropsSchema.safeParse({ reported: [] }).success).toBe(true);
    expect(EarningsHistoryChartPropsSchema.safeParse({ variant: "dots", points: [] }).success).toBe(false);
  });

  it("classifies beat / met / missed with a 1% band for met", () => {
    expect(earningsOutcome(0.67, 0.64)).toBe("beat");
    expect(earningsOutcome(0.64, 0.64)).toBe("met");
    expect(earningsOutcome(0.644, 0.64)).toBe("met");
    expect(earningsOutcome(0.52, 0.65)).toBe("missed");
  });

  it("financial chart needs one value per period in every series", () => {
    const base = { title: "Income statement", periods: ["2024", "2025"], bars: [{ label: "Revenue", values: [1, 2] }] };
    expect(FinancialStatementChartPropsSchema.safeParse(base).success).toBe(true);
    expect(FinancialStatementChartPropsSchema.safeParse({ ...base, line: { label: "Margin", values: [1] } }).success).toBe(false);
    expect(FinancialStatementChartPropsSchema.safeParse({ ...base, bars: [] }).success).toBe(false);
    expect(FinancialStatementChartPropsSchema.safeParse({ ...base, bars: [base.bars[0], base.bars[0], base.bars[0]] }).success).toBe(false);
  });

  it("financial summary rejects an unknown marker", () => {
    const row = { label: "Revenue", value: "2.46B" };
    const headline = { value: "+5%", label: "Revenue growth Y/Y" };
    expect(FinancialSummaryPropsSchema.safeParse({ headline, rows: [{ ...row, marker: "barA" }] }).success).toBe(true);
    expect(FinancialSummaryPropsSchema.safeParse({ headline, rows: [{ ...row, marker: "bar" }] }).success).toBe(false);
  });
});

describe("severity column type", () => {
  const table = (severity: string | null) => ({
    kind: "table" as const,
    columns: [{ key: "s", label: "Severity", type: "severity" as const }],
    rows: [{ s: severity }],
  });

  it("accepts high, medium, low and null cells", () => {
    for (const value of ["high", "medium", "low", null]) {
      expect(SignalFeedPropsSchema.safeParse({ data: table(value) }).success).toBe(true);
    }
  });

  it("rejects an unknown severity value with a path to the cell", () => {
    const result = SignalFeedPropsSchema.safeParse({ data: table("critical") });
    expect(result.success).toBe(false);
    expect(!result.success && result.error.issues[0]?.path.join(".")).toBe("data.rows.0.s");
  });
});
