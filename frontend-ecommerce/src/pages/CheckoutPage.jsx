import React, { useState, useEffect, useRef } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Check, Download, FileText, MapPin } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import api from "../api";
import { Header } from "../components/Header";
import { Stepper } from "../components/Stepper";
import { CartPage } from "./CartPage";
import { CheckoutShell } from "../components/CheckoutShell";
import { PaymentOptions } from "../components/PaymentOptions";
import { ReceiptModal, downloadOrderReceiptPdf } from "../components/ReceiptModal";
import {
  defaultCoordsFor,
  initLeafletIcons,
  reverseAddressCoords,
  searchAddressCoords,
} from "../utils/geocoding";

const LOCATION_KEY = "perunec_delivery_location";
const COORDS_KEY = "perunec_delivery_coords";

function readStoredPoint() {
  try {
    const raw = sessionStorage.getItem(COORDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Number.isFinite(parsed?.lat) && Number.isFinite(parsed?.lng)) {
      return { shippingLatitude: parsed.lat, shippingLongitude: parsed.lng };
    }
  } catch {
    return null;
  }
  return null;
}

export function CheckoutPage() {
  const { user, updateUser } = useAuth();
  const { items, subtotal, productShippingTotal, clear } = useCart();
  const [step, setStep] = useState(1);
  const [payment, setPayment] = useState("yape");
  const [shippingAddress, setShippingAddress] = useState(() => sessionStorage.getItem("perunec_exact_address") || "");
  const [order, setOrder] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [searchingMap, setSearchingMap] = useState(false);

  // States for Contact validation during checkout
  const [extraPhone, setExtraPhone] = useState(user?.phone || "");
  const [extraDni, setExtraDni] = useState(user?.dni || "");
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [extraError, setExtraError] = useState("");

  useEffect(() => {
    if (user) {
      setExtraPhone(user.phone || "");
      setExtraDni(user.dni || "");
    }
  }, [user]);

  const handleSaveContactInfo = async (e) => {
    e.preventDefault();
    setExtraError("");

    if (!/^9\d{8}$/.test(extraPhone)) {
      setExtraError("El celular debe tener 9 dígitos y empezar con 9.");
      return;
    }
    if (!/^\d{8}$/.test(extraDni)) {
      setExtraError("El DNI debe tener exactamente 8 dígitos.");
      return;
    }

    setUpdatingProfile(true);
    try {
      // roleId client is 4
      await api.put(`/users/${user.id}`, {
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: extraPhone,
        dni: extraDni,
        roleId: 4
      });

      // Update global context state
      updateUser({
        phone: extraPhone,
        dni: extraDni
      });
    } catch (err) {
      setExtraError(err.response?.data?.message || "No se pudo actualizar tu información de contacto.");
    } finally {
      setUpdatingProfile(false);
    }
  };

  // States for Credit Card
  const [cardDetails, setCardDetails] = useState({ cardNumber: "", expiry: "", cvv: "", cardholder: "" });
  const [savedCard, setSavedCard] = useState(null);
  const [saveCard, setSaveCard] = useState(false);
  const [useSavedCard, setUseSavedCard] = useState(true);

  const [delivery, setDelivery] = useState(() => sessionStorage.getItem(LOCATION_KEY) || "Chiclayo");
  // Use product-level shipping costs. productShippingTotal = sum of shippingCost for items without freeShipping.
  const shipping = productShippingTotal ?? 0;

  const navigate = useNavigate();
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [shippingPoint, setShippingPoint] = useState(() => readStoredPoint());

  useEffect(() => {
    if (!user) return;
    localStorage.removeItem(`perunec_user_card_${user.id}`);
    api.get("/mi-cuenta")
      .then(({ data }) => {
        setSavedCard(data?.card || null);
        if (!sessionStorage.getItem(LOCATION_KEY) && data?.shippingCity) {
          setDelivery(data.shippingCity);
        }
        if (!sessionStorage.getItem("perunec_exact_address") && data?.shippingAddress) {
          setShippingAddress(data.shippingAddress);
        }
      })
      .catch(() => {
        setSavedCard(null);
      });
  }, [user]);

  const setPointAndStore = (lat, lng) => {
    setShippingPoint({ shippingLatitude: lat, shippingLongitude: lng });
    sessionStorage.setItem(COORDS_KEY, JSON.stringify({ lat, lng }));
  };

  const confirmMapPoint = () => {
    const point = markerRef.current?.getLatLng();
    if (point) setPointAndStore(point.lat, point.lng);
  };

  // Initialize Map when reaching step 3 (Confirmación)
  useEffect(() => {
    if (step !== 3) return;

    const initMap = () => {
      if (!window.L) return;
      initLeafletIcons();

      const defaultCoords = defaultCoordsFor(delivery);
      const initialPoint = readStoredPoint();
      const startCoords = initialPoint
        ? [initialPoint.shippingLatitude, initialPoint.shippingLongitude]
        : defaultCoords;

      const mapContainer = document.getElementById("checkout-map");
      if (!mapContainer) return;

      if (mapRef.current) {
        mapRef.current.remove();
      }

      const map = window.L.map("checkout-map");
      mapRef.current = map;

      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const marker = window.L.marker(startCoords, { draggable: true }).addTo(map);
      markerRef.current = marker;

      const updateAddressFromCoords = async (lat, lng) => {
        setPointAndStore(lat, lng);
        try {
          const data = await reverseAddressCoords(lat, lng);
          if (data?.address) {
            setShippingAddress(data.address);
          }
        } catch (err) {
          console.error("Geocoding failed", err);
        }
      };

      const checkAddressCoords = async () => {
        if (initialPoint) {
          map.setView(startCoords, 17);
          marker.setLatLng(startCoords);
          setShippingPoint(initialPoint);
          return;
        }
        if (shippingAddress.trim()) {
          try {
            const data = await searchAddressCoords(shippingAddress, delivery);
            if (data.length > 0) {
              const coords = [data[0].latitude, data[0].longitude];
              map.setView(coords, 17);
              marker.setLatLng(coords);
              setPointAndStore(coords[0], coords[1]);
              return;
            }
          } catch (e) {
            console.error("Geocoding prefilled address failed", e);
          }
        }
        map.setView(defaultCoords, 15);
        marker.setLatLng(defaultCoords);
      };

      checkAddressCoords();

      marker.on("dragend", (e) => {
        const { lat, lng } = e.target.getLatLng();
        updateAddressFromCoords(lat, lng);
      });

      map.on("click", (e) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        updateAddressFromCoords(lat, lng);
      });
    };

    const timer = setTimeout(initMap, 150);

    return () => {
      clearTimeout(timer);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
    };
  }, [step, delivery]);

  // Handle Geocoding Search based on user address input
  const handleLocateOnMap = async () => {
    if (!shippingAddress.trim()) {
      alert("Por favor, escribe primero la dirección de tu casa.");
      return;
    }
    setSearchingMap(true);
    try {
      const data = await searchAddressCoords(shippingAddress, delivery);
      if (data.length > 0) {
        const newCoords = [data[0].latitude, data[0].longitude];
        if (mapRef.current) {
          mapRef.current.setView(newCoords, 17);
        }
        if (markerRef.current) {
          markerRef.current.setLatLng(newCoords);
        }
        setPointAndStore(newCoords[0], newCoords[1]);
      } else {
        alert(`No pudimos ubicar "${shippingAddress}" en ${delivery}. Por favor, selecciona el punto manualmente haciendo clic en el mapa.`);
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Ocurrió un error al buscar la dirección en el mapa.");
    } finally {
      setSearchingMap(false);
    }
  };

  if (!user) return <Navigate to="/login?next=/checkout&alert=checkout" />;

  const handlePaymentSubmit = () => {
    if (payment === "tarjeta") {
      if (useSavedCard && savedCard) {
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
      let paymentExtra = {};
      if (payment === "tarjeta") {
        if (useSavedCard && savedCard) {
          paymentExtra = { useSavedCard: true };
        } else {
          const digits = cardDetails.cardNumber.replace(/\D/g, "");
          const lastFour = digits.slice(-4);
          if (saveCard) {
            const [m, y] = cardDetails.expiry.split("/");
            const { data: updatedProfile } = await api.put("/mi-cuenta/tarjeta-demo", {
              holder: cardDetails.cardholder.trim(),
              lastFour,
              expiryMonth: Number(m),
              expiryYear: 2000 + Number(y),
            });
            setSavedCard(updatedProfile?.card || null);
          }
          paymentExtra = { useSavedCard: false, demoCardLastFour: lastFour };
        }
      }

      const { data } = await api.post("/pedidos/checkout", {
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        paymentMethod: payment,
        shippingCity: delivery,
        shippingAddress,
        ...shippingPoint,
        ...paymentExtra,
      });

      setOrder(data);
      await clear();
      setStep(4);
    } catch (e) {
      alert(e.response?.data?.message || "Error al procesar la compra. Valida stock e intenta de nuevo.");
    }
  };

  const isProfileIncomplete = step > 1 && (!user?.phone || !user?.dni || user?.phone?.trim()?.length !== 9 || user?.dni?.trim()?.length !== 8);

  return (
    <>
      <Header checkout />
      <main className="checkout">
        <Stepper step={step} />
        {isProfileIncomplete ? (
          <CheckoutShell subtotal={subtotal} shipping={shipping}>
            <div style={{ padding: "24px", background: "#fff", borderRadius: "12px", border: "1px solid #e5e7eb", boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)" }}>
              <h2 style={{ fontSize: "20px", fontWeight: "bold", marginBottom: "10px", color: "#1f2937" }}>
                Completa tus Datos de Contacto
              </h2>
              <p style={{ fontSize: "14px", color: "#6b7280", marginBottom: "20px", lineHeight: "1.5" }}>
                Para poder procesar tu compra y realizar la entrega, necesitamos que registres tu número de teléfono celular y DNI. El repartidor los utilizará para comunicarse contigo al entregar el paquete.
              </p>
              
              {extraError && (
                <div style={{ background: "#fef2f2", color: "#991b1b", padding: "12px", borderRadius: "8px", border: "1px solid #fca5a5", fontSize: "13px", marginBottom: "16px" }}>
                  {extraError}
                </div>
              )}

              <form onSubmit={handleSaveContactInfo}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", marginBottom: "6px", color: "#4b5563" }}>Teléfono Celular (9 dígitos)</label>
                <input 
                  maxLength="9"
                  placeholder="Ej: 999888777" 
                  value={extraPhone} 
                  onChange={(e) => setExtraPhone(e.target.value.replace(/\D/g, "").slice(0, 9))} 
                  required
                  style={{ width: "100%", padding: "10px", border: "1px solid #d1d5db", borderRadius: "8px", marginBottom: "14px" }}
                />

                <label style={{ display: "block", fontSize: "13px", fontWeight: "bold", marginBottom: "6px", color: "#4b5563" }}>DNI (8 dígitos)</label>
                <input 
                  maxLength="8"
                  placeholder="Ej: 77766655" 
                  value={extraDni} 
                  onChange={(e) => setExtraDni(e.target.value.replace(/\D/g, "").slice(0, 8))} 
                  required
                  style={{ width: "100%", padding: "10px", border: "1px solid #d1d5db", borderRadius: "8px", marginBottom: "20px" }}
                />

                <button 
                  type="submit" 
                  className="primary wide" 
                  disabled={updatingProfile}
                  style={{ width: "100%", padding: "12px", fontSize: "14px", fontWeight: "bold" }}
                >
                  {updatingProfile ? "Guardando..." : "Guardar y Continuar Compra"}
                </button>
              </form>
            </div>
          </CheckoutShell>
        ) : (
          <>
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
                  savedCard={savedCard}
                />
                <button className="primary wide" style={{ marginTop: "20px" }} onClick={handlePaymentSubmit}>Finalizar compra</button>
              </CheckoutShell>
            )}
            {step === 3 && (
              <CheckoutShell subtotal={subtotal} shipping={shipping}>
                <h1>Dirección de Entrega</h1>
                
                <div style={{ position: "relative", marginBottom: "14px", display: "flex", gap: "8px" }}>
                  <div style={{ position: "relative", flex: 1 }}>
                    <MapPin size={16} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
                    <input 
                      placeholder="Escribe la dirección de tu casa (Ej: Av. Balta 123)" 
                      value={shippingAddress} 
                      onChange={(e) => { setShippingAddress(e.target.value); setShippingPoint(null); }}
                      required 
                      style={{ paddingLeft: "32px", width: "100%" }}
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={handleLocateOnMap}
                    disabled={searchingMap}
                    style={{ 
                      padding: "0 16px", 
                      fontSize: "11px", 
                      borderRadius: "8px", 
                      border: "1px solid #d8dee8",
                      cursor: "pointer", 
                      fontWeight: "bold",
                      background: "#f3f4f6",
                      color: "#1f2937",
                      height: "42px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      whiteSpace: "nowrap"
                    }}
                  >
                    {searchingMap ? "Buscando..." : "Ubicar en Mapa"}
                  </button>
                </div>

                <div style={{ marginBottom: "12px" }}>
                  <span style={{ fontSize: "11px", fontWeight: "bold", color: "#6b7280", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                    O confirma/ajusta la posición en el mapa:
                  </span>
                  <div 
                    id="checkout-map" 
                    style={{ 
                      height: "220px", 
                      width: "100%", 
                      borderRadius: "12px", 
                      border: "1px solid #d1d5db",
                      boxShadow: "inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)",
                      zIndex: 1
                    }} 
                  />
                  <span style={{ fontSize: "11px", color: "#64748b", marginTop: "6px", display: "block" }}>
                    Puedes arrastrar el marcador o hacer clic en cualquier punto del mapa para ajustar tu ubicación exacta.
                  </span>
                </div>
                
                <input value={delivery} disabled style={{ background: "#f1f3f7", fontWeight: "bold", width: "100%", marginBottom: "14px" }} />
                
                <p style={{ margin: "14px 0" }}>Pago seleccionado: <strong style={{ color: "#e31a22" }}>{payment.toUpperCase()}</strong></p>
                {payment === "tarjeta" && (
                  <div style={{ background: "#f1f5f9", padding: "10px", borderRadius: "8px", marginBottom: "14px", fontSize: "14px" }}>
                    Tarjeta: <strong>•••• •••• •••• {useSavedCard && savedCard ? savedCard.lastFour : cardDetails.cardNumber.replace(/\D/g, "").slice(-4)}</strong>
                  </div>
                )}
                <div style={{ borderTop: "1px solid #e1e6ef", padding: "10px 0", marginBottom: "14px" }}>
                  <strong>Hardware a adquirir:</strong>
                  {items.map((item) => <p key={item.productId} style={{ margin: "6px 0", fontSize: "14px" }}>{item.quantity} x {item.product.name}</p>)}
                </div>
                <button type="button" className="btn-secondary wide" style={{ marginBottom: "10px" }} onClick={confirmMapPoint}>
                  {shippingPoint
                    ? `Punto confirmado (${shippingPoint.shippingLatitude.toFixed(5)}, ${shippingPoint.shippingLongitude.toFixed(5)})`
                    : "Usar este punto de entrega"}
                </button>
                <button className="primary wide" disabled={!shippingAddress.trim() || !shippingPoint} onClick={submitOrder}>Confirmar y Pagar</button>
              </CheckoutShell>
            )}
            {step === 4 && (
              <section className="success">
                <div className="success-icon"><Check /></div>
                <h1>¡Tu compra fue exitosa, {user.firstName}!</h1>
                {order?.receiptCode ? (
                  <p style={{ fontSize: "16px", margin: "6px 0" }}>Código de Boleta: <strong>{order.receiptCode}</strong></p>
                ) : (
                  <p>Número de Pedido: <strong>#{order?.id}</strong></p>
                )}
                <p>Entrega estimada: <strong>{order?.estimatedDelivery?.slice(0, 10)}</strong></p>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "14px" }}>
                  <button type="button" className="btn-secondary" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }} onClick={() => setShowReceipt(true)}>
                    <FileText size={16} />
                    <span>Ver boleta</span>
                  </button>
                  <button type="button" className="btn-secondary" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }} onClick={() => order && downloadOrderReceiptPdf(order)}>
                    <Download size={16} />
                    <span>Descargar PDF</span>
                  </button>
                  <button className="primary" onClick={() => navigate("/mi-cuenta/pedidos")}>Ver mis pedidos</button>
                </div>
                <button onClick={() => navigate("/")} style={{ border: "1px solid #d8dee8", borderRadius: "8px", padding: "10px 18px", marginTop: "10px" }}>Seguir comprando</button>
              </section>
            )}
          </>
        )}
      </main>
      <ReceiptModal order={showReceipt ? order : null} onClose={() => setShowReceipt(false)} />
    </>
  );
}
