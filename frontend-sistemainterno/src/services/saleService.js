import api from "./api";

export const createSale = async (sale) => {
  const response = await api.post("/sales", sale);
  return response.data;
};

export const getSales = async () => {
  const response = await api.get("/sales");
  return response.data;
};

export const getSaleByCode = async (receiptCode) => {
  const response = await api.get(`/sales/code/${encodeURIComponent(receiptCode.trim())}`);
  return response.data;
};

export const sendReceiptEmail = async (saleId, email) => {
  const response = await api.post(`/sales/${saleId}/send-email`, { email });
  return response.data;
};

export const createClaim = async (saleId, reason, productSku, serialNumber = null) => {
  const response = await api.post("/claims", {
    saleId,
    reason,
    productSku,
    ...(serialNumber ? { serialNumber } : {}),
  });
  return response.data;
};

export const getClaims = async () => {
  const response = await api.get("/claims");
  return response.data;
};

export const updateClaimStatus = async (claimId, status, resolution = null, unitAction = null) => {
  const response = await api.put(`/claims/${claimId}/status`, {
    status,
    resolution,
    unitAction,
  });
  return response.data;
};
