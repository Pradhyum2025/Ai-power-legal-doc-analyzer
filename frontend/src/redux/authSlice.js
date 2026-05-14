import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import * as authApi from '../apis/auth'

const STORAGE_KEY = 'lexisguard_token'

function readToken() {
  try {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(STORAGE_KEY)
  } catch (e) {
    return null
  }
}

function writeToken(token) {
  try {
    if (typeof window === 'undefined') return
    if (token) localStorage.setItem(STORAGE_KEY, token)
    else localStorage.removeItem(STORAGE_KEY)
  } catch (e) {
    // ignore
  }
}

export const fetchProfile = createAsyncThunk('auth/fetchProfile', async (_, { rejectWithValue }) => {
  try {
    const res = await authApi.getProfile()
    return res.data
  } catch (err) {
    return rejectWithValue(err.response?.data || { message: err.message })
  }
})

export const login = createAsyncThunk('auth/login', async ({ email, password }, { rejectWithValue }) => {
  try {
    const res = await authApi.login(email, password)
    return res.data
  } catch (err) {
    return rejectWithValue(err.response?.data || { message: err.message })
  }
})

export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const res = await authApi.register(payload)
    return res.data
  } catch (err) {
    return rejectWithValue(err.response?.data || { message: err.message })
  }
})

const initialState = {
  token: readToken(),
  user: null,
  status: 'idle',
  bootstrapping: true,
  error: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      localStorage.removeItem("lexisguard_token")
      state.token = null
      state.user = null
      state.error = null
    },
  },
  extraReducers(builder) {
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.user = action.payload.user || action.payload
        // if backend returns token, store it
        if (action.payload.token) {
          state.token = action.payload.token
          writeToken(state.token)
        }
        state.bootstrapping = false
      })
      .addCase(fetchProfile.rejected, (state) => {
        state.status = 'failed'
        state.user = null
        state.token = null
        state.bootstrapping = false
      })

      .addCase(login.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'succeeded'
        const payload = action.payload || {}
        if (payload.token) state.token = payload.token
        if (payload.user) state.user = payload.user
        // if backend returns only user (cookie-based auth), mark as authenticated
        if (!state.token && state.user) state.token = 'cookie-auth'
        // persist token when available
        writeToken(state.token)
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload?.message || action.error?.message
      })

      .addCase(register.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(register.fulfilled, (state, action) => {
        state.status = 'succeeded'
        // backend might auto-login after register
        const payload = action.payload || {}
        if (payload.token) state.token = payload.token
        if (payload.user) state.user = payload.user
        writeToken(state.token)
      })
      .addCase(register.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload?.message || action.error?.message
      })
  },
})

export const { logout } = authSlice.actions

export default authSlice.reducer
