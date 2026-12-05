# Dieta Personalizada

Plataforma profissional para nutricionistas e personal trainers gerenciarem dietas e treinos de pacientes com inteligência e agilidade.

![Status](https://img.shields.io/badge/Status-Concluído-success)
![Tech](https://img.shields.io/badge/Tech-React%20%7C%20TypeScript%20%7C%20Firebase-blue)

## Funcionalidades

- **Autenticação Segura:** Login via Firebase Auth, com papéis de paciente, nutricionista/personal e admin.
- **Dashboard do Especialista:** Painel para gerenciamento e listagem de pacientes — cada profissional vê só os seus pacientes, e cada paciente vê só as próprias dietas.
- **Cálculo Inteligente:** Algoritmo que adapta calorias e macros (Secar/Manter/Crescer).
- **Preferências Alimentares:** O paciente escolhe o que gosta, e o sistema monta a dieta apenas com esses itens.
- **Dieta Editável:** Depois de salva, a dieta pode ter a porção de cada item ajustada e os itens trocados por outros da mesma função.
- **Acompanhamento e Evolução:** Registro semanal de peso e medidas, com gráfico de evolução e histórico de check-ins.
- **Assistente de IA com Memória:** A IA acompanha todo o fluxo e lembra das conversas anteriores com cada usuário.
- **Geração de Documentos:** Exportação automática de PDF profissional com logo, tabelas e identidade visual, com compartilhamento.
- **Banco de Dados em Nuvem:** Persistência dos dados via Firestore (Google Cloud), com regras de acesso por papel.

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