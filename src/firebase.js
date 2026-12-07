import { initializeApp } from "firebase/app";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBRaNchw7iBMzDojFnVdMEb5PZnpm3PCOo",
  authDomain: "finanzacontrol-pro.firebaseapp.com",
  projectId: "finanzacontrol-pro",
  storageBucket: "finanzacontrol-pro.firebasestorage.app",
  messagingSenderId: "439863626801",
  appId: "1:439863626801:web:5fa590ab2d674bb4295910",
  measurementId: "G-LWZ95KZTCQ"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Persistencia offline para PC y sincronización automática
enableIndexedDbPersistence(db).catch((err) => {
  console.warn("Persistencia offline:", err.code);
});

// Inicio de sesión anónimo automático
export const initFirebaseAuth = async () => {
  try {
    await signInAnonymously(auth);
  } catch (error) {
    console.warn("Modo local activo:", error.message);
  }
};
