import { Injectable, Logger } from "@nestjs/common";
import * as crypto from "crypto";
import * as forge from "node-forge";

export interface DeclarativeResult {
  headers: Record<string, string>;
  body: any;
  context: {
    symmetricKey: string;
    iv: Buffer;
    authTag?: Buffer;
  };
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * WHY: DeclarativeHybridEngine
 * Purpose: Provides a universal, metadata-driven hybrid encryption & decryption engine.
 * - Why this was introduced: Insurers like Care Health Insurance, Chola MS, Reliance,
 *   Galaxy, and SBI require multi-step hybrid cryptographic workflows (e.g. generating
 *   ephemeral AES symmetric keys, encrypting with AES-GCM or CBC, encrypting the key
 *   with RSA-OAEP/PKCS1, and computing HMAC-SHA256 signatures like x-request-id).
 * - Rather than writing bespoke cryptographic handlers for each insurer, this engine
 *   interprets declarative JSON configurations from the database (apiAuthenticationConfig),
 *   executing key generation, payload encryption, header signing, and response decryption
 *   in a completely standardized, re-usable manner.
 * ─────────────────────────────────────────────────────────────────────────────
 */
@Injectable()
export class DeclarativeHybridEngine {
  private readonly logger = new Logger(DeclarativeHybridEngine.name);

