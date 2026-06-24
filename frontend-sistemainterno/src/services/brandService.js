import api from "./api";

export const getBrands = async (page = null) => {
  const url = page !== null ? `/brands?page=${page}` : "/brands";
  const response = await api.get(url);
  return response.data;
};

export const createBrand = async (brand) => {
  const response = await api.post(
    "/brands",
    brand,
  );

  return response.data;
};

export const updateBrand = async (id, brand) => {
  const response = await api.put(
    `/brands/${id}`,
    brand,
  );

  return response.data;
};

export const deactivateBrand = async (id) => {
  const response = await api.patch(
    `/brands/${id}/inactive`,
  );

  return response.data;
};

export const activateBrand = async (id) => {
  const response = await api.patch(
    `/brands/${id}/active`,
  );

  return response.data;
};
