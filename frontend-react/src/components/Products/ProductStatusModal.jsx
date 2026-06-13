import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Package, Trash2 } from "lucide-react";

function ProductStatusModal({ product, mode, saving, error, onCancel, onConfirm }) {
  if (!product) return null;

  const isActivate = mode === "activate";

  return (
    <div className="fixed inset-0 z-9999 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative w-full max-w-xl overflow-hidden rounded-4xl bg-white shadow-[0_30px_100px_rgba(0,0,0,0.25)]"
      >
        <div className={`h-2 ${isActivate ? "bg-linear-to-r from-emerald-500 via-emerald-600 to-slate-900" : "bg-linear-to-r from-rose-500 via-red-500 to-orange-400"}`} />

        <div className="p-8">
          <div className="flex items-start gap-5">
            <div className={`flex h-20 w-20 items-center justify-center rounded-3xl text-white shadow-lg ${isActivate ? "bg-linear-to-br from-emerald-500 to-emerald-600 shadow-emerald-500/30" : "bg-linear-to-br from-rose-500 to-red-600 shadow-rose-500/30"}`}>
              {isActivate ? <CheckCircle2 size={34} /> : <Trash2 size={34} />}
            </div>

            <div className="flex-1">
              <h2 className="text-2xl font-bold text-slate-900">
                {isActivate ? "Activar producto" : "Desactivar producto"}
              </h2>
              <p className="mt-2 leading-7 text-slate-500">
                {isActivate
                  ? "El producto estará disponible nuevamente en el catálogo." 
                  : "El producto quedará inactivo y no podrá venderse."}
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
                <Package size={22} />
              </div>
              <div>
                <p className="font-semibold text-slate-900">{product.name}</p>
                <p className="text-sm text-slate-500">SKU: {product.sku}</p>
              </div>
            </div>
          </div>

          <div className={`mt-5 flex gap-3 rounded-2xl border p-4 ${isActivate ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
            <AlertTriangle size={20} className={`shrink-0 ${isActivate ? "text-emerald-600" : "text-amber-600"}`} />
            <p className={`text-sm ${isActivate ? "text-emerald-800" : "text-amber-800"}`}>
              Esta acción puede revertirse desde la lista de productos.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-2xl border border-slate-200 bg-slate-100 py-3 font-semibold text-slate-700 transition-all hover:bg-slate-200"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={saving}
              className={`flex-1 rounded-2xl py-3 font-semibold text-white shadow-lg transition-all hover:scale-[1.02] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70 ${isActivate ? "bg-linear-to-r from-emerald-600 to-emerald-700 shadow-emerald-500/25" : "bg-linear-to-r from-rose-600 to-red-600 shadow-rose-500/25"}`}
            >
              {saving ? (isActivate ? "Activando..." : "Desactivando...") : isActivate ? "Si, activar producto" : "Si, desactivar producto"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default ProductStatusModal;
