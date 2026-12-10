# kdata-b2b-mcp-server

An open-source **Model Context Protocol (MCP)** server that gives AI coding and research agents (Claude Desktop, Claude Code, Cursor, Windsurf, Antigravity) direct access to **11 structured public B2B, government procurement, domain intelligence, and web utility tools** powered by [kdata-works on Apify](https://apify.com/kdata-works).

> **No logins, no proxy wrangling, pay-per-result only.** Apify's free tier includes **$5/month in free credits**—enough for thousands of records out of the box.

## Included MCP Tools (11 Live Data & Utility Tools)

| MCP Tool | Category | What It Returns |
|---|---|---|
| `search_us_h1b_sponsors` | B2B / HR | US DOL H-1B & LCA sponsoring employers, salaries, job titles, SOC codes |
| `check_domain_rdap` | Domains / SEO | Bulk domain expiry dates, registrar, EPP status, dropping check via official RDAP |
| `find_expired_domains` | Domains / SEO | Expired & dropping domains linked from Wikipedia, arXiv, and GitHub |
| `search_study_abroad_scholarships` | Education | DAAD & Erasmus Mundus scholarships with open deadline filters |
| `search_uk_public_tenders` | Gov Procurement | UK Find a Tender & Contracts Finder notices by CPV, value, recency |
| `search_eu_ted_tenders` | Gov Procurement | EU TED public procurement notices across member states |
| `search_openalex_papers` | Research | Academic papers, citations, open-access status, and abstracts |
| `scrape_shopify_products` | E-commerce | Public Shopify storefront products, prices, variants, SKUs |
| `scrape_appstore_reviews` | Mobile / ASO | Multi-country iOS App Store user reviews |
| `render_webpage_screenshot_pdf` | Web Utility | URL or HTML to PNG, JPEG, or PDF |
| `generate_og_image` | Web Utility | Open Graph (1200×630) and social preview banner images |
| `list_kdata_catalog` | Meta | Lists all tools, store URLs, and setup instructions (no token required) |

## Quick Start

### 1. Get a free Apify API token
Sign up or log in at [Apify Console → Integrations](https://console.apify.com/settings/integrations) ($5/mo free credit included).

### 2. Add to Claude Desktop / Cursor / Claude Code

```json
{
  "mcpServers": {
    "kdata-b2b": {
      "command": "npx",
      "args": ["-y", "github:Minjuuuun/kdata-b2b-mcp-server"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

Or run locally:

```bash
git clone https://github.com/Minjuuuun/kdata-b2b-mcp-server.git
cd kdata-b2b-mcp-server
npm install
APIFY_TOKEN=your_token npm start
```

### Alternative: Zero-install Remote MCP via Apify

You can also connect directly to Apify's hosted MCP endpoint:

```json
{
  "mcpServers": {
    "kdata-b2b-remote": {
      "url": "https://mcp.apify.com?actors=kdata-works/us-h1b-visa-sponsors-salaries-lca,kdata-works/domain-expiry-rdap-status-checker,kdata-works/dead-link-expired-domain-finder,kdata-works/uk-government-tenders-scraper-find-a-tender-contracts,kdata-works/eu-tenders-ted-scraper",
      "headers": {
        "Authorization": "Bearer ${APIFY_TOKEN}"
      }
    }
  }
}
```

## Glama MCP Server Listing

Browse tools, check quality scores, and test this server online via [Glama MCP Directory](https://glama.ai/mcp/servers) and [MCP Inspector](https://glama.ai/mcp/inspector).

<a href="https://glama.ai/mcp/servers/@Minjuuuun/kdata-b2b-mcp-server">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/@Minjuuuun/kdata-b2b-mcp-server/badge" alt="kdata-b2b-mcp-server MCP server" />
</a>

## Related Free & Pro Developer Resources
- Free MIT Claude Code Guard Hooks & Skills: [Minjuuuun/claude-code-starter-kit](https://github.com/Minjuuuun/claude-code-starter-kit)
- Free Zip Download ($0+): [Claude Code Starter Sampler on Gumroad](https://kdataworks.gumroad.com/l/ijjug)
- Full Apify Storefront: [apify.com/kdata-works](https://apify.com/kdata-works)

## License
MIT
