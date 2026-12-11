'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive, Bell, CalendarDays, Check, ChevronDown, Hash, LoaderCircle, LogOut, MessageCircle, Smile, UserRound,
  MoreHorizontal, Pin, Plus, Search, Send, ShieldAlert, Users, X, Globe,
} from 'lucide-react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { createClientId } from '../../lib/clientId';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { LearnerAvatar } from '../../components/ui/LearnerAvatar';
import { Button } from '../../components/ui/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import styles from './ConnectPage.module.css';

type Channel = {
  id: string; category_id: string | null; category_slug?: string | null; slug: string; name: string; description: string;
  visibility: string; is_announcement: boolean; is_read_only: boolean; member_count: number;
};
type Membership = { channel_id: string; last_read_at: string; role: string };
type Profile = { user_id: string; display_name: string; avatar_url: string | null; community_username?: string | null; community_bio?: string; community_interests?: string[]; role?: string };
type PublicProfile = { display_name: string; avatar_url: string | null; community_username: string | null; community_bio: string; community_interests: string[] };
type Message = {
  id: string; channel_id: string; user_id: string; parent_message_id: string | null; content: string;
  mentions: string[]; edited_at: string | null; deleted_at: string | null; created_at: string;
};
type Reaction = { message_id: string; user_id: string; emoji: string };
type NotificationItem = { id: string; channel_id: string | null; message_id: string | null; kind: string; title: string; body: string; read_at: string | null; created_at: string };
type ApiError = { error?: string; code?: string };

const EMOJIS = ['👍', '❤️', '😂', '🎉', '🤔', '💡', '👏'];
const categoryNames: Record<string, string> = {
  community: 'Community', subjects: 'Subjects', building: 'Build & collaborate',
};
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

