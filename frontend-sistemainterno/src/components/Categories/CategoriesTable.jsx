import { CheckCircle2, Edit3, Tag, Trash2 } from "lucide-react";
import { getImageUrl } from "@/utils/imageUrl";

function CategoriesTable({
  categories,
  loading,
  onEdit,
  onDeactivate,
  onActivate,
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="hidden grid-cols-12 gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4 text-sm font-semibold text-slate-600 md:grid">
        <span className="col-span-1">ID</span>
        <span className="col-span-2">Imagen</span>
        <span className="col-span-3">Categoría</span>
        <span className="col-span-2">Estado</span>
        <span className="col-span-4 text-right">Acciones</span>
      </div>

      <div>
        {loading ? (
          <div className="px-6 py-8 text-center text-slate-500">
            Cargando categorías...
          </div>
        ) : categories.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-500">
            No hay categorías registradas.
          </div>
        ) : (
          categories.map((category) => (
            <div
              key={category.id}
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
                  {category.id}
                </span>
              </div>

              {/* Imagen */}
              <div className="md:col-span-2">
                <img
                  src={getImageUrl(category.imageUrl)}
                  alt={category.name}
                  loading="lazy"
                  className="
                    h-12
                    w-12
                    rounded-xl
                    border
                    border-slate-200
                    object-cover
                  "
                />
              </div>

              {/* Categoría */}
              <div className="flex items-center gap-3 md:col-span-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {category.name}
                  </p>
                </div>
              </div>

              {/* Estado */}
              <div className="md:col-span-2">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    category.active
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {category.active ? "Activo" : "Inactivo"}
                </span>
              </div>

              {/* Acciones */}
              <div className="flex flex-wrap gap-2 md:col-span-4 md:justify-end">
                {category.active ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onEdit(category)}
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
                        font-semibold
                        text-slate-600
                        transition
                        hover:border-slate-300
                        hover:bg-slate-50
                      "
                    >
                      <Edit3 size={16} />
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeactivate(category)}
                      className="
                        inline-flex
                        items-center
                        gap-2
                        rounded-3xl
                        bg-rose-600
                        px-4
                        py-2
                        text-sm
                        font-semibold
                        text-white
                        shadow-sm
                        shadow-rose-500/20
                        transition
                        hover:bg-rose-700
                      "
                    >
                      <Trash2 size={16} />
                      Desactivar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onActivate(category)}
                    className="
                      inline-flex
                      items-center
                      gap-2
                      rounded-3xl
                      bg-emerald-600
                      px-4
                      py-2
                      text-sm
                      font-semibold
                      text-white
                      shadow-sm
                      shadow-emerald-500/20
                      transition
                      hover:bg-emerald-700
                    "
                  >
                    <CheckCircle2 size={16} />
                    Activar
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

export default CategoriesTable;