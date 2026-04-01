import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      const reqUrl = err.config?.url || ''
      const isAuthFlow = reqUrl.includes('/auth/login') || reqUrl.includes('/auth/verify-login-otp')
      const hasSession = !!localStorage.getItem('token')
      if (hasSession && !isAuthFlow) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export default api
