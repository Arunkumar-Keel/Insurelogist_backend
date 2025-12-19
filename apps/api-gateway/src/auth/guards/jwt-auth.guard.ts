// auth/remote-token.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtTokenGuard implements CanActivate {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authorization token missing');
    }

    const token = authHeader.split(' ')[1];

    const validateTokenUrl =
      this.configService.get<string>('VALIDATE_TOKEN_API');

    if (!validateTokenUrl) {
      throw new Error('VALIDATE_TOKEN_API not configured');
    }

    try {
      const response = await lastValueFrom(
        this.httpService.get(validateTokenUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      );

      request.user = response.data;
      request.token = token;

      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
