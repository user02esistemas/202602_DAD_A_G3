import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";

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
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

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

  useEffect(() => {
    loadCategories();
    loadBrands();
  }, [page]);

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
      const data = await getCategories(page);

      setCategories(data.content);
      setTotalPages(data.totalPages);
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
      name: category.name || "",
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

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
    }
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

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      const payload = {
        name: form.name.trim(),
        brandIds: form.brandIds || [],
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

      if (selectedCategory) {
        await updateCategory(
          selectedCategory.id,
          formData,
        );
      } else {
        await createCategory(formData);
      }

      await loadCategories();
      handleCloseForm();
    } catch (error) {
      console.error(error);

      setFormError(
        getErrorMessage(
          error,
          "Error al guardar la categoria",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleBrandToggle = (brandId, checked) => {
    setForm((prev) => {
      const brandIds = prev.brandIds || [];
      const updated = checked
        ? [...brandIds, brandId]
        : brandIds.filter((id) => id !== brandId);
      return { ...prev, brandIds: updated };
    });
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

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <PageHeader
          title="Categorias"
          description="Gestiona las categorias para organizar los productos"
        />
      </motion.div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 font-semibold text-white shadow-lg transition hover:bg-slate-800"
          >
            <Plus size={18} />
            Nueva categoria
          </button>
        </div>

        {pageError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {pageError}
          </div>
        )}

        <CategoriesTable
          categories={categories}
          loading={loading}
          onEdit={handleEdit}
          onDeactivate={handleDeactivate}
          onActivate={handleActivate}
        />

        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </div>

      {showForm && (
        <CategoryFormModal
          selectedCategory={selectedCategory}
          form={form}
          brands={brands}
          onBrandToggle={handleBrandToggle}
          error={formError}
          saving={saving}
          imageFile={imageFile}
          onImageChange={handleImageChange}
          onChange={handleChange}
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