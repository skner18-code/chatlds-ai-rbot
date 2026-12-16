import test from 'node:test';
import assert from 'node:assert/strict';
import {
  type ChannelMessage,
  type SocialChannel,
  filterChannels,
  sanitizeHandle,
  toggleStarOnMessages,
  validateChannelInput,
  validateMessageInput,
} from './socialLogic';

test('sanitizeHandle strips invalid characters and preserves underscores', () => {
  assert.equal(sanitizeHandle('Elena.Vargas+Dev!'), 'elena_vargas_dev');
  assert.equal(sanitizeHandle('!'), 'dev_user');
});

test('validateMessageInput enforces non-empty text and trims code snippets', () => {
  assert.equal(validateMessageInput('   ').ok, false);
  const res = validateMessageInput('  Hola TDLib  ', '  ./build-tdlib.sh  ');
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.text, 'Hola TDLib');
    assert.equal(res.codeSnippet, './build-tdlib.sh');
  }
});

test('validateChannelInput generates clean slug and rejects short titles', () => {
  assert.equal(validateChannelInput({title: 'A', kind: 'channel', description: ''}).ok, false);
  const res = validateChannelInput({
    title: 'TDLib Android NDK',
    kind: 'group',
    description: 'Soporte CMake 3.22.1',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.slug, 'tdlib-android-ndk');
  }
});

test('toggleStarOnMessages increments and decrements starCount symmetrically', () => {
  const initial: ChannelMessage[] = [
    {
      id: 'm1',
      channelId: 'c1',
      authorId: 'u1',
      authorName: 'Ana',
      authorHandle: 'ana',
      text: 'Listo',
      visibility: 'public',
      starCount: 3,
      createdAtIso: '2026-12-10T00:00:00Z',
    },
  ];
  const first = toggleStarOnMessages(initial, 'm1');
  assert.equal(first.delta, 1);
  assert.equal(first.nextMessages[0].starCount, 4);
  assert.equal(first.nextMessages[0].starredByMe, true);

  const second = toggleStarOnMessages(first.nextMessages, 'm1');
  assert.equal(second.delta, -1);
  assert.equal(second.nextMessages[0].starCount, 3);
  assert.equal(second.nextMessages[0].starredByMe, false);
});

test('filterChannels narrows by kind and query', () => {
  const chans: SocialChannel[] = [
    {
      id: '1',
      slug: 'tdlib-android',
      title: 'TDLib Android',
      kind: 'channel',
      description: 'NDK builds',
      visibility: 'public',
      ownerId: 'u1',
      memberCount: 10,
      avatarKey: 'ndk',
      unreadCount: 0,
    },
    {
      id: '2',
      slug: 'elena',
      title: 'Elena',
      kind: 'direct',
      description: 'DM',
      visibility: 'public',
      ownerId: 'u1',
      memberCount: 2,
      avatarKey: 'lead',
      unreadCount: 0,
    },
  ];
  assert.equal(filterChannels(chans, 'direct', '').length, 1);
  assert.equal(filterChannels(chans, 'all', 'ndk').length, 1);
});
