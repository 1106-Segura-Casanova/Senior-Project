/* Purpose: Starts the app*/
/* Directly from Vite github with the exception of firebase import. github repo : https://github.com/vitejs/vite/blob/e4ad62ba6523e889f988b6e882d9d81be7f26711/packages/create-vite/template-react/src/main.jsx#L1-L10*/
import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter} from 'react-router-dom'
import './index.css'
import "./styles/public.css"
import "./styles/shell.css"
import "./styles/assessment.css"
import "./config/firebase"
import App from "./App.jsx"
import {AuthProvider} from './context/AuthContext'
import {LibraryProvider} from './context/LibraryContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LibraryProvider>
          <App/>
        </LibraryProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
