// lib/axios.ts

import axios from "axios";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  // Do not set Content-Type here so the browser can set multipart boundaries for FormData
  withCredentials: true,
});

// Attach Authorization header from localStorage at request time
axiosInstance.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('lexisguard_token')
    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }
  } catch (e) {
    // ignore
  }
  return config
}, (error) => Promise.reject(error))

export default axiosInstance;