import { ArrowLeft, Edit3, Trash2 } from "lucide-react";
import { getImageUrl } from "@/utils/imageUrl";

function ProductDetail({
  product,
  onBack,
  onEdit,
  onDeactivate,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft size={18} />
          Volver a la tabla
        </button>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => onEdit(product)}
            className="inline-flex items-center gap-2 rounded-3xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Edit3 size={16} />
            Editar
          </button>

          {product.active && (
            <button
              type="button"
              onClick={() => onDeactivate(product)}
              className="inline-flex items-center gap-2 rounded-3xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              <Trash2 size={16} />
              Desactivar
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <div className="rounded-4xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="overflow-hidden rounded-4xl border border-slate-200 bg-slate-50">
            <img
              src={getImageUrl(product.imageUrl)}
              alt={product.name}
              className="h-full min-h-[320px] w-full object-cover"
            />
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <p className="text-sm font-semibold text-slate-500">
                Nombre
              </p>

              <h2 className="mt-1 text-3xl font-semibold text-slate-900">
                {product.name}
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm text-slate-500">SKU</p>

                <p className="mt-2 text-lg font-semibold text-slate-900">
                  {product.sku}
                </p>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Estado</p>

                <p className="mt-2 text-lg font-semibold text-slate-900">
                  {product.active
                    ? "Activo"
                    : "Inactivo"}
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Descripción
              </p>

              <p className="mt-2 text-slate-700">
                {product.description ||
                  "No hay descripción disponible."}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-4xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900">
            Detalles del producto
          </h3>

          <div className="mt-6 space-y-4 text-sm text-slate-700">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-slate-500">
                  Categoría
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {product.categoryName || "-"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">
                  Marca
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {product.brandName || "-"}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-slate-500">Stock</p>

                <p className="mt-1 font-semibold text-slate-900">
                  {product.stock}
                </p>
              </div>

              <div>
                <p className="text-slate-500">
                  Stock mínimo
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {product.minimumStock}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-slate-500">
                  Precio venta
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  S/ {product.salePrice}
                </p>
              </div>

              <div>
                <p className="text-slate-500">
                  Precio costo
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  S/ {product.costPrice}
                </p>
              </div>
            </div>

            <div>
              <p className="text-slate-500">
                Proveedor
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {product.supplierName ||
                  "Sin proveedor"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;