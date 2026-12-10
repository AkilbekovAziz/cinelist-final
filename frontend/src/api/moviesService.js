import { api, toQuery } from "./client";

// GET /api/movies/ is paginated: { count, next, previous, results: [...] }
// params: search, genre, director, year_min, year_max, min_rating, mine, ordering, page, page_size
export const moviesService = {
  list: (params) => api.get(`/movies/${toQuery(params)}`),
  // For dropdowns: one big page with every movie (max page_size on the server is 100).
  all: async () => (await api.get(`/movies/${toQuery({ page_size: 100, ordering: "title" })}`)).results,
  get: (id) => api.get(`/movies/${id}/`),
  create: (data) => api.post("/movies/", data),
  update: (id, data) => api.put(`/movies/${id}/`, data),
  remove: (id) => api.delete(`/movies/${id}/`),
};
