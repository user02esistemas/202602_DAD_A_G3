import React, { useState, useEffect } from "react";
import { CreditCard } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function FakeQR({ type }) {
  const isYape = type === "yape";
  const color = isYape ? "#7a1fa2" : "#00b4d8";
  return (
    <div style={{ position: "relative", width: "160px", height: "160px", padding: "10px", background: "#fff", border: `3px solid ${color}`, borderRadius: "12px", overflow: "hidden", display: "flex", justifyContent: "center", alignItems: "center", boxShadow: "0 8px 16px rgba(0,0,0,0.1)", margin: "0 auto 12px" }}>
      {/* Scanner laser effect */}
      <div style={{
        position: "absolute",
        left: 0,
        right: 0,
        height: "2px",
        background: "rgba(227, 26, 34, 0.8)",
        boxShadow: "0 0 8px #e31a22",
        animation: "scan 2s linear infinite"
      }} />
      <svg width="100%" height="100%" viewBox="0 0 100 100" style={{ shapeRendering: "crispEdges" }}>
        {/* Outer corners */}
        <path d="M0,0 h30 v10 h-20 v20 h-10 z" fill={color} />
        <path d="M10,10 h10 v10 h-10 z" fill="#111" />
        
        <path d="M70,0 h30 v30 h-10 v-20 h-20 z" fill={color} />
        <path d="M80,10 h10 v10 h-10 z" fill="#111" />
        
        <path d="M0,70 h10 v20 h20 v10 h-30 z" fill={color} />
        <path d="M10,80 h10 v10 h-10 z" fill="#111" />
        
        {/* Fake QR code dot pattern */}
        <path d="M35,15 h10 v10 h-10 z M55,20 h5 v5 h-5 z M45,35 h15 v5 h-15 z M25,45 h10 v5 h-10 z M65,45 h10 v15 h-10 z M15,55 h10 v5 h-10 z M45,55 h15 v5 h-15 z M35,65 h10 v15 h-10 z M55,75 h20 v10 h-20 z M75,25 h10 v15 h-10 z" fill="#111" />
        <path d="M45,45 h5 v5 h-5 z M55,55 h5 v5 h-5 z M35,35 h5 v5 h-5 z M65,35 h5 v5 h-5 z" fill={color} />
      </svg>
      {/* Scan overlay text */}
      <span style={{ position: "absolute", bottom: "4px", fontSize: "9px", fontWeight: "bold", color: color, textTransform: "uppercase", background: "#fff", padding: "2px 6px", borderRadius: "4px" }}>
        Escanear {type.toUpperCase()}
      </span>
    </div>
  );
}

