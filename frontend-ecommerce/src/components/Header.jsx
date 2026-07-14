import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
} from "lucide-react";
import api, { API_URL, imageUrl } from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { fallbackImage, money } from "../utils/format";
import { Drawer } from "./Drawer";
import { LocationModal } from "./LocationModal";

const LOCATION_KEY = "perunec_delivery_location";

export function Header({ checkout = false }) {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const [locationModal, setLocationModal] = useState(false);
  const [delivery, setDelivery] = useState(sessionStorage.getItem(LOCATION_KEY) || "");
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (query.trim().length < 3 || checkout) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const { data } = await api.get(`/products/sugerencias?query=${encodeURIComponent(query)}`);
      setSuggestions(data);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, checkout]);

  const submitSearch = () => {
    if (query.trim()) {
      navigate(`/productos?buscar=${encodeURIComponent(query.trim())}`);
      setSuggestions([]);
    }
  };

  const handleLogoClick = () => {
    setQuery("");
    setSuggestions([]);
    navigate("/");
  };

  if (checkout) {
    return (
      <header className="navbar checkout-nav">
        <div onClick={handleLogoClick} className="brand" style={{ cursor: "pointer" }}>PeruNec</div>
        <div className="secure"><ShieldCheck size={18} /> Pago 100% Seguro</div>
      </header>
    );
  }

  return (
    <header className="navbar">
      <button className="icon-btn" onClick={() => setDrawer(true)} aria-label="menu"><Menu /></button>
      <div onClick={handleLogoClick} className="brand" style={{ cursor: "pointer" }}>PeruNec</div>
      <button className="location-pill" onClick={() => setLocationModal(true)}>
        <MapPin size={18} />
        <span>{delivery || "¿Dónde te gustaría recibir tu pedido?"}</span>
        <ChevronDown size={16} />
      </button>
      <div className="search-box">
        <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitSearch()} placeholder="¿Qué estás buscando hoy?" />
        <button onClick={submitSearch} aria-label="buscar"><Search size={18} /></button>
        {suggestions.length > 0 && (
          <div className="suggestions">
            {suggestions.map((product) => (
              <Link key={product.id} to={`/producto/${product.id}`} onClick={() => setSuggestions([])}>
                <img src={imageUrl(product.imageUrl) || fallbackImage(product.name)} alt={product.name} />
                <span>{product.name}</span>
                <strong style={{ color: "#e31a22" }}>{money(product.salePrice)}</strong>
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="account">
        <button className="account-btn"><User size={19} /> {user ? `Hola, ${user.firstName}` : "Iniciar sesión"}</button>
        <div className="account-menu">
          {user ? (
            <>
              <Link to="/mi-cuenta">Mi Perfil</Link>
              <Link to="/mi-cuenta/pedidos">Mis Pedidos</Link>
              <button onClick={() => { logout(); navigate("/"); }}>Cerrar Sesión</button>
            </>
          ) : (
            <>
              <Link to="/login">Iniciar Sesión</Link>
              <Link to="/login?next=/mi-cuenta/pedidos&alert=pedidos">Mis Pedidos</Link>
            </>
          )}
        </div>
      </div>
      <Link to="/carrito" className="cart-link"><ShoppingCart /><span>{totalItems}</span></Link>
      {drawer && <Drawer onClose={() => setDrawer(false)} />}
      {locationModal && <LocationModal current={delivery} onClose={() => setLocationModal(false)} onSelect={(city, exactAddress) => {
        sessionStorage.setItem(LOCATION_KEY, city);
        if (exactAddress) {
          sessionStorage.setItem("perunec_exact_address", exactAddress);
        }
        setDelivery(city);
        setLocationModal(false);
      }} />}
    </header>
  );
}
