"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type Role = "SUPERADMIN" | "ADMIN" | "RESIDENT";

type StoredUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  unitCode: string | null;
  status: string;
  phone?: string | null;
};

export type SessionUser = Omit<StoredUser, "password">;

type LoginPayload = {
  email: string;
  password: string;
};

type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  role: Role;
  unitCode?: string;
  phone?: string;
};

type AuthContextValue = {
  user: SessionUser | null;
  users: SessionUser[];
  initializing: boolean;
  login: (payload: LoginPayload) => Promise<SessionUser>;
  register: (payload: RegisterPayload) => Promise<SessionUser>;
  logout: () => void;
};

const USERS_STORAGE_KEY = "urbanet:users";
const SESSION_STORAGE_KEY = "urbanet:session";

const defaultUsers: StoredUser[] = [
  {
    id: "admin-demo",
    name: "Carolina Ruiz",
    email: "admin@urbanet.com",
    password: "admin123",
    role: "ADMIN",
    unitCode: null,
    status: "ACTIVE",
    phone: "+51 900 000 100",
  },
  {
    id: "resident-demo",
    name: "Luis Morales",
    email: "residente@urbanet.com",
    password: "residente123",
    role: "RESIDENT",
    unitCode: "Torre A - 302",
    status: "ACTIVE",
    phone: "+51 900 000 200",
  },
];

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function sanitizeUsers(users: StoredUser[]): SessionUser[] {
  return users.map((user) => {
    const { password, ...rest } = user;
    void password; // omit password from public state
    return rest;
  });
}

function getRedirectForRole(role: Role): string {
  if (role === "ADMIN" || role === "SUPERADMIN") {
    return "/admin";
  }
  return "/residente";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<StoredUser[]>(defaultUsers);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [initializing, setInitializing] = useState(true);
  const hydrated = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const storedUsers = window.localStorage.getItem(USERS_STORAGE_KEY);
      if (storedUsers) {
        const parsed = JSON.parse(storedUsers) as StoredUser[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setUsers(parsed);
        } else {
          window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaultUsers));
          setUsers(defaultUsers);
        }
      } else {
        window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaultUsers));
        setUsers(defaultUsers);
      }
    } catch (error) {
      console.warn("[AuthProvider] No se pudieron leer usuarios, usando datos por defecto.", error);
      setUsers(defaultUsers);
    }

    try {
      const storedSession = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (storedSession) {
        const parsed = JSON.parse(storedSession) as SessionUser;
        if (parsed?.id && parsed?.email) {
          setUser(parsed);
        }
      }
    } catch (error) {
      console.warn("[AuthProvider] No se pudo leer la sesion almacenada.", error);
      setUser(null);
    } finally {
      hydrated.current = true;
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated.current || typeof window === "undefined") return;
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (!hydrated.current || typeof window === "undefined") return;
    if (user) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }, [user]);

  const login = useCallback(
    async ({ email, password }: LoginPayload) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !password) {
        throw new Error("Debes ingresar correo y password.");
      }

      const existing = users.find((item) => item.email === normalizedEmail);
      if (!existing || existing.password !== password) {
        throw new Error("Credenciales invalidas.");
      }

      const sessionUser: SessionUser = {
        id: existing.id,
        name: existing.name,
        email: existing.email,
        role: existing.role,
        unitCode: existing.unitCode,
        status: existing.status,
        phone: existing.phone,
      };

      setUser(sessionUser);
      return sessionUser;
    },
    [users],
  );

  const register = useCallback(
    async ({ name, email, password: rawPassword, role, unitCode, phone }: RegisterPayload) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!name.trim() || !normalizedEmail || !rawPassword.trim()) {
        throw new Error("Completa todos los campos obligatorios.");
      }

      const exists = users.some((item) => item.email === normalizedEmail);
      if (exists) {
        throw new Error("Ya existe un usuario con ese correo.");
      }

      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `user-${Date.now()}`;

      const newUser: StoredUser = {
        id,
        name: name.trim(),
        email: normalizedEmail,
        password: rawPassword.trim(),
        role,
        unitCode: unitCode?.trim() ? unitCode.trim() : null,
        status: "PENDING",
        phone: phone?.trim() ?? undefined,
      };

      const nextUsers = [...users, newUser];
      setUsers(nextUsers);

      const sessionUser: SessionUser = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        unitCode: newUser.unitCode,
        status: newUser.status,
        phone: newUser.phone,
      };

      setUser(sessionUser);

      return sessionUser;
    },
    [users],
  );

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      users: sanitizeUsers(users),
      initializing,
      login,
      register,
      logout,
    }),
    [initializing, login, logout, register, user, users],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de un AuthProvider");
  }
  return context;
}

export { getRedirectForRole };
