import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useUI } from "@/contexts/UIContext";

import logo from "@/assets/images/logo.png";

import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Truck,
  FolderTree,
  Award,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Image as ImageIcon,
  ClipboardList,
  BarChart2,
  FileText,
  MessageSquare
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";

const menu = [
  {
    name: "Dashboard Admin",
    path: "/admin",
    icon: LayoutDashboard,
  },
  {
    name: "Dashboard Cajero",
    path: "/personal/cajero",
    icon: LayoutDashboard,
  },
  {
    name: "Dashboard Almacenero",
    path: "/personal/almacenero",
    icon: LayoutDashboard,
  },
  {
    name: "Dashboard Repartidor",
    path: "/repartidor",
    icon: LayoutDashboard,
  },
  {
    name: "Pedidos a Entregar",
    path: "/repartidor/pedidos",
    icon: ClipboardList,
  },
  {
    name: "Usuarios",
    path: "/admin/users",
    icon: Users,
  },
  {
    name: "Productos",
    path: "/admin/products",
    icon: Package,
  },
  {
    name: "Carrusel",
    path: "/admin/carousel",
    icon: ImageIcon,
  },
  {
    name: "Proveedores",
    path: "/admin/suppliers",
    icon: Truck,
  },
  {
    name: "Categorias",
    path: "/admin/categories",
    icon: FolderTree,
  },
  {
    name: "Marcas",
    path: "/admin/brands",
    icon: Award,
  },
  {
    name: "Realizar Venta",
    path: "/shop",
    icon: ShoppingCart,
  },
  {
    name: "Historial de Ventas",
    path: "/personal/ventas",
    icon: FileText,
  },
  {
    name: "Buzón de Reclamos",
    path: "/admin/reclamos",
    icon: MessageSquare,
  },
  {
    name: "Buzón de Reclamos ",
    path: "/personal/reclamos",
    icon: MessageSquare,
  },
  {
    name: "Despachos y Envíos",
    path: "/admin/despachos",
    icon: Truck,
  },
  {
    name: "Pedidos Proveedores",
    path: "/admin/pedidos-proveedores",
    icon: Truck,
  },
  {
    name: "Recepción Mercadería",
    path: "/almacenero/recepcion",
    icon: Package,
  },
  {
    name: "Reportes de Ventas",
    path: "/admin/reportes",
    icon: BarChart2,
  },
  {
    name: "Preparación de Pedidos",
    path: "/almacenero/preparacion",
    icon: ClipboardList,
  },
];

