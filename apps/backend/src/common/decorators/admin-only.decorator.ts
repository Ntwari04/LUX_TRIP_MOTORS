import { SetMetadata } from '@nestjs/common';

export const ADMIN_ONLY_KEY = 'adminOnly';

/** Restricts a route to any authenticated admin user, regardless of role. */
export const AdminOnly = () => SetMetadata(ADMIN_ONLY_KEY, true);
