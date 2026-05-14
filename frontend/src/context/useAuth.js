import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { login as loginThunk, register as registerThunk, fetchProfile, logout as logoutAction } from '../redux/authSlice'

export function useAuth() {
  const dispatch = useDispatch()
  const { token, user, bootstrapping, status, error } = useSelector((s) => s.auth)

  const login = useCallback(
    async (email, password) => {
      const action = await dispatch(loginThunk({ email, password }))
      if (action.error) {
        const payload = action.payload
        const message = payload?.message || action.error.message
        throw { message, body: payload }
      }
      return action.payload
    },
    [dispatch],
  )

  const register = useCallback(
    async (payload) => {
      const action = await dispatch(registerThunk(payload))
      if (action.error) {
        const payload = action.payload
        const message = payload?.message || action.error.message
        throw { message, body: payload }
      }
      return action.payload
    },
    [dispatch],
  )

  const logout = useCallback(() => {
    dispatch(logoutAction())
  }, [dispatch])

  const bootstrap = useCallback(() => dispatch(fetchProfile()), [dispatch])

  return {
    token,
    user,
    bootstrapping,
    status,
    error,
    login,
    register,
    logout,
    bootstrap,
  }
}