async function api<T>(method: 'GET' | 'POST', query?: string, body?: unknown): Promise<T> {
  const response = await fetch('/api/connect' + (query ? '?' + query : ''), {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const data = await response.json().catch(() => ({})) as T & ApiError;
  if (!response.ok) throw new Error(data.error || 'Connect request failed.');
  return data;
}

function formatTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  const now = new Date();
  return date.toDateString() === now.toDateString() ? timeFormat.format(date) : dateFormat.format(date);
}

export function ConnectPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [activeId, setActiveId] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [typing, setTyping] = useState<string[]>([]);
  const [userId, setUserId] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [search, setSearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Message[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [busyChannel, setBusyChannel] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showDiscover, setShowDiscover] = useState(false);
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationItems, setNotificationItems] = useState<NotificationItem[]>([]);
  const [notifications, setNotifications] = useState(0);
  const [mobileChannels, setMobileChannels] = useState(false);
  const messageAreaRef = useRef<HTMLDivElement>(null);
  const isNearMessageBottom = useRef(true);
  const activeIdRef = useRef(activeId);
  const messageRequestRef = useRef(0);
  const searchRequestRef = useRef(0);
  const typingLastBroadcastAt = useRef(0);
  const lastRenderedMessageId = useRef<string | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingNonce = useRef<string | null>(null);
  const pendingContent = useRef<string | null>(null);
  const realtimeRef = useRef<RealtimeChannel[]>([]);
  const activeChannel = channels.find((channel) => channel.id === activeId) ?? null;
  const selectChannel = (channelId: string) => {
    searchRequestRef.current += 1;
    activeIdRef.current = channelId;
    setActiveId(channelId);
    setSearchResults(null);
    setMessageSearch('');
    setReplyTo(null);
    setEditing(null);
    setViewingProfileId(null);
    setShowMembers(false);
    setLoadingOlder(false);
    isNearMessageBottom.current = true;
    lastRenderedMessageId.current = null;
  };
  const joinedIds = useMemo(() => new Set(memberships.map((item) => item.channel_id)), [memberships]);
  const joinedChannels = channels.filter((channel) => joinedIds.has(channel.id)).sort((a, b) => Number(b.slug === 'global-chat') - Number(a.slug === 'global-chat'));
  const joinedChannelGroups = useMemo(() => {
    const grouped = new Map<string, Channel[]>();
    for (const channel of channels) {
      if (!joinedIds.has(channel.id)) continue;
      const key = channel.category_slug ?? 'community';
      const items = grouped.get(key) ?? [];
      items.push(channel);
      grouped.set(key, items);
    }
    return [...grouped.entries()].sort(([a], [b]) => {
      const order = ['community', 'subjects', 'building'];
      return (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b));
    });
  }, [channels, joinedIds]);
  const availableChannels = channels.filter((channel) => !joinedIds.has(channel.id));
  const canViewMembers = Boolean(activeChannel && joinedIds.has(activeId));
  const messageProfiles = profiles;

  const loadDirectory = useCallback(async () => {
    const data = await api<{ channels: Channel[]; memberships: Membership[]; unread: Record<string, number> }>('GET', 'resource=channels');
    setChannels(data.channels);
    setMemberships(data.memberships);
    setUnread(data.unread);
    if (!activeId) {
      const first = data.memberships[0]?.channel_id ?? data.channels.find((item) => item.slug === 'general')?.id ?? '';
      if (first) setActiveId(first);
    }
    // Return the fresh directory: callers that need to act on the new
    // memberships must not read the stale render-closure state.
    return data;
  }, [activeId]);

  useEffect(() => {
    let alive = true;
    const boot = async () => {
      try {
        const client = createSupabaseBrowserClient();
        const [{ data: { user } }, { data: adminValue }, directory, profileData, notificationData] = await Promise.all([
          client.auth.getUser(),
          client.rpc('is_nerdlyy_admin'),
          api<{ channels: Channel[]; memberships: Membership[]; unread: Record<string, number> }>('GET', 'resource=channels'),
          api<{ profile: Profile | null }>('GET', 'resource=my-profile').catch(() => ({ profile: null })),
          api<{ notifications: NotificationItem[] }>('GET', 'resource=notifications').catch(() => ({ notifications: [] })),
        ]);
        if (!alive) return;
        if (!user) { setError('Sign in to join the Nerdlyy community.'); setLoading(false); return; }
        let connectDirectory = directory;
        const globalChannel = directory.channels.find((item) => item.slug === 'global-chat');
        if (globalChannel && !directory.memberships.some((item) => item.channel_id === globalChannel.id)) {
          try {
            await api('POST', undefined, { action: 'join', channelId: globalChannel.id });
            connectDirectory = await api<{ channels: Channel[]; memberships: Membership[]; unread: Record<string, number> }>('GET', 'resource=channels');
          } catch {
            // A restricted account must not be silently granted community access.
            // The public channel remains discoverable and the server enforces membership.
          }
        }
        setUserId(user.id);
        setIsAdmin(adminValue === true);
        setMyProfile(profileData.profile);
        setNotificationItems(notificationData.notifications);
        setNotifications(notificationData.notifications.filter((item) => !item.read_at).length);
        setChannels(connectDirectory.channels);
        setMemberships(connectDirectory.memberships);
        setUnread(connectDirectory.unread);
        const globalId = connectDirectory.channels.find((item) => item.slug === 'global-chat' && connectDirectory.memberships.some((membership) => membership.channel_id === item.id))?.id;
        const first = globalId ?? connectDirectory.memberships[0]?.channel_id ?? connectDirectory.channels.find((item) => item.slug === 'general')?.id ?? '';
        setActiveId(first);
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : 'Connect could not load.');
      } finally {
        if (alive) setLoading(false);
      }
    };
    void boot();
    return () => { alive = false; };
  }, []);

  const loadMessages = useCallback(async (channelId: string, preserveOlder = false) => {
    if (!channelId || activeIdRef.current !== channelId) return;
    const requestId = ++messageRequestRef.current;
    if (!preserveOlder) {
      setMessagesLoading(true);
      setHasMoreMessages(false);
    }
    try {
      const data = await api<{ messages: Message[]; profiles: Profile[]; reactions: Reaction[]; pinnedMessageIds: string[]; hasMore: boolean }>(
        'GET', 'resource=messages&channelId=' + encodeURIComponent(channelId),
      );
      // Ignore stale responses when the learner switches channels or a newer
      // realtime refresh has already completed.
      if (activeIdRef.current !== channelId || requestId !== messageRequestRef.current) return;
      if (preserveOlder) {
        const newestCursor = data.messages[0];
        setMessages((current) => {
          const older = current.filter((message) => message.channel_id === channelId && newestCursor &&
            (message.created_at < newestCursor.created_at || (message.created_at === newestCursor.created_at && message.id < newestCursor.id)));
          return newestCursor ? [...older, ...data.messages] : current.filter((message) => message.channel_id === channelId);
        });
        setProfiles((current) => ({ ...current, ...Object.fromEntries(data.profiles.map((profile) => [profile.user_id, profile])) }));
        setReactions((current) => [...current.filter((item) => !data.messages.some((message) => message.id === item.message_id)), ...data.reactions]);
        setPinnedIds((current) => [...new Set([...current.filter((id) => !data.messages.some((message) => message.id === id)), ...data.pinnedMessageIds])]);
      } else {
        setMessages(data.messages);
        setProfiles(Object.fromEntries(data.profiles.map((profile) => [profile.user_id, profile])));
        setReactions(data.reactions);
        setPinnedIds(data.pinnedMessageIds);
      }
      setHasMoreMessages(data.hasMore);
      setError('');
      // Reading messages in a background tab must not clear the user's unread count.
      if (typeof document !== 'undefined' && document.visibilityState === 'visible' && activeIdRef.current === channelId) {
        void api('POST', undefined, { action: 'mark-read', channelId }).then(() => {
          if (activeIdRef.current === channelId) setUnread((current) => ({ ...current, [channelId]: 0 }));
        }).catch(() => undefined);
      }
    } catch (cause) {
      if (activeIdRef.current === channelId && requestId === messageRequestRef.current) {
        setError(cause instanceof Error ? cause.message : 'Messages could not be loaded.');
      }
    } finally {
      if (activeIdRef.current === channelId && requestId === messageRequestRef.current) setMessagesLoading(false);
    }
  }, []);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    if (!activeId || !userId) return;
    void Promise.resolve().then(() => loadMessages(activeId));
    const client = createSupabaseBrowserClient();
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    let refreshInFlight = false;
    let refreshQueued = false;
    const refreshMessages = () => {
      if (document.visibilityState !== 'visible') return;
      if (refreshInFlight) { refreshQueued = true; return; }
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(async () => {
        refreshTimer = null;
        refreshInFlight = true;
        try { await loadMessages(activeId, true); }
        finally {
          refreshInFlight = false;
          if (refreshQueued) { refreshQueued = false; refreshMessages(); }
        }
      }, 250);
    };
    const handleVisibility = () => { if (document.visibilityState === 'visible') refreshMessages(); };
    document.addEventListener('visibilitychange', handleVisibility);
    let presenceHeartbeat: ReturnType<typeof setInterval> | null = null;
    let disposed = false;
    let heartbeatInFlight = false;
    const typingExpiryTimers = new Map<string, ReturnType<typeof setTimeout>>();
    const refreshOnline = () => {
      if (disposed) return;
      void api<{ onlineCount: number }>('GET', 'resource=online-count&channelId=' + encodeURIComponent(activeId))
        .then(({ onlineCount: count }) => {
          if (!disposed && activeIdRef.current === activeId) setOnlineCount(Math.max(0, Number(count) || 0));
        })
        .catch(() => { if (!disposed && activeIdRef.current === activeId) setOnlineCount(0); });
    };
    const sendPresenceHeartbeat = async () => {
      if (disposed || heartbeatInFlight) return;
      heartbeatInFlight = true;
      try {
        await api<{ ok: boolean }>('POST', undefined, { action: 'presence-heartbeat', channelId: activeId });
        if (!disposed) refreshOnline();
      } catch { /* Presence is best-effort; do not interrupt chat. */ }
      finally { heartbeatInFlight = false; }
    };
    const presenceChannel = client.channel('connect:' + activeId, {
      config: { private: true, presence: { key: createClientId() } },
    })
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'nerdlyy_connect_messages', filter: 'channel_id=eq.' + activeId,
      }, refreshMessages)
      .on('presence', { event: 'sync' }, refreshOnline)
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        const id = typeof payload?.userId === 'string' ? payload.userId : '';
        if (!id || id === userId || disposed) return;
        const previousTimer = typingExpiryTimers.get(id);
        if (previousTimer) clearTimeout(previousTimer);
        if (payload?.isTyping === true) {
          setTyping((current) => [...new Set([...current, id])]);
          typingExpiryTimers.set(id, setTimeout(() => {
            typingExpiryTimers.delete(id);
            setTyping((current) => current.filter((value) => value !== id));
          }, 4_000));
        } else {
          typingExpiryTimers.delete(id);
          setTyping((current) => current.filter((value) => value !== id));
        }
      });
    presenceChannel.subscribe(async (status) => {
      if (status !== 'SUBSCRIBED' || disposed) return;
      try { await presenceChannel.track({ connected: true }); } catch { return; }
      if (disposed) return;
      void sendPresenceHeartbeat();
      if (presenceHeartbeat) clearInterval(presenceHeartbeat);
      presenceHeartbeat = setInterval(() => { void sendPresenceHeartbeat(); }, 25_000);
    });
    realtimeRef.current = [presenceChannel];
    return () => {
      disposed = true;
      if (refreshTimer) clearTimeout(refreshTimer);
      if (presenceHeartbeat) clearInterval(presenceHeartbeat);
      if (typingTimer.current) { clearTimeout(typingTimer.current); typingTimer.current = null; }
      typingExpiryTimers.forEach((timer) => clearTimeout(timer));
      typingExpiryTimers.clear();
      document.removeEventListener('visibilitychange', handleVisibility);
      realtimeRef.current.forEach((channel) => { void client.removeChannel(channel); });
      realtimeRef.current = [];
      setOnlineCount(0);
      setTyping([]);
    };
  }, [activeId, userId, loadMessages]);

  const latestMessageId = messages[messages.length - 1]?.id ?? null;
  useEffect(() => {
    if (latestMessageId && lastRenderedMessageId.current !== latestMessageId && isNearMessageBottom.current) {
      const area = messageAreaRef.current;
      if (area) area.scrollTop = area.scrollHeight;
    }
    lastRenderedMessageId.current = latestMessageId;
  }, [latestMessageId, activeId]);

  const loadOlderMessages = async () => {
    const channelId = activeId;
    const oldest = messages[0];
    if (!channelId || !oldest || loadingOlder || !hasMoreMessages) return;
    setLoadingOlder(true);
    try {
      const data = await api<{ messages: Message[]; profiles: Profile[]; reactions: Reaction[]; pinnedMessageIds: string[]; hasMore: boolean }>(
        'GET', 'resource=messages&channelId=' + encodeURIComponent(channelId) + '&before=' + encodeURIComponent(oldest.created_at) + '&beforeId=' + encodeURIComponent(oldest.id),
      );
      if (activeIdRef.current !== channelId) return;
      setMessages((current) => [...data.messages.filter((message) => !current.some((item) => item.id === message.id)), ...current]);
      setProfiles((current) => ({ ...current, ...Object.fromEntries(data.profiles.map((profile) => [profile.user_id, profile])) }));
      setReactions((current) => [...current, ...data.reactions.filter((reaction) => !current.some((item) => item.message_id === reaction.message_id && item.user_id === reaction.user_id && item.emoji === reaction.emoji))]);
      setPinnedIds((current) => [...new Set([...current, ...data.pinnedMessageIds])]);
      setHasMoreMessages(data.hasMore);
    } catch (cause) {
      if (activeIdRef.current === channelId) setError(cause instanceof Error ? cause.message : 'Older messages could not be loaded.');
    } finally { if (activeIdRef.current === channelId) setLoadingOlder(false); }
  };

  const runAction = async (body: Record<string, unknown>) => api<{ message?: Message; channel?: Channel; ok?: boolean; reacted?: boolean }>('POST', undefined, body);

  const createChannel = async (value: { name: string; description: string; categorySlug: string }) => {
    const baseSlug = value.name.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/gu, '')
      .replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '').slice(0, 42) || 'study-room';
    const slug = 'learner-' + baseSlug.slice(0, 34) + '-' + createClientId().replace(/-/gu, '').slice(0, 6);
    setBusyChannel('create');
    setError('');
    try {
      const result = await runAction({ action: 'create-channel', ...value, slug });
      const directory = await loadDirectory();
      const createdId = result.channel?.id;
      const created = directory.channels.find((channel) => channel.id === createdId || channel.slug === slug);
      if (created) selectChannel(created.id);
      else if (createdId) selectChannel(createdId);
      setShowCreateChannel(false);
      setShowDiscover(false);
      setMobileChannels(false);
      setNotice('Your channel is ready. You are its owner and can manage its moderators.');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Your channel could not be created.';
      setError(message);
      throw cause;
    } finally {
      setBusyChannel('');
    }
  };

  const joinChannel = async (channel: Channel) => {
    setBusyChannel(channel.id); setError('');
    try {
      await runAction({ action: 'join', channelId: channel.id });
      await loadDirectory();
      selectChannel(channel.id); setShowDiscover(false); setMobileChannels(false);
      setNotice(channel.slug === 'global-chat' ? 'You are in Global Chat. Everyone on Nerdlyy can join the conversation.' : 'Joined #' + channel.slug + '.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not join channel.'); }
    finally { setBusyChannel(''); }
  };

  const archiveChannel = async (channel: Channel) => {
    if (!isAdmin && !memberships.some((item) => item.channel_id === channel.id && item.role === 'owner')) {
      setError('Only the channel owner can archive this space.');
      return;
    }
    if (!window.confirm('Archive #' + channel.slug + '? Members will no longer be able to open or post in this channel.')) return;
    setBusyChannel(channel.id);
    setError('');
    try {
      await runAction({ action: 'archive-channel', channelId: channel.id });
      const directory = await loadDirectory();
      const nextChannel = directory.channels.find((item) =>
        directory.memberships.some((membership) => membership.channel_id === item.id)
      );
      selectChannel(nextChannel?.id ?? '');
      setMessages([]);
      setShowMembers(false);
      setNotice('Channel archived. You can create another study space now.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Channel could not be archived.');
    } finally {
      setBusyChannel('');
    }
  };

  const leaveChannel = async (channel: Channel) => {
    if (channel.slug === 'global-chat') {
      setNotice('Global Chat is the shared community room and cannot be left.');
      return;
    }
    setBusyChannel(channel.id);
    try {
      await runAction({ action: 'leave', channelId: channel.id });
      const directory = await loadDirectory();
      // Select from the FRESH membership list: the render-closure joinedChannels
      // still contained the channel just left.
      const freshJoined = directory.channels
        .filter((item) => directory.memberships.some((membership) => membership.channel_id === item.id))
        .sort((a, b) => Number(b.slug === 'global-chat') - Number(a.slug === 'global-chat'));
      selectChannel(freshJoined.find((item) => item.id !== channel.id)?.id ?? '');
      setMessages([]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not leave channel.'); }
    finally { setBusyChannel(''); }
  };

  const sendMessage = async () => {
    const content = draft.trim();
    if (!content || !activeChannel || sending) return;
    setSending(true); setError(''); setNotice('');
    try {
      const nonce = pendingContent.current === content && pendingNonce.current
        ? pendingNonce.current
        : createClientId();
      if (!editing) { pendingNonce.current = nonce; pendingContent.current = content; }
      const mentionNames = [...new Set([...content.matchAll(/@([a-z0-9_]{3,24})/giu)].map((match) => match[1].toLowerCase()))];
      let mentionIds: string[] = [];
      if (!editing && mentionNames.length) {
        const memberData = await api<{ profiles: Profile[] }>('GET', 'resource=members&channelId=' + encodeURIComponent(activeId));
        mentionIds = memberData.profiles.filter((profile) => profile.community_username && mentionNames.includes(profile.community_username.toLowerCase())).map((profile) => profile.user_id);
      }
      const payload = editing
        ? { action: 'edit', channelId: activeId, messageId: editing.id, content }
        : { action: 'send', channelId: activeId, clientNonce: nonce, parentMessageId: replyTo?.id ?? null, mentions: mentionIds, content };
      const data = await runAction(payload);
      if (data.message) {
        setMessages((current) => editing
          ? current.map((item) => item.id === data.message!.id ? data.message! : item)
          : [...current.filter((item) => item.id !== data.message!.id), data.message!]);
      }
      pendingNonce.current = null; pendingContent.current = null;
      setDraft(''); setReplyTo(null); setEditing(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Message was not sent.');
      // Keep the rejected text in the local composer so the sender can correct it.
    } finally { setSending(false); }
  };

  const setTypingState = () => {
    const channel = realtimeRef.current[0];
    if (!channel) return;
    const now = Date.now();
    // Typing presence is a state signal, not a keystroke stream. Send at most
    // once every 800 ms while refreshing the expiry on each local keystroke.
    if (now - typingLastBroadcastAt.current >= 800) {
      typingLastBroadcastAt.current = now;
      void channel.send({ type: 'broadcast', event: 'typing', payload: { userId, isTyping: true } });
    }
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      typingLastBroadcastAt.current = 0;
      void channel.send({ type: 'broadcast', event: 'typing', payload: { userId, isTyping: false } });
    }, 1600);
  };

  const react = async (message: Message, emoji: string) => {
    const channelId = activeId;
    try {
      const result = await runAction({ action: 'react', channelId, messageId: message.id, emoji });
      if (activeIdRef.current !== channelId || typeof result.reacted !== 'boolean') return;
      setReactions((current) => result.reacted
        ? [...current.filter((item) => !(item.message_id === message.id && item.user_id === userId && item.emoji === emoji)), { message_id: message.id, user_id: userId, emoji }]
        : current.filter((item) => !(item.message_id === message.id && item.user_id === userId && item.emoji === emoji)));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Reaction failed.'); }
  };

  const removeMessage = async (message: Message) => {
    if (!window.confirm('Remove this message from the channel?')) return;
    try {
      await runAction({ action: 'delete', channelId: activeId, messageId: message.id });
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, content: '[Message removed]', deleted_at: new Date().toISOString() } : item));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not remove message.'); }
  };

  const pinMessage = async (message: Message) => {
    const pinnedNow = pinnedIds.includes(message.id);
    try {
      await runAction({ action: pinnedNow ? 'unpin' : 'pin', channelId: activeId, messageId: message.id });
      setPinnedIds((current) => pinnedNow ? current.filter((id) => id !== message.id) : [...current, message.id]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update pinned message.'); }
  };

  const reportMessage = async (message: Message) => {
    try {
      await runAction({ action: 'report', messageId: message.id, reason: 'abuse' });
      setNotice('Report submitted to the Nerdlyy moderation team.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not submit report.'); }
  };

  const blockUser = async (targetUserId: string) => {
    if (!window.confirm('Block this learner? Their messages will be hidden from you in Connect.')) return;
    try {
      await runAction({ action: 'block', targetUserId });
      setMessages((current) => current.filter((message) => message.user_id !== targetUserId));
      setNotice('Learner blocked. You can manage blocks in your community settings.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not block learner.'); }
  };

  const openNotifications = async () => {
    setShowNotifications((current) => !current);
    if (showNotifications) return;
    try {
      const data = await api<{ notifications: NotificationItem[] }>('GET', 'resource=notifications');
      setNotificationItems(data.notifications);
      setNotifications(data.notifications.filter((item) => !item.read_at).length);
      await runAction({ action: 'mark-notifications-read' });
      setNotificationItems((current) => current.map((item) => ({ ...item, read_at: item.read_at ?? new Date().toISOString() })));
      setNotifications(0);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Notifications could not be loaded.'); }
  };

  const searchMessages = async () => {
    const channelId = activeId;
    const query = messageSearch.trim();
    const requestId = ++searchRequestRef.current;
    if (query.length < 3) {
      setSearchResults(null);
      setError('Enter at least 3 characters to search messages.');
      return;
    }
    try {
      const data = await api<{ messages: Message[]; profiles?: Profile[] }>('GET', 'resource=search&q=' + encodeURIComponent(query) + '&channelId=' + encodeURIComponent(channelId));
      if (activeIdRef.current === channelId && searchRequestRef.current === requestId) {
        setSearchResults(data.messages);
        if (data.profiles) setProfiles((current) => ({ ...current, ...Object.fromEntries(data.profiles!.map((profile) => [profile.user_id, profile])) }));
      }
    } catch (cause) {
      if (activeIdRef.current === channelId && searchRequestRef.current === requestId) setError(cause instanceof Error ? cause.message : 'Search failed.');
    }
  };

  const messagesToShow = searchResults ?? messages;
  const pinned = messages.find((message) => pinnedIds.includes(message.id));
  const isChannelOwner = memberships.some((item) => item.channel_id === activeId && item.role === 'owner');
  const canModerate = isAdmin || isChannelOwner || memberships.some((item) => item.channel_id === activeId && item.role === 'moderator');
  const grouped = useMemo(() => {
    const roots: Message[] = [];
    const repliesByParent = new Map<string, Message[]>();
    const visibleIds = new Set(messagesToShow.map((message) => message.id));
    for (const message of messagesToShow) {
      if (!message.parent_message_id || !visibleIds.has(message.parent_message_id)) roots.push(message);
      else {
        const replies = repliesByParent.get(message.parent_message_id) ?? [];
        replies.push(message);
        repliesByParent.set(message.parent_message_id, replies);
      }
    }
    return roots.map((message) => ({ message, replies: repliesByParent.get(message.id) ?? [] }));
  }, [messagesToShow]);
  const reactionsByMessage = useMemo(() => {
    const groupedReactions = new Map<string, Reaction[]>();
    for (const reaction of reactions) {
      const items = groupedReactions.get(reaction.message_id) ?? [];
      items.push(reaction);
      groupedReactions.set(reaction.message_id, items);
    }
    return groupedReactions;
  }, [reactions]);

  return (
    <section className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}><span className={styles.liveDot} /> NERDLYY CONNECT · LEARN TOGETHER</span>
          <h1>Find your people. <span>Build ideas together.</span></h1>
          <p>Join subject rooms, trade explanations, share projects and build a study circle with learners who are curious about the same things.</p>
          <div className={styles.heroCtas}>
            <Button variant="primary" onClick={() => setShowCreateChannel(true)} icon={<Plus size={16} />}> Create a channel</Button>
            <Button variant="secondary" onClick={() => setShowDiscover(true)} icon={<Search size={16} />}> Explore communities</Button>
          </div>
        </div>
        <div className={styles.heroStats}>
          <div><strong>{channels.reduce((sum, item) => sum + item.member_count, 0).toLocaleString()}</strong><span>Community memberships</span></div>
          <div><strong>{onlineCount}</strong><span>Online in this room</span></div>
        </div>
      </header>

      {error && <div className={styles.alert} role="alert"><ShieldAlert size={17} /> <span>{error}</span><IconButton label="Dismiss" variant="ghost" icon={<X size={15} />} onClick={() => setError('')} /></div>}
      {notice && <div className={styles.notice} role="status"><Check size={16} /> <span>{notice}</span><IconButton label="Dismiss" variant="ghost" icon={<X size={15} />} onClick={() => setNotice('')} /></div>}

      <section className={styles.workspace} aria-label="Nerdlyy Connect">
        <aside className={styles.sidebar + (mobileChannels ? ' ' + styles.sidebarMobileOpen : '')}>
          <div className={styles.sidebarTop}>
            <div><span className={styles.sideEyebrow}>YOUR SPACE</span><h2>Channels</h2></div>
            <div className={styles.sidebarTopActions}>
              <IconButton label="Create a channel" tooltip="Create a channel" variant="secondary" icon={<Plus size={18} />} onClick={() => setShowCreateChannel(true)} />
              <IconButton label="Explore channels" tooltip="Explore channels" variant="secondary" icon={<Search size={16} />} onClick={() => setShowDiscover(true)} />
              {mobileChannels && <IconButton label="Close channels" variant="ghost" className={styles.mobileSidebarClose} icon={<X size={17} />} onClick={() => setMobileChannels(false)} />}
            </div>
          </div>
          <div className={styles.sideSearch}>
            <Search size={15} />
            <input aria-label="Search channels" placeholder="Find a channel" value={search} onChange={(event) => { setSearch(event.target.value); setSearchResults(null); }} />
          </div>
          <div className={styles.channelList}>
            {loading ? <div className={styles.loading}><LoaderCircle className={styles.spin} /> Loading channels…</div> : (
              <>
                <span className={styles.listLabel}>YOUR COMMUNITIES</span>
                {joinedChannelGroups.map(([category, groupChannels]) => {
                  const matching = groupChannels.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));
                  if (matching.length === 0) return null;
                  return <div className={styles.channelCategory} key={category}>
                    <span className={styles.categoryLabel}>{categoryNames[category] ?? 'Community'}</span>
                    {matching.map((channel) => {
                      const role = memberships.find((item) => item.channel_id === channel.id)?.role;
                      return <button key={channel.id} className={styles.channelButton + (activeId === channel.id ? ' ' + styles.channelActive : '')}
                        onClick={() => { selectChannel(channel.id); setMobileChannels(false); }}>
                        {channel.slug === 'global-chat' ? <Globe size={16} /> : <Hash size={16} />}<span>{channel.name}</span>
                        {role && role !== 'member' && <small className={styles.channelRoleLabel}>{role}</small>}
                        {unread[channel.id] > 0 && <b className={styles.unread}>{unread[channel.id] > 99 ? '99+' : unread[channel.id]}</b>}
                      </button>;
                    })}
                  </div>;
                })}
                {joinedChannels.length === 0 && <p className={styles.emptySide}>Join a channel to start connecting.</p>}
                {joinedChannels.length > 0 && joinedChannels.every((item) => !item.name.toLowerCase().includes(search.toLowerCase())) && <p className={styles.emptySide}>No joined channels match that search.</p>}
              </>
            )}
          </div>
          <div className={styles.sidebarBottom}>
            <Button variant="ghost" className={styles.sideUtility} onClick={() => setShowProfile(true)} icon={<UserRound size={15} />}> Edit community profile</Button>
            <div className={styles.onlineSummary}><span className={styles.onlineDot} /><strong>{onlineCount} online</strong><span>in this channel</span></div>
            <Button variant="ghost" className={styles.sideUtility} onClick={() => setShowMembers((value) => !value)} disabled={!canViewMembers} icon={<Users size={15} />}> Members <ChevronDown size={14} /></Button>
          </div>
        </aside>

        <section className={styles.chatPanel}>
          <div className={styles.channelHeader}>
            <IconButton label="Show channels" variant="secondary" icon={<Hash size={18} />} onClick={() => setMobileChannels((value) => !value)} />
            <div className={styles.channelIdentity}>
              <span className={styles.channelIcon}>{activeChannel?.slug === 'global-chat' ? <Globe size={19} /> : <Hash size={19} />}</span>
              <div><h2>{activeChannel?.name ?? 'Welcome to Connect'}</h2><p>{activeChannel?.description ?? 'Choose a channel to join the conversation.'}</p></div>
            </div>
            <div className={styles.channelActions}>
              {activeChannel && <span className={styles.memberCount}><Users size={15} /> {activeChannel.member_count.toLocaleString()} members</span>}
              <Button variant="ghost" className={styles.iconButton} onClick={() => void openNotifications()} aria-label="Notifications" title="Notifications"><Bell size={16} />{notifications > 0 && <b className={styles.headerBadge}>{notifications > 9 ? '9+' : notifications}</b>}</Button>
              <IconButton label="Channel members" variant="secondary" icon={<Users size={17} />} isDisabled={!canViewMembers} onClick={() => setShowMembers((value) => !value)} />
              {activeChannel && (isChannelOwner || isAdmin) && activeChannel.slug !== 'global-chat' && <IconButton label="Archive channel" tooltip="Archive channel" variant="secondary" icon={<Archive size={16} />} isDisabled={busyChannel === activeChannel.id} onClick={() => void archiveChannel(activeChannel)} />}
              {activeChannel && joinedIds.has(activeId) && activeChannel.slug !== 'global-chat' && !isChannelOwner && <IconButton label="Leave channel" tooltip="Leave channel" variant="secondary" icon={<LogOut size={16} />} isDisabled={busyChannel === activeChannel.id} onClick={() => void leaveChannel(activeChannel)} />}
            </div>
          </div>

          {activeChannel?.is_announcement && <div className={styles.announcementBanner}><Pin size={15} /> Official community announcements. Only authorized moderators can post here.</div>}
          {pinned && <Button variant="ghost" className={styles.pinnedBanner} onClick={() => document.getElementById('message-' + pinned.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })} icon={<Pin size={14} />}> Pinned: {pinned.content.slice(0, 100)}</Button>}

          {showMembers && canViewMembers && activeChannel && activeId && (
            <MembersPanel channelId={activeId} onlineCount={onlineCount} memberCount={activeChannel.member_count} canManage={isAdmin || isChannelOwner}
              onToggleModerator={async (memberId, enabled) => {
                await runAction({ action: isAdmin ? 'admin-assign-moderator' : 'owner-assign-moderator', channelId: activeId, targetUserId: memberId, enabled });
                setNotice(enabled ? 'Channel moderator permissions granted.' : 'Moderator permissions removed.');
              }}
              onClose={() => setShowMembers(false)} onOpenProfile={(memberId) => setViewingProfileId(memberId)} />
          )}

          <div className={styles.messageSearchBar}>
            <Search size={15} />
            <input aria-label="Search messages in this channel" placeholder="Search this conversation" value={messageSearch} onChange={(event) => { searchRequestRef.current += 1; setMessageSearch(event.target.value); setSearchResults(null); }} onKeyDown={(event) => { if (event.key === 'Enter') void searchMessages(); if (event.key === 'Escape') { setSearchResults(null); setMessageSearch(''); } }} />
            {messageSearch && <IconButton label="Clear message search" variant="ghost" icon={<X size={14} />} onClick={() => { setMessageSearch(''); setSearchResults(null); }} />}
            <IconButton label="Search messages" variant="secondary" icon={<Search size={15} />} onClick={() => void searchMessages()} />
          </div>
          <div className={styles.messageArea} ref={messageAreaRef} onScroll={(event) => {
            const area = event.currentTarget;
            isNearMessageBottom.current = area.scrollHeight - area.scrollTop - area.clientHeight < 120;
          }}>
            {!activeChannel ? (
              <div className={styles.emptyConversation}><MessageCircle size={36} /><h3>Find your people</h3><p>Join a public channel to start learning with the community.</p><button onClick={() => setShowDiscover(true)}>Discover channels</button></div>
            ) : messagesLoading ? (
              <div className={styles.loadingCenter}><LoaderCircle className={styles.spin} /> Loading conversation…</div>
            ) : grouped.length === 0 ? (
              <div className={styles.emptyConversation}><div className={styles.emptyOrb}><MessageCircle size={28} /></div><h3>Start the conversation</h3><p>{activeChannel.slug === 'global-chat' ? 'This is the shared Nerdlyy conversation. Say hello, ask a question or share something you have learned.' : 'This is the beginning of #' + activeChannel.slug + '. Share a question, an idea or something you have learned.'}</p></div>
            ) : (
              <>
              {hasMoreMessages && <Button variant="secondary" className={styles.loadOlder} onClick={() => void loadOlderMessages()} disabled={loadingOlder}>{loadingOlder ? 'Loading older messages…' : 'Load older messages'}</Button>}
              {grouped.map(({ message, replies }) => (
                <article className={styles.messageGroup} id={'message-' + message.id} key={message.id}>
                  <MessageRow message={message} profile={messageProfiles[message.user_id]} currentUserId={userId} onOpenProfile={() => setViewingProfileId(message.user_id)}
                    reactions={reactionsByMessage.get(message.id) ?? []} onReact={react}
                    onReply={() => { setReplyTo(message); setEditing(null); }} onEdit={() => { setEditing(message); setReplyTo(null); setDraft(message.content); }}
                    onDelete={removeMessage} onReport={reportMessage} onBlock={blockUser} onPin={pinMessage} canModerate={canModerate} pinned={pinnedIds.includes(message.id)} />
                  {replies.map((reply) => (
                    <div className={styles.replyWrap} key={reply.id}>
                      <MessageRow message={reply} profile={messageProfiles[reply.user_id]} currentUserId={userId} onOpenProfile={() => setViewingProfileId(reply.user_id)}
                        reactions={reactionsByMessage.get(reply.id) ?? []} onReact={react}
                        onReply={() => { setReplyTo(reply); setEditing(null); }} onEdit={() => { setEditing(reply); setReplyTo(null); setDraft(reply.content); }}
                        onDelete={removeMessage} onReport={reportMessage} onBlock={blockUser} onPin={pinMessage} canModerate={canModerate} pinned={pinnedIds.includes(reply.id)} />
                    </div>
                  ))}
                </article>
              ))}
              </>
            )}
            {typing.length > 0 && <div className={styles.typingIndicator}><span /><span /><span /> Someone is typing…</div>}
          </div>

          {searchResults && <div className={styles.searchNotice}>Showing {searchResults.length} search result(s). <button onClick={() => { setSearchResults(null); setMessageSearch(''); }}>Clear search</button></div>}
          {activeChannel && joinedIds.has(activeId) ? (
            <div className={styles.composerWrap}>
              {replyTo && <div className={styles.replyContext}><span>Replying to {profiles[replyTo.user_id]?.display_name || 'learner'}</span><p>{replyTo.content.slice(0, 120)}</p><button onClick={() => setReplyTo(null)} aria-label="Cancel reply"><X size={14} /></button></div>}
              {editing && <div className={styles.replyContext}><span>Editing your message</span><button onClick={() => { setEditing(null); setDraft(''); }} aria-label="Cancel edit"><X size={14} /></button></div>}
              <div className={styles.composer}>
                <button className={styles.composerTool} title="Attachments are held until scanning is configured" aria-label="Attachments unavailable" disabled><Plus size={19} /></button>
                <textarea value={draft} onChange={(event) => { setDraft(event.target.value); setTypingState(); }}
                  onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }}
                  placeholder={activeChannel.is_read_only ? 'Only moderators can post in this channel.' : activeChannel.slug === 'global-chat' ? 'Message everyone on Nerdlyy…' : 'Share an idea or ask a question…'}
                  aria-label="Write a community message" maxLength={4000} rows={1}
                  disabled={activeChannel.is_read_only && !canModerate} />
                <span className={styles.charCount}>{draft.length}/4000</span>
                <IconButton className={styles.sendButton} label="Send message" variant="primary" icon={sending ? <LoaderCircle className={styles.spin} size={18} /> : <Send size={18} />} isDisabled={!draft.trim() || sending} onClick={() => void sendMessage()} />
              </div>
              <div className={styles.composerFoot}><span>Enter to send · Shift + Enter for a new line · Type @username to mention a member</span><span>Be curious. Be kind.</span></div>
            </div>
          ) : activeChannel ? (
            <div className={styles.joinPrompt}><span>Join #{activeChannel.slug} to participate in this discussion.</span><Button variant="primary" onClick={() => void joinChannel(activeChannel)} disabled={busyChannel === activeChannel.id}>{busyChannel === activeChannel.id ? 'Joining…' : 'Join channel'}</Button></div>
          ) : null}
        </section>

        <aside className={styles.rightPanel}>
          <div className={styles.rightHeading}><span className={styles.sideEyebrow}>COMMUNITY PULSE</span><Button variant="ghost" className={styles.notificationButton} onClick={() => void openNotifications()} aria-label="Notifications"><Bell size={17} />{notifications > 0 && <b>{notifications > 9 ? '9+' : notifications}</b>}</Button></div>
          <div className={styles.pulseCard}><div className={styles.pulseIcon}><Users size={18} /></div><strong>{onlineCount}</strong><span>learners online here</span><Button variant="secondary" className={styles.profileEdit} onClick={() => setShowProfile(true)}>Edit community profile</Button></div>
          <div className={styles.rightSection}><h3>Popular channels</h3>{channels.slice(0, 5).map((channel) => <button key={channel.id} className={styles.popularChannel} onClick={() => joinedIds.has(channel.id) ? selectChannel(channel.id) : void joinChannel(channel)}><Hash size={14} /><span>{channel.name}</span><small>{channel.member_count}</small></button>)}</div>
          <div className={styles.guidelines}><ShieldAlert size={17} /><strong>Community guidelines</strong><p>Keep discussions respectful, constructive and focused on learning. Every message is checked before publication.</p><a href="/connect/guidelines">Read guidelines</a></div>
          <div className={styles.rightFooter}>Nerdlyy Connect · Learn together</div>
        </aside>
      </section>

      {showNotifications && <div className={styles.notificationPanel}><header><strong>Notifications</strong><button onClick={() => setShowNotifications(false)} aria-label="Close notifications"><X size={15} /></button></header>{notificationItems.map((item) => <button key={item.id} onClick={() => { if (item.channel_id) selectChannel(item.channel_id); setShowNotifications(false); }}><strong>{item.title}</strong><span>{item.body}</span><small>{formatTime(item.created_at)}</small></button>)}{notificationItems.length === 0 && <p>No notifications yet.</p>}</div>}
      {viewingProfileId && activeId && <LearnerProfilePopup userId={viewingProfileId} channelId={activeId} onClose={() => setViewingProfileId(null)} />}
      {showCreateChannel && <CreateChannelModal busy={busyChannel === 'create'} onCreate={createChannel} onClose={() => setShowCreateChannel(false)} />}
      {showDiscover && <DiscoverModal channels={availableChannels} busyChannel={busyChannel} onJoin={joinChannel} onClose={() => setShowDiscover(false)} />}
      {showProfile && <ProfileModal profile={myProfile} onClose={() => setShowProfile(false)} onSave={async (value) => {
        await runAction({ action: 'profile-update', ...value });
        const data = await api<{ profile: Profile | null }>('GET', 'resource=my-profile');
        setMyProfile(data.profile);
        if (data.profile) setProfiles((current) => ({ ...current, [userId]: data.profile! }));
        setNotice('Your moderated community profile has been updated.');
        setShowProfile(false);
      }} />}
      <div className={styles.mobileBottom}><button onClick={() => setMobileChannels(true)}><Hash size={17} /> Channels</button><button onClick={() => setShowDiscover(true)}><Search size={17} /> Discover</button><button onClick={() => setShowMembers((value) => !value)} disabled={!canViewMembers}><Users size={17} /> Members</button><button onClick={() => void openNotifications()}><Bell size={17} /> Alerts{notifications > 0 ? ' (' + notifications + ')' : ''}</button></div>
    </section>
  );
}