function Sidebar() {
  const {
    sidebarCollapsed,
    toggleSidebar,
  } = useUI();

  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [subrole, setSubrole] = useState(() => localStorage.getItem("personal_subrole") || "cajero");

  useEffect(() => {
    const handleStorageChange = () => {
      setSubrole(localStorage.getItem("personal_subrole") || "cajero");
    };
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("subroleChange", handleStorageChange);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("subroleChange", handleStorageChange);
    };
  }, []);

  const handleLogout = () => {
    logout();
    localStorage.removeItem("personal_subrole");
    navigate("/login");
  };

  const role = user?.role?.toUpperCase();

  const filteredMenu = menu.filter((item) => {
    if (role === "ADMINISTRADOR") {
      if (item.path === "/shop") return false;
      if (item.path === "/repartidor") return false;
      if (item.path === "/repartidor/pedidos") return false;
      if (item.path === "/personal/cajero") return false;
      if (item.path === "/personal/almacenero") return false;
      if (item.path === "/almacenero/preparacion") return false;
      if (item.path === "/almacenero/recepcion") return false;
      if (item.path === "/personal/reclamos") return false; // Use admin version instead
      return true;
    }
    if (role === "CAJERO") {
      return (
        item.path === "/personal/cajero" || 
        item.path === "/shop" || 
        item.path === "/personal/ventas" || 
        item.path === "/personal/reclamos"
      );
    }
    if (role === "ALMACENERO") {
      return (
        item.path === "/personal/almacenero" ||
        item.path === "/almacenero/preparacion" ||
        item.path === "/admin/despachos" ||
        item.path === "/almacenero/recepcion"
      );
    }
    if (role === "PERSONAL") {
      if (subrole === "almacenero") {
        return (
          item.path === "/personal/almacenero" ||
          item.path === "/almacenero/preparacion" ||
          item.path === "/admin/despachos" ||
          item.path === "/almacenero/recepcion"
        );
      }
      return (
        item.path === "/personal/cajero" || 
        item.path === "/shop" || 
        item.path === "/personal/ventas" || 
        item.path === "/personal/reclamos"
      );
    }
    if (role === "REPARTIDOR") {
      return item.path === "/repartidor" || item.path === "/repartidor/pedidos";
    }
    return true;
  });

  return (
<aside
  className={`
    h-screen

    top-0

    relative

    bg-white
    text-slate-700

    border-r
    border-slate-200

    shadow-sm

    flex
    flex-col

    transition-[width]
    duration-500
    ease-in-out

    ${
      sidebarCollapsed
        ? "w-20"
        : "w-62.5"
    }
  `}
>
      {/* Botón abrir/cerrar */}
      <button
        onClick={toggleSidebar}
        className="
          absolute
          top-10
          -right-4
          z-45

          h-9
          w-9

          flex
          items-center
          justify-center

          rounded-full

          bg-slate-900
          text-white

          border
          border-slate-800

          shadow-lg

          hover:scale-110
          hover:shadow-xl

          transition-all
          duration-300
        "
      >
        {sidebarCollapsed ? (
          <PanelLeftOpen size={18} />
        ) : (
          <PanelLeftClose size={18} />
        )}
      </button>

      {/* Logo */}
      <div
        className={`
          border-b
          border-slate-200
          flex
          items-center
          justify-center
          px-4
          transition-all
          duration-300
          overflow-hidden
          ${
            sidebarCollapsed
              ? "h-0 opacity-0"
              : "h-20 opacity-100"
          }
        `}
      >
        <img
          src={logo}
          alt="PeruNec"
          className="
            h-11
            w-auto
            max-w-full
            object-contain
            select-none
          "
        />
      </div>

      {/* Selector de Subrol para Personal */}
      {role === "PERSONAL" && !sidebarCollapsed && (
        <div className="px-4 py-3 border-b border-slate-200">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Rol de Operación</p>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => {
                localStorage.setItem("personal_subrole", "cajero");
                window.dispatchEvent(new CustomEvent("subroleChange"));
                navigate("/personal/cajero");
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                subrole === "cajero"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Cajero
            </button>
            <button
              onClick={() => {
                localStorage.setItem("personal_subrole", "almacenero");
                window.dispatchEvent(new CustomEvent("subroleChange"));
                navigate("/personal/almacenero");
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                subrole === "almacenero"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Almacenero
            </button>
          </div>
        </div>
      )}

      {/* Menú */}
      <nav className="flex-1 px-2 py-4 overflow-y-auto min-h-0">
        {filteredMenu.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin" || item.path === "/repartidor" || item.path === "/personal/cajero" || item.path === "/personal/almacenero"}
              className={({ isActive }) =>
                `
                flex
                items-center
                ${
                  sidebarCollapsed
                    ? "justify-center"
                    : "justify-start"
                }

                px-3
                py-3
                rounded-xl
                mb-2

                transition-all
                duration-200

                ${
                  isActive
                    ? `
                      bg-slate-100
                      text-slate-900
                      font-semibold
                      shadow-sm
                    `
                    : `
                      text-slate-600
                      hover:bg-slate-100
                      hover:text-slate-900
                    `
                }
                `
              }
            >
              <Icon
                size={20}
                className="shrink-0"
              />

              <span
                className={`
                  ml-3
                  whitespace-nowrap
                  overflow-hidden
                  transition-all
                  duration-300
                  ${
                    sidebarCollapsed
                      ? "opacity-0 w-0"
                      : "opacity-100 w-auto"
                  }
                `}
              >
                {item.name}
              </span>
            </NavLink>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={handleLogout}
        className="
          flex
          items-center
          gap-3

          w-full
          px-3
          py-3

          text-slate-600
          hover:bg-slate-100
          hover:text-slate-900

          rounded-xl
          mb-4
          mx-2

          transition-all
          duration-200
        "
      >
        <LogOut size={20} />

        <span
          className={`
            whitespace-nowrap
            overflow-hidden
            transition-all
            duration-300
            ${
              sidebarCollapsed
                ? "opacity-0 w-0"
                : "opacity-100 w-auto"
            }
          `}
        >
          Cerrar sesión
        </span>
      </button>
    </aside>
  );
}

export default Sidebar;
