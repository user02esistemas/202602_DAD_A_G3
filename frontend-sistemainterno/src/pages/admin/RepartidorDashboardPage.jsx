import { motion } from "framer-motion";
import { Truck, MapPin, CheckCircle, Clock, Package, Navigation } from "lucide-react";

const stats = [
  { label: "Entregas hoy", value: "7", icon: Truck, color: "bg-indigo-50 text-indigo-600" },
  { label: "En camino", value: "2", icon: Navigation, color: "bg-blue-50 text-blue-600" },
  { label: "Entregados", value: "5", icon: CheckCircle, color: "bg-emerald-50 text-emerald-600" },
  { label: "Pendientes", value: "3", icon: Clock, color: "bg-amber-50 text-amber-600" },
];

function RepartidorDashboardPage() {
  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-8 py-8 text-white shadow-xl">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
              <Truck size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Panel de Repartidor</h1>
              <p className="text-slate-300 text-sm mt-0.5">
                Gestiona tus entregas y rutas del día
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.07 }}
            className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
          >
            <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${stat.color} mb-4`}>
              <stat.icon size={20} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            <p className="text-sm text-slate-500 mt-0.5">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Info card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
        className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <div className="flex items-center gap-3 mb-4">
          <MapPin size={22} className="text-slate-700" />
          <h2 className="text-lg font-semibold text-slate-900">Tus entregas asignadas</h2>
        </div>
        <p className="text-slate-500 text-sm">
          Aquí verás las entregas asignadas a tu cuenta. Revisa el menú lateral para gestionar los pedidos que tienes pendientes de entregar.
        </p>
      </motion.div>
    </div>
  );
}

export default RepartidorDashboardPage;
