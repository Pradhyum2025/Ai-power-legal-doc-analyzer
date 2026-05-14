import axios from '../helper/axiosInstance'

export function createChat(payload) {
  return axios.post('/api/v1/chat-session', payload)
}

export function listChats() {
  return axios.get('/api/v1/chat-session')
}

export function getChat(id) {
  return axios.get(`/api/v1/chat-session/${id}`)
}

export function updateChatSession(id, payload) {
  return axios.patch(`/api/v1/chat-session/${id}`, payload)
}

export function deleteChatSession(id) {
  return axios.delete(`/api/v1/chat-session/${id}`)
}

export function sendMessage(payload) {
  return axios.post('/api/v1/chat', payload)
}
