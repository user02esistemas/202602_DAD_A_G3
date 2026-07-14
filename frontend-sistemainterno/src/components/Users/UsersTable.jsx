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
  startIndex = 0,
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div
        className="
          hidden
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
          md:grid
        "
      >
        <span className="col-span-1">N°</span>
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
          users.map((user, index) => (
            <div
              key={user.id}
              className="
                grid
                grid-cols-1
                gap-4
                border-b
                border-slate-200
                px-6
                py-5
                transition
                hover:bg-slate-50
                md:grid-cols-12
                md:items-center
              "
            >
              {/* ID */}
              <div className="md:col-span-1">
                <span
                  className="
                    inline-flex
                    min-w-[52px]
                    text-sm
                    font-bold
                    text-slate-700
                  "
                >
                  {startIndex + index + 1}
                </span>
              </div>

              {/* Nombre */}
              <div className="md:col-span-3 min-w-0">
                <p className="font-semibold text-slate-900">
                  {user.firstName} {user.lastName}
                </p>
              </div>

              {/* Correo */}
              <div className="md:col-span-3 min-w-0">
                <p className="text-sm text-slate-600">
                  {user.email}
                </p>
              </div>

              {/* Rol */}
              <div className="md:col-span-2 min-w-0">
                <p className="text-sm text-slate-700">
                  {user.role}
                </p>
              </div>

              {/* Estado */}
              <div className="md:col-span-1">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    user.active
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {user.active ? "Activo" : "Inactivo"}
                </span>
              </div>

              {/* Acciones */}
              <div className="flex flex-wrap gap-2 md:col-span-2 md:justify-end">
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