  /**
   * Main Declarative Encryption Entrypoint
   */
  encrypt(
    payload: Record<string, any>,
    authConfig: any,
    publicKeyPem: string
  ): DeclarativeResult {
    const config = authConfig.encryptionConfig || {};
    const creds = authConfig.staticCredentials || {};

    // ── STEP 1: Payload Pre-Cleaning ────────────────────────────
    let cleanText = JSON.stringify(payload);
    if (config.clean === "STRIP_ALL_WHITESPACE") {
      cleanText = cleanText.replace(/\s+/g, "");
    } else if (config.clean === "STRIP_CONTROL_CHARS") {
      cleanText = cleanText.replace(/[\t\r\n]/g, "").replace(/\s+/g, " ").trim();
    }

    // ── STEP 2: Symmetric Key & IV Generation ───────────────────
    const symConfig = config.symmetric || {};
    const asymConfig = config.asymmetric || {};
    let symmetricKey: string;
    let ivBuffer: Buffer;

    if (symConfig.keySource === "STATIC_CREDENTIALS" && symConfig.keyCredentialField) {
      symmetricKey = creds[symConfig.keyCredentialField];
    } else {
      symmetricKey = crypto.randomBytes(16).toString("hex"); // 32 hex chars (256-bit key)
    }

    if (symConfig.ivCredentialField && creds[symConfig.ivCredentialField]) {
      ivBuffer = Buffer.from(creds[symConfig.ivCredentialField], "utf8");
    } else if (asymConfig.encrypts === "KEY_PIPE_IV") {
      // For KEY_PIPE_IV (Care Health): generate a 16-character random string (16 bytes in UTF-8)
      // so ivBuffer.toString("utf8") is always valid ASCII and never suffers from binary byte mangling
      const ivAscii = crypto.randomBytes(8).toString("hex");
      ivBuffer = Buffer.from(ivAscii, "utf8");
    } else {
      ivBuffer = crypto.randomBytes(symConfig.ivBytes || 16);
    }

    // ── STEP 3: Symmetric Encryption (AES) ──────────────────────
    const mode = (symConfig.mode || "aes-256-gcm").toLowerCase();
    const cipher = crypto.createCipheriv(
      mode,
      Buffer.from(symmetricKey, "utf8"),
      ivBuffer
    );

    let encrypted = Buffer.concat([
      cipher.update(cleanText, "utf8"),
      cipher.final(),
    ]);

    let authTag: Buffer | undefined;
    if (mode.includes("gcm")) {
      authTag = cipher.getAuthTag();
    }

    // Calculate cipher representations
    const cipherHex = encrypted.toString("hex");
    let cipherBase64 = encrypted.toString("base64");
    if (symConfig.doubleBase64) {
      cipherBase64 = Buffer.from(cipherBase64).toString("base64");
    }

    // Packed binary representation (Galaxy style)
    let packedBufferBase64 = "";
    if (symConfig.packLengthPrefix && symConfig.packAuthTag && authTag) {
      const lengthByte = Buffer.from([ivBuffer.length]);
      packedBufferBase64 = Buffer.concat([
        lengthByte,
        ivBuffer,
        encrypted,
        authTag,
      ]).toString("base64");
    }

    // ── STEP 4: Asymmetric Encryption (RSA) ─────────────────────
    let rsaInput: string;

    if (asymConfig.encrypts === "KEY_PIPE_IV") {
      const ivStr =
        asymConfig.ivEncoding === "hex"
          ? ivBuffer.toString("hex")
          : asymConfig.ivEncoding === "base64"
          ? ivBuffer.toString("base64")
          : ivBuffer.toString("utf8");
      rsaInput = `${symmetricKey}|${ivStr}`;
    } else if (asymConfig.encrypts === "PASSWORD") {
      rsaInput = creds.password || "";
    } else {
      rsaInput = symmetricKey; // Default: SYMMETRIC_KEY
    }

    let rsaEncryptedBase64 = "";
    const cleanPubKey = (publicKeyPem || "").replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").trim();
    if (asymConfig.padding === "RSA-OAEP") {
      const hashName = (asymConfig.hash || "sha256").toLowerCase();
      try {
        rsaEncryptedBase64 = crypto
          .publicEncrypt(
            {
              key: cleanPubKey,
              padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
              oaepHash: hashName,
            },
            Buffer.isBuffer(rsaInput) ? rsaInput : Buffer.from(rsaInput, "utf8")
          )
          .toString("base64");
      } catch (err) {
        const publicKey = forge.pki.publicKeyFromPem(cleanPubKey);
        const md = hashName === "sha1" ? forge.md.sha1.create() : forge.md.sha256.create();
        const mgf1Md = hashName === "sha1" ? forge.md.sha1.create() : forge.md.sha256.create();
        const enc = publicKey.encrypt(String(rsaInput), "RSA-OAEP", {
          md,
          mgf1: { md: mgf1Md },
        });
        rsaEncryptedBase64 = forge.util.encode64(enc);
      }
    } else {
      // RSA-PKCS1
      rsaEncryptedBase64 = crypto
        .publicEncrypt(
          {
            key: cleanPubKey,
            padding: crypto.constants.RSA_PKCS1_PADDING,
          },
          Buffer.from(rsaInput, "utf8")
        )
        .toString("base64");
    }

    // ── STEP 5: Template Placeholder Mapping ────────────────────
    const mobile =
      payload?.mobileNumber ||
      payload?.MobileNumber ||
      payload?.proposer?.mobileNumber ||
      "";
    const tokenMap: Record<string, string> = {
      "{{RSA_KEY}}": rsaEncryptedBase64,
      "{{CIPHER_BASE64}}": cipherBase64,
      "{{CIPHER_HEX}}": cipherHex,
      "{{CIPHER_DOUBLE_BASE64}}": cipherBase64,
      "{{IV_HEX}}": ivBuffer.toString("hex"),
      "{{IV_BASE64}}": ivBuffer.toString("base64"),
      "{{IV_UTF8}}": ivBuffer.toString("utf8"),
      "{{PACKED_BUFFER_BASE64}}": packedBufferBase64,
      "{{CLEAN_PAYLOAD}}": cleanText,
      "{{MOBILE_NUMBER}}": String(mobile),
      "{{APP_ID}}": String(creds.appId || creds.client || ""),
      "{{PARTNER_CODE}}": String(creds.partnerCode || creds.client || ""),
    };

    // ── STEP 6: Body & Headers Resolution ───────────────────────
    const resolvedBody = this.resolveTemplate(config.packaging?.body, tokenMap);
    const resolvedHeaders: Record<string, string> = {};

    if (config.packaging?.headers) {
      for (const [key, valTemplate] of Object.entries(config.packaging.headers)) {
        resolvedHeaders[key] = this.evaluateHeaderExpression(
          valTemplate as string,
          tokenMap,
          creds,
          resolvedBody,
          ivBuffer
        );
      }
    }

    this.logger.debug("Declarative hybrid encryption completed successfully", {
      symmetricMode: mode,
      asymmetricPadding: asymConfig.padding,
      headerCount: Object.keys(resolvedHeaders).length,
    });

    return {
      headers: resolvedHeaders,
      body: resolvedBody,
      context: { symmetricKey, iv: ivBuffer, authTag },
    };
  }

