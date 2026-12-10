import { api, toQuery } from "./client";

// Small lookup tables (not paginated): used for filters and form dropdowns.
export const genresService = {
  list: (params) => api.get(`/genres/${toQuery(params)}`),
};

export const directorsService = {
  list: (params) => api.get(`/directors/${toQuery(params)}`),
};
