import { BrowserRouter } from 'react-router-dom'
import { AppContent } from './app/AppContent'
import './App.css'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppContent />
    </BrowserRouter>
  )
}
