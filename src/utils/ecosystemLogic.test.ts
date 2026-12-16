import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterLibraryBooks,
  filterWwsmobileThreads,
  generateSixDigitCode,
  getTimeBasedAiGreeting,
  isValidMsnEmail,
  isValidPhoneNumber,
  isValidSixDigitCode,
  normalizeMsnEmail,
  searchSistemobileEcosystem,
  validateMsnRegistration,
} from './ecosystemLogic.ts';

test('getTimeBasedAiGreeting returns Buenos días, tardes, or noches by hour', () => {
  assert.equal(getTimeBasedAiGreeting(8, 'Henry').salutation, 'Buenos días');
  assert.equal(getTimeBasedAiGreeting(15, 'Henry').salutation, 'Buenas tardes');
  assert.equal(getTimeBasedAiGreeting(22, 'Henry').salutation, 'Buenas noches');
  assert.match(getTimeBasedAiGreeting(9, 'Henry').headline, /Buenos días, Henry/);
});

test('normalizeMsnEmail appends @msndigital.com and validates correctly', () => {
  assert.equal(normalizeMsnEmail('henry.bojorquez'), 'henry.bojorquez@msndigital.com');
  assert.equal(normalizeMsnEmail('AnaDev@msndigital.com'), 'anadev@msndigital.com');
  assert.equal(isValidMsnEmail('henry@msndigital.com'), true);
  assert.equal(isValidMsnEmail('henry@gmail.com'), false);
});

test('validateMsnRegistration enforces domain, phone, and password rules', () => {
  const badDomain = validateMsnRegistration({
    fullName: 'Henry Bojorquez',
    emailInput: 'henry@gmail.com',
    phone: '+52 55 1234 5678',
    password: 'secretpassword',
  });
  assert.equal(badDomain.ok, false);

  const badPhone = validateMsnRegistration({
    fullName: 'Henry Bojorquez',
    emailInput: 'henry',
    phone: '123',
    password: 'secretpassword',
  });
  assert.equal(badPhone.ok, false);

  const valid = validateMsnRegistration({
    fullName: 'Henry Bojorquez',
    emailInput: 'henry',
    phone: '+52 55 1234 5678',
    password: 'secretpassword',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.email, 'henry@msndigital.com');
    assert.equal(isValidPhoneNumber(valid.phone), true);
  }
});

test('generateSixDigitCode produces valid 6-digit 2F/AI codes', () => {
  const code = generateSixDigitCode(() => 0.42);
  assert.equal(isValidSixDigitCode(code), true);
  assert.equal(code.length, 6);
  assert.equal(isValidSixDigitCode('12ab56'), false);
});

test('filterLibraryBooks filters by topic and search query', () => {
  const sample = [
    {
      id: 'b1',
      title: 'Manual TDLib JSONJava',
      author: 'ChaTLD',
      topic: 'telegram' as const,
      summary: 'Guía JNI',
      content: 'Contenido TDLib',
      pages: 48,
    },
    {
      id: 'b2',
      title: 'Protocolo Sistemobile Central',
      author: 'SXcore LaB',
      topic: 'sistemobile' as const,
      summary: 'Búsqueda veloz',
      content: 'Indexación IA',
      pages: 32,
    },
  ];
  assert.equal(filterLibraryBooks(sample, 'sistemobile', '').length, 1);
  assert.equal(filterLibraryBooks(sample, 'all', 'jsonjava')[0]?.id, 'b1');
});

test('searchSistemobileEcosystem and filterWwsmobileThreads resolve contacts and fallback queries', () => {
  const threads = [
    {
      id: 't1',
      contactName: 'IA Compañera SXcaner',
      handle: '@sxcaner_ia',
      phone: '+1 800 555 0101',
      status: 'IA activa' as const,
      topic: 'superagente' as const,
      messages: [
        {
          id: 'm1',
          sender: 'contact' as const,
          senderName: 'SXcaner',
          text: 'Lista para recibir tu código 2F/AI de 6 dígitos.',
          timestampIso: '2026-12-11T09:00:00.000Z',
          readStatus: 'read' as const,
        },
      ],
    },
  ];
  assert.equal(filterWwsmobileThreads(threads, 'desconocido').length, 0);

  const searchRes = searchSistemobileEcosystem({
    query: 'sxcore',
    threads,
    mails: [],
    books: [],
    channels: [],
    nodes: [],
  });
  assert.ok(searchRes.some((r) => r.source === 'sxcore'));
});
