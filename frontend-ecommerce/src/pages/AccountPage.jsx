import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import { Layout } from "../components/Layout";
import { Orders } from "../components/Orders";

export function AccountPage() {
  const { user, logout } = useAuth();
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
      // update state and localStorage
      const updatedUser = {
        ...user,
        firstName: response.data.firstName,
        lastName: response.data.lastName,
        email: response.data.email,
        phone: editForm.phone,
        dni: editForm.dni
      };
      localStorage.setItem("perunec_store_user", JSON.stringify(updatedUser));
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
              {saveMessage && <div className="alert" style={{ marginBottom: "12px", background: "#f0fdf4", color: "#166534", borderColor: "#bbf7d0" }}>{saveMessage}</div>}
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Nombres</label>
              <input value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} required />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Apellidos</label>
              <input value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} required />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Correo Electrónico</label>
              <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Teléfono</label>
              <input value={editForm.phone} placeholder="Ej: 999888777" onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>DNI</label>
              <input value={editForm.dni} placeholder="Ej: 77766655" maxLength="8" onChange={(e) => setEditForm({ ...editForm, dni: e.target.value.replace(/\D/g, "").slice(0, 8) })} />
              <button className="primary" type="submit" style={{ marginTop: "14px" }}>Guardar Cambios</button>
            </form>
          )}
        </section>
      </div>
    </Layout>
  );
}
