import api from "./api";

export const getProducts = async () => {
  const response = await api.get("/products");
  return response.data;
};

export const getProduct = async (id) => {
  const response = await api.get(`/products/${id}`);
  return response.data;
};

export const createProduct = async (formData) => {
  const response = await api.post(
    "/products",
    formData
  );

  return response.data;
};

export const updateProduct = async (
  id,
  formData
) => {
  const response = await api.put(
    `/products/${id}`,
    formData
  );

  return response.data;
};

export const deactivateProduct = async (id) => {
  const response = await api.patch(
    `/products/${id}/inactive`
  );

  return response.data;
};

export const activateProduct = async (id) => {
  const response = await api.patch(
    `/products/${id}/active`
  );

  return response.data;
};