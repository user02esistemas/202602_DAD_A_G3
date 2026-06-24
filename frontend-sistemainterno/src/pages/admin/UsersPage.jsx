import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import api from "@/services/api";
import {
  getUsers,
  createUser,
  updateUser,
  deactivateUser,
  activateUser,
} from "@/services/userService";
import UsersTable from "../../components/Users/UsersTable";
import UserFormModal from "../../components/Users/UserFormModal";
import ConfirmDeactivateModal from "../../components/Users/ConfirmDeactivateModal";
import ConfirmActivateModal from "../../components/Users/ConfirmActivateModal";
import Pagination from "@/components/common/Pagination";

const initialForm = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  roleId: "",
};

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userToDeactivate, setUserToDeactivate] = useState(null);
  const [userToActivate, setUserToActivate] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showActivateConfirm, setShowActivateConfirm] = useState(false);
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    loadRoles();
  }, []);

  useEffect(() => {
    loadUsers();
  }, [page]);

  const loadRoles = async () => {
    try {
      const rolesData = await api.get("/roles").then((res) => res.data);
      setRoles(rolesData);
    } catch (err) {
      console.error(err);
      setPageError("No se pudo cargar la lista de roles");
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    setPageError("");

    try {
      const data = await getUsers(page);
      setUsers(data.content);
      setTotalPages(data.totalPages);
    } catch (err) {
      console.error(err);
      setPageError("No se pudo cargar la lista de usuarios");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreate = () => {
    setSelectedUser(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const handleEdit = (user) => {
    setSelectedUser(user);
    setForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      password: "",
      roleId: user.roleId,
    });
    setFormError("");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedUser(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleDeactivate = (user) => {
    setUserToDeactivate(user);
    setConfirmError("");
    setShowConfirm(true);
  };

  const handleActivate = (user) => {
    setUserToActivate(user);
    setConfirmError("");
    setShowActivateConfirm(true);
  };

  const confirmActivate = async () => {
    if (!userToActivate) return;

    setSaving(true);
    setConfirmError("");

    try {
      await activateUser(userToActivate.id);
      await loadUsers();
      setShowActivateConfirm(false);
      setUserToActivate(null);
    } catch (err) {
      console.error(err);
      setConfirmError(
        err.response?.data?.message || "No se pudo activar el usuario",
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDeactivate = async () => {
    if (!userToDeactivate) return;

    setSaving(true);
    setConfirmError("");

    try {
      await deactivateUser(userToDeactivate.id);
      await loadUsers();
      setShowConfirm(false);
      setUserToDeactivate(null);
    } catch (err) {
      console.error(err);
      setConfirmError(
        err.response?.data?.message || "No se pudo inactivar el usuario",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    // Validaciones frontend
    if (!form.roleId) {
      setFormError("Debes seleccionar un rol");
      return;
    }
    if (!selectedUser && !form.password) {
      setFormError("La contraseña es obligatoria para crear un usuario");
      return;
    }
    if (form.password && form.password.length < 6) {
      setFormError("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      const payload = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        roleId: Number(form.roleId),
      };

      if (form.password) {
        payload.password = form.password;
      }

      if (selectedUser) {
        await updateUser(selectedUser.id, payload);
      } else {
        await createUser(payload);
      }

      await loadUsers();
      setShowForm(false);
      setSelectedUser(null);
      setForm(initialForm);
    } catch (err) {
      console.error(err);
      setFormError(
        err.response?.data?.message || "Error al guardar el usuario",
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
          title="Usuarios"
          description="Gestiona la creación, edición y estado de los usuarios"
        />
      </motion.div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <button
            type="button"
            onClick={handleCreate}
            className="
              inline-flex
              items-center
              gap-2
              rounded-2xl
              bg-slate-900
              px-5
              py-3
              text-white
              font-semibold
              shadow-lg
              hover:bg-slate-800
              transition
            "
          >
            <Plus size={18} />
            Nuevo usuario
          </button>
        </div>

        {pageError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {pageError}
          </div>
        )}

        <UsersTable
          users={users}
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
        <UserFormModal
          selectedUser={selectedUser}
          form={form}
          roles={roles}
          error={formError}
          saving={saving}
          onChange={handleChange}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
        />
      )}

      {showConfirm && (
        <ConfirmDeactivateModal
          userToDeactivate={userToDeactivate}
          error={confirmError}
          saving={saving}
          onCancel={() => {
            setShowConfirm(false);
            setUserToDeactivate(null);
            setConfirmError("");
          }}
          onConfirm={confirmDeactivate}
        />
      )}

      {showActivateConfirm && (
        <ConfirmActivateModal
          userToActivate={userToActivate}
          error={confirmError}
          saving={saving}
          onCancel={() => {
            setShowActivateConfirm(false);
            setUserToActivate(null);
            setConfirmError("");
          }}
          onConfirm={confirmActivate}
        />
      )}
    </div>
  );
}

export default UsersPage;
