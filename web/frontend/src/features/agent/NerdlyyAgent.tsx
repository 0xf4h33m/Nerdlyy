'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowUp, Bookmark, Check, ChevronRight, Compass, Copy, FileText, History, LoaderCircle, LogOut, Minimize2, Moon, Paperclip, Pencil, Plus, RotateCcw, Search, Sun, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { ChatSendButton } from '@astryxdesign/core/Chat';
import { AgentMarkdown } from './AgentMarkdown';
import { getAgentDisabledReason } from './agentAvailability';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { createClientId } from '../../lib/clientId';
import { dedupeAgentMessages, getAgentRetryBase, readAgentEventStream, type AgentStreamResponse } from './agentStream';
import { AGENT_ATTACHMENT_ACCEPT, AGENT_ATTACHMENT_EXTENSIONS, AGENT_ATTACHMENT_LIMITS } from './agentAttachmentPolicy';
import styles from './NerdlyyAgent.module.css';

type AgentAction =
  | { type: 'navigate'; path: string; label: string; reason: string }
  | { type: 'create_learning_path'; title: string; goal: string; category: string; reason: string }
  | { type: 'get_learning_progress'; reason: string }
  | { type: 'sign_out'; reason: string }
  | { type: 'toggle_theme'; theme: 'dark' | 'light'; reason: string };
type AgentAttachmentInfo = { name: string; size: number; type: string };
type AgentAttachmentFile = AgentAttachmentInfo & { file: File };
type AgentAttachmentPayload = AgentAttachmentInfo & { data: string };
type Message = { id: string; role: 'user' | 'assistant'; content: string; streaming?: boolean; attachments?: AgentAttachmentInfo[]; actions?: AgentAction[]; reaction?: 'up' | 'down'; bookmarked?: boolean };
type AgentConversation = { id: string; title: string; sessionId: string; messages: Message[]; updatedAt: number };
type AgentResponse = AgentStreamResponse<AgentAction>;

export function AgentStreamingText({ content, streaming }: { content: string; streaming: boolean }) {
  const [reducedMotion] = useState(() => typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false));
  const [visibleLength, setVisibleLength] = useState(() => streaming && !reducedMotion ? 0 : content.length);
  const visibleLengthRef = useRef(visibleLength);
  const contentRef = useRef(content);
  const streamingRef = useRef(streaming);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    contentRef.current = content;
    streamingRef.current = streaming;

    if (!streaming || reducedMotion) {
      visibleLengthRef.current = content.length;
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      return;
    }

    // Keep one animation loop alive across incoming SSE chunks. The reveal is
    // time-based (rather than tied to render frequency), and speeds up gently
    // when the network delivers a large backlog so the answer never feels stuck.
    if (animationFrameRef.current !== null) return;
    let previousTime = 0;
    let fractionalCharacters = 0;
    const animate = (now: number) => {
      const elapsed = previousTime ? Math.min(now - previousTime, 48) : 0;
      previousTime = now;
      const pending = contentRef.current.length - visibleLengthRef.current;

      if (pending > 0 && elapsed > 0) {
        const charactersPerSecond = pending > 180 ? 155 : pending > 48 ? 96 : 54;
        fractionalCharacters += (elapsed * charactersPerSecond) / 1_000;
        const count = Math.min(pending, Math.floor(fractionalCharacters));
        if (count > 0) {
          fractionalCharacters -= count;
          visibleLengthRef.current += count;
          setVisibleLength(visibleLengthRef.current);
        }
      }

      if (streamingRef.current && visibleLengthRef.current < contentRef.current.length) {
        animationFrameRef.current = window.requestAnimationFrame(animate);
      } else {
        animationFrameRef.current = null;
      }
    };

    animationFrameRef.current = window.requestAnimationFrame(animate);
  }, [content, streaming, reducedMotion]);

  useEffect(() => () => {
    if (animationFrameRef.current !== null) window.cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = null;
  }, []);

  return (
    <div className={styles.streamingText}>
      <AgentMarkdown
        className={streaming && !reducedMotion ? styles.markdown + ' ' + styles.markdownStreaming : styles.markdown}
        content={!streaming || reducedMotion ? content : content.slice(0, visibleLength)}
        caretClassName={streaming && !reducedMotion && visibleLength < content.length ? styles.streamingCaret : undefined}
      />
    </div>
  );
}

