import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_URL?.trim() ||
  (window.__API__ ? window.__API__ : "/");

const api = axios.create({
  baseURL,
  timeout: 60000,
});

export default api;
