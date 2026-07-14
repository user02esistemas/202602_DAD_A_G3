import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Truck,
  Package,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  ArrowUpDown,
  Check,
  X,
  Eye,
  AlertTriangle,
  FileImage,
  UserCheck
} from "lucide-react";
import { getAllOrders } from "@/services/orderService";
import { 
  getAllEnvios, 
  createEnvio, 
  updateEnvioEstado, 
  getRepartidores, 
  updateEnvioRepartidor,
  verificarEntregaExito,
  registrarInfraccion
} from "@/services/envioService";
import { getImageUrl } from "@/utils/imageUrl";
import Pagination from "@/components/common/Pagination";
import { SelectPickerButton } from "@/components/common/SelectPickerModal";
import { useAuth } from "@/contexts/AuthContext";
import { Phone, MessageCircle } from "lucide-react";

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function DespachosPage() {
  const { user } = useAuth();
  const userRole = user?.role?.toUpperCase();

  const [orders, setOrders] = useState([]);
  const [envios, setEnvios] = useState([]);
  const [repartidores, setRepartidores] = useState([]);
  const [selectedRepartidores, setSelectedRepartidores] = useState({});
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Verification Modal State
  const [verificacionModal, setVerificacionModal] = useState(null);
  const [infractionReason, setInfractionReason] = useState("");

  // Filters & search state
  const [searchQuery, setSearchQuery] = useState(
    () => sessionStorage.getItem("despachos_searchQuery") || ""
  );
  const [statusFilter, setStatusFilter] = useState(
    () => sessionStorage.getItem("despachos_statusFilter") || "ALL"
  );
  const [driverFilter, setDriverFilter] = useState(
    () => sessionStorage.getItem("despachos_driverFilter") || "ALL"
  );
  const [sortOrder, setSortOrder] = useState(
    () => sessionStorage.getItem("despachos_sortOrder") || "DEFAULT"
  );
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(
    () => Number(sessionStorage.getItem("despachos_currentPage")) || 0
  );
  const itemsPerPage = 8;

  // Persist filter states in sessionStorage
  useEffect(() => {
    sessionStorage.setItem("despachos_searchQuery", searchQuery);
    sessionStorage.setItem("despachos_statusFilter", statusFilter);
    sessionStorage.setItem("despachos_driverFilter", driverFilter);
    sessionStorage.setItem("despachos_sortOrder", sortOrder);
    sessionStorage.setItem("despachos_currentPage", currentPage.toString());
  }, [searchQuery, statusFilter, driverFilter, sortOrder, currentPage]);

  const getRepartidorActiveCount = (repId) => {
    return envios.filter(e => e.repartidorId === repId && e.estado === "en_camino").length;
  };

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const ordersData = await getAllOrders();
      const onlineOrders = (ordersData || []).filter(o => o.shippingAddress != null);
      const sortedOrders = onlineOrders.sort(
        (a, b) => new Date(b.saleDate) - new Date(a.saleDate)
      );
      setOrders(sortedOrders);

      const enviosData = await getAllEnvios();
      setEnvios(enviosData || []);

      const repsData = await getRepartidores();
      setRepartidores(repsData || []);
    } catch (err) {
      console.error(err);
      setError("Error al cargar los datos de despacho.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateEnvio = async (saleId, address) => {
    const repartidorId = selectedRepartidores[saleId];
    if (!repartidorId) {
      setError("Por favor, selecciona un repartidor antes de despachar.");
      return;
    }
    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      await createEnvio(saleId, Number(repartidorId), address);
      setSuccessMsg(`¡Orden de despacho para Pedido #${saleId} generada correctamente!`);
      await loadData();
      window.setTimeout(() => setSuccessMsg(""), 3500);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "No se pudo generar la orden de despacho.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateEnvioEstado = async (envioId, newEstado) => {
    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      await updateEnvioEstado(envioId, newEstado);
      setSuccessMsg(`¡Despacho actualizado a "${newEstado}" con éxito!`);
      await loadData();
      window.setTimeout(() => setSuccessMsg(""), 3500);
    } catch (err) {
      console.error(err);
      setError("No se pudo actualizar el estado del despacho.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateEnvioRepartidor = async (envioId, newRepartidorId) => {
    if (!newRepartidorId) return;
    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      await updateEnvioRepartidor(envioId, Number(newRepartidorId));
      setSuccessMsg("¡Repartidor reasignado con éxito!");
      await loadData();
      window.setTimeout(() => setSuccessMsg(""), 3500);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "No se pudo reasignar el repartidor.");
    } finally {
      setActionLoading(false);
    }
  };

  // Delivery Verification Handlers
  const handleApproveDelivery = async (envioId) => {
    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      await verificarEntregaExito(envioId);
      setSuccessMsg("¡Entrega verificada y finalizada conforme!");
      setVerificacionModal(null);
      await loadData();
      window.setTimeout(() => setSuccessMsg(""), 3500);
    } catch (err) {
      console.error(err);
      setError("No se pudo registrar la aprobación de la entrega.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectDelivery = async (envioId) => {
    if (!infractionReason.trim()) {
      alert("Por favor, ingresa el motivo o justificación de la infracción.");
      return;
    }
    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      await registrarInfraccion(envioId, infractionReason.trim());
      setSuccessMsg("Infracción registrada. Se ha notificado al Administrador vía correo.");
      setVerificacionModal(null);
      setInfractionReason("");
      await loadData();
      window.setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      console.error(err);
      setError("No se pudo reportar la infracción de entrega.");
    } finally {
      setActionLoading(false);
    }
  };

  // Filtering
  const filteredOrders = useMemo(() => {
    let result = [...orders];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(o => {
        const envio = envios.find((e) => e.saleId === o.id);
        return (
          o.id.toString().includes(query) ||
          o.shippingAddress?.toLowerCase().includes(query) ||
          o.shippingCity?.toLowerCase().includes(query) ||
          (envio?.repartidorName?.toLowerCase().includes(query))
        );
      });
    }

    if (statusFilter !== "ALL") {
      result = result.filter(o => {
        const envio = envios.find((e) => e.saleId === o.id);
        if (statusFilter === "RECIBIDO" || statusFilter === "PREPARADO") {
          return o.status === statusFilter && !envio;
        } else {
          return envio?.estado === statusFilter.toLowerCase();
        }
      });
    }

    if (driverFilter !== "ALL") {
      result = result.filter(o => {
        const envio = envios.find((e) => e.saleId === o.id);
        if (driverFilter === "UNASSIGNED") {
          return !envio;
        }
        return envio?.repartidorId === Number(driverFilter);
      });
    }

    if (sortOrder === "A-Z") {
      result.sort((a, b) => (a.shippingAddress || "").localeCompare(b.shippingAddress || ""));
    } else if (sortOrder === "Z-A") {
      result.sort((a, b) => (b.shippingAddress || "").localeCompare(a.shippingAddress || ""));
    }

    return result;
  }, [orders, envios, searchQuery, statusFilter, driverFilter, sortOrder]);

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage) || 1;

  const paginatedOrders = useMemo(() => {
    const start = currentPage * itemsPerPage;
    return filteredOrders.slice(start, start + itemsPerPage);
  }, [filteredOrders, currentPage]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(0);
  };

  const handleStatusFilterChange = (e) => {
    setStatusFilter(e.target.value);
    setCurrentPage(0);
  };

  const handleDriverFilterChange = (e) => {
    setDriverFilter(e.target.value);
    setCurrentPage(0);
  };

  const handleSortChange = (e) => {
    setSortOrder(e.target.value);
    setCurrentPage(0);
  };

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
              <h1 className="text-2xl font-bold tracking-tight">Gestión de Despachos y Envíos</h1>
              <p className="text-slate-300 text-sm mt-0.5">
                Genera órdenes de despacho para pedidos preparados, asigna repartidores y valida la recepción final de entregas.
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Messages */}
      {successMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700 font-bold flex items-center gap-2 shadow-xs">
          <CheckCircle2 size={16} />
          {successMsg}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 font-bold flex items-center gap-2 shadow-xs">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* Filters board */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Buscar por ID, dirección o chofer..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-xs font-semibold text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={handleStatusFilterChange}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
        >
          <option value="ALL">Todos los Estados</option>
          <option value="RECIBIDO">Recibido (Sin Empaque)</option>
          <option value="PREPARADO">Preparado (Listo para Despacho)</option>
          <option value="PENDIENTE">Despacho Pendiente</option>
          <option value="EN_CAMINO">En Camino (Repartidor en Ruta)</option>
          <option value="ENTREGADO">Entregado</option>
          <option value="CANCELADO">Cancelado</option>
        </select>

        {/* Driver Filter */}
        <select
          value={driverFilter}
          onChange={handleDriverFilterChange}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
        >
          <option value="ALL">Todos los Repartidores</option>
          <option value="UNASSIGNED">Sin Repartidor Asignado</option>
          {repartidores.map(rep => (
            <option key={rep.id} value={rep.id}>
              {rep.firstName} {rep.lastName}
            </option>
          ))}
        </select>

        {/* Sort */}
        <div className="flex items-center gap-2">
          <span className="text-slate-400">
            <ArrowUpDown size={15} />
          </span>
          <select
            value={sortOrder}
            onChange={handleSortChange}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
          >
            <option value="DEFAULT">Sin ordenar (Por defecto)</option>
            <option value="A-Z">Dirección Destino (A - Z)</option>
            <option value="Z-A">Dirección Destino (Z - A)</option>
          </select>
        </div>
      </div>

      {/* Dispatch List */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Package size={20} /> Pedidos Online y Control de Despachos
        </h2>

        {loading ? (
          <p className="text-slate-500 text-sm text-center py-8">Cargando despachos...</p>
        ) : filteredOrders.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-8">No se encontraron pedidos online.</p>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500 font-medium text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-2">Código de Pedido</th>
                    <th className="py-3 px-2">Dirección de Destino</th>
                    <th className="py-3 px-2">Almacén</th>
                    <th className="py-3 px-2">Repartidor Asignado</th>
                    <th className="py-3 px-2">Estado Despacho</th>
                    <th className="py-3 px-2">Verificación</th>
                    <th className="py-3 px-2 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedOrders.map((order) => {
                    const envio = envios.find((e) => e.saleId === order.id);
                    const fullAddress = `${order.shippingAddress}, ${order.shippingCity}`;
                    return (
                      <tr key={order.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                        <td className="py-3 px-2 font-bold text-slate-800">{order.receiptCode || `#${order.id}`}</td>
                        <td className="py-3 px-2 text-slate-600">
                          <p className="font-medium text-slate-800">{order.shippingAddress}</p>
                          <p className="text-xs text-slate-400">{order.shippingCity}</p>
                        </td>
                        <td className="py-3 px-2">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            order.status === "RECIBIDO" || order.status === "PENDIENTE"
                              ? "bg-amber-100 text-amber-700"
                              : order.status === "PREPARADO"
                              ? "bg-violet-100 text-violet-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-slate-600">
                          {envio ? (
                            envio.estado === "pendiente" ? (
                              <SelectPickerButton
                                label="Repartidor"
                                items={repartidores}
                                value={envio.repartidorId || ""}
                                getItemId={(rep) => rep.id}
                                getItemLabel={(rep) => {
                                  const count = getRepartidorActiveCount(rep.id);
                                  return `${rep.firstName} ${rep.lastName} ${count > 0 ? `(${count} envíos en ruta)` : " (Disponible)"}`;
                                }}
                                placeholder="Asignar repartidor..."
                                onChange={(val) => handleUpdateEnvioRepartidor(envio.id, val)}
                                noLabel={true}
                              />
                            ) : (
                              <span className="font-semibold text-slate-800">{envio.repartidorName}</span>
                            )
                          ) : order.status === "PREPARADO" ? (
                            <SelectPickerButton
                              label="Repartidor"
                              items={repartidores}
                              value={selectedRepartidores[order.id] || ""}
                              getItemId={(rep) => rep.id}
                              getItemLabel={(rep) => {
                                const count = getRepartidorActiveCount(rep.id);
                                  return `${rep.firstName} ${rep.lastName} ${count > 0 ? `(${count} envíos en ruta)` : " (Disponible)"}`;
                              }}
                              placeholder="Asignar repartidor..."
                              onChange={(val) =>
                                setSelectedRepartidores({
                                  ...selectedRepartidores,
                                  [order.id]: val,
                                })
                              }
                              noLabel={true}
                            />
                          ) : (
                            <span className="text-xs text-slate-450 italic">Esperando empaque</span>
                          )}
                        </td>
                        <td className="py-3 px-2">
                          {envio ? (
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                              envio.estado === "pendiente"
                                ? "bg-amber-100 text-amber-700"
                                : envio.estado === "en_camino"
                                ? "bg-blue-100 text-blue-700"
                                : envio.estado === "entregado"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-700"
                            }`}>
                              {envio.estado}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Sin despachar</span>
                          )}
                        </td>

                        {/* Verification Column for Almacenero check */}
                        <td className="py-3 px-2">
                          {envio && envio.estado === "entregado" ? (
                            <div className="space-y-1">
                              {envio.verificationStatus === "pendiente" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase">
                                  <Clock size={10} /> Por Verificar
                                </span>
                              )}
                              {envio.verificationStatus === "aprobado" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800 uppercase">
                                  <CheckCircle2 size={10} /> Conforme
                                </span>
                              )}
                              {envio.verificationStatus === "infraccion" && (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-800 uppercase">
                                    <AlertTriangle size={10} /> Infracción
                                  </span>
                                  <p className="text-[10px] text-rose-600 font-semibold italic max-w-40 truncate" title={envio.verificationNotes}>
                                    {envio.verificationNotes}
                                  </p>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </td>

                        <td className="py-3 px-2 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {envio && envio.estado === "entregado" && (
                              <button
                                onClick={() => setVerificacionModal(envio)}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                              >
                                <Eye size={13} />
                                {envio.verificationStatus === "pendiente" ? "Verificar" : "Ver pruebas"}
                              </button>
                            )}

                            {envio ? (
                               <select
                                 value={envio.estado}
                                 disabled={userRole !== "ADMINISTRADOR"}
                                 onChange={(e) => handleUpdateEnvioEstado(envio.id, e.target.value)}
                                 className="px-2 py-1.5 rounded-lg border border-slate-350 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                               >
                                 <option value="pendiente">Pendiente</option>
                                 <option value="en_camino">En Camino</option>
                                 <option value="entregado">Entregado</option>
                                 <option value="cancelado">Cancelado</option>
                               </select>
                            ) : order.status === "PREPARADO" ? (
                              <button
                                onClick={() => handleCreateEnvio(order.id, fullAddress)}
                                disabled={actionLoading || !selectedRepartidores[order.id]}
                                className="px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition-all cursor-pointer"
                              >
                                Despachar
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400 italic">No listo</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            )}
          </div>
        )}
      </div>

      {/* ===================== VERIFICATION & INFRACTION MODAL ===================== */}
      <AnimatePresence>
        {verificacionModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-lg"
            >
              <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between">
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <UserCheck size={16} />
                  Verificación de Entrega - Pedido {verificacionModal.receiptCode || `#${verificacionModal.saleId}`}
                </h3>
                <button 
                  onClick={() => {
                    setVerificacionModal(null);
                    setInfractionReason("");
                  }} 
                  className="text-white/60 hover:text-white transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5">
                {/* Proof Panel */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 space-y-3 text-xs text-slate-700">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] font-bold text-slate-450 uppercase block">Repartidor</span>
                      <p className="font-semibold text-slate-800 mt-0.5">{verificacionModal.repartidorName}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-450 uppercase block">Quién recibió</span>
                      <p className="font-semibold text-slate-850 mt-0.5">{verificacionModal.receivedBy || "No registrado"}</p>
                    </div>
                  </div>
                  {verificacionModal.evidencePhoto ? (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-450 uppercase block flex items-center gap-1">
                        <FileImage size={11} /> Foto Evidencia Registrada
                      </span>
                      <img 
                        src={getImageUrl(verificacionModal.evidencePhoto)} 
                        alt="Evidencia del despacho" 
                        className="w-full max-h-48 object-cover rounded-xl border border-slate-200 shadow-xs" 
                      />
                    </div>
                  ) : (
                    <div className="p-3 text-center rounded-xl bg-amber-50 text-amber-700 font-semibold flex items-center justify-center gap-1.5 border border-amber-100">
                      <AlertCircle size={14} /> El repartidor no subió ninguna foto de prueba.
                    </div>
                  )}
                </div>

                {/* Status indicator */}
                {verificacionModal.verificationStatus !== "pendiente" && (
                  <div className={`p-4 rounded-xl border text-xs font-semibold ${
                    verificacionModal.verificationStatus === "aprobado" 
                      ? "bg-emerald-50 text-emerald-800 border-emerald-100" 
                      : "bg-rose-50 text-rose-800 border-rose-100"
                  }`}>
                    <p className="font-bold uppercase mb-1">
                      {verificacionModal.verificationStatus === "aprobado" ? "✓ Aprobado conforme" : "✗ Infracción Registrada"}
                    </p>
                    <p className="font-normal italic">Verificación: {verificacionModal.verificationNotes}</p>
                  </div>
                )}

                {/* Admin-only contact card */}
                {userRole === "ADMINISTRADOR" && (
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3 text-xs text-slate-700">
                    <span className="font-bold text-slate-950 block text-[10px] uppercase tracking-wider">CONTACTAR AL REPARTIDOR</span>
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-semibold text-slate-800">{verificacionModal.repartidorName}</p>
                        <p className="text-xs text-slate-450 mt-0.5">{verificacionModal.repartidorPhone || "Sin teléfono registrado"}</p>
                      </div>
                      {verificacionModal.repartidorPhone && (
                        <div className="flex gap-2">
                          <a
                            href={`tel:${verificacionModal.repartidorPhone.replace(/\D/g, "")}`}
                            className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] shadow-sm transition cursor-pointer"
                          >
                            <Phone size={12} />
                            Llamar
                          </a>
                          <a
                            href={`https://wa.me/${(() => {
                              const cleaned = verificacionModal.repartidorPhone.replace(/\D/g, "");
                              return cleaned.startsWith("51") ? cleaned : "51" + cleaned;
                            })()}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] shadow-sm transition cursor-pointer"
                          >
                            <MessageCircle size={12} />
                            WhatsApp
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Verification/Infraction controls for non-admins */}
                {userRole !== "ADMINISTRADOR" && verificacionModal.verificationStatus === "pendiente" ? (
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleApproveDelivery(verificacionModal.id)}
                        disabled={actionLoading}
                        className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-3.5 transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Check size={16} />
                        Verificar Conforme
                      </button>
                    </div>

                    <div className="border-t border-slate-100 pt-4 space-y-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        ¿Hay alguna infracción? Registrar Motivo:
                      </label>
                      <textarea
                        rows={2}
                        value={infractionReason}
                        onChange={(e) => setInfractionReason(e.target.value)}
                        placeholder="Ej: Foto borrosa, no coincide la dirección o no se ve el DNI del cliente..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-400 resize-none"
                      />
                      <button
                        onClick={() => handleRejectDelivery(verificacionModal.id)}
                        disabled={actionLoading || !infractionReason.trim()}
                        className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs py-3 transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        <X size={15} />
                        Reportar Infracción (Notificar al Admin)
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setVerificacionModal(null);
                      setInfractionReason("");
                    }}
                    className="w-full rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs py-3 transition"
                  >
                    Cerrar
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Simple internal implementation for RefreshCw which is missing in imports
function RefreshCw({ size, className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}

export default DespachosPage;
