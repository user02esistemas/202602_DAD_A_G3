import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Minus, Truck } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useStockSocket } from "../hooks/useStockSocket";
import api, { imageUrl } from "../api";
import { fallbackImage, getDiscountPercent, money } from "../utils/format";
import { Layout } from "../components/Layout";
import { EmptyState } from "../components/EmptyState";

export function ProductDetailPage() {
  const { id } = useParams();
  const { add } = useCart();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Zoom magnification state
  const [zoomStyle, setZoomStyle] = useState({ display: "none" });

  useEffect(() => {
    api.get(`/products/${id}`).then(({ data }) => setProduct(data)).catch(() => setProduct(null));
  }, [id]);

  useStockSocket((message) => {
    if (Number(message.productId) === Number(id)) {
      setProduct((current) => (current ? { ...current, stock: message.stock } : current));
    }
  });

  const imagesList = (product?.images && product.images.length > 0)
    ? product.images
    : (product ? [{ imageUrl: product.imageUrl, isPrimary: true }] : []);

  const safeImageIndex = activeImageIndex < imagesList.length ? activeImageIndex : 0;
  const activeImage = imagesList[safeImageIndex]?.imageUrl || product?.imageUrl;

  const handleMouseMove = (e) => {
    if (!product) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomStyle({
      display: "block",
      backgroundImage: `url("${imageUrl(activeImage) || fallbackImage(product.name)}")`,
      backgroundPosition: `${x}% ${y}%`,
      backgroundSize: "220%"
    });
  };

  const handleMouseLeave = () => {
    setZoomStyle({ display: "none" });
  };

  if (!product) {
    return <Layout><EmptyState title="Producto no disponible" text="El producto aparecerá cuando exista en el sistema interno." /></Layout>;
  }

  const outOfStock = Number(product.stock) <= 0;
  const isLowStock = !outOfStock && product.stock <= (product.minimumStock || 3);
  const regularPrice = Number(product.regularPrice || product.salePrice);
  const salePrice = Number(product.salePrice);
  const hasDiscount = regularPrice > salePrice;
  const discountPercent = getDiscountPercent(product);

  return (
    <Layout>
      <section className="detail">
        <div className="gallery">
          <div className="thumbs">
            {imagesList.map((img, i) => (
              <img
                key={img.id || i}
                src={imageUrl(img.imageUrl) || fallbackImage(product.name)}
                alt={`Miniatura ${i + 1}`}
                onClick={() => setActiveImageIndex(i)}
                style={{
                  cursor: "pointer",
                  borderColor: safeImageIndex === i ? "#e31a22" : "#e4e8f0",
                  objectFit: "cover"
                }}
              />
            ))}
          </div>
          <div
            className={outOfStock ? "main-photo-container out-of-stock" : "main-photo-container"}
            onMouseMove={outOfStock ? undefined : handleMouseMove}
            onMouseLeave={outOfStock ? undefined : handleMouseLeave}
          >
            <img className="main-photo" src={imageUrl(activeImage) || fallbackImage(product.name)} alt={product.name} />
            {outOfStock ? (
              <span className="out-of-stock-ribbon large">Agotado</span>
            ) : (
              <div className="zoom-lens" style={zoomStyle} />
            )}
          </div>
        </div>
        <div className="buy-box">
          {(discountPercent > 0 || product.freeShipping || isLowStock) && (
            <div className="card-tags" style={{ marginBottom: "10px" }}>
              {discountPercent > 0 && (
                <span className="tag-pill discount">-{discountPercent}%</span>
              )}
              {product.freeShipping && (
                <span className="tag-pill shipping">
                  <Truck size={12} />
                  Envío gratis
                </span>
              )}
              {isLowStock && (
                <span className="tag-pill limited">
                  {product.stock === 1 ? "Última unidad" : `Stock limitado (${product.stock})`}
                </span>
              )}
            </div>
          )}
          <h1>{product.name}</h1>
          <p className="muted">{product.brandName} · SKU {product.sku}</p>
          <div style={{ margin: "22px 0 12px" }}>
            {hasDiscount && <del style={{ color: "#9ca3af", marginRight: "10px" }}>{money(regularPrice)}</del>}
            <strong className="big-price" style={{ display: "inline-block", margin: 0 }}>{money(product.salePrice)}</strong>
          </div>

          {/* Shipping info */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "10px 14px",
            borderRadius: "8px",
            background: product.freeShipping ? "#f0fdf4" : (Number(product.shippingCost) > 0 ? "#fffbeb" : "#f8fafc"),
            border: `1px solid ${product.freeShipping ? "#bbf7d0" : (Number(product.shippingCost) > 0 ? "#fde68a" : "#e2e8f0")}`,
            marginBottom: "14px",
            fontSize: "14px",
            fontWeight: "750"
          }}>
            <Truck size={18} color={product.freeShipping ? "#16a34a" : (Number(product.shippingCost) > 0 ? "#d97706" : "#6b7280")} />
            {product.freeShipping ? (
              <span style={{ color: "#15803d" }}>Envío Gratis incluido</span>
            ) : Number(product.shippingCost) > 0 ? (
              <span style={{ color: "#92400e" }}>
                Costo de envío: <strong style={{ color: "#d97706" }}>{money(Number(product.shippingCost))}</strong>
              </span>
            ) : (
              <span style={{ color: "#6b7280" }}>Envío a calcular según destino</span>
            )}
          </div>
          <p className={product.stock === 0 ? "stock warn" : isLowStock ? "stock warn" : "stock"} style={{ color: product.stock === 0 || isLowStock ? "#92400e" : "#065f46" }}>
            {product.stock === 0
              ? "Stock agotado"
              : isLowStock
              ? `Stock limitado: quedan ${product.stock} ${product.stock === 1 ? "unidad" : "unidades"} disponibles`
              : `Stock disponible: ${product.stock} unidades`}
          </p>
          <div className="stepper-control">
            <button onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus /></button>
            <span>{quantity}</span>
            <button disabled={quantity >= product.stock} onClick={() => setQuantity(quantity + 1)}>+</button>
          </div>
          <button className="primary wide" disabled={!product.stock} onClick={() => add(product, quantity)}>AGREGAR AL CARRITO</button>
          <p style={{ marginTop: "20px", whiteSpace: "pre-wrap" }}>{product.description || "Ficha técnica pendiente de registrar desde el sistema interno."}</p>
        </div>
      </section>
    </Layout>
  );
}