function MessageRow({
  message, profile, currentUserId, onOpenProfile, reactions, onReact, onReply, onEdit, onDelete, onReport, onBlock, onPin, canModerate, pinned,
}: {
  message: Message; profile?: Profile; currentUserId: string; onOpenProfile: () => void; reactions: Reaction[];
  onReact: (message: Message, emoji: string) => void; onReply: () => void; onEdit: () => void;
  onDelete: (message: Message) => void; onReport: (message: Message) => void; onBlock: (userId: string) => void;
  onPin: (message: Message) => void; canModerate: boolean; pinned: boolean;
}) {
  const own = message.user_id === currentUserId;
  const deleted = Boolean(message.deleted_at);
  const groups = EMOJIS.map((emoji) => ({ emoji, count: reactions.filter((item) => item.emoji === emoji).length, mine: reactions.some((item) => item.emoji === emoji && item.user_id === currentUserId) })).filter((item) => item.count > 0);
  return (
    <div className={styles.messageRow}>
      <button className={styles.profileTrigger} onClick={onOpenProfile} aria-label={'View ' + (profile?.display_name || 'learner') + ' profile'} title="View learner profile"><LearnerAvatar className={styles.messageAvatar} name={profile?.display_name || 'Nerdlyy learner'} src={profile?.avatar_url} size={36} /></button>
      <div className={styles.messageBody}>
        <div className={styles.messageMeta}><button className={styles.profileNameButton} onClick={onOpenProfile}>{profile?.display_name || 'Nerdlyy learner'}</button>{profile?.community_username && <span className={styles.username}>@{profile.community_username}</span>}<time dateTime={message.created_at}>{formatTime(message.created_at)}</time>{message.edited_at && <small>edited</small>}{pinned && <Pin size={12} />}</div>
        <p className={deleted ? styles.deletedMessage : styles.messageText}>{message.content}</p>
        {!deleted && <div className={styles.messageActions}>
          <Button variant="ghost" onClick={onReply} title="Reply" icon={<MessageCircle size={13} />}> Reply</Button>
          <details className={styles.emojiMenu}><summary aria-label="Add reaction" title="Add reaction"><Smile size={14} /></summary><div>{EMOJIS.map((emoji) => <button key={emoji} onClick={() => onReact(message,emoji)}>{emoji}</button>)}</div></details>
          <div className={styles.reactionGroup}>{groups.map((item) => <button key={item.emoji} className={item.mine ? styles.reactionMine : ''} onClick={() => onReact(message,item.emoji)}>{item.emoji} {item.count}</button>)}</div>
          <details className={styles.moreMenu} onClick={(event) => {
            if ((event.target as HTMLElement).closest('button')) event.currentTarget.open = false;
          }}>
            <summary aria-label="More message actions" aria-haspopup="menu" title="More actions"><MoreHorizontal size={16} /></summary>
            <div role="menu" aria-label="Message actions">
              {own && <button type="button" role="menuitem" onClick={onEdit}>Edit message</button>}
              {own && <button type="button" role="menuitem" onClick={() => onDelete(message)}>Delete message</button>}
              {!own && <button type="button" role="menuitem" onClick={() => onReport(message)}>Report message</button>}
              {!own && <button type="button" role="menuitem" onClick={() => onBlock(message.user_id)}>Block learner</button>}
              {canModerate && <button type="button" role="menuitem" onClick={() => onPin(message)}>{pinned ? 'Unpin message' : 'Pin message'}</button>}
            </div>
          </details>
        </div>}
      </div>
    </div>
  );
}

