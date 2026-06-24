import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import SupplierFormModal from "@/components/Suppliers/SupplierFormModal";
import SupplierStatusModal from "@/components/Suppliers/SupplierStatusModal";
import SuppliersTable from "@/components/Suppliers/SuppliersTable";
import {
  activateSupplier,
  createSupplier,
  deactivateSupplier,
  getSuppliers,
  updateSupplier,
} from "@/services/supplierService";
import { getCategories } from "@/services/categoryService";
import Pagination from "@/components/common/Pagination";

const initialForm = {
  businessName: "",
  taxId: "",
  contactName: "",
  phone: "",
  email: "",
  address: "",
  categoryIds: [],
};

const getErrorMessage = (error, fallback) => {
  const data = error.response?.data;

  if (!data) return fallback;
  if (data.message) return data.message;

  const firstValidationMessage = Object.values(data)[0];
  return firstValidationMessage || fallback;
};

function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierToChange, setSupplierToChange] = useState(null);
  const [statusMode, setStatusMode] = useState("deactivate");
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    loadSuppliers();
    loadCategories();
  }, [page]);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (error) {
      console.error("Error al cargar categorias", error);
    }
  };

  const loadSuppliers = async () => {
    setLoading(true);
    setPageError("");

    try {
      const data = await getSuppliers(page);
      setSuppliers(data.content);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error(error);
      setPageError("No se pudo cargar la lista de proveedores");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCategoryToggle = (categoryId) => {
    setForm((prev) => {
      const isSelected = prev.categoryIds.includes(categoryId);
      const newCategoryIds = isSelected
        ? prev.categoryIds.filter((id) => id !== categoryId)
        : [...prev.categoryIds, categoryId];
      return { ...prev, categoryIds: newCategoryIds };
    });
  };

  const handleCreate = () => {
    setSelectedSupplier(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const handleEdit = (supplier) => {
    setSelectedSupplier(supplier);
    setForm({
      businessName: supplier.businessName || "",
      taxId: supplier.taxId || "",
      contactName: supplier.contactName || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      categoryIds: supplier.categoryIds || [],
    });
    setFormError("");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedSupplier(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleDeactivate = (supplier) => {
    setSupplierToChange(supplier);
    setStatusMode("deactivate");
    setConfirmError("");
  };

  const handleActivate = (supplier) => {
    setSupplierToChange(supplier);
    setStatusMode("activate");
    setConfirmError("");
  };

  const handleCancelStatus = () => {
    setSupplierToChange(null);
    setConfirmError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      const payload = {
        businessName: form.businessName.trim(),
        taxId: form.taxId.trim() || null,
        contactName: form.contactName.trim() || null,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        categoryIds: form.categoryIds,
      };

      if (selectedSupplier) {
        await updateSupplier(selectedSupplier.id, payload);
      } else {
        await createSupplier(payload);
      }

      await loadSuppliers();
      handleCloseForm();
    } catch (error) {
      console.error(error);
      setFormError(getErrorMessage(error, "Error al guardar el proveedor"));
    } finally {
      setSaving(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!supplierToChange) return;

    setSaving(true);
    setConfirmError("");

    try {
      if (statusMode === "activate") {
        await activateSupplier(supplierToChange.id);
      } else {
        await deactivateSupplier(supplierToChange.id);
      }

      await loadSuppliers();
      setSupplierToChange(null);
    } catch (error) {
      console.error(error);
      setConfirmError(
        getErrorMessage(error, "No se pudo actualizar el estado del proveedor"),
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
          title="Proveedores"
          description="Gestiona los proveedores que abastecen los productos"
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
            Nuevo proveedor
          </button>
        </div>

        {pageError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {pageError}
          </div>
        )}

        <SuppliersTable
          suppliers={suppliers}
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
        <SupplierFormModal
          selectedSupplier={selectedSupplier}
          form={form}
          categories={categories}
          error={formError}
          saving={saving}
          onChange={handleChange}
          onCategoryToggle={handleCategoryToggle}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
        />
      )}

      {supplierToChange && (
        <SupplierStatusModal
          supplier={supplierToChange}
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

export default SuppliersPage;
