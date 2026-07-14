import { motion } from "framer-motion";
import { ShieldCheck, X, Save, UserPlus } from "lucide-react";

function UserFormModal({
  selectedUser,
  form,
  roles,
  error,
  saving,
  onChange,
  onClose,
  onSubmit,
}) {
  const selectedRole = roles.find((r) => String(r.id) === String(form.roleId));
  const isRepartidor = selectedRole?.name?.toUpperCase() === "REPARTIDOR";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="relative w-full max-w-3xl overflow-hidden rounded-4xl border border-slate-200 bg-white shadow-[0_32px_120px_rgba(15,23,42,0.22)]"
      >
        <div className="absolute top-0 left-1/2 h-14 w-40 -translate-x-1/2 rounded-b-full bg-linear-to-r from-slate-900 via-slate-700 to-slate-900 opacity-15" />
        <div className="relative bg-linear-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-7 text-white shadow-inner shadow-slate-900/20 sm:px-8 sm:py-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-white shadow-lg shadow-slate-950/20">
                <ShieldCheck size={30} />
              </div>
              <div>
                <p className="text-2xl font-semibold tracking-tight">
                  {selectedUser ? "Editar usuario" : "Crear usuario"}
                </p>
                <p className="mt-1 text-slate-300 text-sm leading-6">
                  Completa los datos para {selectedUser ? "actualizar" : "crear"} un usuario con estilo.
                </p>
              </div>
            </div>
            <div />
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
            <div className="mb-4 rounded-3xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Nombre</label>
              <input
                name="firstName"
                value={form.firstName}
                onChange={onChange}
                placeholder="Nombres"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Apellido</label>
              <input
                name="lastName"
                value={form.lastName}
                onChange={onChange}
                placeholder="Apellidos"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Correo electrónico</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={onChange}
                placeholder="correo@empresa.com"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Contraseña</label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={onChange}
                placeholder={selectedUser ? "Dejar en blanco para mantener" : "******"}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-slate-700">Rol</label>
              <select
                name="roleId"
                value={form.roleId}
                onChange={onChange}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              >
                <option value="">Seleccione un rol</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>

            {isRepartidor && (
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-semibold text-slate-700">Celular del Repartidor</label>
                <input
                  name="phone"
                  value={form.phone || ""}
                  onChange={onChange}
                  placeholder="Ej: 999888777"
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  required
                />
              </div>
            )}

            <div className="md:col-span-2 flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
              <p className="text-sm text-slate-500">
                {selectedUser ? "Actualiza los datos y guarda los cambios" : "Crea un usuario con datos válidos"}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-slate-900/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {selectedUser ? <Save size={18} /> : <UserPlus size={18} />}
                {selectedUser ? "Actualizar" : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default UserFormModal;
