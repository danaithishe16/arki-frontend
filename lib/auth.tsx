"use client"

/**
 * Who is logged in, for every console page. Wrap pages in <AuthProvider>; read with useAuth().
 *
 * On start it asks GET /me. The answer is the source of truth: the cookies are httpOnly, so the browser code
 * cannot tell on its own whether someone is logged in. `can(key)` only hides UI; the API re-checks every call.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { api, onSessionExpired, type LoginResponse, type Me } from "@/lib/api"

type Status = "loading" | "authenticated" | "anonymous"

interface AuthState {
  status: Status
  user: Me | null
  login: (login: string, password: string, rememberDevice: boolean) => Promise<LoginResponse>
  logout: () => Promise<void>
  reload: () => Promise<void>
  can: (permission: string) => boolean
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading")
  const [user, setUser] = useState<Me | null>(null)

  const reload = useCallback(async () => {
    try {
      const me = await api<Me>("/me")
      setUser(me)
      setStatus("authenticated")
    } catch {
      // 401, server down or a server error: treat as signed out so the page never hangs on the splash.
      setUser(null)
      setStatus("anonymous")
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  // A call answered 401 even after a refresh: the session ended (expired, revoked, or signed out elsewhere).
  useEffect(() => {
    onSessionExpired(() => {
      setUser(null)
      setStatus("anonymous")
    })
    return () => onSessionExpired(null)
  }, [])

  const login = useCallback(async (loginName: string, password: string, rememberDevice: boolean) => {
    const result = await api<LoginResponse>("/public/auth/login", {
      method: "POST",
      body: { login: loginName, password, remember_device: rememberDevice },
      noRefresh: true,
    })
    setUser(result.user)
    setStatus("authenticated")
    return result
  }, [])

  const logout = useCallback(async () => {
    try {
      await api<void>("/public/auth/logout", { method: "POST", noRefresh: true })
    } finally {
      setUser(null)
      setStatus("anonymous")
    }
  }, [])

  const can = useCallback((permission: string) => !!user?.permissions.includes(permission), [user])

  const value = useMemo(
    () => ({ status, user, login, logout, reload, can }),
    [status, user, login, logout, reload, can],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}

export function initials(user: Pick<Me, "first_name" | "last_name">): string {
  return `${user.first_name[0] ?? ""}${user.last_name[0] ?? ""}`.toUpperCase()
}