function LearnerProfilePopup({ userId, channelId, onClose }: { userId: string; channelId: string; onClose: () => void }) {
  const dialogRef = useFocusTrap<HTMLElement>(true);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [memberSince, setMemberSince] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void api<{ profile: PublicProfile; memberSince: string | null }>(
      'GET', 'resource=profile-card&channelId=' + encodeURIComponent(channelId) + '&userId=' + encodeURIComponent(userId),
    ).then((data) => {
      if (!active) return;
      setProfile(data.profile);
      setMemberSince(data.memberSince);
    }).catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Profile is unavailable.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [channelId, userId]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const joinedLabel = memberSince && Number.isFinite(Date.parse(memberSince))
    ? new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(memberSince))
    : null;

  return <div className={styles.profilePopupBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className={styles.learnerProfilePopup} role="dialog" aria-modal="true" aria-label="Learner profile">
      <div className={styles.profilePopupTopline}><span>Nerdlyy COMMUNITY</span><IconButton label="Close profile" variant="ghost" className={styles.profilePopupClose} icon={<X size={16} />} onClick={onClose} /></div>
      {loading ? <div className={styles.profilePopupLoading}><LoaderCircle className={styles.spin} size={18} /> Loading profile…</div> : error ? <p className={styles.profilePopupError}>{error}</p> : profile ? <div className={styles.profilePopupContent}>
        <div className={styles.profilePopupIdentity}>
          <div className={styles.profilePopupAvatarRing}><LearnerAvatar className={styles.profilePopupAvatar} name={profile.display_name || 'Nerdlyy learner'} src={profile.avatar_url} size={64} /></div>
          <div className={styles.profilePopupName}><h3>{profile.display_name || 'Nerdlyy learner'}</h3>{profile.community_username && <span>@{profile.community_username}</span>}</div>
        </div>
        {joinedLabel && <div className={styles.profilePopupMeta}><span className={styles.profilePopupMetaIcon}><CalendarDays size={15} /></span><span className={styles.profilePopupMetaText}>Member since<strong>{joinedLabel}</strong></span></div>}
        {profile.community_bio?.trim() && <div className={styles.profilePopupSection}><span className={styles.profilePopupSectionLabel}>ABOUT</span><p>{profile.community_bio.trim()}</p></div>}
        {profile.community_interests?.length > 0 && <div className={styles.profilePopupSection}><span className={styles.profilePopupSectionLabel}>LEARNING INTERESTS</span><div className={styles.profileInterestList}>{profile.community_interests.map((interest) => <span key={interest}>{interest}</span>)}</div></div>}
      </div> : <p className={styles.profilePopupError}>Profile is unavailable.</p>}
    </section>
  </div>;
}

