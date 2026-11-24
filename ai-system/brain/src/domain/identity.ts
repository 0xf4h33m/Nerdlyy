import { BrainError } from './errors.js';

export interface Principal {
  readonly applicationId: string;
  readonly tenantId: string;
  readonly userId?: string;
  readonly roles: readonly string[];
}
export interface IdentityScope {
  readonly applicationId: string;
  readonly tenantId: string;
  readonly userId?: string;
}

export interface SessionScope extends IdentityScope {
  readonly sessionId: string;
}

export function toIdentityScope(principal: Principal): IdentityScope {
  return principal.userId === undefined
    ? { applicationId: principal.applicationId, tenantId: principal.tenantId }
    : { applicationId: principal.applicationId, tenantId: principal.tenantId, userId: principal.userId };
}

export function sessionScope(principal: Principal, sessionId: string): SessionScope {
  return { ...toIdentityScope(principal), sessionId };
}

export function assertTrustedPrincipal(principal: Principal): void {
  if (!principal || typeof principal !== 'object'
    || typeof principal.applicationId !== 'string' || !principal.applicationId.trim() || principal.applicationId.length > 128
    || typeof principal.tenantId !== 'string' || !principal.tenantId.trim() || principal.tenantId.length > 128
    || (principal.userId !== undefined && (typeof principal.userId !== 'string' || !principal.userId.trim() || principal.userId.length > 128))
    || !Array.isArray(principal.roles) || principal.roles.length > 64
    || principal.roles.some((role) => typeof role !== 'string' || !role.trim() || role.length > 80)) {
    throw new BrainError('INVALID_REQUEST', 'Trusted principal must include valid applicationId, tenantId, and roles.');
  }
}
