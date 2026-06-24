import { motion } from "framer-motion";
import { Save, X, Image as ImageIcon } from "lucide-react";
import { getImageUrl } from "@/utils/imageUrl";
import { SelectPickerButton } from "@/components/common/SelectPickerModal";

function CarouselFormModal({
  selectedSlide,
  form,
  categories = [],
  error,
  saving,
  onChange,
  onImageChange,
  imageFile,
  onClose,
  onSubmit,
}) {
  // Calcula la categoría seleccionada a partir del link actual
  const selectedCategoryId = (() => {
    if (!form.link) return "";
    const match = categories.find(
      (c) => `/productos?categoria=${c.name}` === form.link
    );
    return match ? String(match.id) : "";
  })();

  const handleCategorySelect = (id) => {
    if (!id) {
      onChange({ target: { name: "link", value: "" } });
      return;
    }
    const cat = categories.find((c) => String(c.id) === String(id));
    if (cat) {
      onChange({ target: { name: "link", value: `/productos?categoria=${cat.name}` } });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-4xl border border-slate-200 bg-white shadow-[0_32px_120px_rgba(15,23,42,0.22)]"
      >
        {/* Header */}
        <div className="relative bg-linear-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-7 text-white sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-white shadow-lg shadow-slate-950/20">
              <ImageIcon size={30} />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                {selectedSlide ? "Editar Banner" : "Nuevo Banner"}
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Configura una diapositiva para el carrusel de inicio del e-commerce.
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

        {/* Content */}
        <div className="bg-white px-6 py-7 sm:px-8 sm:pb-9">
          {error && (
            <div className="mb-4 rounded-3xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            {/* Título */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Título
              </label>
              <input
                name="title"
                value={form.title}
                onChange={onChange}
                placeholder="Título principal del banner"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400"
              />
            </div>

            {/* Subtítulo */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Subtítulo
              </label>
              <input
                name="subtitle"
                value={form.subtitle}
                onChange={onChange}
                placeholder="Descripción o subtítulo secundario"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400"
              />
            </div>

            {/* Enlace — selector de categoría con modal */}
            <SelectPickerButton
              label="Categoría a redireccionar"
              items={categories}
              value={selectedCategoryId}
              getItemId={(c) => c.id}
              getItemLabel={(c) => c.name}
              placeholder="Selecciona una categoría"
              onChange={handleCategorySelect}
            />


            <div className="grid gap-4 sm:grid-cols-2">
              {/* Orden */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">
                  Orden de aparición
                </label>
                <input
                  name="orderIndex"
                  type="number"
                  min="0"
                  value={form.orderIndex}
                  onChange={onChange}
                  placeholder="0"
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400"
                />
              </div>

              {/* Activo Checkbox */}
              <div className="flex items-center gap-3 pt-8">
                <input
                  name="active"
                  id="active"
                  type="checkbox"
                  checked={form.active === true || form.active === "true"}
                  onChange={(e) => onChange({ target: { name: "active", value: e.target.checked } })}
                  className="h-5 w-5 rounded border-slate-200 text-slate-900 focus:ring-slate-100"
                />
                <label htmlFor="active" className="text-sm font-semibold text-slate-700 cursor-pointer select-none">
                  ¿Mostrar en la Tienda?
                </label>
              </div>
            </div>

            {/* Imagen de Fondo */}
            <div className="space-y-3 rounded-3xl border border-slate-100 bg-slate-50/50 p-4">
              <label className="text-sm font-semibold text-slate-800">
                Imagen de Fondo
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={onImageChange}
                className="w-full text-xs text-slate-500 file:mr-3 file:rounded-2xl file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
              />

              {imageFile ? (
                <div className="relative h-40 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <img
                    src={URL.createObjectURL(imageFile)}
                    alt="Nueva vista previa"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                    <span className="text-xs font-bold text-white uppercase tracking-wider bg-violet-600/90 px-3 py-1 rounded-full">Nueva</span>
                  </div>
                </div>
              ) : selectedSlide?.imageUrl ? (
                <div className="relative h-40 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <img
                    src={getImageUrl(selectedSlide.imageUrl)}
                    alt="Imagen actual"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                    <span className="text-xs font-bold text-white uppercase tracking-wider bg-slate-900/80 px-3 py-1 rounded-full">Actual</span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Acciones */}
            <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Carga una imagen premium de banner para atraer visitas.
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-slate-900/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Save size={18} />
                {saving ? "Guardando..." : selectedSlide ? "Actualizar" : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default CarouselFormModal;
