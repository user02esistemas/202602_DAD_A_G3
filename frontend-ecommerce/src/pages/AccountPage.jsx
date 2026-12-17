import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import { Layout } from "../components/Layout";
import { Orders } from "../components/Orders";

export function AccountPage() {
  const { user, logout, updateUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [editForm, setEditForm] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "Cliente",
    email: user?.email || "",
    phone: user?.phone || "",
    dni: user?.dni || ""
  });
  const [saveMessage, setSaveMessage] = useState("");
  const [savedCard, setSavedCard] = useState(null);
  const [newCard, setNewCard] = useState({ cardNumber: "", expiry: "", cvv: "", cardholder: "" });
  const [expiryMonth, setExpiryMonth] = useState("");
  const [expiryYear, setExpiryYear] = useState("");
  const [isEditingCard, setIsEditingCard] = useState(false);
  const [cardBusy, setCardBusy] = useState(false);

  const showToast = (msg) => {
    setSaveMessage(msg);
    window.setTimeout(() => setSaveMessage(""), 4000);
  };

  useEffect(() => {
    if (!user) return;
    localStorage.removeItem(`perunec_user_card_${user.id}`);
    api.get("/mi-cuenta")
      .then(({ data }) => {
        setSavedCard(data?.card || null);
      })
      .catch(() => {
        setSavedCard(null);
      });
  }, [user]);

  useEffect(() => {
    if (expiryMonth && expiryYear) {
      setNewCard((prev) => ({ ...prev, expiry: `${expiryMonth}/${expiryYear}` }));
    } else {
      setNewCard((prev) => ({ ...prev, expiry: "" }));
    }
  }, [expiryMonth, expiryYear]);

  const handleDeleteCard = async () => {
    setCardBusy(true);
    try {
      const { data } = await api.delete("/mi-cuenta/tarjeta-demo");
      setSavedCard(data?.card || null);
      setIsEditingCard(false);
      showToast("Tarjeta eliminada con éxito.");
    } catch (err) {
      showToast(err.response?.data?.message || "No se pudo eliminar la tarjeta.");
    } finally {
      setCardBusy(false);
    }
  };

  const handleEditCardClick = () => {
    if (savedCard) {
      const m = String(savedCard.expiryMonth || "").padStart(2, "0");
      const y = String((savedCard.expiryYear || 2026) % 100).padStart(2, "0");
      setNewCard({
        cardNumber: "",
        expiry: `${m}/${y}`,
        cvv: "",
        cardholder: savedCard.holder || "",
      });
      setExpiryMonth(m);
      setExpiryYear(y);
      setIsEditingCard(true);
    }
  };

  const handleCancelEditCard = () => {
    setNewCard({ cardNumber: "", expiry: "", cvv: "", cardholder: "" });
    setExpiryMonth("");
    setExpiryYear("");
    setIsEditingCard(false);
  };

  const handleCardNumberChange = (e) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 16);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, "$1 ");
    setNewCard((prev) => ({ ...prev, cardNumber: formatted }));
  };

  const handleCvvChange = (e) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 4);
    setNewCard((prev) => ({ ...prev, cvv: raw }));
  };

  const handleHolderChange = (e) => {
    setNewCard((prev) => ({ ...prev, cardholder: e.target.value }));
  };

  const handleSaveCardFromProfile = async (e) => {
    e.preventDefault();
    const digits = newCard.cardNumber.replace(/\D/g, "");
    const hasNewNumber = digits.length > 0;
    if (!newCard.cardholder.trim() || !expiryMonth || !expiryYear) {
      showToast("Completa el titular y el vencimiento de la tarjeta.");
      return;
    }
    if (!isEditingCard || hasNewNumber) {
      if (digits.length < 16) {
        showToast("El número de tarjeta debe tener 16 dígitos.");
        return;
      }
      if (newCard.cvv.length < 3) {
        showToast("El CVV debe tener al menos 3 dígitos.");
        return;
      }
    }
    const lastFour = hasNewNumber ? digits.slice(-4) : savedCard?.lastFour;
    if (!lastFour || !/^\d{4}$/.test(lastFour)) {
      showToast("Ingresa los dígitos válidos de la tarjeta.");
      return;
    }
    setCardBusy(true);
    try {
      const { data } = await api.put("/mi-cuenta/tarjeta-demo", {
        holder: newCard.cardholder.trim(),
        lastFour,
        expiryMonth: Number(expiryMonth),
        expiryYear: 2000 + Number(expiryYear),
      });
      setSavedCard(data?.card || null);
      setNewCard({ cardNumber: "", expiry: "", cvv: "", cardholder: "" });
      setExpiryMonth("");
      setExpiryYear("");
      setIsEditingCard(false);
      showToast("Tarjeta guardada con éxito.");
    } catch (err) {
      showToast(err.response?.data?.message || "No se pudo guardar la tarjeta.");
    } finally {
      setCardBusy(false);
    }
  };

  const isOrders = location.pathname.includes("pedidos") || location.pathname === "/mi-cuenta/pedidos";

  useEffect(() => {
    if (!user) {
      navigate("/login?alert=restricted&next=/mi-cuenta");
      return;
    }
    if (isOrders) {
      api.get("/pedidos").then(({ data }) => setOrders(data)).catch(() => setOrders([]));
    }
  }, [isOrders, user, navigate]);

  if (!user) return null;

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSaveMessage("");
    
    if (!/^[A-Za-zñÑáéíóúÁÉÍÓÚüÜ\s]+$/.test(editForm.firstName.trim())) {
      setSaveMessage("El nombre solo debe contener letras.");
      return;
    }
    if (!/^[A-Za-zñÑáéíóúÁÉÍÓÚüÜ\s]+$/.test(editForm.lastName.trim())) {
      setSaveMessage("El apellido solo debe contener letras.");
      return;
    }
    if (!/^9\d{8}$/.test(editForm.phone)) {
      setSaveMessage("El celular de contacto debe tener 9 dígitos y comenzar con 9.");
      return;
    }
    if (!/^\d{8}$/.test(editForm.dni)) {
      setSaveMessage("El DNI debe tener exactamente 8 dígitos.");
      return;
    }

    try {
      // roleId client is 4
      const response = await api.put(`/users/${user.id}`, {
        firstName: editForm.firstName,
        lastName: editForm.lastName,
        email: editForm.email,
        phone: editForm.phone,
        dni: editForm.dni,
        roleId: 4
      });
      // update global user state reactively
      updateUser({
        firstName: response.data.firstName,
        lastName: response.data.lastName,
        email: response.data.email,
        phone: editForm.phone,
        dni: editForm.dni
      });
      setSaveMessage("Cambios guardados con éxito.");
      setTimeout(() => setSaveMessage(""), 4000);
    } catch (err) {
      setSaveMessage(err.response?.data?.message || "No se pudo actualizar el perfil.");
    }
  };

  return (
    <Layout>
      <div className="account-page">
        <aside className="account-tabs">
          <Link to="/mi-cuenta/pedidos" style={{ background: isOrders ? "#f1f4f8" : "none" }}>Mis Pedidos</Link>
          <Link to="/mi-cuenta" style={{ background: !isOrders ? "#f1f4f8" : "none" }}>Mi Perfil</Link>
          <button onClick={() => { logout(); navigate("/"); }} style={{ color: "#e31a22" }}>Cerrar Sesión</button>
        </aside>
        <section className="account-content">
          {isOrders ? (
            <Orders orders={orders} />
          ) : (
            <form className="profile-form" onSubmit={handleProfileUpdate}>
              <h1>Mi Perfil</h1>
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Nombres</label>
              <input 
                value={editForm.firstName} 
                onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value.replace(/[^A-Za-zñÑáéíóúÁÉÍÓÚüÜ\s]/g, "") })} 
                required 
              />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Apellidos</label>
              <input 
                value={editForm.lastName} 
                onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value.replace(/[^A-Za-zñÑáéíóúÁÉÍÓÚüÜ\s]/g, "") })} 
                required 
              />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Correo Electrónico</label>
              <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Teléfono Celular</label>
              <input 
                maxLength="9"
                value={editForm.phone} 
                placeholder="Ej: 999888777" 
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value.replace(/\D/g, "").slice(0, 9) })} 
                required
              />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>DNI</label>
              <input 
                value={editForm.dni} 
                placeholder="Ej: 77766655" 
                maxLength="8" 
                onChange={(e) => setEditForm({ ...editForm, dni: e.target.value.replace(/\D/g, "").slice(0, 8) })} 
                required
              />
              <button className="primary" type="submit" style={{ marginTop: "14px", width: "100%" }}>Guardar Cambios</button>

              <h2 style={{ marginTop: "30px", borderTop: "1px solid #e2e8f0", paddingTop: "20px", fontSize: "20px", fontWeight: "bold" }}>Método de Pago Guardado</h2>
              {savedCard && !isEditingCard ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div className="payment-card-visual" style={{ margin: "10px 0" }}>
                    <div className="payment-card-brand">TARJETA</div>
                    <div className="payment-card-chip" />
                    <div className="payment-card-number">
                      •••• •••• •••• {savedCard.lastFour}
                    </div>
                    <div className="payment-card-footer">
                      <div className="payment-card-holder">{savedCard.holder}</div>
                      <div className="payment-card-expiry">
                        {String(savedCard.expiryMonth || "").padStart(2, "0")}/{String((savedCard.expiryYear || 2026) % 100).padStart(2, "0")}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button type="button" className="btn-secondary" style={{ flex: 1 }} disabled={cardBusy} onClick={handleEditCardClick}>
                      Editar Tarjeta
                    </button>
                    <button type="button" className="btn-secondary" style={{ borderColor: "#ef4444", color: "#ef4444", flex: 1 }} disabled={cardBusy} onClick={handleDeleteCard}>
                      Eliminar Tarjeta
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: "10px" }}>
                  <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "14px" }}>
                    {isEditingCard
                      ? "Edita los datos de tu tarjeta guardada:"
                      : "Aún no tienes una tarjeta vinculada (opcional). Puedes agregar una para tus compras:"}
                  </p>
                  <input
                    placeholder={isEditingCard
                      ? `Número de tarjeta (actual •••• ${savedCard?.lastFour || ""})`
                      : "Número de tarjeta (16 dígitos)"}
                    value={newCard.cardNumber}
                    onChange={handleCardNumberChange}
                    maxLength="19"
                  />
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <select
                      value={expiryMonth}
                      onChange={(e) => setExpiryMonth(e.target.value)}
                      style={{ flex: 1, height: "46px", margin: "8px 0", border: "1px solid #d8dee8", borderRadius: "8px", padding: "0 10px", background: "#fff" }}
                    >
                      <option value="">Mes</option>
                      {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <select
                      value={expiryYear}
                      onChange={(e) => setExpiryYear(e.target.value)}
                      style={{ flex: 1, height: "46px", margin: "8px 0", border: "1px solid #d8dee8", borderRadius: "8px", padding: "0 10px", background: "#fff" }}
                    >
                      <option value="">Año</option>
                      {Array.from({ length: 15 }, (_, i) => String(26 + i)).map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                    <input
                      placeholder={isEditingCard ? "CVV (opcional)" : "CVV (3 dígitos)"}
                      value={newCard.cvv}
                      onChange={handleCvvChange}
                      maxLength="4"
                      type="password"
                      style={{ flex: 1, margin: "8px 0" }}
                    />
                  </div>
                  <input
                    placeholder="Nombre del titular"
                    value={newCard.cardholder}
                    onChange={handleHolderChange}
                  />
                  <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ flex: 2, background: "#111827", color: "#fff" }}
                      disabled={cardBusy}
                      onClick={handleSaveCardFromProfile}
                    >
                      {cardBusy ? "Guardando..." : isEditingCard ? "Guardar Cambios" : "Agregar Tarjeta"}
                    </button>
                    {isEditingCard && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ flex: 1 }}
                        disabled={cardBusy}
                        onClick={handleCancelEditCard}
                      >
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>
              )}
            </form>
          )}
        </section>
      </div>
      {saveMessage && (
        <div className={`toast-notification ${saveMessage.includes("éxito") ? "success" : "error"}`}>
          <span>{saveMessage}</span>
          <button type="button" className="toast-notification-close" onClick={() => setSaveMessage("")}>×</button>
        </div>
      )}
    </Layout>
  );
}
