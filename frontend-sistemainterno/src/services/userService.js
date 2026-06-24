import api from "./api";

export const getUsers = async (page = null) => {
  const url = page !== null ? `/users?page=${page}` : "/users";
  const response = await api.get(url);
  return response.data;
};

export const createUser = async (user) => {
  const response = await api.post(
    "/users",
    user,
  );

  return response.data;
};

export const updateUser = async (id, user) => {
  const response = await api.put(
    `/users/${id}`,
    user,
  );

  return response.data;
};

export const deactivateUser = async (id) => {
  const response = await api.patch(
    `/users/${id}/inactive`,
  );

  return response.data;
};

export const activateUser = async (id) => {
  const response = await api.patch(
    `/users/${id}/active`,
  );

  return response.data;
};
