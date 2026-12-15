import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { QueryClientProvider } from "@tanstack/react-query"
import { dashboardQuery } from "@/queries/queries"
import { createQueryClient, retireQueryClient } from "@/queries/queryClient"
import { authAccountId, readAuth, revokeSession } from "@/api/axios"
import { toast } from "sonner"

import type { AuthContextType, AuthData } from "@/types/auth"

interface AuthContextValue extends AuthContextType {
  loading: boolean
  sessionVersion: number
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState(() => ({
    auth: readAuth(),
    client: createQueryClient(),
    version: 0,
  }))
  const currentSession = useRef(session)

  const replaceSession = useCallback((auth: AuthData | null) => {
    const current = currentSession.current
    retireQueryClient(current.client)
    const next = { auth, client: createQueryClient(), version: current.version + 1 }
    currentSession.current = next
    setSession(next)
    return next.client
  }, [])

  useEffect(() => {
    const syncAuth = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || (event.key !== "auth" && event.key !== null)) return

      const auth = event.newValue === null ? null : readAuth()
      if (authAccountId(auth?.accessToken) !== authAccountId(currentSession.current.auth?.accessToken)) {
        replaceSession(auth)
      }
    }

    window.addEventListener("storage", syncAuth)
    return () => window.removeEventListener("storage", syncAuth)
  }, [replaceSession])

  const login = (authData: AuthData) => {
    localStorage.setItem("auth", JSON.stringify(authData))
    void replaceSession(authData).prefetchQuery(dashboardQuery)
  }

  const logout = () => {
    localStorage.removeItem("auth")
    replaceSession(null)
    void revokeSession().catch(() => toast.error("Could not revoke the session on the server"))
  }

  return (
    <AuthContext.Provider
      value={{
        auth: session.auth,
        isAuthenticated: !!session.auth,
        login,
        logout,
        loading: false,
        sessionVersion: session.version,
      }}
    >
      <QueryClientProvider client={session.client}>
        {children}
      </QueryClientProvider>
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider")
  }

  return context
}
