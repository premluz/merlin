import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfigError, loadConfig, sourceStatuses } from "./config.ts";

const NAMES = ["FINNHUB_API_KEY", "TWELVE_DATA_API_KEY", "SEC_USER_AGENT", "ANTHROPIC_API_KEY", "AI_KEY", "OLLAMA_URL"];
const envFile = (text: string) => {
  const path = join(mkdtempSync(join(tmpdir(), "cfg-")), ".env");
  writeFileSync(path, text);
  return path;
};

// loadEnvFile writes into process.env and never overrides, so each test starts clean.
function clearEnv(): void {
  NAMES.forEach((n) => vi.stubEnv(n, undefined as never));
  NAMES.forEach((n) => delete process.env[n]);
}
afterEach(() => {
  NAMES.forEach((n) => delete process.env[n]);
  vi.restoreAllMocks();
});

describe("loadConfig", () => {
  it("reads keys present in the file and reports them ready", () => {
    clearEnv();
    const config = loadConfig(envFile('FINNHUB_API_KEY=abc\nSEC_USER_AGENT="Merlin me@example.com"\n# note\n'));
    expect(config.finnhubApiKey).toBe("abc");
    expect(config.twelveDataApiKey).toBeUndefined();
    expect(sourceStatuses(config)).toEqual({
      coingecko: "ready",
      "yahoo-rss": "ready",
      finnhub: "ready",
      twelvedata: "unconfigured",
      "sec-edgar": "ready",
      ollama: "ready",
      anthropic: "unconfigured",
      openai: "unconfigured",
    });
  });

  it("treats a missing file as normal and every keyed source as unconfigured, without logging values", () => {
    clearEnv();
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const config = loadConfig(join(tmpdir(), "definitely-missing", ".env"));
    expect(Object.values(sourceStatuses(config)).filter((s) => s === "unconfigured")).toHaveLength(5);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it("treats blank values as unconfigured", () => {
    clearEnv();
    expect(loadConfig(envFile("FINNHUB_API_KEY=   \n")).finnhubApiKey).toBeUndefined();
  });

  it.each([["garbage line\n"], ['FINNHUB_API_KEY="unterminated\n']])("fails loud on malformed %j with a line number", (text) => {
    clearEnv();
    expect(() => loadConfig(envFile(text))).toThrow(ConfigError);
    expect(() => loadConfig(envFile(text))).toThrow(/malformed line 1/);
  });

  it("fails loud when the path is unreadable for a reason other than absence", () => {
    clearEnv();
    expect(() => loadConfig(tmpdir())).toThrow(ConfigError);
  });
});
