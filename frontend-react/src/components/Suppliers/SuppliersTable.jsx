import { CheckCircle2, Edit3, Mail, Phone, Trash2 } from "lucide-react";

function SuppliersTable({
  suppliers,
  loading,
  onEdit,
  onDeactivate,
  onActivate,
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="hidden grid-cols-12 gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4 text-sm font-semibold text-slate-600 lg:grid">
        <span className="col-span-1">ID</span>
        <span className="col-span-3">Proveedor</span>
        <span className="col-span-2">Documento</span>
        <span className="col-span-3">Contacto</span>
        <span className="col-span-1">Estado</span>
        <span className="col-span-2 text-right">Acciones</span>
      </div>

      <div>
        {loading ? (
          <div className="px-6 py-8 text-center text-slate-500">
            Cargando proveedores...
          </div>
        ) : suppliers.length === 0 ? (
          <div className="px-6 py-8 text-center text-slate-500">
            No hay proveedores registrados.
          </div>
        ) : (
          suppliers.map((supplier) => (
            <div
              key={supplier.id}
              className="grid grid-cols-1 gap-4 border-b border-slate-200 px-6 py-5 transition hover:bg-slate-50 lg:grid-cols-12 lg:items-center"
            >
              <div className="lg:col-span-1">
                <span className="inline-flex min-w-[52px] items-center text-sm font-bold text-slate-700">
                  {supplier.id}
                </span>
              </div>
              <div className="lg:col-span-3">
                <p className="font-semibold text-slate-900">
                  {supplier.businessName}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {supplier.address || "Sin direccion registrada"}
                </p>
              </div>

              <div className="text-sm text-slate-700 lg:col-span-2">
                {supplier.taxId || "Sin documento"}
              </div>

              <div className="space-y-1 text-sm text-slate-600 lg:col-span-3">
                <p className="font-medium text-slate-800">
                  {supplier.contactName || "Sin contacto"}
                </p>
                <p className="flex items-center gap-2">
                  <Mail size={14} />
                  {supplier.email || "Sin correo"}
                </p>
                <p className="flex items-center gap-2">
                  <Phone size={14} />
                  {supplier.phone || "Sin telefono"}
                </p>
              </div>

              <div className="lg:col-span-1">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    supplier.active
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {supplier.active ? "Activo" : "Inactivo"}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 lg:col-span-2 lg:justify-end">
                {supplier.active ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onEdit(supplier)}
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                    >
                      <Edit3 size={16} />
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeactivate(supplier)}
                      className="inline-flex items-center gap-2 rounded-3xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-rose-500/20 transition hover:bg-rose-700"
                    >
                      <Trash2 size={16} />
                      Desactivar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onActivate(supplier)}
                    className="inline-flex items-center gap-2 rounded-3xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-700"
                  >
                    <CheckCircle2 size={16} />
                    Activar
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default SuppliersTable;
