export async function getUserAccess() {
  return {
    userId: 'free-user',
    email: null,
    hasAccess: true,
    accessUntil: null,
    isAuthenticated: true,
  };
}

export function isAccessActive(accessUntil?: Date | string | null) {
  void accessUntil;
  return true;
}

export function addDays(base: Date, days: number) {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}
