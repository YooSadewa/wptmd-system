import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import {
  SellerAuthService,
  type AuthenticatedSeller,
} from './seller-auth.service.js';

export interface SellerRequest extends Request {
  sellerUser?: AuthenticatedSeller;
}

@Injectable()
export class SellerAuthGuard implements CanActivate {
  constructor(private readonly sellerAuthService: SellerAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<SellerRequest>();
    req.sellerUser = await this.sellerAuthService.validateBearerToken(
      req.headers.authorization,
    );
    return true;
  }
}
