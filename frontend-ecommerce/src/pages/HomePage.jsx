import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useProducts } from "../hooks/useProducts";
import { useCategories } from "../hooks/useCategories";
import { Layout } from "../components/Layout";
import { ProductCard } from "../components/ProductCard";
import { EmptyState } from "../components/EmptyState";
import { ChevronLeft, ChevronRight } from "lucide-react";
import api, { imageUrl } from "../api";

function ProductGrid({ title, products, loading }) {
  return (
    <section className="section">
      <h2>{title}</h2>
      {loading ? (
        <div className="grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div className="skeleton" key={i} />
          ))}
        </div>
      ) : products.length ? (
        <div className="grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Aún no hay productos registrados"
          text="Cuando registres productos y categorías en el sistema interno, aparecerán automáticamente aquí."
        />
      )}
    </section>
  );
}

export function HomePage() {
  const { products, loading } = useProducts();
  const dbCategories = useCategories();
  const categoriesList =
    dbCategories.length > 0
      ? dbCategories.map((c) => c.name)
      : ["Procesadores", "Laptops", "Monitores", "Tarjetas de Video"];

  const [slides, setSlides] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Rotating Banners default fallback
  const fallbackBanners = [
    {
      title: "Componentes de Refrigeración Líquida",
      subtitle: "Mantén tu procesador bajo temperaturas heladas",
      link: "/productos?categoria=Refrigeración",
      gradient: "linear-gradient(135deg, #0f172a, #1e3a8a)",
    },
    {
      title: "Laptops Gamer de Última Generación",
      subtitle: "Rendimiento extremo sin compromisos en cualquier lugar",
      link: "/productos?categoria=Laptops",
      gradient: "linear-gradient(135deg, #180828, #3b0764)",
    },
    {
      title: "Procesadores de Alto Rendimiento",
      subtitle: "Eleva tus fps y velocidad de procesamiento al máximo",
      link: "/productos?categoria=Procesadores",
      gradient: "linear-gradient(135deg, #051d18, #064e3b)",
    },
  ];

  useEffect(() => {
    api.get("/public/carousel")
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setSlides(res.data);
        }
      })
      .catch((err) => {
        console.error("No se pudo cargar el carrusel de la base de datos:", err);
      });
  }, []);

  const activeSlides = slides.length > 0 ? slides : fallbackBanners;

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % activeSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [activeSlides.length]);

  const handlePrev = (e) => {
    e.stopPropagation();
    setCurrentSlide((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentSlide((prev) => (prev + 1) % activeSlides.length);
  };

  return (
    <Layout>
      <section
        className="hero-slider"
        style={{
          backgroundImage: activeSlides[currentSlide].imageUrl
            ? `linear-gradient(rgba(15,23,42,0.65), rgba(15,23,42,0.5)), url(${imageUrl(activeSlides[currentSlide].imageUrl)})`
            : activeSlides[currentSlide].gradient,
          backgroundSize: "cover",
          backgroundPosition: "center",
          transition: "background-image 0.5s ease-in-out",
        }}
      >
        <div className="hero-content">
          <span>Hardware gamer y profesional</span>
          <h1>
            {activeSlides[currentSlide].title}
          </h1>
          <p>
            {activeSlides[currentSlide].subtitle}
          </p>
          <Link to={activeSlides[currentSlide].link || "/productos"} className="primary link-btn">
            Ver Catálogo
          </Link>
        </div>

        {/* Carousel controls */}
        {activeSlides.length > 1 && (
          <>
            <button className="slider-arrow prev" onClick={handlePrev} aria-label="Anterior">
              <ChevronLeft size={24} />
            </button>
            <button className="slider-arrow next" onClick={handleNext} aria-label="Siguiente">
              <ChevronRight size={24} />
            </button>
            <div className="slider-dots">
              {activeSlides.map((_, index) => (
                <button
                  key={index}
                  className={`slider-dot ${index === currentSlide ? "active" : ""}`}
                  onClick={() => setCurrentSlide(index)}
                  aria-label={`Ir al slide ${index + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </section>
      <section className="quick-cats">
        {dbCategories.length > 0 ? (
          dbCategories.map((category) => (
            <Link key={category.id || category.name} to={`/productos?categoria=${category.name}`} className="quick-cat-item">
              <div className="quick-cat-img-wrapper">
                {category.imageUrl ? (
                  <img
                    src={imageUrl(category.imageUrl)}
                    alt={category.name}
                  />
                ) : (
                  <span>{category.name[0]}</span>
                )}
              </div>
              <span className="quick-cat-text">{category.name}</span>
            </Link>
          ))
        ) : (
          ["Procesadores", "Laptops", "Monitores", "Tarjetas de Video"].map((category) => (
            <Link key={category} to={`/productos?categoria=${category}`} className="quick-cat-item">
              <div className="quick-cat-img-wrapper">
                <span>{category[0]}</span>
              </div>
              <span className="quick-cat-text">{category}</span>
            </Link>
          ))
        )}
      </section>
      <ProductGrid title="Productos destacados" products={products} loading={loading} />
    </Layout>
  );
}
