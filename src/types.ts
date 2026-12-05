// Perfil de saúde e movimento: a IA usa para adaptar dieta e treino.
// Preenchido no passo 1 (objetivo) e enviado em todas as conversas com a IA.
export interface HealthProfile {
  dietary: string[]; // ex.: 'Sem lactose', 'Sem glúten', 'Vegetariano'
  allergies: string; // texto livre
  pain: string; // dor, lesão ou limitação de movimento (texto livre)
}

export interface UserData {
  name: string;
  goal: 'loss' | 'maintain' | 'mass';
  weight: number | '';
  height: number | '';
  age: number | '';
  sex: 'male' | 'female';
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'veryActive';
}

// Função do alimento no prato: a troca de um item só pode ser feita
// por outro alimento da MESMA função (proteína por proteína, etc.),
// igual às tabelas de substituição usadas por nutricionistas.
export type FoodRole = 'protein' | 'carb' | 'fruit' | 'dairy' | 'fat' | 'bean' | 'veg';

export type MealId = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface FoodItem {
  id?: number;
  name: string;
  calories: number;
  macros?: { P: number; C: number; G: number };
  tags?: string[];
  obs?: string;
  displayPortion?: string;
  // Classificação: função do alimento e em quais refeições ele faz sentido.
  role?: FoodRole;
  meals?: MealId[];
  // Medida caseira da porção (ex.: 'fatia', 'colher de sopa') e gramas por unidade.
  unit?: string;
  unitPlural?: string;
  unitGrams?: number;
  // Porção máxima realista em gramas (evita ex.: 400g de requeijão).
  maxGrams?: number;
  // Preenchidos na montagem do plano:
  portionGrams?: number;
  itemCalories?: number;
  // Função e fração das calorias da refeição que este item ocupa
  // (usado para trocar o item mantendo o equilíbrio da refeição).
  slotRoles?: FoodRole[];
  slotShare?: number;
}

export interface Meal {
  id?: MealId;
  name: string;
  time: string;
  calories: number;
  items: FoodItem[];
  requiredCals?: number;
}

export interface Exercise {
  name: string;
  sets: string;
}

export interface WorkoutSession {
  title: string;
  exercises: Exercise[];
}

export interface MacroDistribution {
  p: number;
  c: number;
  f: number;
}

export interface DietResult {
  calories: number;
  macros: MacroDistribution;
  meals: Meal[];
  workoutPlan: WorkoutSession[];
}

// ---------------------------------------------------------------------------
// Fase 1 — papéis, acompanhamento e memória da IA
// ---------------------------------------------------------------------------

// Papel do usuário no app. 'admin' nunca é escolhido no cadastro —
// só é atribuído manualmente no console do Firestore.
export type UserRole = 'patient' | 'professional' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  // No paciente: uid do profissional vinculado.
  professionalId?: string;
  professionalEmail?: string;
  createdAt?: any;
}

// Um registro de acompanhamento: peso obrigatório, medidas opcionais.
// O check-in semanal é o formulário que cria um registro.
export interface ProgressEntry {
  id?: string;
  userId: string;
  date: any;
  weight: number; // kg
  waist?: number; // cm
  hip?: number; // cm
  chest?: number; // cm
  arm?: number; // cm
  adherence?: number; // 1 a 5, como foi a semana
  notes?: string;
  createdAt?: any;
}

// Uma mensagem da conversa com a IA (memória por usuário).
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  ts?: number;
}

// Dieta salva no Firestore, com dono e profissional identificados.
export interface SavedDiet {
  id: string;
  userData: UserData;
  healthProfile: HealthProfile;
  result: DietResult;
  selectedFoods: number[];
  createdAt: any;
  ownerId?: string;
  ownerEmail?: string;
  professionalId?: string;
  updatedAt?: any;
}
