import React from "react";
import { CreditCard } from "lucide-react";

export function PaymentOptions({ payment, setPayment }) {
  const options = [
    ["yape", "Yape", "Pago móvil mediante código de aprobación o QR"],
    ["plin", "Plin", "Pago móvil mediante QR o número celular"],
    ["tarjeta", "Visa / Mastercard / Amex / Diners", "Pago con Tarjeta de crédito o débito"],
    ["banco", "PagoEfectivo / Transferencia", "Banca por internet o código CIP"],
  ];

  return (
    <div className="payment-options">
      {options.map(([id, title, text]) => (
        <button type="button" key={id} className={payment === id ? "selected" : ""} onClick={() => setPayment(id)}>
          <CreditCard size={18} />
          <div style={{ marginLeft: "10px", textAlign: "left" }}>
            <strong>{title}</strong>
            <span style={{ display: "block", fontSize: "12px", color: "#64748b" }}>{text}</span>
          </div>
        </button>
      ))}
      <div className="payment-form" style={{ marginTop: "16px" }}>
        {payment === "yape" && (
          <div>
            <p style={{ margin: "0 0 10px 0", fontSize: "14px" }}>Código QR de Yape:</p>
            <div className="qr" style={{ background: "#7a1fa2", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
              <span style={{ fontSize: "20px", fontWeight: "bold" }}>QR YAPE</span>
            </div>
            <input placeholder="Celular registrado en Yape" style={{ marginTop: "14px" }} required />
            <input placeholder="Código de aprobación (6 dígitos)" required />
          </div>
        )}
        {payment === "plin" && (
          <div>
            <p style={{ margin: "0 0 10px 0", fontSize: "14px" }}>Código QR de Plin:</p>
            <div className="qr" style={{ background: "#00b4d8", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
              <span style={{ fontSize: "20px", fontWeight: "bold" }}>QR PLIN</span>
            </div>
            <input placeholder="Número celular Plin o Código de Operación" style={{ marginTop: "14px" }} required />
          </div>
        )}
        {payment === "tarjeta" && (
          <div>
            <input placeholder="Número de tarjeta" required />
            <div style={{ display: "flex", gap: "10px" }}>
              <input placeholder="MM/AA" required />
              <input placeholder="CVV (3 dígitos)" required />
            </div>
            <input placeholder="Nombre del titular" required />
          </div>
        )}
        {payment === "banco" && (
          <div>
            <p style={{ fontSize: "14px", margin: "0 0 10px 0" }}>Transferencia o PagoEfectivo:</p>
            <div style={{ background: "#fef08a", color: "#854d0e", padding: "14px", borderRadius: "8px", fontSize: "14px" }}>
              Se generará tu código de pago CIP. Págalo en tu banca móvil ingresando a Pago de Servicios &gt; PagoEfectivo.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
