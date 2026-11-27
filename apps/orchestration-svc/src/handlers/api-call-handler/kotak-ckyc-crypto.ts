/**
 * Zurich Kotak CKYC - crypto + token helper.
 *
 * ISOLATED on purpose: it is only used by HttpClientService when the endpoint's auth type
 * resolves to "KOTAK_CKYC_AES". No other insurer / endpoint ever reaches this file.
 *
 * Kotak rules (from the UAT postman collection):
 *   Token  : key = iv = 16-digit random number (vRanKey, sent as header), AES-128-CBC, PKCS7,
 *            result is Base64 and then Base64 AGAIN (btoa of CryptoJS Base64 string).
 *   Search / Verify / Status:
 *            AES with key = client secret (16/24/32 bytes -> 128/192/256), random 16-byte IV
 *            prepended to the cipher text, Base64.
 *            - Authorization header = "Bearer " + encrypt(vTokenCode)
 *            - Search / Verify body = { PartnerBPOSLoginId, PartnerRequestId, enc_request }
 *            - Status body is NOT encrypted (TokenId, PartnerBPOSLoginId, PartnerRequestId)
 *            - Every response comes back encrypted with the same scheme.
 *
 * Secrets are read from environment variables only (never from the database):
 *   KOTAK_CKYC_CLIENT_SECRET   (required)  AuthClientSecret
 *   KOTAK_CKYC_TOKEN_PASSWORD  (required)  password for the service token API
 *   KOTAK_CKYC_LOGIN_ID        (optional)  PartnerBPOSLoginId   (or authConfig.kotakCkyc.loginId)
 *   KOTAK_CKYC_TOKEN_URL       (optional)  token API URL        (or authConfig.kotakCkyc.tokenUrl)
 *
 * Per-endpoint switches live in endpoint.authConfig.kotakCkyc (non secret):
 *   { "encryptBody": true | false, "tokenTtlSeconds": 600 }   (0 = fresh one-time token per call)
 */
import * as crypto from "crypto";

export const KOTAK_CKYC_AUTH_TYPE = "kotak_ckyc_aes";

export interface KotakCkycConfig {
  loginId: string;
  tokenUrl: string;
  clientSecret: string;
  tokenPassword: string;
  encryptBody: boolean;
  tokenTtlMs: number;
}

const tokenCache = new Map<string, { token: string; expiresAt: number }>();
const inflight = new Map<string, Promise<string>>();

export function isKotakCkycAuth(authTypeName?: string): boolean {
  return (authTypeName || "").toLowerCase() === KOTAK_CKYC_AUTH_TYPE;
}

export function resolveKotakCkycConfig(authConfig: any): KotakCkycConfig {
  const c = (authConfig && authConfig.kotakCkyc) || {};
  const loginId = c.loginId || process.env.KOTAK_CKYC_LOGIN_ID || "";
  const tokenUrl = c.tokenUrl || process.env.KOTAK_CKYC_TOKEN_URL || "";
  // authConfig.kotakCkyc (written by kotak.ckyc.js) first, environment variables as fallback
  const clientSecret = c.clientSecret || process.env.KOTAK_CKYC_CLIENT_SECRET || "";
  const tokenPassword = c.tokenPassword || process.env.KOTAK_CKYC_TOKEN_PASSWORD || "";

  const missing: string[] = [];
  if (!loginId) missing.push("KOTAK_CKYC_LOGIN_ID");
  if (!tokenUrl) missing.push("KOTAK_CKYC_TOKEN_URL");
  if (!clientSecret) missing.push("KOTAK_CKYC_CLIENT_SECRET");
  if (!tokenPassword) missing.push("KOTAK_CKYC_TOKEN_PASSWORD");
  if (missing.length) {
    throw new Error(`Kotak CKYC config missing: ${missing.join(", ")}`);
  }

  return {
    loginId,
    tokenUrl,
    clientSecret,
    tokenPassword,
    encryptBody: c.encryptBody !== false, // default true; Status API sets false
    // tokenTtlSeconds: 0 => never cache, fetch a fresh token for every call
    // (Kotak says the service token is one-time use for Verify).
    tokenTtlMs:
      Number(c.tokenTtlSeconds) === 0 && c.tokenTtlSeconds !== undefined
        ? 0
        : Math.max(30, Number(c.tokenTtlSeconds) || 600) * 1000,
  };
}

// ---------- AES helpers ----------

function algoForKey(key: Buffer): string {
  const algo = ({ 16: "aes-128-cbc", 24: "aes-192-cbc", 32: "aes-256-cbc" } as any)[key.length];
  if (!algo) {
    throw new Error(`Kotak CKYC client secret must be 16, 24 or 32 bytes, got ${key.length}`);
  }
  return algo;
}

/** AES-CBC, random IV prepended, Base64. */
export function kotakEncrypt(plainText: string, secret: string): string {
  const key = Buffer.from(secret, "utf8");
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algoForKey(key), key, iv);
  const ct = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  return Buffer.concat([iv, ct]).toString("base64");
}

/** Reverse of kotakEncrypt. Throws if the text is not valid cipher text. */
export function kotakDecrypt(b64: string, secret: string): string {
  const key = Buffer.from(secret, "utf8");
  const all = Buffer.from(b64, "base64");
  if (all.length <= 16) throw new Error("cipher text too short");
  const decipher = crypto.createDecipheriv(algoForKey(key), key, all.subarray(0, 16));
  return Buffer.concat([decipher.update(all.subarray(16)), decipher.final()]).toString("utf8");
}

