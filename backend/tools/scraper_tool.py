import asyncio
import json
import re
import time
from urllib.parse import urljoin, urlparse
import httpx
from bs4 import BeautifulSoup


def normalize_url(url: str) -> str:
    url = url.strip()
    if not url.startswith(("http://", "https://")):
        url = "https://" + url
    return url


async def fetch_with_retry(client: httpx.AsyncClient, url: str, timeout: float = 12.0) -> httpx.Response:
    resp = None
    for attempt in range(2):
        resp = await client.get(url, timeout=timeout)
        if resp.status_code != 429:
            return resp
        retry_after = float(resp.headers.get("Retry-After", 1.5 * (attempt + 1)))
        await asyncio.sleep(min(retry_after, 3.0))
    return resp


async def fetch_google_lighthouse(client: httpx.AsyncClient, url: str) -> dict:
    """
    Calls Google's official free PageSpeed Insights (Lighthouse) API for real
    Performance, SEO, Accessibility, and Core Web Vitals metrics.
    """
    api_url = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"
    params = [
        ("url", url),
        ("strategy", "mobile"),
        ("category", "PERFORMANCE"),
        ("category", "SEO"),
        ("category", "ACCESSIBILITY"),
        ("category", "BEST_PRACTICES"),
    ]
    try:
        resp = await client.get(api_url, params=params, timeout=22.0)
        if resp.status_code == 200:
            data = resp.json()
            cats = data.get("lighthouseResult", {}).get("categories", {})
            audits = data.get("lighthouseResult", {}).get("audits", {})
            return {
                "available": True,
                "performance": int((cats.get("performance", {}).get("score") or 0) * 100),
                "seo": int((cats.get("seo", {}).get("score") or 0) * 100),
                "accessibility": int((cats.get("accessibility", {}).get("score") or 0) * 100),
                "best_practices": int((cats.get("best-practices", {}).get("score") or 0) * 100),
                "fcp": audits.get("first-contentful-paint", {}).get("displayValue", "N/A"),
                "lcp": audits.get("largest-contentful-paint", {}).get("displayValue", "N/A"),
                "cls": audits.get("cumulative-layout-shift", {}).get("displayValue", "N/A"),
            }
    except Exception:
        pass
    return {"available": False}


async def fetch_via_jina_reader(client: httpx.AsyncClient, url: str) -> dict:
    jina_url = f"https://r.jina.ai/{url}"
    headers = {"Accept": "application/json", "X-Return-Format": "markdown"}
    try:
        resp = await client.get(jina_url, headers=headers, timeout=18.0)
        if resp.status_code == 200:
            data = resp.json().get("data", {})
            return {
                "success": True,
                "title": data.get("title", ""),
                "description": data.get("description", ""),
                "content": data.get("content", ""),
            }
    except Exception:
        pass
    return {"success": False}


async def fetch_text_file(client: httpx.AsyncClient, base_url: str, path: str) -> dict:
    target = urljoin(base_url, path)
    try:
        resp = await fetch_with_retry(client, target, timeout=8.0)
        if resp.status_code == 200 and len(resp.text.strip()) > 0:
            if "<html" not in resp.text[:250].lower():
                return {"exists": True, "content": resp.text[:3000]}
    except Exception:
        pass
    return {"exists": False, "content": ""}


