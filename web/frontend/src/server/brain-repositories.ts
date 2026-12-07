import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  ConversationMessage,
  ConversationSession,
  LearnerObservation,
  RepositoryPorts,
  SessionScope,
  IdentityScope,
  StoredTurn,
} from '@nerdlyy/brain';

export type BrainDb = SupabaseClient;

type DatabaseRow = Record<string, unknown>;
type ScopedQuery<T> = T & {
  eq(column: string, value: string): ScopedQuery<T>;
};

function requireUser(scope: IdentityScope): string {
  if (!scope.userId) throw new Error('Verified learner identity is required.');
  return scope.userId;
}

function scoped<T>(query: T, scope: IdentityScope): ScopedQuery<T> {
  const builder = query as ScopedQuery<T>;
  return builder
    .eq('application_id', scope.applicationId)
    .eq('tenant_id', scope.tenantId)
    .eq('user_id', requireUser(scope));
}

function rowRecord(value: unknown): DatabaseRow {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Supabase returned an invalid database row.');
  }
  return value as DatabaseRow;
}

function rowString(row: DatabaseRow, column: string): string {
  const value = row[column];
  if (typeof value !== 'string') throw new Error(`Supabase row is missing string field: ${column}`);
  return value;
}

function rowNullableString(row: DatabaseRow, column: string): string | null {
  const value = row[column];
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw new Error(`Supabase row has an invalid field: ${column}`);
  return value;
}

