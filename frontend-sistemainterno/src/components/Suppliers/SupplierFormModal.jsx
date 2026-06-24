import { motion } from "framer-motion";
import { Save, Truck, X } from "lucide-react";
import { MultiSelectPickerButton } from "@/components/common/MultiSelectPickerModal";


function SupplierFormModal({
  selectedSupplier,
  form,
  categories = [],
  error,
  saving,
  onChange,
  onCategoryToggle,
  onClose,
  onSubmit,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-4xl border border-slate-200 bg-white shadow-[0_32px_120px_rgba(15,23,42,0.22)]"
      >
        <div className="relative bg-linear-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-7 text-white sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-white shadow-lg shadow-slate-950/20">
              <Truck size={30} />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                {selectedSupplier ? "Editar proveedor" : "Crear proveedor"}
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Registra los datos comerciales y de contacto del proveedor.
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

          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-slate-700">
                Razon social
              </label>
              <input
                name="businessName"
                value={form.businessName}
                onChange={onChange}
                placeholder="Empresa proveedora S.A.C."
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                RUC / Documento
              </label>
              <input
                name="taxId"
                value={form.taxId}
                onChange={onChange}
                placeholder="20600000000"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Contacto
              </label>
              <input
                name="contactName"
                value={form.contactName}
                onChange={onChange}
                placeholder="Nombre del contacto"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Telefono
              </label>
              <input
                name="phone"
                value={form.phone}
                onChange={onChange}
                placeholder="+51 999 999 999"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Correo
              </label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={onChange}
                placeholder="ventas@proveedor.com"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-slate-700">
                Direccion
              </label>
              <textarea
                name="address"
                value={form.address}
                onChange={onChange}
                rows={3}
                placeholder="Direccion fiscal o almacen principal"
                className="w-full resize-none rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <MultiSelectPickerButton
                label="Categorías que provee"
                items={categories}
                selectedIds={form.categoryIds || []}
                getItemId={(c) => c.id}
                getItemLabel={(c) => c.name}
                onToggle={(id) => onCategoryToggle(id)}
                onClear={() => (form.categoryIds || []).forEach((id) => onCategoryToggle(id))}
              />
            </div>

            <div className="flex flex-col gap-3 md:col-span-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                {selectedSupplier
                  ? "Actualiza los datos y guarda los cambios"
                  : "Crea un proveedor para asociarlo a productos"}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-slate-900/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Save size={18} />
                {saving ? "Guardando..." : selectedSupplier ? "Actualizar" : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default SupplierFormModal;