def parse_single_page(url: str, html: str, status_code: int, latency_ms: int, base_domain: str, headers: dict) -> dict:
    soup = BeautifulSoup(html, "html.parser")

    title = soup.title.string.strip() if soup.title and soup.title.string else ""
    meta_desc_tag = soup.find("meta", attrs={"name": re.compile("^description$", re.I)})
    meta_description = meta_desc_tag["content"].strip() if meta_desc_tag and meta_desc_tag.get("content") else ""

    canonical_tag = soup.find("link", attrs={"rel": "canonical"})
    canonical_url = canonical_tag["href"].strip() if canonical_tag and canonical_tag.get("href") else ""

    og_title = soup.find("meta", attrs={"property": "og:title"})
    og_image = soup.find("meta", attrs={"property": "og:image"})
    has_open_graph = bool(og_title and og_image)

    h1_tags = [h.get_text(" ", strip=True) for h in soup.find_all("h1")]
    h2_tags = [h.get_text(" ", strip=True) for h in soup.find_all("h2")]
    h3_tags = [h.get_text(" ", strip=True) for h in soup.find_all("h3")]

    images = soup.find_all("img")
    missing_alt_count = sum(1 for img in images if not img.get("alt") or not img.get("alt").strip())

    schemas_found = []
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        try:
            raw_json = json.loads(script.string or "")
            if isinstance(raw_json, dict):
                schemas_found.append(raw_json.get("@type", "Unknown"))
            elif isinstance(raw_json, list):
                for item in raw_json:
                    if isinstance(item, dict):
                        schemas_found.append(item.get("@type", "Unknown"))
        except Exception:
            schemas_found.append("Malformed-JSON-LD")

    all_headings = h1_tags + h2_tags + h3_tags
    question_headings = [
        h for h in all_headings
        if "?" in h or h.lower().startswith(("what", "how", "why", "when", "which", "can", "is "))
    ]

    paragraphs = [p.get_text(" ", strip=True) for p in soup.find_all("p")]
    snippet_ready_paragraphs = [p for p in paragraphs if 35 <= len(p.split()) <= 70]

    internal_links, external_links = set(), set()
    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        if href.startswith(("#", "mailto:", "tel:", "javascript:")):
            continue
        full_href = urljoin(url, href).split("#")[0].rstrip("/")
        parsed_link = urlparse(full_href)
        if parsed_link.scheme not in ("http", "https"):
            continue
        if parsed_link.netloc == base_domain:
            if not re.search(r"\.(png|jpg|jpeg|gif|svg|webp|pdf|zip|css|js)$", parsed_link.path, re.I):
                internal_links.add(full_href)
        else:
            external_links.add(full_href)

    body_text = soup.get_text(" ", strip=True)
    word_count = len(body_text.split())
    stats_mentions = re.findall(r"\b\d+(?:\.\d+)?%|\$\d+(?:,\d+)*(?:\.\d+)?|\b202[0-6]\b", body_text)

    lower_headers = {k.lower(): v for k, v in headers.items()}
    security_headers = {
        "https": url.startswith("https://"),
        "hsts": "strict-transport-security" in lower_headers,
        "x_frame_options": "x-frame-options" in lower_headers,
        "content_security_policy": "content-security-policy" in lower_headers,
    }

    page_issues = []
    if status_code >= 400:
        page_issues.append(f"HTTP {status_code} Error")
    if not title:
        page_issues.append("Missing Title")
    elif len(title) < 25 or len(title) > 65:
        page_issues.append(f"Title Length ({len(title)} chars)")
    if not meta_description:
        page_issues.append("Missing Meta Description")
    if len(h1_tags) != 1:
        page_issues.append("Missing H1" if len(h1_tags) == 0 else f"Multiple H1s ({len(h1_tags)})")
    if not schemas_found:
        page_issues.append("No JSON-LD Schema")
    if not has_open_graph:
        page_issues.append("Incomplete OpenGraph Tags")

    return {
        "url": url,
        "status_code": status_code,
        "latency_ms": latency_ms,
        "title": title,
        "title_length": len(title),
        "meta_description": meta_description,
        "meta_desc_length": len(meta_description),
        "canonical_url": canonical_url,
        "has_open_graph": has_open_graph,
        "security_headers": security_headers,
        "h1_tags": h1_tags[:4],
        "h2_tags": h2_tags[:10],
        "total_images": len(images),
        "images_missing_alt": missing_alt_count,
        "internal_links": sorted(list(internal_links)),
        "external_links": sorted(list(external_links)),
        "json_ld_schemas": schemas_found,
        "question_headings": question_headings[:6],
        "snippet_ready_paragraphs": snippet_ready_paragraphs[:2],
        "statistics_mentions": list(set(stats_mentions))[:8],
        "word_count": word_count,
        "page_issues": page_issues,
        "body_excerpt": body_text[:2800],
    }


