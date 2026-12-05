// src/services/firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth, User } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, collection, query, where, getDocs, serverTimestamp, addDoc, updateDoc } from "firebase/firestore";
import { UserProfile, UserRole, Company, Invite, CompanyRole, PlanId } from "../types";

// Suas chaves reais do projeto dieta-personalizada-app
const firebaseConfig = {
  apiKey: "AIzaSyCeVqsizLAMKR2MRXVZKmsYAwXhe8gQyWE",
  authDomain: "dieta-personalizada-app.firebaseapp.com",
  projectId: "dieta-personalizada-app",
  storageBucket: "dieta-personalizada-app.firebasestorage.app",
  messagingSenderId: "86885463298",
  appId: "1:86885463298:web:5aa2f56734fecb5fab7e1b"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);

// Exporta as ferramentas para usar no app
export const auth = getAuth(app); // Sistema de Login
export const db = getFirestore(app); // Banco de Dados

// ---------------------------------------------------------------------------
// Fase 1 — perfil do usuário no Firestore (coleção "users")
// ---------------------------------------------------------------------------

// Lê o perfil do usuário logado. Retorna null se o documento ainda não existe
// (caso de contas criadas antes da Fase 1).
export const getCurrentUserProfile = async (): Promise<UserProfile | null> => {
  const user = auth.currentUser;
  if (!user) return null;
  const snap = await getDoc(doc(db, "users", user.uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
};

// Cria o documento do usuário se ele ainda não existir. Usado no cadastro
// (com o papel escolhido) e no login (para contas antigas, com papel
// 'patient' por padrão — o papel de profissionais antigos é ajustado
// manualmente no console do Firestore).
// Fase 3 — `extra` aceita campos opcionais do perfil no momento da criação
// (consentimento LGPD, vínculo com empresa e plano), sem quebrar as
// chamadas atuais.
export const ensureUserProfile = async (
  user: User,
  role: UserRole = 'patient',
  name?: string,
  extra?: Partial<UserProfile>
): Promise<UserProfile> => {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return snap.data() as UserProfile;
  const profile: UserProfile = {
    uid: user.uid,
    email: user.email || '',
    name: name || user.email?.split('@')[0] || 'Usuário',
    role,
    createdAt: serverTimestamp(),
    ...extra,
  };
  await setDoc(ref, profile);
  return profile;
};

// Resolve o e-mail de um usuário para o perfil dele (usado para vincular
// o paciente à dieta pelo e-mail). Retorna null se não houver conta.
export const resolveUserByEmail = async (email: string): Promise<UserProfile | null> => {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  const q = query(collection(db, "users"), where("email", "==", normalized));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].data() as UserProfile;
};

// ---------------------------------------------------------------------------
// Fase 3 — empresas e convites
// ---------------------------------------------------------------------------

// Lê uma empresa pelo id. Retorna null se não existir.
export const getCompany = async (companyId: string): Promise<Company | null> => {
  if (!companyId) return null;
  const snap = await getDoc(doc(db, "companies", companyId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Company;
};

// Cria a empresa e vincula o criador como admin dela (plano Empresa).
// Retorna o id da empresa criada.
export const createCompany = async (name: string, ownerId: string): Promise<string> => {
  const ref = await addDoc(collection(db, "companies"), {
    name: name.trim(),
    ownerId,
    planId: 'business' as PlanId,
    status: 'active',
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "users", ownerId), {
    companyId: ref.id,
    companyRole: 'company_admin' as CompanyRole,
    planId: 'business' as PlanId,
  });
  return ref.id;
};

// Gera um código de convite de 6 caracteres (letras maiúsculas e números,
// sem caracteres ambíguos como 0/O e 1/I).
const INVITE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const generateInviteCode = (): string => {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += INVITE_CHARS[Math.floor(Math.random() * INVITE_CHARS.length)];
  }
  return code;
};

// Cria um convite pendente para entrar na empresa.
export const createInvite = async (
  companyId: string,
  email: string,
  role: 'professional' | 'patient',
  createdBy: string
): Promise<Invite> => {
  const ref = await addDoc(collection(db, "invites"), {
    companyId,
    email: email.trim().toLowerCase(),
    role,
    code: generateInviteCode(),
    status: 'pending',
    createdBy,
    createdAt: serverTimestamp(),
  });
  const snap = await getDoc(ref);
  return { id: ref.id, ...snap.data() } as Invite;
};

// Busca um convite pendente pelo código. Retorna null se não existir
// ou se já não estiver pendente.
export const resolveInviteByCode = async (code: string): Promise<Invite | null> => {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  const q = query(
    collection(db, "invites"),
    where("code", "==", normalized),
    where("status", "==", "pending")
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() } as Invite;
};

// Aceita o convite: marca como aceito e vincula o usuário à empresa,
// com o papel do convite. O plano do usuário passa a ser o da empresa.
export const acceptInvite = async (invite: Invite, user: User): Promise<void> => {
  const company = await getCompany(invite.companyId);
  const companyRole: CompanyRole =
    invite.role === 'professional' ? 'professional' : 'employee';
  await updateDoc(doc(db, "invites", invite.id), { status: 'accepted' });
  await updateDoc(doc(db, "users", user.uid), {
    companyId: invite.companyId,
    companyRole,
    role: invite.role,
    planId: company?.planId || 'business',
  });
};
