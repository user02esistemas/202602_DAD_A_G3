import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BrowserRouter } from "react-router-dom";
import {
  Apple,
  Check,
  ChevronDown,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Menu,
  Minus,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  User,
  X,
} from "lucide-react";
import { Client } from "@stomp/stompjs";
import api, { API_URL, imageUrl } from "./api";
import "./styles.css";

const CART_KEY = "perunec_anonymous_cart";
const LOCATION_KEY = "perunec_delivery_location";

const AuthContext = createContext(null);
const CartContext = createContext(null);

function money(value) {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fallbackImage(name = "Producto") {
  const label = encodeURIComponent(name.slice(0, 28));
  return `https://placehold.co/600x450/f5f7fb/1f2937?text=${label}`;
}

// Custom hook to load categories dynamically
function useCategories() {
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

// Custom hook to load brands dynamically
function useBrands() {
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

// WebSocket hook for live stock updates
function useStockSocket(onMessage) {
  useEffect(() => {
    let client;
    let active = true;

    window.global = window;

    import("sockjs-client").then((module) => {
      if (!active) return;
      const SockJS = module.default;
      client = new Client({
        webSocketFactory: () => new SockJS(`${API_URL}/ws`),
        reconnectDelay: 5000,
        onConnect: () => {
          client.subscribe("/topic/product-stock", (message) => {
            if (active) onMessage(JSON.parse(message.body));
          });
        },
      });
      client.activate();
    });

    return () => {
      active = false;
      client?.deactivate();
    };
  }, [onMessage]);
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("perunec_store_user");
    return raw ? JSON.parse(raw) : null;
  });

  const saveSession = (response) => {
    localStorage.setItem("perunec_store_token", response.token);
    localStorage.setItem("perunec_store_user", JSON.stringify(response));
    setUser(response);
  };

  const login = async (payload) => {
    const { data } = await api.post("/auth/login", { email: payload.identifier, password: payload.password });
    saveSession(data);
    return data;
  };

  const register = async (payload) => {
    const [firstName, ...lastParts] = payload.fullName.trim().split(" ");
    const { data } = await api.post("/auth/register-client", {
      firstName,
      lastName: lastParts.join(" ") || "Cliente",
      phone: payload.phone,
      dni: payload.dni,
      email: payload.email,
      password: payload.password,
    });
    saveSession(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("perunec_store_token");
    localStorage.removeItem("perunec_store_user");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

function useAuth() {
  return useContext(AuthContext);
}

function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem(CART_KEY) || "[]"));
  const [toast, setToast] = useState("");

  const persistAnonymous = (next) => {
    localStorage.setItem(CART_KEY, JSON.stringify(next));
    setItems(next);
  };

  const normalizeBackendCart = (cart) =>
    (cart.items || []).map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      product: {
        id: item.productId,
        name: item.name,
        brandName: item.brandName,
        imageUrl: item.imageUrl,
        salePrice: item.unitPrice,
        stock: item.stock,
        badges: item.badges || [],
      },
    }));

  const loadBackendCart = async () => {
    if (!user) return;
    const { data } = await api.get("/carrito");
    setItems(normalizeBackendCart(data));
  };

  const mergeAnonymousCart = async () => {
    if (!user) return;
    const anonymous = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    if (anonymous.length) {
      await api.post(
        "/carrito/fusionar",
        anonymous.map((item) => ({ productId: item.productId, quantity: item.quantity }))
      );
      localStorage.removeItem(CART_KEY);
    }
    await loadBackendCart();
  };

  // Real-time stock update in the cart
  useStockSocket((message) => {
    setItems((currentItems) =>
      currentItems.map((item) => {
        if (Number(item.productId) === Number(message.productId)) {
          return {
            ...item,
            product: { ...item.product, stock: message.stock },
          };
        }
        return item;
      })
    );
  });

  useEffect(() => {
    if (user) {
      loadBackendCart().catch(() => {});
    } else {
      setItems(JSON.parse(localStorage.getItem(CART_KEY) || "[]"));
    }
  }, [user]);

  const syncItem = async (productId, quantity) => {
    if (user) {
      const { data } = await api.put("/carrito/items", { productId, quantity });
      setItems(normalizeBackendCart(data));
      return;
    }
    persistAnonymous(
      items
        .map((item) => (item.productId === productId ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const add = async (product, quantity = 1) => {
    const current = items.find((item) => item.productId === product.id);
    const nextQuantity = Math.min((current?.quantity || 0) + quantity, product.stock || quantity);
    if (user) {
      const { data } = await api.put("/carrito/items", { productId: product.id, quantity: nextQuantity });
      setItems(normalizeBackendCart(data));
    } else {
      const next = current
        ? items.map((item) => (item.productId === product.id ? { ...item, quantity: nextQuantity } : item))
        : [...items, { productId: product.id, product, quantity: nextQuantity }];
      persistAnonymous(next);
    }
    setToast("¡Producto añadido con éxito!");
    window.setTimeout(() => setToast(""), 2200);
  };

  const remove = (productId) => syncItem(productId, 0);
  const clear = async () => {
    if (user) {
      await api.delete("/carrito");
    } else {
      localStorage.removeItem(CART_KEY);
    }
    setItems([]);
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.quantity * Number(item.product.salePrice || 0), 0);

  return (
    <CartContext.Provider value={{ items, add, syncItem, remove, clear, totalItems, subtotal, mergeAnonymousCart }}>
      {children}
      {toast && <div className="toast">{toast}</div>}
    </CartContext.Provider>
  );
}

function useCart() {
  return useContext(CartContext);
}

function Header({ checkout = false }) {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const [locationModal, setLocationModal] = useState(false);
  const [delivery, setDelivery] = useState(sessionStorage.getItem(LOCATION_KEY) || "");
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (query.trim().length < 3 || checkout) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const { data } = await api.get(`/products/sugerencias?query=${encodeURIComponent(query)}`);
      setSuggestions(data);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, checkout]);

  const submitSearch = () => {
    if (query.trim()) {
      navigate(`/productos?buscar=${encodeURIComponent(query.trim())}`);
      setSuggestions([]);
    }
  };

  const handleLogoClick = () => {
    setQuery("");
    setSuggestions([]);
    navigate("/");
  };

  if (checkout) {
    return (
      <header className="navbar checkout-nav">
        <div onClick={handleLogoClick} className="brand" style={{ cursor: "pointer" }}>PeruNec</div>
        <div className="secure"><ShieldCheck size={18} /> Pago 100% Seguro</div>
      </header>
    );
  }

  return (
    <header className="navbar">
      <button className="icon-btn" onClick={() => setDrawer(true)} aria-label="menu"><Menu /></button>
      <div onClick={handleLogoClick} className="brand" style={{ cursor: "pointer" }}>PeruNec</div>
      <button className="location-pill" onClick={() => setLocationModal(true)}>
        <MapPin size={18} />
        <span>{delivery || "¿Dónde te gustaría recibir tu pedido?"}</span>
        <ChevronDown size={16} />
      </button>
      <div className="search-box">
        <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitSearch()} placeholder="¿Qué estás buscando hoy?" />
        <button onClick={submitSearch} aria-label="buscar"><Search size={18} /></button>
        {suggestions.length > 0 && (
          <div className="suggestions">
            {suggestions.map((product) => (
              <Link key={product.id} to={`/producto/${product.id}`} onClick={() => setSuggestions([])}>
                <img src={imageUrl(product.imageUrl) || fallbackImage(product.name)} alt={product.name} />
                <span>{product.name}</span>
                <strong style={{ color: "#e31a22" }}>{money(product.salePrice)}</strong>
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="account">
        <button className="account-btn"><User size={19} /> {user ? `Hola, ${user.firstName}` : "Iniciar sesión"}</button>
        <div className="account-menu">
          {user ? (
            <>
              <Link to="/mi-cuenta">Mi Perfil</Link>
              <Link to="/mi-cuenta/pedidos">Mis Pedidos</Link>
              <button onClick={() => { logout(); navigate("/"); }}>Cerrar Sesión</button>
            </>
          ) : (
            <>
              <Link to="/login">Iniciar Sesión</Link>
              <Link to="/login?next=/mi-cuenta/pedidos&alert=pedidos">Mis Pedidos</Link>
            </>
          )}
        </div>
      </div>
      <Link to="/carrito" className="cart-link"><ShoppingCart /><span>{totalItems}</span></Link>
      {drawer && <Drawer onClose={() => setDrawer(false)} />}
      {locationModal && <LocationModal current={delivery} onClose={() => setLocationModal(false)} onSelect={(value) => {
        sessionStorage.setItem(LOCATION_KEY, value);
        setDelivery(value);
        setLocationModal(false);
      }} />}
    </header>
  );
}

function Drawer({ onClose }) {
  const dbCategories = useCategories();
  const categoriesList = dbCategories.length > 0 ? dbCategories.map(c => c.name) : ["Laptops", "Procesadores", "Tarjetas de Video", "Monitores", "Periféricos", "Almacenamiento"];

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(event) => event.stopPropagation()}>
        <button className="icon-btn close" onClick={onClose}><X /></button>
        <h2>Categorías</h2>
        {categoriesList.map((category) => (
          <Link key={category} to={`/productos?categoria=${encodeURIComponent(category)}`} onClick={onClose}>{category}</Link>
        ))}
      </aside>
    </div>
  );
}

function LocationModal({ onClose, onSelect }) {
  const [department, setDepartment] = useState("Lambayeque");
  const provinces = department === "Lima" ? ["Lima", "Miraflores", "San Isidro"] : ["Chiclayo", "Lambayeque", "Ferreñafe"];
  const [province, setProvince] = useState(provinces[0]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn close" onClick={onClose}><X /></button>
        <h2>Elige tu ubicación</h2>
        <select value={department} onChange={(event) => { setDepartment(event.target.value); setProvince(event.target.value === "Lima" ? "Lima" : "Chiclayo"); }}>
          <option>Lambayeque</option>
          <option>Lima</option>
        </select>
        <select value={province} onChange={(event) => setProvince(event.target.value)}>
          {provinces.map((item) => <option key={item}>{item}</option>)}
        </select>
        <button className="primary" onClick={() => onSelect(province)}>Usar {province}</button>
      </section>
    </div>
  );
}

function Layout({ children }) {
  return (
    <>
      <Header />
      <main>{children}</main>
    </>
  );
}

function ProductCard({ product }) {
  const { add } = useCart();
  const displayBadges = product.badges && product.badges.length > 0 ? product.badges : ["-20%"];
  const regularPrice = product.regularPrice || (Number(product.salePrice) * 1.2);

  return (
    <article className="product-card">
      <div className="badges">
        {displayBadges.map((badge) => (
          <span key={badge}>{badge}</span>
        ))}
      </div>
      <Link to={`/producto/${product.id}`} className="product-image">
        <img src={imageUrl(product.imageUrl) || fallbackImage(product.name)} alt={product.name} />
      </Link>
      <small>{product.brandName || "PeruNec"}</small>
      <Link to={`/producto/${product.id}`} className="product-name">{product.name}</Link>
      <div className="prices">
        <del>{money(regularPrice)}</del>
        <strong>{money(product.salePrice)}</strong>
      </div>
      <button className="primary" disabled={!product.stock} onClick={() => add(product, 1)}>
        {product.stock ? "Agregar al carrito" : "Sin stock"}
      </button>
    </article>
  );
}

function useProducts(query = "") {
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

function HomePage() {
  const { products, loading } = useProducts();
  const dbCategories = useCategories();
  const categoriesList = dbCategories.length > 0 ? dbCategories.map(c => c.name) : ["Procesadores", "Laptops", "Monitores", "Tarjetas de Video"];

  // Rotating Banners
  const banners = [
    {
      title: "Componentes de Refrigeración Líquida",
      subtitle: "Mantén tu procesador bajo temperaturas heladas",
      link: "/productos?categoria=Refrigeración",
      gradient: "linear-gradient(135deg, #0f172a, #1e3a8a)"
    },
    {
      title: "Laptops Gamer de Última Generación",
      subtitle: "Rendimiento extremo sin compromisos en cualquier lugar",
      link: "/productos?categoria=Laptops",
      gradient: "linear-gradient(135deg, #180828, #3b0764)"
    },
    {
      title: "Procesadores de Alto Rendimiento",
      subtitle: "Eleva tus fps y velocidad de procesamiento al máximo",
      link: "/productos?categoria=Procesadores",
      gradient: "linear-gradient(135deg, #051d18, #064e3b)"
    }
  ];

  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  return (
    <Layout>
      <section className="hero-slider" style={{ background: banners[currentSlide].gradient, transition: "background 0.5s ease" }}>
        <div>
          <span>Hardware gamer y profesional</span>
          <h1 style={{ fontSize: "clamp(24px, 4vw, 48px)", margin: "8px 0" }}>{banners[currentSlide].title}</h1>
          <p style={{ marginBottom: "20px", opacity: 0.9 }}>{banners[currentSlide].subtitle}</p>
          <Link to={banners[currentSlide].link} className="primary link-btn">Ver Catálogo</Link>
        </div>
      </section>
      <section className="quick-cats">
        {categoriesList.slice(0, 4).map((category) => (
          <Link key={category} to={`/productos?categoria=${category}`}>
            <span>{category[0]}</span>{category}
          </Link>
        ))}
      </section>
      <ProductGrid title="Productos destacados" products={products} loading={loading} />
    </Layout>
  );
}

function ProductGrid({ title, products, loading }) {
  return (
    <section className="section">
      <h2>{title}</h2>
      {loading ? <div className="grid">{Array.from({ length: 8 }).map((_, i) => <div className="skeleton" key={i} />)}</div> : products.length ? (
        <div className="grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      ) : (
        <EmptyState title="Aún no hay productos registrados" text="Cuando registres productos y categorías en el sistema interno, aparecerán automáticamente aquí." />
      )}
    </section>
  );
}

function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("buscar") || "";
  const categoryParam = searchParams.get("categoria") || "";
  const brandParam = searchParams.get("marca") || "";
  const minPriceParam = searchParams.get("precioMin") || "";
  const maxPriceParam = searchParams.get("precioMax") || "";

  const { products, loading } = useProducts(query);
  const [sort, setSort] = useState("popular");
  const dbBrands = useBrands();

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
  }, [products, categoryParam, brandParam, minPriceParam, maxPriceParam]);

  const sortedProducts = useMemo(() => {
    const list = [...filteredProducts];
    if (sort === "asc") return list.sort((a, b) => a.salePrice - b.salePrice);
    if (sort === "desc") return list.sort((a, b) => b.salePrice - a.salePrice);
    return list;
  }, [filteredProducts, sort]);

  return (
    <Layout>
      <div className="catalog-layout">
        <aside className="filters">
          <h2>Filtros</h2>
          <label>Precio mínimo
            <input
              type="number"
              placeholder="0"
              value={minPriceParam}
              onChange={(e) => setSearchParams({ ...Object.fromEntries(searchParams), precioMin: e.target.value })}
            />
          </label>
          <label>Precio máximo
            <input
              type="number"
              placeholder="5000"
              value={maxPriceParam}
              onChange={(e) => setSearchParams({ ...Object.fromEntries(searchParams), precioMax: e.target.value })}
            />
          </label>
          <div style={{ marginTop: "16px" }}>
            <strong style={{ display: "block", marginBottom: "8px" }}>Marcas</strong>
            {dbBrands.map((brand) => (
              <label className="check" key={brand.id} style={{ display: "flex", alignItems: "center", margin: "4px 0" }}>
                <input
                  type="checkbox"
                  checked={brandParam.split(",").includes(brand.name)}
                  onChange={() => handleBrandToggle(brand.name)}
                />
                <span style={{ marginLeft: "6px" }}>{brand.name}</span>
              </label>
            ))}
            {dbBrands.length === 0 && <span style={{ fontSize: "12px", color: "#666" }}>Sin marcas registradas</span>}
          </div>
        </aside>
        <section className="results">
          <div className="result-bar">
            <span>Inicio &gt; Productos {categoryParam && `> ${categoryParam}`} {query && `> Búsqueda: "${query}"`}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="popular">Más Populares</option>
              <option value="asc">Menor Precio</option>
              <option value="desc">Mayor Precio</option>
            </select>
          </div>
          <div className="results-content">
            {loading ? (
              <div className="grid" style={{ marginTop: "18px" }}>
                {Array.from({ length: 4 }).map((_, i) => <div className="skeleton" key={i} />)}
              </div>
            ) : sortedProducts.length > 0 ? (
              <div className="grid" style={{ marginTop: "18px" }}>
                {sortedProducts.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            ) : (
              <div style={{ marginTop: "18px" }}>
                <EmptyState title="No se encontraron productos" text="Prueba modificando tus filtros o ingresando otro término de búsqueda." />
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}

function ProductDetailPage() {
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

  const handleMouseMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomStyle({
      display: "block",
      backgroundImage: `url(${imageUrl(product.imageUrl) || fallbackImage(product.name)})`,
      backgroundPosition: `${x}% ${y}%`,
      backgroundSize: "200%"
    });
  };

  const handleMouseLeave = () => {
    setZoomStyle({ display: "none" });
  };

  if (!product) {
    return <Layout><EmptyState title="Producto no disponible" text="El producto aparecerá cuando exista en el sistema interno." /></Layout>;
  }

  const isLowStock = product.stock > 0 && product.stock <= (product.minimumStock || 3);
  const regularPrice = product.regularPrice || (Number(product.salePrice) * 1.2);

  return (
    <Layout>
      <section className="detail">
        <div className="gallery">
          <div className="thumbs">
            {[0, 1, 2].map((i) => (
              <img
                key={i}
                src={imageUrl(product.imageUrl) || fallbackImage(product.name)}
                alt={`Miniatura ${i + 1}`}
                onClick={() => setActiveImageIndex(i)}
                style={{ cursor: "pointer", borderColor: activeImageIndex === i ? "#e31a22" : "#e4e8f0" }}
              />
            ))}
          </div>
          <div
            className="main-photo-container"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <img className="main-photo" src={imageUrl(product.imageUrl) || fallbackImage(product.name)} alt={product.name} />
            <div className="zoom-lens" style={zoomStyle} />
          </div>
        </div>
        <div className="buy-box">
          <div className="badges inline">
            {(product.badges || ["-20%"]).map((badge) => <span key={badge}>{badge}</span>)}
          </div>
          <h1>{product.name}</h1>
          <p className="muted">{product.brandName} · SKU {product.sku}</p>
          <div style={{ margin: "22px 0 12px" }}>
            <del style={{ color: "#9ca3af", marginRight: "10px" }}>{money(regularPrice)}</del>
            <strong className="big-price" style={{ display: "inline-block", margin: 0 }}>{money(product.salePrice)}</strong>
          </div>
          <p className={product.stock === 0 ? "stock warn" : isLowStock ? "stock warn" : "stock"} style={{ color: product.stock === 0 || isLowStock ? "#d97706" : "#047857" }}>
            {product.stock === 0
              ? "Stock agotado"
              : isLowStock
              ? `⚠ ¡Solo quedan ${product.stock} unidades disponibles!`
              : `Stock disponible: ${product.stock} unidades`}
          </p>
          <div className="stepper-control">
            <button onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus /></button>
            <span>{quantity}</span>
            <button disabled={quantity >= product.stock} onClick={() => setQuantity(quantity + 1)}>+</button>
          </div>
          <button className="primary wide" disabled={!product.stock} onClick={() => add(product, quantity)}>AGREGAR AL CARRITO</button>
          <p style={{ marginTop: "20px" }}>{product.description || "Ficha técnica pendiente de registrar desde el sistema interno."}</p>
        </div>
      </section>
    </Layout>
  );
}

function CartPage({ embedded = false, onContinue }) {
  const { items, syncItem, remove, subtotal } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [removeId, setRemoveId] = useState(null);

  const delivery = sessionStorage.getItem(LOCATION_KEY);
  let shipping = 0;
  if (delivery) {
    if (delivery === "Chiclayo") shipping = 10;
    else if (delivery === "Lima") shipping = 15;
    else shipping = 20;
  }

  // Warnings for live stock changes in cart items
  const hasStockError = items.some(item => item.product.stock <= 0 || item.quantity > item.product.stock);

  const content = (
    <div className="cart-layout">
      <section className="cart-list">
        <h1>Carrito de Compras</h1>
        {hasStockError && (
          <div className="alert" style={{ marginBottom: "14px" }}>
            ⚠ Algunos artículos superan el stock disponible debido a compras recientes. Por favor, ajusta las cantidades.
          </div>
        )}
        {!items.length ? <EmptyState title="Tu carrito está vacío" text="Agrega productos desde el catálogo para continuar." /> : items.map((item) => {
          const itemOutOfStock = item.product.stock <= 0;
          const exceedsStock = item.quantity > item.product.stock;
          return (
            <article className="cart-row" key={item.productId} style={{ borderColor: itemOutOfStock || exceedsStock ? "#f59e0b" : "#e1e6ef" }}>
              <img src={imageUrl(item.product.imageUrl) || fallbackImage(item.product.name)} alt={item.product.name} />
              <div>
                <strong>{item.product.name}</strong>
                <span>{item.product.brandName || "PeruNec"}</span>
                {itemOutOfStock ? (
                  <span style={{ color: "#b91c1c", fontWeight: "bold", fontSize: "12px" }}>Agotado</span>
                ) : exceedsStock ? (
                  <span style={{ color: "#d97706", fontWeight: "bold", fontSize: "12px" }}>Solo quedan {item.product.stock} u.</span>
                ) : null}
              </div>
              <div className="stepper-control small">
                <button onClick={() => item.quantity === 1 ? setRemoveId(item.productId) : syncItem(item.productId, item.quantity - 1)}><Minus /></button>
                <span>{item.quantity}</span>
                <button disabled={item.quantity >= item.product.stock} onClick={() => syncItem(item.productId, item.quantity + 1)}>+</button>
              </div>
              <strong>{money(Number(item.product.salePrice) * item.quantity)}</strong>
              <button className="icon-btn" onClick={() => remove(item.productId)} aria-label="eliminar"><Trash2 size={18} /></button>
            </article>
          );
        })}
      </section>
      <aside className="summary">
        <h2>Resumen</h2>
        <p><span>Subtotal</span><strong>{money(subtotal)}</strong></p>
        <p><span>Envío</span><strong>{delivery ? money(shipping) : "Se calculará al iniciar sesión"}</strong></p>
        <p className="total"><span>Total</span><strong>{money(subtotal + shipping)}</strong></p>
        <button
          className="primary wide"
          disabled={!items.length || hasStockError}
          onClick={() => {
            if (onContinue) return onContinue();
            if (!user) return navigate("/login?next=/checkout&alert=checkout");
            navigate("/checkout");
          }}
        >
          PROCESAR COMPRA
        </button>
      </aside>
      {removeId && <ConfirmModal onCancel={() => setRemoveId(null)} onConfirm={() => { remove(removeId); setRemoveId(null); }} />}
    </div>
  );
  return embedded ? content : <Layout>{content}</Layout>;
}

function ConfirmModal({ onCancel, onConfirm }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <section className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>¿Remover este artículo?</h2>
        <p>¿Estás seguro de que deseas remover este artículo de tu carrito?</p>
        <div className="modal-actions">
          <button onClick={onCancel}>Conservar</button>
          <button className="primary" onClick={onConfirm}>Sí, remover</button>
        </div>
      </section>
    </div>
  );
}

function LoginPage({ mode = "login" }) {
  const [isRegister, setIsRegister] = useState(mode === "register");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const { login, register } = useAuth();
  const { mergeAnonymousCart } = useCart();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/";

  // Identificador is valid if DNI of 8 digits OR standard email
  const validIdentifier = /^\d{8}$/.test(form.identifier || "") || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.identifier || "");
  const canLogin = validIdentifier && (form.password || "").length >= 6;

  const canRegister =
    (form.fullName || "").trim().length > 2 &&
    /^\d{8}$/.test(form.dni || "") &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email || "") &&
    (form.password || "").length >= 6 &&
    form.password === form.confirmPassword;

  const handleIdentifierChange = (e) => {
    let val = e.target.value;
    // DNI 8-digit numeric restriction
    if (/^\d*$/.test(val)) {
      val = val.slice(0, 8);
    }
    setForm({ ...form, identifier: val });
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      isRegister ? await register(form) : await login(form);
      await mergeAnonymousCart();
      navigate(next);
    } catch (error) {
      setMessage(error.response?.data?.message || "No se pudo completar la operación");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <section className="auth-page">
        <form className="auth-card" onSubmit={submit}>
          <h1>{isRegister ? "Crea tu Cuenta" : "Iniciar Sesión"}</h1>
          {params.get("alert") && (
            <p className="alert" style={{ marginBottom: "12px" }}>
              {params.get("alert") === "pedidos"
                ? "Por favor, inicia sesión para verificar tus compras anteriores."
                : params.get("alert") === "checkout"
                ? "Por favor, inicia sesión para continuar con el pago."
                : params.get("alert") === "restricted"
                ? "Acceso restringido. Por favor, inicia sesión."
                : "Por favor, inicia sesión para continuar."}
            </p>
          )}
          {isRegister ? (
            <>
              <input placeholder="Nombre Completo" onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
              <input placeholder="Celular de Contacto" onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
              <input
                maxLength="8"
                placeholder="Documento de Identidad (DNI)"
                value={form.dni || ""}
                onChange={(e) => setForm({ ...form, dni: e.target.value.replace(/\D/g, "").slice(0, 8) })}
                required
              />
              <input type="email" placeholder="Correo Electrónico" onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </>
          ) : (
            <label className="field">
              <Mail size={18} />
              <input
                placeholder="Ingresa tu correo o DNI"
                value={form.identifier || ""}
                onChange={handleIdentifierChange}
                required
              />
            </label>
          )}
          <label className="field">
            <Lock size={18} />
            <input type={showPassword ? "text" : "password"} placeholder={isRegister ? "Contraseña Nueva" : "Ingresa tu contraseña"} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <Eye size={18} /> : <EyeOff size={18} />}</button>
          </label>
          {isRegister && <input type="password" placeholder="Confirmación de Contraseña" onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required />}
          {!isRegister && <button type="button" className="text-link">¿Olvidaste tu contraseña?</button>}
          {message && <p className="alert" style={{ marginTop: "8px" }}>{message}</p>}
          <button className="primary pill wide" disabled={loading || (isRegister ? !canRegister : !canLogin)} style={{ marginTop: "14px" }}>
            {loading ? <span className="spinner" /> : isRegister ? "Crear cuenta" : "Ingresar"}
          </button>
          {!isRegister && (
            <>
              <div className="separator">o continúa con</div>
              <button type="button" className="social"><span className="google">G</span> Iniciar sesión con Google</button>
              <button type="button" className="social"><Apple size={18} /> Iniciar sesión con Apple</button>
            </>
          )}
          <div className="auth-foot">
            {isRegister ? "¿Ya tienes cuenta? " : "¿Primera vez en PeruNec? "}
            <button type="button" onClick={() => setIsRegister(!isRegister)}>{isRegister ? "Inicia Sesión" : "Crea tu cuenta"}</button>
          </div>
        </form>
      </section>
    </Layout>
  );
}

