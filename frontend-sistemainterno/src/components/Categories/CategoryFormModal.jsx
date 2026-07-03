import { motion } from "framer-motion";
import { Save, Tag, X, Image } from "lucide-react";
import { MultiSelectPickerButton } from "@/components/common/MultiSelectPickerModal";
import { getImageUrl } from "../../utils/imageUrl";

function CategoryFormModal({
  selectedCategory,
  form,
  brands = [],
  onBrandToggle,
  error,
  saving,
  imageFile,
  onImageChange,
  onChange,
  onClose,
  onSubmit,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="relative w-full max-w-2xl overflow-hidden rounded-4xl border border-slate-200 bg-white shadow-[0_32px_120px_rgba(15,23,42,0.22)]"
      >
        <div className="relative bg-linear-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-7 text-white sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-white shadow-lg shadow-slate-950/20">
              <Tag size={30} />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                {selectedCategory ? "Editar categoria" : "Crear categoria"}
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Organiza los productos por familias o lineas de venta.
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

          <form onSubmit={onSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Nombre
              </label>
              <input
                name="name"
                value={form.name}
                onChange={onChange}
                placeholder="Ej. Componentes, Perifericos, Laptops"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            {/* Imagen de la Categoría */}
            <div className="space-y-3 rounded-3xl border border-slate-100 bg-slate-50/50 p-4">
              <label className="text-sm font-semibold text-slate-800">
                Imagen de la Categoría
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={onImageChange}
                className="w-full text-xs text-slate-500 file:mr-3 file:rounded-2xl file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
              />

              {imageFile ? (
                <div className="relative h-28 w-28 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <img
                    src={URL.createObjectURL(imageFile)}
                    alt="Nueva imagen de categoría"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white uppercase tracking-wider bg-violet-600/90 px-2 py-0.5 rounded-full">Nueva</span>
                  </div>
                </div>
              ) : selectedCategory?.imageUrl ? (
                <div className="relative h-28 w-28 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <img
                    src={getImageUrl(selectedCategory.imageUrl)}
                    alt="Imagen actual"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white uppercase tracking-wider bg-slate-900/80 px-2 py-0.5 rounded-full">Actual</span>
                  </div>
                </div>
              ) : null}
            </div>

            <MultiSelectPickerButton
              label="Marcas asociadas"
              items={brands}
              selectedIds={form.brandIds || []}
              getItemId={(b) => b.id}
              getItemLabel={(b) => b.name}
              onToggle={(id) => onBrandToggle(id, !(form.brandIds || []).includes(id))}
              onClear={() => (form.brandIds || []).forEach((id) => onBrandToggle(id, false))}
            />


            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
              <p className="text-sm text-slate-500">
                {selectedCategory
                  ? "Actualiza el nombre y guarda los cambios"
                  : "Crea una categoria para clasificar productos"}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-slate-900/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Save size={18} />
                {saving ? "Guardando..." : selectedCategory ? "Actualizar" : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default CategoryFormModal;
