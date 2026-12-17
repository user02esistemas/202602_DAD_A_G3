import React, { useEffect, useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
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
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  Search,
  ClipboardList
} from "lucide-react";
import { getAllOrders, updateOrderStatus } from "@/services/orderService";
import { getAvailableUnits } from "@/services/productUnitService";
import { getImageUrl } from "@/utils/imageUrl";

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function AlmaceneroPreparacionPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [checkedItems, setCheckedItems] = useState({});
  const [availableUnitsByProduct, setAvailableUnitsByProduct] = useState({});
  const [selectedSerialsByProduct, setSelectedSerialsByProduct] = useState({});
  const [manualSerialInput, setManualSerialInput] = useState({});
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  
  // List subtab: "por_preparar" | "preparados"
  const [listTab, setListTab] = useState("por_preparar");
  const [showOrderDetailsModal, setShowOrderDetailsModal] = useState(false);
  const [modalSearch, setModalSearch] = useState("");
  const [modalPage, setModalPage] = useState(1);

  // Leer parámetro query de orderId
  const queryParams = new URLSearchParams(location.search);
  const initialOrderId = queryParams.get("orderId");

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllOrders();
      // Ordenar por fecha desc
      const sorted = (data || []).sort(
        (a, b) => new Date(b.saleDate || b.createdAt) - new Date(a.saleDate || a.createdAt)
      );
      setOrders(sorted);

      // Si hay un orderId en el query, buscarlo y seleccionarlo
      if (initialOrderId) {
        const order = sorted.find((o) => String(o.id) === String(initialOrderId));
        if (order) {
          setSelectedOrder(order);
          // Si el pedido ya está preparado, poner la pestaña correspondiente
          if (order.status === "PREPARADO") {
            setListTab("preparados");
          } else {
            setListTab("por_preparar");
          }
        }
      } else if (selectedOrder) {
        const updated = sorted.find((o) => o.id === selectedOrder.id);
        if (updated) {
          setSelectedOrder(updated);
        }
      }
    } catch (err) {
      console.error(err);
      setError("Error al cargar los pedidos del almacén.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [initialOrderId]);

  useEffect(() => {
    let active = true;
    setSelectedSerialsByProduct({});

    const isPending =
      selectedOrder &&
      (selectedOrder.status === "RECIBIDO" || selectedOrder.status === "PENDIENTE");
    if (!isPending) {
      return;
    }

    const serialProductIds = Array.from(
      new Set(
        (selectedOrder.items || [])
          .filter((item) => item.requiresSerial && !(item.serialNumbers?.length > 0))
          .map((item) => item.productId)
      )
    );

    if (serialProductIds.length === 0) {
      return;
    }

    const fetchUnits = async () => {
      setLoadingUnits(true);
      try {
        const entries = await Promise.all(
          serialProductIds.map(async (productId) => {
            try {
              const units = await getAvailableUnits(productId);
              return [productId, Array.isArray(units) ? units : []];
            } catch {
              return [productId, []];
            }
          })
        );
        if (active) {
          setAvailableUnitsByProduct((prev) => ({
            ...prev,
            ...Object.fromEntries(entries),
          }));
        }
      } finally {
        if (active) setLoadingUnits(false);
      }
    };

    fetchUnits();
    return () => {
      active = false;
    };
  }, [selectedOrder?.id, selectedOrder?.status]);

  const toggleSerialSelection = (productId, serial, maxQty) => {
    setSelectedSerialsByProduct((prev) => {
      const current = prev[productId] || [];
      if (current.includes(serial)) {
        return { ...prev, [productId]: current.filter((s) => s !== serial) };
      }
      if (maxQty === 1) {
        return { ...prev, [productId]: [serial] };
      }
      if (current.length >= maxQty) {
        return prev;
      }
      return { ...prev, [productId]: [...current, serial] };
    });
  };

  const autoSelectFifoSerials = (productId, qty) => {
    const available = availableUnitsByProduct[productId] || [];
    const chosen = available.slice(0, qty).map((u) => u.serialNumber);
    setSelectedSerialsByProduct((prev) => ({ ...prev, [productId]: chosen }));
  };

  const addManualSerialToOrder = (productId, maxQty) => {
    const raw = (manualSerialInput[productId] || "").trim().toUpperCase();
    if (!raw) return;
    setSelectedSerialsByProduct((prev) => {
      const current = prev[productId] || [];
      if (current.some((s) => s.toUpperCase() === raw)) {
        return prev;
      }
      if (current.length >= maxQty) {
        if (maxQty === 1) return { ...prev, [productId]: [raw] };
        return prev;
      }
      return { ...prev, [productId]: [...current, raw] };
    });
    setManualSerialInput((prev) => ({ ...prev, [productId]: "" }));
    setError("");
  };

  const generateMissingSerialsForPacking = (item) => {
    const current = selectedSerialsByProduct[item.productId] || [];
    const available = availableUnitsByProduct[item.productId] || [];
    const next = [...current];
    for (const unit of available) {
      if (next.length >= item.quantity) break;
      if (!next.includes(unit.serialNumber)) {
        next.push(unit.serialNumber);
      }
    }
    const skuClean = (item.sku || `PRD${item.productId}`)
      .replace(/[^A-Za-z0-9]/g, "")
      .slice(0, 6)
      .toUpperCase();
    const stamp = Date.now().toString(36).toUpperCase().slice(-4);
    let idx = 1;
    while (next.length < item.quantity) {
      const candidate = `SN-${skuClean}-P${selectedOrder?.id || 0}-${stamp}-${String(idx++).padStart(2, "0")}`;
      if (!next.includes(candidate)) {
        next.push(candidate);
      }
    }
    setSelectedSerialsByProduct((prev) => ({ ...prev, [item.productId]: next }));
    setError("");
  };

  const hasPendingSerialMissing = (order) => {
    if (!order) return false;
    const isPending = order.status === "RECIBIDO" || order.status === "PENDIENTE";
    if (!isPending) return false;
    return (order.items || []).some((item) => {
      if (!item.requiresSerial || (item.serialNumbers?.length || 0) > 0) return false;
      return (selectedSerialsByProduct[item.productId]?.length || 0) !== item.quantity;
    });
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    const targetOrder = selectedOrder;
    if (targetOrder && targetOrder.id === orderId) {
      for (const item of targetOrder.items || []) {
        if (item.requiresSerial && !(item.serialNumbers?.length > 0)) {
          const picked = selectedSerialsByProduct[item.productId] || [];
          if (picked.length !== item.quantity) {
            setError(
              `Debes asignar ${item.quantity} número(s) de serie para "${item.productName}" antes de marcar como PREPARADO.`
            );
            return;
          }
        }
      }
    }

    const serialAssignments = {};
    for (const item of targetOrder?.items || []) {
      const picked = selectedSerialsByProduct[item.productId] || [];
      if (picked.length > 0) {
        serialAssignments[item.productId] = picked;
      }
    }

    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      await updateOrderStatus(
        orderId,
        newStatus,
        Object.keys(serialAssignments).length > 0 ? serialAssignments : null
      );
      setSuccessMsg(`¡Pedido #${orderId} marcado como listo para recojo (PREPARADO)!`);
      setSelectedOrder(null);
      setCheckedItems({});
      setSelectedSerialsByProduct({});
      
      // Limpiar query param para evitar re-seleccionar
      navigate("/almacenero/preparacion", { replace: true });
      await loadOrders();
      window.setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "No se pudo actualizar el estado del pedido.");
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

  const filteredItems = useMemo(() => {
    if (!selectedOrder || !selectedOrder.items) return [];
    return selectedOrder.items.filter(item => {
      const search = modalSearch.toLowerCase();
      return (
        item.productName.toLowerCase().includes(search) ||
        (item.sku && item.sku.toLowerCase().includes(search)) ||
        (item.brandName && item.brandName.toLowerCase().includes(search))
      );
    });
  }, [selectedOrder, modalSearch]);

  const totalPages = Math.ceil(filteredItems.length / 3) || 1;
  
  const paginatedItems = useMemo(() => {
    const startIndex = (modalPage - 1) * 3;
    return filteredItems.slice(startIndex, startIndex + 3);
  }, [filteredItems, modalPage]);

  // Filtrar pedidos según el estado
  const pendingOrders = useMemo(() => {
    return orders.filter((o) => o.status === "RECIBIDO" || o.status === "PENDIENTE");
  }, [orders]);

  const preparedOrders = useMemo(() => {
    return orders.filter((o) => o.status === "PREPARADO");
  }, [orders]);

  // Pedidos que se muestran en el listado izquierdo según la pestaña seleccionada
  const filteredOrders = useMemo(() => {
    return listTab === "por_preparar" ? pendingOrders : preparedOrders;
  }, [listTab, pendingOrders, preparedOrders]);

  return (
    <div className="space-y-6">
      {/* Header con botón para regresar al Dashboard */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <button
            onClick={() => navigate("/personal/almacenero")}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-all font-semibold cursor-pointer mb-1"
          >
            <ArrowLeft size={14} /> Volver al Dashboard
          </button>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ShoppingBag size={24} className="text-slate-700" /> Preparación de Pedidos
          </h1>
          <p className="text-slate-500 text-sm">
            Empaca los productos de los pedidos online y marca los checklists correspondientes.
          </p>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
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

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Order Lists (Filtered by subtabs) */}
        <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">
              Pedidos Disponibles ({filteredOrders.length})
            </h2>

            {/* List Tab switcher */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-250 shrink-0">
              <button
                onClick={() => {
                  setListTab("por_preparar");
                  setSelectedOrder(null);
                  navigate("/almacenero/preparacion", { replace: true });
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  listTab === "por_preparar"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Por Preparar ({pendingOrders.length})
              </button>
              <button
                onClick={() => {
                  setListTab("preparados");
                  setSelectedOrder(null);
                  navigate("/almacenero/preparacion", { replace: true });
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  listTab === "preparados"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Listos para Recojo ({preparedOrders.length})
              </button>
            </div>
          </div>

          {loading ? (
            <p className="text-slate-500 text-sm text-center py-8">Cargando pedidos...</p>
          ) : filteredOrders.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">No hay pedidos en esta sección.</p>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <div
                    key={order.id}
                    onClick={() => {
                      setSelectedOrder(order);
                      setCheckedItems({});
                      navigate(`/almacenero/preparacion?orderId=${order.id}`, { replace: true });
                    }}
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
                            : "bg-violet-100 text-violet-700"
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

                    <div className="text-right flex items-center gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{formatPrice(order.totalAmount)}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{order.items?.length || 0} items</p>
                      </div>
                      <ChevronRight size={16} className="text-slate-400" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Detailed preparation view */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">Detalles de Preparación</h2>

          {selectedOrder ? (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                <p className="font-bold text-sm text-slate-800">Pedido {selectedOrder.receiptCode || `#${selectedOrder.id}`}</p>
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">Destino:</span> {selectedOrder.shippingAddress}, {selectedOrder.shippingCity}
                </p>
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-700">Forma de Pago:</span> {selectedOrder.paymentMethod}
                </p>
              </div>

              {/* Checklist de empaque */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Productos a Alistar</p>
                  <span className="text-xs text-slate-500 font-semibold">
                    {selectedOrder.items?.filter(it => checkedItems[it.productId]).length || 0} de {selectedOrder.items?.length || 0} listos
                  </span>
                </div>
                <div className="space-y-2">
                  {selectedOrder.items?.map((item) => {
                    const isPending = selectedOrder.status === "RECIBIDO" || selectedOrder.status === "PENDIENTE";
                    const needsSerialPick =
                      isPending && item.requiresSerial && !(item.serialNumbers?.length > 0);
                    const availableUnits = availableUnitsByProduct[item.productId] || [];
                    const pickedSerials = selectedSerialsByProduct[item.productId] || [];
                    return (
                      <div
                        key={item.productId}
                        className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                          checkedItems[item.productId] ? "bg-slate-50/50 border-slate-200" : "border-slate-150"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={!isPending || !!checkedItems[item.productId]}
                              disabled={!isPending}
                              onChange={() => {
                                toggleItemCheck(item.productId);
                              }}
                              className="h-4.5 w-4.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer disabled:opacity-80 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className={`text-xs font-bold truncate ${
                                (isPending && checkedItems[item.productId]) ? "line-through text-slate-400 font-medium" : "text-slate-700"
                              }`}>
                                {item.productName}
                              </p>
                              {item.requiresSerial && (
                                <span className="inline-block mt-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                  Requiere S/N
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="text-xs text-slate-500 font-semibold shrink-0">x{item.quantity}</span>
                        </div>

                        {Array.isArray(item.serialNumbers) && item.serialNumbers.length > 0 && (
                          <div className="pt-2 border-t border-slate-100">
                            <span className="text-[10px] font-bold uppercase text-emerald-700 block mb-1">
                              S/N Asignados:
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {item.serialNumbers.map((sn) => (
                                <span
                                  key={sn}
                                  className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-mono font-bold text-emerald-800"
                                >
                                  {sn}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {needsSerialPick && (
                          <div className="pt-2 border-t border-slate-100 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                                Selecciona S/N ({pickedSerials.length} / {item.quantity})
                              </span>
                              {availableUnits.length >= item.quantity && (
                                <button
                                  type="button"
                                  onClick={() => autoSelectFifoSerials(item.productId, item.quantity)}
                                  className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700 transition cursor-pointer"
                                >
                                  Auto-asignar (FIFO)
                                </button>
                              )}
                            </div>

                            {loadingUnits && availableUnits.length === 0 ? (
                              <p className="text-[11px] text-slate-400">Cargando series disponibles...</p>
                            ) : (
                              <div className="space-y-2">
                                {availableUnits.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                                    {availableUnits.map((unit) => {
                                      const isSelected = pickedSerials.includes(unit.serialNumber);
                                      return (
                                        <button
                                          key={unit.id}
                                          type="button"
                                          onClick={() =>
                                            toggleSerialSelection(item.productId, unit.serialNumber, item.quantity)
                                          }
                                          className={`rounded-lg border px-2 py-1 text-[11px] font-mono font-semibold transition cursor-pointer ${
                                            isSelected
                                              ? "border-slate-900 bg-slate-900 text-white"
                                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                                          }`}
                                        >
                                          {unit.serialNumber}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}

                                {pickedSerials.filter((sn) => !availableUnits.some((u) => u.serialNumber === sn)).length > 0 && (
                                  <div className="flex flex-wrap gap-1.5">
                                    {pickedSerials
                                      .filter((sn) => !availableUnits.some((u) => u.serialNumber === sn))
                                      .map((sn) => (
                                        <button
                                          key={sn}
                                          type="button"
                                          onClick={() => toggleSerialSelection(item.productId, sn, item.quantity)}
                                          className="rounded-lg border border-indigo-700 bg-indigo-700 px-2 py-1 text-[11px] font-mono font-semibold text-white cursor-pointer"
                                          title="Clic para quitar"
                                        >
                                          {sn} ×
                                        </button>
                                      ))}
                                  </div>
                                )}

                                {availableUnits.length < item.quantity && (
                                  <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[10px] font-semibold text-slate-600">
                                        Escanea o registra el S/N físico de la caja:
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => generateMissingSerialsForPacking(item)}
                                        className="rounded-lg bg-slate-200 hover:bg-slate-300 px-2 py-1 text-[10px] font-bold text-slate-800 transition cursor-pointer"
                                      >
                                        Generar S/N
                                      </button>
                                    </div>
                                    <div className="flex gap-1.5">
                                      <input
                                        type="text"
                                        value={manualSerialInput[item.productId] || ""}
                                        onChange={(e) =>
                                          setManualSerialInput((prev) => ({
                                            ...prev,
                                            [item.productId]: e.target.value,
                                          }))
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            e.preventDefault();
                                            addManualSerialToOrder(item.productId, item.quantity);
                                          }
                                        }}
                                        placeholder="Ej: SN-LOGI-001"
                                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono outline-none focus:border-slate-400"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => addManualSerialToOrder(item.productId, item.quantity)}
                                        className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800 cursor-pointer"
                                      >
                                        Agregar
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Botón de Ver Detalle de los Productos (Alistado Detallado) */}
              <button
                onClick={() => {
                  setModalSearch("");
                  setModalPage(1);
                  setShowOrderDetailsModal(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-white border border-slate-300 py-3.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 cursor-pointer"
              >
                <ClipboardList size={16} />
                Ver Detalle de los Productos
              </button>

              {/* Action Button: Listo para Recojo */}
              {selectedOrder.status === "RECIBIDO" || selectedOrder.status === "PENDIENTE" ? (
                <button
                  onClick={() => handleUpdateStatus(selectedOrder.id, "PREPARADO")}
                  disabled={
                    actionLoading ||
                    selectedOrder.items?.some((it) => !checkedItems[it.productId]) ||
                    hasPendingSerialMissing(selectedOrder)
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {actionLoading ? "Procesando..." : "Listo para Recojo"}
                </button>
              ) : (
                <div className="p-3 text-center rounded-2xl bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-100 flex items-center justify-center gap-1.5">
                  <CheckCircle2 size={16} /> Pedido ya preparado y listo en almacén
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">
              <Package size={36} className="mx-auto text-slate-300 mb-3" />
              Selecciona un pedido de la lista para ver sus detalles y checklist de empaque.
            </div>
          )}
        </div>
      </div>

      {/* Modal de Detalle de Productos del Pedido */}
      {showOrderDetailsModal && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 flex flex-col gap-4 relative max-h-[90vh] overflow-y-auto">
            {/* Close button */}
            <button
              onClick={() => setShowOrderDetailsModal(false)}
              className="absolute top-4 right-4 h-8 w-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition"
            >
              ✕
            </button>

            {/* Header info */}
            <div>
              <h3 className="text-lg font-bold text-slate-900 leading-tight">
                Preparar Pedido {selectedOrder.receiptCode || `#${selectedOrder.id}`}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Busca, verifica especificaciones técnicas y marca los productos del pedido para su entrega.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search size={15} />
              </span>
              <input
                type="text"
                placeholder="Buscar por nombre de producto, SKU o marca..."
                value={modalSearch}
                onChange={(e) => {
                  setModalSearch(e.target.value);
                  setModalPage(1);
                }}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition-all bg-slate-50"
              />
            </div>

            {/* Paginated Products list inside the modal */}
            <div className="space-y-3 my-1">
              {filteredItems.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-400">
                  No se encontraron productos para la búsqueda "{modalSearch}".
                </div>
              ) : (
                paginatedItems.map((item) => {
                  const isPending = selectedOrder.status === "RECIBIDO" || selectedOrder.status === "PENDIENTE";
                  const isChecked = !!checkedItems[item.productId];
                  return (
                    <div
                      key={item.productId}
                      onClick={() => isPending && toggleItemCheck(item.productId)}
                      className={`flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-2xl border transition-all cursor-pointer select-none hover:bg-slate-50/50 ${
                        isChecked ? "bg-slate-50/70 border-slate-300" : "border-slate-150"
                      }`}
                    >
                      {/* Checkbox */}
                      <div className="flex items-center h-full pt-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={!isPending || isChecked}
                          disabled={!isPending}
                          onChange={() => toggleItemCheck(item.productId)}
                          className="h-5 w-5 rounded border-slate-355 text-slate-900 focus:ring-slate-900 cursor-pointer disabled:opacity-80"
                        />
                      </div>

                      {/* Imagen del Producto */}
                      <div className="h-20 w-20 rounded-xl bg-slate-100 flex items-center justify-center border border-slate-150 shrink-0 overflow-hidden">
                        {item.imageUrl ? (
                          <img
                            src={getImageUrl(item.imageUrl)}
                            alt={item.productName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400">Sin foto</span>
                        )}
                      </div>

                      {/* Info & specs */}
                      <div className="flex-1 min-w-0 space-y-1 text-center sm:text-left">
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {item.brandName || "Sin Marca"}
                        </span>
                        
                        <h4 className={`text-sm font-bold truncate ${
                          (isPending && isChecked) ? "line-through text-slate-400 font-medium" : "text-slate-800"
                        }`}>
                          {item.productName}
                        </h4>

                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                          <p>SKU: <span className="text-slate-700">{item.sku || "N/A"}</span></p>
                          <p>Cantidad requerida: <span className="text-slate-900 font-bold">x{item.quantity}</span></p>
                        </div>

                        {item.description && (
                          <div className="bg-slate-100/50 p-2.5 rounded-xl border border-slate-150/40 text-xs text-slate-600 mt-1 max-h-16 overflow-y-auto text-left">
                            <span className="font-semibold text-slate-500 text-[10px] uppercase block tracking-wider mb-0.5">Especificaciones:</span>
                            {item.description}
                          </div>
                        )}

                        {Array.isArray(item.serialNumbers) && item.serialNumbers.length > 0 && (
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pt-1">
                            <span className="text-[10px] font-bold uppercase text-emerald-700">S/N:</span>
                            {item.serialNumbers.map((sn) => (
                              <span
                                key={sn}
                                className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-emerald-800"
                              >
                                {sn}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination controls inside modal */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">
                <button
                  onClick={() => setModalPage(p => Math.max(1, p - 1))}
                  disabled={modalPage === 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <ChevronLeft size={14} /> Anterior
                </button>
                <span>
                  Página {modalPage} de {totalPages}
                </span>
                <button
                  onClick={() => setModalPage(p => Math.min(totalPages, p + 1))}
                  disabled={modalPage === totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  Siguiente <ChevronRight size={14} />
                </button>
              </div>
            )}

            {/* Summary & Save buttons */}
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-1">
              <span className="text-xs text-slate-500 font-bold">
                Alistados: {filteredItems.filter(it => checkedItems[it.productId]).length} de {filteredItems.length} productos
              </span>
              <button
                onClick={() => setShowOrderDetailsModal(false)}
                className="rounded-2xl bg-slate-900 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 cursor-pointer"
              >
                Cerrar y Regresar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AlmaceneroPreparacionPage;
