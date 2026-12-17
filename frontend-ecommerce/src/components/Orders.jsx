import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Download,
  FileText,
  MapPin,
  Package,
  Truck,
  XCircle,
} from "lucide-react";
import { money } from "../utils/format";
import { EmptyState } from "./EmptyState";
import { ReceiptModal, downloadOrderReceiptPdf } from "./ReceiptModal";

const ORDER_STEPS = [
  { key: "RECIBIDO", label: "Recibido", Icon: ClipboardCheck },
  { key: "PREPARANDO", label: "Preparando", Icon: Package },
  { key: "EN_CAMINO", label: "En camino", Icon: Truck },
  { key: "ENTREGADO", label: "Entregado", Icon: CheckCircle2 },
];

function getStatusIndex(status) {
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
}

function getStatusLabel(status) {
  switch (status?.toUpperCase()) {
    case "RECIBIDO":
    case "PENDIENTE_PAGO":
      return "Recibido";
    case "PREPARANDO":
    case "PREPARADO":
    case "PENDIENTE":
      return "Preparando";
    case "EN_CAMINO":
    case "EN_RUTA":
    case "EN RUTA":
      return "En camino";
    case "ENTREGADO":
      return "Entregado";
    case "CANCELADO":
      return "Cancelado";
    default:
      return (status || "Recibido").replace("_", " ");
  }
}

function formatEventDate(value) {
  if (!value) return "";
  return `${value.slice(0, 10)} · ${value.slice(11, 16)}`;
}

