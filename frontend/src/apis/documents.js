import axios from '../helper/axiosInstance'

export function getDocuments() {
  return axios.get('/api/v1/document')
}

export function getDocument(id) {
  return axios.get(`/api/v1/document/${id}`)
}

export function uploadDocument(formData, onUploadProgress) {
  // Let the browser set the Content-Type (with boundary) for multipart form data.
  return axios.post('/api/v1/document', formData, {
    onUploadProgress,
  })
}
