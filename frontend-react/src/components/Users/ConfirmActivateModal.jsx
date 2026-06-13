import { motion } from "framer-motion";
import { CheckCircle2, AlertTriangle } from "lucide-react";

function ConfirmActivateModal({ userToActivate, saving, error, onCancel, onConfirm }) {
  if (!userToActivate) return null;

  return (
    <div
      className="
        fixed
        inset-0
        z-[9999]
        flex
        items-center
        justify-center
        bg-slate-950/85
        backdrop-blur-md
        p-4
      "
    >
      <motion.div
        initial={{
          opacity: 0,
          scale: 0.95,
          y: 20,
        }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
        }}
        exit={{
          opacity: 0,
          scale: 0.95,
        }}
        transition={{
          duration: 0.25,
        }}
        className="
          relative
          w-full
          max-w-xl
          overflow-hidden
          rounded-[32px]
          bg-white
          shadow-[0_30px_100px_rgba(0,0,0,0.25)]
        "
      >
        <div
          className="
            h-2
            bg-gradient-to-r
            from-emerald-500
            via-emerald-600
            to-slate-900
          "
        />

        <div className="p-8">
          <div className="flex items-start gap-5">
            <div
              className="
                h-20
                w-20
                rounded-3xl
                bg-gradient-to-br
                from-emerald-500
                to-emerald-600
                flex
                items-center
                justify-center
                text-white
                shadow-lg
                shadow-emerald-500/30
              "
            >
              <CheckCircle2 size={34} />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Activar usuario
              </h2>
              <p className="mt-2 text-slate-500 leading-7">
                El usuario recuperará acceso al sistema y podrá iniciar sesión de nuevo.
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center gap-4">
              <div
                className="
                  h-14
                  w-14
                  rounded-2xl
                  bg-slate-900
                  flex
                  items-center
                  justify-center
                  text-white
                  font-bold
                  text-lg
                "
              >
                {userToActivate.firstName?.charAt(0)}
                {userToActivate.lastName?.charAt(0)}
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  {userToActivate.firstName} {userToActivate.lastName}
                </p>
                <p className="text-sm text-slate-500">
                  {userToActivate.email}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <AlertTriangle size={20} className="shrink-0 text-emerald-600" />
            <p className="text-sm text-emerald-800">
              El usuario podrá ingresar nuevamente una vez activado desde el panel de administración.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mt-8 flex flex-col-reverse sm:flex-row gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="
                flex-1
                rounded-2xl
                border
                border-slate-200
                bg-slate-100
                py-3
                font-semibold
                text-slate-700
                transition-all
                hover:bg-slate-200
              "
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={saving}
              className="
                flex-1
                rounded-2xl
                bg-gradient-to-r
                from-emerald-600
                to-emerald-700
                py-3
                font-semibold
                text-white
                shadow-lg
                shadow-emerald-500/25
                transition-all
                hover:scale-[1.02]
                hover:shadow-xl
                disabled:cursor-not-allowed
                disabled:opacity-70
              "
            >
              {saving ? "Activando..." : "Sí, activar usuario"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default ConfirmActivateModal;
