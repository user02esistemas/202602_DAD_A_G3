import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Package,
  Clock,
  CheckCircle,
  Calendar,
  MapPin,
  ShoppingBag,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  ClipboardList
} from "lucide-react";
import { getAllOrders } from "@/services/orderService";
import { getImageUrl } from "@/utils/imageUrl";

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function AlmaceneroDashboardPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllOrders();
      const sorted = (data || []).sort(
        (a, b) => new Date(b.saleDate || b.createdAt) - new Date(a.saleDate || a.createdAt)
      );
      setOrders(sorted);
    } catch (err) {
      console.error(err);
      setError("Error al cargar los pedidos del almacén.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  // Filtrar pedidos según el estado
  const pendingOrders = useMemo(() => {
    return orders.filter((o) => o.status === "RECIBIDO" || o.status === "PENDIENTE");
  }, [orders]);

  const preparedOrders = useMemo(() => {
    return orders.filter((o) => o.status === "PREPARADO");
  }, [orders]);

  const deliveredOrders = useMemo(() => {
    return orders.filter((o) => o.status !== "RECIBIDO" && o.status !== "PENDIENTE" && o.status !== "PREPARADO");
  }, [orders]);

  // Mostrar solo los 5 últimos pedidos como previsualización/resumen
  const recentOrders = useMemo(() => {
    return orders.slice(0, 5);
  }, [orders]);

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
              <Package size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Panel de Almacenero</h1>
              <p className="text-slate-300 text-sm mt-0.5">
                Resumen de control de stock y despacho de pedidos online en Chiclayo.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/almacenero/preparacion")}
              className="flex items-center gap-2 rounded-2xl bg-white text-slate-950 hover:bg-slate-50 px-5 py-3 text-sm font-bold tracking-wide transition-all shadow-sm cursor-pointer"
            >
              <ClipboardList size={16} />
              Preparar Pedidos
            </button>
            <button
              onClick={loadOrders}
              disabled={loading}
              className="flex items-center justify-center h-11 w-11 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/10 transition-all cursor-pointer text-white disabled:opacity-50"
              title="Actualizar datos"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Stats Almacenero */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm cursor-pointer hover:border-amber-255 transition-all"
          onClick={() => navigate("/almacenero/preparacion?tab=por_preparar")}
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
          className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm cursor-pointer hover:border-violet-250 transition-all"
          onClick={() => navigate("/almacenero/preparacion?tab=preparados")}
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

      {/* Messages */}
      {error && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Resumen de Pedidos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Recent 5 Orders list */}
        <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShoppingBag size={18} /> Últimos Pedidos Recibidos (Previsualización)
            </h2>
            <button
              onClick={() => navigate("/almacenero/preparacion")}
              className="text-xs text-slate-950 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Ver todos los pedidos <ArrowRight size={13} />
            </button>
          </div>

          {loading ? (
            <p className="text-slate-500 text-sm text-center py-8">Cargando resumen...</p>
          ) : recentOrders.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">No hay pedidos online registrados.</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => {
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
                        <span className="font-bold text-slate-800">Pedido {order.receiptCode || `#${order.id}`}</span>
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

        {/* Right Side: Quick info summary */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">Vista Rápida de Pedido</h2>

          {selectedOrder ? (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                <p className="font-bold text-sm text-slate-800">Pedido {selectedOrder.receiptCode || `#${selectedOrder.id}`}</p>
                <p className="text-slate-650">
                  <span className="font-semibold text-slate-700">Destino:</span> {selectedOrder.shippingAddress}, {selectedOrder.shippingCity}
                </p>
                <p className="text-slate-650">
                  <span className="font-semibold text-slate-700">Forma de Pago:</span> {selectedOrder.paymentMethod}
                </p>
              </div>

              {/* Items summary */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Productos</p>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {selectedOrder.items?.map((item) => (
                    <div
                      key={item.productId}
                      className="p-3 rounded-xl border border-slate-150 text-xs flex gap-3 items-center"
                    >
                      {/* Imagen de Producto */}
                      {item.imageUrl ? (
                        <img
                          src={getImageUrl(item.imageUrl)}
                          alt={item.productName}
                          className="h-12 w-12 rounded-lg object-cover border border-slate-100 shrink-0"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-400 border border-slate-200 shrink-0">
                          <span className="text-[9px] font-bold">Sin foto</span>
                        </div>
                      )}
                      
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="font-bold text-slate-800 truncate">{item.productName}</p>
                        <p className="text-slate-400">Código: {item.sku || "Sin SKU"} | Marca: {item.brandName || "Sin marca"}</p>
                        <p className="text-slate-500 font-semibold">Cantidad: x{item.quantity}</p>
                      </div>
                      
                      <div className="text-right">
                        <p className="font-bold text-slate-900">{formatPrice(item.unitPrice * item.quantity)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button: Redirect directly to preparation page with query param */}
              <button
                onClick={() => navigate(`/almacenero/preparacion?orderId=${selectedOrder.id}`)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-800 cursor-pointer"
              >
                Ver detalles de preparación
                <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">
              <Package size={36} className="mx-auto text-slate-300 mb-3" />
              Selecciona un pedido de la lista reciente para ver su información resumida.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AlmaceneroDashboardPage;
