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
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";

const menu = [
  {
    name: "Dashboard",
    path: "/admin",
    icon: LayoutDashboard,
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
];

function Sidebar() {
  const {
    sidebarCollapsed,
    toggleSidebar,
  } = useUI();

  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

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
          transition-all
          duration-300
          overflow-hidden
          ${
            sidebarCollapsed
              ? "h-0 opacity-0"
              : "h-24 opacity-100"
          }
        `}
      >
        <img
          src={logo}
          alt="PERUNEC"
          className="
            h-80
            w-auto
            object-contain
            select-none
          "
        />
      </div>

      {/* Menú */}
      <nav className="flex-1 px-2 py-4">
        {menu.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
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
