import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShoppingBag, Package } from "lucide-react";

import { getProducts } from "@/services/productService";
import { useCart } from "@/contexts/CartContext";
import { getImageUrl } from "@/utils/imageUrl";

function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { addToCart } = useCart();

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getProducts();
      setProducts(response.filter((product) => product.active));
    } catch (err) {
      console.error(err);
      setError("No se pudieron cargar los productos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
<div
  className="
    rounded-[32px]
    border
    border-slate-200
    bg-white
    p-8
    shadow-sm
  "
>
  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <p className="text-sm font-semibold text-slate-500">
        PUNTO DE VENTA
      </p>

      <h1 className="mt-2 text-4xl font-bold text-slate-900">
        Selecciona los productos del cliente
      </h1>

      <p className="mt-3 text-slate-500">
        Selecciona los productos que el cliente viene a comprar en la tienda.
      </p>
    </div>

    <Link
      to="/shop/cart"
      className="
        inline-flex
        items-center
        gap-2
        rounded-2xl
        bg-slate-900
        px-5
        py-3
        font-semibold
        text-white
        transition
        hover:bg-slate-800
      "
    >
      <ShoppingBag size={18} />
      Ver carrito de venta
    </Link>
  </div>
</div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-8 text-center text-slate-500">
          Cargando productos...
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {products.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white px-6 py-8 text-center text-slate-500">
              No hay productos disponibles para la venta.
            </div>
          ) : (
            products.map((product) => (
           <motion.article
  key={product.id}
  initial={{ opacity: 0, y: 12 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.24 }}
  whileHover={{ y: -6 }}
  className="
    group
    overflow-hidden
    rounded-[32px]
    border
    border-slate-200
    bg-white
    shadow-sm
    transition-all
    duration-300
    hover:shadow-xl
    hover:border-slate-300
  "
>
  <Link
    to={`/shop/product/${product.id}`}
    className="block overflow-hidden"
  >
    <img
      src={getImageUrl(product.imageUrl)}
      alt={product.name}
      loading="lazy"
      className="
        h-72
        w-full
        object-cover
        transition-transform
        duration-500
        group-hover:scale-105
      "
    />
  </Link>

  <div className="p-6">
    <div className="flex items-center gap-2">
      <span
        className="
          rounded-full
          bg-slate-100
          px-3
          py-1
          text-xs
          font-semibold
          text-slate-600
        "
      >
        {product.brandName}
      </span>

      <span
        className="
          rounded-full
          bg-slate-100
          px-3
          py-1
          text-xs
          font-semibold
          text-slate-600
        "
      >
        {product.categoryName}
      </span>
    </div>

    <h2
      className="
        mt-4
        text-xl
        font-bold
        text-slate-900
        line-clamp-2
      "
    >
      {product.name}
    </h2>

    <p
      className="
        mt-3
        min-h-[48px]
        text-sm
        text-slate-500
        line-clamp-2
      "
    >
      {product.description || "Sin descripción"}
    </p>

    <div
      className="
        mt-6
        flex
        items-center
        justify-between
      "
    >
      <div>
        <p className="text-xs text-slate-500">
          Precio
        </p>

        <p
          className="
            text-3xl
            font-bold
            text-slate-900
          "
        >
          S/ {product.salePrice}
        </p>
      </div>

      <span
        className={`
          rounded-full
          px-3
          py-1
          text-xs
          font-semibold
          ${
            product.stock > 0
              ? "bg-emerald-100 text-emerald-700"
              : "bg-red-100 text-red-700"
          }
        `}
      >
        {product.stock > 0
          ? `${product.stock} disponibles`
          : "Sin stock"}
      </span>
    </div>

    <div className="mt-6 flex gap-3">
      <button
        type="button"
        onClick={() => addToCart(product, 1)}
        className="
          flex-1
          rounded-2xl
          bg-slate-900
          px-4
          py-3
          text-sm
          font-semibold
          text-white
          transition
          hover:bg-slate-800
        "
      >
        Agregar a la venta
      </button>

      <Link
        to={`/shop/product/${product.id}`}
        className="
          flex
          items-center
          justify-center
          rounded-2xl
          border
          border-slate-200
          px-4
          py-3
          text-sm
          font-semibold
          text-slate-700
          transition
          hover:bg-slate-50
        "
      >
        Ver
      </Link>
    </div>
  </div>
</motion.article>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default HomePage;