function AgentMark({ size = 28 }: { size?: number }) {
  return (
    <svg className={styles.agentMark} width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 5.5v5.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="24" cy="5.5" r="3" fill="#FF6B50" />
      <rect x="7.5" y="12" width="33" height="27" rx="9" fill="currentColor" opacity=".12" />
      <rect x="8.5" y="11.5" width="31" height="27" rx="8.5" stroke="currentColor" strokeWidth="2.6" />
      <path d="M5 21v8M43 21v8" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="14" y="18" width="20" height="10" rx="5" fill="#8DB5F4" />
      <circle cx="19" cy="23" r="1.5" fill="#17304E" />
      <circle cx="29" cy="23" r="1.5" fill="#17304E" />
      <path d="M19 33h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

type AgentQuotaFeedback = {
  reason: 'per-minute' | 'daily';
  retryAt: number;
  used: number;
  limit: number;
  minuteUsed: number;
  minuteLimit: number;
};

function sanitizeStoredConversation(value: unknown): AgentConversation | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || row.id.length > 80 || typeof row.title !== 'string' || !Array.isArray(row.messages)) return null;
  const messages: Message[] = row.messages.slice(-40).flatMap((item): Message[] => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const message = item as Record<string, unknown>;
    if (typeof message.id !== 'string' || (message.role !== 'user' && message.role !== 'assistant') || typeof message.content !== 'string') return [];
    return [{
      id: message.id.slice(0, 80), role: message.role, content: message.content.slice(0, 5_000),
      ...(Array.isArray(message.attachments) ? {
        attachments: message.attachments.slice(0, AGENT_ATTACHMENT_LIMITS.maxFiles).flatMap((attachment): AgentAttachmentInfo[] => {
          if (!attachment || typeof attachment !== 'object' || typeof attachment.name !== 'string') return [];
          const size = Number(attachment.size);
          return [{ name: attachment.name.slice(0, 120), size: Number.isSafeInteger(size) && size > 0 ? size : 0, type: typeof attachment.type === 'string' ? attachment.type.slice(0, 100) : '' }];
        }),
      } : {}),
      ...(message.reaction === 'up' || message.reaction === 'down' ? { reaction: message.reaction } : {}),
      ...(message.bookmarked === true ? { bookmarked: true } : {}),
    }];
  });
  return {
    id: row.id,
    title: row.title.slice(0, 60) || 'New conversation',
    sessionId: typeof row.sessionId === 'string' && row.sessionId.length <= 128 ? row.sessionId : '',
    messages,
    updatedAt: typeof row.updatedAt === 'number' && Number.isFinite(row.updatedAt) ? row.updatedAt : 0,
  };
}

const CONVERSATIONS_KEY = 'nerdlyy-agent-conversations-v1';
const MAX_CONVERSATIONS = 20;


function currentTimeMs(): number {
  return Date.now();
}

function formatAttachmentSize(bytes: number): string {
  if (bytes < 1_024) return bytes + ' B';
  if (bytes < 1_048_576) return (bytes / 1_024).toFixed(bytes < 10_240 ? 1 : 0) + ' KB';
  return (bytes / 1_048_576).toFixed(1) + ' MB';
}

async function encodeAgentAttachment(file: AgentAttachmentFile): Promise<AgentAttachmentPayload> {
  const bytes = new Uint8Array(await file.file.arrayBuffer());
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return {
    name: file.name,
    size: file.size,
    type: file.type,
    data: window.btoa(binary),
  };
}

function formatQuotaCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  if (seconds < 60) return seconds + 's';
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return minutes + 'm';
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? hours + 'h ' + remainingMinutes + 'm' : hours + 'h';
}

function applyNerdlyyTheme(theme: 'dark' | 'light') {
  const root = document.documentElement;
  root.dataset.themeTransition = 'true';
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  try { window.localStorage.setItem('nerdlyy-theme', theme); } catch { /* Theme remains active for this page view. */ }
  window.dispatchEvent(new Event('nerdlyy:theme-change'));
  window.setTimeout(() => { delete root.dataset.themeTransition; }, 520);
}

