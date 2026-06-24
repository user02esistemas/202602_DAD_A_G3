import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";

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
  getProducts,
  updateProduct,
} from "@/services/productService";
import Pagination from "@/components/common/Pagination";

const initialForm = {
  name: "",
  description: "",
  sku: "",
  salePrice: "",
  costPrice: "",
  stock: "",
  minimumStock: "",
  categoryId: "",
  brandId: "",
  supplierId: "",
  discountPercent: 0,
  freeShipping: false,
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
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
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

  useEffect(() => {
    loadStaticData();
  }, []);

  useEffect(() => {
    loadProducts();
  }, [page]);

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
      const productsResponse = await getProducts(page);
      setProducts(productsResponse.content);
      setTotalPages(productsResponse.totalPages);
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
              if (currentSupplier && (!currentSupplier.categoryIds || !currentSupplier.categoryIds.includes(Number(value)))) {
                nextForm.supplierId = "";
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
      name: product.name || "",
      description: product.description || "",
      sku: product.sku || "",
      salePrice: product.regularPrice || product.salePrice || "",
      costPrice: product.costPrice || "",
      stock: product.stock || "",
      minimumStock: product.minimumStock || "",
      categoryId: product.categoryId || "",
      brandId: product.brandId || "",
      supplierId: product.supplierId || "",
      discountPercent: product.discountPercent !== undefined ? product.discountPercent : 0,
      freeShipping: product.freeShipping === true || product.freeShipping === "true",
    });
    setImageFile(null);
    setAdditionalImageFiles([]);
    setDeleteImageIds([]);
    setFormError("");
    setShowForm(true);
  };

  const handleViewDetails = (product) => {
    setSelectedProductView(product);
  };

  const handleBackToTable = () => {
    setSelectedProductView(null);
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

  const handleDeactivate = (product) => {
    setProductToChange(product);
    setStatusMode("deactivate");
    setConfirmError("");
  };

  const handleActivate = (product) => {
    setProductToChange(product);
    setStatusMode("activate");
    setConfirmError("");
  };

  const handleCancelStatus = () => {
    setProductToChange(null);
    setConfirmError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      const payload = {
        name: form.name?.trim() || "",
        description: form.description?.trim() || null,
        sku: form.sku?.trim() || "",

        salePrice: Number(form.salePrice),
        costPrice: Number(form.costPrice),

        stock: Number(form.stock),
        minimumStock: Number(form.minimumStock),

        categoryId: Number(form.categoryId),
        brandId: Number(form.brandId),

        supplierId: form.supplierId ? Number(form.supplierId) : null,
        deleteImageIds: deleteImageIds,
        discountPercent: Number(form.discountPercent || 0),
        freeShipping: form.freeShipping === true || form.freeShipping === "true",
      };
      const formData = new FormData();

      formData.append(
        "data",
        new Blob([JSON.stringify(payload)], {
          type: "application/json",
        }),
      );

      if (imageFile) {
        formData.append("image", imageFile);
      }

      if (additionalImageFiles && additionalImageFiles.length > 0) {
        additionalImageFiles.forEach((file) => {
          formData.append("additionalImages", file);
        });
      }

      if (selectedProduct) {
        const updated = await updateProduct(selectedProduct.id, formData);
        if (selectedProductView && selectedProductView.id === updated.id) {
          setSelectedProductView(updated);
        }
      } else {
        await createProduct(formData);
      }

      await loadProducts();
      handleCloseForm();
    } catch (error) {
      console.error(error);
      setFormError(getErrorMessage(error, "Error al guardar el producto"));
    } finally {
      setSaving(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!productToChange) return;

    setSaving(true);
    setConfirmError("");

    try {
      if (statusMode === "activate") {
        await activateProduct(productToChange.id);
      } else {
        await deactivateProduct(productToChange.id);
      }

      await loadProducts();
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

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <PageHeader
          title="Productos"
          description="Gestiona los productos con categorías, marcas y proveedores"
        />
      </motion.div>

      <div className="flex flex-col gap-4">
        {!selectedProductView ? (
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 font-semibold text-white shadow-lg transition hover:bg-slate-800"
            >
              <Plus size={18} />
              Nuevo producto
            </button>
          </div>
        ) : null}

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
              onDeactivate={handleDeactivate}
            />
          </motion.div>
        ) : (
          <>
            <ProductsTable
              products={products}
              loading={loading}
              onViewDetails={handleViewDetails}
            />
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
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
