import api from "./api";

export const createSale = async (sale) => {
  const response = await api.post("/sales", sale);
  return response.data;
};

export const getSales = async () => {
  const response = await api.get("/sales");
  return response.data;
};
