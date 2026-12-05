// src/services/firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth, User } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, collection, query, where, getDocs, serverTimestamp } from "firebase/firestore";
import { UserProfile, UserRole } from "../types";

// Suas chaves reais do projeto dieta-personalizada-app
const firebaseConfig = {
  apiKey: "AIzaSyCehvHh4G0dTgW4L5w9oYkFy9XKjK0Q2Y",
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
export const ensureUserProfile = async (
  user: User,
  role: UserRole = 'patient',
  name?: string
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
