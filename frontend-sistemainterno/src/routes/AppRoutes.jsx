import { Routes, Route, Navigate } from "react-router-dom";

import AdminLayout from "@/layouts/AdminLayout";

import CategoriesPage from "@/pages/admin/CategoriesPage";
import DashboardPage from "@/pages/admin/DashboardPage";
import CajeroDashboardPage from "@/pages/admin/CajeroDashboardPage";
import AlmaceneroDashboardPage from "@/pages/admin/AlmaceneroDashboardPage";
import RepartidorDashboardPage from "@/pages/admin/RepartidorDashboardPage";
import DespachosPage from "@/pages/admin/DespachosPage";
import AlmaceneroPreparacionPage from "@/pages/admin/AlmaceneroPreparacionPage";
import LoginPage from "@/pages/auth/LoginPage";
import SuppliersPage from "@/pages/admin/SuppliersPage";
import UsersPage from "@/pages/admin/UsersPage";
import BrandsPage from "@/pages/admin/BrandsPage";
import ProductsPage from "@/pages/admin/ProductsPage";
import CarouselPage from "@/pages/admin/CarouselPage";
import SalesAnalyticsPage from "@/pages/admin/SalesAnalyticsPage";
import HomePage from "@/pages/ecommerce/HomePage";
import ProductDetailPage from "@/pages/ecommerce/ProductDetailPage";
import CartPage from "@/pages/ecommerce/CartPage";
import CajeroSalesHistoryPage from "@/pages/admin/CajeroSalesHistoryPage";
import ClaimsPage from "@/pages/admin/ClaimsPage";
import SupplierOrdersPage from "@/pages/admin/SupplierOrdersPage";
import AlmaceneroReceptionPage from "@/pages/admin/AlmaceneroReceptionPage";

import ProtectedRoute from "./ProtectedRoute";

const PersonalRedirect = () => {
  const subrole = localStorage.getItem("personal_subrole") || "cajero";
  return <Navigate to={`/personal/${subrole}`} replace />;
};

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={<LoginPage />}
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <DashboardPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <UsersPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/suppliers"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <SuppliersPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/products"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <ProductsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/categories"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <CategoriesPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/brands"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <BrandsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/carousel"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <CarouselPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/despachos"
        element={
          <ProtectedRoute
            allowedRoles={["administrador", "almacenero", "personal"]}
          >
            <AdminLayout>
              <DespachosPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/reportes"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <SalesAnalyticsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/pedidos-proveedores"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <SupplierOrdersPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/reclamos"
        element={
          <ProtectedRoute
            allowedRoles={["administrador"]}
          >
            <AdminLayout>
              <ClaimsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      {/* ── Rutas para PERSONAL ───────────────────────────────── */}
      <Route
        path="/personal"
        element={<PersonalRedirect />}
      />

      <Route
        path="/personal/cajero"
        element={
          <ProtectedRoute
            allowedRoles={["cajero", "personal", "administrador"]}
          >
            <AdminLayout>
              <CajeroDashboardPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/personal/ventas"
        element={
          <ProtectedRoute
            allowedRoles={["cajero", "personal", "administrador"]}
          >
            <AdminLayout>
              <CajeroSalesHistoryPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/personal/reclamos"
        element={
          <ProtectedRoute
            allowedRoles={["cajero", "personal", "administrador"]}
          >
            <AdminLayout>
              <ClaimsPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/personal/almacenero"
        element={
          <ProtectedRoute
            allowedRoles={["almacenero", "personal", "administrador"]}
          >
            <AdminLayout>
              <AlmaceneroDashboardPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/almacenero/preparacion"
        element={
          <ProtectedRoute
            allowedRoles={["administrador", "almacenero", "personal"]}
          >
            <AdminLayout>
              <AlmaceneroPreparacionPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/almacenero/recepcion"
        element={
          <ProtectedRoute
            allowedRoles={["administrador", "almacenero", "personal"]}
          >
            <AdminLayout>
              <AlmaceneroReceptionPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      {/* ── Rutas para REPARTIDOR ─────────────────────────────── */}
      <Route
        path="/repartidor"
        element={
          <ProtectedRoute
            allowedRoles={["repartidor"]}
          >
            <AdminLayout>
              <RepartidorDashboardPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/repartidor/pedidos"
        element={
          <ProtectedRoute
            allowedRoles={["repartidor"]}
          >
            <AdminLayout>
              <RepartidorDashboardPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/shop"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <HomePage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/shop/product/:id"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <ProductDetailPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/shop/cart"
        element={
          <ProtectedRoute>
            <AdminLayout>
              <CartPage />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/"
        element={
          <Navigate to="/login" />
        }
      />

      <Route
        path="*"
        element={
          <div className="min-h-screen flex items-center justify-center">
            <h1 className="text-3xl font-bold">
              404 - Pagina no encontrada
            </h1>
          </div>
        }
      />
    </Routes>
  );
}

export default AppRoutes;
