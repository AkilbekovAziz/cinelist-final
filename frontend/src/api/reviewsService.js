import { api, toQuery } from "./client";

// GET /api/reviews/ is paginated. params: movie, author, min_rating, search, ordering, page, page_size
export const reviewsService = {
  list: (params) => api.get(`/reviews/${toQuery(params)}`),
  forMovie: async (movieId) =>
    (await api.get(`/reviews/${toQuery({ movie: movieId, page_size: 100 })}`)).results,
  create: (data) => api.post("/reviews/", data),
  update: (id, data) => api.patch(`/reviews/${id}/`, data),
  remove: (id) => api.delete(`/reviews/${id}/`),
};
