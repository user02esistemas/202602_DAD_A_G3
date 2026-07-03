import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Truck,
  MapPin,
  CheckCircle,
  Clock,
  Package,
  Navigation,
  AlertCircle,
  Calendar,
  ShoppingBag,
  RefreshCw,
  CheckCircle2,
  XCircle,
  CreditCard
} from "lucide-react";
import { getAllOrders, updateOrderStatus } from "@/services/orderService";

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const getStatusLabel = (status) => {
  switch (status?.toUpperCase()) {
    case "RECIBIDO": return "Recibido";
    case "PENDIENTE": return "Pendiente";
    case "PREPARADO": return "Listo para Recojo";
    case "EN_CAMINO":
    case "EN RUTA":
    case "EN_RUTA": return "En Ruta";
    case "ENTREGADO": return "Entregado";
    case "CANCELADO": return "Cancelado";
    default: return status;
  }
};

const getStatusBadgeClass = (status) => {
  switch (status?.toUpperCase()) {
    case "RECIBIDO":
    case "PENDIENTE":
      return "bg-amber-100 text-amber-700";
    case "PREPARADO":
      return "bg-violet-100 text-violet-700";
    case "EN_CAMINO":
    case "EN RUTA":
    case "EN_RUTA":
      return "bg-blue-100 text-blue-700";
    case "ENTREGADO":
      return "bg-emerald-100 text-emerald-700";
    case "CANCELADO":
      return "bg-rose-100 text-rose-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
};

function RepartidorDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [activeTab, setActiveTab] = useState("activas"); // "activas" o "historial"

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllOrders();
      // Sort orders by date descending
      const sorted = (data || []).sort(
        (a, b) => new Date(b.saleDate) - new Date(a.saleDate)
      );
      setOrders(sorted);

      // Keep the selected order updated if it is still in the list
      if (selectedOrder) {
        const updated = sorted.find((o) => o.id === selectedOrder.id);
        if (updated) {
          setSelectedOrder(updated);
        }
      }
    } catch (err) {
      console.error(err);
      setError("Error al cargar las entregas. Por favor, intente nuevamente.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleUpdateStatus = async (orderId, newStatus) => {
    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      await updateOrderStatus(orderId, newStatus);
      setSuccessMsg(`¡Pedido #${orderId} actualizado a "${getStatusLabel(newStatus)}" con éxito!`);
      
      // Reload orders to reflect changes
      await loadOrders();
      
      window.setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      console.error(err);
      setError("No se pudo actualizar el estado del pedido.");
    } finally {
      setActionLoading(false);
    }
  };

  // Stats calculation
  const preparedCount = useMemo(() => orders.filter((o) => o.status === "PREPARADO").length, [orders]);
  const enRutaCount = useMemo(() => orders.filter((o) => o.status === "EN_CAMINO" || o.status === "EN RUTA" || o.status === "EN_RUTA").length, [orders]);
  const deliveredCount = useMemo(() => orders.filter((o) => o.status === "ENTREGADO").length, [orders]);
  const canceledCount = useMemo(() => orders.filter((o) => o.status === "CANCELADO").length, [orders]);

  const stats = [
    { label: "Listos para Recojo", value: preparedCount, icon: Package, color: "bg-violet-50 text-violet-600" },
    { label: "En Ruta", value: enRutaCount, icon: Navigation, color: "bg-blue-50 text-blue-600" },
    { label: "Entregados", value: deliveredCount, icon: CheckCircle, color: "bg-emerald-50 text-emerald-600" },
    { label: "Cancelados", value: canceledCount, icon: Clock, color: "bg-rose-50 text-rose-600" },
  ];

  // Filtering orders for each tab:
  // Active deliveries: prepared, en camino / en ruta
  // History: delivered, canceled
  // Note: we filter out orders that are in "RECIBIDO" or "PENDIENTE" as they are still being prepared by the almacenero
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const isHistory = order.status === "ENTREGADO" || order.status === "CANCELADO";
      if (activeTab === "historial") {
        return isHistory;
      } else {
        // Must be prepared or in route to be ready for the delivery person
        return order.status === "PREPARADO" || order.status === "EN_CAMINO" || order.status === "EN RUTA" || order.status === "EN_RUTA";
      }
    });
  }, [orders, activeTab]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="rounded-4xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-8 py-8 text-white shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
              <Truck size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Panel de Repartidor</h1>
              <p className="text-slate-300 text-sm mt-0.5">
                Gestiona tus entregas en ruta y el historial de pedidos completados.
              </p>
            </div>
          </div>
          <button
            onClick={loadOrders}
            disabled={loading}
            className="flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 px-5 py-3 text-sm font-semibold tracking-wide transition-all border border-white/10 shrink-0 self-start md:self-auto disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            {loading ? "Cargando..." : "Actualizar"}
          </button>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.07 }}
            className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm"
          >
            <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${stat.color} mb-4`}>
              <stat.icon size={20} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            <p className="text-sm text-slate-500 mt-0.5">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Feedback Alerts */}
      <AnimatePresence mode="wait">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800 text-sm"
          >
            <AlertCircle size={20} className="shrink-0 text-rose-600" />
            <p>{error}</p>
          </motion.div>
        )}
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 text-sm"
          >
            <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
            <p>{successMsg}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Order List */}
        <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <ShoppingBag size={20} /> Listado de Entregas
            </h2>

            {/* Tab selector */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-250 shrink-0">
              <button
                onClick={() => {
                  setActiveTab("activas");
                  setSelectedOrder(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wide transition-all ${
                  activeTab === "activas"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Activas
              </button>
              <button
                onClick={() => {
                  setActiveTab("historial");
                  setSelectedOrder(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wide transition-all ${
                  activeTab === "historial"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Historial
              </button>
            </div>
          </div>

          {loading ? (
            <p className="text-slate-500 text-sm text-center py-12">Cargando entregas...</p>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-sm space-y-2">
              <Truck size={36} className="mx-auto text-slate-300" />
              <p>No hay entregas en esta sección.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex justify-between items-center ${
                      isSelected
                        ? "border-slate-900 bg-slate-50/50"
                        : "border-slate-150 hover:bg-slate-50/30"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">Pedido #{order.id}</span>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${getStatusBadgeClass(order.status)}`}>
                          {getStatusLabel(order.status)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Calendar size={13} /> {new Date(order.saleDate).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin size={13} /> {order.shippingCity}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-slate-900">{formatPrice(order.totalAmount)}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{order.items?.length || 0} items</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Order Detail & Actions */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Detalles de Entrega</h2>

          {selectedOrder ? (
            <div className="space-y-5">
              {/* Destination Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                <p className="font-bold text-sm text-slate-800">Pedido #{selectedOrder.id}</p>
                <div className="flex items-start gap-2 text-slate-600">
                  <MapPin size={14} className="shrink-0 text-slate-500 mt-0.5" />
                  <p>
                    <span className="font-semibold text-slate-700">Destino:</span>{" "}
                    {selectedOrder.shippingAddress}, {selectedOrder.shippingCity}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <CreditCard size={14} className="shrink-0 text-slate-500" />
                  <p>
                    <span className="font-semibold text-slate-700">Método de Pago:</span>{" "}
                    {selectedOrder.paymentMethod}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Calendar size={14} className="shrink-0 text-slate-500" />
                  <p>
                    <span className="font-semibold text-slate-700">Fecha Pedido:</span>{" "}
                    {new Date(selectedOrder.saleDate).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Productos a Entregar</p>
                <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                  {selectedOrder.items?.map((item) => (
                    <div
                      key={item.productId}
                      className="flex justify-between items-center p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-800">{item.productName}</p>
                        <p className="text-slate-400">Precio Unitario: {formatPrice(item.unitPrice)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-800">Cant: {item.quantity}</p>
                        <p className="text-slate-400">{formatPrice(item.amount)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total amount summary */}
              <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-sm">
                <span className="font-semibold text-slate-500">Monto Total:</span>
                <span className="font-bold text-lg text-slate-900">{formatPrice(selectedOrder.totalAmount)}</span>
              </div>

              {/* Status Action Buttons */}
              <div className="pt-2">
                {selectedOrder.status === "PREPARADO" ? (
                  <button
                    onClick={() => handleUpdateStatus(selectedOrder.id, "EN_CAMINO")}
                    disabled={actionLoading}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {actionLoading ? "Procesando..." : "Iniciar Entrega (En Ruta)"}
                  </button>
                ) : selectedOrder.status === "EN_CAMINO" || selectedOrder.status === "EN RUTA" || selectedOrder.status === "EN_RUTA" ? (
                  <div className="space-y-2">
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "ENTREGADO")}
                      disabled={actionLoading}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {actionLoading ? "Procesando..." : "Marcar como Entregado"}
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "CANCELADO")}
                      disabled={actionLoading}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {actionLoading ? "Procesando..." : "Cancelar Pedido"}
                    </button>
                  </div>
                ) : selectedOrder.status === "ENTREGADO" ? (
                  <div className="p-3 text-center rounded-2xl bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-100 flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={16} /> Entrega Finalizada con Éxito
                  </div>
                ) : (
                  <div className="p-3 text-center rounded-2xl bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-100 flex items-center justify-center gap-1.5">
                    <XCircle size={16} /> Pedido Cancelado
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">
              <Package size={36} className="mx-auto text-slate-300 mb-3" />
              Selecciona un pedido del listado para ver su información y gestionar la entrega.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default RepartidorDashboardPage;
