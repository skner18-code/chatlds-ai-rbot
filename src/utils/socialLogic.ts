export type ChannelKind = 'channel' | 'group' | 'direct';

export interface SocialChannel {
  id: string;
  slug: string;
  title: string;
  kind: ChannelKind;
  description: string;
  visibility: 'public' | 'private';
  ownerId: string;
  memberCount: number;
  avatarKey: 'core' | 'ndk' | 'openssl' | 'lead';
  unreadCount: number;
  pinnedScript?: string;
}

export interface ChannelMessage {
  id: string;
  channelId: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  text: string;
  codeSnippet?: string;
  visibility: 'public' | 'private';
  starCount: number;
  starredByMe?: boolean;
  createdAtIso: string;
}

export function sanitizeHandle(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (cleaned.length >= 2) return cleaned.slice(0, 40);
  return 'dev_user';
}

export function validateMessageInput(text: string, codeSnippet?: string): {
  ok: true;
  text: string;
  codeSnippet?: string;
} | {ok: false; error: string} {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return {ok: false, error: 'Escribe un mensaje antes de publicar.'};
  }
  if (trimmed.length > 2000) {
    return {ok: false, error: 'El mensaje supera el límite de 2000 caracteres.'};
  }
  const trimmedCode = codeSnippet?.trim();
  if (trimmedCode && trimmedCode.length > 2000) {
    return {ok: false, error: 'El bloque de script supera el límite de 2000 caracteres.'};
  }
  return {
    ok: true,
    text: trimmed,
    codeSnippet: trimmedCode || undefined,
  };
}

export function validateChannelInput(input: {
  title: string;
  kind: ChannelKind;
  description: string;
}): {
  ok: true;
  title: string;
  slug: string;
  kind: ChannelKind;
  description: string;
} | {ok: false; error: string} {
  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length < 2 || title.length > 80) {
    return {ok: false, error: 'El nombre del canal debe tener entre 2 y 80 caracteres.'};
  }
  if (description.length > 300) {
    return {ok: false, error: 'La descripción no puede superar 300 caracteres.'};
  }
  const slugBase = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const slug = slugBase.length >= 2 ? slugBase : `canal-${Date.now().toString(36)}`;
  return {
    ok: true,
    title,
    slug,
    kind: input.kind,
    description,
  };
}

export function filterChannels(
  channels: SocialChannel[],
  kindFilter: ChannelKind | 'all',
  searchQuery: string
): SocialChannel[] {
  const q = searchQuery.trim().toLowerCase();
  return channels.filter((ch) => {
    if (kindFilter !== 'all' && ch.kind !== kindFilter) return false;
    if (q) {
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.slug.toLowerCase().includes(q) ||
        ch.description.toLowerCase().includes(q)
      );
    }
    return true;
  });
}

export function toggleStarOnMessages(
  messages: ChannelMessage[],
  messageId: string
): {nextMessages: ChannelMessage[]; delta: 1 | -1 | 0} {
  let delta: 1 | -1 | 0 = 0;
  const nextMessages = messages.map((msg) => {
    if (msg.id !== messageId) return msg;
    const nextStarred = !msg.starredByMe;
    delta = nextStarred ? 1 : -1;
    return {
      ...msg,
      starredByMe: nextStarred,
      starCount: Math.max(0, msg.starCount + delta),
    };
  });
  return {nextMessages, delta};
}
