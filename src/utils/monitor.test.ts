// src/utils/monitor.test.ts
// Fase 4 — testes do utilitário de monitoramento. buildLogEntry é puro
// e não toca no Firestore, por isso estes testes não precisam de mock
// do Firebase.
import { buildLogEntry } from './monitor';

describe('buildLogEntry', () => {
  it('inclui service, event e a data/hora em ISO', () => {
    const entry = buildLogEntry('chat', 'groq_error');
    expect(entry.service).toBe('chat');
    expect(entry.event).toBe('groq_error');
    expect(typeof entry.at).toBe('string');
    const parsed = new Date(entry.at);
    expect(Number.isNaN(parsed.getTime())).toBe(false);
    expect(parsed.toISOString()).toBe(entry.at);
  });

  it('mescla os detalhes sem perder service, event e at', () => {
    const entry = buildLogEntry('mercadopago', 'payment_error', {
      userId: 'u1',
      status: 502,
    });
    expect(entry.service).toBe('mercadopago');
    expect(entry.event).toBe('payment_error');
    expect(entry.userId).toBe('u1');
    expect(entry.status).toBe(502);
    expect(typeof entry.at).toBe('string');
  });

  it('não altera o objeto de detalhes recebido', () => {
    const details = { status: 429 };
    buildLogEntry('app', 'rate_limit', details);
    expect(details).toEqual({ status: 429 });
  });
});
