import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {User} from 'firebase/auth';
import {db} from '../firebase.ts';
import {OperationType, handleFirestoreError} from '../firestoreErrors.ts';
import {
  type ChannelMessage,
  type SocialChannel,
  sanitizeHandle,
} from '../utils/socialLogic.ts';

export async function syncUserProfileToFirestore(user: User): Promise<void> {
  const uid = user.uid;
  const displayName = (user.displayName || 'Developer').trim().slice(0, 80);
  const handle = sanitizeHandle(user.email?.split('@')[0] || displayName);

  const publicPath = `users/${uid}/public/profile`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'public', 'profile'),
      {
        uid,
        displayName,
        handle,
        bio: 'TDLib Android & ChaTLDigital developer',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      {merge: true}
    );
  } catch {
    // Profile may already exist with immutable createdAt; update mutable fields
    try {
      await updateDoc(doc(db, 'users', uid, 'public', 'profile'), {
        displayName,
        handle,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, publicPath);
    }
  }

  if (user.email) {
    const privatePath = `users/${uid}/private/account`;
    try {
      await setDoc(
        doc(db, 'users', uid, 'private', 'account'),
        {
          uid,
          email: user.email.slice(0, 160),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        {merge: true}
      );
    } catch {
      try {
        await updateDoc(doc(db, 'users', uid, 'private', 'account'), {
          email: user.email.slice(0, 160),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, privatePath);
      }
    }
  }
}

export async function loadPublicChannelsFromFirestore(): Promise<SocialChannel[]> {
  const path = 'channels';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        slug: String(data.slug || d.id),
        title: String(data.title || d.id),
        kind: (data.kind as SocialChannel['kind']) || 'channel',
        description: String(data.description || ''),
        visibility: (data.visibility as 'public' | 'private') || 'public',
        ownerId: String(data.ownerId || ''),
        memberCount: Number(data.memberCount || 1),
        avatarKey: 'core',
        unreadCount: 0,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createChannelInFirestore(
  user: User,
  input: {
    id: string;
    slug: string;
    title: string;
    kind: SocialChannel['kind'];
    description: string;
  }
): Promise<void> {
  const path = `channels/${input.id}`;
  try {
    await setDoc(doc(db, 'channels', input.id), {
      slug: input.slug.slice(0, 48),
      title: input.title.slice(0, 80),
      kind: input.kind,
      description: input.description.slice(0, 300),
      visibility: 'public',
      ownerId: user.uid,
      memberCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeChannelMessages(
  channelId: string,
  onMessages: (messages: ChannelMessage[]) => void
): Unsubscribe {
  const path = `channels/${channelId}/messages`;
  const q = query(
    collection(db, 'channels', channelId, 'messages'),
    where('visibility', '==', 'public'),
    orderBy('createdAt', 'asc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ChannelMessage[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
        return {
          id: d.id,
          channelId: String(data.channelId || channelId),
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || 'Usuario'),
          authorHandle: String(data.authorHandle || 'dev_user'),
          text: String(data.text || ''),
          codeSnippet: data.codeSnippet ? String(data.codeSnippet) : undefined,
          visibility: 'public',
          starCount: Number(data.starCount || 0),
          createdAtIso: ts.toISOString(),
        };
      });
      onMessages(items);
    },
    (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (/offline|unavailable/i.test(msg)) {
        return;
      }
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        // Structured error already logged by handleFirestoreError; keep UI resilient
      }
    }
  );
}

export async function createMessageInFirestore(
  user: User,
  channelId: string,
  messageId: string,
  text: string,
  codeSnippet?: string
): Promise<void> {
  const path = `channels/${channelId}/messages/${messageId}`;
  const authorName = (user.displayName || 'Developer').trim().slice(0, 80);
  const authorHandle = sanitizeHandle(user.email?.split('@')[0] || authorName);

  const payload: Record<string, unknown> = {
    channelId,
    authorId: user.uid,
    authorName,
    authorHandle,
    text: text.slice(0, 2000),
    visibility: 'public',
    starCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (codeSnippet && codeSnippet.trim()) {
    payload.codeSnippet = codeSnippet.trim().slice(0, 2000);
  }

  try {
    await setDoc(doc(db, 'channels', channelId, 'messages', messageId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateMessageStarInFirestore(
  channelId: string,
  messageId: string,
  nextStarCount: number
): Promise<void> {
  const path = `channels/${channelId}/messages/${messageId}`;
  try {
    await updateDoc(doc(db, 'channels', channelId, 'messages', messageId), {
      starCount: Math.max(0, nextStarCount),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