def parse_from_jina_fallback(url: str, jina_data: dict, latency_ms: int, base_domain: str) -> dict:
    md = jina_data.get("content", "")
    title = jina_data.get("title", "").strip()
    meta_desc = jina_data.get("description", "").strip()

    h1_tags = re.findall(r"^#\s+(.+)$", md, re.M)[:4]
    h2_tags = re.findall(r"^##\s+(.+)$", md, re.M)[:10]
    all_headings = h1_tags + h2_tags
    question_headings = [
        h for h in all_headings
        if "?" in h or h.lower().startswith(("what", "how", "why", "when", "which", "can", "is "))
    ]

    raw_links = re.findall(r"\[[^\]]*\]\((https?://[^)]+)\)", md)
    internal_links, external_links = set(), set()
    for link in raw_links:
        clean = link.split("#")[0].rstrip("/")
        if urlparse(clean).netloc == base_domain:
            internal_links.add(clean)
        else:
            external_links.add(clean)

    paragraphs = [p.strip() for p in md.split("\n\n") if len(p.strip().split()) >= 35]
    snippet_ready = [p for p in paragraphs if len(p.split()) <= 75][:2]
    stats_mentions = re.findall(r"\b\d+(?:\.\d+)?%|\$\d+(?:,\d+)*(?:\.\d+)?|\b202[0-6]\b", md)
    word_count = len(md.split())

    page_issues = ["Edge Firewall Protected (Headless Render Used)"]
    if not title:
        page_issues.append("Missing Title")
    if not meta_desc:
        page_issues.append("Missing Meta Description")

    return {
        "url": url,
        "status_code": 200,
        "latency_ms": latency_ms,
        "title": title,
        "title_length": len(title),
        "meta_description": meta_desc,
        "meta_desc_length": len(meta_desc),
        "canonical_url": url,
        "has_open_graph": False,
        "security_headers": {"https": url.startswith("https://"), "hsts": True, "x_frame_options": True, "content_security_policy": False},
        "h1_tags": h1_tags,
        "h2_tags": h2_tags,
        "total_images": len(re.findall(r"!\[", md)), "images_missing_alt": len(re.findall(r"!\[\]\(", md)),
        "internal_links": sorted(list(internal_links)),
        "external_links": sorted(list(external_links)),
        "json_ld_schemas": [],
        "question_headings": question_headings[:6],
        "snippet_ready_paragraphs": snippet_ready,
        "statistics_mentions": list(set(stats_mentions))[:8],
        "word_count": word_count,
        "page_issues": page_issues,
        "body_excerpt": md[:2800],
    }


async def crawl_subpage(client: httpx.AsyncClient, sub_url: str, base_domain: str, sem: asyncio.Semaphore) -> dict:
    async with sem:
        await asyncio.sleep(0.45)
        start = time.perf_counter()
        try:
            resp = await fetch_with_retry(client, sub_url, timeout=10.0)
            latency = int((time.perf_counter() - start) * 1000)
            if resp.status_code == 200 and "text/html" in resp.headers.get("content-type", ""):
                parsed = parse_single_page(sub_url, resp.text, resp.status_code, latency, base_domain, dict(resp.headers))
                return {
                    "url": parsed["url"],
                    "status_code": parsed["status_code"],
                    "latency_ms": parsed["latency_ms"],
                    "title": parsed["title"],
                    "meta_description": parsed["meta_description"],
                    "h1": parsed["h1_tags"][0] if parsed["h1_tags"] else "",
                    "word_count": parsed["word_count"],
                    "schemas": parsed["json_ld_schemas"],
                    "issues": parsed["page_issues"],
                }
            return {
                "url": sub_url,
                "status_code": resp.status_code,
                "latency_ms": latency,
                "title": "",
                "meta_description": "",
                "h1": "",
                "word_count": 0,
                "schemas": [],
                "issues": [f"HTTP {resp.status_code} Status"],
            }
        except Exception as e:
            return {
                "url": sub_url,
                "status_code": 0,
                "latency_ms": 0,
                "title": "",
                "meta_description": "",
                "h1": "",
                "word_count": 0,
                "schemas": [],
                "issues": [f"Unreachable: {str(e)[:45]}"],
            }


