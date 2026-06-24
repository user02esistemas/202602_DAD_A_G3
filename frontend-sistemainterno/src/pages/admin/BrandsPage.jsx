import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import BrandsTable from "@/components/Brands/BrandsTable";
import BrandFormModal from "@/components/Brands/BrandFormModal";
import BrandStatusModal from "@/components/Brands/BrandStatusModal";
import {
  activateBrand,
  createBrand,
  deactivateBrand,
  getBrands,
  updateBrand,
} from "@/services/brandService";
import Pagination from "@/components/common/Pagination";

const initialForm = {
  name: "",
};

const getErrorMessage = (error, fallback) => {
  const data = error.response?.data;

  if (!data) return fallback;
  if (data.message) return data.message;

  const firstValidationMessage = Object.values(data)[0];
  return firstValidationMessage || fallback;
};

function BrandsPage() {
  const [brands, setBrands] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [brandToChange, setBrandToChange] = useState(null);
  const [statusMode, setStatusMode] = useState("deactivate");
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    loadBrands();
  }, [page]);

  const loadBrands = async () => {
    setLoading(true);
    setPageError("");

    try {
      const data = await getBrands(page);
      setBrands(data.content);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error(error);
      setPageError("No se pudo cargar la lista de marcas");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreate = () => {
    setSelectedBrand(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const handleEdit = (brand) => {
    setSelectedBrand(brand);
    setForm({ name: brand.name || "" });
    setFormError("");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedBrand(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleDeactivate = (brand) => {
    setBrandToChange(brand);
    setStatusMode("deactivate");
    setConfirmError("");
  };

  const handleActivate = (brand) => {
    setBrandToChange(brand);
    setStatusMode("activate");
    setConfirmError("");
  };

  const handleCancelStatus = () => {
    setBrandToChange(null);
    setConfirmError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      const payload = {
        name: form.name.trim(),
      };

      if (selectedBrand) {
        await updateBrand(selectedBrand.id, payload);
      } else {
        await createBrand(payload);
      }

      await loadBrands();
      handleCloseForm();
    } catch (error) {
      console.error(error);
      setFormError(getErrorMessage(error, "Error al guardar la marca"));
    } finally {
      setSaving(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!brandToChange) return;

    setSaving(true);
    setConfirmError("");

    try {
      if (statusMode === "activate") {
        await activateBrand(brandToChange.id);
      } else {
        await deactivateBrand(brandToChange.id);
      }

      await loadBrands();
      setBrandToChange(null);
    } catch (error) {
      console.error(error);
      setConfirmError(
        getErrorMessage(error, "No se pudo actualizar el estado de la marca"),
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
          title="Marcas"
          description="Gestiona las marcas para clasificar los productos"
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
            Nueva marca
          </button>
        </div>

        {pageError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {pageError}
          </div>
        )}

        <BrandsTable
          brands={brands}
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
        <BrandFormModal
          selectedBrand={selectedBrand}
          form={form}
          error={formError}
          saving={saving}
          onChange={handleChange}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
        />
      )}

      {brandToChange && (
        <BrandStatusModal
          brand={brandToChange}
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

export default BrandsPage;
