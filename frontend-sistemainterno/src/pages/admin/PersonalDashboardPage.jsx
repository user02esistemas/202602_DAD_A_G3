import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { 
  ShoppingBag, 
  ClipboardList, 
  CheckCircle, 
  Clock, 
  Package, 
  ShoppingCart, 
  ArrowRight,
  User,
  MapPin,
  CheckCircle2,
  Calendar,
  AlertCircle
} from "lucide-react";
import { Link } from "react-router-dom";
import { getSales } from "@/services/saleService";
import { getAllOrders, updateOrderStatus } from "@/services/orderService";

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function PersonalDashboardPage() {
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem("personal_subrole") || "cajero");
  const [sales, setSales] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [checkedItems, setCheckedItems] = useState({});
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const changeTab = (tab) => {
    setActiveTab(tab);
    localStorage.setItem("personal_subrole", tab);
    window.dispatchEvent(new CustomEvent("subroleChange"));
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      if (activeTab === "cajero") {
        const salesData = await getSales();
        // Sort sales by date desc
        const sortedSales = (salesData || []).sort(
          (a, b) => new Date(b.saleDate || b.createdAt) - new Date(a.saleDate || a.createdAt)
        );
        setSales(sortedSales);
      } else {
        const ordersData = await getAllOrders();
        // Sort orders by date desc
        const sortedOrders = (ordersData || []).sort(
          (a, b) => new Date(b.saleDate) - new Date(a.saleDate)
        );
        setOrders(sortedOrders);
      }
    } catch (err) {
      console.error(err);
      setError("Error al cargar la información del panel.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      await updateOrderStatus(orderId, newStatus);
      setSuccessMsg("¡Pedido actualizado con éxito!");
      setSelectedOrder(null);
      setCheckedItems({});
      await loadData();
      window.setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      console.error(err);
      setError("No se pudo actualizar el estado del pedido.");
    } finally {
      setActionLoading(false);
    }
  };

  const toggleItemCheck = (itemId) => {
    setCheckedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  // Almacenero stats
  const pendingOrders = orders.filter((o) => o.status === "RECIBIDO" || o.status === "PENDIENTE");
  const preparedOrders = orders.filter((o) => o.status === "PREPARADO");
  const deliveredOrders = orders.filter((o) => o.status !== "RECIBIDO" && o.status !== "PENDIENTE" && o.status !== "PREPARADO");

  // Cajero stats
  const dailySalesTotal = sales.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);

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
              <ClipboardList size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Panel de Personal</h1>
              <p className="text-slate-300 text-sm mt-0.5">
                Gestiona las ventas locales y la preparación de pedidos online.
              </p>
            </div>
          </div>

          {/* Selector de sub-rol */}
          <div className="inline-flex rounded-2xl bg-white/5 p-1 border border-white/10 shrink-0">
            <button
              onClick={() => {
                changeTab("cajero");
                setSelectedOrder(null);
              }}
              className={`rounded-xl px-4 py-2 text-xs font-semibold tracking-wide transition-all ${
                activeTab === "cajero"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Cajero
            </button>
            <button
              onClick={() => {
                changeTab("almacenero");
                setSelectedOrder(null);
              }}
              className={`rounded-xl px-4 py-2 text-xs font-semibold tracking-wide transition-all ${
                activeTab === "almacenero"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Almacenero
            </button>
          </div>
        </div>
      </motion.div>

      {/* Messages */}
      {error && (
        <div className="rounded-3xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle size={18} />
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2">
          <CheckCircle2 size={18} />
          {successMsg}
        </div>
      )}

      {/* ────────────────── PANEL CAJERO ────────────────── */}
      {activeTab === "cajero" && (
        <div className="space-y-6">
          {/* Stats Cajero */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 mb-4">
                <ShoppingBag size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-900">{sales.length}</p>
              <p className="text-sm text-slate-500 mt-0.5">Ventas registradas</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-4">
                <CheckCircle size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-900">{formatPrice(dailySalesTotal)}</p>
              <p className="text-sm text-slate-500 mt-0.5">Total recaudado</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-3xl border border-slate-200 bg-linear-to-br from-slate-900 to-slate-850 p-6 shadow-sm text-white flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Caja Chica</p>
                <h3 className="text-lg font-bold mt-1">Registrar nueva venta</h3>
              </div>
              <Link
                to="/shop"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-slate-50"
              >
                <ShoppingCart size={15} />
                Realizar Venta
                <ArrowRight size={14} />
              </Link>
            </motion.div>
          </div>

          {/* Historial de ventas locales */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Package size={20} /> Historial de Ventas Locales
            </h2>

            {loading ? (
              <p className="text-slate-500 text-sm text-center py-8">Cargando historial...</p>
            ) : sales.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-8">No hay ventas registradas aún.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500 font-medium">
                      <th className="py-3 px-2">ID</th>
                      <th className="py-3 px-2">Fecha</th>
                      <th className="py-3 px-2">Método de Pago</th>
                      <th className="py-3 px-2">Items</th>
                      <th className="py-3 px-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((sale) => (
                      <tr key={sale.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                        <td className="py-3 px-2 font-bold text-slate-800">#{sale.id}</td>
                        <td className="py-3 px-2 text-slate-500">
                          {new Date(sale.saleDate || sale.createdAt).toLocaleDateString()} {new Date(sale.saleDate || sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-3 px-2">
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {sale.paymentMethod || "Efectivo"}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-slate-600">
                          {(sale.items || []).map((it) => `${it.productName} (x${it.quantity})`).join(", ")}
                        </td>
                        <td className="py-3 px-2 text-right font-semibold text-slate-900">
                          {formatPrice(sale.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ────────────────── PANEL ALMACENERO ────────────────── */}
      {activeTab === "almacenero" && (
        <div className="space-y-6">
          {/* Stats Almacenero */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 mb-4">
                <Clock size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-900">{pendingOrders.length}</p>
              <p className="text-sm text-slate-500 mt-0.5">Pedidos por preparar</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 mb-4">
                <Package size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-900">{preparedOrders.length}</p>
              <p className="text-sm text-slate-500 mt-0.5">Listos para recojo</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-4">
                <CheckCircle size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-900">{deliveredOrders.length}</p>
              <p className="text-sm text-slate-500 mt-0.5">Entregados / En ruta</p>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Lista de pedidos online */}
            <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <ShoppingBag size={20} /> Pedidos Online Pendientes
              </h2>

              {loading ? (
                <p className="text-slate-500 text-sm text-center py-8">Cargando pedidos...</p>
              ) : orders.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-8">No hay pedidos online.</p>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => {
                    const isSelected = selectedOrder?.id === order.id;
                    return (
                      <div
                        key={order.id}
                        onClick={() => {
                          setSelectedOrder(order);
                          setCheckedItems({});
                        }}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex justify-between items-center ${
                          isSelected
                            ? "border-slate-900 bg-slate-50/50"
                            : "border-slate-150 hover:bg-slate-50/30"
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800">Pedido #{order.id}</span>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              order.status === "RECIBIDO" || order.status === "PENDIENTE"
                                ? "bg-amber-100 text-amber-700"
                                : order.status === "PREPARADO"
                                ? "bg-violet-100 text-violet-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}>
                              {order.status}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-3">
                            <span className="flex items-center gap-1"><Calendar size={13} /> {new Date(order.saleDate).toLocaleDateString()}</span>
                            <span className="flex items-center gap-1"><MapPin size={13} /> {order.shippingCity}</span>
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

            {/* Detalle y preparación del pedido seleccionado */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">Preparación de Pedido</h2>

              {selectedOrder ? (
                <div className="space-y-5">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                    <p className="font-bold text-sm text-slate-800">Pedido #{selectedOrder.id}</p>
                    <p className="text-slate-600"><span className="font-semibold text-slate-700">Destino:</span> {selectedOrder.shippingAddress}, {selectedOrder.shippingCity}</p>
                    <p className="text-slate-600"><span className="font-semibold text-slate-700">Pago:</span> {selectedOrder.paymentMethod}</p>
                  </div>

                  {/* Checklist de empaque */}
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Checklist de empaque</p>
                    <div className="space-y-2">
                      {selectedOrder.items?.map((item) => (
                        <div
                          key={item.productId}
                          onClick={() => toggleItemCheck(item.productId)}
                          className="flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50 cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={!!checkedItems[item.productId]}
                            onChange={() => {}}
                            className="mt-0.5 h-4.5 w-4.5 rounded-lg border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                          />
                          <div>
                            <p className={`text-sm font-medium ${
                              checkedItems[item.productId] ? "line-through text-slate-400" : "text-slate-800"
                            }`}>
                              {item.productName}
                            </p>
                            <p className="text-xs text-slate-400">Cantidad: {item.quantity}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Acción */}
                  {selectedOrder.status === "RECIBIDO" || selectedOrder.status === "PENDIENTE" ? (
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "PREPARADO")}
                      disabled={actionLoading || selectedOrder.items?.some((it) => !checkedItems[it.productId])}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {actionLoading ? "Actualizando..." : "Listo para Recojo"}
                    </button>
                  ) : (
                    <div className="p-3 text-center rounded-2xl bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-100 flex items-center justify-center gap-1.5">
                      <CheckCircle2 size={16} /> Pedido ya preparado
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400 text-sm">
                  <Package size={36} className="mx-auto text-slate-300 mb-3" />
                  Selecciona un pedido de la lista para ver su checklist de preparación.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PersonalDashboardPage;
