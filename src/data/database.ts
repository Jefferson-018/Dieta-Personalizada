// src/data/database.ts
import { FoodItem, WorkoutSession, FoodRole, MealId } from '../types';

// Rótulos para a tela de seleção e para o plano montado.
export const ROLE_LABELS: Record<FoodRole, string> = {
    protein: 'Proteína',
    carb: 'Carboidrato',
    fruit: 'Fruta',
    dairy: 'Laticínio',
    fat: 'Gordura boa',
    bean: 'Leguminosa',
    veg: 'Vegetal'
};

export const MEAL_LABELS: Record<MealId, string> = {
    breakfast: 'Café',
    lunch: 'Almoço',
    snack: 'Lanche',
    dinner: 'Jantar'
};

// Cada alimento tem uma FUNÇÃO (role) e as REFEIÇÕES em que faz sentido.
// A troca de um item no plano só acontece dentro da mesma função e
// da mesma refeição — é o que evita arroz no café da manhã ou
// cuscuz como acompanhamento de lanche, por exemplo.
// calories = kcal por 100g. unit/unitGrams = medida caseira da porção.
// maxGrams = porção máxima realista (ex.: requeijão não vira 400g).
export const foodDatabase: FoodItem[] = [
    // --- PROTEÍNAS (ALMOÇO/JANTAR) ---
    {id:1, name:"Peito de Frango Grelhado", calories:165, macros:{P:31,C:0,G:3.6}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'filé médio', unitPlural:'filés médios', unitGrams:120},
    {id:2, name:"Carne Moída (Patinho)", calories:220, macros:{P:26,C:0,G:12}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:3, name:"Filé de Tilápia/Peixe", calories:100, macros:{P:20,C:0,G:1.7}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'filé médio', unitPlural:'filés médios', unitGrams:120},
    {id:4, name:"Bife Acebolado (Alcatra)", calories:200, macros:{P:28,C:0,G:9}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'bife médio', unitPlural:'bifes médios', unitGrams:100},
    {id:5, name:"Omelete de Forno (3 Ovos)", calories:220, macros:{P:18,C:2,G:15}, tags:['protein_lunch', 'protein_breakfast'], role:'protein', meals:['breakfast','lunch','dinner'], unit:'omelete', unitPlural:'omeletes', unitGrams:150},

    // --- CARBOIDRATOS (ALMOÇO/JANTAR) ---
    {id:10, name:"Arroz Branco", calories:130, macros:{P:2.5,C:28,G:0.2}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25},
    {id:11, name:"Arroz Integral", calories:110, macros:{P:2.6,C:23,G:1}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25},
    {id:12, name:"Batata Doce Cozida", calories:86, macros:{P:1.6,C:20,G:0.1}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'fatia média', unitPlural:'fatias médias', unitGrams:60},
    {id:13, name:"Purê de Mandioquinha", calories:110, macros:{P:1,C:26,G:0.2}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitGrams:30},
    {id:14, name:"Macarrão Integral", calories:124, macros:{P:5,C:26,G:0.5}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25},
    {id:15, name:"Feijão Carioca (Concha)", calories:76, macros:{P:5,C:14,G:0.5}, tags:['bean'], role:'bean', meals:['lunch','dinner'], unit:'concha', unitPlural:'conchas', unitGrams:80, maxGrams:160},
    {id:16, name:"Lentilha", calories:116, macros:{P:9,C:20,G:0.4}, tags:['bean'], role:'bean', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25, maxGrams:100},
    {id:24, name:"Cuscuz de Milho", calories:112, macros:{P:2,C:23,G:0}, tags:['carb_breakfast'], role:'carb', meals:['lunch','dinner'], unit:'pedaço', unitPlural:'pedaços', unitGrams:60},

    // --- CARBOIDRATOS (CAFÉ DA MANHÃ - SÓ PÃES E CEREAIS) ---
    {id:20, name:"Pão Francês", calories:135, macros:{P:4,C:28,G:0.5}, tags:['carb_breakfast'], role:'carb', meals:['breakfast'], unit:'unidade', unitPlural:'unidades', unitGrams:50},
    {id:21, name:"Pão Integral (Fatias)", calories:120, macros:{P:6,C:22,G:2}, tags:['carb_breakfast'], role:'carb', meals:['breakfast'], unit:'fatia', unitPlural:'fatias', unitGrams:25},
    {id:22, name:"Tapioca (Goma)", calories:130, macros:{P:0,C:32,G:0}, tags:['carb_breakfast'], role:'carb', meals:['breakfast'], unit:'unidade', unitPlural:'unidades', unitGrams:100},
    {id:23, name:"Aveia em Flocos", calories:110, macros:{P:4,C:17,G:2}, tags:['carb_breakfast'], role:'carb', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:60},
    {id:25, name:"Granola sem Açúcar", calories:160, macros:{P:4,C:25,G:5}, tags:['carb_breakfast'], role:'carb', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:45},

    // --- PROTEÍNAS / LATICÍNIOS (CAFÉ DA MANHÃ) ---
    {id:30, name:"Ovos Mexidos", calories:140, macros:{P:12,C:1,G:10}, tags:['protein_breakfast'], role:'protein', meals:['breakfast'], unit:'ovo', unitPlural:'ovos', unitGrams:50},
    {id:31, name:"Queijo Minas Frescal", calories:80, macros:{P:8,C:1,G:5}, tags:['protein_breakfast'], role:'dairy', meals:['breakfast'], unit:'fatia', unitPlural:'fatias', unitGrams:30, maxGrams:90},
    {id:32, name:"Requeijão Light", calories:40, macros:{P:3,C:1,G:3}, tags:['protein_breakfast'], role:'dairy', meals:['breakfast'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:20, maxGrams:60},
    {id:33, name:"Frango Desfiado", calories:100, macros:{P:20,C:0,G:2}, tags:['protein_breakfast'], role:'protein', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:34, name:"Pasta de Amendoim", calories:90, macros:{P:4,C:3,G:8}, tags:['fat_breakfast'], role:'fat', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:30},

    // --- FRUTAS E LANCHES ---
    {id:40, name:"Banana Prata", calories:90, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:65},
    {id:41, name:"Maçã Fuji", calories:60, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:130},
    {id:42, name:"Mamão Papaia", calories:50, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'fatia', unitPlural:'fatias', unitGrams:100},
    {id:43, name:"Abacaxi (Fatias)", calories:50, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'fatia', unitPlural:'fatias', unitGrams:80},
    {id:44, name:"Morangos", calories:30, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:12},
    {id:45, name:"Iogurte Natural", calories:70, tags:['snack'], role:'dairy', meals:['breakfast','snack'], unit:'pote', unitPlural:'potes', unitGrams:170, maxGrams:340},
    {id:46, name:"Whey Protein", calories:120, tags:['snack'], role:'protein', meals:['snack'], unit:'dose (scoop)', unitPlural:'doses (scoop)', unitGrams:30, maxGrams:60}
];

export const workoutDatabase: Record<string, WorkoutSession> = {
    push: {
        title: "Treino A: Peito, Ombros e Tríceps",
        exercises: [
            { name: "Supino Reto (Barra ou Halter)", sets: "4x 8-12" },
            { name: "Supino Inclinado", sets: "3x 10-12" },
            { name: "Desenvolvimento Militar", sets: "3x 10-12" },
            { name: "Elevação Lateral", sets: "4x 12-15" },
            { name: "Tríceps Corda (Polia)", sets: "4x 12-15" }
        ]
    },
    pull: {
        title: "Treino B: Costas, Bíceps e Trapézio",
        exercises: [
            { name: "Puxada Alta (Aberta)", sets: "4x 10-12" },
            { name: "Remada Curvada", sets: "4x 8-10" },
            { name: "Serrote Unilateral", sets: "3x 12" },
            { name: "Rosca Direta", sets: "4x 10-12" },
            { name: "Encolhimento de Ombros", sets: "4x 15" }
        ]
    },
    legs: {
        title: "Treino C: Pernas Completas",
        exercises: [
            { name: "Agachamento Livre", sets: "4x 8-10" },
            { name: "Leg Press 45º", sets: "4x 10-12" },
            { name: "Cadeira Extensora", sets: "3x 15 (até falhar)" },
            { name: "Mesa Flexora", sets: "4x 12" },
            { name: "Panturrilhas em Pé", sets: "5x 15-20" }
        ]
    }
};

export const activityFactors: Record<string, number> = {
    sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, veryActive: 1.9
};
