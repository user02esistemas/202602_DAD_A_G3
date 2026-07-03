import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import api from "../api";
import { Header } from "../components/Header";
import { Stepper } from "../components/Stepper";
import { CartPage } from "./CartPage";
import { CheckoutShell } from "../components/CheckoutShell";
import { PaymentOptions } from "../components/PaymentOptions";

const LOCATION_KEY = "perunec_delivery_location";

export function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const [step, setStep] = useState(1);
  const [payment, setPayment] = useState("yape");
  const [shippingAddress, setShippingAddress] = useState("");
  const [order, setOrder] = useState(null);

  // States for Credit Card
  const [cardDetails, setCardDetails] = useState({ cardNumber: "", expiry: "", cvv: "", cardholder: "" });
  const [saveCard, setSaveCard] = useState(true);
  const [useSavedCard, setUseSavedCard] = useState(true);

  const delivery = sessionStorage.getItem(LOCATION_KEY) || "Chiclayo";
  let shipping = 0;
  if (delivery === "Chiclayo") shipping = 10;
  else if (delivery === "Lima") shipping = 15;
  else shipping = 20;

  const navigate = useNavigate();

  if (!user) return <Navigate to="/login?next=/checkout&alert=checkout" />;

  const handlePaymentSubmit = () => {
    if (payment === "tarjeta") {
      const saved = localStorage.getItem(`perunec_user_card_${user.id}`);
      if (useSavedCard && saved) {
        setStep(3);
      } else {
        if (!cardDetails.cardNumber.trim() || !cardDetails.expiry.trim() || !cardDetails.cvv.trim() || !cardDetails.cardholder.trim()) {
          alert("Por favor, completa todos los datos de tu tarjeta de crédito.");
          return;
        }
        if (cardDetails.cardNumber.replace(/\s/g, "").length < 16) {
          alert("El número de tarjeta debe tener 16 dígitos.");
          return;
        }
        if (cardDetails.expiry.length < 5) {
          alert("La fecha de vencimiento debe estar en formato MM/AA.");
          return;
        }
        if (cardDetails.cvv.length < 3) {
          alert("El CVV debe tener al menos 3 dígitos.");
          return;
        }
        setStep(3);
      }
    } else {
      setStep(3);
    }
  };

  const submitOrder = async () => {
    try {
      const { data } = await api.post("/pedidos/checkout", {
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        paymentMethod: payment,
        shippingCity: delivery,
        shippingAddress,
      });

      // Save card details to profile automatically if a new card was filled in
      if (payment === "tarjeta" && (!useSavedCard || !localStorage.getItem(`perunec_user_card_${user.id}`))) {
        localStorage.setItem(`perunec_user_card_${user.id}`, JSON.stringify(cardDetails));
      }

      setOrder(data);
      await clear();
      setStep(4);
    } catch (e) {
      alert("Error al procesar la compra. Valida stock e intenta de nuevo.");
    }
  };

  return (
    <>
      <Header checkout />
      <main className="checkout">
        <Stepper step={step} />
        {step === 1 && <CartPage embedded onContinue={() => setStep(2)} />}
        {step === 2 && (
          <CheckoutShell subtotal={subtotal} shipping={shipping}>
            <h1>Método de Pago</h1>
            <PaymentOptions 
              payment={payment} 
              setPayment={setPayment} 
              cardDetails={cardDetails}
              setCardDetails={setCardDetails}
              saveCard={saveCard}
              setSaveCard={setSaveCard}
              useSavedCard={useSavedCard}
              setUseSavedCard={setUseSavedCard}
            />
            <button className="primary wide" style={{ marginTop: "20px" }} onClick={handlePaymentSubmit}>Finalizar compra</button>
          </CheckoutShell>
        )}
        {step === 3 && (
          <CheckoutShell subtotal={subtotal} shipping={shipping}>
            <h1>Confirmación</h1>
            <input placeholder="Calle y número de casa" value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} required />
            <input value={delivery} disabled style={{ background: "#f1f3f7", fontWeight: "bold" }} />
            <p style={{ margin: "14px 0" }}>Pago seleccionado: <strong style={{ color: "#e31a22" }}>{payment.toUpperCase()}</strong></p>
            {payment === "tarjeta" && (
              <div style={{ background: "#f1f5f9", padding: "10px", borderRadius: "8px", marginBottom: "14px", fontSize: "14px" }}>
                Tarjeta: <strong>•••• •••• •••• {useSavedCard ? JSON.parse(localStorage.getItem(`perunec_user_card_${user.id}`))?.cardNumber?.slice(-4) : cardDetails.cardNumber.slice(-4)}</strong>
              </div>
            )}
            <div style={{ borderTop: "1px solid #e1e6ef", padding: "10px 0" }}>
              <strong>Hardware a adquirir:</strong>
              {items.map((item) => <p key={item.productId} style={{ margin: "6px 0", fontSize: "14px" }}>{item.quantity} x {item.product.name}</p>)}
            </div>
            <button className="primary wide" disabled={!shippingAddress.trim()} onClick={submitOrder}>Confirmar y Pagar</button>
          </CheckoutShell>
        )}
        {step === 4 && (
          <section className="success">
            <div className="success-icon"><Check /></div>
            <h1>¡Tu compra fue exitosa, {user.firstName}!</h1>
            <p>Número de Pedido: <strong>#{order?.id}</strong></p>
            <p>Entrega estimada: <strong>{order?.estimatedDelivery?.slice(0, 10)}</strong></p>
            <button className="primary" onClick={() => navigate("/mi-cuenta/pedidos")}>Ver mis pedidos</button>
            <button onClick={() => navigate("/")} style={{ border: "1px solid #d8dee8", borderRadius: "8px", padding: "10px 18px", marginTop: "10px" }}>Seguir comprando</button>
          </section>
        )}
      </main>
    </>
  );
}
