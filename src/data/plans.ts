// src/data/plans.ts
// Fase 3 — planos do app (estrutura + demonstração, SEM cobrança real).
//
// Os valores abaixo são de demonstração (placeholders). A cobrança real
// depende da ativação do Mercado Pago: criar a conta, gerar o access token
// de produção, salvar como variável de ambiente na Vercel e implementar o
// webhook de confirmação de pagamento. Nada disso está ativo nesta fase:
// sem credencial configurada, a API /api/mercadopago responde
// { configured: false } e a tela de planos apenas informa isso.
import { Plan, PlanId } from '../types';

export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Gratuito',
    price: 'Grátis',
    description: 'Para começar a usar o app sozinho.',
    features: [
      '1 profissional',
      'Até 5 pacientes',
      'IA básica para dieta e treino',
      'Acompanhamento de peso e medidas',
    ],
  },
  {
    id: 'professional',
    name: 'Profissional',
    price: 'R$ 49/mês',
    description: 'Para o profissional atender sem limite.',
    features: [
      'Pacientes ilimitados',
      'Memória da IA por paciente',
      'Lista de compras da semana',
      'Montagem de refeição livre',
      'Gamificação e lembretes',
    ],
  },
  {
    id: 'business',
    name: 'Empresa',
    price: 'R$ 199/mês',
    description: 'Para empresas e equipes com vários profissionais.',
    features: [
      'Tudo do plano Profissional',
      'Espaço da empresa (multi-tenant)',
      'Convites por código para a equipe',
      'Painel da empresa com relatórios agregados',
      'Gestão de funcionários e pacientes',
    ],
  },
];

export const DEFAULT_PLAN_ID: PlanId = 'free';

export const getPlan = (planId?: PlanId | null): Plan =>
  PLANS.find((p) => p.id === planId) || PLANS[0];
