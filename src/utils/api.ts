export function getApiBaseUrl(): string {
  if (typeof window === "undefined") return "";
  const configured = (import.meta as any).env?.VITE_API_URL;
  if (configured && typeof configured === "string" && configured.trim()) {
    return configured.replace(/\/+$/, "");
  }
  return "";
}

export function getApiUrl(path: string): string {
  const base = getApiBaseUrl();
  if (!base) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}
