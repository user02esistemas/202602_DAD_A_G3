import { useState, useEffect } from "react";
import { ArrowLeft, Edit3, Trash2 } from "lucide-react";
import { getImageUrl } from "@/utils/imageUrl";

function ProductDetail({
  product,
  onBack,
  onEdit,
  onDeactivate,
}) {
  const [activeImage, setActiveImage] = useState(product.imageUrl);

  useEffect(() => {
    setActiveImage(product.imageUrl);
  }, [product]);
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
              src={getImageUrl(activeImage)}
              alt={product.name}
              className="h-full min-h-[320px] w-full object-cover transition-all duration-300"
            />
          </div>

          {/* Miniaturas de imágenes adicionales */}
          {product.images && product.images.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2.5">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(img.imageUrl)}
                  className={`relative h-16 w-16 overflow-hidden rounded-2xl border bg-white transition hover:scale-105 ${
                    activeImage === img.imageUrl ? "border-slate-800 ring-2 ring-slate-100" : "border-slate-200"
                  }`}
                >
                  <img
                    src={getImageUrl(img.imageUrl)}
                    alt="Miniatura"
                    className="h-full w-full object-cover"
                  />
                  {img.isPrimary && (
                    <span className="absolute bottom-0 left-0 right-0 bg-slate-900/80 text-[8px] font-bold text-white text-center py-0.5 uppercase tracking-wider">
                      Portada
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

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
                  S/ {product.regularPrice || product.salePrice}
                  {product.discountPercent > 0 && (
                    <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full ml-2">
                      S/ {product.salePrice} (-{product.discountPercent}%)
                    </span>
                  )}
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