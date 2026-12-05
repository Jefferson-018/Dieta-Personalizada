// src/data/exerciseVideos.ts
// Fase 2 — vídeos demonstrativos dos exercícios do workoutDatabase.
// As chaves são os nomes EXATOS dos exercícios em src/data/database.ts
// (workoutDatabase: push, pull, legs). Cada URL foi verificada em
// 2026-12-05: a página do vídeo no YouTube foi aberta e o título e a
// disponibilidade foram conferidos. Detalhes da verificação em
// workout-notes.md. Nenhum exercício ficou como link de busca.

export const EXERCISE_VIDEOS: Record<string, string> = {
  // --- Treino A: Peito, Ombros e Tríceps ---
  // Leandro Twin — "How to perform the bench press"
  "Supino Reto (Barra ou Halter)": "https://www.youtube.com/watch?v=EZMYCLKuGow",
  // Leandro Twin — "How to do an incline bench press"
  "Supino Inclinado": "https://www.youtube.com/watch?v=WP1VLAt8hbM",
  // Hipertrofia.org — "Desenvolvimento militar - exemplo de execução"
  "Desenvolvimento Militar": "https://www.youtube.com/watch?v=hbbxJbod00k",
  // Leandro Twin — "Como fazer elevação lateral"
  "Elevação Lateral": "https://www.youtube.com/watch?v=IwWvZ0rlNXs",
  // TotalPass — "TRÍCEPS CORDA | Passo a passo"
  "Tríceps Corda (Polia)": "https://www.youtube.com/watch?v=IMD-_lwGni0",

  // --- Treino B: Costas, Bíceps e Trapézio ---
  // Leandro Twin — "How to Perfect Your Lat Pulldowns"
  "Puxada Alta (Aberta)": "https://www.youtube.com/watch?v=9FFLBDWXSZA",
  // Leandro Twin — "How to Perform the Barbell Bent-Over Row"
  "Remada Curvada": "https://www.youtube.com/watch?v=TfxJMertfsw",
  // Leandro Twin — "How to perform a single-arm dumbbell row"
  "Serrote Unilateral": "https://www.youtube.com/watch?v=m4h4jT9patY",
  // Leandro Twin — "How to do a barbell curl"
  "Rosca Direta": "https://www.youtube.com/watch?v=Q8TqfD8E7BU",
  // Leandro Twin — "How to do shrinkage" (encolhimento / shrug)
  "Encolhimento de Ombros": "https://www.youtube.com/watch?v=RhGjwIUe16E",

  // --- Treino C: Pernas Completas ---
  // Leandro Twin — "How to do squats"
  "Agachamento Livre": "https://www.youtube.com/watch?v=zgk71dUUt0Y",
  // Laércio Refundini (Muscle+) — "HOW TO LEG PRESS WITH DE PERFECT FORM"
  // (leg press 45º e os 5 erros mais comuns)
  "Leg Press 45º": "https://www.youtube.com/watch?v=adPY6cd4h58",
  // Leandro Twin — "How to do leg extensions"
  "Cadeira Extensora": "https://www.youtube.com/watch?v=el3oHblB5DM",
  // Leandro Twin — "How to do a lying leg curl"
  "Mesa Flexora": "https://www.youtube.com/watch?v=2-ULaRrQa7c",
  // Leandro Twin — "CALVES - The Best Exercises and Their Correct Execution!"
  // (percorre os exercícios de panturrilha, incluindo a versão em pé)
  "Panturrilhas em Pé": "https://www.youtube.com/watch?v=O_yDZ_6Uy5s",
};
