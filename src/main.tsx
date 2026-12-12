import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { LangProvider } from './lib/i18n'
import { seedDatabase } from './db/seed'
import './styles.css'

async function boot() {
  await seedDatabase()
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <LangProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </LangProvider>
    </React.StrictMode>
  )
}

boot()
