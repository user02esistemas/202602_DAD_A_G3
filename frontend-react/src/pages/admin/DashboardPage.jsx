import { motion } from "framer-motion";
import PageHeader from "@/components/common/PageHeader";

import {
  DollarSign,
  Package,
  Users,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";

const cards = [
  {
    title: "Ventas Hoy",
    value: "S/ 3,250",
    icon: DollarSign,
    color: "bg-green-100 text-green-600",
  },
  {
    title: "Productos",
    value: "250",
    icon: Package,
    color: "bg-blue-100 text-blue-600",
  },
  {
    title: "Usuarios",
    value: "12",
    icon: Users,
    color: "bg-violet-100 text-violet-600",
  },
  {
    title: "Pedidos",
    value: "18",
    icon: ShoppingCart,
    color: "bg-orange-100 text-orange-600",
  },
];

function DashboardPage() {
  return (
    <div className="space-y-8">
      <motion.div
        initial={{
          opacity: 0,
          y: 12,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.4,
        }}
      >
        <PageHeader
          title="Dashboard"
          description="Resumen general del sistema"
        />
      </motion.div>

      {/* Tarjetas */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {cards.map((card, index) => {
          const Icon = card.icon;

          return (
            <motion.div
              key={card.title}
              initial={{
                opacity: 0,
                y: 15,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.3,
                delay: index * 0.08,
              }}
              whileHover={{
                y: -4,
              }}
              className="
                bg-white
                rounded-2xl
                p-6
                border
                border-slate-200
                shadow-sm
                hover:shadow-md
                transition-shadow
              "
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-500 text-sm">
                    {card.title}
                  </p>

                  <h3 className="text-3xl font-bold mt-2 text-slate-800">
                    {card.value}
                  </h3>
                </div>

                <div
                  className={`
                    h-12
                    w-12
                    rounded-xl
                    flex
                    items-center
                    justify-center
                    ${card.color}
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
        {/* Gráfico */}
        <motion.div
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.35,
          }}
          className="
            xl:col-span-2
            bg-white
            rounded-2xl
            border
            border-slate-200
            p-6
            shadow-sm
          "
        >
          <div className="flex items-center gap-3 mb-6">
            <TrendingUp
              size={20}
              className="text-green-600"
            />

            <h3 className="font-semibold text-slate-800">
              Rendimiento de Ventas
            </h3>
          </div>

          <div
            className="
              h-72
              rounded-xl
              bg-slate-50
              border
              border-dashed
              border-slate-300
              flex
              items-center
              justify-center
              text-slate-400
            "
          >
            Aquí irá el gráfico de ventas
          </div>
        </motion.div>

        {/* Alertas */}
        <motion.div
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.45,
          }}
          className="
            bg-white
            rounded-2xl
            border
            border-slate-200
            p-6
            shadow-sm
          "
        >
          <div className="flex items-center gap-3 mb-6">
            <AlertTriangle
              size={20}
              className="text-amber-500"
            />

            <h3 className="font-semibold text-slate-800">
              Stock Crítico
            </h3>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-red-50 border border-red-100">
              <p className="font-medium text-red-700">
                Laptop Lenovo IdeaPad
              </p>

              <p className="text-sm text-red-500">
                Stock: 2 unidades
              </p>
            </div>

            <div className="p-3 rounded-xl bg-red-50 border border-red-100">
              <p className="font-medium text-red-700">
                Mouse Logitech G203
              </p>

              <p className="text-sm text-red-500">
                Stock: 1 unidad
              </p>
            </div>

            <div className="p-3 rounded-xl bg-red-50 border border-red-100">
              <p className="font-medium text-red-700">
                SSD Kingston 480GB
              </p>

              <p className="text-sm text-red-500">
                Stock: 3 unidades
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default DashboardPage;