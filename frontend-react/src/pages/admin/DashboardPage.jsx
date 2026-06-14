import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import PageHeader from "@/components/common/PageHeader";
import { getDashboardStats } from "@/services/dashboardService";

import {
  DollarSign,
  Package,
  Users,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  Loader2,
  RefreshCcw,
  PackageX,
} from "lucide-react";

function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const stats = await getDashboardStats();
      setData(stats);
    } catch (err) {
      console.error("Error al cargar dashboard:", err);
      setError("No se pudo cargar la información del dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatCurrency = (value) => {
    const num = parseFloat(value) || 0;
    return `S/ ${num.toLocaleString("es-PE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <Loader2
            size={40}
            className="text-violet-500 animate-spin"
          />
          <p className="text-slate-500 font-medium">
            Cargando dashboard...
          </p>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-4 text-center"
        >
          <div className="h-16 w-16 rounded-2xl bg-red-100 flex items-center justify-center">
            <AlertTriangle size={28} className="text-red-500" />
          </div>
          <p className="text-slate-700 font-semibold text-lg">
            {error}
          </p>
          <button
            onClick={fetchData}
            className="
              flex items-center gap-2 px-5 py-2.5
              bg-violet-600 text-white rounded-xl
              hover:bg-violet-700 transition-colors
              font-medium text-sm cursor-pointer
            "
          >
            <RefreshCcw size={16} />
            Reintentar
          </button>
        </motion.div>
      </div>
    );
  }

  const cards = [
    {
      title: "Ventas Hoy",
      value: formatCurrency(data.todaySalesAmount),
      icon: DollarSign,
      gradient: "from-emerald-500 to-teal-600",
      bgLight: "bg-emerald-50",
      textColor: "text-emerald-600",
    },
    {
      title: "Pedidos Hoy",
      value: data.todaySalesCount,
      icon: ShoppingCart,
      gradient: "from-orange-500 to-amber-600",
      bgLight: "bg-orange-50",
      textColor: "text-orange-600",
    },
    {
      title: "Productos",
      value: data.totalProducts,
      icon: Package,
      gradient: "from-blue-500 to-indigo-600",
      bgLight: "bg-blue-50",
      textColor: "text-blue-600",
    },
    {
      title: "Usuarios",
      value: data.totalUsers,
      icon: Users,
      gradient: "from-violet-500 to-purple-600",
      bgLight: "bg-violet-50",
      textColor: "text-violet-600",
    },
  ];

  // Find the max amount for the bar chart scale
  const dailySales = data.dailySales || [];
  const maxAmount =
    dailySales.length > 0
      ? Math.max(...dailySales.map((d) => parseFloat(d.amount) || 0))
      : 0;

  const criticalStock = data.criticalStock || [];

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex items-center justify-between"
      >
        <PageHeader
          title="Dashboard"
          description="Resumen general del sistema"
        />

        <button
          onClick={fetchData}
          className="
            flex items-center gap-2 px-4 py-2
            bg-slate-100 text-slate-600 rounded-xl
            hover:bg-slate-200 transition-colors
            font-medium text-sm cursor-pointer
          "
        >
          <RefreshCcw size={16} />
          Actualizar
        </button>
      </motion.div>

      {/* Tarjetas */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: index * 0.08,
              }}
              whileHover={{ y: -4 }}
              className="
                relative overflow-hidden
                bg-white
                rounded-2xl
                p-6
                border border-slate-200
                shadow-sm hover:shadow-lg
                transition-all duration-300
              "
            >
              {/* Gradient accent bar */}
              <div
                className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.gradient}`}
              />

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-500 text-sm font-medium">
                    {card.title}
                  </p>
                  <h3 className="text-3xl font-bold mt-2 text-slate-800">
                    {card.value}
                  </h3>
                </div>

                <div
                  className={`
                    h-12 w-12 rounded-xl
                    flex items-center justify-center
                    ${card.bgLight} ${card.textColor}
                  `}
                >
                  <Icon size={22} />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Sección inferior */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Gráfico de Ventas */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="
            xl:col-span-2
            bg-white
            rounded-2xl
            border border-slate-200
            p-6
            shadow-sm
          "
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 flex items-center justify-center">
              <TrendingUp size={18} className="text-emerald-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">
                Ventas de los Últimos 7 Días
              </h3>
              <p className="text-xs text-slate-400">
                Monto total por día
              </p>
            </div>
          </div>

          {dailySales.length === 0 ? (
            <div
              className="
                h-72 rounded-xl bg-slate-50
                border border-dashed border-slate-300
                flex flex-col items-center justify-center
                text-slate-400 gap-3
              "
            >
              <TrendingUp size={32} className="text-slate-300" />
              <p className="text-sm font-medium">
                No hay datos de ventas recientes
              </p>
            </div>
          ) : (
            <div className="h-72 flex items-end gap-2 px-2">
              {dailySales.map((day, index) => {
                const amount = parseFloat(day.amount) || 0;
                const heightPct =
                  maxAmount > 0
                    ? Math.max((amount / maxAmount) * 100, 4)
                    : 4;

                // Use the date label as-is (backend sends "dd/MM" format)
                const dateLabel = day.date;

                return (
                  <motion.div
                    key={day.date}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: 0.5,
                      delay: 0.4 + index * 0.07,
                      type: "spring",
                      stiffness: 120,
                    }}
                    className="flex-1 flex flex-col items-center origin-bottom group"
                  >
                    {/* Tooltip on hover */}
                    <div
                      className="
                        opacity-0 group-hover:opacity-100
                        transition-opacity duration-200
                        mb-2 px-2.5 py-1.5
                        bg-slate-800 text-white text-xs
                        rounded-lg font-medium
                        whitespace-nowrap
                        pointer-events-none
                      "
                    >
                      <p>{formatCurrency(amount)}</p>
                      <p className="text-slate-300 text-[10px]">
                        {day.count}{" "}
                        {day.count === 1 ? "venta" : "ventas"}
                      </p>
                    </div>

                    {/* Bar */}
                    <div
                      className="
                        w-full rounded-t-lg
                        bg-gradient-to-t from-emerald-500 to-teal-400
                        group-hover:from-emerald-600 group-hover:to-teal-500
                        transition-all duration-200
                        min-h-[4px]
                        cursor-pointer
                      "
                      style={{ height: `${heightPct}%` }}
                    />

                    {/* Date label */}
                    <p className="text-[11px] text-slate-500 mt-2 font-medium">
                      {dateLabel}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Stock Crítico */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="
            bg-white
            rounded-2xl
            border border-slate-200
            p-6
            shadow-sm
          "
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="h-9 w-9 rounded-lg bg-amber-50 flex items-center justify-center">
              <AlertTriangle size={18} className="text-amber-500" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">
                Stock Crítico
              </h3>
              <p className="text-xs text-slate-400">
                Productos con bajo inventario
              </p>
            </div>
          </div>

          {criticalStock.length === 0 ? (
            <div
              className="
                h-48 rounded-xl bg-emerald-50
                border border-dashed border-emerald-200
                flex flex-col items-center justify-center
                text-emerald-500 gap-3
              "
            >
              <Package size={28} />
              <p className="text-sm font-medium">
                Todo el inventario está en orden
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
              {criticalStock.map((product, index) => {
                const ratio =
                  product.minimumStock > 0
                    ? (product.stock / product.minimumStock) * 100
                    : 0;
                const isVeryLow = ratio <= 30;

                return (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: 0.5 + index * 0.06,
                    }}
                    className={`
                      p-3.5 rounded-xl border
                      ${
                        isVeryLow
                          ? "bg-red-50 border-red-100"
                          : "bg-amber-50 border-amber-100"
                      }
                    `}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p
                          className={`
                            font-medium text-sm truncate
                            ${isVeryLow ? "text-red-700" : "text-amber-700"}
                          `}
                        >
                          {product.name}
                        </p>
                        <p
                          className={`
                            text-xs mt-0.5
                            ${isVeryLow ? "text-red-500" : "text-amber-500"}
                          `}
                        >
                          Stock: {product.stock} / Mín:{" "}
                          {product.minimumStock}
                        </p>
                      </div>

                      <div
                        className={`
                          flex-shrink-0 h-8 w-8 rounded-lg
                          flex items-center justify-center
                          ${isVeryLow ? "bg-red-100" : "bg-amber-100"}
                        `}
                      >
                        <PackageX
                          size={14}
                          className={
                            isVeryLow
                              ? "text-red-600"
                              : "text-amber-600"
                          }
                        />
                      </div>
                    </div>

                    {/* Stock bar */}
                    <div className="mt-2.5 h-1.5 rounded-full bg-white/60 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${Math.min(ratio, 100)}%`,
                        }}
                        transition={{
                          duration: 0.8,
                          delay: 0.6 + index * 0.06,
                        }}
                        className={`
                          h-full rounded-full
                          ${
                            isVeryLow
                              ? "bg-red-400"
                              : "bg-amber-400"
                          }
                        `}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

export default DashboardPage;