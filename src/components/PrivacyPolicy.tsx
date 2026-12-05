// src/components/PrivacyPolicy.tsx
// Fase 3 — LGPD: política de privacidade do app, em pt-BR.
// Acessível sem login (a LoginScreen abre em modal) e para usuário logado
// (rota no App, com onBack para o painel).
import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

interface PrivacyPolicyProps {
  onBack: () => void;
}

export const PrivacyPolicy: React.FC<PrivacyPolicyProps> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-3xl mx-auto space-y-6">
        <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white">
          <ArrowLeft size={18} /> Voltar
        </button>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 shrink-0">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Política de Privacidade</h1>
              <p className="text-slate-400 text-sm">Dieta Personalizada — versão 1 (v1)</p>
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="font-bold text-white">1. O que coletamos</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Coletamos os dados que você informa no aplicativo: nome, e-mail, peso, altura, idade, sexo, nível de
              atividade, objetivo, restrições alimentares, alergias, dores e limitações de movimento, as dietas e os
              treinos gerados, os registros de acompanhamento (peso e medidas), as refeições montadas, os treinos
              registrados e as conversas com a assistente de IA. Também registramos a data e a versão do seu
              consentimento a esta política.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-white">2. Para que usamos seus dados</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Seus dados servem para gerar sua dieta e seu treino, acompanhar sua evolução, lembrar das conversas com
              a IA e, quando você faz parte de uma empresa, mostrar relatórios agregados ao administrador dela — sempre
              em totais e médias, sem expor seus dados individuais de saúde. Nunca vendemos seus dados nem os usamos
              para outro fim.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-white">3. Onde seus dados ficam</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Os dados ficam no Firebase (Google Cloud), com login por e-mail e senha e regras de acesso que limitam
              quem pode ver cada informação: você vê os seus dados, seu profissional vê os dados dos pacientes dele, o
              administrador da empresa vê relatórios agregados, e ninguém vê os dados de outra empresa.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-white">4. Por quanto tempo guardamos</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Guardamos seus dados enquanto sua conta existir. Quando você apaga a conta em &ldquo;Minha conta&rdquo;,
              apagamos seus dados do aplicativo (dietas, acompanhamento, refeições, treinos, conquistas e conversas com
              a IA) e tentamos apagar o login. Cópias de segurança do provedor podem levar algum tempo para sumir.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-white">5. Seus direitos (LGPD)</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Você pode acessar, corrigir e exportar seus dados e apagar sua conta a qualquer momento, em &ldquo;Minha
              conta&rdquo;, dentro do aplicativo. Também pode pedir a correção de um dado errado ao seu profissional ou
              ao administrador da sua empresa. Para qualquer outra solicitação sobre seus dados, fale com o responsável
              pelo próprio aplicativo.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-white">6. Pagamentos</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              A cobrança de planos é feita pelo Mercado Pago e ainda não está ativa. Quando for ativada, os dados do
              pagamento serão tratados pelo Mercado Pago, conforme a política dele, e o aplicativo não guardará dados do
              seu cartão.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-white">7. Contato do responsável</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              O responsável pelo tratamento dos dados é o profissional ou a empresa que administra sua conta no
              aplicativo. Fale com ele pelo próprio aplicativo. Se a conta for sua, você mesmo é o responsável pelos
              dados que cadastra.
            </p>
          </section>

          <p className="text-xs text-slate-500 leading-relaxed">
            Ao criar a conta, você concorda com esta política e com o uso dos seus dados de saúde para gerar sua dieta e
            seu treino. Se esta política mudar, a nova versão passa a valer no próximo acesso e o consentimento é
            registrado novamente.
          </p>
        </div>
      </div>
    </div>
  );
};
