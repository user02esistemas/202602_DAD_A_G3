import api from "./api";

export const getSuppliers = async () => {
  const response = await api.get("/suppliers");
  return response.data;
};

export const createSupplier = async (supplier) => {
  const response = await api.post("/suppliers", supplier);
  return response.data;
};

export const updateSupplier = async (id, supplier) => {
  const response = await api.put(`/suppliers/${id}`, supplier);
  return response.data;
};

export const deactivateSupplier = async (id) => {
  const response = await api.patch(`/suppliers/${id}/inactive`);
  return response.data;
};

export const activateSupplier = async (id) => {
  const response = await api.patch(`/suppliers/${id}/active`);
  return response.data;
};