function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const [step, setStep] = useState(1);
  const [payment, setPayment] = useState("yape");
  const [shippingAddress, setShippingAddress] = useState("");
  const [order, setOrder] = useState(null);

  const delivery = sessionStorage.getItem(LOCATION_KEY) || "Chiclayo";
  let shipping = 0;
  if (delivery === "Chiclayo") shipping = 10;
  else if (delivery === "Lima") shipping = 15;
  else shipping = 20;

  const navigate = useNavigate();

  if (!user) return <Navigate to="/login?next=/checkout&alert=checkout" />;

  const submitOrder = async () => {
    try {
      const { data } = await api.post("/pedidos/checkout", {
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        paymentMethod: payment,
        shippingCity: delivery,
        shippingAddress,
      });
      setOrder(data);
      await clear();
      setStep(4);
    } catch (e) {
      alert("Error al procesar la compra. Valida stock e intenta de nuevo.");
    }
  };

  return (
    <>
      <Header checkout />
      <main className="checkout">
        <Stepper step={step} />
        {step === 1 && <CartPage embedded onContinue={() => setStep(2)} />}
        {step === 2 && (
          <CheckoutShell subtotal={subtotal} shipping={shipping}>
            <h1>Método de Pago</h1>
            <PaymentOptions payment={payment} setPayment={setPayment} />
            <button className="primary wide" style={{ marginTop: "20px" }} onClick={() => setStep(3)}>Finalizar compra</button>
          </CheckoutShell>
        )}
        {step === 3 && (
          <CheckoutShell subtotal={subtotal} shipping={shipping}>
            <h1>Confirmación</h1>
            <input placeholder="Calle y número de casa" value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} required />
            <input value={delivery} disabled style={{ background: "#f1f3f7", fontWeight: "bold" }} />
            <p style={{ margin: "14px 0" }}>Pago seleccionado: <strong style={{ color: "#e31a22" }}>{payment.toUpperCase()}</strong></p>
            <div style={{ borderTop: "1px solid #e1e6ef", padding: "10px 0" }}>
              <strong>Hardware a adquirir:</strong>
              {items.map((item) => <p key={item.productId} style={{ margin: "6px 0", fontSize: "14px" }}>{item.quantity} x {item.product.name}</p>)}
            </div>
            <button className="primary wide" disabled={!shippingAddress.trim()} onClick={submitOrder}>Confirmar y Pagar</button>
          </CheckoutShell>
        )}
        {step === 4 && (
          <section className="success">
            <div className="success-icon"><Check /></div>
            <h1>¡Tu compra fue exitosa, {user.firstName}!</h1>
            <p>Número de Pedido: <strong>#{order?.id}</strong></p>
            <p>Entrega estimada: <strong>{order?.estimatedDelivery?.slice(0, 10)}</strong></p>
            <button className="primary" onClick={() => navigate("/mi-cuenta/pedidos")}>Ver mis pedidos</button>
            <button onClick={() => navigate("/")} style={{ border: "1px solid #d8dee8", borderRadius: "8px", padding: "10px 18px", marginTop: "10px" }}>Seguir comprando</button>
          </section>
        )}
      </main>
    </>
  );
}

