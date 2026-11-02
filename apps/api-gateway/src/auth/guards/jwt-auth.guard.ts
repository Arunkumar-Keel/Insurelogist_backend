import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { lastValueFrom } from "rxjs";
import { ConfigService } from "@nestjs/config";
import { ResponseFactory } from "@app/shared";

@Injectable()
export class JwtTokenGuard implements CanActivate {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  private decodeJwtPayload(token: string): any | null {
    try {
      const parts = token.split(".");
      if (parts.length < 2) return null;
      const payloadBase64 = parts[1];
      if (!payloadBase64) return null;

      let jsonString: string;
      try {
        jsonString = Buffer.from(payloadBase64, "base64url").toString("utf-8");
      } catch {
        const normalized = payloadBase64.replace(/-/g, "+").replace(/_/g, "/");
        const padded = normalized.padEnd(
          normalized.length + ((4 - (normalized.length % 4)) % 4),
          "=",
        );
        jsonString = Buffer.from(padded, "base64").toString("utf-8");
      }

      return JSON.parse(jsonString);
    } catch {
      return null;
    }
  }

  private isTokenExpired(payload: any): boolean {
    if (!payload?.exp) return false;
    const nowInSeconds = Math.floor(Date.now() / 1000);
    return payload.exp < nowInSeconds;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers["authorization"];
    const queryToken = request.query?.token || request.query?.access_token;

    let token: string | undefined;
    if (typeof authHeader === "string") {
      const match = authHeader.match(/^Bearer\s+(.+)$/i);
      if (match) {
        token = match[1].trim();
      }
    } else if (typeof queryToken === "string" && queryToken.trim() !== "") {
      const match = queryToken.match(/^Bearer\s+(.+)$/i);
      token = match ? match[1].trim() : queryToken.trim();
    }

    if (!token) {
      return ResponseFactory.forbidden("Authorization token missing");
    }

    const validateTokenUrl =
      this.configService.get<string>("VALIDATE_TOKEN_API");

    if (!validateTokenUrl) {
      const payloadJson = this.decodeJwtPayload(token);
      if (payloadJson) {
        if (this.isTokenExpired(payloadJson)) {
          return ResponseFactory.unauthorized("Token has expired");
        }
        request.user = payloadJson.user || payloadJson.data || payloadJson;
        request.token = token;
        return true;
      }
      return ResponseFactory.unauthorized("Invalid or malformed token");
    }

    try {
      const response = await lastValueFrom(
        this.httpService.get(validateTokenUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          timeout: 5000,
        }),
      );
      request.user = response.data?.data || response.data;
      request.token = token;

      return true;
    } catch {
      // Fallback: decode token payload directly if validation service is slow/offline
      const payloadJson = this.decodeJwtPayload(token);
      if (payloadJson) {
        if (this.isTokenExpired(payloadJson)) {
          return ResponseFactory.unauthorized("Token has expired");
        }
        request.user = payloadJson.user || payloadJson.data || payloadJson;
        request.token = token;
        return true;
      }
      return ResponseFactory.unauthorized("Invalid or expired token");
    }
  }
}
