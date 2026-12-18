import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Search, Barcode, ArrowUpDown, X } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import ProductsTable from "@/components/Products/ProductsTable";
import ProductDetail from "@/components/Products/ProductDetail";
import ProductFormModal from "@/components/Products/ProductFormModal";
import ProductStatusModal from "@/components/Products/ProductStatusModal";
import { getBrands } from "@/services/brandService";
import { getCategories } from "@/services/categoryService";
import { getSuppliers } from "@/services/supplierService";
import {
  activateProduct,
  createProduct,
  deactivateProduct,
  getInternalProduct,
  getInternalProducts,
  updateProduct,
} from "@/services/productService";
import { lookupSerial } from "@/services/productUnitService";
import Pagination from "@/components/common/Pagination";

const initialForm = {
  name: "",
  description: "",
  sku: "",
  factoryCode: "",
  salePrice: "",
  costPrice: "",
  stock: "",
  minimumStock: "",
  categoryId: "",
  brandId: "",
  supplierId: "",
  discountPercent: 0,
  freeShipping: false,
  shippingCost: 0,
  requiresSerial: true,
  initialSerialNumbersText: "",
};

const getErrorMessage = (error, fallback) => {
  const data = error.response?.data;

  if (!data) return fallback;
  if (data.message) return data.message;

  const firstValidationMessage = Object.values(data)[0];
  return firstValidationMessage || fallback;
};