function OrderCard({ order, onOpenReceipt }) {
  const [expanded, setExpanded] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const isCancelled = order.status?.toUpperCase() === "CANCELADO";
  const statusIdx = getStatusIndex(order.status);
  const events = order.events || [];
  const latestEvent = events.length > 0 ? events[events.length - 1] : null;
  const items = order.items || [];
  const totalUnits = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const progressPct = (statusIdx / (ORDER_STEPS.length - 1)) * 100;

  const badgeTone = isCancelled
    ? "cancelled"
    : statusIdx === 3
    ? "delivered"
    : "active";

  return (
    <article className="order-card">
      <header className="order-card-head">
        <div>
          <div className="order-title-row">
            <h2>Pedido #{order.id}</h2>
            {order.receiptCode && (
              <span className="order-receipt-chip">{order.receiptCode}</span>
            )}
          </div>
          <p className="order-meta">
            {order.saleDate?.slice(0, 10)}
            {totalUnits > 0 ? ` · ${totalUnits} ${totalUnits === 1 ? "producto" : "productos"}` : ""}
          </p>
        </div>
        <div className="order-head-right">
          <span className={`order-status-pill ${badgeTone}`}>
            {getStatusLabel(order.status)}
          </span>
          <strong className="order-total">{money(order.totalAmount)}</strong>
        </div>
      </header>

      {isCancelled ? (
        <div className="order-cancelled-banner">
          <XCircle size={18} />
          <span>Este pedido fue cancelado.</span>
        </div>
      ) : (
        <div className="order-stepper" aria-label="Progreso del pedido">
          <div className="order-stepper-track">
            <div className="order-stepper-fill" style={{ width: `${progressPct}%` }} />
          </div>
          {ORDER_STEPS.map(({ key, label, Icon }, idx) => {
            const isCompleted = idx < statusIdx || statusIdx === 3;
            const isCurrent = idx === statusIdx && statusIdx < 3;
            const stepState = isCompleted ? "done" : isCurrent ? "current" : "pending";
            return (
              <div key={key} className={`order-step ${stepState}`}>
                <span className="order-step-node">
                  {isCompleted ? <Check size={16} strokeWidth={2.6} /> : <Icon size={16} />}
                </span>
                <span className="order-step-label">{label}</span>
              </div>
            );
          })}
        </div>
      )}

      {(order.shippingAddress || latestEvent) && (
        <div className="order-summary-strip">
          {order.shippingAddress && (
            <div className="order-address-line">
              <MapPin size={15} />
              <span>
                {order.shippingAddress}
                {order.shippingCity ? `, ${order.shippingCity}` : ""}
              </span>
            </div>
          )}
          {latestEvent && (
            <div className="order-latest-event">
              <span className="order-dot active" />
              <span>
                <strong>{getStatusLabel(latestEvent.status)}:</strong> {latestEvent.message}
              </span>
              <time>{formatEventDate(latestEvent.createdAt)}</time>
            </div>
          )}
        </div>
      )}

      <div className="order-card-footer">
        <div className="order-card-actions">
          {(events.length > 0 || items.length > 0) ? (
            <button
              type="button"
              className="order-toggle-btn"
              onClick={() => setExpanded((prev) => !prev)}
            >
              <span>{expanded ? "Ocultar detalle" : "Ver detalle y seguimiento"}</span>
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          ) : (
            <span />
          )}

          <div className="order-receipt-actions">
            <button
              type="button"
              className="order-receipt-btn"
              onClick={() => onOpenReceipt(order)}
            >
              <FileText size={15} />
              <span>Ver boleta</span>
            </button>
            <button
              type="button"
              className="order-download-btn"
              disabled={downloadingPdf}
              onClick={async () => {
                setDownloadingPdf(true);
                try {
                  await downloadOrderReceiptPdf(order);
                } finally {
                  setDownloadingPdf(false);
                }
              }}
            >
              <Download size={15} />
              <span>{downloadingPdf ? "Descargando..." : "Descargar PDF"}</span>
            </button>
          </div>
        </div>

        {expanded && (
          <div className="order-details-drawer">
            {items.length > 0 && (
              <div className="order-detail-block">
                <h3>Productos</h3>
                <ul className="order-items-list">
                  {items.map((item, idx) => (
                    <li key={item.productId || idx}>
                      <span>
                        {item.quantity} × {item.productName}
                        {Array.isArray(item.serialNumbers) && item.serialNumbers.length > 0 ? (
                          <small
                            style={{
                              display: "block",
                              color: "#1d4ed8",
                              fontSize: "0.78rem",
                              marginTop: "2px",
                              fontWeight: 700,
                              fontFamily: "monospace",
                            }}
                          >
                            S/N: {item.serialNumbers.join(", ")}
                          </small>
                        ) : item.requiresSerial ? (
                          <small
                            style={{
                              display: "block",
                              color: "#64748b",
                              fontSize: "0.75rem",
                              marginTop: "2px",
                              fontStyle: "italic",
                            }}
                          >
                            {["RECIBIDO", "PENDIENTE", "PENDIENTE_PAGO"].includes(order.status?.toUpperCase())
                              ? "S/N: Pendiente de asignación en almacén"
                              : "S/N: Sin serie registrada en despacho"}
                          </small>
                        ) : null}
                      </span>
                      <strong>{money(item.amount)}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="order-detail-block">
              <h3>Historial de envío</h3>
              {events.length > 0 ? (
                <ol className="order-timeline">
                  {events.map((event, index) => {
                    const isLast = index === events.length - 1;
                    return (
                      <li key={index} className={isLast ? "latest" : ""}>
                        <span className="timeline-marker" />
                        <div className="timeline-content">
                          <div className="timeline-top">
                            <strong>{getStatusLabel(event.status)}</strong>
                            <time>{formatEventDate(event.createdAt)}</time>
                          </div>
                          <p>{event.message}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <small style={{ color: "#64748b" }}>Sin eventos registrados.</small>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export function Orders({ orders }) {
  const [receiptOrder, setReceiptOrder] = useState(null);

  if (!orders.length) {
    return (
      <EmptyState
        title="Aún no tienes pedidos"
        text="Cuando completes una compra, podrás seguir el avance desde aquí."
      />
    );
  }
  return (
    <>
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} onOpenReceipt={setReceiptOrder} />
      ))}
      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </>
  );
}
