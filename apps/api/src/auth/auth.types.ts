import type { Request } from 'express';
import type { MembershipRole } from '../generated/prisma/enums.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  tenant: {
    id: string;
    slug: string;
    displayName: string;
  };
  role: MembershipRole;
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthenticatedUser;
}