  /**
   * Universal Declarative Decryption Entrypoint
   * Handles multi-part colon-delimited (Care: IV:CIPHER:KEY) or packed buffer responses (Galaxy)
   */
  decrypt(
    encryptedPayload: string,
    authConfig: any,
    privateKeyPem?: string,
    encryptedApiKey?: string
  ): any {
    const config = authConfig.encryptionConfig || {};
    const symConfig = config.symmetric || {};
    const asymConfig = config.asymmetric || {};
    const creds = authConfig.staticCredentials || {};

    let payloadStr =
      typeof encryptedPayload === "string" ? encryptedPayload.trim() : "";
    if (payloadStr.startsWith("{")) {
      try {
        const parsed = JSON.parse(payloadStr);
        payloadStr =
          parsed.response_payload ||
          parsed.request_payload ||
          parsed.data ||
          payloadStr;
      } catch {}
    }

    // 1. Colon-separated format: iv:cipher:key (e.g. Care Rule Engine)
    if (typeof payloadStr === "string" && payloadStr.includes(":")) {
      const parts = payloadStr.split(":");
      if (parts.length === 3) {
        const [ivHex, cipherHex, rsaKeyBase64] = parts;

        let decryptedKey: Buffer | string;
        if (privateKeyPem) {
          decryptedKey = this.rsaDecryptKey(rsaKeyBase64, privateKeyPem, asymConfig, creds);
        } else if (asymConfig.passphrase) {
          decryptedKey = asymConfig.passphrase;
        } else if (creds.password) {
          decryptedKey = creds.password;
        } else {
          throw new Error("Cannot decrypt Care payload: missing private key or passphrase.");
        }

        const ivBuffer = Buffer.from(ivHex, "hex");
        const keyBuffer = Buffer.isBuffer(decryptedKey)
          ? decryptedKey
          : Buffer.from(decryptedKey, "utf8");

        const decipher = crypto.createDecipheriv(
          symConfig.mode || "aes-256-cbc",
          keyBuffer,
          ivBuffer
        );

        let decrypted = decipher.update(cipherHex, "hex", "utf8");
        decrypted += decipher.final("utf8");

        try {
          return JSON.parse(decrypted);
        } catch {
          return decrypted;
        }
      }
    }

    // 2. Packed binary buffer (Galaxy style) with encryptedApiKey
    if (encryptedApiKey && privateKeyPem) {
      const decryptedKey = this.rsaDecryptKey(encryptedApiKey, privateKeyPem, asymConfig, creds);
      const combined = Buffer.from(encryptedPayload, "base64");
      const ivLength = combined[0];
      const iv = combined.subarray(1, 1 + ivLength);
      const authTag = combined.subarray(combined.length - 16);
      const ciphertext = combined.subarray(1 + ivLength, combined.length - 16);

      const keyBuffer = Buffer.isBuffer(decryptedKey)
        ? decryptedKey
        : Buffer.from(decryptedKey, "utf8");

      const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        keyBuffer,
        iv
      );
      decipher.setAuthTag(authTag);
      let decrypted = decipher.update(ciphertext, undefined, "utf8");
      decrypted += decipher.final("utf8");

      try {
        return JSON.parse(decrypted);
      } catch {
        return decrypted;
      }
    }

    throw new Error("Unsupported encrypted payload format for declarative decryption");
  }

