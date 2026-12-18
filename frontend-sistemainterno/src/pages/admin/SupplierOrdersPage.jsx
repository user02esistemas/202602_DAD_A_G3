import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ClipboardList, 
  Plus, 
  Trash2, 
  Search, 
  AlertCircle, 
  CheckCircle,
  FileText,
  Clock,
  X,
  Truck,
  Building,
  Mail,
  Send,
  Edit2,
  Trash,
  Phone
} from "lucide-react";
import { 
  getSupplierOrders, 
  createSupplierOrder, 
  updateSupplierOrder, 
  deleteSupplierOrder, 
  sendSupplierOrderEmail 
} from "@/services/supplierOrderService";
import { getInternalProducts } from "@/services/productService";
import { getSuppliers } from "@/services/supplierService";
import { SelectPickerButton } from "@/components/common/SelectPickerModal";

function SupplierOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal State for new/edit order
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState(null); // null if new, id if editing
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [orderItems, setOrderItems] = useState([]); // Array of { productId, quantityRequested, notes }

  // Delete State
  const [orderToDeleteId, setOrderToDeleteId] = useState(null);

  // Email sending state
  const [sendingOrderEmailId, setSendingOrderEmailId] = useState(null);
  const [supplierTargetEmail, setSupplierTargetEmail] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Search filter
  const [searchTerm, setSearchTerm] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [ordersData, productsData, suppliersData] = await Promise.all([
        getSupplierOrders(),
        getInternalProducts(),
        getSuppliers()
      ]);
      setOrders(ordersData || []);
      setProducts((productsData || []).filter(p => p.active));
      setSuppliers((suppliersData || []).filter(s => s.active));
    } catch (err) {
      console.error(err);
      setError("Error al cargar la información del panel.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddItem = () => {
    setOrderItems(prev => [...prev, { productId: "", quantityRequested: 1, notes: "" }]);
  };

  const handleRemoveItem = (index) => {
    setOrderItems(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleItemChange = (index, field, value) => {
    setOrderItems(prev => prev.map((item, idx) => {
      if (idx === index) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleOpenNewOrderModal = () => {
    setEditingOrderId(null);
    setSelectedSupplierId("");
    setOrderNotes("");
    setOrderItems([{ productId: "", quantityRequested: 1, notes: "" }]);
    setSuccess("");
    setError("");
    setShowOrderModal(true);
  };

  const handleOpenEditOrderModal = (order) => {
    setEditingOrderId(order.id);
    setSelectedSupplierId(order.supplierId.toString());
    setOrderNotes(order.notes || "");
    
    // Map items from response DTO into the form items structure
    const mappedItems = order.items.map(item => ({
      productId: item.productId.toString(),
      quantityRequested: item.quantityRequested,
      notes: item.notes || ""
    }));
    
    setOrderItems(mappedItems.length > 0 ? mappedItems : [{ productId: "", quantityRequested: 1, notes: "" }]);
    setSuccess("");
    setError("");
    setShowOrderModal(true);
  };

  const handleCreateOrUpdateOrderSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!selectedSupplierId) {
      setError("Debe seleccionar un proveedor.");
      return;
    }

    if (orderItems.length === 0) {
      setError("Debe solicitar al menos un producto.");
      return;
    }

    const invalidItem = orderItems.find(item => !item.productId || item.quantityRequested < 1);
    if (invalidItem) {
      setError("Verifique que todos los ítems tengan un producto seleccionado y cantidad mayor a 0.");
      return;
    }

    const productIds = orderItems.map(i => i.productId);
    if (new Set(productIds).size !== productIds.length) {
      setError("No se permiten productos duplicados en la lista del pedido. Incremente la cantidad del producto existente.");
      return;
    }

    const payload = {
      supplierId: parseInt(selectedSupplierId),
      notes: orderNotes.trim(),
      items: orderItems.map(item => ({
        productId: parseInt(item.productId),
        quantityRequested: parseInt(item.quantityRequested),
        notes: item.notes.trim() || null
      }))
    };

    try {
      if (editingOrderId) {
        // Mode edit
        const updatedOrder = await updateSupplierOrder(editingOrderId, payload);
        setOrders(prev => prev.map(o => o.id === editingOrderId ? updatedOrder : o));
        setSuccess("¡Pedido de reabastecimiento modificado con éxito!");
      } else {
        // Mode new
        const newOrder = await createSupplierOrder(payload);
        setOrders(prev => [newOrder, ...prev]);
        setSuccess("¡Pedido de reabastecimiento solicitado con éxito!");
        
        // Auto-open email modal for the newly created order
        const supplier = suppliers.find(s => s.id === newOrder.supplierId);
        setSupplierTargetEmail(supplier?.email || "");
        setSendingOrderEmailId(newOrder.id);
      }
      setShowOrderModal(false);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Error al procesar el pedido al proveedor.");
    }
  };

  const handleDeleteConfirm = async () => {
    setError("");
    setSuccess("");
    try {
      await deleteSupplierOrder(orderToDeleteId);
      setOrders(prev => prev.filter(o => o.id !== orderToDeleteId));
      setSuccess("El pedido ha sido eliminado permanentemente del sistema.");
      setOrderToDeleteId(null);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Error al eliminar el pedido.");
      setOrderToDeleteId(null);
    }
  };

  const handleOpenEmailModal = (order) => {
    setSupplierTargetEmail(order.supplierEmail || "");
    setSendingOrderEmailId(order.id);
    setSuccess("");
    setError("");
  };

  const handleSendEmailSubmit = async (e) => {
    e.preventDefault();
    if (!supplierTargetEmail.trim()) {
      setError("El correo electrónico es obligatorio.");
      return;
    }
    setIsSendingEmail(true);
    setError("");
    setSuccess("");
    try {
      await sendSupplierOrderEmail(sendingOrderEmailId, supplierTargetEmail.trim());
      setSuccess(`¡Pedido enviado al proveedor por correo electrónico a ${supplierTargetEmail}!`);
      setSendingOrderEmailId(null);
      setTimeout(() => setSuccess(""), 6000);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Error al enviar la solicitud al proveedor.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const getFilteredOrders = () => {
    if (!searchTerm.trim()) return orders;
    const term = searchTerm.toLowerCase().trim();
    return orders.filter(o => 
      o.supplierBusinessName?.toLowerCase().includes(term) ||
      o.notes?.toLowerCase().includes(term) ||
      o.id.toString() === term ||
      o.status?.toLowerCase().includes(term)
    );
  };

  const filteredOrders = getFilteredOrders();

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "RECIBIDO_CONFORME":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200";
      case "RECIBIDO_CON_OBSERVACIONES":
        return "bg-amber-50 text-amber-700 border border-amber-200";
      case "RECHAZADO":
        return "bg-rose-50 text-rose-700 border border-rose-200";
      default:
        return "bg-blue-50 text-blue-700 border border-blue-200";
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Truck className="text-slate-800" />
            Pedidos a Proveedores (Reabastecimiento)
          </h1>
          <p className="text-slate-500 text-sm">
            Genera solicitudes de compra de mercadería a los proveedores registrados y envíales la cotización directamente por correo.
          </p>
        </div>
        <button
          onClick={handleOpenNewOrderModal}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 text-xs font-bold transition cursor-pointer shadow-sm hover:shadow"
        >
          <Plus size={16} />
          Nuevo Pedido
        </button>
      </div>

      {/* Messages */}
      {success && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2 font-semibold">
          <CheckCircle size={18} />
          {success}
        </div>
      )}
      {error && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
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
            placeholder="Buscar por proveedor, notas, ID o estado..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm font-semibold outline-none focus:border-slate-400 focus:bg-white transition"
          />
        </div>

        {loading ? (
          <p className="text-slate-500 text-sm text-center py-12 font-semibold">Cargando pedidos...</p>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-12 text-slate-400 space-y-2">
            <Truck size={40} className="mx-auto stroke-[1.5] text-slate-350" />
            <p className="text-xs font-semibold">No se encontraron solicitudes de reabastecimiento.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div 
                key={order.id} 
                className="rounded-2xl border border-slate-100 p-5 hover:border-slate-200 transition bg-slate-50/20 space-y-4"
              >
                {/* Header of order */}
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
                      {order.status}
                    </span>
                  </div>
                </div>

                {/* Details grid */}
                <div className="grid md:grid-cols-[1.5fr_1fr] gap-6 items-start">
                  {/* Items requested */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Productos Solicitados</span>
                    <div className="space-y-2.5">
                      {order.items && order.items.map((item) => (
                        <div key={item.id} className="border-b border-slate-100 pb-2 space-y-0.5 text-xs">
                          <div className="flex justify-between">
                            <span className="font-semibold text-slate-700">
                              {item.productName}{" "}
                              {item.productSku && <span className="font-mono text-[9px] text-slate-400"> (SKU: {item.productSku})</span>}
                              {item.productFactoryCode && <span className="font-mono text-[9px] text-slate-500"> (Fab: {item.productFactoryCode})</span>}
                            </span>
                            <span className="font-bold text-slate-900 font-mono">
                              Cant: {item.quantityRequested}{" "}
                              {order.status !== "SOLICITADO" && (
                                <span className={`text-[10px] font-bold ${item.quantityReceived === item.quantityRequested ? "text-emerald-600" : "text-amber-600"}`}>
                                  (Recibido: {item.quantityReceived})
                                </span>
                              )}
                            </span>
                          </div>
                          {item.notes && (
                            <p className="text-[10px] text-slate-500 italic">
                              Detalle del artículo: {item.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right block: general notes + contact supplier trigger */}
                  <div className="space-y-4">
                    <div className="space-y-2 bg-slate-50/50 p-3.5 rounded-xl border border-slate-100/50">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Notas del Pedido</span>
                      <p className="text-xs font-semibold text-slate-600 leading-relaxed italic">
                        {order.notes || "Sin especificaciones o notas adjuntas."}
                      </p>
                    </div>

                    {order.status === "CON_INCIDENCIA" && (
                      <div className="space-y-3 bg-rose-50/30 p-3.5 rounded-xl border border-rose-100 text-xs">
                        <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">📞 CONTACTAR POR INCIDENCIA</span>
                        <div className="space-y-1 text-slate-700 font-semibold">
                          <p className="text-[11px] leading-relaxed">Representante: <strong className="text-slate-800">{order.supplierContactName || "—"}</strong></p>
                          <div className="flex gap-2 pt-1.5 flex-wrap">
                            {order.supplierPhone && (
                              <a
                                href={`tel:${order.supplierPhone}`}
                                className="inline-flex items-center gap-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-750 font-bold px-2.5 py-1.5 rounded-lg transition text-[10px]"
                              >
                                <Phone size={12} className="text-rose-600" />
                                Llamar ({order.supplierPhone})
                              </a>
                            )}
                            {order.supplierEmail && (
                              <a
                                href={`mailto:${order.supplierEmail}?subject=Reclamo por Pedido Incompleto/Incidencia ORD-${order.id}&body=Estimado ${order.supplierContactName || "Proveedor"},%0D%0A%0D%0ASe ha registrado una incidencia en la orden ORD-${order.id} por el siguiente motivo:%0D%0A${order.notes}%0D%0A%0D%0APor favor, póngase en contacto con nosotros a la brevedad.`}
                                className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-2.5 py-1.5 rounded-lg transition text-[10px]"
                              >
                                <Mail size={12} />
                                Reclamar por Correo
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex justify-end gap-2.5">
                      {order.status === "SOLICITADO" && (
                        <>
                          <button
                            onClick={() => handleOpenEditOrderModal(order)}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition font-bold text-[11px] cursor-pointer"
                          >
                            <Edit2 size={13} />
                            Editar
                          </button>
                          
                          <button
                            onClick={() => setOrderToDeleteId(order.id)}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 hover:text-rose-700 transition font-bold text-[11px] cursor-pointer"
                          >
                            <Trash2 size={13} />
                            Eliminar
                          </button>

                          <button
                            onClick={() => handleOpenEmailModal(order)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-bold transition cursor-pointer"
                          >
                            <Mail size={13} />
                            Enviar por Correo
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =================== NEW/EDIT ORDER MODAL =================== */}
      <AnimatePresence>
        {showOrderModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]"
            >
              <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between shrink-0">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Truck size={18} className="text-slate-450" />
                  {editingOrderId ? `Editar Pedido ORD-${editingOrderId.toString().padStart(6, "0")}` : "Nueva Orden de Reabastecimiento"}
                </h3>
                <button 
                  onClick={() => setShowOrderModal(false)} 
                  className="text-white/60 hover:text-white transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateOrUpdateOrderSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="flex flex-col gap-1.5">
                  <SelectPickerButton
                    label="Proveedor de Mercadería"
                    items={suppliers}
                    value={selectedSupplierId}
                    getItemId={(s) => s.id}
                    getItemLabel={(s) => `${s.businessName} ${s.contactName ? `(${s.contactName})` : ""} - Correo: ${s.email || "—"}`}
                    placeholder="-- Seleccionar Proveedor Registrado --"
                    onChange={(val) => setSelectedSupplierId(val)}
                  />
                </div>

                {/* Items selection */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Lista de Productos a Solicitar
                    </label>
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="text-xs font-bold text-blue-650 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={14} /> Agregar Item
                    </button>
                  </div>

                  <div className="space-y-4">
                    {orderItems.map((item, index) => {
                      const selectedProd = products.find(p => p.id === parseInt(item.productId));
                      return (
                        <div key={index} className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50/10 space-y-3">
                          <div className="flex gap-3 items-end">
                            {/* Select Product */}
                            <div className="flex-1 flex flex-col gap-1">
                              <SelectPickerButton
                                label="Producto"
                                items={products}
                                value={item.productId}
                                getItemId={(p) => p.id}
                                getItemLabel={(p) => `${p.name} ${p.sku ? `(SKU: ${p.sku})` : ""} ${p.factoryCode ? `[Fab: ${p.factoryCode}]` : ""} - Stock: ${p.stock} u.`}
                                placeholder="-- Seleccionar Producto --"
                                onChange={(val) => handleItemChange(index, "productId", val)}
                              />
                            </div>

                            {/* Quantity requested */}
                            <div className="w-24 flex flex-col gap-1">
                              <span className="text-[9px] font-bold text-slate-455 uppercase">Cantidad</span>
                              <input
                                type="number"
                                min="1"
                                value={item.quantityRequested}
                                onChange={(e) => handleItemChange(index, "quantityRequested", parseInt(e.target.value) || 1)}
                                required
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-slate-400 font-mono"
                              />
                            </div>

                            {/* Remove button */}
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(index)}
                              disabled={orderItems.length === 1}
                              className="p-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition cursor-pointer h-9 shrink-0 flex items-center justify-center"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          {/* Extra details about the product and custom item description */}
                          <div className="grid md:grid-cols-2 gap-3 pt-1">
                            {selectedProd && (
                              <div className="text-[10px] text-slate-500 space-y-0.5">
                                <span className="block"><strong>Marca/Categoría:</strong> {selectedProd.brandName} | {selectedProd.categoryName}</span>
                                <span className="block"><strong>Precio Costo:</strong> S/ {selectedProd.costPrice?.toFixed(2)} | <strong>SKU:</strong> {selectedProd.sku} | <strong>Fab:</strong> {selectedProd.factoryCode || "—"}</span>
                              </div>
                            )}
                            
                            <div className="flex flex-col gap-1">
                              <input
                                type="text"
                                placeholder="Especificaciones adicionales de este artículo..."
                                value={item.notes}
                                onChange={(e) => handleItemChange(index, "notes", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold outline-none focus:border-slate-400"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Notes (General Specifications) */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Instrucciones o Notas Generales para la orden
                  </label>
                  <textarea
                    rows={2.5}
                    placeholder="Instrucciones generales de despacho o empaque..."
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-400 resize-none"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4 border-t border-slate-100 shrink-0">
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3.5 transition cursor-pointer"
                  >
                    {editingOrderId ? "Guardar Cambios" : "Enviar Solicitud / Registrar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOrderModal(false)}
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

      {/* =================== DELETE CONFIRM MODAL =================== */}
      <AnimatePresence>
        {orderToDeleteId && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-center gap-2.5 text-rose-600 border-b border-slate-100 pb-3">
                <Trash size={20} />
                <h3 className="font-bold text-sm text-slate-900">¿Eliminar Pedido a Proveedor?</h3>
              </div>

              <p className="text-xs text-slate-500 leading-normal">
                Esta acción eliminará de forma permanente el requerimiento de reabastecimiento <strong>ORD-{orderToDeleteId.toString().padStart(6, "0")}</strong>.
                Esta acción no se puede deshacer.
              </p>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleDeleteConfirm}
                  className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-3 transition cursor-pointer"
                >
                  Eliminar Pedido
                </button>
                <button
                  onClick={() => setOrderToDeleteId(null)}
                  className="flex-1 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-750 font-bold text-xs py-3 transition cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =================== SEND EMAIL MODAL =================== */}
      <AnimatePresence>
        {sendingOrderEmailId && (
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
                  Enviar Pedido al Proveedor
                </h3>
                <button onClick={() => setSendingOrderEmailId(null)} className="text-slate-400 hover:text-slate-600">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSendEmailSubmit} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Correo Electrónico del Proveedor
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="proveedor@correo.com"
                    value={supplierTargetEmail}
                    onChange={(e) => setSupplierTargetEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-400"
                  />
                  <p className="text-[10px] text-slate-400">
                    Se enviará una plantilla de Orden de Reabastecimiento formal conteniendo la lista de productos y especificaciones ingresadas.
                  </p>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSendingEmail}
                    className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3.5 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {isSendingEmail ? (
                      <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send size={12} />
                        Enviar Ahora
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSendingOrderEmailId(null)}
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
    </div>
  );
}

export default SupplierOrdersPage;
