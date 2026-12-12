import type { UserRole } from '@prisma/client';
import type { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      subcontractorId: string | null;
      locale: string;
    } & DefaultSession['user'];
  }

  interface User {
    role: UserRole;
    subcontractorId?: string | null;
    locale?: string;
  }
}
