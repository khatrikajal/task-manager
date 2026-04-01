import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1e1e28', color: '#f0f0f5', border: '1px solid #2a2a38', fontFamily: 'Outfit, sans-serif' },
            success: { iconTheme: { primary: '#22c55e', secondary: '#1e1e28' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#1e1e28' } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
