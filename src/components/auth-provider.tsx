"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, setCsrfToken } from "@/lib/api";
import type { User } from "@/lib/types";

type AuthState = { user: User | null; loading: boolean; refresh: () => Promise<void>; acceptSession: (user: User, csrf: string) => void; signOut: () => Promise<void> };
const AuthContext = createContext<AuthState>({ user: null, loading: true, refresh: async () => {}, acceptSession: () => {}, signOut: async () => {} });
const PUBLIC = ["/login", "/forgot-password", "/reset-password"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const refresh = useCallback(async () => {
    try { const data = await api.me(); setCsrfToken(data.csrf_token); setUser(data.user); }
    catch { setUser(null); setCsrfToken(""); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { // session expired / revoked while the page is open
    const onExpired = () => { setUser(null); setCsrfToken(""); };
    window.addEventListener("auth-expired", onExpired);
    return () => window.removeEventListener("auth-expired", onExpired);
  }, []);
  useEffect(() => {
    if (loading) return;
    const isPublic = PUBLIC.includes(pathname);
    if (!user && !isPublic) router.replace("/login");
    else if (user && isPublic) router.replace(user.must_change_password ? "/change-password" : "/");
    else if (user?.must_change_password && pathname !== "/change-password") router.replace("/change-password");
    else if (user && !user.must_change_password && pathname === "/change-password") router.replace("/");
  }, [user, loading, pathname, router]);
  const acceptSession = (nextUser: User, csrf: string) => { setCsrfToken(csrf); setUser(nextUser); setLoading(false); };
  const signOut = async () => { try { await api.logout(); } catch { /* already logged out */ } setUser(null); setCsrfToken(""); router.replace("/login"); };
  return <AuthContext.Provider value={{ user, loading, refresh, acceptSession, signOut }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
