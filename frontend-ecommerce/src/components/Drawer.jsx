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
        <h2>Categorías</h2>
        {categoriesList.map((category) => (
          <Link key={category} to={`/productos?categoria=${encodeURIComponent(category)}`} onClick={onClose}>{category}</Link>
        ))}
      </aside>
    </div>,
    document.body
  );
}