export function PaymentOptions({ 
  payment, 
  setPayment, 
  cardDetails, 
  setCardDetails, 
  saveCard, 
  setSaveCard, 
  useSavedCard, 
  setUseSavedCard 
}) {
  const { user } = useAuth();
  const [savedCardData, setSavedCardData] = useState(null);
  const [expiryMonth, setExpiryMonth] = useState("");
  const [expiryYear, setExpiryYear] = useState("");

  useEffect(() => {
    if (user) {
      const saved = localStorage.getItem(`perunec_user_card_${user.id}`);
      if (saved) {
        try {
          setSavedCardData(JSON.parse(saved));
        } catch (e) {
          console.error(e);
        }
      } else {
        setSavedCardData(null);
      }
    }
  }, [user]);

  useEffect(() => {
    if (expiryMonth && expiryYear) {
      setCardDetails(prev => ({ ...prev, expiry: `${expiryMonth}/${expiryYear}` }));
    } else {
      setCardDetails(prev => ({ ...prev, expiry: "" }));
    }
  }, [expiryMonth, expiryYear]);

  const options = [
    ["yape", "Yape", "Pago móvil mediante código de aprobación o QR"],
    ["plin", "Plin", "Pago móvil mediante QR o número celular"],
    ["tarjeta", "Visa / Mastercard / Amex / Diners", "Pago con Tarjeta de crédito o débito"],
    ["banco", "PagoEfectivo / Transferencia", "Banca por internet o código CIP"],
  ];

  const handleCardNumberChange = (e) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 16);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, "$1 ");
    setCardDetails(prev => ({ ...prev, cardNumber: formatted }));
  };

  const handleCvvChange = (e) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 4);
    setCardDetails(prev => ({ ...prev, cvv: raw }));
  };

  const handleHolderChange = (e) => {
    setCardDetails(prev => ({ ...prev, cardholder: e.target.value }));
  };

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
            <p style={{ margin: "0 0 10px 0", fontSize: "14px", textAlign: "center" }}>Código QR de Yape:</p>
            <FakeQR type="yape" />
            <input placeholder="Celular registrado en Yape" style={{ marginTop: "14px" }} required />
            <input placeholder="Código de aprobación (6 dígitos)" required />
          </div>
        )}
        {payment === "plin" && (
          <div>
            <p style={{ margin: "0 0 10px 0", fontSize: "14px", textAlign: "center" }}>Código QR de Plin:</p>
            <FakeQR type="plin" />
            <input placeholder="Número celular Plin o Código de Operación" style={{ marginTop: "14px" }} required />
          </div>
        )}
        {payment === "tarjeta" && (
          <div>
            {savedCardData && useSavedCard ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div className="payment-card-visual">
                  <div className="payment-card-brand">
                    {savedCardData.cardNumber.startsWith("4") ? "VISA" : savedCardData.cardNumber.startsWith("5") ? "MASTERCARD" : "TARJETA"}
                  </div>
                  <div className="payment-card-chip" />
                  <div className="payment-card-number">
                    •••• •••• •••• {savedCardData.cardNumber.slice(-4)}
                  </div>
                  <div className="payment-card-footer">
                    <div className="payment-card-holder">{savedCardData.cardholder}</div>
                    <div className="payment-card-expiry">{savedCardData.expiry}</div>
                  </div>
                </div>
                <button 
                  type="button" 
                  className="btn-secondary" 
                  style={{ width: "100%", marginBottom: "14px" }}
                  onClick={() => setUseSavedCard(false)}
                >
                  Usar otra tarjeta
                </button>
              </div>
            ) : (
              <div>
                {savedCardData && (
                  <button 
                    type="button" 
                    className="btn-secondary" 
                    style={{ width: "100%", marginBottom: "14px" }}
                    onClick={() => setUseSavedCard(true)}
                  >
                    Usar tarjeta guardada (•••• {savedCardData.cardNumber.slice(-4)})
                  </button>
                )}
                <input 
                  placeholder="Número de tarjeta (16 dígitos)" 
                  value={cardDetails.cardNumber}
                  onChange={handleCardNumberChange}
                  maxLength="19"
                  required 
                />
                 <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <select 
                    value={expiryMonth} 
                    onChange={(e) => setExpiryMonth(e.target.value)}
                    style={{ flex: 1, height: "46px", margin: "8px 0", border: "1px solid #d8dee8", borderRadius: "8px", padding: "0 10px", background: "#fff" }}
                    required
                  >
                    <option value="">Mes</option>
                    {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <select 
                    value={expiryYear} 
                    onChange={(e) => setExpiryYear(e.target.value)}
                    style={{ flex: 1, height: "46px", margin: "8px 0", border: "1px solid #d8dee8", borderRadius: "8px", padding: "0 10px", background: "#fff" }}
                    required
                  >
                    <option value="">Año</option>
                    {Array.from({ length: 15 }, (_, i) => String(26 + i)).map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  <input 
                    placeholder="CVV (3 dígitos)" 
                    value={cardDetails.cvv}
                    onChange={handleCvvChange}
                    maxLength="4"
                    type="password"
                    style={{ flex: 1, margin: "8px 0" }}
                    required 
                  />
                </div>
                <input 
                  placeholder="Nombre del titular" 
                  value={cardDetails.cardholder}
                  onChange={handleHolderChange}
                  required 
                />
                <p style={{ fontSize: "12px", color: "#64748b", marginTop: "12px" }}>
                  * Esta tarjeta se guardará automáticamente en tu perfil para futuras compras.
                </p>
              </div>
            )}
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