  /**
   * RSA Decrypt helper supporting RSA-OAEP and RSA-PKCS1
   */
  private rsaDecryptKey(
    encryptedBase64: string,
    privateKeyPem: string,
    asymConfig: any,
    creds?: any,
  ): Buffer | string {
    const padding = asymConfig.padding || "RSA-OAEP";
    const hashName = (asymConfig.hash || "sha256").toLowerCase();
    const passphrase = asymConfig.passphrase || creds?.passphrase;

    let effectiveKeyPem = (privateKeyPem || "").replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").trim();
    if (effectiveKeyPem && effectiveKeyPem.includes("ENCRYPTED PRIVATE KEY") && passphrase) {
      try {
        const privKeyForge = forge.pki.decryptRsaPrivateKey(effectiveKeyPem, passphrase);
        if (privKeyForge) {
          effectiveKeyPem = forge.pki.privateKeyToPem(privKeyForge);
        }
      } catch (fErr) {
        this.logger.warn(`Forge decryptRsaPrivateKey failed: ${fErr.message}`);
      }
    }

    // Use native Node.js crypto for robust support of encrypted and unencrypted PEM
    try {
      const privateKey = crypto.createPrivateKey(effectiveKeyPem);

      return crypto.privateDecrypt(
        {
          key: privateKey,
          padding:
            padding === "RSA-OAEP"
              ? crypto.constants.RSA_PKCS1_OAEP_PADDING
              : crypto.constants.RSA_PKCS1_PADDING,
          oaepHash: hashName,
        },
        Buffer.from(encryptedBase64, "base64")
      );
    } catch (cryptoErr) {
      this.logger.warn(`Native privateDecrypt failed: ${cryptoErr.message}, falling back to forge`);
      if (padding === "RSA-OAEP") {
        const privateKey = forge.pki.privateKeyFromPem(privateKeyPem);
        const encrypted = forge.util.decode64(encryptedBase64);
        const md = hashName === "sha1" ? forge.md.sha1.create() : forge.md.sha256.create();
        const mgf1Md = hashName === "sha1" ? forge.md.sha1.create() : forge.md.sha256.create();
        return privateKey.decrypt(encrypted, "RSA-OAEP", {
          md,
          mgf1: { md: mgf1Md },
        });
      }
      throw cryptoErr;
    }
  }

  /**
   * Evaluates expressions like HMAC_SHA256({{BODY}}, credentials.password)
   */
  private evaluateHeaderExpression(
    expr: string,
    tokens: Record<string, string>,
    creds: Record<string, any>,
    resolvedBody: any,
    iv: Buffer
  ): string {
    // 1. Evaluate all HMAC_SHA256(data, key) occurrences
    const evaluated = expr.replace(
      /HMAC_SHA256\(([^,]+),\s*([^)]+)\)/g,
      (_, dataExprRaw, keyExprRaw) => {
        const dataExpr = dataExprRaw.trim();
        const keyExpr = keyExprRaw.trim();

        let dataToSign = "";
        if (dataExpr === "{{BODY}}") {
          dataToSign = typeof resolvedBody === "string" ? resolvedBody : JSON.stringify(resolvedBody);
        } else if (dataExpr === "{{CLEAN_PAYLOAD}}") {
          dataToSign = tokens["{{CLEAN_PAYLOAD}}"] || "";
        } else {
          dataToSign = this.replaceTokens(dataExpr, tokens);
        }

        let secret = "";
        if (keyExpr === "credentials.password") secret = creds.password || "";
        else if (keyExpr === "credentials.aesIv" || keyExpr === "credentials.iv") secret = creds.aesIv || iv.toString("utf8");
        else if (keyExpr.startsWith("credentials.")) {
          const prop = keyExpr.replace("credentials.", "");
          secret = creds[prop] || "";
        } else {
          secret = creds[keyExpr] || keyExpr;
        }

        return crypto.createHmac("sha256", secret).update(dataToSign).digest("hex");
      }
    );

    // 2. Standard token replacement
    return this.replaceTokens(evaluated, tokens);
  }

  private resolveTemplate(template: any, tokens: Record<string, string>): any {
    if (typeof template === "string") {
      return this.replaceTokens(template, tokens);
    }
    if (Array.isArray(template)) {
      return template.map((item) => this.resolveTemplate(item, tokens));
    }
    if (typeof template === "object" && template !== null) {
      const result: Record<string, any> = {};
      for (const [k, v] of Object.entries(template)) {
        result[k] = this.resolveTemplate(v, tokens);
      }
      return result;
    }
    return template;
  }

  private replaceTokens(str: string, tokens: Record<string, string>): string {
    let output = str;
    for (const [token, value] of Object.entries(tokens)) {
      output = output.split(token).join(value);
    }
    return output;
  }
}
