# Dieta Personalizada

Plataforma profissional para nutricionistas e personal trainers gerenciarem dietas e treinos de pacientes com inteligência e agilidade.

![Status](https://img.shields.io/badge/Status-Concluído-success)
![Tech](https://img.shields.io/badge/Tech-React%20%7C%20TypeScript%20%7C%20Firebase-blue)

## Funcionalidades

- **Autenticação Segura:** Login via Firebase Auth, com papéis de paciente, nutricionista/personal e admin.
- **Dashboard do Especialista:** Painel para gerenciamento e listagem de pacientes — cada profissional vê só os seus pacientes, e cada paciente vê só as próprias dietas.
- **Cálculo Inteligente:** Algoritmo que adapta calorias e macros (Secar/Manter/Crescer).
- **Preferências Alimentares:** O paciente escolhe o que gosta, e o sistema monta a dieta apenas com esses itens.
- **Busca de Alimentos:** Busca por nome na seleção de alimentos (sem acento) e base ampliada para 100 alimentos, com valores da TACO e da USDA.
- **Dieta Editável:** Depois de salva, a dieta pode ter a porção de cada item ajustada e os itens trocados por outros da mesma função.
- **Montar Refeição Livre:** O usuário monta uma refeição escolhendo alimentos e quantidades, com calorias e macros calculados na hora.
- **Lista de Compras da Semana:** Lista automática a partir do plano (porções x 7 dias), com marcação de comprados, cópia e compartilhamento.
- **Treino com Progressão:** Registro de carga e repetições por exercício, com vídeo de execução e sugestão de progressão na semana seguinte.
- **Gamificação:** Sequência de check-ins e de dias no app, conquistas e desafios semanais.
- **Lembretes:** Próximo check-in semanal e horários das refeições, com notificações locais do navegador (com o app aberto).
- **Acompanhamento e Evolução:** Registro semanal de peso e medidas, com gráfico de evolução e histórico de check-ins.
- **Assistente de IA com Memória:** A IA acompanha todo o fluxo e lembra das conversas anteriores com cada usuário.
- **Geração de Documentos:** Exportação automática de PDF profissional com logo, tabelas e identidade visual, com compartilhamento.
- **Banco de Dados em Nuvem:** Persistência dos dados via Firestore (Google Cloud), com regras de acesso por papel.
- **Planos (Fase 3):** Gratuito, Profissional e Empresa, com a tela de planos mostrando o plano atual.
- **Empresas Multi-tenant (Fase 3):** O profissional cria o espaço da empresa, convida profissionais e pacientes por código de 6 caracteres e gerencia a equipe. Os dados de uma empresa nunca aparecem para outra.
- **Painel da Empresa (Fase 3):** Relatórios agregados da equipe — funcionários ativos, adesão aos check-ins da semana, variação média de peso e desafios ativos — sem expor dados individuais de saúde.
- **LGPD (Fase 3):** Consentimento obrigatório no cadastro (registrado com data e versão), Política de Privacidade, exportação dos próprios dados em JSON ("Minha conta") e exclusão da conta com todos os dados do usuário.
- **Cota diária da IA (Fase 4):** Cada plano tem um limite de mensagens da IA por dia (Gratuito 10, Profissional 50, Empresa 200), com contagem persistida e aviso claro quando o limite acaba — sem travar o resto do app. O servidor ainda tem uma trava de segurança de 300 mensagens/dia por usuário.
- **Performance (Fase 4):** Telas carregadas sob demanda, PDF gerado com carregamento separado e imagens com carregamento preguiçoso.
- **Testes automatizados (Fase 4):** Testes da calculadora de dieta, dos planos e do monitoramento, rodando no GitHub Actions a cada push (`npm test`).
- **Monitoramento (Fase 4):** Logs estruturados das APIs, endpoint `GET /api/health` e tela "Saúde do app" (só admin) com o status das integrações e os últimos erros registrados.

## Cobrança (modo demonstração)

A assinatura de planos usa o Mercado Pago (`api/mercadopago.js`), mas a cobrança real **não está ativa**: sem a variável de ambiente `MP_ACCESS_TOKEN` configurada na Vercel, a API responde `{ configured: false }` e a tela de planos apenas informa que o pagamento ainda não foi configurado. Para ativar a cobrança real falta: criar a conta no Mercado Pago, gerar o access token de produção, salvá-lo como variável de ambiente na Vercel e implementar o webhook de confirmação de pagamento para liberar o plano. Nada disso deve ser feito sem decisão explícita.

## 🛠️ Tecnologias Utilizadas

- **Frontend:** React.js + Vite (ou CRA)
- **Linguagem:** TypeScript
- **Estilização:** Tailwind CSS
- **Backend/BaaS:** Firebase (Auth & Firestore)
- **PDF Engine:** jsPDF + AutoTable
- **Ícones:** Lucide React

## 📦 Como rodar localmente

1. Clone o projeto:
```bash
git clone [https://github.com/Jefferson-018/Dieta-Personalizada.git](https://github.com/Jefferson-018/Dieta-Personalizada.git)
```
