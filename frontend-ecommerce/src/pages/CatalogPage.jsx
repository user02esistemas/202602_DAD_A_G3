import React, { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useProducts } from "../hooks/useProducts";
import { useBrands } from "../hooks/useBrands";
import { useCategories } from "../hooks/useCategories";
import { getDiscountPercent, sortAvailableFirst } from "../utils/format";
import { Layout } from "../components/Layout";
import { ProductCard } from "../components/ProductCard";
import { EmptyState } from "../components/EmptyState";

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("buscar") || "";
  const categoryParam = searchParams.get("categoria") || "";
  const brandParam = searchParams.get("marca") || "";
  const minPriceParam = searchParams.get("precioMin") || "";
  const maxPriceParam = searchParams.get("precioMax") || "";
  const offersOnly = searchParams.get("ofertas") === "true";

  const { products, loading } = useProducts(query);
  const [sort, setSort] = useState(offersOnly ? "discount" : "popular");
  const dbBrands = useBrands();
  const categories = useCategories();

  const toggleOffers = (checked) => {
    const nextParams = Object.fromEntries(searchParams);
    if (checked) {
      nextParams.ofertas = "true";
    } else {
      delete nextParams.ofertas;
    }
    setSearchParams(nextParams);
  };

  const visibleBrands = useMemo(() => {
    if (categoryParam && categories.length > 0) {
      const activeCategory = categories.find(
        (c) => c.name.toLowerCase() === categoryParam.toLowerCase()
      );
      if (activeCategory && activeCategory.brandIds) {
        return dbBrands.filter((b) => activeCategory.brandIds.includes(b.id));
      }
    }
    return dbBrands;
  }, [dbBrands, categories, categoryParam]);

  const handleBrandToggle = (brandName) => {
    const activeBrands = brandParam ? brandParam.split(",") : [];
    let nextBrands;
    if (activeBrands.includes(brandName)) {
      nextBrands = activeBrands.filter((b) => b !== brandName);
    } else {
      nextBrands = [...activeBrands, brandName];
    }
    const nextParams = Object.fromEntries(searchParams);
    if (nextBrands.length > 0) {
      nextParams.marca = nextBrands.join(",");
    } else {
      delete nextParams.marca;
    }
    setSearchParams(nextParams);
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      if (offersOnly) {
        if (Number(product.stock) <= 0 || getDiscountPercent(product) <= 0) {
          return false;
        }
      }
      if (categoryParam && product.categoryName?.toLowerCase() !== categoryParam.toLowerCase()) {
        return false;
      }
      if (brandParam) {
        const selectedList = brandParam.toLowerCase().split(",");
        if (!product.brandName || !selectedList.includes(product.brandName.toLowerCase())) {
          return false;
        }
      }
      if (minPriceParam && Number(product.salePrice) < Number(minPriceParam)) {
        return false;
      }
      if (maxPriceParam && Number(product.salePrice) > Number(maxPriceParam)) {
        return false;
      }
      return true;
    });
  }, [products, offersOnly, categoryParam, brandParam, minPriceParam, maxPriceParam]);

  const sortedProducts = useMemo(() => {
    if (sort === "discount") {
      return sortAvailableFirst(
        filteredProducts,
        (a, b) => getDiscountPercent(b) - getDiscountPercent(a)
      );
    }
    if (sort === "asc") {
      return sortAvailableFirst(filteredProducts, (a, b) => a.salePrice - b.salePrice);
    }
    if (sort === "desc") {
      return sortAvailableFirst(filteredProducts, (a, b) => b.salePrice - a.salePrice);
    }
    return sortAvailableFirst(filteredProducts);
  }, [filteredProducts, sort]);

  return (
    <Layout>
      <div className="catalog-layout">
        <aside className="filters">
          <h2>Filtros</h2>
          <label className="check" style={{ display: "flex", alignItems: "center", margin: "10px 0 14px" }}>
            <input
              type="checkbox"
              checked={offersOnly}
              onChange={(e) => toggleOffers(e.target.checked)}
            />
            <span style={{ marginLeft: "6px", color: "#e31a22", fontWeight: "700" }}>Solo ofertas</span>
          </label>
          <label>
            Precio mínimo
            <input
              type="number"
              placeholder="0"
              value={minPriceParam}
              onChange={(e) => setSearchParams({ ...Object.fromEntries(searchParams), precioMin: e.target.value })}
            />
          </label>
          <label>
            Precio máximo
            <input
              type="number"
              placeholder="5000"
              value={maxPriceParam}
              onChange={(e) => setSearchParams({ ...Object.fromEntries(searchParams), precioMax: e.target.value })}
            />
          </label>
          <div style={{ marginTop: "16px" }}>
            <strong style={{ display: "block", marginBottom: "8px" }}>Marcas</strong>
            {visibleBrands.map((brand) => (
              <label className="check" key={brand.id} style={{ display: "flex", alignItems: "center", margin: "4px 0" }}>
                <input
                  type="checkbox"
                  checked={brandParam.split(",").includes(brand.name)}
                  onChange={() => handleBrandToggle(brand.name)}
                />
                <span style={{ marginLeft: "6px" }}>{brand.name}</span>
              </label>
            ))}
            {visibleBrands.length === 0 && <span style={{ fontSize: "12px", color: "#666" }}>Sin marcas registradas</span>}
          </div>
        </aside>
        <section className="results">
          <div className="result-bar">
            <span>
              Inicio &gt; {offersOnly ? "Ofertas" : "Productos"} {categoryParam && `> ${categoryParam}`} {query && `> Búsqueda: "${query}"`}
            </span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="popular">Más Populares</option>
              <option value="discount">Mayor Descuento</option>
              <option value="asc">Menor Precio</option>
              <option value="desc">Mayor Precio</option>
            </select>
          </div>
          <div className="results-content">
            {loading ? (
              <div className="grid" style={{ marginTop: "18px" }}>
                {Array.from({ length: 4 }).map((_, i) => (
                  <div className="skeleton" key={i} />
                ))}
              </div>
            ) : sortedProducts.length > 0 ? (
              <div className="grid" style={{ marginTop: "18px" }}>
                {sortedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div style={{ marginTop: "18px" }}>
                <EmptyState
                  title="No se encontraron productos"
                  text="Prueba modificando tus filtros o ingresando otro término de búsqueda."
                />
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
