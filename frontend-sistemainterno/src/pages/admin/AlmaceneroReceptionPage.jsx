import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ClipboardList, 
  Search, 
  Check, 
  X, 
  AlertCircle, 
  CheckCircle,
  FileText,
  Clock,
  Package,
  Truck,
  Building,
  AlertTriangle,
  Phone,
  Mail,
  Send,
  Eye
} from "lucide-react";
import { getSupplierOrders, receiveSupplierOrder, sendSupplierOrderEmail } from "@/services/supplierOrderService";
import { getImageUrl } from "@/utils/imageUrl";

function AlmaceneroReceptionPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Search filter
  const [searchTerm, setSearchTerm] = useState("");

  // Modal to receive order
  const [verifyingOrder, setVerifyingOrder] = useState(null);
  const [receivedQuantities, setReceivedQuantities] = useState({}); // itemId -> qty
  const [receivedSerials, setReceivedSerials] = useState({}); // itemId -> raw text
  const [showOptionalSerials, setShowOptionalSerials] = useState({}); // itemId -> bool
  const [serialError, setSerialError] = useState("");
  const [receiveStatus, setReceiveStatus] = useState("RECIBIDO_CONFORME");
  const [receptionNotes, setReceptionNotes] = useState("");
  const [savingReceipt, setSavingReceipt] = useState(false);

  const parseSerialList = (text) =>
    String(text || "")
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  // Predefined incident reasons options
  const [incidentReason, setIncidentReason] = useState("INCOMPLETO");
  const [customDetails, setCustomDetails] = useState("");

  // Modal to view details (Ver Detalles)
  const [detailedOrder, setDetailedOrder] = useState(null);

  // Modal to notify admin via email / trigger incident
  const [notifyingOrder, setNotifyingOrder] = useState(null);
  const [emailText, setEmailText] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getSupplierOrders();
      setOrders(data || []);
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar las órdenes de reabastecimiento.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleOpenReceiveModal = (order) => {
    setVerifyingOrder(order);
    setReceiveStatus("RECIBIDO_CONFORME");
    setReceptionNotes("");
    setIncidentReason("INCOMPLETO");
    setCustomDetails("");
    
    // Default received quantities to requested quantities
    const qtys = {};
    order.items.forEach((item) => {
      qtys[item.id] = item.quantityRequested;
    });
    setReceivedQuantities(qtys);
    setError("");
    setSuccess("");
  };

  const handleQuantityChange = (itemId, val) => {
    const num = Math.max(0, parseInt(val) || 0);
    setReceivedQuantities((prev) => ({
      ...prev,
      [itemId]: num,
    }));
  };

  const handleSaveReceipt = async (e) => {
    e.preventDefault();
    setSavingReceipt(true);
    setError("");
    setSuccess("");

    const finalNotes = receiveStatus !== "RECIBIDO_CONFORME" 
      ? `[${incidentReason}] ${customDetails.trim()}`
      : receptionNotes.trim();

    setSerialError("");
    const serialMap = {};
    for (const item of verifyingOrder?.items || []) {
      const qty = Number(receivedQuantities[item.id] ?? 0);
      const parsed = parseSerialList(receivedSerials[item.id]);
      if (qty > 0 && item.requiresSerial) {
        if (parsed.length !== qty) {
          setSerialError(
            `El producto "${item.productName}" requiere ${qty} número(s) de serie únicos (ingresados: ${parsed.length}).`
          );
          setSavingReceipt(false);
          return;
        }
        const upperSet = new Set(parsed.map((s) => s.toUpperCase()));
        if (upperSet.size !== parsed.length) {
          setSerialError(
            `Hay números de serie duplicados en "${item.productName}". Cada unidad debe tener un S/N único.`
          );
          setSavingReceipt(false);
          return;
        }
      } else if (parsed.length > 0) {
        if (parsed.length !== qty) {
          setSerialError(
            `En "${item.productName}", los S/N opcionales (${parsed.length}) deben coincidir con la cantidad recibida (${qty}).`
          );
          setSavingReceipt(false);
          return;
        }
        const upperSet = new Set(parsed.map((s) => s.toUpperCase()));
        if (upperSet.size !== parsed.length) {
          setSerialError(
            `Hay números de serie duplicados en "${item.productName}".`
          );
          setSavingReceipt(false);
          return;
        }
      }
      serialMap[item.id] = parsed;
    }

    const payload = {
      status: receiveStatus,
      notes: finalNotes,
      items: Object.keys(receivedQuantities).map((itemId) => ({
        itemId: parseInt(itemId),
        quantityReceived: receivedQuantities[itemId],
        serialNumbers: serialMap[parseInt(itemId)] || [],
      })),
    };

    try {
      const updatedOrder = await receiveSupplierOrder(verifyingOrder.id, payload);
      setOrders((prev) =>
        prev.map((o) => (o.id === verifyingOrder.id ? updatedOrder : o))
      );
      setSuccess(`¡La recepción de la orden ORD-${verifyingOrder.id} fue registrada con éxito en el sistema!`);
      setVerifyingOrder(null);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Error al registrar la recepción.");
    } finally {
      setSavingReceipt(false);
    }
  };

  const handleSendIncidentReport = async (e) => {
    e.preventDefault();
    setSendingEmail(true);
    setError("");
    setSuccess("");
    try {
      // Send incident email notification to admin / store
      await sendSupplierOrderEmail(notifyingOrder.id, "admin@perunec.com");
      setSuccess("¡La notificación de la incidencia ha sido enviada al administrador!");
      setNotifyingOrder(null);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Error al enviar la notificación.");
    } finally {
      setSendingEmail(false);
    }
  };

  const getFilteredOrders = () => {
    if (!searchTerm.trim()) return orders;
    const term = searchTerm.toLowerCase().trim();
    return orders.filter((o) =>
      o.supplierBusinessName?.toLowerCase().includes(term) ||
      o.id.toString() === term ||
      o.notes?.toLowerCase().includes(term) ||
      o.status?.toLowerCase().includes(term)
    );
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "RECIBIDO_CONFORME":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200";
      case "RECIBIDO_CON_OBSERVACIONES":
        return "bg-amber-50 text-amber-700 border border-amber-200";
      case "RECHAZADO":
        return "bg-rose-50 text-rose-700 border border-rose-200";
      case "CON_INCIDENCIA":
        return "bg-rose-100 text-rose-800 border border-rose-300 font-extrabold";
      default:
        return "bg-blue-50 text-blue-700 border border-blue-200 animate-pulse";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "RECIBIDO_CONFORME":
        return "RECIBIDO CONFORME";
      case "RECIBIDO_CON_OBSERVACIONES":
        return "RECIBIDO CON OBSERVACIONES";
      case "RECHAZADO":
        return "RECHAZADO";
      case "CON_INCIDENCIA":
        return "CON INCIDENCIA / INCOMPLETO";
      default:
        return "SOLICITADO";
    }
  };

  const filteredOrders = getFilteredOrders();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <Package className="text-slate-800" />
          Recepción y Control de Mercadería (Almacén)
        </h1>
        <p className="text-slate-500 text-sm">
          Verifica las órdenes de reabastecimiento que ingresan al almacén. Si hay incidencias, puedes llamar o notificar al proveedor directamente.
        </p>
      </div>

      {/* Messages */}
      {success && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2 font-semibold shadow-xs">
          <CheckCircle size={18} />
          {success}
        </div>
      )}
      {error && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2 shadow-xs">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Main List */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        {/* Search */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search size={18} />
          </div>
          <input
            type="text"
            placeholder="Buscar por proveedor, ID de orden o notas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm font-semibold outline-none focus:border-slate-400 focus:bg-white transition"
          />
        </div>

        {loading ? (
          <p className="text-slate-500 text-sm text-center py-12 font-semibold">Cargando órdenes de almacén...</p>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-12 text-slate-400 space-y-2">
            <ClipboardList size={40} className="mx-auto stroke-[1.5] text-slate-350" />
            <p className="text-xs font-semibold">No se encontraron órdenes de compra registradas.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div 
                key={order.id} 
                className="rounded-2xl border border-slate-100 p-5 hover:border-slate-200 transition bg-slate-50/20 space-y-4"
              >
                {/* Header card */}
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-455 bg-slate-100 px-2 py-1 rounded-md font-mono">
                      ORD-{order.id.toString().padStart(6, "0")}
                    </span>
                    <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5">
                      <Building size={14} className="text-slate-455" />
                      {order.supplierBusinessName}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-slate-400 font-bold">
                      {new Date(order.orderDate).toLocaleDateString()}
                    </span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${getStatusBadgeClass(order.status)}`}>
                      {order.status === "SOLICITADO" && <Clock size={11} />}
                      {getStatusText(order.status)}
                    </span>
                  </div>
                </div>

                {/* Details grid */}
                <div className="grid md:grid-cols-[1.5fr_1fr] gap-6 items-start">
                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Items requested */}
                    <div className="space-y-2 col-span-2 md:col-span-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Productos</span>
                      <div className="space-y-2">
                        {order.items && order.items.slice(0, 2).map((item) => (
                          <div key={item.id} className="border-b border-slate-50 pb-2 space-y-0.5 text-xs flex gap-3 items-center">
                            {item.productImage ? (
                              <img
                                src={getImageUrl(item.productImage)}
                                alt={item.productName}
                                className="w-10 h-10 object-cover rounded-xl border border-slate-100 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 bg-slate-100 text-slate-405 flex items-center justify-center rounded-xl border border-slate-100 shrink-0">
                                <Package size={15} />
                              </div>
                            )}
                            <div className="flex-1">
                              <div className="flex justify-between">
                                <span className="font-semibold text-slate-700 block truncate max-w-[180px]">
                                  {item.productName}
                                </span>
                                <span className="font-bold text-slate-900 font-mono text-xs">
                                  Cant: {item.quantityRequested}{" "}
                                </span>
                              </div>
                              <span className="font-mono text-[9px] text-slate-400 block mt-0.5">
                                SKU: {item.productSku || "—"} | Fab: {item.productFactoryCode || "—"}
                              </span>
                            </div>
                          </div>
                        ))}
                        {order.items && order.items.length > 2 && (
                          <p className="text-[10px] text-slate-400 font-semibold italic">
                            + {order.items.length - 2} productos adicionales
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Notes / Comments */}
                    <div className="space-y-3 col-span-2 md:col-span-1">
                      <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Instrucciones del Pedido</span>
                        <p className="text-xs font-semibold text-slate-650 leading-relaxed italic line-clamp-2">
                          {order.notes || "Sin especificaciones de despacho registradas."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2.5 items-end justify-end no-print self-center">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setDetailedOrder(order)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 text-xs font-bold transition cursor-pointer shrink-0"
                      >
                        <Eye size={14} />
                        Ver Detalles
                      </button>

                      {order.status === "SOLICITADO" && (
                        <>
                          <button
                            onClick={() => handleOpenReceiveModal(order)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4.5 py-2.5 text-xs font-bold transition cursor-pointer shrink-0 shadow-sm"
                          >
                            <Check size={14} />
                            Recibir y Verificar
                          </button>
                          <button
                            onClick={() => {
                              handleOpenReceiveModal(order);
                              setReceiveStatus("CON_INCIDENCIA");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 text-xs font-bold transition cursor-pointer shrink-0 shadow-sm"
                          >
                            <AlertTriangle size={14} />
                            Reportar Incidencia
                          </button>
                        </>
                      )}
                    </div>

                    {order.status !== "SOLICITADO" && (
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="text-[10px] text-slate-450 font-extrabold uppercase italic tracking-wider">
                          Verificado y Cerrado
                        </span>
                        {order.status !== "RECIBIDO_CONFORME" && order.status !== "CON_INCIDENCIA" && order.supplierEmail && (
                          <button
                            onClick={() => setNotifyingOrder(order)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition font-bold text-[10px] cursor-pointer"
                          >
                            <Mail size={12} />
                            Notificar Incidencia
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =================== DETAILS MODAL (VER DETALLES) =================== */}
      <AnimatePresence>
        {detailedOrder && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-3xl flex flex-col max-h-[85vh]"
            >
              <div className="bg-slate-900 px-6 py-4.5 text-white flex items-center justify-between shrink-0">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <ClipboardList size={18} className="text-slate-400" />
                  Detalles del Pedido ORD-{detailedOrder.id.toString().padStart(6, "0")}
                </h3>
                <button 
                  onClick={() => setDetailedOrder(null)} 
                  className="text-white/60 hover:text-white transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Info block */}
                <div className="grid md:grid-cols-2 gap-4 bg-slate-50 p-4.5 rounded-2xl border border-slate-100">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Proveedor</span>
                    <p className="font-bold text-slate-800 text-sm flex items-center gap-1">
                      <Building size={14} className="text-slate-500" />
                      {detailedOrder.supplierBusinessName}
                    </p>
                    <p className="text-xs text-slate-500 font-semibold">Representante: {detailedOrder.supplierContactName || "—"}</p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Contacto Proveedor</span>
                    <p className="text-xs text-slate-600 font-semibold">Correo: {detailedOrder.supplierEmail || "—"}</p>
                    <p className="text-xs text-slate-600 font-semibold">Teléfono: {detailedOrder.supplierPhone || "—"}</p>
                  </div>

                  <div className="col-span-2 border-t border-slate-200 pt-3 mt-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Notas de Orden</span>
                    <p className="text-xs font-semibold text-slate-650 italic leading-relaxed">
                      {detailedOrder.notes || "Sin especificaciones de despacho registradas."}
                    </p>
                  </div>
                </div>

                {/* Items list */}
                <div className="space-y-3.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block border-b border-slate-100 pb-1.5">
                    Lista de Productos Solicitados
                  </span>

                  <div className="space-y-3">
                    {detailedOrder.items && detailedOrder.items.map((item) => (
                      <div 
                        key={item.id} 
                        className="flex gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50/20 hover:bg-slate-50/50 transition items-center"
                      >
                        {item.productImage ? (
                          <img
                            src={getImageUrl(item.productImage)}
                            alt={item.productName}
                            className="w-14 h-14 object-cover rounded-xl border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 bg-slate-100 text-slate-400 flex items-center justify-center rounded-xl border border-slate-200 shrink-0">
                            <Package size={24} />
                          </div>
                        )}

                        <div className="flex-1">
                          <span className="font-extrabold text-slate-800 text-sm block">{item.productName}</span>
                          <div className="grid grid-cols-2 gap-2 mt-1">
                            <span className="font-mono text-xs text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded-md w-fit">
                              SKU: {item.productSku || "—"}
                            </span>
                            <span className="font-mono text-xs text-slate-600 font-bold bg-slate-100 px-2 py-0.5 rounded-md w-fit">
                              FAB: {item.productFactoryCode || "—"}
                            </span>
                          </div>
                          {item.notes && (
                            <p className="text-[10px] text-slate-550 italic mt-2">
                              <strong>Especificación:</strong> {item.notes}
                            </p>
                          )}
                        </div>

                        <div className="text-right shrink-0 bg-slate-100 px-4 py-2 rounded-xl">
                          <span className="text-[9px] font-bold text-slate-400 uppercase block">Pedido</span>
                          <span className="font-extrabold text-slate-800 text-sm font-mono">{item.quantityRequested} u.</span>
                          {detailedOrder.status !== "SOLICITADO" && (
                            <span className="block text-[10px] font-bold text-slate-600 font-mono mt-0.5">
                              Recibido: {item.quantityReceived} u.
                            </span>
                          )}
                          {Array.isArray(item.serialNumbers) && item.serialNumbers.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-slate-200/80 text-left max-w-[230px]">
                              <span className="text-[9px] font-bold uppercase text-indigo-700 block mb-1">
                                S/N Recibidos ({item.serialNumbers.length})
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {item.serialNumbers.map((sn) => (
                                  <span
                                    key={sn}
                                    className="rounded bg-white px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-700 border border-slate-200"
                                  >
                                    {sn}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-end shrink-0">
                <button
                  onClick={() => setDetailedOrder(null)}
                  className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-6 py-2.5 text-xs font-bold transition cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =================== VERIFY RECEIPT MODAL =================== */}
      <AnimatePresence>
        {verifyingOrder && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-3xl flex flex-col max-h-[90vh]"
            >
              <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Check size={18} className="text-slate-400" />
                  Verificar Ingreso de Pedido ORD-{verifyingOrder.id.toString().padStart(6, "0")}
                </h3>
                <button 
                  onClick={() => setVerifyingOrder(null)} 
                  className="text-white/60 hover:text-white transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveReceipt} className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Supplier Info bar */}
                <div className="grid md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Proveedor</span>
                    <span className="font-bold text-slate-700">{verifyingOrder.supplierBusinessName}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Contacto</span>
                    <span className="font-semibold text-slate-600">{verifyingOrder.supplierContactName || "—"}</span>
                  </div>
                  {verifyingOrder.notes && (
                    <div className="col-span-3 border-t border-slate-200 pt-2.5">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Notas del Administrador</span>
                      <p className="text-xs font-semibold text-slate-655 italic leading-relaxed">{verifyingOrder.notes}</p>
                    </div>
                  )}
                </div>

                {/* Items received verification */}
                <div className="space-y-3.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block border-b border-slate-100 pb-1.5">
                    Verificar Cantidades Recibidas por Producto
                  </span>

                  <div className="space-y-3.5">
                    {verifyingOrder.items && verifyingOrder.items.map((item) => (
                      <div 
                        key={item.id} 
                        className="flex flex-col gap-3 p-3.5 rounded-xl border border-slate-100 bg-slate-50/10 hover:bg-slate-50/20 transition"
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div className="flex items-center gap-3 flex-1">
                             {item.productImage ? (
                               <img
                                 src={getImageUrl(item.productImage)}
                                 alt={item.productName}
                                 className="w-12 h-12 object-cover rounded-xl border border-slate-200 shrink-0"
                               />
                             ) : (
                               <div className="w-12 h-12 bg-slate-100 text-slate-400 flex items-center justify-center rounded-xl border border-slate-200 shrink-0">
                                 <Package size={20} />
                               </div>
                             )}
                             <div className="flex-1">
                               <span className="font-bold text-slate-800 text-xs block">{item.productName}</span>
                               {item.productSku && (
                                 <span className="font-mono text-[10px] text-slate-400 font-semibold block mt-0.5">
                                   SKU Tienda: {item.productSku}
                                 </span>
                               )}
                               {item.productFactoryCode && (
                                 <span className="font-mono text-[10px] text-slate-500 font-semibold block mt-0.5">
                                   Cód. Fabricante: {item.productFactoryCode}
                                 </span>
                               )}
                             </div>
                           </div>

                          <div className="flex items-center gap-4 shrink-0">
                            <div className="text-right">
                              <span className="text-[9px] font-bold text-slate-400 uppercase block">Pedido</span>
                              <span className="font-extrabold text-slate-700 text-xs font-mono">{item.quantityRequested} u.</span>
                            </div>

                            <div className="flex flex-col gap-1 w-28">
                              <span className="text-[9px] font-bold text-slate-400 uppercase block text-right">Recibido</span>
                              <input
                                type="number"
                                min="0"
                                value={receivedQuantities[item.id] !== undefined ? receivedQuantities[item.id] : item.quantityRequested}
                                onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                                required
                                className="w-full text-right rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold outline-none focus:border-slate-400 font-mono"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Display requested product notes */}
                        {item.notes && (
                          <div className="text-[10px] text-slate-500 italic bg-white p-2 rounded-lg border border-slate-100">
                            <strong>Nota de Requerimiento:</strong> {item.notes}
                          </div>
                        )}

                        {(() => {
                          const qty = Number(receivedQuantities[item.id] ?? 0);
                          if (qty <= 0) return null;
                          const isSerialActive = Boolean(item.requiresSerial || showOptionalSerials[item.id]);
                          const parsedSerials = parseSerialList(receivedSerials[item.id]);
                          const skuPrefix = (item.productSku || `SKU${item.productId || item.id}`)
                            .replace(/[^A-Za-z0-9]/g, "")
                            .slice(0, 6)
                            .toUpperCase();

                          if (!isSerialActive) {
                            return (
                              <div className="pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowOptionalSerials((prev) => ({ ...prev, [item.id]: true }))
                                  }
                                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                                >
                                  + Registrar números de serie (S/N) opcionalmente
                                </button>
                              </div>
                            );
                          }

                          return (
                            <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                                    Números de Serie (S/N)
                                  </span>
                                  {item.requiresSerial && (
                                    <span className="rounded-md bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                      Obligatorio
                                    </span>
                                  )}
                                  <span
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold font-mono ${
                                      parsedSerials.length === qty
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : "bg-amber-50 text-amber-700 border border-amber-200"
                                    }`}
                                  >
                                    {parsedSerials.length} / {qty}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const baseStamp = Date.now().toString(36).toUpperCase().slice(-4);
                                      const generated = Array.from({ length: qty }, (_, idx) =>
                                        `SN-${skuPrefix}-${verifyingOrder.id}-${baseStamp}-${String(idx + 1).padStart(2, "0")}`
                                      ).join("\n");
                                      setReceivedSerials((prev) => ({ ...prev, [item.id]: generated }));
                                      setSerialError("");
                                    }}
                                    className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-700 transition cursor-pointer"
                                  >
                                    Generar S/N ({qty})
                                  </button>
                                  {!item.requiresSerial && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setShowOptionalSerials((prev) => ({ ...prev, [item.id]: false }));
                                        setReceivedSerials((prev) => {
                                          const next = { ...prev };
                                          delete next[item.id];
                                          return next;
                                        });
                                        setSerialError("");
                                      }}
                                      className="text-[10px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                                    >
                                      Ocultar
                                    </button>
                                  )}
                                </div>
                              </div>
                              <textarea
                                rows={Math.min(Math.max(qty, 2), 5)}
                                value={receivedSerials[item.id] || ""}
                                onChange={(e) => {
                                  setReceivedSerials((prev) => ({ ...prev, [item.id]: e.target.value }));
                                  setSerialError("");
                                }}
                                placeholder={`Ingresa ${qty} número(s) de serie (uno por línea o separados por coma)...`}
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
                              />
                              {serialError && serialError.includes(`"${item.productName}"`) && (
                                <p className="text-[11px] font-semibold text-rose-600">{serialError}</p>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Status select & Predefined reasons */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Estado de la Recepción
                    </label>
                    <select
                      value={receiveStatus}
                      onChange={(e) => setReceiveStatus(e.target.value)}
                      required
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none cursor-pointer focus:border-slate-400"
                    >
                      <option value="RECIBIDO_CONFORME">Recibido Conforme (Todo coincide)</option>
                      <option value="RECIBIDO_CON_OBSERVACIONES">Recibido con Observaciones (Faltantes/Daños)</option>
                      <option value="CON_INCIDENCIA">Incidencia / Pedido Incompleto (Reportar al Admin)</option>
                      <option value="RECHAZADO">Rechazado (No se acepta mercadería)</option>
                    </select>
                  </div>

                  {receiveStatus !== "RECIBIDO_CONFORME" ? (
                    <>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Motivo / Categoría de la Incidencia
                        </label>
                        <select
                          value={incidentReason}
                          onChange={(e) => setIncidentReason(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none cursor-pointer focus:border-slate-400"
                        >
                          <option value="INCOMPLETO">Faltan Productos (Pedido Incompleto)</option>
                          <option value="DEFECTUOSO">Productos Defectuosos / Dañados de fábrica</option>
                          <option value="EMPAQUE_ABIERTO">Empaque Abierto / Dañado</option>
                          <option value="PRODUCTOS_INCORRECTOS">Productos Incorrectos (No solicitados)</option>
                          <option value="OTRO">Otro Motivo (Especificar detalles abajo)</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1.5 md:col-span-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Detalles de la Incidencia / Observaciones
                        </label>
                        <input
                          type="text"
                          placeholder="Especifica el problema (ej: Faltaron 2 laptops del proveedor)"
                          value={customDetails}
                          onChange={(e) => setCustomDetails(e.target.value)}
                          required
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-400"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        Notas u Observaciones del Almacenero (Opcional)
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Todo llegó en orden, caja sellada..."
                        value={receptionNotes}
                        onChange={(e) => setReceptionNotes(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-400"
                      />
                    </div>
                  )}
                </div>

                {/* Quick actions info */}
                {receiveStatus === "CON_INCIDENCIA" && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex gap-2 items-start text-xs text-rose-800">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                    <div>
                      <strong>Aviso de Incidencia:</strong> Al seleccionar este estado, se marcará la orden en el panel del administrador como "CON INCIDENCIA". Se enviará una alerta y se registrarán los faltantes detallados para que el administrador pueda contactar al proveedor.
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4 border-t border-slate-100 shrink-0">
                  <button
                    type="submit"
                    disabled={savingReceipt}
                    className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3.5 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {savingReceipt ? (
                      <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : receiveStatus === "CON_INCIDENCIA" ? (
                      "Reportar Incidencia al Admin"
                    ) : (
                      "Guardar Recepción de Mercadería"
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifyingOrder(null)}
                    className="flex-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs py-3.5 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =================== NOTIFY INCIDENT EMAIL MODAL =================== */}
      <AnimatePresence>
        {notifyingOrder && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Mail size={18} className="text-slate-700" />
                  Notificar Incidencia de Pedido
                </h3>
                <button onClick={() => setNotifyingOrder(null)} className="text-slate-400 hover:text-slate-600">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSendIncidentReport} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Enviar reporte al Admin
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe el incidente para que el administrador lo reciba y gestione..."
                    value={emailText}
                    onChange={(e) => setEmailText(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-400 resize-none font-sans"
                  />
                  <p className="text-[10px] text-slate-400">
                    Se enviará una alerta directa al administrador al correo <strong>admin@perunec.com</strong>.
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={sendingEmail}
                    className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-3 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {sendingEmail ? (
                      <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send size={12} />
                        Enviar Alerta
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifyingOrder(null)}
                    className="flex-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-755 font-bold text-xs py-3 transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AlmaceneroReceptionPage;
