export function sanitizeText(input: unknown, maxLen = 200): string {
  if (typeof input !== "string") return "";
  return input.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLen);
}

export function validateAuditPayload(body: any): {
  target_url: string;
  target_niche: string;
  competitor_url: string;
  project_id?: string;
} {
  if (!body || typeof body !== "object") {
    throw new Error("Invalid JSON request body.");
  }
  const target_url = sanitizeText(body.target_url, 2048);
  if (!target_url) {
    throw new Error("target_url is required.");
  }
  const target_niche = sanitizeText(body.target_niche, 120) || "General";
  const competitor_url = sanitizeText(body.competitor_url, 2048);
  const project_id = sanitizeText(body.project_id, 64) || undefined;

  return { target_url, target_niche, competitor_url, project_id };
}

export function validateAuthPayload(
  body: any,
  mode: "register" | "login"
): { email: string; password: string; full_name: string; organization_name: string } {
  if (!body || typeof body !== "object") {
    throw new Error("Invalid JSON request body.");
  }
  const email = sanitizeText(body.email, 180).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const full_name = sanitizeText(body.full_name, 100) || email.split("@")[0] || "User";
  const organization_name =
    sanitizeText(body.organization_name, 100) || `${full_name}'s Workspace`;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Please provide a valid email address.");
  }
  if (password.length < 8 || password.length > 128) {
    throw new Error("Password must be between 8 and 128 characters.");
  }
  if (mode === "register" && full_name.length < 2) {
    throw new Error("Full name must be at least 2 characters.");
  }

  return { email, password, full_name, organization_name };
}