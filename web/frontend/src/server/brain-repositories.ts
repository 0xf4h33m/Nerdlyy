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

export type BrainDb = SupabaseClient<any>;

function requireUser(scope: IdentityScope): string {
  if (!scope.userId) throw new Error('Verified learner identity is required.');
  return scope.userId;
}

function scoped(query: any, scope: IdentityScope) {
  return query
    .eq('application_id', scope.applicationId)
    .eq('tenant_id', scope.tenantId)
    .eq('user_id', requireUser(scope));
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

function sessionFromRow(row: any): ConversationSession {
  return {
    sessionId: row.session_id,
    applicationId: row.application_id,
    tenantId: row.tenant_id,
    userId: row.user_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function messageFromRow(row: any): ConversationMessage {
  return {
    messageId: row.message_id,
    requestId: row.request_id,
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
  };
}

export function createSupabaseBrainRepositories(db: BrainDb): RepositoryPorts {
  const sessions = {
    async create(scope: SessionScope, session: ConversationSession) {
      const { error } = await db.from('nerdlyy_sessions').insert(sessionRow(scope, session));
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
        db.from('nerdlyy_sessions').update({ status: 'closed', updated_at: updatedAt }).eq('session_id', scope.sessionId), scope,
      ).select('session_id').maybeSingle();
      dbError(error);
      return Boolean(data);
    },
  };

  const messages = {
    async listMessages(scope: SessionScope, limit: number, signal?: AbortSignal) {
      let query = scoped(
        db.from('nerdlyy_messages').select('*').eq('session_id', scope.sessionId), scope,
      ).order('created_at', { ascending: false }).limit(Math.max(0, Math.trunc(limit)));
      if (signal) query = query.abortSignal(signal);
      const { data, error } = await query;
      dbError(error);
      return (data ?? []).toReversed().map(messageFromRow);
    },
    async appendMessages(scope: SessionScope, rows: readonly ConversationMessage[]) {
      if (!rows.length) return;
      const { error } = await db.from('nerdlyy_messages').insert(rows.map((row) => messageRow(scope, row)));
      dbError(error);
    },
  };

  const memory = {
    async listObservations(scope: IdentityScope, limit: number, signal?: AbortSignal) {
      let query = scoped(db.from('nerdlyy_learner_observations').select('*'), scope)
        .order('created_at', { ascending: false }).limit(Math.max(0, Math.trunc(limit)));
      if (signal) query = query.abortSignal(signal);
      const { data, error } = await query;
      dbError(error);
      return (data ?? []).map((row: any): LearnerObservation => ({
        observationId: row.observation_id,
        kind: row.kind,
        value: row.value,
        status: row.status,
        source: row.source,
        confidence: row.confidence,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
      }));
    },
    async addObservation(scope: IdentityScope, observation: LearnerObservation) {
      const { error } = await db.from('nerdlyy_learner_observations').upsert({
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
      }, { onConflict: 'application_id,tenant_id,user_id,observation_id' });
      dbError(error);
    },
    async deleteObservation(scope: IdentityScope, observationId: string) {
      const { data, error } = await scoped(
        db.from('nerdlyy_learner_observations').delete().eq('observation_id', observationId), scope,
      ).select('observation_id');
      dbError(error);
      return Boolean(data?.length);
    },
  };

  const turns = {
    async commitTurn(scope: SessionScope, turn: StoredTurn, rows: readonly ConversationMessage[], signal?: AbortSignal) {
      let query = db.rpc('commit_nerdlyy_turn', {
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
      return {
        turnId: data.turn_id,
        sessionId: data.session_id,
        requestId: data.request_id,
        response: data.response,
        createdAt: data.created_at,
      } as StoredTurn;
    },
  };

  return { sessions, messages, memory, turns };
}
