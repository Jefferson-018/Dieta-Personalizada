// src/utils/text.ts
// Fase 4 — utilitário de texto puro (sem dependências), usado na busca
// de alimentos. Fica num módulo próprio para não puxar o MealBuilder
// inteiro para o bundle inicial (o App importa só esta função).

// Normaliza para busca sem acento ("maca" encontra "maçã").
export const normalizeText = (value: string): string =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
