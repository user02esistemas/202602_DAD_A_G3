import React from "react";
import { Package } from "lucide-react";
import { money } from "../utils/format";
import { EmptyState } from "./EmptyState";

export function Orders({ orders }) {
  const states = ["RECIBIDO", "PREPARANDO", "EN_CAMINO", "ENTREGADO"];
  
  const getStatusIndex = (status) => {
    switch (status?.toUpperCase()) {
      case "RECIBIDO":
      case "PENDIENTE_PAGO":
        return 0;
      case "PREPARANDO":
      case "PREPARADO":
      case "PENDIENTE":
        return 1;
      case "EN_CAMINO":
      case "EN_RUTA":
      case "EN RUTA":
        return 2;
      case "ENTREGADO":
        return 3;
      default:
        return 0;
    }
  };

  if (!orders.length) return <EmptyState title="Aún no tienes pedidos" text="Cuando completes una compra, podrás seguir el avance desde aquí." />;
  return orders.map((order) => (
    <article className="order-card" key={order.id}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
        <h2 style={{ margin: 0 }}>Pedido #{order.id}</h2>
        {order.receiptCode && (
          <span style={{ fontSize: "13px", color: "#475569", fontWeight: "600", background: "#f1f5f9", padding: "4px 8px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
            Código: {order.receiptCode}
          </span>
        )}
      </div>
      <p style={{ margin: "4px 0 14px 0", color: "#666" }}>{order.saleDate?.slice(0, 10)} · Total: <strong>{money(order.totalAmount)}</strong></p>
      <div className="progress" style={{ marginBottom: "14px" }}>
        {states.map((state, idx) => {
          const isDone = idx <= getStatusIndex(order.status);
          return (
            <span key={state} className={isDone ? "done" : ""}>
              {state.replace("_", " ")}
            </span>
          );
        })}
      </div>
      <div style={{ borderTop: "1px solid #edf0f5", paddingTop: "10px" }}>
        <strong style={{ display: "block", marginBottom: "6px", fontSize: "14px" }}>Eventos de Envío:</strong>
        {(order.events || []).map((event, index) => (
          <div key={index} style={{ fontSize: "12px", margin: "4px 0", color: "#444" }}>
            ⏱ {event.createdAt?.slice(0, 10)} {event.createdAt?.slice(11, 16)} - <strong>{event.status}</strong>: {event.message}
          </div>
        ))}
        {(!order.events || order.events.length === 0) && <small style={{ color: "#888" }}>Sin eventos registrados.</small>}
      </div>
    </article>
  ));
}
