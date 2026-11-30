import urllib.parse
import httpx
from bs4 import BeautifulSoup


async def web_search(query: str, max_results: int = 5) -> list[dict]:
    """
    Lightweight, zero-cost web search using DuckDuckGo HTML endpoint.
    Returns list of dicts with title, url, and snippet.
    """
    encoded_query = urllib.parse.quote_plus(query)
    search_url = f"https://html.duckduckgo.com/html/?q={encoded_query}"

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
        )
    }

    results = []
    try:
        async with httpx.AsyncClient(headers=headers, timeout=12.0) as client:
            resp = await client.get(search_url)
            resp.raise_for_status()

        soup = BeautifulSoup(resp.text, "html.parser")
        for item in soup.select(".result")[:max_results]:
            title_el = item.select_one(".result__a")
            snippet_el = item.select_one(".result__snippet")
            if not title_el:
                continue

            raw_href = title_el.get("href", "")
            # Extract real target URL if wrapped in DuckDuckGo redirect
            if "uddg=" in raw_href:
                parsed_qs = urllib.parse.parse_qs(urllib.parse.urlparse(raw_href).query)
                clean_url = parsed_qs.get("uddg", [raw_href])[0]
            else:
                clean_url = raw_href

            results.append({
                "title": title_el.get_text(" ", strip=True),
                "url": clean_url,
                "snippet": snippet_el.get_text(" ", strip=True) if snippet_el else "",
            })
    except Exception as e:
        results.append({"title": "Search Notice", "url": "", "snippet": f"Search fallback triggered: {str(e)}"})

    return results


async def competitor_and_geo_recon(domain: str, niche_keywords: str) -> dict:
    """
    Runs two targeted searches:
    1. Niche competitor discovery
    2. Brand citation & authority footprint check (GEO signal)
    """
    competitor_results = await web_search(f"top {niche_keywords} websites companies", max_results=5)
    brand_mentions = await web_search(f'"{domain}" -site:{domain}', max_results=5)

    return {
        "niche_query": niche_keywords,
        "competitor_serp_results": competitor_results,
        "external_brand_mentions": brand_mentions,
        "external_mentions_count": len([m for m in brand_mentions if m.get("url")]),
    }