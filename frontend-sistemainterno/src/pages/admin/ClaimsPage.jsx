import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ClipboardList, 
  Search, 
  Check, 
  X, 
  AlertCircle, 
  FileText,
  Clock,
  Printer,
  Mail,
  CheckCircle2
} from "lucide-react";
import { getClaims, updateClaimStatus, getSales, sendReceiptEmail } from "@/services/saleService";
import { getAllOrders } from "@/services/orderService";
import { useAuth } from "@/contexts/AuthContext";

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function ClaimsPage() {
  const { user } = useAuth();
  const role = user?.role?.toUpperCase();
  const isAdmin = role === "ADMINISTRADOR";

  const [claims, setClaims] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all, PENDIENTE, APROBADO, RECHAZADO

  // Detail view of the sale associated with the claim
  const [selectedSale, setSelectedSale] = useState(null);
  const [clientEmail, setClientEmail] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState("");

  // Resolution Modal State (for Admin)
  const [resolvingClaimId, setResolvingClaimId] = useState(null);
  const [selectedResolution, setSelectedResolution] = useState("Devolución de dinero");
  const [unitAction, setUnitAction] = useState("SUPPLIER_RMA");
  const resolvingClaim = claims.find((c) => c.id === resolvingClaimId) || null;

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [claimsData, salesData, ordersData] = await Promise.all([
        getClaims(),
        getSales(),
        getAllOrders().catch(() => [])
      ]);
      setClaims(claimsData || []);
      const combined = [...(salesData || []), ...(ordersData || []).map((o) => ({ ...o, documentType: o.documentType || "BOLETA" }))];
      setSales(combined);
    } catch (err) {
      console.error(err);
      setError("Error al cargar la información de reclamos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenResolveModal = (claimId) => {
    setResolvingClaimId(claimId);
    setSelectedResolution("Devolución de dinero");
    setUnitAction("SUPPLIER_RMA");
  };

  const handleCloseResolveModal = () => {
    setResolvingClaimId(null);
  };

  const handleApproveClaim = async () => {
    if (!resolvingClaimId) return;
    const effectiveUnitAction = resolvingClaim?.serialNumber ? unitAction : null;
    try {
      const updated = await updateClaimStatus(
        resolvingClaimId,
        "APROBADO",
        selectedResolution,
        effectiveUnitAction
      );
      setClaims((prev) =>
        prev.map((c) => (c.id === resolvingClaimId ? { ...c, ...updated } : c))
      );
      handleCloseResolveModal();
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Error al aprobar el reclamo.");
    }
  };

  const handleRejectClaim = async (claimId) => {
    const confirmReject = window.confirm("¿Está seguro de que desea rechazar este reclamo?");
    if (!confirmReject) return;
    try {
      const updated = await updateClaimStatus(claimId, "RECHAZADO", null);
      setClaims(prev => prev.map(c => c.id === claimId ? { ...c, status: updated.status, resolution: null } : c));
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Error al rechazar el reclamo.");
    }
  };

  const handleOpenSaleDetails = (saleId) => {
    const sale = sales.find(s => s.id === saleId);
    if (!sale) {
      alert("Comprobante asociado no encontrado en la base de datos de ventas locales.");
      return;
    }
    setSelectedSale(sale);
    setClientEmail(sale.clientEmail || "");
    setEmailSent(false);
    setEmailError("");
  };

  const handleCloseDetails = () => {
    setSelectedSale(null);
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

  const getFilteredClaims = () => {
    let result = [...claims];

    // Filter by status
    if (statusFilter !== "all") {
      result = result.filter(c => c.status === statusFilter);
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = result.filter(c => 
        c.receiptCode?.toLowerCase().includes(term) ||
        c.clientName?.toLowerCase().includes(term) ||
        c.clientDocument?.toLowerCase().includes(term) ||
        c.productSku?.toLowerCase().includes(term) ||
        c.serialNumber?.toLowerCase().includes(term) ||
        c.supplierName?.toLowerCase().includes(term) ||
        c.reason?.toLowerCase().includes(term) ||
        c.saleId?.toString() === term
      );
    }

    return result;
  };

  const filteredClaims = getFilteredClaims();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Buzón de Reclamos y Devoluciones</h1>
        <p className="text-slate-500 text-sm">
          {isAdmin 
            ? "Revisa, aprueba o rechaza las solicitudes de reclamo registradas por los cajeros."
            : "Consulta el estado y seguimiento de los reclamos de clientes registrados."}
        </p>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Claims List Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        {/* Filters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl w-fit">
            {[
              { id: "all", label: "Todos" },
              { id: "PENDIENTE", label: "Pendientes" },
              { id: "APROBADO", label: "Aprobados" },
              { id: "RECHAZADO", label: "Rechazados" }
            ].map((btn) => (
              <button
                key={btn.id}
                onClick={() => setStatusFilter(btn.id)}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  statusFilter === btn.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search size={18} />
          </div>
          <input
            type="text"
            placeholder="Buscar por Código Verif., Documento Cliente o motivo del reclamo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm font-semibold outline-none focus:border-slate-400 focus:bg-white transition"
          />
        </div>

        {loading ? (
          <p className="text-slate-500 text-sm text-center py-12 font-semibold">Cargando buzón...</p>
        ) : filteredClaims.length === 0 ? (
          <div className="text-center py-12 text-slate-400 space-y-2">
            <ClipboardList size={40} className="mx-auto stroke-[1.5] text-slate-300" />
            <p className="text-xs font-semibold">No se encontraron reclamos registrados.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Código Verif.</th>
                  <th className="py-3 px-3">Fecha Reclamo</th>
                  <th className="py-3 px-3">Cliente / Doc.</th>
                  <th className="py-3 px-3 w-1/3">Motivo / Explicación</th>
                  <th className="py-3 px-3 text-center">Estado</th>
                  <th className="py-3 px-3 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredClaims.map((claim) => {
                  return (
                    <tr key={claim.id} className="hover:bg-slate-50/50 transition">
                      <td className="py-3 px-3 font-mono font-bold text-blue-650">
                        {claim.receiptCode || "—"}
                      </td>
                      <td className="py-3 px-3 text-slate-500 font-medium">
                        {new Date(claim.createdAt).toLocaleDateString()} {" "}
                        <span className="text-[10px] text-slate-400">
                          {new Date(claim.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800">{claim.clientName || "PÚBLICO GENERAL"}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{claim.clientDocument}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-650 font-medium leading-relaxed">
                        {claim.productSku ? (
                          <div className="mb-1 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-100">
                              SKU: {claim.productSku}
                            </span>
                            {claim.serialNumber && (
                              <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-mono font-bold text-indigo-700 border border-indigo-200">
                                S/N: {claim.serialNumber}
                              </span>
                            )}
                            {claim.supplierName && (
                              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 border border-slate-200">
                                Prov: {claim.supplierName}
                                {claim.supplierOrderId ? ` (ORD-${String(claim.supplierOrderId).padStart(6, "0")})` : ""}
                              </span>
                            )}
                            {claim.unitStatus && (
                              <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                                {claim.unitStatus}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="mb-1">
                            <span className="inline-flex items-center rounded-md bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-slate-200">
                              Reclamo General
                            </span>
                          </div>
                        )}
                        <div className="font-semibold text-slate-800">{claim.reason}</div>
                        {claim.status === "APROBADO" && claim.resolution && (
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-emerald-700 font-bold bg-emerald-50 w-fit px-2 py-0.5 rounded border border-emerald-25">
                            <span>Solución: {claim.resolution}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          claim.status === "APROBADO"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : claim.status === "RECHAZADO"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          {claim.status === "PENDIENTE" && <Clock size={11} />}
                          {claim.status === "APROBADO" && <Check size={11} />}
                          {claim.status === "RECHAZADO" && <X size={11} />}
                          {claim.status}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenSaleDetails(claim.saleId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition font-bold cursor-pointer"
                            title="Ver comprobante de venta"
                          >
                            <FileText size={13} />
                            Venta
                          </button>

                          {isAdmin && claim.status === "PENDIENTE" && (
                            <>
                              <button
                                onClick={() => handleOpenResolveModal(claim.id)}
                                className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
                                title="Resolver / Aprobar Reclamo"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={() => handleRejectClaim(claim.id)}
                                className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition cursor-pointer"
                                title="Rechazar Reclamo"
                              >
                                <X size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* =================== VIEW SALE DETAILS MODAL =================== */}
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
              <div className="bg-slate-900 px-6 py-4 text-white relative flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <FileText size={20} className="text-slate-400" />
                  <span className="font-bold text-sm">Comprobante de Pago Relacionado</span>
                </div>
                <button
                  type="button"
                  onClick={handleCloseDetails}
                  className="text-white/60 hover:text-white transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                <div id="printable-receipt" className="p-8 space-y-6 select-text text-slate-800">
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

                  <div className="border-y border-dashed border-slate-300 py-3 text-center bg-slate-50/50">
                    <h4 className="text-xs font-extrabold text-slate-900 tracking-widest uppercase">
                      {selectedSale.documentType === "FACTURA" ? "FACTURA ELECTRÓNICA" : "BOLETA DE VENTA ELECTRÓNICA"}
                    </h4>
                    <p className="text-sm font-bold text-slate-800 mt-1">
                      {selectedSale.documentType === "FACTURA" ? "F001" : "B001"}-{selectedSale.id.toString().padStart(8, "0")}
                    </p>
                  </div>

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

                  <div className="text-center text-[9px] text-slate-400 space-y-0.5 pt-4 border-t border-slate-100">
                    <p>Representación impresa de {selectedSale.documentType === "FACTURA" ? "la Factura" : "la Boleta de Venta"} Electrónica.</p>
                    <p>¡Gracias por su preferencia!</p>
                  </div>
                </div>

                {emailSent && (
                  <div className="mx-6 mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-bold">
                    <CheckCircle2 size={15} className="text-emerald-600" />
                    <span>Comprobante enviado al correo: {clientEmail || "correo@cliente.com"}</span>
                  </div>
                )}

                {emailError && (
                  <div className="mx-6 mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2 font-bold">
                    <AlertCircle size={15} className="text-red-650" />
                    <span>{emailError}</span>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 p-6 border-t border-slate-100 flex flex-col gap-4 shrink-0">
                <div className="flex flex-col gap-1.5">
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

                <div className="grid grid-cols-2 gap-3">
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

      {/* =================== RESOLUTION MODAL (ADMIN) =================== */}
      <AnimatePresence>
        {resolvingClaimId && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <ClipboardList size={18} className="text-emerald-600" />
                  Resolver Reclamo
                </h3>
                <button onClick={handleCloseResolveModal} className="text-slate-400 hover:text-slate-600">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <p className="text-slate-500 font-medium leading-relaxed">
                  Por favor, seleccione el método de resolución de este reclamo para procesar la aprobación:
                </p>

                <div className="flex flex-col gap-2">
                  {[
                    "Devolución de dinero",
                    "Cambio de producto",
                    "Servicio Técnico / Garantía"
                  ].map((option) => (
                    <label
                      key={option}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
                        selectedResolution === option 
                          ? "border-emerald-500 bg-emerald-50/50 font-bold text-emerald-950" 
                          : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name="resolutionOption"
                        checked={selectedResolution === option}
                        onChange={() => setSelectedResolution(option)}
                        className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>

                {resolvingClaim?.serialNumber && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-2.5 text-[11px] text-indigo-900 space-y-0.5">
                      <div>
                        <strong>Unidad S/N:</strong> <span className="font-mono">{resolvingClaim.serialNumber}</span>
                      </div>
                      {resolvingClaim.supplierName && (
                        <div>
                          <strong>Proveedor de origen:</strong> {resolvingClaim.supplierName}
                          {resolvingClaim.supplierOrderId
                            ? ` (ORD-${String(resolvingClaim.supplierOrderId).padStart(6, "0")})`
                            : ""}
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Acción sobre la unidad física (S/N)
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {[
                        {
                          value: "SUPPLIER_RMA",
                          label: "Enviar a garantía del proveedor (RMA)",
                          desc: "Marca el S/N como EN_GARANTIA_PROVEEDOR para reclamo al proveedor.",
                        },
                        {
                          value: "DAMAGED",
                          label: "Marcar unidad como dañada / baja",
                          desc: "Registra el S/N como DANADO sin regresar al stock vendible.",
                        },
                        {
                          value: "RESTOCK",
                          label: "Reingresar al stock disponible",
                          desc: "Marca el S/N como DISPONIBLE y suma +1 unidad vendible.",
                        },
                      ].map((act) => (
                        <label
                          key={act.value}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                            unitAction === act.value
                              ? "border-indigo-500 bg-indigo-50/50 text-indigo-950"
                              : "border-slate-200 hover:bg-slate-50 text-slate-700"
                          }`}
                        >
                          <input
                            type="radio"
                            name="unitAction"
                            checked={unitAction === act.value}
                            onChange={() => setUnitAction(act.value)}
                            className="mt-0.5 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                          />
                          <div>
                            <div className="font-bold text-xs">{act.label}</div>
                            <div className="text-[10px] text-slate-500">{act.desc}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleApproveClaim}
                  className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 transition cursor-pointer"
                >
                  Confirmar Aprobación
                </button>
                <button
                  onClick={handleCloseResolveModal}
                  className="flex-1 rounded-xl border border-slate-200 hover:bg-slate-55 text-slate-700 font-bold text-xs py-3 transition cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default ClaimsPage;