function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedProductView, setSelectedProductView] = useState(null);
  const [productToChange, setProductToChange] = useState(null);
  const [statusMode, setStatusMode] = useState("deactivate");
  const [form, setForm] = useState(initialForm);
  const [imageFile, setImageFile] = useState(null);
  const [additionalImageFiles, setAdditionalImageFiles] = useState([]);
  const [deleteImageIds, setDeleteImageIds] = useState([]);

  // Client-side filtering & search states
  const [searchQuery, setSearchQuery] = useState(
    () => sessionStorage.getItem("products_searchQuery") || ""
  );
  const [serialQuery, setSerialQuery] = useState("");
  const [serialLookupResult, setSerialLookupResult] = useState(null);
  const [serialLookupError, setSerialLookupError] = useState("");
  const [lookingUpSerial, setLookingUpSerial] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState(
    () => sessionStorage.getItem("products_categoryFilter") || "ALL"
  );
  const [stockFilter, setStockFilter] = useState(
    () => sessionStorage.getItem("products_stockFilter") || "ALL"
  );
  const [activeFilter, setActiveFilter] = useState(
    () => sessionStorage.getItem("products_activeFilter") || "ALL"
  );
  const [sortOrder, setSortOrder] = useState(
    () => sessionStorage.getItem("products_sortOrder") || "DEFAULT"
  );
  
  // Client pagination
  const [currentPage, setCurrentPage] = useState(
    () => Number(sessionStorage.getItem("products_currentPage")) || 0
  );
  const itemsPerPage = 8;

  // Persist filter states in sessionStorage
  useEffect(() => {
    sessionStorage.setItem("products_searchQuery", searchQuery);
    sessionStorage.setItem("products_categoryFilter", categoryFilter);
    sessionStorage.setItem("products_stockFilter", stockFilter);
    sessionStorage.setItem("products_activeFilter", activeFilter);
    sessionStorage.setItem("products_sortOrder", sortOrder);
    sessionStorage.setItem("products_currentPage", currentPage.toString());
  }, [searchQuery, categoryFilter, stockFilter, activeFilter, sortOrder, currentPage]);

  useEffect(() => {
    loadStaticData();
    loadProducts();
  }, []);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    setImageFile(file || null);
  };

  const handleAdditionalImagesChange = (event) => {
    const files = Array.from(event.target.files || []);
    setAdditionalImageFiles((prev) => [...prev, ...files]);
  };

  const handleRemoveNewAdditionalImage = (index) => {
    setAdditionalImageFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDeleteExistingImage = (id) => {
    setDeleteImageIds((prev) => [...prev, id]);
  };

  const loadStaticData = async () => {
    try {
      const [
        categoriesResponse,
        brandsResponse,
        suppliersResponse,
      ] = await Promise.all([
        getCategories(),
        getBrands(),
        getSuppliers(),
      ]);

      setCategories(categoriesResponse);
      setBrands(brandsResponse);
      setSuppliers(suppliersResponse);
    } catch (error) {
      console.error(error);
      setPageError("No se pudo cargar la informacion de categorias, marcas o proveedores");
    }
  };

  const loadProducts = async () => {
    setLoading(true);
    setPageError("");

    try {
      // Llamamos al listado completo de productos
      const productsResponse = await getInternalProducts();
      setProducts(Array.isArray(productsResponse) ? productsResponse : productsResponse.content || []);
    } catch (error) {
      console.error(error);
      setPageError("No se pudo cargar la informacion de productos");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => {
      const nextForm = { ...prev, [name]: value };

      if (name === "categoryId") {
        if (!value) {
          nextForm.brandId = "";
          nextForm.supplierId = "";
        } else {
          const category = categories.find((c) => Number(c.id) === Number(value));
          if (category) {
            const validBrandIds = category.brandIds || [];
            if (nextForm.brandId && !validBrandIds.includes(Number(nextForm.brandId))) {
              nextForm.brandId = "";
            }
            
            if (nextForm.supplierId) {
              const currentSupplier = suppliers.find((s) => Number(s.id) === Number(nextForm.supplierId));
              if (currentSupplier) {
                const validCategoryIds = currentSupplier.categoryIds || [];
                if (!validCategoryIds.includes(Number(value))) {
                  nextForm.supplierId = "";
                }
              }
            }
          }
        }
      }

      return nextForm;
    });
  };

  const handleCreate = () => {
    setSelectedProduct(null);
    setForm(initialForm);
    setImageFile(null);
    setAdditionalImageFiles([]);
    setDeleteImageIds([]);
    setFormError("");
    setShowForm(true);
  };

  const handleEdit = (product) => {
    setSelectedProduct(product);
    setForm({
      name: product.name,
      description: product.description,
      sku: product.sku,
      factoryCode: product.factoryCode || "",
      salePrice: product.regularPrice !== undefined && product.regularPrice !== null ? product.regularPrice : product.salePrice,
      costPrice: product.costPrice,
      stock: product.stock,
      minimumStock: product.minimumStock,
      categoryId: product.categoryId,
      brandId: product.brandId,
      supplierId: product.supplierId,
      discountPercent: product.discountPercent,
      freeShipping: product.freeShipping,
      shippingCost: product.shippingCost ?? 0,
      requiresSerial: product.requiresSerial ?? true,
      initialSerialNumbersText: "",
    });
    setImageFile(null);
    setAdditionalImageFiles([]);
    setDeleteImageIds([]);
    setFormError("");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedProduct(null);
    setForm(initialForm);
    setImageFile(null);
    setAdditionalImageFiles([]);
    setDeleteImageIds([]);
    setFormError("");
  };

  const handleViewDetails = (product) => {
    setSelectedProductView(product);
  };

  const handleBackToTable = () => {
    setSelectedProductView(null);
    loadProducts();
  };

  const handleRefreshSelectedProduct = async () => {
    await loadProducts();
    if (!selectedProductView) return;
    try {
      const fresh = await getInternalProduct(selectedProductView.id);
      setSelectedProductView(fresh);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSerialLookup = async (e) => {
    e.preventDefault();
    if (!serialQuery.trim()) return;
    setLookingUpSerial(true);
    setSerialLookupError("");
    setSerialLookupResult(null);
    try {
      const unit = await lookupSerial(serialQuery.trim());
      setSerialLookupResult(unit);
    } catch (err) {
      setSerialLookupError(err?.response?.data?.message || "Número de serie no encontrado.");
    } finally {
      setLookingUpSerial(false);
    }
  };

  const handleActivate = (product) => {
    setProductToChange(product);
    setStatusMode("activate");
    setConfirmError("");
  };

  const handleDeactivate = (product) => {
    setProductToChange(product);
    setStatusMode("deactivate");
    setConfirmError("");
  };

  const handleCancelStatus = () => {
    setProductToChange(null);
    setConfirmError("");
  };

  const confirmStatusChange = async () => {
    if (!productToChange) return;

    setSaving(true);
    setConfirmError("");

    try {
      const updated =
        statusMode === "activate"
          ? await activateProduct(productToChange.id)
          : await deactivateProduct(productToChange.id);

      await loadProducts();
      // Si estamos en la vista de detalle y cambiamos el estado, actualizamos el producto en la vista
      if (selectedProductView && selectedProductView.id === productToChange.id) {
        setSelectedProductView(updated || { ...selectedProductView, active: statusMode === "activate" });
      }
      setProductToChange(null);
    } catch (error) {
      console.error(error);
      setConfirmError(
        getErrorMessage(error, "No se pudo actualizar el estado del producto"),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    const { initialSerialNumbersText, ...payloadForm } = form;
    if (!selectedProduct && form.requiresSerial && Number(form.stock) > 0) {
      const parsedSerials = String(initialSerialNumbersText || "")
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const expectedQty = Number(form.stock);
      if (parsedSerials.length !== expectedQty) {
        setFormError(
          `Si registras stock inicial (${expectedQty}) con control de S/N activo, ingresa o genera los ${expectedQty} números de serie (ingresados: ${parsedSerials.length}), o crea el producto con stock 0.`
        );
        setSaving(false);
        return;
      }
      const upperSet = new Set(parsedSerials.map((s) => s.toUpperCase()));
      if (upperSet.size !== parsedSerials.length) {
        setFormError("Hay números de serie iniciales duplicados. Cada unidad debe tener un S/N único.");
        setSaving(false);
        return;
      }
      payloadForm.initialSerialNumbers = parsedSerials;
    }

    const data = new FormData();
    data.append(
      "data",
      new Blob([JSON.stringify(payloadForm)], { type: "application/json" }),
    );

    if (imageFile) {
      data.append("image", imageFile);
    }

    if (additionalImageFiles.length > 0) {
      additionalImageFiles.forEach((file) => {
        data.append("additionalImages", file);
      });
    }

    if (deleteImageIds.length > 0) {
      deleteImageIds.forEach((id) => {
        data.append("deleteImageIds", id);
      });
    }

    try {
      let savedProduct;
      if (selectedProduct) {
        savedProduct = await updateProduct(selectedProduct.id, data);
        // Actualizar inmediatamente el producto en la lista sin recargar
        setProducts((prev) =>
          prev.map((p) => (p.id === savedProduct.id ? savedProduct : p))
        );
        // Si estamos viendo el detalle de ese producto, actualizarlo también
        if (selectedProductView && selectedProductView.id === savedProduct.id) {
          setSelectedProductView(savedProduct);
        }
      } else {
        savedProduct = await createProduct(data);
        // Agregar el nuevo producto al inicio de la lista
        setProducts((prev) => [savedProduct, ...prev]);
      }

      setShowForm(false);
      setSelectedProduct(null);
      setForm(initialForm);
      setImageFile(null);
      setAdditionalImageFiles([]);
      setDeleteImageIds([]);
    } catch (error) {
      console.error(error);
      setFormError(
        getErrorMessage(error, "Error al guardar la información del producto"),
      );
    } finally {
      setSaving(false);
    }
  };

  // Filtrado de productos del lado del cliente
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // 1. Filtro por búsqueda (Nombre o SKU/Serie)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p =>
        p.name?.toLowerCase().includes(query) ||
        p.sku?.toLowerCase().includes(query)
      );
    }

    // 2. Filtro por Categoría
    if (categoryFilter !== "ALL") {
      result = result.filter(p => Number(p.categoryId) === Number(categoryFilter));
    }

    // 3. Filtro por Stock
    if (stockFilter === "CRITICAL") {
      result = result.filter(p => p.stock <= p.minimumStock);
    } else if (stockFilter === "OUT_OF_STOCK") {
      result = result.filter(p => p.stock === 0);
    } else if (stockFilter === "NORMAL") {
      result = result.filter(p => p.stock > p.minimumStock);
    }

    // 4. Filtro por Estado Activo
    if (activeFilter === "ACTIVE") {
      result = result.filter(p => p.active);
    } else if (activeFilter === "INACTIVE") {
      result = result.filter(p => !p.active);
    }

    // 5. Ordenamiento (por defecto: activos primero y con stock disponible primero)
    if (sortOrder === "A-Z") {
      result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    } else if (sortOrder === "Z-A") {
      result.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
    } else if (sortOrder === "STOCK-DESC") {
      result.sort((a, b) => (b.stock || 0) - (a.stock || 0));
    } else if (sortOrder === "STOCK-ASC") {
      result.sort((a, b) => (a.stock || 0) - (b.stock || 0));
    } else if (sortOrder === "INACTIVE-FIRST") {
      result.sort(
        (a, b) =>
          Number(Boolean(a.active)) - Number(Boolean(b.active)) ||
          (a.stock || 0) - (b.stock || 0)
      );
    } else {
      result.sort(
        (a, b) =>
          Number(Boolean(b.active)) - Number(Boolean(a.active)) ||
          Number((b.stock || 0) > 0) - Number((a.stock || 0) > 0) ||
          (a.id || 0) - (b.id || 0)
      );
    }

    return result;
  }, [products, searchQuery, categoryFilter, stockFilter, activeFilter, sortOrder]);

  // Paginación de productos del lado del cliente
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage) || 1;

  const paginatedProducts = useMemo(() => {
    const start = currentPage * itemsPerPage;
    return filteredProducts.slice(start, start + itemsPerPage);
  }, [filteredProducts, currentPage]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(0);
  };

  const handleCategoryFilterChange = (e) => {
    setCategoryFilter(e.target.value);
    setCurrentPage(0);
  };

  const handleStockFilterChange = (e) => {
    setStockFilter(e.target.value);
    setCurrentPage(0);
  };

  const handleActiveFilterChange = (e) => {
    setActiveFilter(e.target.value);
    setCurrentPage(0);
  };

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <PageHeader
          title="Productos"
          description="Gestiona la información, fotos, marcas y stock de los productos tecnológicos."
        />
      </motion.div>

      <div className="flex flex-col gap-4">
        {/* Barra de Filtros y Búsqueda */}
        {!selectedProductView && (
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 flex-1">
              
              {/* Buscador de Nombre o SKU */}
              <div className="relative min-w-[240px] flex-1">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Search size={16} />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  placeholder="Buscar por nombre o código SKU..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              {/* Filtro por Categoría */}
              <div className="flex items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={handleCategoryFilterChange}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
                >
                  <option value="ALL">Todas las Categorías</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filtro por Stock */}
              <div className="flex items-center gap-2">
                <select
                  value={stockFilter}
                  onChange={handleStockFilterChange}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
                >
                  <option value="ALL">Todos los Niveles de Stock</option>
                  <option value="NORMAL">Stock Normal</option>
                  <option value="CRITICAL">Stock Crítico (Bajo Mínimo)</option>
                  <option value="OUT_OF_STOCK">Agotado (Sin Stock)</option>
                </select>
              </div>

              {/* Filtro por Estado */}
              <div className="flex items-center gap-2">
                <select
                  value={activeFilter}
                  onChange={handleActiveFilterChange}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
                >
                  <option value="ALL">Todos los Estados</option>
                  <option value="ACTIVE">Activos</option>
                  <option value="INACTIVE">Inactivos</option>
                </select>
              </div>

              {/* Ordenamiento alfabético */}
              <div className="flex items-center gap-2">
                <span className="text-slate-400">
                  <ArrowUpDown size={15} />
                </span>
                <select
                  value={sortOrder}
                  onChange={(e) => { setSortOrder(e.target.value); setCurrentPage(0); }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
                >
                  <option value="DEFAULT">Activos y con stock primero</option>
                  <option value="STOCK-DESC">Mayor a menor stock</option>
                  <option value="STOCK-ASC">Menor a mayor stock</option>
                  <option value="INACTIVE-FIRST">Inactivos primero</option>
                  <option value="A-Z">Nombre (A - Z)</option>
                  <option value="Z-A">Nombre (Z - A)</option>
                </select>
              </div>
              {/* Buscador por Número de Serie (S/N) */}
              <form onSubmit={handleSerialLookup} className="flex items-center gap-2">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Barcode size={15} />
                  </span>
                  <input
                    type="text"
                    value={serialQuery}
                    onChange={(e) => setSerialQuery(e.target.value)}
                    placeholder="Rastrear S/N único..."
                    className="w-44 pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={lookingUpSerial || !serialQuery.trim()}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  {lookingUpSerial ? "..." : "Rastrear"}
                </button>
              </form>
            </div>

            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-slate-800 transition cursor-pointer"
            >
              <Plus size={18} />
              Nuevo producto
            </button>
          </div>
        )}

        {serialLookupError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 flex items-center justify-between">
            <span>{serialLookupError}</span>
            <button type="button" onClick={() => setSerialLookupError("")}><X size={14} /></button>
          </div>
        )}

        {serialLookupResult && (
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-900 px-3 py-0.5 text-[11px] font-mono font-bold text-white">
                  S/N: {serialLookupResult.serialNumber}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                  {serialLookupResult.status}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {serialLookupResult.productName}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                <strong>Origen:</strong>{" "}
                {serialLookupResult.supplierOrderId
                  ? `${serialLookupResult.supplierName || "Proveedor"} · ORD-${String(serialLookupResult.supplierOrderId).padStart(6, "0")}`
                  : serialLookupResult.notes || "Registro manual"}
                {" · "}
                <strong>Venta:</strong>{" "}
                {serialLookupResult.saleId
                  ? `${serialLookupResult.clientName || "Cliente"} (${serialLookupResult.receiptCode || `#${serialLookupResult.saleId}`})`
                  : "Aún en almacén"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSerialLookupResult(null)}
              className="self-start md:self-center text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {pageError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {pageError}
          </div>
        )}

        {selectedProductView ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32 }}
            className="space-y-6"
          >
            <ProductDetail
              product={selectedProductView}
              onBack={handleBackToTable}
              onEdit={handleEdit}
              onActivate={handleActivate}
              onDeactivate={handleDeactivate}
              onRefreshProduct={handleRefreshSelectedProduct}
            />
          </motion.div>
        ) : (
          <>
            <ProductsTable
              products={paginatedProducts}
              loading={loading}
              onViewDetails={handleViewDetails}
              onActivate={handleActivate}
              onDeactivate={handleDeactivate}
            />
            {totalPages > 1 && (
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            )}
          </>
        )}
      </div>

      {showForm && (
        <ProductFormModal
          selectedProduct={selectedProduct}
          form={form}
          categories={categories}
          brands={brands}
          suppliers={suppliers}
          error={formError}
          saving={saving}
          onChange={handleChange}
          onImageChange={handleImageChange}
          imageFile={imageFile}
          additionalImageFiles={additionalImageFiles}
          deleteImageIds={deleteImageIds}
          onAdditionalImagesChange={handleAdditionalImagesChange}
          onRemoveNewAdditionalImage={handleRemoveNewAdditionalImage}
          onDeleteExistingImage={handleDeleteExistingImage}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
        />
      )}

      {productToChange && (
        <ProductStatusModal
          product={productToChange}
          mode={statusMode}
          error={confirmError}
          saving={saving}
          onCancel={handleCancelStatus}
          onConfirm={confirmStatusChange}
        />
      )}
    </div>
  );
}

export default ProductsPage;
