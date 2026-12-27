/** This edition is local-first and requires no account. Existing account data is untouched. */
const unavailable = async () => ({ error: 'This edition saves on this device. Use Settings to transfer a backup.' });
const LOCAL_AUTH = { available: false, loading: false, session: null, user: null, email: null, signIn: unavailable, signUp: unavailable, signOut: async () => {} };
export function useAuth() { return LOCAL_AUTH; }
