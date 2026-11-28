import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createCache } from "./cache.ts";
import { GatewayError } from "./errors.ts";
import { FX_TTL_MS, loadFxRates, parseEcbRates, toUsdRates } from "./fx.ts";

// Trimmed copy of the live file fetched on 2026-11-27.
const ECB_XML = `<?xml version="1.0" encoding="UTF-8"?>
<gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01" xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref">
	<Cube>
		<Cube time='2026-11-27'>
			<Cube currency='USD' rate='1.0957'/>
			<Cube currency='JPY' rate='174.81'/>
			<Cube currency='GBP' rate='0.83504'/>
			<Cube currency='PLN' rate='4.4678'/>
		</Cube>
	</Cube>
</gesmes:Envelope>`;

describe("ECB reference rates", () => {
  it("parses the dated euro-based rates", () => {
    expect(parseEcbRates(ECB_XML)).toEqual({ date: "2026-11-27", perEuro: { EUR: 1, USD: 1.0957, JPY: 174.81, GBP: 0.83504, PLN: 4.4678 } });
  });

  it("restates every currency in dollars", () => {
    const { date, usdPer } = toUsdRates(parseEcbRates(ECB_XML));
    expect(date).toBe("2026-11-27");
    expect(usdPer.USD).toBe(1);
    expect(usdPer.EUR).toBeCloseTo(1.0957, 10);
    expect(usdPer.GBP).toBeCloseTo(1.0957 / 0.83504, 10);
    expect(usdPer.PLN).toBeCloseTo(1.0957 / 4.4678, 10);
  });

  it("rejects a file with no date or no dollar rate", () => {
    expect(() => parseEcbRates("<Cube></Cube>")).toThrow(GatewayError);
    expect(() => toUsdRates({ date: "2026-11-27", perEuro: { EUR: 1, GBP: 0.83 } })).toThrow(/no USD rate/);
  });

  it("caches the rates and serves them stale when the bank is unreachable", async () => {
    let clock = 1_000;
    let calls = 0;
    const cache = createCache(mkdtempSync(join(tmpdir(), "gw-fx-")), () => clock);
    const fetchXml = async () => {
      calls += 1;
      if (calls > 1) throw new GatewayError("upstream-unavailable", "ecb: down", "ecb");
      return ECB_XML;
    };
    expect((await loadFxRates(cache, fetchXml)).stale).toBe(false);
    await loadFxRates(cache, fetchXml);
    expect(calls).toBe(1);
    clock += FX_TTL_MS + 1;
    const later = await loadFxRates(cache, fetchXml);
    expect(later.stale).toBe(true);
    expect(later.value.usdPer.EUR).toBeCloseTo(1.0957, 10);
  });
});
