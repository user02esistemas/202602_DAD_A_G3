import { useMemo, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Trash2,
  CreditCard,
  Printer,
  Mail,
  FileText,
  CheckCircle,
  QrCode,
  AlertTriangle,
} from "lucide-react";

import { useCart } from "@/contexts/CartContext";
import { createSale, sendReceiptEmail } from "@/services/saleService";
import { getAvailableUnits } from "@/services/productUnitService";

function CartPage() {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    clearCart,
    totalAmount,
  } = useCart();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Efectivo");
  const [sendingEmail, setSendingEmail] = useState(false);

  // Client Details States
  const [clientDocType, setClientDocType] = useState("PUBLICO GENERAL");
  const [clientDoc, setClientDoc] = useState("");
  const [clientName, setClientName] = useState("PÚBLICO GENERAL");
  const [clientEmail, setClientEmail] = useState("");
  const [documentType, setDocumentType] = useState("BOLETA");

  // Cash / POS / QR States
  const [montoRecibido, setMontoRecibido] = useState("");
  const [vuelto, setVuelto] = useState(0);
  const [showPOSMessage, setShowPOSMessage] = useState(false);

  // Success Receipt Modal State
  const [completedSale, setCompletedSale] = useState(null);
  const [emailSent, setEmailSent] = useState(false);
  const [availableUnitsByProduct, setAvailableUnitsByProduct] = useState({});
  const [selectedSerialsByProduct, setSelectedSerialsByProduct] = useState({});
  const [serialSearchByProduct, setSerialSearchByProduct] = useState({});

  const hasProducts = cartItems.length > 0;

  useEffect(() => {
    let active = true;
    const serialItems = cartItems.filter((item) => item.product?.requiresSerial);

    // Prune selections for removed products or reduced quantities
    setSelectedSerialsByProduct((prev) => {
      let changed = false;
      const next = {};
      for (const item of cartItems) {
        const pid = item.product.id;
        if (prev[pid]) {
          const trimmed = prev[pid].slice(0, item.quantity);
          if (trimmed.length !== prev[pid].length) changed = true;
          next[pid] = trimmed;
        }
      }
      if (Object.keys(prev).length !== Object.keys(next).length) changed = true;
      return changed ? next : prev;
    });

    if (serialItems.length === 0) return;

    const fetchAvailable = async () => {
      const entries = await Promise.all(
        serialItems.map(async (item) => {
          try {
            const units = await getAvailableUnits(item.product.id);
            return [item.product.id, Array.isArray(units) ? units : []];
          } catch {
            return [item.product.id, []];
          }
        })
      );
      if (active) {
        setAvailableUnitsByProduct((prev) => ({
          ...prev,
          ...Object.fromEntries(entries),
        }));
      }
    };

    fetchAvailable();
    return () => {
      active = false;
    };
  }, [cartItems]);

  const toggleCartSerial = (productId, serial, maxQty) => {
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

  const autoSelectCartFifo = (productId, maxQty) => {
    const units = availableUnitsByProduct[productId] || [];
    setSelectedSerialsByProduct((prev) => ({
      ...prev,
      [productId]: units.slice(0, maxQty).map((u) => u.serialNumber),
    }));
  };

  const handleQuickSerialAdd = (productId, maxQty) => {
    const raw = (serialSearchByProduct[productId] || "").trim();
    if (!raw) return;
    const units = availableUnitsByProduct[productId] || [];
    const match = units.find((u) => u.serialNumber?.toLowerCase() === raw.toLowerCase());
    if (!match) {
      setError(`El S/N "${raw}" no está disponible en almacén para este producto.`);
      return;
    }
    const current = selectedSerialsByProduct[productId] || [];
    if (!current.includes(match.serialNumber)) {
      if (current.length >= maxQty && maxQty > 1) {
        setError(`Ya seleccionaste las ${maxQty} series requeridas.`);
        return;
      }
      toggleCartSerial(productId, match.serialNumber, maxQty);
    }
    setSerialSearchByProduct((prev) => ({ ...prev, [productId]: "" }));
    setError("");
  };

  // Auto-adjust client name and doc type defaults
  useEffect(() => {
    if (clientDocType === "PUBLICO GENERAL") {
      setClientDoc("");
      setClientName("PÚBLICO GENERAL");
      setDocumentType("BOLETA");
    } else {
      if (clientName === "PÚBLICO GENERAL") {
        setClientName("");
      }
      if (clientDocType === "RUC") {
        setDocumentType("FACTURA");
      } else {
        setDocumentType("BOLETA");
      }
    }
  }, [clientDocType]);

  // Calculate change in real-time
  useEffect(() => {
    const received = parseFloat(montoRecibido) || 0;
    const diff = received - parseFloat(totalAmount);
    setVuelto(diff >= 0 ? diff : 0);
  }, [montoRecibido, totalAmount]);

  const handleCheckout = async () => {
    setError("");
    setSuccess("");

    if (!hasProducts) {
      setError("Agrega productos al carrito de venta antes de finalizar la venta.");
      return;
    }

    if (clientDocType !== "PUBLICO GENERAL" && !clientDoc) {
      setError(`Por favor, ingrese el número de ${clientDocType}.`);
      return;
    }

    if (!clientName.trim()) {
      setError("Por favor, ingrese el nombre del cliente o razón social.");
      return;
    }

    if (paymentMethod === "Efectivo") {
      const received = parseFloat(montoRecibido) || 0;
      if (received < parseFloat(totalAmount)) {
        setError("El monto recibido en efectivo es menor al total a pagar.");
        return;
      }
    }

    for (const item of cartItems) {
      if (item.product?.requiresSerial) {
        const picked = selectedSerialsByProduct[item.product.id] || [];
        if (picked.length !== item.quantity) {
          setError(
            `Selecciona ${item.quantity} número(s) de serie (S/N) para "${item.product.name}" antes de cobrar.`
          );
          return;
        }
      }
    }

    setSaving(true);

    try {
      const saleRequestData = {
        items: cartItems.map((item) => {
          const picked = selectedSerialsByProduct[item.product.id] || [];
          return {
            productId: item.product.id,
            quantity: item.quantity,
            ...(item.product?.requiresSerial || picked.length > 0
              ? { serialNumbers: picked }
              : {}),
          };
        }),
        paymentMethod,
        clientDocumentType: clientDocType,
        clientDocument: clientDoc,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        documentType,
      };

      const response = await createSale(saleRequestData);

      // Save response for showing receipt modal
      setCompletedSale(response);
      setEmailSent(false);

      clearCart();
      setSelectedSerialsByProduct({});
      setSerialSearchByProduct({});
      setSuccess("Venta realizada correctamente.");
    } catch (err) {
      console.error(err);
      setError(
        err?.response?.data?.message ||
          "No se pudo procesar la venta"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSendEmail = async () => {
    if (!completedSale) return;
    const targetEmail = clientEmail.trim();
    if (!targetEmail) {
      setError("Por favor, ingrese un correo electrónico del cliente para enviar el comprobante.");
      setTimeout(() => setError(""), 4000);
      return;
    }
    setSendingEmail(true);
    try {
      await sendReceiptEmail(completedSale.id, targetEmail);
      setEmailSent(true);
      setTimeout(() => setEmailSent(false), 5000);
    } catch (err) {
      console.error(err);
      setError(
        err?.response?.data?.message || "No se pudo enviar el correo. Verifique la configuración."
      );
      setTimeout(() => setError(""), 5000);
    } finally {
      setSendingEmail(false);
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

  const productSubtotal = (item) =>
    (item.product.salePrice * item.quantity).toFixed(2);

  // Subtotal without tax (Simulated for invoice breakdown)
  const igvRate = 0.18;
  const computedSubtotal = useMemo(() => {
    return (totalAmount / (1 + igvRate)).toFixed(2);
  }, [totalAmount]);

  const computedIgv = useMemo(() => {
    return (totalAmount - parseFloat(computedSubtotal)).toFixed(2);
  }, [totalAmount, computedSubtotal]);

  return (
    <div className="space-y-8">
      {/* Header section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between no-print">
        <div>
          <p className="text-slate-500 font-medium">Caja e Ingresos de Tienda</p>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Realizar Venta Manual</h1>
        </div>

        <Link
          to="/shop"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <ArrowLeft size={18} />
          Volver a productos
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-750 flex items-center gap-3 no-print">
          <AlertTriangle size={18} className="text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-750 flex items-center gap-3 no-print">
          <CheckCircle size={18} className="text-emerald-500 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr] no-print">
        {/* Left Column: Products in the cart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col h-fit">
          <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Detalle del Pedido</h2>

          {hasProducts ? (
            <div className="mt-4 space-y-4 max-h-[500px] overflow-y-auto pr-1 custom-scrollbar">
              {cartItems.map((item) => (
                <div
                  key={item.product.id}
                  className="rounded-xl border border-slate-150 bg-slate-50 p-4 hover:border-slate-300 transition"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">{item.product.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">SKU: {item.product.sku}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 transition cursor-pointer"
                    >
                      <Trash2 size={13} />
                      Quitar
                    </button>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-200/50 pt-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-slate-500 font-semibold">Cant:</label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(event) =>
                          updateQuantity(
                            item.product.id,
                            Number(event.target.value)
                          )
                        }
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 text-center outline-none font-bold"
                      />
                    </div>

                    <div className="text-xs text-slate-500">
                      Precio Unit: <span className="font-semibold text-slate-800">S/ {item.product.salePrice.toFixed(2)}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Subtotal: <span className="font-bold text-slate-900 text-sm">S/ {productSubtotal(item)}</span>
                    </div>
                  </div>

                  {item.product?.requiresSerial && (() => {
                    const pid = item.product.id;
                    const units = availableUnitsByProduct[pid] || [];
                    const picked = selectedSerialsByProduct[pid] || [];
                    const query = (serialSearchByProduct[pid] || "").trim().toLowerCase();
                    const visibleUnits = query
                      ? units.filter((u) => u.serialNumber?.toLowerCase().includes(query))
                      : units;

                    return (
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                              Seleccionar S/N de Venta
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold font-mono ${
                                picked.length === item.quantity
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {picked.length} / {item.quantity}
                            </span>
                          </div>
                          {units.length >= item.quantity && (
                            <button
                              type="button"
                              onClick={() => autoSelectCartFifo(pid, item.quantity)}
                              className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-700 transition cursor-pointer"
                            >
                              Auto-asignar (FIFO)
                            </button>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={serialSearchByProduct[pid] || ""}
                            onChange={(e) =>
                              setSerialSearchByProduct((prev) => ({ ...prev, [pid]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleQuickSerialAdd(pid, item.quantity);
                              }
                            }}
                            placeholder="Escanear o filtrar S/N..."
                            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-mono outline-none focus:border-slate-400 focus:bg-white"
                          />
                        </div>

                        {visibleUnits.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                            {visibleUnits.map((unit) => {
                              const isSelected = picked.includes(unit.serialNumber);
                              return (
                                <button
                                  key={unit.id}
                                  type="button"
                                  onClick={() => toggleCartSerial(pid, unit.serialNumber, item.quantity)}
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
                        ) : (
                          <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                            {units.length === 0
                              ? "No hay series disponibles en almacén. Registra S/N en Productos → Trazabilidad S/N."
                              : "Ningún S/N disponible coincide con el filtro."}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 py-16 text-center text-slate-400 text-sm flex flex-col items-center justify-center gap-3">
              <FileText size={36} className="text-slate-350" />
              <span>No hay productos seleccionados para la venta</span>
            </div>
          )}
        </div>

        {/* Right Column: Checkout forms */}
        <div className="space-y-6">
          {/* Client profile form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Datos del Cliente</h2>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-550 block mb-1.5 uppercase tracking-wider">Doc. Identidad</label>
                  <select
                    value={clientDocType}
                    onChange={(event) => setClientDocType(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 font-semibold outline-none cursor-pointer"
                  >
                    <option value="PUBLICO GENERAL">Púb. General (Sin Doc.)</option>
                    <option value="DNI">DNI</option>
                    <option value="RUC">RUC</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-550 block mb-1.5 uppercase tracking-wider">Tipo Comprobante</label>
                  <select
                    value={documentType}
                    onChange={(event) => setDocumentType(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 font-semibold outline-none cursor-pointer"
                  >
                    <option value="BOLETA">Boleta Electrónica</option>
                    <option value="FACTURA">Factura Electrónica</option>
                  </select>
                </div>
              </div>

              {clientDocType !== "PUBLICO GENERAL" && (
                <div>
                  <label className="text-xs font-bold text-slate-550 block mb-1.5 uppercase tracking-wider">Nro de Documento</label>
                  <input
                    type="text"
                    maxLength={clientDocType === "DNI" ? 8 : 11}
                    placeholder={`Ingrese ${clientDocType}`}
                    value={clientDoc}
                    onChange={(e) => setClientDoc(e.target.value.replace(/\D/g, ""))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 font-bold outline-none"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-550 block mb-1.5 uppercase tracking-wider">
                  {clientDocType === "RUC" ? "Razón Social" : "Nombres y Apellidos"}
                </label>
                <input
                  type="text"
                  placeholder="Ingrese el nombre completo o denominación social"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 font-semibold outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-550 block mb-1.5 uppercase tracking-wider">Correo Electrónico (Envío de Comprobante)</label>
                <input
                  type="email"
                  placeholder="cliente@ejemplo.com (Opcional)"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 font-semibold outline-none"
                />
              </div>
            </div>
          </div>

          {/* Payment breakdown and transaction panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Resumen y Pago</h2>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl bg-slate-50 p-4 space-y-2 border border-slate-100">
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
                  <span>Productos en carrito</span>
                  <span className="text-slate-800 font-extrabold">{cartItems.length}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
                  <span>Monto Imponible (Base IGV)</span>
                  <span className="text-slate-800 font-extrabold">S/ {computedSubtotal}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
                  <span>IGV (18%)</span>
                  <span className="text-slate-800 font-extrabold">S/ {computedIgv}</span>
                </div>
                <div className="flex items-center justify-between text-sm text-slate-700 font-bold pt-2 border-t border-dashed border-slate-250">
                  <span>Total a pagar</span>
                  <span className="text-slate-900 text-lg font-extrabold">S/ {totalAmount}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-550 block mb-1.5 uppercase tracking-wider">Método de pago seleccionado</label>
                <select
                  value={paymentMethod}
                  onChange={(event) => {
                    setPaymentMethod(event.target.value);
                    setMontoRecibido("");
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 font-bold outline-none cursor-pointer"
                >
                  <option value="Efectivo">Efectivo (Cash)</option>
                  <option value="Tarjeta">Tarjeta de Crédito / Débito (POS)</option>
                  <option value="Yape">Pago Inteligente YAPE / PLIN (QR)</option>
                </select>
              </div>

              {/* Dynamic details per payment method */}
              {paymentMethod === "Efectivo" && (
                <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-emerald-800 block mb-1 uppercase tracking-wider">Efectivo Recibido</label>
                      <div className="relative">
                        <span className="absolute left-2.5 top-2.5 text-xs font-bold text-emerald-700">S/</span>
                        <input
                          type="text"
                          placeholder="0.00"
                          value={montoRecibido}
                          onChange={(e) => setMontoRecibido(e.target.value.replace(/[^0-9.]/g, ""))}
                          className="w-full rounded-lg border border-emerald-250 bg-white pl-7 pr-3 py-2 text-xs text-slate-800 font-extrabold outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-emerald-800 block mb-1 uppercase tracking-wider">Vuelto a entregar</label>
                      <div className="bg-white rounded-lg border border-emerald-200 px-3 py-2 text-sm font-extrabold text-emerald-700 h-[34px] flex items-center justify-end">
                        S/ {vuelto.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === "Tarjeta" && (
                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 text-center space-y-2">
                  <p className="text-xs text-blue-800 font-bold flex items-center justify-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-blue-600 animate-ping" />
                    Terminal POS habilitado y listo para cobrar.
                  </p>
                  <p className="text-[10px] text-blue-500">
                    Solicite al cliente que aproxime, inserte o deslice la tarjeta en el lector POS.
                  </p>
                </div>
              )}

              {paymentMethod === "Yape" && (
                <div className="bg-violet-50/50 p-4 rounded-xl border border-violet-100 flex flex-col items-center text-center space-y-3">
                  <p className="text-xs text-violet-850 font-bold">
                    Código QR Generado para Cobro Yape/Plin
                  </p>
                  <div className="bg-white p-3 rounded-lg border border-violet-200">
                    <QrCode size={120} className="text-violet-700" />
                  </div>
                  <p className="text-[10px] text-violet-500">
                    Pídale al cliente que escanee el código QR con su celular para confirmar la transferencia de S/ {totalAmount}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={handleCheckout}
                disabled={!hasProducts || saving}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-4 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                <CreditCard size={18} />
                {saving ? "Procesando venta..." : "Completar y Generar Boleta"}
              </button>

              <button
                type="button"
                onClick={clearCart}
                disabled={!hasProducts || saving}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-bold text-slate-650 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                Limpiar carrito
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Printable / Viewable Receipt Modal */}
      <AnimatePresence>
        {completedSale && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl relative"
            >
              {/* Receipt Area (This is formatted to match standard thermal/invoice print templates) */}
              <div id="printable-receipt" className="p-8 space-y-6 select-text text-slate-850">
                {/* Brand Header */}
                <div className="text-center space-y-1">
                  <div className="flex justify-center mb-2">
                    <div className="h-12 w-12 rounded-xl bg-slate-900 text-white font-extrabold flex items-center justify-center text-lg">
                      PN
                    </div>
                  </div>
                  <h3 className="text-xl font-extrabold tracking-wider text-slate-900">SISTEMAS PERUNEC</h3>
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Sistemas y Negocios Electrónicos</p>
                  <p className="text-[10px] text-slate-500">Chiclayo, Lambayeque - Perú</p>
                  <p className="text-[10px] text-slate-400">RUC: 20123456789</p>
                </div>

                {/* Receipt Title and Code Banner */}
                <div className="border-y border-dashed border-slate-300 py-3 text-center bg-slate-50/50">
                  <h4 className="text-xs font-extrabold text-slate-900 tracking-widest uppercase">
                    {completedSale.documentType === "FACTURA" ? "FACTURA ELECTRÓNICA" : "BOLETA DE VENTA ELECTRÓNICA"}
                  </h4>
                  <p className="text-sm font-bold text-slate-800 mt-1">
                    {completedSale.documentType === "FACTURA" ? "F001" : "B001"}-{completedSale.id.toString().padStart(8, "0")}
                  </p>
                </div>

                {/* Ticket details */}
                <div className="grid grid-cols-2 gap-y-2 text-xs border-b border-slate-100 pb-3.5">
                  <div>
                    <span className="text-slate-450 font-bold block uppercase text-[9px]">Fecha de Emisión</span>
                    <span className="font-semibold text-slate-800">
                      {new Date(completedSale.saleDate || Date.now()).toLocaleDateString("es-PE")} {new Date(completedSale.saleDate || Date.now()).toLocaleTimeString("es-PE", { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-450 font-bold block uppercase text-[9px]">Método de Pago</span>
                    <span className="font-semibold text-slate-800">{completedSale.paymentMethod}</span>
                  </div>
                  <div className="col-span-2 pt-2">
                    <span className="text-slate-450 font-bold block uppercase text-[9px]">Cliente</span>
                    <span className="font-bold text-slate-900">{completedSale.clientName || "PÚBLICO GENERAL"}</span>
                  </div>
                  {completedSale.clientDocument && (
                    <div className="col-span-2">
                      <span className="text-slate-450 font-bold block uppercase text-[9px]">
                        {completedSale.clientDocumentType || "Documento"}
                      </span>
                      <span className="font-bold text-slate-850">{completedSale.clientDocument}</span>
                    </div>
                  )}
                  {completedSale.clientEmail && (
                    <div className="col-span-2">
                      <span className="text-slate-450 font-bold block uppercase text-[9px]">Correo</span>
                      <span className="font-semibold text-slate-700">{completedSale.clientEmail}</span>
                    </div>
                  )}
                </div>

                {/* Items breakdown list */}
                <div className="space-y-3">
                  <div className="flex text-[9px] uppercase font-bold text-slate-400 border-b border-slate-150 pb-1.5">
                    <span className="flex-1">Producto</span>
                    <span className="w-12 text-center">Cant.</span>
                    <span className="w-16 text-right">Unit.</span>
                    <span className="w-18 text-right">Total</span>
                  </div>

                  <div className="space-y-2 border-b border-dashed border-slate-200 pb-3">
                    {completedSale.items && completedSale.items.map((item, index) => (
                      <div key={index} className="flex text-xs text-slate-800">
                        <span className="flex-1 font-semibold pr-2">
                          {item.productName}
                          {Array.isArray(item.serialNumbers) && item.serialNumbers.length > 0 && (
                            <span className="block text-[10px] font-mono font-normal text-indigo-700 mt-0.5">
                              S/N: {item.serialNumbers.join(", ")}
                            </span>
                          )}
                        </span>
                        <span className="w-12 text-center text-slate-500 font-bold">{item.quantity}</span>
                        <span className="w-16 text-right text-slate-550">S/ {item.unitPrice.toFixed(2)}</span>
                        <span className="w-18 text-right font-bold text-slate-900">S/ {item.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Document Subtotal & IGV and Total */}
                <div className="space-y-1.5 text-xs text-slate-600 flex flex-col items-end">
                  <div className="flex justify-between w-48 font-semibold">
                    <span>Op. Gravada:</span>
                    <span>S/ {(completedSale.totalAmount / 1.18).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between w-48 font-semibold">
                    <span>IGV (18%):</span>
                    <span>S/ {(completedSale.totalAmount - (completedSale.totalAmount / 1.18)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between w-48 font-extrabold text-sm text-slate-900 pt-2 border-t border-slate-200">
                    <span>Importe Total:</span>
                    <span>S/ {completedSale.totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Footer terms */}
                <div className="text-center text-[9px] text-slate-400 space-y-0.5 pt-4 border-t border-slate-100">
                  <p>Representación impresa de la Boleta de Venta Electrónica.</p>
                  <p>¡Gracias por su preferencia!</p>
                </div>
              </div>

              {/* Email Sent Confirmation Message (Interactive overlay alert) */}
              {emailSent && (
                <div className="mx-6 mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-bold animate-bounce">
                  <CheckCircle size={15} className="text-emerald-600" />
                  <span>Comprobante enviado al correo: {clientEmail || "correo@cliente.com"}</span>
                </div>
              )}

              {/* Modal control panel (hidden during standard browser printing) */}
              <div className="bg-slate-50 p-6 border-t border-slate-100 flex flex-col gap-3 no-print">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handlePrint}
                    className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
                  >
                    <Printer size={15} />
                    Imprimir
                  </button>
                  <button
                    onClick={handleSendEmail}
                    disabled={sendingEmail}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {sendingEmail ? (
                      <>
                        <span className="h-3.5 w-3.5 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <Mail size={15} />
                        Enviar por Correo
                      </>
                    )}
                  </button>
                </div>

                <button
                  onClick={() => {
                    setCompletedSale(null);
                    setMontoRecibido("");
                    setClientDocType("PUBLICO GENERAL");
                    setClientDoc("");
                    setClientName("PÚBLICO GENERAL");
                    setClientEmail("");
                    setDocumentType("BOLETA");
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-200 hover:bg-slate-250 py-3.5 text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  Realizar Nueva Venta
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

export default CartPage;
