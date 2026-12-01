import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { hashPassword, verifyPassword } from "../auth/session";

export interface DbUser {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  password_salt: string;
  created_at: string;
}

export interface DbOrganization {
  id: string;
  name: string;
  slug: string;
  plan_tier: "free" | "starter" | "pro" | "agency" | "enterprise";
  created_at: string;
}

export interface DbOrgMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: "owner" | "admin" | "member" | "client_viewer";
}

export interface DbProject {
  id: string;
  organization_id: string;
  name: string;
  domain: string;
  target_url: string;
  target_niche: string;
  created_at: string;
}

export interface DbCrawlSession {
  id: string;
  organization_id: string;
  project_id: string;
  domain: string;
  target_url: string;
  seo_score: number;
  aeo_score: number;
  geo_score: number;
  bugs_count: number;
  quality_score: number;
  raw_report: any;
  created_at: string;
}

interface StoreData {
  users: DbUser[];
  organizations: DbOrganization[];
  members: DbOrgMember[];
  projects: DbProject[];
  crawls: DbCrawlSession[];
}

function getStoragePath(): string {
  if (process.env.VERCEL) {
    return "/tmp/searchpulse-db.json";
  }
  const dir = path.join(process.cwd(), ".data");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return path.join(dir, "searchpulse-db.json");
}

function readStore(): StoreData {
  const file = getStoragePath();
  try {
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      return {
        users: parsed.users || [],
        organizations: parsed.organizations || [],
        members: parsed.members || [],
        projects: parsed.projects || [],
        crawls: parsed.crawls || [],
      };
    }
  } catch {}
  return { users: [], organizations: [], members: [], projects: [], crawls: [] };
}

function writeStore(data: StoreData): void {
  const file = getStoragePath();
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

export function registerUserWithOrg(params: {
  email: string;
  password: string;
  full_name: string;
  organization_name: string;
}) {
  const db = readStore();
  if (db.users.some((u) => u.email === params.email)) {
    throw new Error("An account with this email already exists.");
  }

  const { hash, salt } = hashPassword(params.password);
  const now = new Date().toISOString();

  const user: DbUser = {
    id: crypto.randomUUID(),
    email: params.email,
    full_name: params.full_name,
    password_hash: hash,
    password_salt: salt,
    created_at: now,
  };

  const org: DbOrganization = {
    id: crypto.randomUUID(),
    name: params.organization_name,
    slug: `${params.organization_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${crypto
      .randomBytes(2)
      .toString("hex")}`,
    plan_tier: "free",
    created_at: now,
  };

  const member: DbOrgMember = {
    id: crypto.randomUUID(),
    organization_id: org.id,
    user_id: user.id,
    role: "owner",
  };

  const defaultProject: DbProject = {
    id: crypto.randomUUID(),
    organization_id: org.id,
    name: "Primary Website",
    domain: "umarilyas803-hub.github.io",
    target_url: "https://umarilyas803-hub.github.io/",
    target_niche: "Web & AI Automation",
    created_at: now,
  };

  db.users.push(user);
  db.organizations.push(org);
  db.members.push(member);
  db.projects.push(defaultProject);
  writeStore(db);

  return { user, org, role: member.role, defaultProject };
}

export function authenticateUser(email: string, password: string) {
  const db = readStore();
  const user = db.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.password_hash, user.password_salt)) {
    throw new Error("Invalid email or password.");
  }

  const membership = db.members.find((m) => m.user_id === user.id);
  const org = membership
    ? db.organizations.find((o) => o.id === membership.organization_id)
    : undefined;

  if (!membership || !org) {
    throw new Error("User organization membership not found.");
  }

  return { user, org, role: membership.role };
}

export function listProjectsForOrg(organizationId: string): DbProject[] {
  const db = readStore();
  return db.projects.filter((p) => p.organization_id === organizationId);
}

export function createProjectForOrg(params: {
  organizationId: string;
  name: string;
  target_url: string;
  target_niche: string;
}): DbProject {
  const db = readStore();
  const normalized = params.target_url.startsWith("http")
    ? params.target_url
    : `https://${params.target_url}`;
  const parsed = new URL(normalized);

  const project: DbProject = {
    id: crypto.randomUUID(),
    organization_id: params.organizationId,
    name: params.name || parsed.hostname,
    domain: parsed.hostname,
    target_url: normalized,
    target_niche: params.target_niche || "General",
    created_at: new Date().toISOString(),
  };

  db.projects.push(project);
  writeStore(db);
  return project;
}

export function saveCrawlForOrg(params: {
  organizationId: string;
  projectId?: string;
  result: any;
}): DbCrawlSession {
  const db = readStore();
  let projectId = params.projectId;
  const targetUrl = params.result?.target_url || "https://example.com";
  const domain = params.result?.scraped_data?.domain || "example.com";

  if (!projectId) {
    let existing = db.projects.find(
      (p) => p.organization_id === params.organizationId && p.domain === domain
    );
    if (!existing) {
      existing = createProjectForOrg({
        organizationId: params.organizationId,
        name: domain,
        target_url: targetUrl,
        target_niche: params.result?.audit_report?.detected_niche || "General",
      });
    }
    projectId = existing.id;
  }

  const crawl: DbCrawlSession = {
    id: crypto.randomUUID(),
    organization_id: params.organizationId,
    project_id: projectId,
    domain,
    target_url: targetUrl,
    seo_score: params.result?.audit_report?.seo_score ?? 0,
    aeo_score: params.result?.audit_report?.aeo_score ?? 0,
    geo_score: params.result?.audit_report?.geo_score ?? 0,
    bugs_count: params.result?.scraped_data?.detected_bugs?.length ?? 0,
    quality_score: params.result?.quality_score ?? 0,
    raw_report: params.result,
    created_at: new Date().toISOString(),
  };

  const latestDb = readStore();
  latestDb.crawls.unshift(crawl);
  latestDb.crawls = latestDb.crawls.slice(0, 100);
  writeStore(latestDb);
  return crawl;
}

export function listCrawlsForOrg(organizationId: string): DbCrawlSession[] {
  const db = readStore();
  return db.crawls.filter((c) => c.organization_id === organizationId);
}