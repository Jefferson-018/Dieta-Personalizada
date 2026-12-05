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
    {id:77, name:"Abobrinha", calories:17, macros:{P:1,C:3,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},

    // --- FASE 2: ampliação da base (ids 80 a 119) ---
    // Valores por 100g da TACO (NEPA/UNICAMP, 4a ed., 2011) e USDA FoodData Central.
    // Nomes genéricos, sem variedades. Alguns valores são arredondados a
    // partir da fonte mais próxima (ex.: peixe grelhado, leguminosa cozida).
    // Proteínas
    {id:80, name:"Tilápia", calories:96, macros:{P:20.1,C:0,G:1.7}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'filé médio', unitPlural:'filés médios', unitGrams:120},
    {id:81, name:"Sardinha", calories:208, macros:{P:23.9,C:0,G:12.4}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:82, name:"Camarão", calories:99, macros:{P:21,C:0.9,G:1.7}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:83, name:"Lombo suíno", calories:154, macros:{P:28,C:0,G:4}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'bife médio', unitPlural:'bifes médios', unitGrams:100},
    {id:84, name:"Ovo cozido", calories:155, macros:{P:13,C:1.1,G:11}, tags:['protein_breakfast', 'snack'], role:'protein', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:50, maxGrams:150},
    {id:85, name:"Salmão", calories:208, macros:{P:20,C:0,G:13}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'filé médio', unitPlural:'filés médios', unitGrams:120},
    // Carboidratos
    {id:86, name:"Inhame", calories:101, macros:{P:1.5,C:23,G:0.2}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'pedaço', unitPlural:'pedaços', unitGrams:60},
    {id:87, name:"Abóbora", calories:30, macros:{P:1,C:7,G:0}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:88, name:"Pão de forma integral", calories:247, macros:{P:9,C:45,G:4}, tags:['carb_breakfast'], role:'carb', meals:['breakfast','snack'], unit:'fatia', unitPlural:'fatias', unitGrams:25},
    {id:89, name:"Flocos de milho", calories:350, macros:{P:8,C:78,G:1.5}, tags:['carb_breakfast'], role:'carb', meals:['breakfast'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:60},
    {id:90, name:"Arroz parboilizado", calories:123, macros:{P:2.6,C:26,G:0.3}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25},
    // Frutas
    {id:91, name:"Pera", calories:53, macros:{P:0.4,C:14,G:0}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:130},
    {id:92, name:"Kiwi", calories:51, macros:{P:1,C:12,G:0.5}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:75},
    {id:93, name:"Goiaba", calories:54, macros:{P:2.6,C:14,G:1}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:100},
    {id:94, name:"Manga", calories:60, macros:{P:0.8,C:15,G:0.4}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'fatia', unitPlural:'fatias', unitGrams:100},
    {id:95, name:"Melão", calories:29, macros:{P:0.7,C:7,G:0}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'fatia', unitPlural:'fatias', unitGrams:100},
    {id:96, name:"Ameixa", calories:47, macros:{P:0.7,C:11,G:0}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:60},
    {id:97, name:"Pêssego", calories:39, macros:{P:0.9,C:10,G:0.3}, tags:['fruit'], role:'fruit', meals:['breakfast','snack'], unit:'unidade', unitPlural:'unidades', unitGrams:100},
    // Laticínios
    {id:98, name:"Ricota", calories:140, macros:{P:11,C:3,G:9}, tags:['protein_breakfast', 'snack'], role:'dairy', meals:['breakfast','snack'], unit:'fatia', unitPlural:'fatias', unitGrams:30, maxGrams:90},
    {id:99, name:"Leite integral", calories:61, macros:{P:3,C:4.5,G:3.2}, tags:['snack'], role:'dairy', meals:['breakfast','snack'], unit:'copo', unitPlural:'copos', unitGrams:200, maxGrams:400},
    // Gorduras boas
    {id:100, name:"Amêndoa", calories:579, macros:{P:21,C:22,G:50}, tags:['fat_snack'], role:'fat', meals:['snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:30},
    {id:101, name:"Nozes", calories:654, macros:{P:15,C:14,G:65}, tags:['fat_snack'], role:'fat', meals:['snack'], unit:'unidade', unitPlural:'unidades', unitGrams:5, maxGrams:25},
    {id:102, name:"Linhaça", calories:534, macros:{P:18,C:29,G:42}, tags:['fat_breakfast'], role:'fat', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:10, maxGrams:30},
    {id:103, name:"Chia", calories:486, macros:{P:17,C:42,G:31}, tags:['fat_breakfast'], role:'fat', meals:['breakfast','snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:10, maxGrams:30},
    {id:104, name:"Semente de abóbora", calories:559, macros:{P:30,C:11,G:49}, tags:['fat_snack'], role:'fat', meals:['snack'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:30},
    // Vegetais
    {id:105, name:"Alface", calories:11, macros:{P:1,C:2,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'folha', unitPlural:'folhas', unitGrams:10, maxGrams:100},
    {id:106, name:"Tomate", calories:15, macros:{P:1,C:3.5,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'fatia', unitPlural:'fatias', unitGrams:25},
    {id:107, name:"Beterraba", calories:43, macros:{P:1.6,C:10,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:108, name:"Couve", calories:27, macros:{P:2.5,C:4,G:0.5}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'folha', unitPlural:'folhas', unitGrams:20, maxGrams:100},
    {id:109, name:"Espinafre", calories:23, macros:{P:3,C:3.6,G:0.4}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:110, name:"Vagem", calories:27, macros:{P:1.8,C:6,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:111, name:"Berinjela", calories:20, macros:{P:1,C:4.5,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    // Leguminosas
    {id:112, name:"Feijão branco", calories:77, macros:{P:5,C:14,G:0.5}, tags:['bean'], role:'bean', meals:['lunch','dinner'], unit:'concha', unitPlural:'conchas', unitGrams:80, maxGrams:160},
    {id:113, name:"Ervilha", calories:81, macros:{P:5,C:14,G:0.4}, tags:['bean'], role:'bean', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25, maxGrams:100},
    // Extras de dieta real
    {id:114, name:"Biscoito de arroz", calories:387, macros:{P:7,C:81,G:2}, tags:['snack'], role:'carb', meals:['snack'], unit:'unidade', unitPlural:'unidades', unitGrams:9, maxGrams:36},
    {id:115, name:"Macarrão comum", calories:158, macros:{P:5.8,C:31,G:0.9}, tags:['carb_lunch'], role:'carb', meals:['lunch','dinner'], unit:'colher de sopa cheia', unitPlural:'colheres de sopa cheias', unitGrams:25},
    {id:116, name:"Pepino", calories:15, macros:{P:0.7,C:3.6,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:117, name:"Repolho", calories:25, macros:{P:1.3,C:6,G:0}, tags:['veg'], role:'veg', meals:['lunch','dinner'], unit:'porção', unitPlural:'porções', unitGrams:100},
    {id:118, name:"Soja texturizada", calories:336, macros:{P:52,C:30,G:1.2}, tags:['protein_lunch'], role:'protein', meals:['lunch','dinner'], unit:'colher de sopa', unitPlural:'colheres de sopa', unitGrams:15, maxGrams:60},
    {id:119, name:"Mel", calories:304, macros:{P:0.3,C:82,G:0}, tags:['carb_breakfast'], role:'carb', meals:['breakfast'], unit:'colher de chá', unitPlural:'colheres de chá', unitGrams:10, maxGrams:20},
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
