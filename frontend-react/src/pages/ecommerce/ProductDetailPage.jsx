import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ShoppingBag } from "lucide-react";

import { getProduct } from "@/services/productService";
import { useCart } from "@/contexts/CartContext";

function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { addToCart } = useCart();

  useEffect(() => {
    if (id) {
      loadProduct(id);
    }
  }, [id]);

  const loadProduct = async (productId) => {
    setLoading(true);
    setError("");

    try {
      const response = await getProduct(productId);
      setProduct(response);
    } catch (err) {
      console.error(err);
      setError("No se pudo cargar el producto");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, 1);
    navigate("/shop/cart");
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-slate-700 transition hover:text-slate-900"
        >
          <ArrowLeft size={18} />
          Volver a productos
        </Link>

        <Link
          to="/shop/cart"
          className="inline-flex items-center gap-2 rounded-3xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <ShoppingBag size={18} />
          Ver carrito de venta
        </Link>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-8 text-center text-slate-500">
          Cargando producto...
        </div>
      ) : product ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="grid gap-8 lg:grid-cols-[1.4fr_1fr]"
        >
          <div className="overflow-hidden rounded-4xl border border-slate-200 bg-white shadow-sm">
            <img
              src={product.imageUrl || "https://via.placeholder.com/800x520"}
              alt={product.name}
              className="h-120 w-full object-cover"
            />
          </div>

          <div className="space-y-6">
            <div className="rounded-4xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">{product.brandName}</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">{product.name}</h1>
              <p className="mt-4 text-sm leading-7 text-slate-600">{product.description || "Sin descripción"}</p>
            </div>

            <div className="rounded-4xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">SKU</span>
                <span className="font-semibold text-slate-900">{product.sku}</span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-slate-500">Disponibles</span>
                <span className="font-semibold text-slate-900">{product.stock}</span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-slate-500">Precio</span>
                <span className="text-2xl font-semibold text-slate-900">S/ {product.salePrice}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!product.active || product.stock === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-3xl bg-slate-900 px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Agregar a la venta
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-8 text-center text-slate-500">
          Producto no encontrado.
        </div>
      )}
    </div>
  );
}

export default ProductDetailPage;
