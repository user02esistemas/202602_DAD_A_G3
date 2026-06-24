import { useEffect, useState } from "react";
import api from "../api";

export function useCategories() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api.get("/categories")
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : (data?.content || []);
        setCategories(list);
      })
      .catch(() => {});
  }, []);
  return categories;
}
