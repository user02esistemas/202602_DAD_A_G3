import React from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { imageUrl } from "../api";
import { fallbackImage, money } from "../utils/format";

export function ProductCard({ product }) {
  const { add } = useCart();
  const displayBadges = product.badges || [];
  const regularPrice = Number(product.regularPrice || product.salePrice);
  const hasDiscount = regularPrice > Number(product.salePrice);

  return (
    <article className="product-card">
      {displayBadges.length > 0 && (
        <div className="badges">
          {displayBadges.map((badge) => (
            <span key={badge}>{badge}</span>
          ))}
        </div>
      )}
      <Link to={`/producto/${product.id}`} className="product-image">
        <img src={imageUrl(product.imageUrl) || fallbackImage(product.name)} alt={product.name} />
      </Link>
      <small>{product.brandName || "PeruNec"}</small>
      <Link to={`/producto/${product.id}`} className="product-name">{product.name}</Link>
      <div className="prices">
        {hasDiscount && <del>{money(regularPrice)}</del>}
        <strong>{money(product.salePrice)}</strong>
      </div>
      <button className="primary" disabled={!product.stock} onClick={() => add(product, 1)}>
        {product.stock ? "Agregar al carrito" : "Sin stock"}
      </button>
      <Link to={`/producto/${product.id}`} className="btn-secondary">
        Ver detalles
      </Link>
    </article>
  );
}