function ProfileModal({ profile, onClose, onSave }: {
  profile: Profile | null; onClose: () => void;
  onSave: (value: { displayName: string; username: string; bio: string; interests: string[] }) => Promise<void>;
}) {
  const dialogRef = useFocusTrap<HTMLElement>(true);
  const [displayName, setDisplayName] = useState(profile?.display_name === 'Learner' ? '' : profile?.display_name ?? '');
  const [username, setUsername] = useState(profile?.community_username ?? '');
  const [bio, setBio] = useState(profile?.community_bio ?? '');
  const [interests, setInterests] = useState((profile?.community_interests ?? []).join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError('');
    try { await onSave({ displayName: displayName.trim(), username: username.trim(), bio: bio.trim(), interests: interests.split(',').map((item) => item.trim()).filter(Boolean).slice(0,12) }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Profile could not be saved.'); }
    finally { setSaving(false); }
  };
  return <div className={styles.modalBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialogRef} className={styles.discoverModal} role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <header><div><span className={styles.sideEyebrow}>YOUR COMMUNITY IDENTITY</span><h2 id="profile-title">Edit community profile</h2><p>Your display name and bio are checked before they appear to others.</p></div><IconButton label="Close" variant="ghost" icon={<X size={18} />} onClick={onClose} /></header>
      {error && <div className={styles.alert} role="alert">{error}</div>}
      <form className={styles.profileForm} onSubmit={submit}>
        <label>Display name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} required minLength={1} maxLength={80} /></label>
        <label>Username<input value={username} onChange={(event) => setUsername(event.target.value.toLowerCase())} required minLength={3} maxLength={24} pattern="[a-z0-9_]{3,24}" placeholder="your_username" /><small>3–24 letters, numbers or underscores.</small></label>
        <label>Short bio<textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={240} rows={3} /></label>
        <label>Learning interests<input value={interests} onChange={(event) => setInterests(event.target.value)} placeholder="Physics, Python, Algebra" /></label>
        <Button variant="primary" className={styles.profileSave} type="submit" disabled={saving}>{saving ? 'Checking profile…' : 'Save community profile'}</Button>
      </form>
    </section>
  </div>;
}

function CreateChannelModal({ busy, onCreate, onClose }: {
  busy: boolean;
  onCreate: (value: { name: string; description: string; categorySlug: string }) => Promise<void>;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLElement>(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState('community');
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    try {
      await onCreate({ name: name.trim(), description: description.trim(), categorySlug });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your channel could not be created.');
    }
  };
  return (
    <div className={styles.modalBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <section ref={dialogRef} className={styles.discoverModal + ' ' + styles.createModal} role="dialog" aria-modal="true" aria-labelledby="create-channel-title">
        <header>
          <div><span className={styles.sideEyebrow}>START A STUDY SPACE</span><h2 id="create-channel-title">Create a channel</h2><p>Give your community a place to ask, build and learn together.</p></div>
          <button className={styles.iconButton} onClick={onClose} aria-label="Close" disabled={busy}><X size={18} /></button>
        </header>
        {error && <div className={styles.modalError} role="alert">{error}</div>}
        <form className={styles.createForm} onSubmit={submit}>
          <label>Channel name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Physics problem solving" minLength={2} maxLength={60} required autoFocus /></label>
          <label>Category<select value={categorySlug} onChange={(event) => setCategorySlug(event.target.value)}>
            {Object.entries(categoryNames).map(([slug, label]) => <option key={slug} value={slug}>{label}</option>)}
          </select></label>
          <label>What is this channel for?<textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the questions, projects or study sessions that belong here…" rows={3} maxLength={300} /></label>
          <p className={styles.createHint}>Your channel will be public and discoverable. You will become its owner and can appoint moderators.</p>
          <div className={styles.createActions}><button type="button" className={styles.secondaryCta} onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className={styles.primaryCta} disabled={busy || name.trim().length < 2}>{busy ? <><LoaderCircle className={styles.spin} size={16} /> Creating…</> : <><Plus size={16} /> Create channel</>}</button></div>
        </form>
      </section>
    </div>
  );
}

function DiscoverModal({ channels, busyChannel, onJoin, onClose }: {
  channels: Channel[]; busyChannel: string; onJoin: (channel: Channel) => void; onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLElement>(true);
  const [query, setQuery] = useState('');
  const filtered = channels.filter((channel) => (channel.name + ' ' + channel.description).toLowerCase().includes(query.toLowerCase()));
  const groups = [...new Set(filtered.map((channel) => channel.category_slug ?? 'community'))];
  return (
    <div className={styles.modalBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} className={styles.discoverModal} role="dialog" aria-modal="true" aria-labelledby="discover-title">
        <header><div><span className={styles.sideEyebrow}>FIND YOUR COMMUNITY</span><h2 id="discover-title">Discover channels</h2><p>Join a space that matches what you're learning.</p></div><button className={styles.iconButton} onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        <div className={styles.modalSearch}><Search size={17} /><input autoFocus placeholder="Search topics and channels" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        <div className={styles.discoverList}>
          {groups.map((group) => <div key={group}><span className={styles.listLabel}>{categoryNames[group] ?? 'Community'}</span>{filtered.filter((channel) => (channel.category_slug ?? 'community') === group).map((channel) => <article className={styles.discoverCard} key={channel.id}><span className={styles.discoverIcon}><Hash size={18} /></span><div><strong>{channel.name}</strong><p>{channel.description}</p><small>{channel.member_count.toLocaleString()} members</small></div><button onClick={() => onJoin(channel)} disabled={busyChannel === channel.id}>{busyChannel === channel.id ? 'Joining…' : 'Join'}</button></article>)}</div>)}
          {filtered.length === 0 && <p className={styles.emptySide}>No matching channels found.</p>}
        </div>
      </section>
    </div>
  );
}

function MembersPanel({ channelId, onlineCount, memberCount, canManage, onToggleModerator, onClose, onOpenProfile }: {
  channelId: string; onlineCount: number; memberCount: number; canManage: boolean;
  onToggleModerator: (userId: string, enabled: boolean) => Promise<void>;
  onClose: () => void; onOpenProfile: (userId: string) => void;
}) {
  const [members, setMembers] = useState<Profile[]>([]);
  const [busyMember, setBusyMember] = useState('');
  const [loadError, setLoadError] = useState('');
  const reload = () => api<{ profiles: Profile[]; members: Array<{ user_id: string; role: string }> }>(
    'GET', 'resource=members&channelId=' + encodeURIComponent(channelId)
  ).then((data) => {
    const roles = new Map(data.members.map((member) => [member.user_id, member.role]));
    setMembers(data.profiles.map((profile) => ({ ...profile, role: roles.get(profile.user_id) ?? 'member' })));
    setLoadError('');
  }).catch((cause) => setLoadError(cause instanceof Error ? cause.message : 'Member list could not be loaded.'));
  useEffect(() => {
    let active = true;
    void api<{ profiles: Profile[]; members: Array<{ user_id: string; role: string }> }>(
      'GET', 'resource=members&channelId=' + encodeURIComponent(channelId)
    ).then((data) => {
      if (!active) return;
      const roles = new Map(data.members.map((member) => [member.user_id, member.role]));
      setMembers(data.profiles.map((profile) => ({ ...profile, role: roles.get(profile.user_id) ?? 'member' })));
    }).catch((cause) => {
      if (active) setLoadError(cause instanceof Error ? cause.message : 'Member list could not be loaded.');
    });
    return () => { active = false; };
  }, [channelId]);
  const toggle = async (member: Profile) => {
    const nextEnabled = member.role !== 'moderator';
    setBusyMember(member.user_id);
    try {
      await onToggleModerator(member.user_id, nextEnabled);
      await reload();
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : 'Moderator role could not be updated.');
    } finally { setBusyMember(''); }
  };
  return <div className={styles.membersPanel}>
    <header><strong>Channel members</strong><IconButton label="Close members" variant="ghost" icon={<X size={16} />} onClick={onClose} /></header>
    <div className={styles.membersOnline}><span className={styles.onlineDot} /> {onlineCount} online · {memberCount.toLocaleString()} members</div>
    {members.map((member) => <div className={styles.memberPanelRow} key={member.user_id}>
      <button className={styles.memberProfileButton} onClick={() => onOpenProfile(member.user_id)}>
        <LearnerAvatar className={styles.memberAvatar} name={member.display_name || 'Nerdlyy learner'} src={member.avatar_url} size={24} />
        <span>{member.display_name || 'Nerdlyy learner'}</span>
      </button>
      {member.role && member.role !== 'member' && <span className={styles.memberRoleBadge}>{member.role}</span>}
      {canManage && member.role !== 'owner' && <Button variant="secondary" className={styles.memberManageButton} onClick={() => void toggle(member)} disabled={busyMember === member.user_id} title={member.role === 'moderator' ? 'Remove moderator' : 'Make moderator'}>
        {busyMember === member.user_id ? <LoaderCircle className={styles.spin} size={13} /> : member.role === 'moderator' ? 'Remove mod' : 'Make mod'}
      </Button>}
    </div>)}
    {loadError && <p className={styles.memberError} role="alert">{loadError}</p>}
    {members.length === 0 && !loadError && <p className={styles.emptySide}>No member list available yet.</p>}
  </div>;
}
