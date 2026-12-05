// Fotos reais (Unsplash) usadas na interface do app.
// Todas as URLs foram verificadas (HTTP 200) e o conteúdo conferido
// visualmente antes de entrar no código. Se uma foto falhar ao carregar,
// o componente SafeImg esconde a imagem e o card continua legível
// sobre o fundo escuro.
import { FoodRole, MealId } from '../types';

const u = (id: string, w = 800): string =>
  `https://images.unsplash.com/${id}?w=${w}&q=80&auto=format&fit=crop`;

export const IMAGES = {
  // Tela de login e banner da IA: bowl saudável com ovo, abacate e legumes
  loginHero: u('photo-1490645935967-10de6ba17061', 1200),
  // Painel e capa da meta diária: bowl de vegetais
  dashboardBanner: u('photo-1512621776951-a57141f2eefd', 1200),
  // Metas: corrida ao amanhecer / abdominal / halteres na academia
  goalLoss: u('photo-1552674605-db6ffd4facb5', 800),
  goalMaintain: u('photo-1571019613454-1cb2f99b2d8b', 800),
  goalMass: u('photo-1534438327276-14e5300c3a48', 800),
  // Treino: levantamento com barra na academia
  workout: u('photo-1517836357463-d25dfeac3438', 800),
  // Grupos de alimentos da seleção
  role: {
    protein: u('photo-1607623814075-e51df1bdc82f', 200),
    carb: u('photo-1586201375761-83865001e31c', 200),
    bean: u('photo-1547592180-85f173990554', 200),
    fruit: u('photo-1610832958506-aa56368176cf', 200),
    dairy: u('photo-1550583724-b2692b85b150', 200),
    fat: u('photo-1523049673857-eb18f1d7b578', 200),
    veg: u('photo-1512621776951-a57141f2eefd', 200),
  } as Record<FoodRole, string>,
  // Capa de cada refeição do plano
  meal: {
    breakfast: u('photo-1533089860892-a7c6f0a88666', 800),
    lunch: u('photo-1546069901-ba9599a7e63c', 800),
    snack: u('photo-1488477181946-6428a0291777', 800),
    dinner: u('photo-1467003909585-2f8a72700288', 800),
  } as Record<MealId, string>,
};
