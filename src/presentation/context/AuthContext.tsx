// ─────────────────────────────────────────────────────────────
//  Contexto de autenticación: expone el usuario actual y las acciones
//  de login / registro / logout a toda la app.
// ─────────────────────────────────────────────────────────────
import React, { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react';
import { Usuario } from '@/domain/entities/Usuario';
import { authService, mensajeError, ModoAuth, modoAuth } from '@/services/authService';

interface AuthContextValue {
  usuario: Usuario | null;
  /** true mientras se restaura la sesión guardada al abrir la app */
  cargando: boolean;
  modo: ModoAuth;
  iniciarSesion: (email: string, password: string) => Promise<void>;
  registrar: (nombre: string, email: string, password: string) => Promise<void>;
  recuperarClave: (email: string) => Promise<string>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Envuelve una acción y convierte cualquier error en un mensaje legible. */
async function conMensaje<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    throw new Error(mensajeError(e));
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const dejarDeObservar = authService.observarSesion((u) => {
      // En modo Firebase el nombre puede llegar antes de updateProfile; conservamos el registrado.
      setUsuario((prev) => (u && prev?.uid === u.uid ? { ...u, nombre: prev.nombre || u.nombre } : u));
      setCargando(false);
    });
    return dejarDeObservar;
  }, []);

  const value: AuthContextValue = {
    usuario,
    cargando,
    modo: modoAuth,
    iniciarSesion: (email, password) =>
      conMensaje(async () => setUsuario(await authService.iniciarSesion(email, password))),
    registrar: (nombre, email, password) =>
      conMensaje(async () => setUsuario(await authService.registrar(nombre, email, password))),
    recuperarClave: (email) => conMensaje(() => authService.recuperarClave(email)),
    cerrarSesion: () =>
      conMensaje(async () => {
        await authService.cerrarSesion();
        setUsuario(null);
      }),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  return context;
}
