import axios from 'axios'
import { useAuthStore } from '../store/auth'

const client = axios.create({
  baseURL: '/api/v1',
})

client.interceptors.request.use((config) => {
  const user = useAuthStore.getState().currentUser
  if (user) {
    config.headers['X-User-Id'] = user.id
  }
  return config
})

export default client
