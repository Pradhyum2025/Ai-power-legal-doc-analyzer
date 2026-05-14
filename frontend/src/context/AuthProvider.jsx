import { useEffect } from 'react'
import { Provider, useDispatch } from 'react-redux'
import store from '../redux/store'
import { fetchProfile } from '../redux/authSlice'

function Bootstrapping({ children }) {
  const dispatch = useDispatch()
  useEffect(() => {
    dispatch(fetchProfile())
  }, [dispatch])

  return children
}

export function AuthProvider({ children }) {
  return (
    <Provider store={store}>
      <Bootstrapping>{children}</Bootstrapping>
    </Provider>
  )
}

export default AuthProvider
