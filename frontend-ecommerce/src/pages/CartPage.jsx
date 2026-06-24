import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Minus, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { imageUrl } from "../api";
import { money, fallbackImage } from "../utils/format";
import { Layout } from "../components/Layout";
import { EmptyState } from "../components/EmptyState";
import { ConfirmModal } from "../components/ConfirmModal";

const LOCATION_KEY = "perunec_delivery_location";

export function CartPage({ embedded = false, onContinue }) {
  const { items, syncItem, remove, subtotal } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [removeId, setRemoveId] = useState(null);

  const delivery = sessionStorage.getItem(LOCATION_KEY);
  let shipping = 0;
  if (delivery) {
    if (delivery === "Chiclayo") shipping = 10;
    else if (delivery === "Lima") shipping = 15;
    else shipping = 20;
  }

  // Warnings for live stock changes in cart items
  const hasStockError = items.some(item => item.product.stock <= 0 || item.quantity > item.product.stock);

  const content = (
    <div className="cart-layout">
      <section className="cart-list">
        <h1>Carrito de Compras</h1>
        {hasStockError && (
          <div className="alert" style={{ marginBottom: "14px" }}>
            ⚠ Algunos artículos superan el stock disponible debido a compras recientes. Por favor, ajusta las cantidades.
          </div>
        )}
        {!items.length ? (
          <EmptyState title="Tu carrito está vacío" text="Agrega productos desde el catálogo para continuar." />
        ) : (
          items.map((item) => {
            const itemOutOfStock = item.product.stock <= 0;
            const exceedsStock = item.quantity > item.product.stock;
            return (
              <article className="cart-row" key={item.productId} style={{ borderColor: itemOutOfStock || exceedsStock ? "#f59e0b" : "#e1e6ef" }}>
                <img src={imageUrl(item.product.imageUrl) || fallbackImage(item.product.name)} alt={item.product.name} />
                <div>
                  <strong>{item.product.name}</strong>
                  <span>{item.product.brandName || "PeruNec"}</span>
                  {itemOutOfStock ? (
                    <span style={{ color: "#b91c1c", fontWeight: "bold", fontSize: "12px" }}>Agotado</span>
                  ) : exceedsStock ? (
                    <span style={{ color: "#d97706", fontWeight: "bold", fontSize: "12px" }}>Solo quedan {item.product.stock} u.</span>
                  ) : null}
                </div>
                <div className="stepper-control small">
                  <button onClick={() => item.quantity === 1 ? setRemoveId(item.productId) : syncItem(item.productId, item.quantity - 1)}><Minus /></button>
                  <span>{item.quantity}</span>
                  <button disabled={item.quantity >= item.product.stock} onClick={() => syncItem(item.productId, item.quantity + 1)}>+</button>
                </div>
                <strong>{money(Number(item.product.salePrice) * item.quantity)}</strong>
                <button className="icon-btn" onClick={() => remove(item.productId)} aria-label="eliminar"><Trash2 size={18} /></button>
              </article>
            );
          })
        )}
      </section>
      <aside className="summary">
        <h2>Resumen</h2>
        <p><span>Subtotal</span><strong>{money(subtotal)}</strong></p>
        <p><span>Envío</span><strong>{delivery ? money(shipping) : "Se calculará al iniciar sesión"}</strong></p>
        <p className="total"><span>Total</span><strong>{money(subtotal + shipping)}</strong></p>
        <button
          className="primary wide"
          disabled={!items.length || hasStockError}
          onClick={() => {
            if (onContinue) return onContinue();
            if (!user) return navigate("/login?next=/checkout&alert=checkout");
            navigate("/checkout");
          }}
        >
          PROCESAR COMPRA
        </button>
      </aside>
      {removeId && (
        <ConfirmModal
          onCancel={() => setRemoveId(null)}
          onConfirm={() => {
            remove(removeId);
            setRemoveId(null);
          }}
        />
      )}
    </div>
  );
  return embedded ? content : <Layout>{content}</Layout>;
}
