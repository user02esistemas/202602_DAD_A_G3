import {
  Edit3,
  Trash2,
  CheckCircle2,
} from "lucide-react";

function UsersTable({
  users,
  loading,
  onEdit,
  onDeactivate,
  onActivate,
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div
        className="
          grid
          grid-cols-12
          gap-4
          border-b
          border-slate-200
          bg-slate-50
          px-6
          py-4
          text-sm
          font-semibold
          text-slate-600
        "
      >
        <span className="col-span-1">ID</span>
        <span className="col-span-3">Nombre</span>
        <span className="col-span-3">Correo</span>
        <span className="col-span-2">Rol</span>
        <span className="col-span-1">Estado</span>
        <span className="col-span-2 text-right">
          Acciones
        </span>
      </div>

      <div>
        {loading ? (
          <div className="px-6 py-8 text-center text-slate-500">
            Cargando usuarios...
          </div>
        ) : users.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-500">
            No hay usuarios registrados.
          </div>
        ) : (
          users.map((user) => (
            <div
              key={user.id}
              className="
                grid
                grid-cols-12
                gap-4
                items-center
                border-b
                border-slate-200
                px-6
                py-4
                transition
                hover:bg-slate-50
              "
            >
              {/* ID */}
              <div className="col-span-1">
                <span
                  className="
                    inline-flex
                    items-center
                    justify-center
                    rounded-xl
                    bg-slate-100
                    px-3
                    py-1
                    text-sm
                    font-bold
                    text-slate-700
                  "
                >
                  #{user.id}
                </span>
              </div>

              {/* Nombre */}
              <div className="col-span-3 min-w-0">
                <p className="truncate font-semibold text-slate-900">
                  {user.firstName} {user.lastName}
                </p>
              </div>

              {/* Correo */}
              <div className="col-span-3 min-w-0">
                <p className="truncate text-slate-600">
                  {user.email}
                </p>
              </div>

              {/* Rol */}
              <div className="col-span-2 min-w-0">
                <p className="truncate text-slate-700">
                  {user.role}
                </p>
              </div>

              {/* Estado */}
              <div className="col-span-1">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    user.active
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {user.active
                    ? "Activo"
                    : "Inactivo"}
                </span>
              </div>

              {/* Acciones */}
              <div className="col-span-2 flex justify-end gap-2">
                {user.active ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onEdit(user)}
                      className="
                        inline-flex
                        items-center
                        gap-2
                        rounded-2xl
                        border
                        border-slate-200
                        bg-white
                        px-3
                        py-2
                        text-sm
                        font-medium
                        text-slate-600
                        transition
                        hover:border-slate-300
                        hover:bg-slate-50
                      "
                    >
                      <Edit3 size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeactivate(user)}
                      className="
                        inline-flex
                        items-center
                        gap-2
                        rounded-2xl
                        bg-rose-600
                        px-3
                        py-2
                        text-white
                        transition
                        hover:bg-rose-700
                      "
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onActivate(user)}
                    className="
                      inline-flex
                      items-center
                      gap-2
                      rounded-2xl
                      bg-emerald-600
                      px-3
                      py-2
                      text-white
                      transition
                      hover:bg-emerald-700
                    "
                  >
                    <CheckCircle2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default UsersTable;