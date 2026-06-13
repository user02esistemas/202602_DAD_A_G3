import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Trash2, CreditCard } from "lucide-react";

import { useCart } from "@/contexts/CartContext";
import { createSale } from "@/services/saleService";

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

  const hasProducts = cartItems.length > 0;

  const handleCheckout = async () => {
    setError("");
    setSuccess("");

    if (!hasProducts) {
      setError("Agrega productos al carrito de venta antes de finalizar la venta.");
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

  const productSubtotal = (item) =>
    (item.product.salePrice * item.quantity).toFixed(2);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-slate-500">Carrito de venta</p>
          <h1 className="text-3xl font-semibold text-slate-900">Finaliza la venta</h1>
        </div>

        <Link
          to="/shop"
          className="inline-flex items-center gap-2 rounded-3xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <ArrowLeft size={18} />
          Volver a productos
        </Link>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        <div className="rounded-4xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">Productos en el carrito</h2>

          {hasProducts ? (
            <div className="mt-6 space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.product.id}
                  className="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{item.product.name}</p>
                      <p className="text-sm text-slate-500">SKU: {item.product.sku}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product.id)}
                      className="inline-flex items-center gap-2 rounded-3xl bg-red-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-600"
                    >
                      <Trash2 size={16} />
                      Eliminar
                    </button>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <label className="text-sm text-slate-600">Cantidad</label>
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
                        className="w-24 rounded-3xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                      />
                    </div>

                    <div className="text-sm text-slate-600">
                      Precio unitario: S/ {item.product.salePrice}
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      Subtotal: S/ {productSubtotal(item)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center text-slate-500">
              No hay productos en el carrito.
            </div>
          )}
        </div>

        <div className="rounded-4xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">Resumen de venta</h2>

          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>Total de productos</span>
              <span>{cartItems.length}</span>
            </div>

            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>Total a pagar</span>
              <span className="font-semibold text-slate-900">S/ {totalAmount}</span>
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-700">Método de pago</label>
              <select
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
                className="mt-2 w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none"
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Yape">Yape</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={!hasProducts || saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-3xl bg-slate-900 px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <CreditCard size={18} />
              {saving ? "Procesando..." : "Realizar venta"}
            </button>

            <button
              type="button"
              onClick={clearCart}
              disabled={!hasProducts || saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Limpiar carrito
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CartPage;
