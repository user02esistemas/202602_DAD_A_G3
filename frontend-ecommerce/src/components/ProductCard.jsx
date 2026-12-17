import React from "react";
import { Link } from "react-router-dom";
import { Truck } from "lucide-react";
import { useCart } from "../context/CartContext";
import { imageUrl } from "../api";
import { fallbackImage, getDiscountPercent, money } from "../utils/format";

export function ProductCard({ product }) {
  const { add } = useCart();
  const regularPrice = Number(product.regularPrice || product.salePrice);
  const salePrice = Number(product.salePrice);
  const hasDiscount = regularPrice > salePrice;
  const discountPercent = getDiscountPercent(product);
  const outOfStock = Number(product.stock) <= 0;
  const isLowStock = !outOfStock && product.stock <= (product.minimumStock || 3);

  return (
    <article className={outOfStock ? "product-card out-of-stock" : "product-card"}>
      {!outOfStock && discountPercent > 0 && (
        <span className="discount-badge">-{discountPercent}%</span>
      )}
      <Link to={`/producto/${product.id}`} className="product-image">
        <img src={imageUrl(product.imageUrl) || fallbackImage(product.name)} alt={product.name} />
        {outOfStock && <span className="out-of-stock-ribbon">Agotado</span>}
      </Link>
      <small>{product.brandName || "PeruNec"}</small>
      <Link to={`/producto/${product.id}`} className="product-name">{product.name}</Link>
      <div className="card-tags">
        {!outOfStock && product.freeShipping && (
          <span className="tag-pill shipping">
            <Truck size={12} />
            Envío gratis
          </span>
        )}
        {outOfStock ? (
          <span className="tag-pill out">Sin stock</span>
        ) : isLowStock ? (
          <span className="tag-pill limited">
            {product.stock === 1 ? "Última unidad" : `Stock limitado (${product.stock})`}
          </span>
        ) : null}
      </div>
      <div className="prices">
        {hasDiscount && <del>{money(regularPrice)}</del>}
        <strong className={hasDiscount ? "offer-price" : ""}>{money(salePrice)}</strong>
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
