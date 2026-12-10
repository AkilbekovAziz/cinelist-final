import { api, toQuery } from "./client";

// Private: every request needs the JWT token. The server only returns the current user's items.
// params: status (planned | watching | watched), search, ordering
export const watchlistService = {
  list: (params) => api.get(`/watchlist/${toQuery(params)}`),
  add: (movieId, status = "planned") => api.post("/watchlist/", { movie: movieId, status }),
  update: (id, changes) => api.patch(`/watchlist/${id}/`, changes),
  remove: (id) => api.delete(`/watchlist/${id}/`),
};