function CheckoutShell({ children, subtotal, shipping }) {
  return (
    <div className="checkout-grid">
      <section className="checkout-panel">{children}</section>
      <aside className="summary">
        <h2>Resumen de confianza</h2>
        <p><span>Productos</span><strong>{money(subtotal)}</strong></p>
        <p><span>Envío</span><strong>{money(shipping)}</strong></p>
        <p className="total"><span>Total</span><strong>{money(subtotal + shipping)}</strong></p>
      </aside>
    </div>
  );
}

function Stepper({ step }) {
  return <div className="checkout-stepper">{["Carrito", "Pago", "Confirmación", "Pago Realizado"].map((label, index) => <span key={label} className={step >= index + 1 ? "active" : ""}>{step > index + 1 ? <Check size={14} /> : index + 1}. {label}</span>)}</div>;
}

function PaymentOptions({ payment, setPayment }) {
  const options = [
    ["yape", "Yape", "Pago móvil mediante código de aprobación o QR"],
    ["plin", "Plin", "Pago móvil mediante QR o número celular"],
    ["tarjeta", "Visa / Mastercard / Amex / Diners", "Pago con Tarjeta de crédito o débito"],
    ["banco", "PagoEfectivo / Transferencia", "Banca por internet o código CIP"],
  ];

  return (
    <div className="payment-options">
      {options.map(([id, title, text]) => (
        <button key={id} className={payment === id ? "selected" : ""} onClick={() => setPayment(id)}>
          <CreditCard size={18} />
          <div style={{ marginLeft: "10px" }}>
            <strong>{title}</strong>
            <span style={{ display: "block", fontSize: "12px", color: "#64748b" }}>{text}</span>
          </div>
        </button>
      ))}
      <div className="payment-form" style={{ marginTop: "16px" }}>
        {payment === "yape" && (
          <div>
            <p style={{ margin: "0 0 10px 0", fontSize: "14px" }}>Código QR de Yape:</p>
            <div className="qr" style={{ background: "#7a1fa2", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
              <span style={{ fontSize: "20px", fontWeight: "bold" }}>QR YAPE</span>
            </div>
            <input placeholder="Celular registrado en Yape" style={{ marginTop: "14px" }} required />
            <input placeholder="Código de aprobación (6 dígitos)" required />
          </div>
        )}
        {payment === "plin" && (
          <div>
            <p style={{ margin: "0 0 10px 0", fontSize: "14px" }}>Código QR de Plin:</p>
            <div className="qr" style={{ background: "#00b4d8", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
              <span style={{ fontSize: "20px", fontWeight: "bold" }}>QR PLIN</span>
            </div>
            <input placeholder="Número celular Plin o Código de Operación" style={{ marginTop: "14px" }} required />
          </div>
        )}
        {payment === "tarjeta" && (
          <div>
            <input placeholder="Número de tarjeta" required />
            <div style={{ display: "flex", gap: "10px" }}>
              <input placeholder="MM/AA" required />
              <input placeholder="CVV (3 dígitos)" required />
            </div>
            <input placeholder="Nombre del titular" required />
          </div>
        )}
        {payment === "banco" && (
          <div>
            <p style={{ fontSize: "14px", margin: "0 0 10px 0" }}>Transferencia o PagoEfectivo:</p>
            <div style={{ background: "#fef08a", color: "#854d0e", padding: "14px", borderRadius: "8px", fontSize: "14px" }}>
              Se generará tu código de pago CIP. Págalo en tu banca móvil ingresando a Pago de Servicios &gt; PagoEfectivo.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AccountPage() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [editForm, setEditForm] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "Cliente",
    email: user?.email || "",
    phone: user?.phone || "",
    dni: user?.dni || ""
  });
  const [saveMessage, setSaveMessage] = useState("");

  const isOrders = location.pathname.includes("pedidos") || location.pathname === "/mi-cuenta/pedidos";

  useEffect(() => {
    if (!user) {
      navigate("/login?alert=restricted&next=/mi-cuenta");
      return;
    }
    if (isOrders) {
      api.get("/pedidos").then(({ data }) => setOrders(data)).catch(() => setOrders([]));
    }
  }, [isOrders, user, navigate]);

  if (!user) return null;

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSaveMessage("");
    try {
      // roleId client is 4
      const response = await api.put(`/users/${user.id}`, {
        firstName: editForm.firstName,
        lastName: editForm.lastName,
        email: editForm.email,
        phone: editForm.phone,
        dni: editForm.dni,
        roleId: 4
      });
      // update state and localStorage
      const updatedUser = {
        ...user,
        firstName: response.data.firstName,
        lastName: response.data.lastName,
        email: response.data.email,
        phone: editForm.phone,
        dni: editForm.dni
      };
      localStorage.setItem("perunec_store_user", JSON.stringify(updatedUser));
      setSaveMessage("Cambios guardados con éxito.");
      setTimeout(() => setSaveMessage(""), 4000);
    } catch (err) {
      setSaveMessage(err.response?.data?.message || "No se pudo actualizar el perfil.");
    }
  };

  return (
    <Layout>
      <div className="account-page">
        <aside className="account-tabs">
          <Link to="/mi-cuenta/pedidos" style={{ background: isOrders ? "#f1f4f8" : "none" }}>Mis Pedidos</Link>
          <Link to="/mi-cuenta" style={{ background: !isOrders ? "#f1f4f8" : "none" }}>Mi Perfil</Link>
          <button onClick={() => { logout(); navigate("/"); }} style={{ color: "#e31a22" }}>Cerrar Sesión</button>
        </aside>
        <section className="account-content">
          {isOrders ? (
            <Orders orders={orders} />
          ) : (
            <form className="profile-form" onSubmit={handleProfileUpdate}>
              <h1>Mi Perfil</h1>
              {saveMessage && <div className="alert" style={{ marginBottom: "12px", background: "#f0fdf4", color: "#166534", borderColor: "#bbf7d0" }}>{saveMessage}</div>}
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Nombres</label>
              <input value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} required />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Apellidos</label>
              <input value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} required />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Correo Electrónico</label>
              <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>Teléfono</label>
              <input value={editForm.phone} placeholder="Ej: 999888777" onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              <label style={{ fontSize: "14px", fontWeight: "bold" }}>DNI</label>
              <input value={editForm.dni} placeholder="Ej: 77766655" maxLength="8" onChange={(e) => setEditForm({ ...editForm, dni: e.target.value.replace(/\D/g, "").slice(0, 8) })} />
              <button className="primary" type="submit" style={{ marginTop: "14px" }}>Guardar Cambios</button>
            </form>
          )}
        </section>
      </div>
    </Layout>
  );
}

function Orders({ orders }) {
  const states = ["RECIBIDO", "PREPARANDO", "EN_CAMINO", "ENTREGADO"];
  if (!orders.length) return <EmptyState title="Aún no tienes pedidos" text="Cuando completes una compra, podrás seguir el avance desde aquí." />;
  return orders.map((order) => (
    <article className="order-card" key={order.id}>
      <h2 style={{ margin: 0 }}>Pedido #{order.id}</h2>
      <p style={{ margin: "4px 0 14px 0", color: "#666" }}>{order.saleDate?.slice(0, 10)} · Total: <strong>{money(order.totalAmount)}</strong></p>
      <div className="progress" style={{ marginBottom: "14px" }}>
        {states.map((state) => {
          const isDone = states.indexOf(state) <= states.indexOf(order.status);
          return (
            <span key={state} className={isDone ? "done" : ""}>
              {state.replace("_", " ")}
            </span>
          );
        })}
      </div>
      <div style={{ borderTop: "1px solid #edf0f5", paddingTop: "10px" }}>
        <strong style={{ display: "block", marginBottom: "6px", fontSize: "14px" }}>Eventos de Envío:</strong>
        {(order.events || []).map((event, index) => (
          <div key={index} style={{ fontSize: "12px", margin: "4px 0", color: "#444" }}>
            ⏱ {event.createdAt?.slice(0, 10)} {event.createdAt?.slice(11, 16)} - <strong>{event.status}</strong>: {event.message}
          </div>
        ))}
        {(!order.events || order.events.length === 0) && <small style={{ color: "#888" }}>Sin eventos registrados.</small>}
      </div>
    </article>
  ));
}

function EmptyState({ title, text }) {
  return <div className="empty"><Package /><h2>{title}</h2><p>{text}</p></div>;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/productos" element={<CatalogPage />} />
            <Route path="/producto/:id" element={<ProductDetailPage />} />
            <Route path="/carrito" element={<CartPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<LoginPage mode="register" />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/mi-cuenta" element={<AccountPage />} />
            <Route path="/mi-cuenta/pedidos" element={<AccountPage />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

createRoot(document.getElementById("root")).render(<App />);
