// src/utils/monitor.ts
// Fase 4 — monitoramento: registro de erros das APIs (chat, Mercado Pago
// e app) na coleção `apiLogs` do Firestore.
//
// Nunca registra conteúdo de conversas nem chaves/credenciais — só
// serviço, evento, mensagem curta de erro e, quando houver, o uid.
// logApiError nunca lança exceção: qualquer falha de gravação vira
// apenas um console.error, para o monitoramento nunca quebrar o app.
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';

export type MonitorService = 'chat' | 'mercadopago' | 'app';

export interface LogEntry {
  service: string;
  event: string;
  at: string;
  [key: string]: unknown;
}

export const buildLogEntry = (
  service: string,
  event: string,
  details?: Record<string, unknown>
): LogEntry => ({ service, event, at: new Date().toISOString(), ...details });

export const logApiError = async (
  service: MonitorService,
  event: string,
  message: string,
  userId?: string
): Promise<void> => {
  try {
    await addDoc(collection(db, 'apiLogs'), {
      service,
      event,
      message,
      userId: userId || null,
      createdAt: serverTimestamp(),
    });
  } catch (e) {
    console.error('Erro ao registrar log da API', e);
  }
};
