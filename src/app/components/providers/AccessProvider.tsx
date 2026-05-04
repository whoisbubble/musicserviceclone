'use client';

import { createContext, useContext } from 'react';

export type AccessState = {
  userId: string | null;
  email: string | null;
  hasAccess: boolean;
  accessUntil: string | null;
  isAuthenticated: boolean;
};

const AccessContext = createContext<AccessState>({
  userId: null,
  email: null,
  hasAccess: false,
  accessUntil: null,
  isAuthenticated: false,
});

export function AccessProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: AccessState;
}) {
  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccessState() {
  return useContext(AccessContext);
}