def compute_deterministic_scores(
    home: dict, crawled_pages: list[dict], robots: dict, llms: dict, blocked_bots: list[str], lighthouse: dict
) -> dict:
    seo = 100
    if not home["title"]:
        seo -= 18
    elif home["title_length"] < 25 or home["title_length"] > 65:
        seo -= 8
    if not home["meta_description"]:
        seo -= 15
    elif home["meta_desc_length"] < 70 or home["meta_desc_length"] > 165:
        seo -= 6
    if len(home["h1_tags"]) != 1:
        seo -= 12
    if not home["canonical_url"]:
        seo -= 6
    if not home.get("has_open_graph"):
        seo -= 5
    if home["images_missing_alt"] > 0:
        seo -= min(12, home["images_missing_alt"] * 3)
    broken_pages = [p for p in crawled_pages if p["status_code"] >= 400 and p["status_code"] != 429]
    if broken_pages:
        seo -= min(20, len(broken_pages) * 10)
    if home["word_count"] < 250:
        seo -= 10

    # Blend with real Google Lighthouse SEO score if available
    if lighthouse.get("available") and lighthouse.get("seo", 0) > 0:
        seo = int((seo * 0.55) + (lighthouse["seo"] * 0.45))

    aeo = 100
    schemas = [s.lower() for s in home["json_ld_schemas"]]
    if not schemas:
        aeo -= 30
    else:
        if not any("faq" in s for s in schemas):
            aeo -= 15
        if not any(k in s for s in schemas for k in ("organization", "person", "professionalservice", "website")):
            aeo -= 10
    if len(home["question_headings"]) == 0:
        aeo -= 18
    elif len(home["question_headings"]) < 3:
        aeo -= 8
    if len(home["snippet_ready_paragraphs"]) == 0:
        aeo -= 18
    elif len(home["snippet_ready_paragraphs"]) < 2:
        aeo -= 8

    geo = 100
    if not llms["exists"]:
        geo -= 28
    if not robots["exists"]:
        geo -= 8
    if blocked_bots:
        geo -= min(30, len(blocked_bots) * 10)
    if len(home["statistics_mentions"]) == 0:
        geo -= 15
    elif len(home["statistics_mentions"]) < 3:
        geo -= 7
    if len(home["external_links"]) < 2:
        geo -= 10

    return {
        "baseline_seo": max(15, min(98, seo)),
        "baseline_aeo": max(15, min(98, aeo)),
        "baseline_geo": max(15, min(98, geo)),
        "broken_links_count": len(broken_pages),
        "total_pages_crawled": len(crawled_pages),
    }


