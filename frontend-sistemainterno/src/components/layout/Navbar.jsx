import {
  Bell,
  Search,
  ChevronDown,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";

function Navbar() {
  const { user } = useAuth();

  const initials = user
    ? `${user.firstName?.charAt(0) || ""}${
        user.lastName?.charAt(0) || ""
      }`
    : "U";

  const fullName = user
    ? `${user.firstName} ${user.lastName}`
    : "Usuario";

  const roleName = user?.role || "Sin rol";

  return (
    <header
      className="
        sticky
        top-0
        z-40

        h-20

        bg-white/90
        backdrop-blur-md

        border-b
        border-slate-200

        px-8

        flex
        items-center
        justify-between
      "
    >
      {/* Lado izquierdo */}
      <div>
        <h2
          className="
            text-2xl
            font-semibold
            text-slate-800
          "
        >
          Dashboard
        </h2>

        <p
          className="
            text-sm
            text-slate-500
          "
        >
          Bienvenido al sistema PERUNEC
        </p>
      </div>

      {/* Lado derecho */}
      <div
        className="
          flex
          items-center
          gap-4
        "
      >
        {/* Buscador */}
        <div
          className="
            hidden
            md:flex
            items-center
            gap-2

            bg-slate-100

            px-4
            py-2

            rounded-xl
          "
        >
          <Search
            size={18}
            className="text-slate-500"
          />

          <input
            type="text"
            placeholder="Buscar..."
            className="
              bg-transparent
              outline-none
              text-sm
            "
          />
        </div>

        {/* Notificaciones */}
        <button
          className="
            relative

            h-10
            w-10

            flex
            items-center
            justify-center

            rounded-xl

            hover:bg-slate-100

            transition
          "
        >
          <Bell size={20} />

          <span
            className="
              absolute
              top-2
              right-2

              h-2
              w-2

              rounded-full
              bg-red-500
            "
          />
        </button>

        {/* Usuario */}
        <div
          className="
            flex
            items-center
            gap-3

            px-3
            py-2

            rounded-xl

            transition
          "
        >
          <div
            className="
              h-10
              w-10

              rounded-full

              bg-blue-600

              flex
              items-center
              justify-center

              text-white
              font-semibold
              uppercase
            "
          >
            {initials}
          </div>

          <div className="text-left">
            <p className="font-medium text-slate-800">
              {fullName}
            </p>

            <p className="text-sm text-slate-500">
              {roleName}
            </p>
          </div>

        </div>
      </div>
    </header>
  );
}

export default Navbar;