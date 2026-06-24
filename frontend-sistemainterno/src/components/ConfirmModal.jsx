import { motion } from "framer-motion";
import { AlertTriangle, Trash2 } from "lucide-react";

function ConfirmModal({
  title,
  description,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  onConfirm,
  onCancel,
  loading = false,
}) {
  return (
    <div className="fixed inset-0 z-9999 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative w-full max-w-lg overflow-hidden rounded-4xl bg-white shadow-[0_30px_100px_rgba(0,0,0,0.25)]"
      >
        <div className="bg-linear-to-r from-rose-500 via-red-500 to-orange-400 h-2" />

        <div className="p-8">
          <div className="flex items-start gap-5">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-linear-to-br from-rose-500 to-red-600 shadow-lg shadow-rose-500/30 text-white">
              <Trash2 size={34} />
            </div>

            <div className="flex-1">
              <h2 className="text-2xl font-bold text-slate-900">
                {title}
              </h2>
              <p className="mt-2 leading-7 text-slate-500">
                {description}
              </p>
            </div>
          </div>

          <div className="mt-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <AlertTriangle size={20} className="shrink-0 text-amber-600" />
            <p className="text-sm text-amber-800">
              Esta acción es permanente y no puede deshacerse.
            </p>
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 rounded-2xl border border-slate-200 bg-slate-100 py-3 font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 rounded-2xl bg-linear-to-r from-rose-600 to-red-600 py-3 font-semibold text-white shadow-lg shadow-rose-500/25 transition hover:scale-[1.02] disabled:opacity-50"
            >
              {loading ? "Cargando..." : confirmText}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default ConfirmModal;
