import { z } from "zod";

export const FactEntrySchema = z
  .object({
    start: z.string().optional(),
    end: z.string(),
    val: z.number(),
    fy: z.number().nullish(),
    fp: z.string().nullish(),
    form: z.string(),
    filed: z.string(),
    frame: z.string().optional(),
  })
  .passthrough();
export type FactEntry = z.infer<typeof FactEntrySchema>;

const TagFactsSchema = z.object({ units: z.record(z.string(), z.array(FactEntrySchema)) }).passthrough();

// Permissive on purpose: companyfacts carries hundreds of tags and several
// taxonomies; only the us-gaap tags the normalizer reads are modelled.
export const CompanyFactsSchema = z
  .object({
    cik: z.number(),
    entityName: z.string(),
    facts: z.object({ "us-gaap": z.record(z.string(), TagFactsSchema).optional() }).passthrough(),
  })
  .passthrough();
export type CompanyFacts = z.infer<typeof CompanyFactsSchema>;
