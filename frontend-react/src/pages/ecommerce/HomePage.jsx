import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag,
  Search,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Check,
  AlertCircle
} from "lucide-react";

import { getProducts } from "@/services/productService";
import { useCart } from "@/contexts/CartContext";
import { getImageUrl } from "@/utils/imageUrl";
import { createSale } from "@/services/saleService";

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

  // Checkout states
  const [saving, setSaving] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutSuccess, setCheckoutSuccess] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Efectivo");

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getProducts();
      // Ensure response is an array
      const productList = Array.isArray(response) ? response : (response?.content || []);
      setProducts(productList.filter((product) => product.active));
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar los productos");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async () => {
    setCheckoutError("");
    setCheckoutSuccess("");

    if (cartItems.length === 0) {
      setCheckoutError("Agrega productos antes de realizar la venta.");
      return;
    }

    setSaving(true);

    try {
      await createSale({
        items: cartItems.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
        paymentMethod,
      });

      clearCart();
      setCheckoutSuccess("Venta procesada con éxito.");
      
      // Reload products to get updated stock values
      await loadProducts();
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setCheckoutSuccess("");
      }, 5000);
    } catch (err) {
      console.error(err);
      setCheckoutError(
        err?.response?.data?.message || "No se pudo procesar la venta. Verifique el stock."
      );
    } finally {
      setSaving(false);
    }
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
            
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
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
                      {/* Product Header (Image & Core Info) */}
                      <div className="flex gap-3">
                        {product.imageUrl ? (
                          <img
                            src={getImageUrl(product.imageUrl)}
                            alt={product.name}
                            className="h-16 w-16 rounded-xl object-cover border border-slate-100"
                          />
                        ) : (
                          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-slate-100 text-slate-400 border border-slate-200">
                            <span className="text-[10px] font-bold">Sin foto</span>
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-400">
                            {product.brandName} • {product.categoryName}
                          </p>
                          <h3 className="truncate text-sm font-bold text-slate-800" title={product.name}>
                            {product.name}
                          </h3>
                          <p className="text-[11px] font-mono text-slate-500">
                            SKU: {product.sku || "N/A"}
                          </p>
                        </div>
                      </div>

                      {/* Stock indicator */}
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-slate-500">Stock actual:</span>
                        <span 
                          className={`
                            rounded-full px-2 py-0.5 text-[11px] font-bold
                            ${isOutOfStock 
                              ? "bg-red-100 text-red-700" 
                              : product.stock <= (product.minimumStock || 5)
                                ? "bg-amber-100 text-amber-700" 
                                : "bg-emerald-100 text-emerald-700"
                            }
                          `}
                        >
                          {isOutOfStock ? "Agotado" : `${product.stock} u.`}
                        </span>
                      </div>
                    </div>

                    {/* Bottom: Price and Add button */}
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <div>
                        <p className="text-[10px] text-slate-400">Precio unitario</p>
                        <p className="text-base font-black text-slate-900">
                          S/ {Number(product.salePrice).toFixed(2)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => addToCart(product, 1)}
                        className={`
                          inline-flex h-9 items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold transition-all
                          ${isAlreadyInCart 
                            ? "bg-slate-100 text-slate-800 hover:bg-slate-200" 
                            : "bg-slate-900 text-white hover:bg-slate-800"
                          }
                          disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400
                        `}
                      >
                        {isAlreadyInCart ? (
                          <>
                            <Check size={14} />
                            <span>Añadido ({cartItem.quantity})</span>
                          </>
                        ) : (
                          <>
                            <Plus size={14} />
                            <span>Agregar</span>
                          </>
                        )}
                      </button>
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

          {checkoutError && (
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

          {/* Payment Method Selector */}
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Método de Pago
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none transition focus:border-slate-400"
            >
              <option value="Efectivo">Efectivo</option>
              <option value="Tarjeta">Tarjeta</option>
              <option value="Yape">Yape</option>
            </select>
          </div>

          {/* Checkout Button */}
          <button
            type="button"
            onClick={handleCheckout}
            disabled={cartItems.length === 0 || saving}
            className="
              w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-xs font-bold text-white transition hover:bg-slate-800
              disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed
            "
          >
            <CreditCard size={14} />
            <span>{saving ? "Procesando venta..." : "Realizar Venta"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
