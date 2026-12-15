import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import {
  ADMIN_SESSION_COOKIE,
  AdminAuthService,
  type AuthenticatedAdmin,
} from './admin-auth.service.js';

export interface AdminRequest extends Request {
  adminUser?: AuthenticatedAdmin;
}

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AdminRequest>();
    const rawToken = req.cookies?.[ADMIN_SESSION_COOKIE] as string | undefined;
    req.adminUser = await this.adminAuthService.validateSession(rawToken);
    return true;
  }
}
