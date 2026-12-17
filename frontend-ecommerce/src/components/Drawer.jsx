import React from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useCategories } from "../hooks/useCategories";

export function Drawer({ onClose }) {
  const dbCategories = useCategories();
  const categoriesList = dbCategories.length > 0 ? dbCategories.map(c => c.name) : ["Laptops", "Procesadores", "Tarjetas de Video", "Monitores", "Periféricos", "Almacenamiento"];

  return createPortal(
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(event) => event.stopPropagation()}>
        <button className="icon-btn close" onClick={onClose}><X /></button>
        <h2>Explorar</h2>
        <Link to="/productos?ofertas=true" onClick={onClose} style={{ color: "#e31a22" }}>
          Ofertas
        </Link>
        <Link to="/productos" onClick={onClose}>Todos los productos</Link>
        <h2 style={{ marginTop: "22px" }}>Categorías</h2>
        {categoriesList.map((category) => (
          <Link key={category} to={`/productos?categoria=${encodeURIComponent(category)}`} onClick={onClose}>{category}</Link>
        ))}
      </aside>
    </div>,
    document.body
  );
}