function rowNumber(row: DatabaseRow, column: string): number {
  const value = row[column];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Supabase row is missing numeric field: ${column}`);
  }
  return value;
}

function dbError(error: { message?: string } | null): void {
  if (error) throw new Error(error.message || 'Supabase operation failed.');
}

function sessionRow(scope: SessionScope, session: ConversationSession) {
  return {
    session_id: session.sessionId,
    application_id: scope.applicationId,
    tenant_id: scope.tenantId,
    user_id: requireUser(scope),
    status: session.status,
    created_at: session.createdAt,
    updated_at: session.updatedAt,
  };
}

function messageRow(scope: SessionScope, message: ConversationMessage) {
  return {
    message_id: message.messageId,
    session_id: scope.sessionId,
    application_id: scope.applicationId,
    tenant_id: scope.tenantId,
    user_id: requireUser(scope),
    request_id: message.requestId,
    role: message.role,
    content: message.content,
    created_at: message.createdAt,
  };
}

function sessionFromRow(value: unknown): ConversationSession {
  const row = rowRecord(value);
  return {
    sessionId: rowString(row, 'session_id'),
    applicationId: rowString(row, 'application_id'),
    tenantId: rowString(row, 'tenant_id'),
    userId: rowString(row, 'user_id'),
    status: rowString(row, 'status') as ConversationSession['status'],
    createdAt: rowString(row, 'created_at'),
    updatedAt: rowString(row, 'updated_at'),
  };
}

function messageFromRow(value: unknown): ConversationMessage {
  const row = rowRecord(value);
  return {
    messageId: rowString(row, 'message_id'),
    requestId: rowString(row, 'request_id'),
    role: rowString(row, 'role') as ConversationMessage['role'],
    content: rowString(row, 'content'),
    createdAt: rowString(row, 'created_at'),
  };
}

export function createSupabaseBrainRepositories(db: BrainDb, writeDb: BrainDb = db): RepositoryPorts {
  const sessions = {
    async create(scope: SessionScope, session: ConversationSession) {
      const { error } = await writeDb.from('nerdlyy_sessions').insert(sessionRow(scope, session));
      dbError(error);
    },
    async getSession(scope: SessionScope, signal?: AbortSignal) {
      let query = scoped(db.from('nerdlyy_sessions').select('*'), scope).eq('session_id', scope.sessionId);
      if (signal) query = query.abortSignal(signal);
      const { data, error } = await query.maybeSingle();
      dbError(error);
      return data ? sessionFromRow(data) : undefined;
    },
    async close(scope: SessionScope, updatedAt: string) {
      const { data, error } = await scoped(
        writeDb.from('nerdlyy_sessions').update({ status: 'closed', updated_at: updatedAt }).eq('session_id', scope.sessionId), scope,
      ).select('session_id').maybeSingle();
      dbError(error);
      return Boolean(data);
    },
  };

  const messages = {
    async listMessages(scope: SessionScope, limit: number, signal?: AbortSignal) {
      // Secondary sort on message_id: user+assistant pairs share created_at at
      // millisecond granularity, and the tie-free ORDER BY made pair order
      // nondeterministic in reconstructed history.
      let query = scoped(
        db.from('nerdlyy_messages').select('*').eq('session_id', scope.sessionId), scope,
      ).order('created_at', { ascending: false }).order('message_id', { ascending: false }).limit(Math.max(0, Math.trunc(limit)));
      if (signal) query = query.abortSignal(signal);
      const { data, error } = await query;
      dbError(error);
      return (data ?? []).toReversed().map(messageFromRow);
    },
    async appendMessages(scope: SessionScope, rows: readonly ConversationMessage[]) {
      if (!rows.length) return;
      const { error } = await writeDb.from('nerdlyy_messages').insert(rows.map((row) => messageRow(scope, row)));
      dbError(error);
    },
  };

  const memory = {
    async listObservations(scope: IdentityScope, limit: number, signal?: AbortSignal) {
      // Reserve one slot for the synthetic profile-language observation appended
      // below: querying the full limit returned limit+1 items and the language
      // preference was silently sliced away downstream.
      const boundedLimit = Math.max(0, Math.trunc(limit));
      let query = scoped(db.from('nerdlyy_learner_observations').select('*'), scope)
        .order('updated_at', { ascending: false }).limit(Math.max(0, boundedLimit - 1));
      if (signal) query = query.abortSignal(signal);
      const [{ data, error }, { data: profile, error: profileError }] = await Promise.all([
        query, db.from('nerdlyy_profiles').select('preferred_language').eq('user_id', requireUser(scope)).maybeSingle(),
      ]);
      dbError(error);
      dbError(profileError);
      const observations = (data ?? []).map((value: unknown): LearnerObservation => {
        const row = rowRecord(value);
        return {
          observationId: rowString(row, 'observation_id'),
          kind: rowString(row, 'kind') as LearnerObservation['kind'],
          value: row.value as LearnerObservation['value'],
          status: rowString(row, 'status') as LearnerObservation['status'],
          source: rowString(row, 'source'),
          confidence: rowNumber(row, 'confidence'),
          createdAt: rowString(row, 'created_at'),
          expiresAt: rowNullableString(row, 'expires_at'),
          ...(typeof row.category === 'string' ? { category: row.category as LearnerObservation['category'] } : {}),
          ...(typeof row.scope_type === 'string' ? { scopeType: row.scope_type as LearnerObservation['scopeType'] } : {}),
          ...(typeof row.scope_id === 'string' ? { scopeId: row.scope_id } : {}),
          ...(typeof row.origin === 'string' ? { origin: row.origin as LearnerObservation['origin'] } : {}),
          ...(typeof row.updated_at === 'string' ? { updatedAt: row.updated_at } : {}),
        };
      });
      const preferredLanguage = typeof profile?.preferred_language === 'string' ? profile.preferred_language.trim() : '';
      if (preferredLanguage && boundedLimit >= 1) observations.push({
        observationId: 'profile-language', kind: 'user-preferences', value: { language: preferredLanguage },
        status: 'verified', source: 'nerdlyy_profiles', confidence: 1, createdAt: new Date(0).toISOString(),
        updatedAt: new Date(0).toISOString(), expiresAt: null, category: 'user_profile', scopeType: 'user', origin: 'explicit',
      });
      return observations;
    },
    async addObservation(scope: IdentityScope, observation: LearnerObservation) {
      const { error } = await writeDb.from('nerdlyy_learner_observations').upsert({
        application_id: scope.applicationId,
        tenant_id: scope.tenantId,
        user_id: requireUser(scope),
        observation_id: observation.observationId,
        kind: observation.kind,
        value: observation.value,
        status: observation.status,
        source: observation.source,
        confidence: observation.confidence,
        created_at: observation.createdAt,
        expires_at: observation.expiresAt,
        category: observation.category ?? 'knowledge',
        scope_type: observation.scopeType ?? 'user',
        scope_id: observation.scopeId ?? null,
        origin: observation.origin ?? (observation.status === 'verified' ? 'explicit' : 'inferred'),
        updated_at: observation.updatedAt ?? observation.createdAt,
      }, { onConflict: 'application_id,tenant_id,user_id,observation_id' });
      dbError(error);
    },
    async deleteObservation(scope: IdentityScope, observationId: string) {
      const { data, error } = await scoped(
        writeDb.from('nerdlyy_learner_observations').delete().eq('observation_id', observationId), scope,
      ).select('observation_id');
      dbError(error);
      return Boolean(data?.length);
    },
  };

  const turns = {
    async commitTurn(scope: SessionScope, turn: StoredTurn, rows: readonly ConversationMessage[], signal?: AbortSignal) {
      let query = writeDb.rpc('commit_nerdlyy_turn', {
        p_application_id: scope.applicationId,
        p_tenant_id: scope.tenantId,
        p_user_id: requireUser(scope),
        p_session_id: scope.sessionId,
        p_turn: turn,
        p_messages: rows.map((row) => ({
          message_id: row.messageId,
          request_id: row.requestId,
          role: row.role,
          content: row.content,
          created_at: row.createdAt,
        })),
      });
      if (signal) query = query.abortSignal(signal);
      const { error } = await query;
      dbError(error);
    },
    async getTurn(scope: IdentityScope, turnId: string, signal?: AbortSignal) {
      let query = scoped(db.from('nerdlyy_turns').select('*').eq('turn_id', turnId), scope);
      if (signal) query = query.abortSignal(signal);
      const { data, error } = await query.maybeSingle();
      dbError(error);
      if (!data) return undefined;
      const row = rowRecord(data);
      return {
        turnId: rowString(row, 'turn_id'),
        sessionId: rowString(row, 'session_id'),
        requestId: rowString(row, 'request_id'),
        response: row.response as StoredTurn['response'],
        createdAt: rowString(row, 'created_at'),
      };
    },
  };

  return { sessions, messages, memory, turns };
}
