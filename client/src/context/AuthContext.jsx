import { useCallback, useEffect, useMemo, useState } from 'react'
import AuthContext from './authContextValue'
import api from '../services/api'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(
    () => Boolean(localStorage.getItem('taskflow_token')),
  )

  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener('taskflow:unauthorized', handleUnauthorized)

    const token = localStorage.getItem('taskflow_token')
    if (!token) {
      return () => window.removeEventListener('taskflow:unauthorized', handleUnauthorized)
    }

    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('taskflow_token')
        setUser(null)
      })
      .finally(() => setLoading(false))

    return () => window.removeEventListener('taskflow:unauthorized', handleUnauthorized)
  }, [])

  const establishSession = useCallback((data) => {
    localStorage.setItem('taskflow_token', data.token)
    setUser(data.user)
  }, [])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    establishSession(data)
  }, [establishSession])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details)
    establishSession(data)
  }, [establishSession])

  const logout = useCallback(() => {
    localStorage.removeItem('taskflow_token')
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
