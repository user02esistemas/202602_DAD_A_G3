import { CheckCircle2, Eye, Power } from "lucide-react";
import { getImageUrl } from "@/utils/imageUrl";

function ProductsTable({
  products,
  loading,
  onViewDetails,
  onActivate,
  onDeactivate,
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div
        className="
          hidden
          xl:grid
          xl:grid-cols-12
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
        <span className="col-span-1">Imagen</span>
        <span className="col-span-2">Nombre</span>
        <span className="col-span-2">SKU</span>
        <span className="col-span-2">Categoría</span>
        <span className="col-span-1">Marca</span>
        <span className="col-span-1">Estado</span>
        <span className="col-span-1 text-center">Stock</span>
        <span className="col-span-1 text-right">Acciones</span>
      </div>

      <div>
        {loading ? (
          <div className="px-6 py-8 text-center text-slate-500">
            Cargando productos...
          </div>
        ) : products.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-500">
            No hay productos registrados.
          </div>
        ) : (
          products.map((product) => (
            <div
              key={product.id}
              className="
                grid
                grid-cols-1
                gap-4
                border-b
                border-slate-200
                px-6
                py-4
                transition
                hover:bg-slate-50
                xl:grid-cols-12
                xl:items-center
              "
            >
              <div className="xl:col-span-1">
                <span className="inline-flex min-w-[52px] text-sm font-bold text-slate-700">
                  {product.id}
                </span>
              </div>

              <div className="xl:col-span-1">
                <img
                  src={getImageUrl(product.imageUrl)}
                  alt={product.name}
                  loading="lazy"
                  className="
                    h-14
                    w-14
                    rounded-2xl
                    border
                    border-slate-200
                    object-cover
                  "
                />
              </div>

              <div className="xl:col-span-2 min-w-0">
                <p className="truncate font-semibold text-slate-900">
                  {product.name}
                </p>
              </div>

              <div className="xl:col-span-2 min-w-0 text-sm text-slate-600">
                <p className="truncate">
                  {product.sku}
                </p>
              </div>

              <div className="xl:col-span-2 min-w-0 text-sm text-slate-700">
                <p className="truncate">
                  {product.categoryName}
                </p>
              </div>

              <div className="xl:col-span-1 min-w-0 text-sm text-slate-700">
                <p className="truncate">
                  {product.brandName}
                </p>
              </div>

              <div className="xl:col-span-1">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    product.active
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {product.active
                    ? "Activo"
                    : "Inactivo"}
                </span>
              </div>

              <div className="xl:col-span-1 text-center">
                <span
                  className={`font-semibold ${
                    product.stock <=
                    product.minimumStock
                      ? "text-red-600"
                      : "text-slate-700"
                  }`}
                >
                  {product.stock}
                </span>
              </div>

              <div className="xl:col-span-1 flex justify-end gap-2">
                {product.active ? (
                  <button
                    type="button"
                    title="Desactivar producto"
                    onClick={() => onDeactivate?.(product)}
                    className="
                      inline-flex
                      h-10
                      w-10
                      items-center
                      justify-center
                      rounded-full
                      border
                      border-rose-200
                      bg-rose-50
                      text-rose-600
                      shadow-sm
                      transition
                      hover:bg-rose-100
                    "
                  >
                    <Power size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    title="Activar producto"
                    onClick={() => onActivate?.(product)}
                    className="
                      inline-flex
                      h-10
                      w-10
                      items-center
                      justify-center
                      rounded-full
                      border
                      border-emerald-200
                      bg-emerald-50
                      text-emerald-700
                      shadow-sm
                      transition
                      hover:bg-emerald-100
                    "
                  >
                    <CheckCircle2 size={16} />
                  </button>
                )}
                <button
                  type="button"
                  title="Ver detalle"
                  onClick={() =>
                    onViewDetails(product)
                  }
                  className="
                    inline-flex
                    h-10
                    w-10
                    items-center
                    justify-center
                    rounded-full
                    bg-slate-900
                    text-white
                    shadow-sm
                    transition
                    hover:bg-slate-800
                  "
                >
                  <Eye size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ProductsTable;