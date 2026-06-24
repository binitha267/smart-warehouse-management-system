import { createContext, useContext, useState, ReactNode } from 'react';

export type Role =
  | 'OWNER'
  | 'MANAGER'
  | 'STAFF'
  | 'CUSTOMER';

export interface User {
  id?: number;
  name: string;
  email: string;
  role: Role;
}

interface AuthContextType {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
}

const AuthContext =
  createContext<AuthContextType | null>(null);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(
    () => {
      const saved =
        localStorage.getItem('warehouse-user');

      return saved ? JSON.parse(saved) : null;
    }
  );

  const login = (userData: User) => {
    localStorage.setItem(
      'warehouse-user',
      JSON.stringify(userData)
    );

    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('warehouse-user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return ctx;
}
