import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag,
  Search,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Check,
  AlertCircle,
  FileText,
  Printer,
  Mail,
  CheckCircle,
  QrCode,
  AlertTriangle,
  X,
  ArrowRight,
  ArrowLeft,
  User,
} from "lucide-react";

import { getProducts } from "@/services/productService";
import { useCart } from "@/contexts/CartContext";
import { getImageUrl } from "@/utils/imageUrl";
import { createSale, sendReceiptEmail } from "@/services/saleService";

function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Cart context states & functions
  const {
    cartItems,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalAmount
  } = useCart();

  // Checkout Modal states
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1); // 1=Client Data, 2=Payment, 3=Receipt
  const [saving, setSaving] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutSuccess, setCheckoutSuccess] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);

  // Barcode Scanner Modal states
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [scannerSku, setScannerSku] = useState("");
  const [scannerError, setScannerError] = useState("");
  const [scannerSuccess, setScannerSuccess] = useState("");
  const [continuousScan, setContinuousScan] = useState(true);

  // Client details
  const [clientDocType, setClientDocType] = useState("DNI");
  const [clientDoc, setClientDoc] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [documentType, setDocumentType] = useState("BOLETA");

  // Payment
  const [paymentMethod, setPaymentMethod] = useState("Efectivo");
  const [montoRecibido, setMontoRecibido] = useState("");
  const [vuelto, setVuelto] = useState(0);

  // Receipt
  const [completedSale, setCompletedSale] = useState(null);
  const [emailSent, setEmailSent] = useState(false);

  // Tax calculations
  const igvRate = 0.18;
  const computedSubtotal = useMemo(() => {
    return (totalAmount / (1 + igvRate)).toFixed(2);
  }, [totalAmount]);
  const computedIgv = useMemo(() => {
    return (totalAmount - parseFloat(computedSubtotal)).toFixed(2);
  }, [totalAmount, computedSubtotal]);

  useEffect(() => {
    loadProducts();
  }, []);

  // Auto-adjust document type based on doc type
  useEffect(() => {
    if (clientDocType === "RUC") {
      setDocumentType("FACTURA");
    } else {
      setDocumentType("BOLETA");
    }
  }, [clientDocType]);

  // Calculate change in real-time
  useEffect(() => {
    const received = parseFloat(montoRecibido) || 0;
    const diff = received - parseFloat(totalAmount);
    setVuelto(diff >= 0 ? diff : 0);
  }, [montoRecibido, totalAmount]);

  const loadProducts = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getProducts();
      const productList = Array.isArray(response) ? response : (response?.content || []);
      setProducts(productList.filter((product) => product.active));
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar los productos");
    } finally {
      setLoading(false);
    }
  };

  const openCheckoutModal = () => {
    if (cartItems.length === 0) {
      setCheckoutError("Agrega productos antes de realizar la venta.");
      setTimeout(() => setCheckoutError(""), 4000);
      return;
    }
    // Reset modal state
    setCheckoutStep(1);
    setCheckoutError("");
    setCheckoutSuccess("");
    setClientDocType("DNI");
    setClientDoc("");
    setClientName("");
    setClientEmail("");
    setClientAddress("");
    setDocumentType("BOLETA");
    setPaymentMethod("Efectivo");
    setMontoRecibido("");
    setVuelto(0);
    setCompletedSale(null);
    setEmailSent(false);
    setShowCheckoutModal(true);
  };

  const closeCheckoutModal = () => {
    if (checkoutStep === 3) {
      // If sale already completed, reset everything
      setShowCheckoutModal(false);
      setCompletedSale(null);
    } else {
      setShowCheckoutModal(false);
    }
  };

  const goToStep2 = () => {
    setCheckoutError("");
    // Validate client data
    if (!clientDoc) {
      setCheckoutError(`Por favor, ingrese el número de ${clientDocType}.`);
      return;
    }
    if (clientDocType === "DNI" && clientDoc.length !== 8) {
      setCheckoutError("El DNI debe tener 8 dígitos.");
      return;
    }
    if (clientDocType === "RUC" && clientDoc.length !== 11) {
      setCheckoutError("El RUC debe tener 11 dígitos.");
      return;
    }
    if (!clientName.trim()) {
      setCheckoutError("Por favor, ingrese el nombre del cliente o razón social.");
      return;
    }
    if (documentType === "FACTURA" && clientDocType !== "RUC") {
      setCheckoutError("Para emitir una Factura se requiere un RUC válido.");
      return;
    }
    setCheckoutStep(2);
  };

  const goBackToStep1 = () => {
    setCheckoutError("");
    setCheckoutStep(1);
  };

  const handleProcessSale = async () => {
    setCheckoutError("");

    if (paymentMethod === "Efectivo") {
      const received = parseFloat(montoRecibido) || 0;
      if (received < parseFloat(totalAmount)) {
        setCheckoutError("El monto recibido en efectivo es menor al total a pagar.");
        return;
      }
    }

    setSaving(true);

    try {
      const saleRequestData = {
        items: cartItems.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
        paymentMethod,
        clientDocumentType: clientDocType,
        clientDocument: clientDoc,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        documentType,
      };

      const response = await createSale(saleRequestData);
      setCompletedSale(response);
      setEmailSent(false);
      clearCart();
      setCheckoutStep(3);
      // Reload products to get updated stock
      await loadProducts();
    } catch (err) {
      console.error(err);
      setCheckoutError(
        err?.response?.data?.message || "No se pudo procesar la venta. Verifique el stock."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSendEmail = async () => {
    if (!completedSale) return;
    const targetEmail = clientEmail.trim();
    if (!targetEmail) {
      setCheckoutError("Por favor, ingrese un correo electrónico del cliente para enviar el comprobante.");
      setTimeout(() => setCheckoutError(""), 4000);
      return;
    }
    setSendingEmail(true);
    try {
      await sendReceiptEmail(completedSale.id, targetEmail);
      setEmailSent(true);
      setTimeout(() => setEmailSent(false), 5000);
    } catch (err) {
      console.error(err);
      setCheckoutError(
        err?.response?.data?.message || "No se pudo enviar el correo. Verifique la configuración."
      );
      setTimeout(() => setCheckoutError(""), 5000);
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

  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.type = "sine";
      oscillator.frequency.value = 1000;
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.12, audioCtx.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
      
      oscillator.start(audioCtx.currentTime);
      oscillator.stop(audioCtx.currentTime + 0.15);
    } catch (e) {
      console.warn("Web Audio API blocked:", e);
    }
  };

  const handleScanProduct = (skuToScan) => {
    setScannerError("");
    setScannerSuccess("");
    if (!skuToScan || !skuToScan.trim()) {
      setScannerError("Por favor ingrese o seleccione un código SKU.");
      return;
    }
    const matched = products.find(p => p.sku === skuToScan.trim());
    if (!matched) {
      setScannerError("Código SKU no encontrado.");
      return;
    }
    
    // Play cashier beep!
    playBeep();
    
    // Add to cart
    addToCart(matched);
    
    setScannerSuccess(`¡${matched.name} agregado al carrito!`);
    setScannerSku("");
    
    if (!continuousScan) {
      setTimeout(() => {
        setShowScannerModal(false);
        setScannerSuccess("");
      }, 800);
    } else {
      setTimeout(() => setScannerSuccess(""), 1200);
    }
  };

  const handleNewSale = () => {
    setCompletedSale(null);
    setShowCheckoutModal(false);
  };

  // Filter products by search query
  const filteredProducts = products.filter((product) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      product.name.toLowerCase().includes(query) ||
      (product.sku && product.sku.toLowerCase().includes(query)) ||
      (product.categoryName && product.categoryName.toLowerCase().includes(query)) ||
      (product.brandName && product.brandName.toLowerCase().includes(query))
    );
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_0.8fr] xl:grid-cols-[1.6fr_0.75fr] h-[calc(100vh-120px)]">
      {/* LEFT COLUMN: Search & Products Grid */}
      <div className="flex flex-col gap-4 overflow-hidden h-full">
        {/* Header and Search Box */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Sistema de Ventas Interno
              </p>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Punto de Venta (POS)
              </h1>
            </div>
            
            {/* Search and Scan Inputs Container */}
            <div className="flex flex-1 items-center gap-2 max-w-lg">
              {/* Search Input */}
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                  <Search size={18} />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar producto por nombre, SKU, marca..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 outline-none transition-all focus:border-slate-400 focus:bg-white"
                />
              </div>

              {/* Scan Button */}
              <button
                type="button"
                onClick={() => {
                  setScannerError("");
                  setScannerSuccess("");
                  setScannerSku("");
                  setShowScannerModal(true);
                }}
                className="flex items-center gap-1.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-3 text-xs font-bold transition shrink-0 cursor-pointer shadow-sm hover:shadow"
                title="Escanear Código de Barras (SKU)"
              >
                <QrCode size={15} />
                <span>Escanear SKU</span>
              </button>
            </div>
          </div>
        </div>

        {/* Products Container */}
        <div className="flex-1 overflow-y-auto pr-1">
          {error && (
            <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center h-48 rounded-3xl border border-slate-100 bg-white">
              <div className="text-slate-500 font-medium animate-pulse">
                Cargando catálogo de productos...
              </div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 rounded-3xl border border-dashed border-slate-200 bg-white p-6 text-center">
              <p className="text-slate-500 font-medium">
                No se encontraron productos disponibles.
              </p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="mt-3 text-xs font-semibold text-blue-600 hover:underline"
                >
                  Limpiar búsqueda
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const isOutOfStock = product.stock <= 0;
                const cartItem = cartItems.find((item) => item.product.id === product.id);
                const isAlreadyInCart = !!cartItem;

                return (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    className={`
                      flex flex-col justify-between
                      rounded-2xl border bg-white p-4 shadow-sm transition-all
                      ${isOutOfStock 
                        ? "opacity-60 border-slate-100 bg-slate-50/50" 
                        : isAlreadyInCart 
                          ? "border-slate-300 ring-1 ring-slate-200" 
                          : "border-slate-200 hover:border-slate-300 hover:shadow-md"
                      }
                    `}
                  >
                    <div>
                      {/* Product Image */}
                      {product.imageUrl && (
                        <div className="mb-3 flex justify-center">
                          <img
                            src={getImageUrl(product.imageUrl)}
                            alt={product.name}
                            className="h-24 w-auto max-w-full object-contain rounded-xl"
                          />
                        </div>
                      )}

                      {/* Product Info */}
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">
                        {product.brandName || "Marca"} • {product.categoryName || "Cat."}
                      </p>
                      <h3 className="text-sm font-bold text-slate-800 leading-snug mt-0.5 truncate" title={product.name}>
                        {product.name}
                      </h3>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        SKU: {product.sku || "N/A"}
                      </p>

                      {/* Stock */}
                      <div className="mt-1.5 flex items-center gap-1">
                        <span className="text-[10px] text-slate-400">Stock actual:</span>
                        <span className={`text-[10px] font-extrabold ${product.stock <= (product.minimumStock || 0) ? "text-red-500" : "text-emerald-600"}`}>
                          {product.stock} u.
                        </span>
                      </div>
                    </div>

                    {/* Price + Add/Remove */}
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-slate-400">Precio unitario</p>
                        <p className="text-sm font-extrabold text-slate-900">
                          S/ {Number(product.salePrice).toFixed(2)}
                        </p>
                      </div>

                      {isOutOfStock ? (
                        <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">
                          Agotado
                        </span>
                      ) : isAlreadyInCart ? (
                        <span className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                          <Check size={12} /> Añadido ({cartItem.quantity})
                        </span>
                      ) : (
                        <button
                          onClick={() => addToCart(product)}
                          className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[10px] font-bold text-white transition hover:bg-slate-700 cursor-pointer"
                        >
                          <Plus size={12} /> Agregar
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: POS Sidebar Cart */}
      <div className="flex flex-col border border-slate-200 rounded-3xl bg-white shadow-sm overflow-hidden h-full">
        {/* Sidebar Header */}
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="text-slate-700" size={20} />
            <h2 className="text-base font-bold text-slate-800">
              Venta Actual
            </h2>
          </div>
          {cartItems.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline"
            >
              Limpiar todo
            </button>
          )}
        </div>

        {/* Sidebar Cart Items (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {checkoutSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800 flex items-start gap-2">
              <Check className="mt-0.5 text-emerald-600" size={16} />
              <span>{checkoutSuccess}</span>
            </div>
          )}

          {checkoutError && !showCheckoutModal && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="mt-0.5 text-red-600" size={16} />
              <span>{checkoutError}</span>
            </div>
          )}

          {cartItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 text-slate-400">
              <ShoppingBag size={48} className="stroke-[1.5] text-slate-300 mb-2" />
              <p className="text-xs font-medium">El carrito de venta está vacío.</p>
              <p className="text-[10px] text-slate-400 mt-1">
                Haz clic en "Agregar" en los productos del catálogo.
              </p>
            </div>
          ) : (
            <AnimatePresence>
              {cartItems.map((item) => {
                const subtotal = Number(item.product.salePrice) * item.quantity;
                return (
                  <motion.div
                    key={item.product.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {item.product.name}
                        </p>
                        <p className="text-[10px] font-mono text-slate-400">
                          SKU: {item.product.sku} | S/ {Number(item.product.salePrice).toFixed(2)}
                        </p>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="text-slate-400 hover:text-rose-600 transition"
                        title="Quitar"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-2 mt-1">
                      {/* Quantity Selector */}
                      <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="p-1 text-slate-500 hover:bg-slate-100 rounded"
                        >
                          <Minus size={10} />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-slate-800">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.product.stock}
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="p-1 text-slate-500 hover:bg-slate-100 rounded disabled:opacity-40"
                        >
                          <Plus size={10} />
                        </button>
                      </div>

                      {/* Subtotal */}
                      <span className="text-xs font-black text-slate-800">
                        S/ {subtotal.toFixed(2)}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Sidebar Summary & Controls */}
        <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Productos totales:</span>
              <span className="font-semibold text-slate-800">
                {cartItems.reduce((acc, item) => acc + item.quantity, 0)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-slate-700">Total a Pagar:</span>
              <span className="text-lg font-black text-slate-900">
                S/ {Number(totalAmount).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Checkout Button - Opens Modal */}
          <button
            type="button"
            onClick={openCheckoutModal}
            disabled={cartItems.length === 0}
            className="
              w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-xs font-bold text-white transition hover:bg-slate-800
              disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer
            "
          >
            <CreditCard size={14} />
            <span>Realizar Venta</span>
          </button>
        </div>
      </div>

      {/* =================== CHECKOUT MODAL =================== */}
      <AnimatePresence>
        {showCheckoutModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl relative max-h-[95vh] flex flex-col"
            >
              {/* Modal Header */}
              {checkoutStep !== 3 && (
                <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-5 text-white relative shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-2xl bg-white/10 flex items-center justify-center">
                      {checkoutStep === 1 ? <User size={22} /> : <CreditCard size={22} />}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold tracking-tight">
                        {checkoutStep === 1 ? "Datos del Cliente" : "Método de Pago y Resumen"}
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {checkoutStep === 1
                          ? "Ingresa la información del cliente y el tipo de comprobante"
                          : "Selecciona el método de pago y confirma la venta"}
                      </p>
                    </div>
                  </div>

                  {/* Step indicator */}
                  <div className="flex items-center gap-2 mt-4">
                    {[1, 2, 3].map((step) => (
                      <div key={step} className="flex items-center gap-2">
                        <div className={`h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                          checkoutStep >= step
                            ? "bg-white text-slate-900"
                            : "bg-white/15 text-white/60"
                        }`}>
                          {step}
                        </div>
                        {step < 3 && (
                          <div className={`w-8 h-0.5 rounded ${checkoutStep > step ? "bg-white" : "bg-white/20"}`} />
                        )}
                      </div>
                    ))}
                    <div className="ml-3 text-[10px] text-white/50 font-semibold">
                      {checkoutStep === 1 ? "Cliente" : checkoutStep === 2 ? "Pago" : "Comprobante"}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeCheckoutModal}
                    className="absolute right-4 top-4 text-white/60 hover:text-white transition"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto">
                {/* ===== STEP 1: Client Data ===== */}
                {checkoutStep === 1 && (
                  <div className="p-6 space-y-5">
                    {checkoutError && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-center gap-2">
                        <AlertTriangle size={15} className="text-red-500 shrink-0" />
                        <span>{checkoutError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1.5 uppercase tracking-wider">
                          Tipo de Documento
                        </label>
                        <select
                          value={clientDocType}
                          onChange={(e) => setClientDocType(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 font-semibold outline-none cursor-pointer focus:border-slate-400"
                        >
                          <option value="DNI">DNI</option>
                          <option value="RUC">RUC</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1.5 uppercase tracking-wider">
                          Tipo de Comprobante
                        </label>
                        <select
                          value={documentType}
                          onChange={(e) => setDocumentType(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 font-semibold outline-none cursor-pointer focus:border-slate-400"
                        >
                          <option value="BOLETA">Boleta Electrónica</option>
                          <option value="FACTURA">Factura Electrónica</option>
                        </select>
                      </div>
                    </div>

                    {/* Number input always visible */}
                    <div>
                      <label className="text-xs font-bold text-slate-600 block mb-1.5 uppercase tracking-wider">
                        Número de {clientDocType}
                      </label>
                      <input
                        type="text"
                        maxLength={clientDocType === "DNI" ? 8 : 11}
                        placeholder={`Ingrese el número de ${clientDocType} (${clientDocType === "DNI" ? "8" : "11"} dígitos)`}
                        value={clientDoc}
                        onChange={(e) => setClientDoc(e.target.value.replace(/\D/g, ""))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 font-bold outline-none focus:border-slate-400"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-600 block mb-1.5 uppercase tracking-wider">
                        {clientDocType === "RUC" ? "Razón Social" : "Nombres y Apellidos"}
                      </label>
                      <input
                        type="text"
                        placeholder={clientDocType === "RUC" ? "Ingrese la razón social de la empresa" : "Ingrese nombres y apellidos del cliente"}
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 font-semibold outline-none focus:border-slate-400"
                      />
                    </div>

                    {clientDocType === "RUC" && (
                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1.5 uppercase tracking-wider">
                          Dirección Fiscal (Factura)
                        </label>
                        <input
                          type="text"
                          placeholder="Ingrese la dirección fiscal de la empresa"
                          value={clientAddress}
                          onChange={(e) => setClientAddress(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 font-semibold outline-none focus:border-slate-400"
                        />
                      </div>
                    )}

                    <div>
                      <label className="text-xs font-bold text-slate-600 block mb-1.5 uppercase tracking-wider">
                        Correo Electrónico <span className="text-slate-400 font-normal normal-case">(Opcional - Para envío de comprobante)</span>
                      </label>
                      <input
                        type="email"
                        placeholder="cliente@ejemplo.com"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 font-semibold outline-none focus:border-slate-400"
                      />
                    </div>

                    {/* Quick info summary */}
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-2">
                      <div className="flex justify-between text-xs text-slate-500 font-semibold">
                        <span>Productos en carrito</span>
                        <span className="text-slate-800 font-bold">{cartItems.length}</span>
                      </div>
                      <div className="flex justify-between text-sm font-bold text-slate-800 pt-1 border-t border-dashed border-slate-200">
                        <span>Total a Pagar</span>
                        <span className="text-lg text-slate-900 font-black">S/ {Number(totalAmount).toFixed(2)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={goToStep2}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white hover:bg-slate-800 transition cursor-pointer"
                    >
                      Continuar al Pago
                      <ArrowRight size={16} />
                    </button>
                  </div>
                )}

                {/* ===== STEP 2: Payment ===== */}
                {checkoutStep === 2 && (
                  <div className="p-6 space-y-5">
                    {checkoutError && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-center gap-2">
                        <AlertTriangle size={15} className="text-red-500 shrink-0" />
                        <span>{checkoutError}</span>
                      </div>
                    )}

                    {/* Client Summary Card */}
                    <div className="rounded-xl bg-blue-50/50 border border-blue-100 p-4">
                      <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wider mb-2">Datos del Cliente</p>
                      <div className="grid grid-cols-2 gap-y-1.5 text-xs">
                        <div>
                          <span className="text-blue-500 font-semibold">Documento: </span>
                          <span className="text-slate-800 font-bold">
                            {clientDocType === "PUBLICO GENERAL" ? "Sin documento" : `${clientDocType}: ${clientDoc}`}
                          </span>
                        </div>
                        <div>
                          <span className="text-blue-500 font-semibold">Comprobante: </span>
                          <span className="text-slate-800 font-bold">{documentType}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-blue-500 font-semibold">Cliente: </span>
                          <span className="text-slate-800 font-bold">{clientName}</span>
                        </div>
                        {clientEmail && (
                          <div className="col-span-2">
                            <span className="text-blue-500 font-semibold">Email: </span>
                            <span className="text-slate-800 font-bold">{clientEmail}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Items Summary */}
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 space-y-2">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Detalle de Productos</p>
                      {cartItems.map((item) => (
                        <div key={item.product.id} className="flex items-center justify-between text-xs text-slate-700 py-1 border-b border-dashed border-slate-100 last:border-b-0">
                          <span className="font-semibold flex-1 truncate pr-3">{item.product.name}</span>
                          <span className="text-slate-500 w-10 text-center">{item.quantity}x</span>
                          <span className="font-bold text-slate-900 w-20 text-right">S/ {(Number(item.product.salePrice) * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                      <div className="pt-2 border-t border-slate-200 space-y-1">
                        <div className="flex justify-between text-xs text-slate-500 font-semibold">
                          <span>Op. Gravada (Base)</span>
                          <span>S/ {computedSubtotal}</span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500 font-semibold">
                          <span>IGV (18%)</span>
                          <span>S/ {computedIgv}</span>
                        </div>
                        <div className="flex justify-between text-sm text-slate-900 font-black pt-1 border-t border-slate-200">
                          <span>Total a Pagar</span>
                          <span>S/ {Number(totalAmount).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Payment Method */}
                    <div>
                      <label className="text-xs font-bold text-slate-600 block mb-1.5 uppercase tracking-wider">
                        Método de Pago
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => {
                          setPaymentMethod(e.target.value);
                          setMontoRecibido("");
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 font-bold outline-none cursor-pointer focus:border-slate-400"
                      >
                        <option value="Efectivo">💵 Efectivo (Cash)</option>
                        <option value="Tarjeta">💳 Tarjeta Crédito / Débito (POS)</option>
                        <option value="Yape">📱 Pago YAPE / PLIN (QR)</option>
                      </select>
                    </div>

                    {/* Dynamic payment details */}
                    {paymentMethod === "Efectivo" && (
                      <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-100 space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[10px] font-bold text-emerald-800 block mb-1 uppercase tracking-wider">
                              Efectivo Recibido
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-sm font-bold text-emerald-700">S/</span>
                              <input
                                type="text"
                                placeholder="0.00"
                                value={montoRecibido}
                                onChange={(e) => setMontoRecibido(e.target.value.replace(/[^0-9.]/g, ""))}
                                className="w-full rounded-lg border border-emerald-200 bg-white pl-8 pr-3 py-2.5 text-sm text-slate-800 font-extrabold outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-emerald-800 block mb-1 uppercase tracking-wider">
                              Vuelto a Entregar
                            </label>
                            <div className={`rounded-lg border px-3 py-2.5 text-sm font-extrabold h-[42px] flex items-center justify-end ${
                              vuelto > 0 ? "bg-emerald-100 border-emerald-300 text-emerald-800" : "bg-white border-emerald-200 text-emerald-600"
                            }`}>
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
                        <p className="text-xs text-violet-800 font-bold">
                          Código QR Generado para Cobro Yape/Plin
                        </p>
                        <div className="bg-white p-3 rounded-lg border border-violet-200">
                          <QrCode size={100} className="text-violet-700" />
                        </div>
                        <p className="text-[10px] text-violet-500">
                          El cliente debe escanear el QR para transferir S/ {Number(totalAmount).toFixed(2)}
                        </p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={goBackToStep1}
                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                      >
                        <ArrowLeft size={16} />
                        Volver
                      </button>
                      <button
                        type="button"
                        onClick={handleProcessSale}
                        disabled={saving}
                        className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 transition disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {saving ? (
                          <>
                            <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Procesando...
                          </>
                        ) : (
                          <>
                            <CheckCircle size={16} />
                            Confirmar Venta
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* ===== STEP 3: Receipt ===== */}
                {checkoutStep === 3 && completedSale && (
                  <div>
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
                          {completedSale.documentType === "FACTURA" ? "FACTURA ELECTRÓNICA" : "BOLETA DE VENTA ELECTRÓNICA"}
                        </h4>
                        <p className="text-sm font-bold text-slate-800 mt-1">
                          {completedSale.documentType === "FACTURA" ? "F001" : "B001"}-{completedSale.id.toString().padStart(8, "0")}
                        </p>
                      </div>

                      {/* Ticket details */}
                      <div className="grid grid-cols-2 gap-y-2.5 text-xs border-b border-slate-100 pb-3.5">
                        <div>
                          <span className="text-slate-400 font-bold block uppercase text-[9px]">Fecha de Emisión</span>
                          <span className="font-semibold text-slate-800">
                            {new Date(completedSale.saleDate || Date.now()).toLocaleDateString("es-PE")}{" "}
                            {new Date(completedSale.saleDate || Date.now()).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-bold block uppercase text-[9px]">Método de Pago</span>
                          <span className="font-semibold text-slate-800">{completedSale.paymentMethod}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-bold block uppercase text-[9px]">Código Verif.</span>
                          <span className="font-mono font-bold text-blue-650 bg-blue-50/75 px-1.5 py-0.5 rounded text-[11px] border border-blue-100 uppercase tracking-wider select-all">
                            {completedSale.receiptCode || "—"}
                          </span>
                        </div>
                        <div className="col-span-2 pt-1 border-t border-slate-50">
                          <span className="text-slate-400 font-bold block uppercase text-[9px]">Cliente</span>
                          <span className="font-bold text-slate-900">{completedSale.clientName || "PÚBLICO GENERAL"}</span>
                        </div>
                        {completedSale.clientDocument && (
                          <div className="col-span-2">
                            <span className="text-slate-400 font-bold block uppercase text-[9px]">
                              {completedSale.clientDocumentType || "Documento"}
                            </span>
                            <span className="font-mono font-bold text-slate-800">{completedSale.clientDocument}</span>
                          </div>
                        )}
                        {completedSale.clientEmail && (
                          <div className="col-span-2">
                            <span className="text-slate-400 font-bold block uppercase text-[9px]">Correo</span>
                            <span className="font-semibold text-slate-700">{completedSale.clientEmail}</span>
                          </div>
                        )}
                      </div>

                      {/* Items */}
                      <div className="space-y-3">
                        <div className="flex text-[9px] uppercase font-bold text-slate-400 border-b border-slate-150 pb-1.5">
                          <span className="flex-1">Producto</span>
                          <span className="w-12 text-center">Cant.</span>
                          <span className="w-16 text-right">Unit.</span>
                          <span className="w-20 text-right">Total</span>
                        </div>
                        <div className="space-y-2 border-b border-dashed border-slate-200 pb-3">
                          {completedSale.items && completedSale.items.map((item, index) => (
                            <div key={index} className="flex text-xs text-slate-800">
                              <span className="flex-1 font-semibold pr-2">{item.productName}</span>
                              <span className="w-12 text-center text-slate-500 font-bold">{item.quantity}</span>
                              <span className="w-16 text-right text-slate-550">S/ {item.unitPrice.toFixed(2)}</span>
                              <span className="w-20 text-right font-bold text-slate-900">S/ {item.amount.toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Totals */}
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

                      {/* Footer */}
                      <div className="text-center text-[9px] text-slate-400 space-y-0.5 pt-4 border-t border-slate-100">
                        <p>Representación impresa de {completedSale.documentType === "FACTURA" ? "la Factura" : "la Boleta de Venta"} Electrónica.</p>
                        <p>¡Gracias por su preferencia!</p>
                      </div>
                    </div>

                    {/* Email Sent Confirmation */}
                    {emailSent && (
                      <div className="mx-6 mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-bold">
                        <CheckCircle size={15} className="text-emerald-600" />
                        <span>Comprobante enviado al correo: {clientEmail || "correo@cliente.com"}</span>
                      </div>
                    )}

                    {/* Receipt Actions */}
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
                        onClick={handleNewSale}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-3.5 text-sm font-bold text-white transition cursor-pointer"
                      >
                        <Plus size={16} />
                        Realizar Nueva Venta
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =================== SIMULATED BARCODE SCANNER MODAL =================== */}
      <AnimatePresence>
        {showScannerModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-md p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <QrCode size={18} className="text-slate-700 animate-pulse" />
                  Lector de Código de Barras (POS)
                </h3>
                <button
                  onClick={() => setShowScannerModal(false)}
                  className="text-slate-400 hover:text-slate-650 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Viewfinder Mock */}
              <div className="relative h-44 rounded-2xl bg-slate-950 border-4 border-emerald-500/80 overflow-hidden flex flex-col items-center justify-center text-center p-4">
                {/* Glowing Corner Accents */}
                <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-emerald-400" />
                <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-emerald-400" />
                <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-emerald-400" />
                <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-emerald-400" />

                {/* Moving laser scan line */}
                <motion.div
                  animate={{ y: [-70, 70] }}
                  transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut", repeatType: "reverse" }}
                  className="absolute left-0 right-0 h-[2px] bg-red-500 shadow-[0_0_12px_#ef4444]"
                />

                <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-widest mb-1.5 animate-pulse">
                  Escaneando Código...
                </span>
                <p className="text-slate-400 text-[10px] leading-relaxed max-w-[280px]">
                  Acerque el código de barras del producto. Para simular el escaneo, digite el SKU o use la selección rápida de abajo.
                </p>
              </div>

              {/* Success / Error Messages */}
              {scannerSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-bold justify-center">
                  <CheckCircle size={15} className="text-emerald-600" />
                  <span>{scannerSuccess}</span>
                </div>
              )}
              {scannerError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2 font-bold justify-center">
                  <AlertCircle size={15} className="text-rose-600" />
                  <span>{scannerError}</span>
                </div>
              )}

              {/* Form Input */}
              <div className="space-y-3.5">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Código de Barras (SKU)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ingrese código de barras o SKU..."
                      value={scannerSku}
                      onChange={(e) => setScannerSku(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleScanProduct(scannerSku);
                        }
                      }}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-slate-400 font-mono"
                      autoFocus
                    />
                    <button
                      onClick={() => handleScanProduct(scannerSku)}
                      className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-bold transition cursor-pointer"
                    >
                      Escanear
                    </button>
                  </div>
                </div>

                {/* Quick select list for demo testing */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Lista rápida para prueba (Simular Escaneo)
                  </label>
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        handleScanProduct(e.target.value);
                        e.target.value = ""; // Reset select
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none cursor-pointer focus:border-slate-400"
                  >
                    <option value="">-- Seleccionar producto para escanear --</option>
                    {products.map((p, idx) => (
                      <option key={idx} value={p.sku}>
                        {p.name} {p.sku ? `(SKU: ${p.sku})` : ""} - Stock: {p.stock}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Continuous Scan Checkbox */}
                <label className="flex items-center gap-2.5 p-1 cursor-pointer text-xs font-bold text-slate-600">
                  <input
                    type="checkbox"
                    checked={continuousScan}
                    onChange={(e) => setContinuousScan(e.target.checked)}
                    className="text-slate-900 focus:ring-slate-700 h-4 w-4 rounded cursor-pointer"
                  />
                  <span>Mantener escáner abierto para escaneo continuo</span>
                </label>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

export default HomePage;
