import axios from '../helper/axiosInstance'

export function getDashboard() {
  return axios.get('/api/v1/dashboard')
}
