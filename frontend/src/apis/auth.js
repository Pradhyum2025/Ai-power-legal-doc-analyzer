import axios from '../helper/axiosInstance'

export function register(payload) {
  return axios.post('/api/v1/auth/register', payload)
}

export function login(email, password) {
  return axios.post('/api/v1/auth/login', { email, password })
}

export function getProfile() {
  return axios.get('/api/v1/auth/profile')
}

export function logout() {
  return axios.post('/api/v1/auth/logout')
}
