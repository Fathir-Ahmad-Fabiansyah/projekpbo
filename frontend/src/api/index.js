import { createApiClient } from "./client.js";
const configured = import.meta.env.VITE_API_URL;
const baseUrl = configured || "";
export const api = createApiClient({
  baseUrl,
  onSessionExpired: () =>
    window.dispatchEvent(new Event("foundly:session-expired")),
});
