import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Search, ArrowUpDown } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";

import CategoriesTable from "@/components/Categories/CategoriesTable";
import CategoryFormModal from "@/components/Categories/CategoryFormModal";
import CategoryStatusModal from "@/components/Categories/CategoryStatusModal";

import {
  activateCategory,
  createCategory,
  deactivateCategory,
  getCategories,
  updateCategory,
} from "@/services/categoryService";
import { getBrands } from "@/services/brandService";

const initialForm = {
  name: "",
  brandIds: [],
};

const getErrorMessage = (error, fallback) => {
  const data = error.response?.data;

  if (!data) return fallback;
  if (data.message) return data.message;

  const firstValidationMessage = Object.values(data)[0];

  return firstValidationMessage || fallback;
};

function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryToChange, setCategoryToChange] = useState(null);
  const [statusMode, setStatusMode] = useState("deactivate");
  const [brands, setBrands] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [imageFile, setImageFile] = useState(null);

  // Search and client pagination states
  const [searchQuery, setSearchQuery] = useState(
    () => sessionStorage.getItem("categories_searchQuery") || ""
  );
  const [sortOrder, setSortOrder] = useState(
    () => sessionStorage.getItem("categories_sortOrder") || "DEFAULT"
  );
  const [currentPage, setCurrentPage] = useState(
    () => Number(sessionStorage.getItem("categories_currentPage")) || 0
  );
  const itemsPerPage = 8;

  // Persist filter states in sessionStorage
  useEffect(() => {
    sessionStorage.setItem("categories_searchQuery", searchQuery);
    sessionStorage.setItem("categories_sortOrder", sortOrder);
    sessionStorage.setItem("categories_currentPage", currentPage.toString());
  }, [searchQuery, sortOrder, currentPage]);

  useEffect(() => {
    loadCategories();
    loadBrands();
  }, []);

  const loadBrands = async () => {
    try {
      const data = await getBrands();
      setBrands(data);
    } catch (error) {
      console.error("Error al cargar las marcas:", error);
    }
  };

  const loadCategories = async () => {
    setLoading(true);
    setPageError("");

    try {
      // Cargamos todas las categorías
      const data = await getCategories();
      setCategories(Array.isArray(data) ? data : data.content || []);
    } catch (error) {
      console.error(error);
      setPageError(
        "No se pudo cargar la lista de categorias",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCreate = () => {
    setSelectedCategory(null);
    setForm(initialForm);
    setImageFile(null);
    setFormError("");
    setShowForm(true);
  };

  const handleEdit = (category) => {
    setSelectedCategory(category);
    setForm({
      name: category.name,
      brandIds: category.brandIds || [],
    });
    setImageFile(null);
    setFormError("");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedCategory(null);
    setForm(initialForm);
    setImageFile(null);
    setFormError("");
  };

  const handleDeactivate = (category) => {
    setCategoryToChange(category);
    setStatusMode("deactivate");
    setConfirmError("");
  };

  const handleActivate = (category) => {
    setCategoryToChange(category);
    setStatusMode("activate");
    setConfirmError("");
  };

  const handleCancelStatus = () => {
    setCategoryToChange(null);
    setConfirmError("");
  };

  const confirmStatusChange = async () => {
    if (!categoryToChange) return;

    setSaving(true);
    setConfirmError("");

    try {
      if (statusMode === "activate") {
        await activateCategory(categoryToChange.id);
      } else {
        await deactivateCategory(categoryToChange.id);
      }

      await loadCategories();
      setCategoryToChange(null);
    } catch (error) {
      console.error(error);
      setConfirmError(
        getErrorMessage(
          error,
          "No se pudo actualizar el estado de la categoria",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleBrandToggle = (brandId) => {
    setForm((prev) => {
      const isSelected = prev.brandIds.includes(brandId);
      const newBrandIds = isSelected
        ? prev.brandIds.filter((id) => id !== brandId)
        : [...prev.brandIds, brandId];
      return { ...prev, brandIds: newBrandIds };
    });
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    setImageFile(file || null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    const data = new FormData();
    data.append(
      "category",
      new Blob([JSON.stringify(form)], { type: "application/json" }),
    );
    if (imageFile) {
      data.append("image", imageFile);
    }

    try {
      if (selectedCategory) {
        await updateCategory(selectedCategory.id, data);
      } else {
        await createCategory(data);
      }

      await loadCategories();
      setShowForm(false);
      setSelectedCategory(null);
      setForm(initialForm);
      setImageFile(null);
    } catch (error) {
      console.error(error);
      setFormError(
        getErrorMessage(
          error,
          "Error al guardar la informacion de la categoria",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  // Filtrado de categorías
  const filteredCategories = useMemo(() => {
    let result = [...categories];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(c =>
        c.name?.toLowerCase().includes(query) ||
        c.id.toString().includes(query)
      );
    }

    // Ordenamiento alfabético o ID
    if (sortOrder === "A-Z") {
      result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    } else if (sortOrder === "Z-A") {
      result.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
    }

    return result;
  }, [categories, searchQuery, sortOrder]);

  // Paginación
  const totalPages = Math.ceil(filteredCategories.length / itemsPerPage) || 1;

  const paginatedCategories = useMemo(() => {
    const start = currentPage * itemsPerPage;
    return filteredCategories.slice(start, start + itemsPerPage);
  }, [filteredCategories, currentPage]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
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
          title="Categorías"
          description="Gestiona las categorías de los productos tecnológicos y sus marcas asociadas."
        />
      </motion.div>

      <div className="flex flex-col gap-4">
        {/* Barra de búsqueda y botón */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 flex-1">
            <div className="relative min-w-[280px] flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search size={16} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Buscar categoría por nombre o ID..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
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
                <option value="DEFAULT">Sin ordenar (Por defecto)</option>
                <option value="A-Z">Nombre (A - Z)</option>
                <option value="Z-A">Nombre (Z - A)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-slate-800 transition cursor-pointer"
          >
            <Plus size={18} />
            Nueva categoría
          </button>
        </div>

        {pageError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {pageError}
          </div>
        )}

        <CategoriesTable
          categories={paginatedCategories}
          loading={loading}
          onEdit={handleEdit}
          onDeactivate={handleDeactivate}
          onActivate={handleActivate}
        />
        
        {totalPages > 1 && (
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {showForm && (
        <CategoryFormModal
          selectedCategory={selectedCategory}
          form={form}
          brands={brands}
          error={formError}
          saving={saving}
          onChange={handleChange}
          onBrandToggle={handleBrandToggle}
          onImageChange={handleImageChange}
          imageFile={imageFile}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
        />
      )}

      {categoryToChange && (
        <CategoryStatusModal
          category={categoryToChange}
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

export default CategoriesPage;