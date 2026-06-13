import { motion } from "framer-motion";
import { Save, Package, X } from "lucide-react";
import { getImageUrl } from "@/utils/imageUrl";

function ProductFormModal({
  selectedProduct,
  form,
  categories,
  brands,
  suppliers,
  error,
  saving,
  onChange,
  onImageChange,
  onClose,
  onSubmit,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-4xl border border-slate-200 bg-white shadow-[0_32px_120px_rgba(15,23,42,0.22)]"
      >
        <div className="relative bg-linear-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-7 text-white sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-white shadow-lg shadow-slate-950/20">
              <Package size={30} />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                {selectedProduct ? "Editar producto" : "Crear producto"}
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Registra el producto con categoría, marca y proveedor.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center text-white transition hover:text-slate-100"
            aria-label="Cerrar modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="bg-white px-6 py-7 sm:px-8 sm:pb-9">
          {error && (
            <div className="mb-4 rounded-3xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-semibold text-slate-700">
                Nombre
              </label>
              <input
                name="name"
                value={form.name}
                onChange={onChange}
                placeholder="Nombre del producto"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-semibold text-slate-700">
                Descripción
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={onChange}
                rows={3}
                placeholder="Descripción breve del producto"
                className="w-full resize-none rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                SKU
              </label>
              <input
                name="sku"
                value={form.sku}
                onChange={onChange}
                placeholder="SKU único"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Imagen del producto
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={onImageChange}
                className="
      w-full
      rounded-3xl
      border
      border-slate-200
      bg-slate-50
      px-4
      py-3
      text-slate-900
      outline-none
      transition
      focus:border-slate-400
      focus:ring-2
      focus:ring-slate-100
    "
              />

              {selectedProduct?.imageUrl && (
                <img
                  src={getImageUrl(selectedProduct.imageUrl)}
                  alt={selectedProduct.name}
                  className="
      mt-3
      h-28
      w-28
      rounded-2xl
      border
      border-slate-200
      object-cover
    "
                />
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Precio de venta
              </label>
              <input
                name="salePrice"
                value={form.salePrice}
                onChange={onChange}
                placeholder="0.00"
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Precio de costo
              </label>
              <input
                name="costPrice"
                value={form.costPrice}
                onChange={onChange}
                placeholder="0.00"
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Stock
              </label>
              <input
                name="stock"
                value={form.stock}
                onChange={onChange}
                placeholder="0"
                type="number"
                min="0"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Stock mínimo
              </label>
              <input
                name="minimumStock"
                value={form.minimumStock}
                onChange={onChange}
                placeholder="0"
                type="number"
                min="0"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Categoría
              </label>
              <select
                name="categoryId"
                value={form.categoryId}
                onChange={onChange}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              >
                <option value="">Selecciona una categoría</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Marca
              </label>
              <select
                name="brandId"
                value={form.brandId}
                onChange={onChange}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              >
                <option value="">Selecciona una marca</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Proveedor
              </label>
              <select
                name="supplierId"
                value={form.supplierId || ""}
                onChange={onChange}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              >
                <option value="">Proveedor opcional</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.businessName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                {selectedProduct
                  ? "Actualiza los datos del producto y guárdalos"
                  : "Crea un producto para que se pueda vender y relacionar con inventario"}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-slate-900/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Save size={18} />
                {saving
                  ? "Guardando..."
                  : selectedProduct
                    ? "Actualizar"
                    : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default ProductFormModal;
