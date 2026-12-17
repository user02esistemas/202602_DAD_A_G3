import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ShoppingBag, 
  Package, 
  Search, 
  Printer, 
  Mail, 
  X, 
  FileText, 
  CheckCircle2, 
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList
} from "lucide-react";
import { getSales, getSaleByCode, sendReceiptEmail, createClaim } from "@/services/saleService";
import { getAllOrders } from "@/services/orderService";

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function CajeroSalesHistoryPage() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Filters & Search
  const [timeFilter, setTimeFilter] = useState("all"); // today, week, month, all
  const [docFilter, setDocFilter] = useState("all"); // all, BOLETA, FACTURA
  const [channelFilter, setChannelFilter] = useState("all"); // all, local, online
  const [searchTerm, setSearchTerm] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  
  // Details Modal
  const [selectedSale, setSelectedSale] = useState(null);
  const [clientEmail, setClientEmail] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState("");

  // Claim registration
  const [claimReason, setClaimReason] = useState("");
  const [selectedProductSku, setSelectedProductSku] = useState("all");
  const [registeringClaim, setRegisteringClaim] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [claimError, setClaimError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [salesData, ordersData] = await Promise.all([
        getSales(),
        getAllOrders().catch(() => [])
      ]);
      const localList = (salesData || []).map((s) => ({ ...s, isOnline: false }));
      const onlineList = (ordersData || []).map((o) => ({
        ...o,
        isOnline: true,
        documentType: o.documentType || "BOLETA",
      }));
      const mergedMap = new Map();
      [...localList, ...onlineList].forEach((entry) => {
        mergedMap.set(entry.id, entry);
      });
      const sortedSales = Array.from(mergedMap.values()).sort(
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

  const getFilteredSales = () => {
    let result = [...sales];

    // Filter by Time
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (timeFilter === "today") {
      result = result.filter(sale => {
        const saleDate = new Date(sale.saleDate || sale.createdAt);
        return saleDate >= startOfToday;
      });
    } else if (timeFilter === "week") {
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      result = result.filter(sale => {
        const saleDate = new Date(sale.saleDate || sale.createdAt);
        return saleDate >= oneWeekAgo;
      });
    } else if (timeFilter === "month") {
      const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      result = result.filter(sale => {
        const saleDate = new Date(sale.saleDate || sale.createdAt);
        return saleDate >= oneMonthAgo;
      });
    }

    // Filter by Document Type (BOLETA/FACTURA)
    if (docFilter !== "all") {
      result = result.filter(sale => (sale.documentType || "BOLETA") === docFilter);
    }

    // Filter by Channel (Caja Física / Web & App)
    if (channelFilter === "local") {
      result = result.filter(sale => !sale.isOnline);
    } else if (channelFilter === "online") {
      result = result.filter(sale => sale.isOnline);
    }

    // Apply Search Term (ID, código verificación, DNI/RUC, nombre, producto, SKU o S/N)
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter(sale => {
        const idMatch = sale.id?.toString() === term;
        const codeMatch = sale.receiptCode?.toLowerCase().includes(term);
        const docMatch = sale.clientDocument?.toLowerCase().includes(term);
        const nameMatch = sale.clientName?.toLowerCase().includes(term);
        const itemMatch = (sale.items || []).some((it) =>
          it.productName?.toLowerCase().includes(term) ||
          it.sku?.toLowerCase().includes(term) ||
          (Array.isArray(it.serialNumbers) &&
            it.serialNumbers.some((sn) => sn.toLowerCase().includes(term)))
        );
        return idMatch || codeMatch || docMatch || nameMatch || itemMatch;
      });
    }

    return result;
  };

  const filteredSales = getFilteredSales();
  
  // Calculate Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredSales.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredSales.length / itemsPerPage);

  const handleOpenDetails = (sale) => {
    setSelectedSale(sale);
    setClientEmail(sale.clientEmail || "");
    setEmailSent(false);
    setEmailError("");
    setClaimReason("");
    setSelectedProductSku("all");
    setClaimSuccess(false);
    setClaimError("");
  };

  const handleCloseDetails = () => {
    setSelectedSale(null);
  };

  const handleLookupOnlineCode = async () => {
    const code = searchTerm.trim();
    if (!code) return;
    setLookupLoading(true);
    setError("");
    try {
      const found = await getSaleByCode(code);
      if (found) {
        handleOpenDetails(found);
      }
    } catch (err) {
      setError(err?.response?.data?.message || `No se encontró ningún comprobante con el código "${code}".`);
    } finally {
      setLookupLoading(false);
    }
  };

  const handlePrint = () => {
    const receiptEl = document.getElementById("printable-receipt");
    if (!receiptEl) return;
    const receiptHtml = receiptEl.innerHTML;
    const printWindow = window.open("", "_blank", "width=800,height=900");
    if (!printWindow) {
      alert("Por favor, permite las ventanas emergentes para imprimir.");
      return;
    }
    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8" />
          <title>Comprobante de Pago - Sistema PeruNec</title>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              font-family: 'Segoe UI', Roboto, Arial, sans-serif;
              background: white;
              color: #0f172a;
              padding: 32px;
            }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          ${receiptHtml}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
      printWindow.onafterprint = () => printWindow.close();
    };
  };

  const handleSendEmail = async () => {
    if (!selectedSale) return;
    const targetEmail = clientEmail.trim();
    if (!targetEmail) {
      setEmailError("Por favor, ingrese un correo electrónico.");
      return;
    }
    setSendingEmail(true);
    setEmailSent(false);
    setEmailError("");
    try {
      await sendReceiptEmail(selectedSale.id, targetEmail);
      setEmailSent(true);
      setTimeout(() => setEmailSent(false), 5000);
    } catch (err) {
      console.error(err);
      setEmailError(
        err?.response?.data?.message || "No se pudo enviar el correo. Verifique la configuración."
      );
    } finally {
      setSendingEmail(false);
    }
  };

  const handleRegisterClaim = async () => {
    if (!selectedSale || !claimReason.trim()) {
      setClaimError("Por favor, describa el motivo del reclamo.");
      return;
    }
    setRegisteringClaim(true);
    setClaimSuccess(false);
    setClaimError("");
    let skuParam = null;
    let serialParam = null;
    if (selectedProductSku && selectedProductSku !== "all") {
      if (selectedProductSku.startsWith("serial::")) {
        const rest = selectedProductSku.slice("serial::".length);
        const splitIdx = rest.indexOf("::");
        skuParam = rest.slice(0, splitIdx) || null;
        serialParam = rest.slice(splitIdx + 2) || null;
      } else {
        skuParam = selectedProductSku;
      }
    }
    try {
      await createClaim(selectedSale.id, claimReason.trim(), skuParam, serialParam);
      setClaimSuccess(true);
      setClaimReason("");
    } catch (err) {
      console.error(err);
      if (err?.response?.data) {
        const data = err.response.data;
        if (data.message) {
          setClaimError(data.message);
        } else {
          const errorMsg = Object.entries(data)
            .map(([field, msg]) => `${msg}`)
            .join(", ");
          setClaimError(errorMsg || "Error de validación.");
        }
      } else {
        setClaimError("Error al registrar el reclamo.");
      }
    } finally {
      setRegisteringClaim(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Historial de Ventas y Pedidos</h1>
        <p className="text-slate-500 text-sm">
          Consulta comprobantes emitidos en caja física y tienda web/app por código (PN-...), DNI, SKU o Número de Serie (S/N).
        </p>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Main Table Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        {/* Filters and Controls */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Time Filter */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl">
              {[
                { id: "today", label: "Hoy" },
                { id: "week", label: "Semana" },
                { id: "month", label: "Mes" },
                { id: "all", label: "Todos" }
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => { setTimeFilter(btn.id); setCurrentPage(1); }}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    timeFilter === btn.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* Document Filter */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl">
              {[
                { id: "all", label: "Todos" },
                { id: "BOLETA", label: "Boletas" },
                { id: "FACTURA", label: "Facturas" }
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => { setDocFilter(btn.id); setCurrentPage(1); }}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    docFilter === btn.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* Channel Filter */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl">
              {[
                { id: "all", label: "Todos los canales" },
                { id: "local", label: "Caja Física" },
                { id: "online", label: "Web & App" }
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => { setChannelFilter(btn.id); setCurrentPage(1); }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    channelFilter === btn.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search size={18} />
            </div>
            <input
              type="text"
              placeholder="Buscar por ID, Código Verif. (PN-...), S/N, SKU, DNI/RUC o Cliente..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchTerm.trim().toUpperCase().startsWith("PN-")) {
                  e.preventDefault();
                  handleLookupOnlineCode();
                }
              }}
              className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm font-semibold outline-none focus:border-slate-400 focus:bg-white transition"
            />
          </div>
          {searchTerm.trim() && (
            <button
              type="button"
              onClick={handleLookupOnlineCode}
              disabled={lookupLoading}
              className="px-4 py-3 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 whitespace-nowrap transition cursor-pointer disabled:opacity-50"
            >
              {lookupLoading ? "Buscando..." : "Buscar código Web/App"}
            </button>
          )}
        </div>

        {loading ? (
          <p className="text-slate-500 text-sm text-center py-12 font-semibold">Cargando historial...</p>
        ) : filteredSales.length === 0 ? (
          <div className="text-center py-12 text-slate-400 space-y-3">
            <Search size={40} className="mx-auto stroke-[1.5] text-slate-300" />
            <p className="text-xs font-semibold">No se encontraron ventas locales para los criterios seleccionados.</p>
            {searchTerm.trim() && (
              <button
                type="button"
                onClick={handleLookupOnlineCode}
                disabled={lookupLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
              >
                {lookupLoading ? "Buscando..." : `Buscar "${searchTerm.trim()}" en compras Web/App`}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3 px-3">Comprobante</th>
                    <th className="py-3 px-3">Código Verif.</th>
                    <th className="py-3 px-3">Fecha / Hora</th>
                    <th className="py-3 px-3">Cliente</th>
                    <th className="py-3 px-3">Pago</th>
                    <th className="py-3 px-3 text-right">Total</th>
                    <th className="py-3 px-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {currentItems.map((sale) => {
                    const serial = (sale.documentType || "BOLETA") === "FACTURA" ? "F001" : "B001";
                    const formattedNum = sale.id.toString().padStart(8, "0");
                    const serialsList = (sale.items || []).flatMap((it) => it.serialNumbers || []);
                    return (
                      <tr key={sale.id} className="hover:bg-slate-50/75 transition">
                        <td className="py-3 px-3">
                          <div className="font-extrabold text-slate-900">
                            {sale.documentType || "BOLETA"} {serial}-{formattedNum}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              sale.isOnline
                                ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                : "bg-slate-100 text-slate-600"
                            }`}>
                              {sale.isOnline ? "Web / App" : "Caja Física"}
                            </span>
                            {serialsList.map((sn) => (
                              <span
                                key={sn}
                                className="inline-flex items-center rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-blue-700 border border-blue-100"
                              >
                                S/N: {sn}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-blue-650">
                          {sale.receiptCode || "—"}
                        </td>
                        <td className="py-3 px-3 text-slate-500 font-medium">
                          {new Date(sale.saleDate || sale.createdAt).toLocaleDateString()} {" "}
                          <span className="text-[10px] text-slate-400 font-normal">
                            {new Date(sale.saleDate || sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-800">{sale.clientName || "PÚBLICO GENERAL"}</div>
                          {sale.clientDocument && (
                            <div className="text-[10px] text-slate-400 font-mono">
                              {sale.clientDocumentType || "DOC"}: {sale.clientDocument}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                            {sale.paymentMethod || "Efectivo"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-black text-slate-900 text-sm">
                          {formatPrice(sale.totalAmount)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => handleOpenDetails(sale)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition font-bold cursor-pointer"
                          >
                            <FileText size={13} />
                            Ver Detalle
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-xs text-slate-500">
                  Mostrando del {indexOfFirstItem + 1} al {Math.min(indexOfLastItem, filteredSales.length)} de {filteredSales.length} ventas
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-xs font-bold text-slate-800">
                    Página {currentPage} de {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* =================== DETAILS MODAL =================== */}
      <AnimatePresence>
        {selectedSale && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl relative max-h-[95vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="bg-slate-900 px-6 py-4 text-white relative flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <FileText size={20} className="text-slate-400" />
                  <span className="font-bold text-sm">Inspección de Comprobante</span>
                </div>
                <button
                  type="button"
                  onClick={handleCloseDetails}
                  className="text-white/60 hover:text-white transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto">
                <div id="printable-receipt" className="p-8 space-y-6 select-text text-slate-800">
                  {/* Brand Header */}
                  <div className="text-center space-y-1">
                    <div className="flex justify-center mb-2">
                      <div className="h-14 w-14 rounded-2xl bg-slate-900 text-white font-extrabold flex items-center justify-center text-xl">
                        PN
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold tracking-wider text-slate-900">SISTEMAS PERUNEC</h3>
                    <p className="text-[10px] text-slate-500 font-semibold uppercase">Sistemas y Negocios Electrónicos</p>
                    <p className="text-[10px] text-slate-500">Chiclayo, Lambayeque - Perú</p>
                    <p className="text-[10px] text-slate-400">RUC: 20123456789</p>
                  </div>

                  {/* Receipt Title */}
                  <div className="border-y border-dashed border-slate-300 py-3 text-center bg-slate-50/50">
                    <h4 className="text-xs font-extrabold text-slate-900 tracking-widest uppercase">
                      {selectedSale.documentType === "FACTURA" ? "FACTURA ELECTRÓNICA" : "BOLETA DE VENTA ELECTRÓNICA"}
                    </h4>
                    <p className="text-sm font-bold text-slate-800 mt-1">
                      {selectedSale.documentType === "FACTURA" ? "F001" : "B001"}-{selectedSale.id.toString().padStart(8, "0")}
                    </p>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-2 gap-y-2.5 text-xs border-b border-slate-100 pb-3.5">
                    <div>
                      <span className="text-slate-400 font-bold block uppercase text-[9px]">Fecha de Emisión</span>
                      <span className="font-semibold text-slate-800">
                        {new Date(selectedSale.saleDate || selectedSale.createdAt).toLocaleDateString("es-PE")}{" "}
                        {new Date(selectedSale.saleDate || selectedSale.createdAt).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block uppercase text-[9px]">Método de Pago</span>
                      <span className="font-semibold text-slate-800">{selectedSale.paymentMethod || "Efectivo"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block uppercase text-[9px]">Código Verif.</span>
                      <span className="font-mono font-bold text-blue-650 bg-blue-50/75 px-1.5 py-0.5 rounded text-[11px] border border-blue-100 uppercase tracking-wider select-all">
                        {selectedSale.receiptCode || "—"}
                      </span>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-slate-50">
                      <span className="text-slate-400 font-bold block uppercase text-[9px]">Cliente</span>
                      <span className="font-bold text-slate-900">{selectedSale.clientName || "PÚBLICO GENERAL"}</span>
                    </div>
                    {selectedSale.clientDocument && (
                      <div className="col-span-2">
                        <span className="text-slate-400 font-bold block uppercase text-[9px]">
                          {selectedSale.clientDocumentType || "Documento"}
                        </span>
                        <span className="font-mono font-bold text-slate-800">{selectedSale.clientDocument}</span>
                      </div>
                    )}
                    {selectedSale.clientEmail && (
                      <div className="col-span-2">
                        <span className="text-slate-400 font-bold block uppercase text-[9px]">Correo</span>
                        <span className="font-semibold text-slate-700">{selectedSale.clientEmail}</span>
                      </div>
                    )}
                  </div>

                  {/* Items List */}
                  <div className="space-y-3">
                    <div className="flex text-[9px] uppercase font-bold text-slate-400 border-b border-slate-150 pb-1.5">
                      <span className="flex-1">Producto</span>
                      <span className="w-12 text-center">Cant.</span>
                      <span className="w-16 text-right">Unit.</span>
                      <span className="w-20 text-right">Total</span>
                    </div>
                    <div className="space-y-2 border-b border-dashed border-slate-200 pb-3">
                      {selectedSale.items && selectedSale.items.map((item, index) => (
                        <div key={index} className="flex text-xs text-slate-800">
                          <span className="flex-1 font-semibold pr-2">
                            {item.productName}{" "}
                            {item.sku && (
                              <span className="text-[10px] text-slate-400 font-mono block">
                                SKU: {item.sku}
                              </span>
                            )}
                            {Array.isArray(item.serialNumbers) && item.serialNumbers.length > 0 && (
                              <span className="text-[10px] text-indigo-700 font-mono font-semibold block">
                                S/N: {item.serialNumbers.join(", ")}
                              </span>
                            )}
                          </span>
                          <span className="w-12 text-center text-slate-500 font-bold">{item.quantity}</span>
                          <span className="w-16 text-right text-slate-550">S/ {item.unitPrice.toFixed(2)}</span>
                          <span className="w-20 text-right font-bold text-slate-900">S/ {item.amount.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Totals */}
                  <div className="space-y-1.5 text-xs text-slate-600 flex flex-col items-end">
                    {Number(selectedSale.shippingCost || 0) > 0 && (
                      <div className="flex justify-between w-48 font-semibold">
                        <span>Costo de Envío:</span>
                        <span>S/ {Number(selectedSale.shippingCost).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between w-48 font-semibold">
                      <span>Op. Gravada:</span>
                      <span>S/ {(selectedSale.totalAmount / 1.18).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between w-48 font-semibold">
                      <span>IGV (18%):</span>
                      <span>S/ {(selectedSale.totalAmount - (selectedSale.totalAmount / 1.18)).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between w-48 font-extrabold text-sm text-slate-900 pt-2 border-t border-slate-200">
                      <span>Importe Total:</span>
                      <span>S/ {selectedSale.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Legal Footer */}
                  <div className="text-center text-[9px] text-slate-400 space-y-0.5 pt-4 border-t border-slate-100">
                    <p>Representación impresa de {selectedSale.documentType === "FACTURA" ? "la Factura" : "la Boleta de Venta"} Electrónica.</p>
                    <p>¡Gracias por su preferencia!</p>
                  </div>
                </div>

                {/* Email Sent Confirmation */}
                {emailSent && (
                  <div className="mx-6 mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-bold">
                    <CheckCircle2 size={15} className="text-emerald-600" />
                    <span>Comprobante enviado al correo: {clientEmail || "correo@cliente.com"}</span>
                  </div>
                )}

                {/* Email error display */}
                {emailError && (
                  <div className="mx-6 mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2 font-bold">
                    <AlertCircle size={15} className="text-red-600" />
                    <span>{emailError}</span>
                  </div>
                )}

                {/* Claim success display */}
                {claimSuccess && (
                  <div className="mx-6 mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-bold">
                    <CheckCircle2 size={15} className="text-emerald-600" />
                    <span>¡Reclamo registrado exitosamente! El administrador lo revisará.</span>
                  </div>
                )}

                {/* Claim error display */}
                {claimError && (
                  <div className="mx-6 mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2 font-bold">
                    <AlertCircle size={15} className="text-red-650" />
                    <span>{claimError}</span>
                  </div>
                )}
              </div>

              {/* Receipt Actions Footer */}
              <div className="bg-slate-50 p-6 border-t border-slate-100 flex flex-col gap-4 shrink-0">
                {/* Claim Registration Section */}
                <div className="border-t border-slate-200 pt-4 flex flex-col gap-3">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <ClipboardList size={13} className="text-slate-450" /> Registrar Reclamo / Devolución
                  </label>
                  
                  {/* Select product to claim */}
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Seleccionar Producto a Reclamar</span>
                    <select
                      value={selectedProductSku}
                      onChange={(e) => setSelectedProductSku(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none cursor-pointer focus:border-slate-400"
                    >
                      <option value="all">Toda la compra (General)</option>
                      {selectedSale.items && selectedSale.items.flatMap((item, idx) => {
                        if (Array.isArray(item.serialNumbers) && item.serialNumbers.length > 0) {
                          return item.serialNumbers.map((sn) => (
                            <option key={`${idx}-${sn}`} value={`serial::${item.sku || ""}::${sn}`}>
                              {item.productName} — S/N: {sn} {item.sku ? `(SKU: ${item.sku})` : ""}
                            </option>
                          ));
                        }
                        return [
                          <option key={idx} value={item.sku}>
                            {item.productName} {item.sku ? `(SKU: ${item.sku})` : ""}
                          </option>,
                        ];
                      })}
                    </select>
                  </div>

                  <div className="flex gap-2 items-start">
                    <textarea
                      placeholder="Escriba aquí el motivo detallado del reclamo del cliente..."
                      value={claimReason}
                      onChange={(e) => setClaimReason(e.target.value)}
                      rows={2}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-400 resize-none"
                    />
                    <button
                      onClick={handleRegisterClaim}
                      disabled={registeringClaim || !claimReason.trim()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 text-xs font-bold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer h-12 shrink-0 self-end"
                    >
                      {registeringClaim ? (
                        <span className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        "Registrar"
                      )}
                    </button>
                  </div>
                </div>

                {/* Email Address Edit Input */}
                <div className="flex flex-col gap-1.5 border-t border-slate-200 pt-4">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Correo del Cliente para Re-envío
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      placeholder="cliente@correo.com"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-400"
                    />
                    <button
                      onClick={handleSendEmail}
                      disabled={sendingEmail}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-bold transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {sendingEmail ? (
                        <span className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Mail size={13} />
                      )}
                      Re-enviar
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-4">
                  <button
                    onClick={handlePrint}
                    className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
                  >
                    <Printer size={15} />
                    Imprimir Comprobante
                  </button>
                  <button
                    onClick={handleCloseDetails}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Cerrar Vista
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default CajeroSalesHistoryPage;
