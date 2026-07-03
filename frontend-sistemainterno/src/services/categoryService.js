import api from "./api";

export const getCategories = async (page = null) => {
  const url = page !== null ? `/categories?page=${page}` : "/categories";
  const response = await api.get(url);
  return response.data;
};

export const createCategory = async (formData) => {
  const response = await api.post(
    "/categories",
    formData,
  );

  return response.data;
};

export const updateCategory = async (
  id,
  formData,
) => {
  const response = await api.put(
    `/categories/${id}`,
    formData,
  );

  return response.data;
};

export const deactivateCategory = async (
  id,
) => {
  const response = await api.patch(
    `/categories/${id}/inactive`,
  );

  return response.data;
};

export const activateCategory = async (
  id,
) => {
  const response = await api.patch(
    `/categories/${id}/active`,
  );

  return response.data;
};