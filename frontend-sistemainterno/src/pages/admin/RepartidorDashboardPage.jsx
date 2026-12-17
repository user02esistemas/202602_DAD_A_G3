import React, { useEffect, useState, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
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
  CreditCard,
  Camera,
  X,
  Eye,
  Phone,
  MessageCircle
} from "lucide-react";
import { getAllOrders } from "@/services/orderService";
import { getMyEnvios, updateEnvioEstado, entregarEnvio } from "@/services/envioService";
import { getImageUrl } from "@/utils/imageUrl";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const WAREHOUSE_COORDS = [-6.7716, -79.8398]; // Av. Balta 1149, Pedro Ruiz 948, Chiclayo

const formatPrice = (value) => {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const getStatusLabel = (status) => {
  switch (status?.toLowerCase()) {
    case "pendiente": return "Pendiente";
    case "en_camino": return "En Ruta";
    case "entregado": return "Entregado";
    case "cancelado": return "Cancelado";
    default: return status;
  }
};

const getStatusBadgeClass = (status) => {
  switch (status?.toLowerCase()) {
    case "pendiente":
      return "bg-amber-100 text-amber-700";
    case "en_camino":
      return "bg-blue-100 text-blue-700 animate-pulse";
    case "entregado":
      return "bg-emerald-100 text-emerald-700";
    case "cancelado":
      return "bg-rose-100 text-rose-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
};

function RepartidorDashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isPedidosPage = location.pathname === "/repartidor/pedidos";

  const [envios, setEnvios] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedEnvio, setSelectedEnvio] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [activeTab, setActiveTab] = useState("activas"); // "activas" o "historial"

  // Delivery Form States
  const [receivedByName, setReceivedByName] = useState("");
  const [evidencePhotoFile, setEvidencePhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  // Map Refs & states
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const [mapLoading, setMapLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const ordersData = await getAllOrders();
      setOrders(ordersData || []);

      const enviosData = await getMyEnvios();
      const sortedEnvios = (enviosData || []).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setEnvios(sortedEnvios);

      // Auto-select first active if none selected
      if (!selectedEnvio && sortedEnvios.length > 0) {
        const firstActive = sortedEnvios.find(e => e.estado !== "entregado" && e.estado !== "cancelado");
        if (firstActive) {
          setSelectedEnvio(firstActive);
        } else {
          setSelectedEnvio(sortedEnvios[0]);
        }
      } else if (selectedEnvio) {
        const updated = sortedEnvios.find((e) => e.id === selectedEnvio.id);
        if (updated) {
          setSelectedEnvio(updated);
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
    loadData();
  }, [location.pathname]);

  const handleUpdateStatus = async (envioId, nextEstado) => {
    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      const updated = await updateEnvioEstado(envioId, nextEstado);
      
      const nextEnvios = envios.map((e) => (e.id === envioId ? updated : e));
      setEnvios(nextEnvios);
      
      // If order is cancelled or delivered, automatically select next active
      if (nextEstado === "entregado" || nextEstado === "cancelado") {
        const nextActive = nextEnvios.find(e => e.estado !== "entregado" && e.estado !== "cancelado" && e.id !== envioId);
        setSelectedEnvio(nextActive || null);
      } else {
        setSelectedEnvio(updated);
      }

      setSuccessMsg(`Estado actualizado a: ${getStatusLabel(nextEstado)}`);
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      console.error(err);
      setError("No se pudo actualizar el estado de la entrega.");
    } finally {
      setActionLoading(false);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setEvidencePhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleConfirmDelivery = async (e) => {
    e.preventDefault();
    if (!receivedByName.trim()) {
      alert("Por favor, ingresa el nombre de quien recibe.");
      return;
    }
    setActionLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      const updated = await entregarEnvio(selectedEnvio.id, receivedByName.trim(), evidencePhotoFile);
      
      const nextEnvios = envios.map((e) => (e.id === selectedEnvio.id ? updated : e));
      setEnvios(nextEnvios);
      
      setSuccessMsg("¡Entrega registrada con éxito!");

      // Find next active shipment to auto-select and auto-focus
      const nextActive = nextEnvios.find(e => e.estado !== "entregado" && e.estado !== "cancelado" && e.id !== selectedEnvio.id);
      setSelectedEnvio(nextActive || null);

      // Clear inputs
      setReceivedByName("");
      setEvidencePhotoFile(null);
      setPhotoPreview(null);
      
      setTimeout(() => setSuccessMsg(""), 3500);
    } catch (err) {
      console.error(err);
      setError("Ocurrió un error al registrar la entrega.");
    } finally {
      setActionLoading(false);
    }
  };

  const geocodeAddress = async (address, city) => {
    try {
      const query = `${address}, ${city}, Peru`;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query
        )}&limit=1`
      );
      const data = await response.json();
      if (data && data.length > 0) {
        return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
      }
    } catch (err) {
      console.error("Geocoding failed, falling back to city center:", err);
    }
    return city.toLowerCase() === "lima" ? [-12.0464, -77.0428] : [-6.7719, -79.8441];
  };

  const fetchRoute = async (start, end) => {
    try {
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?geometries=geojson`
      );
      const data = await response.json();
      if (data.routes && data.routes.length > 0) {
        return data.routes[0].geometry.coordinates.map((coord) => [
          coord[1],
          coord[0],
        ]);
      }
    } catch (err) {
      console.error("Route calculation failed, drawing straight line:", err);
    }
    return [start, end];
  };

  const filteredEnvios = useMemo(() => {
    return envios.filter((e) => {
      const isHistory = e.estado === "entregado" || e.estado === "cancelado";
      return activeTab === "historial" ? isHistory : !isHistory;
    });
  }, [envios, activeTab]);

  const selectedOrder = useMemo(() => {
    if (!selectedEnvio) return null;
    return orders.find((o) => o.id === selectedEnvio.saleId);
  }, [selectedEnvio, orders]);

  useEffect(() => {
    if (selectedOrder) {
      setReceivedByName(selectedOrder.clientName || "");
    }
  }, [selectedOrder]);

  // Leaflet Map effect (initializes ONLY when isPedidosPage is true!)
  useEffect(() => {
    if (!isPedidosPage || !selectedEnvio || !orders.length) return;

    const initMap = async () => {
      setMapLoading(true);
      try {
        const order = orders.find(o => o.id === selectedEnvio.saleId);
        const address = order ? order.shippingAddress : selectedEnvio.destino;
        const city = order ? order.shippingCity : "Chiclayo";

        const hasConfirmedPoint = Number.isFinite(order?.shippingLatitude) && Number.isFinite(order?.shippingLongitude);
        const destCoords = hasConfirmedPoint
          ? [order.shippingLatitude, order.shippingLongitude]
          : await geocodeAddress(address, city);

        if (!mapContainerRef.current) return;

        const map = L.map(mapContainerRef.current).setView(destCoords, 14);
        mapRef.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; OpenStreetMap'
        }).addTo(map);

        const warehouseIcon = L.divIcon({
          html: `<div class="flex items-center justify-center w-8 h-8 rounded-full bg-slate-900 border-2 border-white text-white shadow-lg"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg></div>`,
          className: 'custom-leaflet-icon',
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        const clientIcon = L.divIcon({
          html: `<div class="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-600 border-2 border-white text-white shadow-lg"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
          className: 'custom-leaflet-icon',
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        const popup = document.createElement('div');
        const popupTitle = document.createElement('strong');
        popupTitle.textContent = 'Destino de entrega';
        const popupAddress = document.createElement('div');
        popupAddress.textContent = address || '';
        popup.append(popupTitle, popupAddress);
        L.marker(destCoords, { icon: clientIcon })
          .addTo(map)
          .bindPopup(popup)
          .openPopup();

        if (selectedEnvio.estado === "en_camino") {
          L.marker(WAREHOUSE_COORDS, { icon: warehouseIcon })
            .addTo(map)
            .bindPopup("<b>Almacén Principal (Chiclayo)</b>");

          const routeCoords = await fetchRoute(WAREHOUSE_COORDS, destCoords);
          const polyline = L.polyline(routeCoords, {
            color: "#6366f1",
            weight: 5,
            opacity: 0.8
          }).addTo(map);

          map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
        } else {
          map.setView(destCoords, 15);
        }
      } catch (err) {
        console.error("Error drawing map:", err);
      } finally {
        setMapLoading(false);
      }
    };

    initMap();

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [selectedEnvio, selectedEnvio?.estado, orders, isPedidosPage]);

  const pendingCount = useMemo(() => envios.filter((e) => e.estado === "pendiente").length, [envios]);
  const enCaminoCount = useMemo(() => envios.filter((e) => e.estado === "en_camino").length, [envios]);
  const deliveredCount = useMemo(() => envios.filter((e) => e.estado === "entregado").length, [envios]);
  const cancelledCount = useMemo(() => envios.filter((e) => e.estado === "cancelado").length, [envios]);

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <Truck className="text-slate-800" />
          {isPedidosPage ? "Pedidos a Entregar (Secuencia)" : "Dashboard Repartidor"}
        </h1>
        <p className="text-slate-500 text-sm">
          {isPedidosPage 
            ? "Completa la secuencia de entrega del pedido registrando los datos del cliente, el DNI y capturando pruebas fotográficas."
            : "Consulta y gestiona las órdenes de envío de e-commerce asignadas a tu ruta. Actualiza los estados en tiempo real."
          }
        </p>
      </div>

      {/* Alert Messages */}
      {successMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700 font-bold flex items-center gap-2 shadow-xs">
          <CheckCircle size={16} />
          {successMsg}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 font-bold flex items-center gap-2 shadow-xs">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* Stats Board */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-100 p-4.5 rounded-2xl shadow-xs">
          <div className="text-2xl font-black text-slate-900">{pendingCount}</div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Pendientes</div>
        </div>
        <div className="bg-white border border-slate-100 p-4.5 rounded-2xl shadow-xs">
          <div className="text-2xl font-black text-slate-900">{enCaminoCount}</div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">En Ruta</div>
        </div>
        <div className="bg-white border border-slate-100 p-4.5 rounded-2xl shadow-xs">
          <div className="text-2xl font-black text-slate-900">{deliveredCount}</div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Entregados</div>
        </div>
        <div className="bg-white border border-slate-100 p-4.5 rounded-2xl shadow-xs">
          <div className="text-2xl font-black text-slate-900">{cancelledCount}</div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Cancelados</div>
        </div>
      </div>

      {/* Main Panel layout */}
      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6">
        {/* Left Side: Deliveries List */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Package size={16} className="text-slate-500" />
              Listado de Entregas Asignadas
            </h3>
            {/* Tabs */}
            <div className="bg-slate-100 p-1 rounded-xl flex gap-1 text-[11px] font-bold">
              <button
                onClick={() => setActiveTab("activas")}
                className={`px-3 py-1.5 rounded-lg transition ${activeTab === "activas" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
              >
                Activas
              </button>
              <button
                onClick={() => setActiveTab("historial")}
                className={`px-3 py-1.5 rounded-lg transition ${activeTab === "historial" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
              >
                Historial
              </button>
            </div>
          </div>

          {filteredEnvios.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Truck size={32} className="mx-auto text-slate-300 stroke-[1.5] mb-2" />
              <p className="text-xs font-bold">No se encontraron entregas en esta sección.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredEnvios.map((envio) => {
                const associatedOrder = orders.find((o) => o.id === envio.saleId);
                const isSelected = selectedEnvio?.id === envio.id;

                return (
                  <div
                    key={envio.id}
                    onClick={() => setSelectedEnvio(envio)}
                    className={`p-4 rounded-2xl border transition flex items-center justify-between gap-4 cursor-pointer ${
                      isSelected 
                        ? "bg-slate-50 border-slate-900" 
                        : "bg-slate-50/20 border-slate-100 hover:border-slate-200"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">Pedido {envio.receiptCode || `#${envio.saleId}`}</span>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${getStatusBadgeClass(envio.estado)}`}>
                          {getStatusLabel(envio.estado)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Calendar size={13} /> {new Date(envio.createdAt).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin size={13} /> {envio.destino}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      {associatedOrder ? (
                        <>
                          <p className="font-bold text-slate-900">{formatPrice(associatedOrder.totalAmount)}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{associatedOrder.items?.length || 0} items</p>
                        </>
                      ) : (
                        <p className="text-xs text-slate-400">Cargando...</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Shipping Detail Panel */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {isPedidosPage ? "Secuencia de Entrega del Pedido" : "Detalles de Entrega"}
          </h2>

          {selectedEnvio ? (
            <div className="space-y-5">
              {/* Destination Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                <p className="font-bold text-sm text-slate-800">Pedido {selectedEnvio.receiptCode || `#${selectedEnvio.saleId}`}</p>
                <div className="flex items-start gap-2 text-slate-600">
                  <MapPin size={14} className="shrink-0 text-slate-500 mt-0.5" />
                  <p>
                    <span className="font-semibold text-slate-700">Destino:</span>{" "}
                    {selectedEnvio.destino}
                  </p>
                </div>
                {selectedOrder && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <CreditCard size={14} className="shrink-0 text-slate-500" />
                    <p>
                      <span className="font-semibold text-slate-700">Método de Pago:</span>{" "}
                      {selectedOrder.paymentMethod}
                    </p>
                  </div>
                )}
                <div className="flex items-center gap-2 text-slate-600">
                  <Calendar size={14} className="shrink-0 text-slate-500" />
                  <p>
                    <span className="font-semibold text-slate-700">Asignado el:</span>{" "}
                    {new Date(selectedEnvio.createdAt).toLocaleString()}
                  </p>
                </div>

                {/* Google Maps redirect button */}
                <div className="pt-2 border-t border-slate-200/60">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent("Av. Balta 1149, Pedro Ruiz 948, Chiclayo")}&destination=${encodeURIComponent(selectedEnvio.destino.replace(/#/g, ""))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold rounded-xl transition-all shadow-sm w-full justify-center cursor-pointer"
                  >
                    <Navigation size={11} className="rotate-45" />
                    ¿Cómo llegar? Abrir en Google Maps
                  </a>
                </div>
              </div>

              {/* ================= VIEW 1: BASIC DASHBOARD VIEW (NO MAP, NO ITEMS, ONLY BASIC CARD + BUTTONS) ================= */}
              {!isPedidosPage && (
                <div className="pt-2">
                  {selectedEnvio.estado === "pendiente" ? (
                    <button
                      onClick={() => handleUpdateStatus(selectedEnvio.id, "en_camino")}
                      disabled={actionLoading}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                    >
                      {actionLoading ? "Procesando..." : "Iniciar Entrega (En Ruta)"}
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <button
                        onClick={() => navigate("/repartidor/pedidos")}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-800 cursor-pointer"
                      >
                        Ver Detalles del Pedido y Registrar
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ================= VIEW 2: COMPLETE ORDER SEQUENCE (PEDIDOS A ENTREGAR PAGE WITH MAP) ================= */}
              {isPedidosPage && (
                <div className="space-y-5">
                  {/* Leaflet Map Card (Now shown ONLY here!) */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <MapPin size={13} /> Ubicación de Entrega
                    </p>
                    <p className="text-xs text-slate-500">
                      {Number.isFinite(selectedOrder?.shippingLatitude) && Number.isFinite(selectedOrder?.shippingLongitude)
                        ? "Punto confirmado por el cliente"
                        : "Ubicación aproximada a partir de la dirección"}
                    </p>
                    <div className="relative">
                      {mapLoading && (
                        <div className="absolute inset-0 bg-slate-50/80 backdrop-blur-xs flex items-center justify-center z-10 rounded-2xl">
                          <RefreshCw size={24} className="animate-spin text-slate-700" />
                        </div>
                      )}
                      <div
                        ref={mapContainerRef}
                        style={{ height: "240px" }}
                        className="w-full rounded-2xl overflow-hidden border border-slate-200 shadow-xs relative z-0"
                      />
                    </div>
                    {selectedEnvio.estado === "en_camino" && (
                      <p className="text-[10px] text-indigo-600 font-semibold italic flex items-center gap-1">
                        <Navigation size={10} className="animate-bounce" /> Trazado desde el almacén central de Chiclayo.
                      </p>
                    )}
                  </div>

                  {/* Client Info details block */}
                  {selectedOrder && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2.5 text-xs text-slate-700">
                      <span className="font-bold text-slate-950 block text-[10px] uppercase tracking-wider">DATOS DEL COMPRADOR</span>
                      <div className="grid grid-cols-2 gap-3.5">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Nombre del Cliente</span>
                          <p className="font-semibold text-slate-800 mt-0.5">{selectedOrder.clientName || "Público General"}</p>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">DNI / Documento</span>
                          <p className="font-semibold text-slate-800 mt-0.5">{selectedOrder.clientDocument || "—"}</p>
                        </div>
                        {selectedOrder.clientEmail && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Correo Electrónico</span>
                            <p className="font-semibold text-slate-800 mt-0.5 break-all">{selectedOrder.clientEmail}</p>
                          </div>
                        )}
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Teléfono / Celular</span>
                          <p className="font-semibold text-slate-800 mt-0.5">{selectedOrder.clientPhone || "—"}</p>
                        </div>

                        {/* WhatsApp / Call buttons for Repartidor when "en_camino" */}
                        {selectedEnvio.estado === "en_camino" && selectedOrder.clientPhone && (
                          <div className="col-span-2 pt-2 border-t border-slate-200/50 flex gap-2">
                            <a
                              href={`tel:${selectedOrder.clientPhone.replace(/\D/g, "")}`}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] shadow-sm transition cursor-pointer"
                            >
                              <Phone size={12} />
                              Llamar Cliente
                            </a>
                            <a
                              href={`https://wa.me/${(() => {
                                const cleaned = selectedOrder.clientPhone.replace(/\D/g, "");
                                return cleaned.startsWith("51") ? cleaned : "51" + cleaned;
                              })()}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] shadow-sm transition cursor-pointer"
                            >
                              <MessageCircle size={12} />
                              WhatsApp Cliente
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* List of items to deliver */}
                  {selectedOrder && (
                    <div className="space-y-2">
                      <span className="font-bold text-slate-400 text-[10px] uppercase tracking-wider block">Artículos a Entregar</span>
                      <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                        {selectedOrder.items?.map((item) => (
                          <div key={item.productId} className="flex justify-between items-center p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                            <span className="font-semibold text-slate-800">{item.productName}</span>
                            <span className="font-bold text-slate-900 shrink-0 font-mono">x {item.quantity}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between items-center border-t border-slate-100 pt-2.5 text-xs font-bold">
                        <span className="text-slate-500">Monto del pedido:</span>
                        <span className="text-slate-950 text-sm">{formatPrice(selectedOrder.totalAmount)}</span>
                      </div>
                    </div>
                  )}

                  {/* Delivery completion form OR info if already delivered */}
                  {selectedEnvio.estado === "pendiente" ? (
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 text-amber-800 text-xs font-semibold space-y-2">
                      <p>⚠️ Este envío aún está pendiente. Debes iniciar la entrega antes de registrar la recepción.</p>
                      <button
                        onClick={() => handleUpdateStatus(selectedEnvio.id, "en_camino")}
                        disabled={actionLoading}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-2.5 text-white font-bold transition hover:bg-slate-800 cursor-pointer"
                      >
                        Iniciar Ruta de Entrega
                      </button>
                    </div>
                  ) : selectedEnvio.estado === "en_camino" ? (
                    <form onSubmit={handleConfirmDelivery} className="border-t border-slate-100 pt-4 space-y-4">
                      <p className="text-xs font-bold text-slate-800 uppercase tracking-wider block">Registro de Entrega</p>
                      
                      {/* Who received */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                          ¿Quién recibió el pedido?
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej: Brayan Carrasco (Hermano)"
                          value={receivedByName}
                          onChange={(e) => setReceivedByName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold outline-none focus:border-slate-400"
                        />
                      </div>

                      {/* Photo Evidences */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                          Foto de Evidencia (Opcional)
                        </label>
                        
                        <div className="flex items-center gap-4">
                          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-slate-350 w-24 h-24 rounded-2xl cursor-pointer transition shrink-0 bg-slate-50/50">
                            <Camera size={20} className="text-slate-400" />
                            <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase">Subir Foto</span>
                            <input 
                              type="file" 
                              accept="image/*" 
                              onChange={handlePhotoChange} 
                              className="hidden" 
                            />
                          </label>

                          {photoPreview ? (
                            <div className="relative w-24 h-24 rounded-2xl border border-slate-200 overflow-hidden group shrink-0">
                              <img src={photoPreview} alt="Evidencia" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => {
                                  setEvidencePhotoFile(null);
                                  setPhotoPreview(null);
                                }}
                                className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 hover:bg-black/80 transition"
                              >
                                <X size={10} />
                              </button>
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400 font-semibold italic">
                              Sube una captura fotográfica del paquete entregado en el domicilio.
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Submit action */}
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                      >
                        {actionLoading ? "Registrando..." : "Confirmar y Marcar como Entregado"}
                      </button>
                    </form>
                  ) : selectedEnvio.estado === "entregado" ? (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 space-y-2.5 text-xs text-slate-700">
                      <span className="font-bold text-emerald-800 flex items-center gap-1">
                        <CheckCircle2 size={14} /> ENTREGA COMPLETADA
                      </span>
                      <p><strong>Recibido por:</strong> {selectedEnvio.receivedBy || "No especificado"}</p>
                      {selectedEnvio.evidencePhoto && (
                        <div className="space-y-1">
                          <strong>Evidencia fotográfica:</strong>
                          <img 
                            src={getImageUrl(selectedEnvio.evidencePhoto)} 
                            alt="Evidencia de entrega" 
                            className="w-full max-h-48 object-cover rounded-xl border border-slate-200 mt-1"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-rose-800 text-xs font-semibold flex items-center gap-1.5">
                      <XCircle size={16} /> Pedido Cancelado / Sin entrega realizada
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">
              <Package size={36} className="mx-auto text-slate-300 mb-3" />
              Selecciona una entrega asignada del listado para gestionar y ver sus detalles.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default RepartidorDashboardPage;
