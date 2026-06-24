import { useEffect, useState } from "react";
import api from "../api";

export function useProducts(query = "") {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    api.get(`/products/public${query ? `?buscar=${encodeURIComponent(query)}` : ""}`)
      .then(({ data }) => setProducts(data))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [query]);
  return { products, loading, setProducts };
}
