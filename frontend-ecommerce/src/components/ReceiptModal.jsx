import React, { useState } from "react";
import { Check, Copy, Download, FileText, Printer, X } from "lucide-react";
import api from "../api";
import { money } from "../utils/format";

export async function downloadOrderReceiptPdf(order) {
  const response = await api.get(`/pedidos/${order.id}/boleta`, {
    responseType: "blob",
  });
  const code = (order.receiptCode || String(order.id)).replace(/[^A-Za-z0-9_-]/g, "");
  const blobUrl = window.URL.createObjectURL(
    new Blob([response.data], { type: "application/pdf" })
  );
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = `Boleta_${code}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1500);
}

export function ReceiptModal({ order, onClose }) {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  if (!order) return null;

  const isFactura = order.documentType?.toUpperCase() === "FACTURA";
  const docTitle = isFactura ? "FACTURA ELECTRÓNICA" : "BOLETA DE VENTA ELECTRÓNICA";
  const series = `${isFactura ? "F001" : "B001"}-${String(order.id || 0).padStart(8, "0")}`;
  const verifyCode = order.receiptCode || `ORD-${order.id}`;
  const total = Number(order.totalAmount || 0);
  const shipping = Number(order.shippingCost || 0);
  const opGravada = total / 1.18;
  const igv = total - opGravada;
  const items = order.items || [];

  const handleDownload = async () => {
    setDownloading(true);
    setError("");
    try {
      await downloadOrderReceiptPdf(order);
    } catch (err) {
      setError(err.response?.data?.message || "No se pudo descargar la boleta PDF.");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(verifyCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts.
    }
  };

  const handlePrint = () => {
    const receiptEl = document.getElementById("ecommerce-printable-receipt");
    if (!receiptEl) return;
    const printWin = window.open("", "_blank", "width=760,height=900");
    if (!printWin) {
      window.print();
      return;
    }
    printWin.document.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8" />
          <title>Comprobante ${series} - PeruNec</title>
          <style>
            * { box-sizing: border-box; font-family: 'Segoe UI', Roboto, Arial, sans-serif; }
            body { margin: 24px; color: #0f172a; }
            .receipt-sheet { max-width: 640px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; }
            .receipt-head { background: #0f172a; color: #fff; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
            .receipt-head-badge { background: #fff; color: #0f172a; padding: 10px 14px; border-radius: 8px; text-align: right; }
            .receipt-verify-banner { background: #f1f5f9; padding: 12px 24px; border-bottom: 1px dashed #cbd5e1; display: flex; justify-content: space-between; align-items: center; }
            .receipt-body { padding: 20px 24px; }
            .receipt-meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; font-size: 13px; margin-bottom: 18px; }
            .receipt-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px; }
            .receipt-table th { text-align: left; font-size: 11px; text-transform: uppercase; color: #64748b; border-bottom: 2px solid #e2e8f0; padding: 8px 6px; }
            .receipt-table td { padding: 10px 6px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
            .receipt-totals { display: grid; gap: 6px; max-width: 260px; margin-left: auto; font-size: 13px; }
            .receipt-total-row { display: flex; justify-content: space-between; }
            .receipt-total-final { border-top: 2px solid #0f172a; padding-top: 8px; margin-top: 4px; font-weight: 900; font-size: 15px; }
            .receipt-copy-btn { display: none; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>${receiptEl.outerHTML}</body>
      </html>
    `);
    printWin.document.close();
    printWin.onload = () => {
      printWin.focus();
      printWin.print();
      printWin.onafterprint = () => printWin.close();
    };
  };

  return (
    <div className="receipt-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="receipt-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="receipt-modal-topbar">
          <div className="receipt-modal-title">
            <FileText size={18} />
            <span>Comprobante Electrónico · Pedido #{order.id}</span>
          </div>
          <button type="button" className="receipt-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <div className="receipt-modal-scroll">
          <div id="ecommerce-printable-receipt" className="receipt-sheet">
            <div className="receipt-head">
              <div>
                <div className="receipt-brand">
                  PERUNEC <span>SAC</span>
                </div>
                <p>Sistemas y Negocios Electrónicos</p>
                <p>RUC: 20123456789 · Chiclayo, Lambayeque - Perú</p>
              </div>
              <div className="receipt-head-badge">
                <small>{docTitle}</small>
                <strong>{series}</strong>
              </div>
            </div>

            <div className="receipt-verify-banner">
              <div>
                <small>Código de verificación / reclamo</small>
                <strong>{verifyCode}</strong>
              </div>
              <button type="button" className="receipt-copy-btn" onClick={handleCopyCode}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? "Copiado" : "Copiar"}</span>
              </button>
            </div>

            <div className="receipt-body">
              <div className="receipt-meta-grid">
                <div>
                  <span>Cliente</span>
                  <strong>{order.clientName || "Cliente PeruNec"}</strong>
                </div>
                <div>
                  <span>Fecha de emisión</span>
                  <strong>{order.saleDate ? `${order.saleDate.slice(0, 10)} ${order.saleDate.slice(11, 16)}` : "-"}</strong>
                </div>
                <div>
                  <span>DNI / Documento</span>
                  <strong>{order.clientDocument || "-"}</strong>
                </div>
                <div>
                  <span>Método de pago</span>
                  <strong>
                    {(order.paymentMethod || "Por definir").toUpperCase()}
                    {order.demoCardLastFour ? ` (•••• ${order.demoCardLastFour})` : ""}
                  </strong>
                </div>
                <div className="receipt-meta-span">
                  <span>Dirección de entrega</span>
                  <strong>
                    {order.shippingAddress || "-"}
                    {order.shippingCity ? `, ${order.shippingCity}` : ""}
                  </strong>
                </div>
              </div>

              <table className="receipt-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th style={{ textAlign: "center" }}>Cant.</th>
                    <th style={{ textAlign: "right" }}>Unit.</th>
                    <th style={{ textAlign: "right" }}>Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={item.productId || idx}>
                      <td>
                        <div className="receipt-item-name">{item.productName}</div>
                        {item.sku && <div className="receipt-item-meta">SKU: {item.sku}</div>}
                        {Array.isArray(item.serialNumbers) && item.serialNumbers.length > 0 ? (
                          <div className="receipt-item-serial">S/N: {item.serialNumbers.join(", ")}</div>
                        ) : item.requiresSerial ? (
                          <div className="receipt-item-meta" style={{ fontStyle: "italic" }}>
                            {["RECIBIDO", "PENDIENTE", "PENDIENTE_PAGO"].includes(order.status?.toUpperCase())
                              ? "S/N: Pendiente de asignación en almacén"
                              : "S/N: Sin serie registrada en despacho"}
                          </div>
                        ) : null}
                      </td>
                      <td style={{ textAlign: "center" }}>{item.quantity}</td>
                      <td style={{ textAlign: "right" }}>{money(item.unitPrice)}</td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>{money(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="receipt-totals">
                {shipping > 0 && (
                  <div className="receipt-total-row">
                    <span>Costo de envío</span>
                    <span>{money(shipping)}</span>
                  </div>
                )}
                <div className="receipt-total-row">
                  <span>Op. Gravada</span>
                  <span>{money(opGravada)}</span>
                </div>
                <div className="receipt-total-row">
                  <span>IGV (18%)</span>
                  <span>{money(igv)}</span>
                </div>
                <div className="receipt-total-row receipt-total-final">
                  <span>IMPORTE TOTAL</span>
                  <span>{money(total)}</span>
                </div>
              </div>

              <p className="receipt-footnote">
                Presenta el código <strong>{verifyCode}</strong> o el <strong>S/N</strong> de tu equipo en tienda si necesitas atención de garantía o reclamo.
              </p>
            </div>
          </div>

          {error && <p className="receipt-error">{error}</p>}
        </div>

        <div className="receipt-modal-actions">
          <button type="button" className="primary receipt-action-primary" onClick={handleDownload} disabled={downloading}>
            <Download size={16} />
            <span>{downloading ? "Descargando PDF..." : "Descargar Boleta (PDF)"}</span>
          </button>
          <button type="button" className="btn-secondary receipt-action-secondary" onClick={handlePrint}>
            <Printer size={16} />
            <span>Imprimir</span>
          </button>
        </div>
      </div>
    </div>
  );
}
