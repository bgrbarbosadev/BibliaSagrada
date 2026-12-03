import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import ReaderPage from './pages/ReaderPage'
import { useReaderStore } from './store/useReaderStore'

// ao abrir o aplicativo, volta para onde a leitura parou
function Resume() {
  const last = useReaderStore.getState().lastLocation
  const path = last ? `/ler/${last.version}/${last.bookId}/${last.chapter}` : '/ler/ARC/GEN/1'
  return <Navigate to={path} replace />
}

export default function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/ler/:version/:book/:chapter" element={<ReaderPage />} />
          <Route path="*" element={<Resume />} />
        </Routes>
      </BrowserRouter>
    </>
  )
}
