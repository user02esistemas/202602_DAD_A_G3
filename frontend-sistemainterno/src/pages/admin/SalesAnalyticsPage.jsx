import React, { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  ShoppingBag,
  Calendar,
  Filter,
  RefreshCw,
  Search,
  Package,
  Award,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  Percent
} from "lucide-react";
import { getSales } from "@/services/saleService";
import { getAllOrders } from "@/services/orderService";
import { getImageUrl } from "@/utils/imageUrl";

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};



function SalesAnalyticsPage() {
  const [localSales, setLocalSales] = useState([]);
  const [onlineSales, setOnlineSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Filters State
  const [saleTypeFilter, setSaleTypeFilter] = useState(
    () => sessionStorage.getItem("reports_saleTypeFilter") || "all"
  );
  const [startDate, setStartDate] = useState(
    () => sessionStorage.getItem("reports_startDate") || ""
  );
  const [endDate, setEndDate] = useState(
    () => sessionStorage.getItem("reports_endDate") || ""
  );
  const [searchQuery, setSearchQuery] = useState(
    () => sessionStorage.getItem("reports_searchQuery") || ""
  );

  // Pagination for Sales table
  const [salesPage, setSalesPage] = useState(
    () => Number(sessionStorage.getItem("reports_salesPage")) || 1
  );
  const salesPerPage = 8;

  // Persist filter states in sessionStorage
  useEffect(() => {
    sessionStorage.setItem("reports_saleTypeFilter", saleTypeFilter);
    sessionStorage.setItem("reports_startDate", startDate);
    sessionStorage.setItem("reports_endDate", endDate);
    sessionStorage.setItem("reports_searchQuery", searchQuery);
    sessionStorage.setItem("reports_salesPage", salesPage.toString());
  }, [saleTypeFilter, startDate, endDate, searchQuery, salesPage]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [localData, onlineData] = await Promise.all([
        getSales(),
        getAllOrders()
      ]);

      // Etiquetar tipo de venta para distinguirlas en la combinación
      const enrichedLocal = (localData || []).map(sale => ({
        ...sale,
        isOnline: false,
        sourceLabel: "Tienda Física"
      }));

      const enrichedOnline = (onlineData || []).map(order => ({
        ...order,
        isOnline: true,
        sourceLabel: "eCommerce Online"
      }));

      setLocalSales(enrichedLocal);
      setOnlineSales(enrichedOnline);
    } catch (err) {
      console.error(err);
      setError("Error al cargar los reportes de ventas del sistema.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Combinar todas las ventas
  const allMergedSales = useMemo(() => {
    return [...localSales, ...onlineSales].sort(
      (a, b) => new Date(b.saleDate || b.createdAt) - new Date(a.saleDate || a.createdAt)
    );
  }, [localSales, onlineSales]);

  // Aplicar filtros
  const filteredSales = useMemo(() => {
    return allMergedSales.filter((sale) => {
      // 1. Filtro Tipo de Venta
      if (saleTypeFilter === "local" && sale.isOnline) return false;
      if (saleTypeFilter === "online" && !sale.isOnline) return false;

      const dateObj = new Date(sale.saleDate || sale.createdAt);
      const saleDateMs = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()).getTime();

      // 2. Filtro Fecha Inicio (Calendario)
      if (startDate) {
        const start = new Date(startDate);
        const startMs = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
        if (saleDateMs < startMs) return false;
      }

      // 3. Filtro Fecha Fin (Calendario)
      if (endDate) {
        const end = new Date(endDate);
        const endMs = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
        if (saleDateMs > endMs) return false;
      }

      // 4. Filtro Búsqueda (ID, Productos, Método de Pago)
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesId = sale.id.toString().includes(query);
        const matchesPayment = sale.paymentMethod?.toLowerCase().includes(query);
        const matchesProducts = sale.items?.some(it => 
          it.productName?.toLowerCase().includes(query) || it.sku?.toLowerCase().includes(query)
        );
        if (!matchesId && !matchesPayment && !matchesProducts) return false;
      }

      return true;
    });
  }, [allMergedSales, saleTypeFilter, startDate, endDate, searchQuery]);

  // Totales Financieros
  const stats = useMemo(() => {
    let totalGross = 0;
    let totalLocal = 0;
    let totalOnline = 0;
    let localCount = 0;
    let onlineCount = 0;

    filteredSales.forEach((sale) => {
      const amt = Number(sale.totalAmount || 0);
      totalGross += amt;
      if (sale.isOnline) {
        totalOnline += amt;
        onlineCount++;
      } else {
        totalLocal += amt;
        localCount++;
      }
    });

    const totalCount = filteredSales.length;
    const avgTicket = totalCount > 0 ? totalGross / totalCount : 0;

    return {
      totalGross,
      totalLocal,
      totalOnline,
      totalCount,
      localCount,
      onlineCount,
      avgTicket
    };
  }, [filteredSales]);

  // Estudio de Mercado: Top Productos Más Vendidos
  const topProducts = useMemo(() => {
    const map = {};
    filteredSales.forEach((sale) => {
      sale.items?.forEach((item) => {
        const key = item.productId;
        if (!map[key]) {
          map[key] = {
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            brandName: item.brandName,
            imageUrl: item.imageUrl,
            unitsSold: 0,
            revenue: 0
          };
        }
        map[key].unitsSold += item.quantity;
        map[key].revenue += Number(item.amount || 0);
      });
    });

    return Object.values(map)
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 5); // Top 5 productos
  }, [filteredSales]);

  // Análisis Semanal / Diario de Ventas para el Gráfico
  const chartData = useMemo(() => {
    let start = null;
    let end = new Date();

    if (startDate) {
      start = new Date(startDate);
    }
    if (endDate) {
      end = new Date(endDate);
    }

    if (!start) {
      start = new Date();
      start.setDate(end.getDate() - 6);
    }

    const startCopy = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const endCopy = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    const diffTime = Math.abs(endCopy - startCopy);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    let labels = [];
    let values = [];

    if (diffDays <= 15) {
      const dateMap = {};
      for (let i = 0; i < diffDays; i++) {
        const d = new Date(startCopy);
        d.setDate(startCopy.getDate() + i);
        const dateStr = `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
        labels.push(dateStr);
        dateMap[dateStr] = 0;
      }

      filteredSales.forEach((sale) => {
        const d = new Date(sale.saleDate || sale.createdAt);
        const dateStr = `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
        if (dateMap[dateStr] !== undefined) {
          dateMap[dateStr] += Number(sale.totalAmount || 0);
        }
      });
      values = labels.map(lbl => dateMap[lbl]);
    } else if (diffDays <= 60) {
      let current = new Date(startCopy);
      while (current <= endCopy) {
        const weekStartStr = `${current.getDate().toString().padStart(2, "0")}/${(current.getMonth() + 1).toString().padStart(2, "0")}`;
        labels.push(`Sem: ${weekStartStr}`);
        
        const nextWeek = new Date(current);
        nextWeek.setDate(current.getDate() + 7);
        
        let weekTotal = 0;
        filteredSales.forEach((sale) => {
          const saleDate = new Date(sale.saleDate || sale.createdAt);
          const saleDateMs = new Date(saleDate.getFullYear(), saleDate.getMonth(), saleDate.getDate()).getTime();
          if (saleDateMs >= current.getTime() && saleDateMs < nextWeek.getTime()) {
            weekTotal += Number(sale.totalAmount || 0);
          }
        });
        values.push(weekTotal);
        current = nextWeek;
      }
    } else {
      let current = new Date(startCopy.getFullYear(), startCopy.getMonth(), 1);
      const monthsEs = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
      
      while (current <= endCopy) {
        const monthLabel = `${monthsEs[current.getMonth()]} ${current.getFullYear().toString().slice(-2)}`;
        labels.push(monthLabel);
        
        const nextMonth = new Date(current.getFullYear(), current.getMonth() + 1, 1);
        
        let monthTotal = 0;
        filteredSales.forEach((sale) => {
          const saleDate = new Date(sale.saleDate || sale.createdAt);
          if (saleDate >= current && saleDate < nextMonth) {
            monthTotal += Number(sale.totalAmount || 0);
          }
        });
        values.push(monthTotal);
        current = nextMonth;
      }
    }

    const maxVal = Math.max(...values, 100);

    return {
      labels,
      values,
      maxVal
    };
  }, [filteredSales, startDate, endDate]);

  // Paginación de ventas
  const paginatedSales = useMemo(() => {
    const startIndex = (salesPage - 1) * salesPerPage;
    return filteredSales.slice(startIndex, startIndex + salesPerPage);
  }, [filteredSales, salesPage]);

  const totalSalesPages = Math.ceil(filteredSales.length / salesPerPage) || 1;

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
              <TrendingUp size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Finanzas y Reportes de Ventas</h1>
              <p className="text-slate-300 text-sm mt-0.5">
                Evalúa el rendimiento de los productos, canales de venta (Online vs. Tienda) e ingresos mensuales.
              </p>
            </div>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/10 transition-all cursor-pointer text-white px-5 py-3 text-sm font-bold disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Actualizar Reporte
          </button>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xs flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ingresos Totales</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(stats.totalGross)}</p>
            <p className="text-xs text-slate-400 mt-1">{stats.totalCount} transacciones en total</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-xs">
            <DollarSign size={20} />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xs flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ventas eCommerce</p>
            <p className="text-2xl font-bold text-violet-600 mt-1">{formatPrice(stats.totalOnline)}</p>
            <p className="text-xs text-slate-400 mt-1">{stats.onlineCount} pedidos online</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center border border-violet-100">
            <ShoppingBag size={20} />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xs flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ventas Físicas (Tienda)</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{formatPrice(stats.totalLocal)}</p>
            <p className="text-xs text-slate-400 mt-1">{stats.localCount} ventas por cajero</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <ShoppingCart size={20} />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-3xl border border-slate-100 bg-white p-6 shadow-xs flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ticket Promedio</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{formatPrice(stats.avgTicket)}</p>
            <p className="text-xs text-slate-400 mt-1">Ingreso promedio por pedido</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
            <Percent size={20} />
          </div>
        </motion.div>
      </div>

      {/* Filters Panel */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Filter size={16} /> Filtros de Análisis
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {/* Sale Type */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500">Canal de Venta</label>
            <select
              value={saleTypeFilter}
              onChange={(e) => { setSaleTypeFilter(e.target.value); setSalesPage(1); }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              <option value="all">Todos los Canales</option>
              <option value="local">Tienda Física (Cajero)</option>
              <option value="online">eCommerce Online (Web)</option>
            </select>
          </div>

          {/* Fecha Inicio */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500">Fecha Inicio</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setSalesPage(1); }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
            />
          </div>

          {/* Fecha Fin */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500">Fecha Fin</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setSalesPage(1); }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
            />
          </div>

          {/* Search bar */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500">Buscar Venta</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search size={14} />
              </span>
              <input
                type="text"
                placeholder="ID, producto, SKU..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setSalesPage(1); }}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Gráfico de Tendencias y Estudio de Mercado (Top Productos) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sales Chart (Last 7 days trend) */}
        <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar size={18} /> Tendencias de Ventas Diarias
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Ingresos acumulados en los últimos 7 días de operación activa.</p>
          </div>

          {/* Responsive SVG Bar Chart */}
          <div className="h-64 w-full flex items-end justify-between gap-4 pt-4 border-b border-slate-100 pb-2">
            {chartData.labels.map((label, idx) => {
              const value = chartData.values[idx];
              const heightPercent = Math.min(100, (value / chartData.maxVal) * 100);
              return (
                <div key={label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group relative">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-1 scale-0 group-hover:scale-100 transition-all bg-slate-900 text-white text-[10px] font-bold rounded-lg px-2 py-1 shadow-xs pointer-events-none z-10 whitespace-nowrap">
                    {formatPrice(value)}
                  </div>
                  
                  {/* Bar */}
                  <div
                    style={{ height: `${Math.max(5, heightPercent)}%` }}
                    className="w-full rounded-t-xl bg-slate-900 group-hover:bg-slate-800 transition-all flex items-end justify-center shadow-xs"
                  />
                  
                  {/* Label */}
                  <span className="text-[10px] text-slate-400 font-bold tracking-wide">{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Products (Estudio de Mercado) */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Award size={18} /> Top Productos (Más Vendidos)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Los 5 productos con mayor demanda física y online.</p>
          </div>

          <div className="space-y-4 pt-2">
            {topProducts.length === 0 ? (
              <p className="text-slate-400 text-xs text-center py-10">No hay información de productos en el periodo seleccionado.</p>
            ) : (
              topProducts.map((prod, index) => {
                const maxSold = topProducts[0].unitsSold;
                const widthPercent = (prod.unitsSold / maxSold) * 100;
                return (
                  <div key={prod.productId} className="flex items-center gap-3">
                    {/* Rank */}
                    <span className="text-xs font-black text-slate-300 w-4">#{index + 1}</span>

                    {/* Image */}
                    {prod.imageUrl ? (
                      <img
                        src={getImageUrl(prod.imageUrl)}
                        alt={prod.productName}
                        className="h-10 w-10 rounded-lg object-cover border border-slate-100 shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 flex items-center justify-center shrink-0">
                        <Package size={14} />
                      </div>
                    )}

                    {/* Progress Bar & Details */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <p className="font-bold text-slate-800 truncate">{prod.productName}</p>
                        <p className="font-bold text-slate-900 text-right shrink-0">{prod.unitsSold} uds</p>
                      </div>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${widthPercent}%` }}
                          className="bg-slate-900 h-full rounded-full"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold">{formatPrice(prod.revenue)} generados</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* Historial de Ventas Completo */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
          <ShoppingBag size={18} /> Transacciones y Ventas Registradas
        </h3>

        {loading ? (
          <p className="text-slate-500 text-sm text-center py-8">Cargando reporte de transacciones...</p>
        ) : filteredSales.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-8">No se encontraron ventas para los filtros actuales.</p>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider text-[10px] pb-2">
                    <th className="py-3 px-2">ID</th>
                    <th className="py-3 px-2">Fecha</th>
                    <th className="py-3 px-2">Canal</th>
                    <th className="py-3 px-2">Método de Pago</th>
                    <th className="py-3 px-2">Detalle de Productos</th>
                    <th className="py-3 px-2 text-right">Monto Total</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedSales.map((sale) => (
                    <tr key={`${sale.isOnline ? "online" : "local"}-${sale.id}`} className="border-b border-slate-50 hover:bg-slate-50/50 transition">
                      <td className="py-3 px-2 font-bold text-slate-800">#{sale.id}</td>
                      <td className="py-3 px-2 text-slate-500 text-xs">
                        {new Date(sale.saleDate || sale.createdAt).toLocaleDateString()} {new Date(sale.saleDate || sale.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="py-3 px-2">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          sale.isOnline
                            ? "bg-violet-50 text-violet-600 border border-violet-100"
                            : "bg-emerald-50 text-emerald-600 border border-emerald-100"
                        }`}>
                          {sale.sourceLabel}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {sale.paymentMethod || "Efectivo"}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-slate-600 text-xs max-w-xs truncate">
                        {(sale.items || []).map((it) => `${it.productName} (x${it.quantity})`).join(", ")}
                      </td>
                      <td className="py-3 px-2 text-right font-extrabold text-slate-900">
                        {formatPrice(sale.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalSalesPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-semibold text-slate-500">
                <button
                  onClick={() => setSalesPage(p => Math.max(1, p - 1))}
                  disabled={salesPage === 1}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <ChevronLeft size={14} /> Anterior
                </button>
                <span>
                  Página {salesPage} de {totalSalesPages}
                </span>
                <button
                  onClick={() => setSalesPage(p => Math.min(totalSalesPages, p + 1))}
                  disabled={salesPage === totalSalesPages}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  Siguiente <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default SalesAnalyticsPage;
