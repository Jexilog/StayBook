import { Reflector } from '@nestjs/core';
import { UnauthorizedException } from '@nestjs/common';
import { RolesGuard } from './roles.guard.js';

const contextFor = (user?: { role: string }) =>
  ({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as any;

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  const requireRoles = (roles?: string[]) =>
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(roles);

  it('allows any user when no roles are required', () => {
    requireRoles(undefined);
    expect(guard.canActivate(contextFor({ role: 'Customer' }))).toBe(true);
  });

  it('blocks a customer from a staff route', () => {
    requireRoles(['Staff']);
    expect(guard.canActivate(contextFor({ role: 'Customer' }))).toBe(false);
  });

  it('allows staff and admin on a staff route', () => {
    requireRoles(['Staff']);
    expect(guard.canActivate(contextFor({ role: 'Staff' }))).toBe(true);
    expect(guard.canActivate(contextFor({ role: 'Admin' }))).toBe(true);
  });

  it('blocks staff from an admin-only route', () => {
    requireRoles(['Admin']);
    expect(guard.canActivate(contextFor({ role: 'Staff' }))).toBe(false);
  });

  it('rejects a request with no authenticated user', () => {
    requireRoles(['Staff']);
    expect(() => guard.canActivate(contextFor(undefined))).toThrow(
      UnauthorizedException,
    );
  });
});
