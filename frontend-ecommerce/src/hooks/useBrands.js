import { useEffect, useState } from "react";
import api from "../api";

export function useBrands() {
  const [brands, setBrands] = useState([]);
  useEffect(() => {
    api.get("/brands")
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : (data?.content || []);
        setBrands(list);
      })
      .catch(() => {});
  }, []);
  return brands;
}
