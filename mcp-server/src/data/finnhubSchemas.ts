import { z } from "zod";

// Permissive on purpose: Finnhub adds fields freely, and only the ones the
// normalizer reads are modelled. Unknown symbols come back as zeros/empty
// objects rather than 404s, so required numerics are checked downstream.
export const QuoteSchema = z
  .object({
    c: z.number(),
    d: z.number().nullable(),
    dp: z.number().nullable(),
    h: z.number(),
    l: z.number(),
    o: z.number(),
    pc: z.number(),
    t: z.number(),
  })
  .passthrough();
export type Quote = z.infer<typeof QuoteSchema>;

export const ProfileSchema = z
  .object({
    ticker: z.string().optional(),
    name: z.string().min(1),
    exchange: z.string().optional(),
    ipo: z.string().optional(),
    country: z.string().optional(),
    finnhubIndustry: z.string().optional(),
    marketCapitalization: z.number().optional(),
    logo: z.string().optional(),
    weburl: z.string().optional(),
  })
  .passthrough();
export type Profile = z.infer<typeof ProfileSchema>;

// Values are numbers, "" (unknown) or null depending on the field.
export const MetricSchema = z
  .object({ metric: z.record(z.string(), z.union([z.number(), z.string(), z.null()])) })
  .passthrough();
export type Metric = z.infer<typeof MetricSchema>;

export const RecommendationsSchema = z.array(
  z
    .object({
      period: z.string().min(1),
      strongBuy: z.number().int(),
      buy: z.number().int(),
      hold: z.number().int(),
      sell: z.number().int(),
      strongSell: z.number().int(),
    })
    .passthrough(),
);
export type Recommendation = z.infer<typeof RecommendationsSchema>[number];

export const EarningsSchema = z.array(
  z
    .object({
      period: z.string().min(1),
      actual: z.number().nullable(),
      estimate: z.number().nullable(),
      year: z.number().int().nullable(),
      quarter: z.number().int().nullable(),
    })
    .passthrough(),
);
export type EarningsSurprise = z.infer<typeof EarningsSchema>[number];

export const CalendarSchema = z
  .object({
    earningsCalendar: z.array(
      z
        .object({
          date: z.string().min(1),
          hour: z.string().nullish(),
          epsEstimate: z.number().nullish(),
          revenueEstimate: z.number().nullish(),
        })
        .passthrough(),
    ),
  })
  .passthrough();
export type EarningsCalendar = z.infer<typeof CalendarSchema>;

export const CompanyNewsSchema = z.array(
  z
    .object({
      id: z.number(),
      headline: z.string(),
      url: z.string(),
      source: z.string(),
      summary: z.string(),
      datetime: z.number(),
    })
    .passthrough(),
);
export type CompanyNewsItem = z.infer<typeof CompanyNewsSchema>[number];

export const PeersSchema = z.array(z.string());
