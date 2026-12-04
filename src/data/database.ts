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
    {id:1, name:"Frango grelhado", calories:165, macros:{P:31,C:0,G:3.6}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'filé médio', unitPlural:'filés médios', unitGrams:120},
    {id:2, name:"Carne moída", calories:220, macros:{P:26,C:0,G:12}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:3, name:"Peixe", calories:100, macros:{P:20,C:0,G:1.7}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'filé médio', unitPlural:'filés médios', unitGrams:120},
    {id:4, name:"Bife acebolado", calories:200, macros:{P:28,C:0,G:9}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'bife médio', unitPlural:'bifes médios', unitGrams:100},
    {id:5, name:"Omelete", calories:220, macros:{P:18,C:2,G:15}, tags:['protein_lunch', 'protein_breakfast'], role:'protein', meals:['breakfast','lunch','dinner'], unit:'omelete', unitPlural:'omeletes', unitGrams:150},

    // --- CARBOIDRATOS (ALMOÇO/JANTAR) ---
    {id:10, name:"Arroz branco", calories:130, macros:{P:2.5,C:28,G:0.2}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25},
    {id:11, name:"Arroz integral", calories:110, macros:{P:2.6,C:23,G:1}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25},
    {id:12, name:"Batata-doce", calories:86, macros:{P:1.6,C:20,G:0.1}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'fatia média', unitPlural:'fatias médias', unitGrams:60},
    {id:13, name:"Mandioquinha", calories:110, macros:{P:1,C:26,G:0.2}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitGrams:30},
    {id:14, name:"Macarrão integral", calories:124, macros:{P:5,C:26,G:0.5}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25},
    {id:15, name:"Feijão", calories:76, macros:{P:5,C:14,G:0.5}, tags:['bean'], role:'bean', meals:['lunch','dinner'], unit:'concha', unitPlural:'conchas', unitGrams:80, maxGrams:160},
    {id:16, name:"Lentilha", calories:116, macros:{P:9,C:20,G:0.4}, tags:['bean'], role:'bean', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25, maxGrams:100},
    {id:24, name:"Cuscuz", calories:112, macros:{P:2,C:23,G:0}, tags:['carb_breakfast'], role:'carb', meals:['lunch','dinner'], unit:'pedaço', unitPlural:'pedaços', unitGrams:60},

    // --- CARBOIDRATOS (CAFÉ DA MANHÃ - SÓ PÃES E CEREAIS) ---
    {id:20, name:"Pão francês", calories:135, macros:{P:4,C:28,G:0.5}, tags:['carb_breakfast'], role:'carb', meals:['breakfast'], unit:'unidade', unitPlural:'unidades', unitGrams:50},
    {id:21, name:"Pão integral", calories:120, macros:{P:6,C:22,G:2}, tags:['carb_breakfast'], role:'carb', meals:['breakfast'], unit:'fatia', unitPlural:'fatias', unitGrams:25},
    {id:22, name:"Tapioca", calories:130, macros:{P:0,C:32,G:0}, tags:['carb_breakfast'], role:'carb', meals:['breakfast'], unit:'unidade', unitPlural:'unidades', unitGrams:100},
    {id:23, name:"Aveia", calories:110, macros:{P:4,C:17,G:2}, tags:['carb_breakfast'], role:'carb', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:60},
    {id:25, name:"Granola", calories:160, macros:{P:4,C:25,G:5}, tags:['carb_breakfast'], role:'carb', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:45},

    // --- PROTEÍNAS / LATICÍNIOS (CAFÉ DA MANHÃ) ---
    {id:30, name:"Ovo mexido", calories:140, macros:{P:12,C:1,G:10}, tags:['protein_breakfast'], role:'protein', meals:['breakfast'], unit:'ovo', unitPlural:'ovos', unitGrams:50},
    {id:31, name:"Queijo minas", calories:80, macros:{P:8,C:1,G:5}, tags:['protein_breakfast'], role:'dairy', meals:['breakfast'], unit:'fatia', unitPlural:'fatias', unitGrams:30, maxGrams:90},
    {id:32, name:"Requeijão", calories:40, macros:{P:3,C:1,G:3}, tags:['protein_breakfast'], role:'dairy', meals:['breakfast'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:20, maxGrams:60},
    {id:33, name:"Frango desfiado", calories:100, macros:{P:20,C:0,G:2}, tags:['protein_breakfast'], role:'protein', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:34, name:"Pasta de amendoim", calories:90, macros:{P:4,C:3,G:8}, tags:['fat_breakfast'], role:'fat', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:30},

    // --- FRUTAS E LANCHES ---
    {id:40, name:"Banana", calories:90, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:65},
    {id:41, name:"Maçã", calories:60, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:130},
    {id:42, name:"Mamão", calories:50, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'fatia', unitPlural:'fatias', unitGrams:100},
    {id:43, name:"Abacaxi", calories:50, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'fatia', unitPlural:'fatias', unitGrams:80},
    {id:44, name:"Morango", calories:30, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:12},
    {id:45, name:"Iogurte natural", calories:70, tags:['snack'], role:'dairy', meals:['breakfast','snack'], unit:'pote', unitPlural:'potes', unitGrams:170, maxGrams:340},

    {id:46, name:"Whey protein", calories:120, tags:['snack'], role:'protein', meals:['snack'], unit:'dose (scoop)', unitPlural:'doses (scoop)', unitGrams:30, maxGrams:60},

    // --- NOVOS: opções comuns em dietas de perda de peso e ganho de massa ---
    // Valores por 100g da TACO (NEPA/UNICAMP, 4a ed., 2011) e USDA FoodData Central.
    // Proteínas magras
    {id:50, name:"Patinho", calories:219, macros:{P:35.9,C:0,G:7.3}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'bife médio', unitPlural:'bifes médios', unitGrams:100},
    {id:51, name:"Atum", calories:116, macros:{P:25,C:0,G:1}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'lata escorrida', unitPlural:'latas escorridas', unitGrams:120},
    {id:52, name:"Tofu", calories:76, macros:{P:8,C:2,G:5}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'fatia', unitPlural:'fatias', unitGrams:85, maxGrams:170},
    // Laticínios e proteínas do café da manhã / lanche
    {id:53, name:"Queijo cottage", calories:98, macros:{P:11,C:3,G:4}, tags:['snack'], role:'dairy', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:25, maxGrams:100},
    {id:54, name:"Iogurte grego", calories:59, macros:{P:10,C:3.6,G:0.4}, tags:['snack'], role:'dairy', meals:['breakfast','snack'], unit:'pote', unitPlural:'potes', unitGrams:100, maxGrams:200},
    {id:55, name:"Peito de peru", calories:107, macros:{P:23,C:0,G:1}, tags:['protein_breakfast'], role:'protein', meals:['breakfast'], unit:'fatia', unitPlural:'fatias', unitGrams:20, maxGrams:100},
    {id:56, name:"Leite desnatado", calories:35, macros:{P:3.5,C:5,G:0}, tags:['snack'], role:'dairy', meals:['breakfast','snack'], unit:'copo', unitPlural:'copos', unitGrams:200, maxGrams:400},
    // Carboidratos do almoço / jantar
    {id:60, name:"Mandioca", calories:125, macros:{P:0.6,C:30,G:0.3}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'pedaço', unitPlural:'pedaços', unitGrams:60},
    {id:61, name:"Batata inglesa", calories:52, macros:{P:1.2,C:12,G:0.1}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'unidade média', unitPlural:'unidades médias', unitGrams:100},
    {id:62, name:"Milho verde", calories:129, macros:{P:3,C:27,G:1}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:25, maxGrams:100},
    // Leguminosas
    {id:63, name:"Feijão preto", calories:77, macros:{P:4.5,C:14,G:0.5}, tags:['bean'], role:'bean', meals:['lunch','dinner'], unit:'concha', unitPlural:'conchas', unitGrams:80, maxGrams:160},
    {id:64, name:"Grão-de-bico", calories:164, macros:{P:9,C:27,G:2.6}, tags:['bean'], role:'bean', meals:['lunch','dinner'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:25, maxGrams:100},
    // Frutas
    {id:65, name:"Laranja", calories:37, macros:{P:1,C:9,G:0}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:100},
    {id:66, name:"Melancia", calories:33, macros:{P:1,C:8,G:0}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'fatia', unitPlural:'fatias', unitGrams:100},
    {id:67, name:"Uva", calories:69, macros:{P:1,C:18,G:0}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'porção', unitPlural:'porções', unitGrams:100},
    // Gorduras boas
    {id:70, name:"Abacate", calories:96, macros:{P:1,C:6,G:8.4}, tags:['fat_breakfast'], role:'fat', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:30, maxGrams:90},
    {id:71, name:"Azeite", calories:884, macros:{P:0,C:0,G:100}, tags:['fat_lunch'], role:'fat', meals:['lunch','dinner'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:8, maxGrams:16},
    {id:72, name:"Castanha-do-pará", calories:643, macros:{P:14,C:12,G:66}, tags:['fat_snack'], role:'fat', meals:['snack'], unit:'unidade', unitPlural:'unidades', unitGrams:5, maxGrams:15},
    // Vegetais (acompanham almoço e jantar)
    {id:75, name:"Brócolis", calories:25, macros:{P:2.1,C:4.4,G:0.5}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:76, name:"Cenoura", calories:34, macros:{P:1,C:8,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:77, name:"Abobrinha", calories:17, macros:{P:1,C:3,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100}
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
