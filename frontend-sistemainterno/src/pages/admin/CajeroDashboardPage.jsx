import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { 
  ShoppingBag, 
  CheckCircle, 
  Package, 
  ShoppingCart, 
  ArrowRight,
  AlertCircle,
  FileText
} from "lucide-react";
import { Link } from "react-router-dom";
import { getSales } from "@/services/saleService";

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function CajeroDashboardPage() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const salesData = await getSales();
      const sortedSales = (salesData || []).sort(
        (a, b) => new Date(b.saleDate || b.createdAt) - new Date(a.saleDate || a.createdAt)
      );
      setSales(sortedSales);
    } catch (err) {
      console.error(err);
      setError("Error al cargar las ventas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Today boundary at midnight
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Filter only today's sales for dashboard stats
  const todaySales = sales.filter(sale => {
    const saleDate = new Date(sale.saleDate || sale.createdAt);
    return saleDate >= startOfToday;
  });

  const todayCount = todaySales.length;
  const todayTotal = todaySales.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);

  // Get the last 6 sales for summary display
  const latestSalesSummary = sales.slice(0, 6);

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
              <ShoppingBag size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Panel de Cajero</h1>
              <p className="text-slate-300 text-sm mt-0.5">
                Registra ventas directas y visualiza el resumen de transacciones diarias.
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Messages */}
      {error && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Daily Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm flex flex-col justify-between"
        >
          <div>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 mb-4">
              <ShoppingBag size={20} />
            </div>
            <p className="text-2xl font-black text-slate-900">{todayCount}</p>
            <p className="text-sm text-slate-500 mt-0.5">Ventas Hoy</p>
          </div>
          <div className="text-[10px] text-slate-400 mt-3 font-semibold uppercase tracking-wider">
            Reinicio automático diario
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm flex flex-col justify-between"
        >
          <div>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-4">
              <CheckCircle size={20} />
            </div>
            <p className="text-2xl font-black text-slate-900">{formatPrice(todayTotal)}</p>
            <p className="text-sm text-slate-500 mt-0.5">Recaudado Hoy</p>
          </div>
          <div className="text-[10px] text-slate-400 mt-3 font-semibold uppercase tracking-wider">
            Reinicio automático diario
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-3xl border border-slate-200 bg-slate-900 p-6 shadow-sm text-white flex flex-col justify-between"
        >
          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Módulo de Caja</span>
            <h3 className="text-lg font-bold mt-1.5 leading-snug">Registrar venta en tienda</h3>
          </div>
          <Link
            to="/shop"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-slate-50 cursor-pointer"
          >
            <ShoppingCart size={15} />
            Nueva Venta
            <ArrowRight size={14} />
          </Link>
        </motion.div>
      </div>

      {/* Resumen de Últimas Ventas */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Package size={20} className="text-slate-500" /> Últimas Ventas Registradas
          </h2>
          <Link
            to="/personal/ventas"
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 hover:underline"
          >
            Ver historial completo
            <ArrowRight size={13} />
          </Link>
        </div>

        {loading ? (
          <p className="text-slate-500 text-sm text-center py-8">Cargando...</p>
        ) : latestSalesSummary.length === 0 ? (
          <p className="text-slate-500 text-xs text-center py-8">No hay transacciones hoy.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-2">Comprobante</th>
                  <th className="py-2.5 px-2">Código Verif.</th>
                  <th className="py-2.5 px-2">Fecha / Hora</th>
                  <th className="py-2.5 px-2">Cliente</th>
                  <th className="py-2.5 px-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {latestSalesSummary.map((sale) => {
                  const serial = sale.documentType === "FACTURA" ? "F001" : "B001";
                  const formattedNum = sale.id.toString().padStart(8, "0");
                  return (
                    <tr key={sale.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3 px-2 font-bold text-slate-800">
                        {sale.documentType} {serial}-{formattedNum}
                      </td>
                      <td className="py-3 px-2 font-mono font-bold text-slate-500">
                        {sale.receiptCode || "—"}
                      </td>
                      <td className="py-3 px-2 text-slate-500 font-medium">
                        {new Date(sale.saleDate || sale.createdAt).toLocaleDateString()} {" "}
                        <span className="text-[10px] text-slate-400">
                          {new Date(sale.saleDate || sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>
                      <td className="py-3 px-2 font-semibold text-slate-700">
                        {sale.clientName || "PÚBLICO GENERAL"}
                      </td>
                      <td className="py-3 px-2 text-right font-bold text-slate-900">
                        {formatPrice(sale.totalAmount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default CajeroDashboardPage;