/** Token API encryption: key = iv = ranKey, AES-128-CBC, Base64 applied twice. */
function encryptForTokenApi(text: string, ranKey: string): string {
  const key = Buffer.from(ranKey, "utf8"); // 16 bytes
  const cipher = crypto.createCipheriv("aes-128-cbc", key, key);
  const ct = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.from(ct.toString("base64"), "utf8").toString("base64");
}

function newRanKey(): string {
  return (
    String(crypto.randomInt(1, 10)) +
    Array.from({ length: 15 }, () => crypto.randomInt(0, 10)).join("")
  );
}

// ---------- Token ----------

async function requestServiceToken(cfg: KotakCkycConfig): Promise<string> {
  const axios = require("axios");
  const ranKey = newRanKey();
  const res = await axios.post(
    cfg.tokenUrl,
    {
      vLoginEmailId: encryptForTokenApi(cfg.loginId, ranKey),
      vPassword: encryptForTokenApi(cfg.tokenPassword, ranKey),
    },
    {
      headers: { vRanKey: ranKey, "Content-Type": "application/json" },
      timeout: 15000,
      validateStatus: () => true,
    },
  );
  const r = (res.data && (res.data.d || res.data)) || {};
  if (r.vErrorMsg !== "Success" || !r.vTokenCode) {
    throw new Error(
      `Kotak CKYC token failed (HTTP ${res.status}): ${r.vErrorMsg || "no vTokenCode"}`,
    );
  }
  return r.vTokenCode as string;
}

export async function getKotakServiceToken(
  cfg: KotakCkycConfig,
  forceRefresh = false,
): Promise<string> {
  // No caching and no in-flight sharing: every call gets its own one-time token.
  if (cfg.tokenTtlMs <= 0) return requestServiceToken(cfg);

  const cacheKey = `${cfg.loginId}|${cfg.tokenUrl}`;
  const hit = tokenCache.get(cacheKey);
  if (!forceRefresh && hit && hit.expiresAt > Date.now()) return hit.token;

  const pending = inflight.get(cacheKey);
  if (pending && !forceRefresh) return pending;

  const p = requestServiceToken(cfg)
    .then((token) => {
      tokenCache.set(cacheKey, { token, expiresAt: Date.now() + cfg.tokenTtlMs });
      return token;
    })
    .finally(() => inflight.delete(cacheKey));
  inflight.set(cacheKey, p);
  return p;
}

// ---------- Request / response ----------

export interface KotakBuiltRequest {
  authorization: string;
  body: Record<string, any>;
}

/** Build the Authorization header + body for Search / Verify / Status. */
export async function buildKotakRequest(
  plain: Record<string, any>,
  cfg: KotakCkycConfig,
  forceNewToken = false,
): Promise<KotakBuiltRequest> {
  const token = await getKotakServiceToken(cfg, forceNewToken);

  const payload: Record<string, any> = { ...plain };
  if (!payload.PartnerBPOSLoginId) payload.PartnerBPOSLoginId = cfg.loginId;
  if (!payload.PartnerRequestId) payload.PartnerRequestId = "REQ" + Date.now();

  const body = cfg.encryptBody
    ? {
        PartnerBPOSLoginId: payload.PartnerBPOSLoginId,
        PartnerRequestId: payload.PartnerRequestId,
        enc_request: kotakEncrypt(JSON.stringify(payload), cfg.clientSecret),
      }
    : payload;

  return {
    authorization: "Bearer " + kotakEncrypt(token, cfg.clientSecret),
    body,
  };
}

/**
 * Decrypt a Kotak response body. Mirrors the postman test script:
 * the body may be a quoted Base64 string, a JSON string, or a JSON object holding the cipher text.
 * Returns { data, decrypted }. If nothing could be decrypted the original data is returned untouched.
 */
export function decryptKotakResponse(
  raw: any,
  secret: string,
): { data: any; decrypted: boolean } {
  let cipher: string | null = null;

  if (typeof raw === "string") {
    const t = raw.trim();
    try {
      const j = JSON.parse(t);
      if (typeof j === "string") cipher = j;
      else if (j && typeof j === "object") raw = j;
    } catch {
      cipher = t.replace(/^"|"$/g, "");
    }
  }

  if (cipher === null && raw && typeof raw === "object") {
    const k = Object.keys(raw).find(
      (x) =>
        typeof raw[x] === "string" &&
        raw[x].length > 40 &&
        /^[A-Za-z0-9+/=]+$/.test(raw[x]),
    );
    if (k) cipher = raw[k];
    else return { data: raw, decrypted: false }; // already plain JSON
  }

  if (cipher === null) return { data: raw, decrypted: false };

  try {
    const plain = kotakDecrypt(cipher, secret);
    try {
      return { data: expandCustomerJson(JSON.parse(plain)), decrypted: true };
    } catch {
      return { data: plain, decrypted: true };
    }
  } catch {
    return { data: raw, decrypted: false };
  }
}

/**
 * Kotak returns the customer record as a JSON *string* in `CustomerJson`.
 * Parse it into an object so response mappings can use paths like CustomerJson.KYCStatus.
 */
function expandCustomerJson(data: any): any {
  if (data && typeof data === "object" && typeof data.CustomerJson === "string") {
    try {
      return { ...data, CustomerJson: JSON.parse(data.CustomerJson) };
    } catch {
      return data;
    }
  }
  return data;
}

/** Kotak answers HTTP 200 with ErrorMessage "Invalid Token" when the service token has expired. */
export function isKotakInvalidToken(data: any): boolean {
  const msg = data && typeof data === "object" ? String(data.ErrorMessage || "") : "";
  return /invalid\s*token/i.test(msg);
}