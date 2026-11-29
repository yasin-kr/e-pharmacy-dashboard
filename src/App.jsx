import { useTranslation } from "./i18n/useTranslation";
import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { DataProvider } from "./context/DataContext";
import SharedLayout from "./components/SharedLayout";
import { LoadingState } from "./components/Table";

const LoginPage = lazy(() => import("./pages/LoginPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const AllProductsPage = lazy(() => import("./pages/AllProductsPage"));
const AllSuppliersPage = lazy(() => import("./pages/AllSuppliersPage"));
const CustomersDataPage = lazy(() => import("./pages/CustomersDataPage"));
const AllOrdersPage = lazy(() => import("./pages/AllOrdersPage"));

function ProtectedRoute() {
  const { t, errorText, locale } = useTranslation();
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState label={t("Restoring your session…")} />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return (
    <DataProvider>
      <Outlet />
    </DataProvider>
  );
}

export default function App() {
  const { t, errorText, locale } = useTranslation();
  return (
    <Suspense fallback={<LoadingState label={t("Loading your workspace…")} />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<SharedLayout />}>
            <Route index element={<Navigate to="/home" replace />} />
            <Route path="home" element={<DashboardPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="orders" element={<AllOrdersPage />} />
            <Route path="products" element={<AllProductsPage />} />
            <Route path="suppliers" element={<AllSuppliersPage />} />
            <Route path="customers" element={<CustomersDataPage />} />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
