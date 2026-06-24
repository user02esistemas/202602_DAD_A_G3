import { Routes, Route, Navigate } from "react-router-dom";

import AdminLayout from "@/layouts/AdminLayout";

import CategoriesPage from "@/pages/admin/CategoriesPage";
import DashboardPage from "@/pages/admin/DashboardPage";
import PersonalDashboardPage from "@/pages/admin/PersonalDashboardPage";
import RepartidorDashboardPage from "@/pages/admin/RepartidorDashboardPage";
import LoginPage from "@/pages/auth/LoginPage";
import SuppliersPage from "@/pages/admin/SuppliersPage";
import UsersPage from "@/pages/admin/UsersPage";
import BrandsPage from "@/pages/admin/BrandsPage";
import ProductsPage from "@/pages/admin/ProductsPage";
import CarouselPage from "@/pages/admin/CarouselPage";
import HomePage from "@/pages/ecommerce/HomePage";
import ProductDetailPage from "@/pages/ecommerce/ProductDetailPage";
import CartPage from "@/pages/ecommerce/CartPage";

import ProtectedRoute from "./ProtectedRoute";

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

      {/* ── Rutas para PERSONAL ───────────────────────────────── */}
      <Route
        path="/personal"
        element={
          <ProtectedRoute
            allowedRoles={["personal"]}
          >
            <AdminLayout>
              <PersonalDashboardPage />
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
