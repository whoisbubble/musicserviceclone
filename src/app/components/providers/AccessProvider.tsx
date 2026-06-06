'use client';

import { createContext, useContext } from 'react';

export type AccessState = {
  hasAccess: boolean;
  isAuthenticated: boolean;
};

const AccessContext = createContext<AccessState>({
  hasAccess: false,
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