export function NerdlyyAgent() {
  const pathname = usePathname();
  const router = useRouter();
  const disabledReason = getAgentDisabledReason(pathname);
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const isOpen = open && openPath === pathname;
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<AgentAttachmentFile[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<AgentConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savedAnswersOpen, setSavedAnswersOpen] = useState(false);
  const [pendingSavedMessageId, setPendingSavedMessageId] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [editingMessageId, setEditingMessageId] = useState('');
  const [editingDraft, setEditingDraft] = useState('');
  const [copiedMessageId, setCopiedMessageId] = useState('');
  const [storageReady, setStorageReady] = useState(false);
  const [conversationStorageKey, setConversationStorageKey] = useState('');
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeConversationIdRef = useRef('');
  const [notice, setNotice] = useState('');
  const [quotaFeedback, setQuotaFeedback] = useState<AgentQuotaFeedback | null>(null);
  const [quotaSecondsRemaining, setQuotaSecondsRemaining] = useState(0);
  const sendInFlightRef = useRef(false);
  const [creatingPath, setCreatingPath] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const savedAnswers = conversations.flatMap((conversation) => conversation.messages
    .filter((message) => message.role === 'assistant' && message.bookmarked === true)
    .map((message) => ({ conversation, message })));

  useEffect(() => {
    let active = true;
    void (async () => {
      let owner = 'guest';
      try {
        const { data } = await createSupabaseBrowserClient().auth.getSession();
        if (data.session?.user.id) owner = data.session.user.id;
      } catch { /* Keep guest conversations isolated from signed-in profiles. */ }
      const key = CONVERSATIONS_KEY + ':' + owner;
      try {
        const raw = window.localStorage.getItem(key);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        const restored = Array.isArray(parsed) ? parsed.map(sanitizeStoredConversation).filter((item): item is AgentConversation => item !== null).slice(0, MAX_CONVERSATIONS) : [];
        const selected = restored[0] ?? { id: createClientId(), title: 'New conversation', sessionId: '', messages: [], updatedAt: Date.now() };
        if (!active) return;
        setConversationStorageKey(key);
        setConversations(restored.length ? restored : [selected]);
        activeConversationIdRef.current = selected.id;
        setActiveConversationId(selected.id);
        setMessages(selected.messages.slice(-40));
        setSessionId(selected.sessionId || '');
      } catch {
        if (!active) return;
        const fresh = { id: createClientId(), title: 'New conversation', sessionId: '', messages: [], updatedAt: Date.now() };
        setConversationStorageKey(key); setConversations([fresh]); activeConversationIdRef.current = fresh.id; setActiveConversationId(fresh.id);
      } finally { if (active) setStorageReady(true); }
    })();
    return () => { active = false; };
  }, []);

  function commitMessages(nextMessages: Message[], nextSessionId = sessionId) {
    if (activeConversationIdRef.current === activeConversationId) setMessages(nextMessages);
    if (!activeConversationId) return;
    setConversations((current) => {
      const existing = current.find((item) => item.id === activeConversationId);
      if (!existing) return current;
      const firstPrompt = nextMessages.find((item) => item.role === 'user')?.content || '';
      const updated: AgentConversation = {
        id: activeConversationId,
        title: existing?.title === 'New conversation' && firstPrompt ? firstPrompt.slice(0, 44) + (firstPrompt.length > 44 ? '…' : '') : existing?.title || 'New conversation',
        sessionId: nextSessionId, messages: nextMessages.slice(-40).map((message) => ({ id: message.id, role: message.role, content: message.content, ...(message.attachments?.length ? { attachments: message.attachments } : {}), ...(message.reaction ? { reaction: message.reaction } : {}), ...(message.bookmarked ? { bookmarked: true } : {}) })), updatedAt: Date.now(),
      };
      return [updated, ...current.filter((item) => item.id !== activeConversationId)].slice(0, MAX_CONVERSATIONS);
    });
  }

  function commitSessionId(nextSessionId: string) {
    if (activeConversationIdRef.current === activeConversationId) setSessionId(nextSessionId);
    if (!activeConversationId) return;
    setConversations((current) => current.map((item) => item.id === activeConversationId ? { ...item, sessionId: nextSessionId, updatedAt: Date.now() } : item));
  }

  useEffect(() => {
    if (!storageReady || !conversationStorageKey) return;
    try { window.localStorage.setItem(conversationStorageKey, JSON.stringify(conversations.slice(0, MAX_CONVERSATIONS))); }
    catch { /* Keep the chat functional if browser storage is unavailable. */ }
  }, [conversations, storageReady, conversationStorageKey]);


  useEffect(() => {
    // Do not make private AI API requests while the site is merely rendering.
    // Check availability only after the Agent is opened and its local owner is
    // resolved, so guest quota failures cannot be mistaken for provider health.
    if (!isOpen || disabledReason || !storageReady) return;
    let active = true;
    void fetch('/api/ai-teacher', { cache: 'no-store' })
      .then((response) => response.json() as Promise<{ ok?: boolean; guestQuotaAvailable?: boolean; error?: string }>)
      .then((body) => {
        if (!active) return;
        const isSignedInOwner = Boolean(conversationStorageKey) && !conversationStorageKey.endsWith(':guest');
        const canUseAgent = body.ok === true && (isSignedInOwner || body.guestQuotaAvailable !== false);
        setReady(canUseAgent);
        setNotice(canUseAgent ? '' : body.error || 'Anonymous AI protection is unavailable. Sign in or retry later.');
      })
      .catch(() => {
        if (!active) return;
        setReady(false);
        setNotice('Nerdlyy Agent availability could not be checked. Please retry.');
      });
    return () => { active = false; };
  }, [isOpen, disabledReason, storageReady, conversationStorageKey]);

  useEffect(() => {
    if (!isOpen || disabledReason) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) setOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, busy, disabledReason]);

  useEffect(() => {
    if (!isOpen) return;
    const frame = window.requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [messages, isOpen, busy]);

  useEffect(() => {
    if (!pendingSavedMessageId) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById('nerdlyy-agent-message-' + pendingSavedMessageId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      setPendingSavedMessageId('');
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pendingSavedMessageId, messages, activeConversationId]);

  useEffect(() => {
    if (!quotaFeedback) return;
    const updateCountdown = () => {
      setQuotaSecondsRemaining(Math.max(0, Math.ceil((quotaFeedback.retryAt - Date.now()) / 1_000)));
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1_000);
    return () => window.clearInterval(timer);
  }, [quotaFeedback]);

  useEffect(() => {
    if (!attachmentError) return;
    const timer = window.setTimeout(() => setAttachmentError(''), 3_200);
    return () => window.clearTimeout(timer);
  }, [attachmentError]);

  function addAttachments(incoming: File[]) {
    const next = [...attachments];
    let issue = '';
    setAttachmentError('');
    for (const file of incoming) {
      const extension = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase() : '';
      if (!AGENT_ATTACHMENT_EXTENSIONS.includes(extension as (typeof AGENT_ATTACHMENT_EXTENSIONS)[number])) {
        issue = 'Unsupported file type. Add a PDF, text, or code file.';
        continue;
      }
      if (file.size <= 0) {
        issue = '"' + file.name + '" is empty.';
        continue;
      }
      if (file.size > AGENT_ATTACHMENT_LIMITS.maxFileBytes) {
        issue = '"' + file.name + '" is over the 2 MB per-file limit.';
        continue;
      }
      if (next.length >= AGENT_ATTACHMENT_LIMITS.maxFiles) {
        issue = 'You can attach up to 3 files per message.';
        break;
      }
      const currentTotal = next.reduce((sum, item) => sum + item.size, 0);
      if (currentTotal + file.size > AGENT_ATTACHMENT_LIMITS.maxTotalBytes) {
        issue = 'The combined attachment size cannot exceed 2 MB per message.';
        continue;
      }
      next.push({ name: file.name, size: file.size, type: file.type, file });
    }
    setAttachments(next);
    if (issue) setAttachmentError(issue);
  }

  function removeAttachment(index: number) {
    setAttachments((current) => current.filter((_, currentIndex) => currentIndex !== index));
  }

  async function send(event?: FormEvent<HTMLFormElement>, suggested?: string, historyOverride?: Message[]) {
    event?.preventDefault();
    // The form submit and the design-system send callback may fire for one
    // click. Lock synchronously before React can commit busy=true.
    if (sendInFlightRef.current) return;
    const selectedFiles = suggested || historyOverride ? [] : attachments;
    const content = (suggested ?? draft).trim() || (selectedFiles.length ? 'Please review the attached file(s).' : '');
    if ((!content && !selectedFiles.length) || busy || ready !== true || !storageReady || !activeConversationId) return;
    if (quotaSecondsRemaining > 0) {
      setNotice('Guest AI limit reached. Please wait ' + formatQuotaCountdown(quotaSecondsRemaining) + ' before trying again.');
      return;
    }

    sendInFlightRef.current = true;
    setQuotaFeedback(null);
    setQuotaSecondsRemaining(0);
    setDraft('');
    setNotice('');
    setBusy(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // A manual retry reuses the unanswered user bubble. Regenerate/edit flows
    // supply an explicit history and intentionally create a replacement turn.
    const sourceMessages = historyOverride ?? messages;
    const { baseMessages, unansweredMessage } = getAgentRetryBase(sourceMessages, content, !historyOverride);
    const attachmentInfo = selectedFiles.map(({ name, size, type }) => ({ name, size, type }));
    const userMessage: Message = unansweredMessage
      ? { ...unansweredMessage, ...(unansweredMessage.attachments?.length ? {} : attachmentInfo.length ? { attachments: attachmentInfo } : {}) }
      : { id: createClientId(), role: 'user', content, ...(attachmentInfo.length ? { attachments: attachmentInfo } : {}) };
    if (historyOverride) commitSessionId('');
    // Preserve the retry identity and collapse any duplicate ids before the
    // payload becomes conversation context for the next server turn.
    const nextMessages = dedupeAgentMessages([...baseMessages, userMessage]).slice(-12);
    commitMessages(nextMessages);
    let partialReply = '';
    try {
      let userToken = '';
      try {
        const { data } = await createSupabaseBrowserClient().auth.getSession();
        userToken = data.session?.access_token ?? '';
      } catch { /* guests can use the server's guest quota */ }
      const encodedFiles = await Promise.all(selectedFiles.map(encodeAgentAttachment));
      const response = await fetch('/api/agent', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({
          mode: 'agent',
          messages: nextMessages.map(({ role, content: message }) => ({ role, content: message })),
          files: encodedFiles,
          sessionId: historyOverride ? '' : sessionId,
          userToken,
          context: { pathname, pageTitle: document.title, pageDescription: document.querySelector('main')?.getAttribute('data-site-surface') ?? 'general' },
        }),
      });
      const streamedMessageId = createClientId();
      const body: AgentResponse = await readAgentEventStream<AgentAction>(response, (partial) => {
        partialReply = partial;
        if (activeConversationIdRef.current === activeConversationId) {
          setMessages([...nextMessages, { id: streamedMessageId, role: 'assistant', content: partial, streaming: true }]);
        }
      });

      if (body.quota === true || body.transportStatus === 429) {
        const retryAfterSeconds = Math.max(1, Math.min(86_400, Number(body.retryAfterSeconds) || 60));
        setQuotaFeedback({
          reason: body.reason === 'per-minute' ? 'per-minute' : 'daily',
          retryAt: currentTimeMs() + retryAfterSeconds * 1_000,
          used: Math.max(0, Number(body.used) || 0),
          limit: Math.max(1, Number(body.limit) || 30),
          minuteUsed: Math.max(0, Number(body.minuteUsed) || 0),
          minuteLimit: Math.max(1, Number(body.minuteLimit) || 6),
        });
        setDraft(content);
        setNotice(body.error || 'Guest AI usage is limited. Please wait before trying again.');
        return;
      }
      if (body.ok !== true) throw new Error(body.error || 'Nerdlyy Agent could not complete that request.');
      if (body.sessionId) commitSessionId(body.sessionId);
      const reply = body.reply?.trim() || 'I have a plan ready for you.';
      const actions = Array.isArray(body.actions) ? body.actions : [];
      setAttachments([]);
      if (attachmentInputRef.current) attachmentInputRef.current.value = '';
      // Keep the reveal active after the network stream closes. AgentStreamingText
      // owns the visual completion and removes its caret after the final character.
      commitMessages([...nextMessages, { id: streamedMessageId, role: 'assistant', content: reply, actions, streaming: true }], body.sessionId || sessionId);
      if (activeConversationIdRef.current !== activeConversationId) return;
      // Safe, read-only tools run automatically. Only account-changing actions
      // such as creating a learning path stay behind an explicit confirmation.
      const action = actions[0];
      // Navigation is a suggestion, not an automatic side effect. The action
      // card below stays visible until the user explicitly opens that page.
      if (action?.type === 'get_learning_progress') void loadLearningProgress();
      else if (action?.type === 'toggle_theme') applyTheme(action.theme);
    } catch (error) {
      // A partial streamed answer is not a completed assistant turn. Remove
      // it and keep exactly one unanswered user bubble so retrying the same
      // text replaces the failed attempt instead of duplicating the payload.
      commitMessages(nextMessages);
      if (activeConversationIdRef.current === activeConversationId) setDraft(content);
      if (error instanceof DOMException && error.name === 'AbortError') {
        if (partialReply) setNotice('Response stopped before it finished. Your question is ready to retry.');
      } else setNotice(error instanceof Error ? error.message : 'Nerdlyy Agent could not connect. Please try again.');
    } finally {
      abortControllerRef.current = null;
      sendInFlightRef.current = false;
      setBusy(false);
    }
  }

  function runNavigation(action: Extract<AgentAction, { type: 'navigate' }>) {
    setOpen(false);
    router.push(action.path);
  }

  function applyTheme(theme: 'dark' | 'light') {
    applyNerdlyyTheme(theme);
    commitMessages([...messages, { id: createClientId(), role: 'assistant', content: `Switched Nerdlyy to ${theme} mode.` }]);
  }

  async function confirmSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setNotice('');
    try {
      const { error } = await createSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
      commitMessages([...messages, { id: createClientId(), role: 'assistant', content: 'You have been signed out of Nerdlyy.' }]);
      setOpen(false);
      router.replace('/');
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Nerdlyy Agent could not sign you out. Please use the account menu.');
    } finally { setSigningOut(false); }
  }

  async function loadLearningProgress() {
    setNotice('');
    try {
      const response = await fetch('/api/learning/progress', { cache: 'no-store' });
      const body = await response.json() as { progress?: Array<{ feature: string; item_id: string; status: string; best_score: number | null }>; error?: string };
      if (!response.ok) throw new Error(body.error || 'Sign in to view your learning progress.');
      const rows = body.progress ?? [];
      const completed = rows.filter((item) => item.status === 'completed').length;
      const started = rows.filter((item) => item.status === 'started').length;
      const details = rows.slice(0, 5).map((item) => (item.status === 'completed' ? '✓ ' : '• ') + item.item_id.replaceAll('-', ' '));
      const summary = rows.length
        ? 'Your synced learning progress: ' + completed + ' completed, ' + started + ' in progress, across ' + rows.length + ' recorded activities.' + (details.length ? '\nRecent activity: ' + details.join(' · ') : '')
        : 'You do not have any synced learning activity yet. Start a lesson or practice challenge and I can check again.';
      commitMessages([...messages, { id: createClientId(), role: 'assistant', content: summary }]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Your learning progress could not be loaded.');
    }
  }

  async function createLearningPath(action: Extract<AgentAction, { type: 'create_learning_path' }>) {
    setCreatingPath(action.title);
    setNotice('');
    try {
      const response = await fetch('/api/paths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: action.title, goal: action.goal, category: action.category, currentLevel: 'unknown', targetLevel: 'proficient', weeklyMinutes: 300, pace: 'steady' }),
      });
      const body = await response.json() as { path?: { id: string }; error?: string };
      if (!response.ok || !body.path) throw new Error(body.error || 'The learning path could not be created.');
      commitMessages([...messages, { id: createClientId(), role: 'assistant', content: 'Your learning path "' + action.title + '" has been created. Opening it now.' }]);
      setOpen(false);
      router.push('/paths');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The learning path could not be created.');
    } finally { setCreatingPath(''); }
  }

  function stopGeneration() { abortControllerRef.current?.abort(); }

  function newConversation() {
    if (!storageReady) return;
    if (busy) stopGeneration();
    const fresh: AgentConversation = { id: createClientId(), title: 'New conversation', sessionId: '', messages: [], updatedAt: 0 };
    setConversations((current) => [fresh, ...current].slice(0, MAX_CONVERSATIONS));
    activeConversationIdRef.current = fresh.id;
    setActiveConversationId(fresh.id); setMessages([]); setSessionId(''); setDraft(''); setAttachments([]); if (attachmentInputRef.current) attachmentInputRef.current.value = ''; setNotice(''); setHistoryOpen(false); setSavedAnswersOpen(false); setQuotaFeedback(null); setQuotaSecondsRemaining(0);
  }

  function openConversation(conversation: AgentConversation) {
    if (busy) stopGeneration();
    activeConversationIdRef.current = conversation.id;
    setActiveConversationId(conversation.id); setMessages(conversation.messages); setSessionId(conversation.sessionId || ''); setDraft(''); setAttachments([]); if (attachmentInputRef.current) attachmentInputRef.current.value = ''; setNotice(''); setHistoryOpen(false); setSavedAnswersOpen(false); setEditingMessageId(''); setQuotaFeedback(null); setQuotaSecondsRemaining(0);
  }

  function openSavedAnswer(conversation: AgentConversation, message: Message) {
    setPendingSavedMessageId(message.id);
    openConversation(conversation);
  }

  function deleteConversation(id: string) {
    if (busy && activeConversationId === id) stopGeneration();
    const remaining = conversations.filter((item) => item.id !== id);
    if (!remaining.length) {
      const fresh: AgentConversation = { id: createClientId(), title: 'New conversation', sessionId: '', messages: [], updatedAt: 0 };
      setConversations([fresh]); activeConversationIdRef.current = fresh.id; setActiveConversationId(fresh.id); setMessages([]); setSessionId(''); setAttachments([]); if (attachmentInputRef.current) attachmentInputRef.current.value = ''; setHistoryOpen(false); return;
    }
    setConversations(remaining);
    if (activeConversationId === id) openConversation(remaining[0]);
  }

  function renameConversation(conversation: AgentConversation) {
    const title = window.prompt('Rename conversation', conversation.title)?.trim();
    if (!title) return;
    setConversations((current) => current.map((item) => item.id === conversation.id ? { ...item, title: title.slice(0, 60), updatedAt: Date.now() } : item));
  }

  function updateConversationMessage(conversationId: string, messageId: string, patch: Partial<Message>) {
    const applyPatch = (items: Message[]) => items.map((item) => item.id === messageId ? { ...item, ...patch } : item);
    setConversations((current) => current.map((conversation) => conversation.id === conversationId
      ? { ...conversation, messages: applyPatch(conversation.messages), updatedAt: Date.now() }
      : conversation));
    if (activeConversationIdRef.current === conversationId) {
      setMessages((current) => applyPatch(current));
    }
  }

  function updateMessage(id: string, patch: Partial<Message>) {
    const conversationId = activeConversationIdRef.current;
    if (!conversationId) return;
    updateConversationMessage(conversationId, id, patch);
  }

  function setMessageReaction(message: Message, reaction: 'up' | 'down') {
    updateMessage(message.id, { reaction: message.reaction === reaction ? undefined : reaction });
  }

  async function copyMessage(message: Message) {
    try { await navigator.clipboard.writeText(message.content); setCopiedMessageId(message.id); window.setTimeout(() => setCopiedMessageId(''), 1500); }
    catch { setNotice('Clipboard access is unavailable in this browser.'); }
  }

  function regenerateFrom(index: number) {
    const previousUser = [...messages.slice(0, index + 1)].reverse().findIndex((item) => item.role === 'user');
    if (previousUser < 0) return;
    const userIndex = index - previousUser;
    const userMessage = messages[userIndex];
    if (!userMessage) return;
    void send(undefined, userMessage.content, messages.slice(0, userIndex));
  }

  function saveEditedMessage(index: number) {
    const content = editingDraft.trim();
    if (!content) return;
    const history = messages.slice(0, index);
    setEditingMessageId(''); setEditingDraft('');
    void send(undefined, content, history);
  }

  if (disabledReason) {
    return (
      <div className={styles.disabledLauncher} role="status" aria-label={`Nerdlyy Agent disabled: ${disabledReason}`} title={disabledReason}>
        <span className={styles.disabledIcon}><AgentMark size={25} /></span>
        <span className={styles.disabledCopy}><strong>Nerdlyy Agent · Disabled</strong><small>{disabledReason}</small></span>
      </div>
    );
  }

  return (
    <>
      <button className={styles.launcher} type="button" onClick={() => { if (isOpen) setOpen(false); else { setOpenPath(pathname); setOpen(true); } }} aria-label={isOpen ? 'Close Nerdlyy Agent' : 'Open Nerdlyy Agent'} title={isOpen ? 'Close chat' : 'Ask Nerdlyy'} aria-expanded={isOpen} aria-controls="nerdlyy-agent-panel">
        {isOpen ? <X size={19} /> : <span className={styles.launcherIcon}><AgentMark size={30} /></span>}
        {!isOpen && <span className={styles.launcherCopy}><strong>Ask Nerdlyy</strong></span>}
        {!isOpen && <span className={styles.launcherStatus} aria-hidden="true" />}
      </button>

      <div className={styles.panelMount} hidden={!isOpen} aria-hidden={!isOpen}>
        <Card className={styles.panel} variant="transparent" padding={0} id="nerdlyy-agent-panel" role="dialog" aria-modal="false" aria-label="Nerdlyy Agent">
          <header className={styles.header}>
            <span className={styles.avatar}><Link href="/" aria-label="Nerdlyy home"><AgentMark size={34} /></Link></span>
            <div className={styles.headerCopy}><strong>Nerdlyy Agent</strong></div>
            <button type="button" className={styles.iconButton} onClick={() => { setHistoryOpen((value) => !value); setSavedAnswersOpen(false); }} title="Conversation history" aria-label="Conversation history" aria-expanded={historyOpen} disabled={!storageReady}><History size={18} /></button>
            <button type="button" className={styles.iconButton} onClick={() => { setSavedAnswersOpen((value) => !value); setHistoryOpen(false); }} title="Saved answers" aria-label={`Saved answers${savedAnswers.length ? ' (' + savedAnswers.length + ')' : ''}`} aria-expanded={savedAnswersOpen} disabled={!storageReady}><Bookmark size={18} /></button>
            <button type="button" className={styles.iconButton} onClick={newConversation} title="New conversation" aria-label="New conversation" disabled={!storageReady}><Plus size={18} /></button>
            <button type="button" className={styles.iconButton} onClick={() => setOpen(false)} title="Minimize" aria-label="Minimize chat"><Minimize2 size={17} /></button>
          </header>

          {historyOpen && <section className={styles.historyPanel} aria-label="Conversation history">
            <div className={styles.historyHeading}><strong>Your conversations</strong><button type="button" className={styles.iconButton} onClick={() => setHistoryOpen(false)} aria-label="Close history"><X size={16}/></button></div>
            <label className={styles.historySearch}><Search size={15}/><input value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} placeholder="Search conversations…" aria-label="Search conversations"/></label>
            <div className={styles.historyList}>{conversations.filter((item) => item.title.toLowerCase().includes(historySearch.toLowerCase())).map((item) => <div className={item.id === activeConversationId ? styles.historyItemActive : styles.historyItem} key={item.id}>
              <button type="button" className={styles.historyOpen} onClick={() => openConversation(item)}><strong>{item.title}</strong><small>{item.messages.length} messages · {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : 'Just created'}</small></button>
              <button type="button" className={styles.historyAction} onClick={() => renameConversation(item)} aria-label={`Rename ${item.title}`} title="Rename"><Pencil size={14}/></button>
              <button type="button" className={styles.historyAction} onClick={() => deleteConversation(item.id)} aria-label={`Delete ${item.title}`} title="Delete"><Trash2 size={14}/></button>
            </div>)}{!conversations.length && <p className={styles.historyEmpty}>Your saved conversations will appear here.</p>}</div>
          </section>}

          {savedAnswersOpen && <section className={styles.historyPanel} aria-label="Saved answers">
            <div className={styles.historyHeading}>
              <strong>Saved answers</strong>
              <button type="button" className={styles.iconButton} onClick={() => setSavedAnswersOpen(false)} aria-label="Close saved answers"><X size={16}/></button>
            </div>
            <div className={styles.historyList}>
              {savedAnswers.map(({ conversation, message }) => (
                <div className={styles.historyItem} key={conversation.id + ':' + message.id}>
                  <button type="button" className={styles.historyOpen} onClick={() => openSavedAnswer(conversation, message)}>
                    <strong>{message.content.slice(0, 88)}{message.content.length > 88 ? '…' : ''}</strong>
                    <small>{conversation.title}</small>
                  </button>
                  <button type="button" className={styles.historyAction} onClick={() => updateConversationMessage(conversation.id, message.id, { bookmarked: false })} aria-label="Remove saved answer" title="Remove saved answer"><X size={14}/></button>
                </div>
              ))}
              {!savedAnswers.length && <p className={styles.historyEmpty}>Save an answer with the bookmark icon and it will appear here.</p>}
            </div>
          </section>}

          <div className={styles.messages} ref={listRef} aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 && (
              <div className={styles.welcome}>
                <h2>What should I help you do?</h2>
                <p>Ask questions, understand difficult topics step by step, and find the right tools across Nerdlyy.</p>
              </div>
            )}
            {messages.map((message, messageIndex) => (
              <article id={'nerdlyy-agent-message-' + message.id} key={message.id} className={message.role === 'user' ? styles.userMessage : message.streaming ? styles.assistantMessage + ' ' + styles.assistantMessageLive : styles.assistantMessage}>
                {editingMessageId === message.id ? <div className={styles.editMessage}><textarea value={editingDraft} onChange={(event) => setEditingDraft(event.target.value)} aria-label="Edit message"/><div><button type="button" onClick={() => saveEditedMessage(messageIndex)}>Save & resend</button><button type="button" onClick={() => setEditingMessageId('')}>Cancel</button></div></div> : <div className={styles.bubble}>{message.role === 'assistant' ? <AgentStreamingText content={message.content} streaming={message.streaming === true} /> : <>{message.attachments?.length ? <div className={styles.messageAttachments}>{message.attachments.map((file, index) => <span className={styles.messageAttachment} key={message.id + '-file-' + index}><FileText size={13}/><span>{file.name}</span><small>{formatAttachmentSize(file.size)}</small></span>)}</div> : null}{message.content}</>}</div>}
                {message.role === 'assistant' && <div className={styles.messageTools} role="group" aria-label="Answer actions">
                  <button type="button" onClick={() => void copyMessage(message)} aria-label="Copy answer" title="Copy answer"><Copy size={14}/>{copiedMessageId === message.id ? 'Copied' : ''}</button>
                  <button type="button" className={message.reaction === 'up' ? styles.toolSelected : ''} onClick={() => setMessageReaction(message, 'up')} aria-label="Helpful answer" aria-pressed={message.reaction === 'up'} title={message.reaction === 'up' ? 'Remove helpful rating' : 'Helpful'}><ThumbsUp size={14}/>{message.reaction === 'up' ? 'Helpful' : ''}</button>
                  <button type="button" className={message.reaction === 'down' ? styles.toolSelected : ''} onClick={() => setMessageReaction(message, 'down')} aria-label="Not helpful" aria-pressed={message.reaction === 'down'} title={message.reaction === 'down' ? 'Remove rating' : 'Not helpful'}><ThumbsDown size={14}/>{message.reaction === 'down' ? 'Not helpful' : ''}</button>
                  <button type="button" className={message.bookmarked ? styles.toolSelected : ''} onClick={() => updateMessage(message.id, { bookmarked: !message.bookmarked })} aria-label={message.bookmarked ? 'Remove bookmark' : 'Bookmark answer'} aria-pressed={message.bookmarked === true} title={message.bookmarked ? 'Remove saved answer' : 'Save answer'}><Bookmark size={14} fill={message.bookmarked ? 'currentColor' : 'none'}/>{message.bookmarked ? 'Saved' : ''}</button>
                  {messageIndex === messages.length - 1 && <button type="button" onClick={() => regenerateFrom(messageIndex)} aria-label="Regenerate answer" title="Regenerate"><RotateCcw size={14}/></button>}
                </div>}
                {message.role === 'user' && !editingMessageId && <div className={styles.messageTools}><button type="button" onClick={() => { setEditingMessageId(message.id); setEditingDraft(message.content); }} aria-label="Edit and resend message" title="Edit and resend"><Pencil size={14}/>Edit</button></div>}
                {message.actions?.map((action, index) => action.type === 'navigate' ? (
                  <button className={styles.actionCard} type="button" key={message.id + '-' + index} onClick={() => runNavigation(action)}>
                    <span className={styles.actionIcon}><Compass size={17} /></span><span><strong>{action.label}</strong><small>{action.reason || action.path}</small></span><ChevronRight size={17} />
                  </button>
                ) : action.type === 'get_learning_progress' ? (
                  <button className={styles.actionCard} type="button" key={message.id + '-' + index} onClick={() => void loadLearningProgress()}>
                    <span className={styles.actionIcon}><Check size={17} /></span><span><strong>Show my learning progress</strong><small>{action.reason || 'Read your own synced learning activity'}</small></span><ChevronRight size={17} />
                  </button>
                ) : action.type === 'sign_out' ? (
                  <div className={styles.actionCard} key={message.id + '-' + index}>
                    <span className={styles.actionIcon}><LogOut size={17} /></span><span><strong>Sign out of Nerdlyy?</strong><small>{action.reason || 'This will end your current account session on this device.'}</small></span>
                    <button className={styles.confirmButton} type="button" disabled={signingOut} onClick={() => void confirmSignOut()}>{signingOut ? <LoaderCircle size={15} className={styles.spin} /> : 'Sign out'}</button>
                  </div>
                ) : action.type === 'toggle_theme' ? (
                  <button className={styles.actionCard} type="button" key={message.id + '-' + index} onClick={() => applyTheme(action.theme)}>
                    <span className={styles.actionIcon}>{action.theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}</span><span><strong>Switch to {action.theme} mode</strong><small>{action.reason || 'Apply your preferred Nerdlyy appearance'}</small></span><ChevronRight size={17} />
                  </button>
                ) : (
                  <div className={styles.actionCard} key={message.id + '-' + index}>
                    <span className={styles.actionIcon}><Check size={17} /></span><span><strong>Create "{action.title}"?</strong><small>{action.reason || action.goal}</small></span>
                    <button className={styles.confirmButton} type="button" disabled={Boolean(creatingPath)} onClick={() => void createLearningPath(action)}>{creatingPath === action.title ? <LoaderCircle size={15} className={styles.spin} /> : 'Create'}</button>
                  </div>
                ))}
              </article>
            ))}
            {busy && messages[messages.length - 1]?.streaming !== true && <div className={styles.thinking}><span /><span /><span /> Nerdlyy Agent is thinking…</div>}
            <div />
          </div>

          {notice && <p className={styles.notice} role="alert">{notice}{quotaFeedback ? <span className={styles.quotaCountdown}>{quotaSecondsRemaining > 0 ? 'Try again in ' + formatQuotaCountdown(quotaSecondsRemaining) + '. ' : 'You can retry now. '}{quotaFeedback.used} / {quotaFeedback.limit} daily requests used · {quotaFeedback.minuteUsed} / {quotaFeedback.minuteLimit} per minute.</span> : null}</p>}
          <form className={styles.composer} onSubmit={(event) => void send(event)}>
            {attachmentError && <div className={styles.attachmentError} role="alert"><AlertCircle size={14} aria-hidden="true"/><span>{attachmentError}</span></div>}
            {attachments.length > 0 && <div className={styles.selectedAttachments} aria-label="Files to attach">
              {attachments.map((file, index) => <span className={styles.selectedAttachment} key={file.name + '-' + file.size + '-' + index}>
                <FileText size={14}/><span>{file.name}</span><small>{formatAttachmentSize(file.size)}</small>
                <button type="button" onClick={() => removeAttachment(index)} aria-label={'Remove ' + file.name} title="Remove file" disabled={busy}><X size={13}/></button>
              </span>)}
            </div>}
            <div className={styles.composerControls}>
              <button className={styles.attachButton} type="button" onClick={() => attachmentInputRef.current?.click()} aria-label="Add files" title="Add files" disabled={busy || ready !== true || !storageReady || quotaSecondsRemaining > 0}>
                <span className={styles.attachIcon}><Paperclip size={16} aria-hidden="true"/></span><span>Add files</span>
              </button>
              <textarea ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} rows={1} maxLength={5000} placeholder="Ask Nerdlyy anything…" aria-label="Message Nerdlyy Agent" disabled={busy || ready !== true || !storageReady || quotaSecondsRemaining > 0} />
              <ChatSendButton className={styles.sendButton} isStopShown={busy} isDisabled={!busy && (!storageReady || (!draft.trim() && attachments.length === 0) || ready !== true || quotaSecondsRemaining > 0)} onSend={() => void send()} onStop={stopGeneration} sendIcon={<ArrowUp size={18} />} stopIcon={<X size={17} />} />
            </div>
            <input ref={attachmentInputRef} className={styles.hiddenFileInput} type="file" multiple accept={AGENT_ATTACHMENT_ACCEPT} onChange={(event) => { addAttachments(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = ''; }} aria-label="Choose files to attach" />
          </form>
        </Card>
      </div>
    </>
  );
}
