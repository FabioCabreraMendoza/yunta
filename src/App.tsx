import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { Layout } from './components/Layout'
import { StoreProvider } from './lib/store'
import AppToday from './pages/AppToday'
import ClientDetail from './pages/ClientDetail'
import ImportPage from './pages/ImportPage'
import Landing from './pages/Landing'
import NotFound from './pages/NotFound'
import PlansPage from './pages/PlansPage'
import RoiPage from './pages/RoiPage'

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Landing />} />
            <Route path="app" element={<AppShell />}>
              <Route index element={<AppToday />} />
              <Route path="cliente/:id" element={<ClientDetail />} />
              <Route path="importar" element={<ImportPage />} />
            </Route>
            <Route path="roi" element={<RoiPage />} />
            <Route path="planes" element={<PlansPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </StoreProvider>
  )
}
