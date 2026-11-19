import { readFileSync } from "node:fs";

export const SOURCE_READY = "ready";
export const SOURCE_UNCONFIGURED = "unconfigured";
export type SourceStatus = typeof SOURCE_READY | typeof SOURCE_UNCONFIGURED;

export const ENV_FINNHUB_KEY = "FINNHUB_API_KEY";
export const ENV_TWELVE_DATA_KEY = "TWELVE_DATA_API_KEY";
export const ENV_SEC_USER_AGENT = "SEC_USER_AGENT";
export const ENV_ANTHROPIC_KEY = "ANTHROPIC_API_KEY";
// Name chosen by Prem when the key was added (2026-11-19); holds an OpenAI key.
export const ENV_OPENAI_KEY = "AI_KEY";
export const ENV_OLLAMA_URL = "OLLAMA_URL";
export const DEFAULT_OLLAMA_URL = "http://localhost:11434";

const ENV_LINE = /^(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=/;
const QUOTES = ["\"", "'", "`"];

// Values are exposed to adapters but never logged; only variable names are.
export type GatewayConfig = {
  finnhubApiKey: string | undefined;
  twelveDataApiKey: string | undefined;
  secUserAgent: string | undefined;
  anthropicApiKey: string | undefined;
  openaiApiKey: string | undefined;
  ollamaUrl: string;
};

export type SourceStatuses = Record<string, SourceStatus>;

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

// process.loadEnvFile silently accepts garbage, so the file is checked first.
// Multi-line quoted values are rejected too: none of our three variables need them.
function assertWellFormed(path: string, text: string): void {
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) return;
    const value = line.slice(line.indexOf("=") + 1).trim();
    const quote = QUOTES.find((q) => value.startsWith(q));
    const unbalanced = quote !== undefined && (value.length < 2 || !value.endsWith(quote));
    if (!ENV_LINE.test(line) || unbalanced) {
      throw new ConfigError(`${path}: malformed line ${index + 1} (expected NAME=value; values are not logged)`);
    }
  });
}

function loadEnvFileIfPresent(path: string): void {
  let text: string;
  try {
    text = readFileSync(path, "utf-8");
  } catch (cause) {
    if (cause instanceof Error && "code" in cause && cause.code === "ENOENT") {
      console.log(`config: ${path} not found, keyed sources stay unconfigured`);
      return;
    }
    throw new ConfigError(`${path}: could not be read (${cause instanceof Error ? cause.message : String(cause)})`);
  }
  assertWellFormed(path, text);
  process.loadEnvFile(path);
}

function present(env: NodeJS.ProcessEnv, name: string): string | undefined {
  const value = env[name]?.trim();
  return value ? value : undefined;
}

export function loadConfig(envPath: string, env: NodeJS.ProcessEnv = process.env): GatewayConfig {
  loadEnvFileIfPresent(envPath);
  return {
    finnhubApiKey: present(env, ENV_FINNHUB_KEY),
    twelveDataApiKey: present(env, ENV_TWELVE_DATA_KEY),
    secUserAgent: present(env, ENV_SEC_USER_AGENT),
    anthropicApiKey: present(env, ENV_ANTHROPIC_KEY),
    openaiApiKey: present(env, ENV_OPENAI_KEY),
    ollamaUrl: present(env, ENV_OLLAMA_URL) ?? DEFAULT_OLLAMA_URL,
  };
}

const status = (value: string | undefined): SourceStatus => (value ? SOURCE_READY : SOURCE_UNCONFIGURED);

export function sourceStatuses(config: GatewayConfig): SourceStatuses {
  return {
    coingecko: SOURCE_READY,
    "yahoo-rss": SOURCE_READY,
    finnhub: status(config.finnhubApiKey),
    twelvedata: status(config.twelveDataApiKey),
    "sec-edgar": status(config.secUserAgent),
    // Ollama needs no key; whether it is running is only known per request.
    ollama: SOURCE_READY,
    anthropic: status(config.anthropicApiKey),
    openai: status(config.openaiApiKey),
  };
}
