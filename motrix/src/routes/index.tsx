import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import Landing from '../pages/Landing.tsx'
import PageLoader from '../components/BarLoader.tsx'

const Dashboard = lazy(() => import('../pages/Dashboard.tsx'))

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Home e Login compartilham o layout para a transição entre elas. */}
        <Route element={<Landing />}>
          <Route index />
          <Route path="login" />
        </Route>
        <Route
          path="/dashboard"
          element={
            <Suspense fallback={<PageLoader />}>
              <Dashboard />
            </Suspense>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