async def forensic_site_audit(raw_url: str) -> dict:
    url = normalize_url(raw_url)
    parsed = urlparse(url)
    base_url = f"{parsed.scheme}://{parsed.netloc}"

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }

    used_headless_fallback = False

    async with httpx.AsyncClient(headers=headers, follow_redirects=True, timeout=22.0) as client:
        # Run homepage crawl + Google Lighthouse API concurrently
        t0 = time.perf_counter()
        response, lighthouse_data = await asyncio.gather(
            fetch_with_retry(client, url, timeout=15.0),
            fetch_google_lighthouse(client, url),
        )
        home_latency = int((time.perf_counter() - t0) * 1000)

        if response.status_code in (403, 429):
            jina_data = await fetch_via_jina_reader(client, url)
            if not jina_data.get("success"):
                raise ValueError(
                    f"Target firewall ({parsed.netloc}) blocked access (HTTP {response.status_code})."
                )
            used_headless_fallback = True
            home_parsed = parse_from_jina_fallback(url, jina_data, home_latency, parsed.netloc)
        else:
            response.raise_for_status()
            home_parsed = parse_single_page(
                url, response.text, response.status_code, home_latency, parsed.netloc, dict(response.headers)
            )

        await asyncio.sleep(0.25)
        robots_data = await fetch_text_file(client, base_url, "/robots.txt")
        llms_data = await fetch_text_file(client, base_url, "/llms.txt")
        sitemap_data = await fetch_text_file(client, base_url, "/sitemap.xml")

        candidate_links = set(home_parsed["internal_links"])
        if sitemap_data["exists"]:
            sitemap_locs = re.findall(r"<loc>(.*?)</loc>", sitemap_data["content"], re.I)
            for loc in sitemap_locs:
                clean_loc = loc.strip().rstrip("/")
                if urlparse(clean_loc).netloc == parsed.netloc:
                    candidate_links.add(clean_loc)

        normalized_home = url.rstrip("/")
        subpages_to_crawl = (
            []
            if used_headless_fallback
            else [u for u in sorted(candidate_links) if u.rstrip("/") != normalized_home][:6]
        )

        sem = asyncio.Semaphore(2)
        subpage_results = []
        if subpages_to_crawl:
            subpage_results = await asyncio.gather(
                *(crawl_subpage(client, sub_u, parsed.netloc, sem) for sub_u in subpages_to_crawl)
            )

    homepage_summary = {
        "url": home_parsed["url"],
        "status_code": home_parsed["status_code"],
        "latency_ms": home_parsed["latency_ms"],
        "title": home_parsed["title"],
        "meta_description": home_parsed["meta_description"],
        "h1": home_parsed["h1_tags"][0] if home_parsed["h1_tags"] else "",
        "word_count": home_parsed["word_count"],
        "schemas": home_parsed["json_ld_schemas"],
        "issues": home_parsed["page_issues"],
    }
    all_crawled_pages = [homepage_summary] + list(subpage_results)

    robots_text_lower = robots_data["content"].lower()
    ai_bots = ["gptbot", "chatgpt-user", "claudebot", "perplexitybot", "google-extended"]
    blocked_ai_bots = [
        bot for bot in ai_bots
        if f"user-agent: {bot}" in robots_text_lower and "disallow: /" in robots_text_lower
    ]

    deterministic_scores = compute_deterministic_scores(
        home_parsed, all_crawled_pages, robots_data, llms_data, blocked_ai_bots, lighthouse_data
    )

    return {
        "target_url": url,
        "domain": parsed.netloc,
        "lighthouse": lighthouse_data,
        "deterministic_metrics": deterministic_scores,
        "crawled_pages": all_crawled_pages,
        "seo_signals": {
            "title": home_parsed["title"],
            "title_length": home_parsed["title_length"],
            "meta_description": home_parsed["meta_description"],
            "meta_desc_length": home_parsed["meta_desc_length"],
            "canonical_url": home_parsed["canonical_url"],
            "has_open_graph": home_parsed["has_open_graph"],
            "security_headers": home_parsed["security_headers"],
            "h1_tags": home_parsed["h1_tags"],
            "h2_tags": home_parsed["h2_tags"],
            "total_images": home_parsed["total_images"],
            "images_missing_alt": home_parsed["images_missing_alt"],
            "internal_links_count": len(home_parsed["internal_links"]),
            "external_links_count": len(home_parsed["external_links"]),
            "word_count": home_parsed["word_count"],
            "latency_ms": home_parsed["latency_ms"],
            "has_sitemap_xml": sitemap_data["exists"],
        },
        "aeo_signals": {
            "json_ld_schemas": home_parsed["json_ld_schemas"],
            "question_headings_count": len(home_parsed["question_headings"]),
            "sample_question_headings": home_parsed["question_headings"],
            "snippet_ready_paragraphs_count": len(home_parsed["snippet_ready_paragraphs"]),
            "sample_snippet_paragraphs": home_parsed["snippet_ready_paragraphs"],
        },
        "geo_signals": {
            "has_robots_txt": robots_data["exists"],
            "blocked_ai_bots": blocked_ai_bots,
            "has_llms_txt": llms_data["exists"],
            "llms_txt_preview": llms_data["content"][:500],
            "statistics_and_data_points_count": len(home_parsed["statistics_mentions"]),
            "sample_data_points": home_parsed["statistics_mentions"],
            "outbound_citations_count": len(home_parsed["external_links"]),
        },
        "content_excerpt": home_parsed["body_excerpt"],
    }