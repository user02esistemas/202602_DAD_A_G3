import React from "react";
import { money } from "../utils/format";

export function CheckoutShell({ children, subtotal, shipping }) {
  return (
    <div className="checkout-grid">
      <section className="checkout-panel">{children}</section>
      <aside className="summary">
        <h2>Resumen de confianza</h2>
        <p><span>Productos</span><strong>{money(subtotal)}</strong></p>
        <p><span>Envío</span><strong>{money(shipping)}</strong></p>
        <p className="total"><span>Total</span><strong>{money(subtotal + shipping)}</strong></p>
      </aside>
    </div>
  );
}
