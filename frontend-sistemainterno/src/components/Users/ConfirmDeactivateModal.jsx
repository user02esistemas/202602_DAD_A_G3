import { motion } from "framer-motion";
import { Trash2, AlertTriangle } from "lucide-react";

function ConfirmDeactivateModal({
  userToDeactivate,
  saving,
  error,
  onCancel,
  onConfirm,
}) {
  if (!userToDeactivate) return null;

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
        {/* Header decorativo */}
        <div
          className="
            h-2
            bg-gradient-to-r
            from-rose-500
            via-red-500
            to-orange-400
          "
        />

        <div className="p-8">
          {/* Cabecera */}
          <div className="flex items-start gap-5">
            <div
              className="
                h-20
                w-20
                rounded-3xl

                bg-gradient-to-br
                from-rose-500
                to-red-600

                flex
                items-center
                justify-center

                text-white

                shadow-lg
                shadow-rose-500/30
              "
            >
              <Trash2 size={34} />
            </div>

            <div className="flex-1">
              <h2
                className="
                  text-2xl
                  font-bold
                  text-slate-900
                "
              >
                Desactivar usuario
              </h2>

              <p
                className="
                  mt-2
                  text-slate-500
                  leading-7
                "
              >
                El usuario perderá acceso al sistema,
                pero toda su información permanecerá
                almacenada de forma segura.
              </p>
            </div>
          </div>

          {/* Usuario */}
          <div
            className="
              mt-8

              rounded-3xl

              border
              border-slate-200

              bg-slate-50

              p-5
            "
          >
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
                {userToDeactivate.firstName?.charAt(0)}
                {userToDeactivate.lastName?.charAt(0)}
              </div>

              <div>
                <p
                  className="
                    font-semibold
                    text-slate-900
                  "
                >
                  {userToDeactivate.firstName}{" "}
                  {userToDeactivate.lastName}
                </p>

                <p
                  className="
                    text-sm
                    text-slate-500
                  "
                >
                  {userToDeactivate.email}
                </p>
              </div>
            </div>
          </div>

          {/* Advertencia */}
          <div
            className="
              mt-5

              flex
              gap-3

              rounded-2xl

              border
              border-amber-200

              bg-amber-50

              p-4
            "
          >
            <AlertTriangle
              size={20}
              className="
                shrink-0
                text-amber-600
              "
            />

            <p
              className="
                text-sm
                text-amber-800
              "
            >
              Esta acción puede revertirse posteriormente
              reactivando el usuario desde el panel de
              administración.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div
              className="
                mt-5

                rounded-2xl

                border
                border-red-200

                bg-red-50

                px-4
                py-3

                text-sm
                text-red-700
              "
            >
              {error}
            </div>
          )}

          {/* Botones */}
          <div
            className="
              mt-8

              flex
              flex-col-reverse
              sm:flex-row

              gap-3
            "
          >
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
                from-rose-600
                to-red-600

                py-3

                font-semibold
                text-white

                shadow-lg
                shadow-rose-500/25

                transition-all

                hover:scale-[1.02]
                hover:shadow-xl

                disabled:cursor-not-allowed
                disabled:opacity-70
              "
            >
              {saving
                ? "Desactivando..."
                : "Sí, desactivar usuario"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default ConfirmDeactivateModal;