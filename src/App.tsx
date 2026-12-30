import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router";
import Index from "./pages/Index";
import AdminLogin from "./pages/AdminLogin";
import AdminBookings from "./pages/admin/AdminBookings";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";
import AdminSchedule from "./pages/admin/AdminSchedule";
import AdminServices from "./pages/admin/AdminServices";
import Book from "./pages/Book";
import { HOME_SERVICE_URL } from "./constants/links";

const HomeServiceEstimate = lazy(() => import("./pages/HomeServiceEstimate"));

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/book" element={<Book />} />
        <Route
          path="/home-service"
          element={
            <Suspense
              fallback={
                <div className="min-h-svh bg-canvas">
                  <div
                    aria-hidden="true"
                    className="fixed top-0 inset-x-0 z-40 h-0.5 overflow-hidden pointer-events-none"
                  >
                    <div className="h-full w-1/3 bg-dark animate-loading-bar" />
                  </div>
                </div>
              }
            >
              <HomeServiceEstimate />
            </Suspense>
          }
        />
        <Route
          path="/home-service/estimate"
          element={<Navigate to={HOME_SERVICE_URL} replace />}
        />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminBookings />} />
          <Route path="schedule" element={<AdminSchedule />} />
          <Route path="services" element={<AdminServices />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
