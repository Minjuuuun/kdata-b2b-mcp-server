#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const APIFY_BASE = "https://api.apify.com/v2";

const ACTOR_TOOLS = [
  {
    name: "search_us_h1b_sponsors",
    actor: "kdata-works~us-h1b-visa-sponsors-salaries-lca",
    description:
      "Search US DOL H-1B / LCA visa sponsor employers, salaries, job titles, SOC codes, worksite states/cities. Uses official public DOL disclosure data.",
    inputSchema: {
      type: "object",
      properties: {
        outputMode: {
          type: "string",
          enum: ["employers", "filings"],
          default: "employers",
          description: "Return aggregated employer summaries or individual LCA filings.",
        },
        employerKeywords: { type: "array", items: { type: "string" }, description: "Filter by employer name keywords." },
        jobTitleKeywords: { type: "array", items: { type: "string" }, description: "Filter by job title keywords (e.g. ['Software Engineer'])." },
        worksiteStates: { type: "array", items: { type: "string" }, description: "2-letter US state codes (e.g. ['CA', 'NY'])." },
        minAnnualWage: { type: "integer", description: "Minimum annual wage in USD." },
        maxItems: { type: "integer", default: 50, description: "Maximum records to return." },
      },
    },
  },
  {
    name: "check_domain_rdap",
    actor: "kdata-works~domain-expiry-rdap-status-checker",
    description:
      "Bulk check domain expiry dates, registrar, EPP statuses, and dropping/available status via official RDAP endpoints (no login required).",
    inputSchema: {
      type: "object",
      properties: {
        domains: { type: "array", items: { type: "string" }, description: "List of domain names to check (e.g. ['example.com'])." },
        onlyAvailableOrDropping: { type: "boolean", default: false },
        expiringWithinDays: { type: "integer", description: "Only return domains expiring within N days." },
        maxItems: { type: "integer", default: 50 },
      },
      required: ["domains"],
    },
  },
  {
    name: "find_expired_domains",
    actor: "kdata-works~dead-link-expired-domain-finder",
    description:
      "Find expired or dropping domains linked from Wikipedia articles, arXiv papers, or GitHub repositories with backlink counts.",
    inputSchema: {
      type: "object",
      properties: {
        wikipediaCategories: { type: "array", items: { type: "string" }, description: "Wikipedia category names to scan." },
        arxivQuery: { type: "string", description: "arXiv search query." },
        githubQuery: { type: "string", description: "GitHub repository search query." },
        includeDropping: { type: "boolean", default: true },
        maxItems: { type: "integer", default: 50 },
      },
    },
  },
  {
    name: "search_study_abroad_scholarships",
    actor: "kdata-works~study-abroad-scholarships-daad-erasmus-mundus",
    description:
      "Search structured international study abroad scholarships from DAAD and Erasmus Mundus catalogs by subject, origin country, and open deadlines.",
    inputSchema: {
      type: "object",
      properties: {
        keywords: { type: "array", items: { type: "string" }, description: "Keywords to search." },
        originCountries: { type: "array", items: { type: "string" }, description: "Applicant origin countries." },
        subjects: { type: "array", items: { type: "string" }, description: "Academic subjects." },
        onlyOpenDeadlines: { type: "boolean", default: false },
        maxItems: { type: "integer", default: 50 },
      },
    },
  },
  {
    name: "search_uk_public_tenders",
    actor: "kdata-works~uk-government-tenders-scraper-find-a-tender-contracts",
    description:
      "Search UK government public procurement notices from Find a Tender and Contracts Finder by keyword, CPV prefix, value, and recency.",
    inputSchema: {
      type: "object",
      properties: {
        keywords: { type: "array", items: { type: "string" }, description: "Procurement keywords." },
        cpvPrefixes: { type: "array", items: { type: "string" }, description: "CPV code prefixes." },
        minValue: { type: "integer", description: "Minimum contract value in GBP." },
        lastDays: { type: "integer", default: 7, description: "Lookback window in days." },
        maxItems: { type: "integer", default: 50 },
      },
    },
  },
  {
    name: "search_eu_ted_tenders",
    actor: "kdata-works~eu-tenders-ted-scraper",
    description:
      "Search European Union public procurement notices from TED (Tenders Electronic Daily) by keywords, country codes, and CPV codes.",
    inputSchema: {
      type: "object",
      properties: {
        keywords: { type: "array", items: { type: "string" } },
        countries: { type: "array", items: { type: "string" }, description: "3-letter ISO country codes (e.g. ['DEU', 'FRA'])." },
        cpvCodes: { type: "array", items: { type: "string" } },
        lastDays: { type: "integer", default: 7 },
        activeOnly: { type: "boolean", default: false },
        maxItems: { type: "integer", default: 50 },
      },
    },
  },
  {
    name: "search_openalex_papers",
    actor: "kdata-works~openalex-papers-citations-scraper",
    description:
      "Search academic papers, abstracts, authors, and citation counts from OpenAlex.",
    inputSchema: {
      type: "object",
      properties: {
        searchQueries: { type: "array", items: { type: "string" }, description: "Search queries." },
        fromYear: { type: "integer", description: "Start publication year." },
        toYear: { type: "integer", description: "End publication year." },
        openAccessOnly: { type: "boolean", default: false },
        maxItems: { type: "integer", default: 50 },
      },
      required: ["searchQueries"],
    },
  },
  {
    name: "scrape_shopify_products",
    actor: "kdata-works~shopify-store-products-scraper",
    description:
      "Extract products, prices, variants, SKUs, and availability from public Shopify storefronts.",
    inputSchema: {
      type: "object",
      properties: {
        storeUrls: { type: "array", items: { type: "string" }, description: "Shopify store root URLs." },
        maxProductsPerStore: { type: "integer", default: 50 },
      },
      required: ["storeUrls"],
    },
  },
  {
    name: "scrape_appstore_reviews",
    actor: "kdata-works~app-store-reviews-scraper",
    description:
      "Extract iOS App Store user reviews across multiple country storefronts by Apple App ID.",
    inputSchema: {
      type: "object",
      properties: {
        appIds: { type: "array", items: { type: "string" }, description: "Numeric Apple App IDs." },
        countries: { type: "array", items: { type: "string" }, default: ["us"], description: "2-letter country codes." },
        maxReviewsPerCountry: { type: "integer", default: 50 },
      },
      required: ["appIds"],
    },
  },
  {
    name: "render_webpage_screenshot_pdf",
    actor: "kdata-works~screenshot-pdf-renderer",
    description:
      "Render URLs or raw HTML into PNG, JPEG, or PDF files in headless Chromium.",
    inputSchema: {
      type: "object",
      properties: {
        urls: { type: "array", items: { type: "string" }, description: "Webpage URLs to capture." },
        html: { type: "string", description: "Optional raw HTML string to render." },
        format: { type: "string", enum: ["png", "jpeg", "pdf"], default: "png" },
        fullPage: { type: "boolean", default: false },
        width: { type: "integer", default: 1280 },
        height: { type: "integer", default: 800 },
      },
    },
  },
  {
    name: "generate_og_image",
    actor: "kdata-works~og-image-banner-generator",
    description:
      "Generate Open Graph (1200x630) and social preview banner images from titles and template styles.",
    inputSchema: {
      type: "object",
      properties: {
        titles: { type: "array", items: { type: "string" }, description: "Headline texts to render." },
        template: { type: "string", default: "gradient" },
        size: { type: "string", default: "og" },
        eyebrow: { type: "string" },
        footer: { type: "string" },
      },
      required: ["titles"],
    },
  },
];

const TOOL_MAP = new Map(ACTOR_TOOLS.map((t) => [t.name, t]));

const server = new Server(
  {
    name: "kdata-b2b-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_kdata_catalog",
        description:
          "List all available kdata-works public data & utility tools, pricing model ($5/mo Apify free tier included), and setup instructions.",
        inputSchema: { type: "object", properties: {} },
      },
      ...ACTOR_TOOLS.map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema,
      })),
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;

  if (name === "list_kdata_catalog") {
    const catalog = ACTOR_TOOLS.map((t) => ({
      tool: t.name,
      actor: t.actor.replace("~", "/"),
      storeUrl: `https://apify.com/${t.actor.replace("~", "/")}`,
      description: t.description,
    }));
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              provider: "kdata-works",
              storefront: "https://apify.com/kdata-works",
              freeTier: "Apify includes $5/month free platform credit (thousands of pay-per-result records).",
              requiresEnv: "APIFY_TOKEN (get one free at https://console.apify.com/settings/integrations)",
              tools: catalog,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  const def = TOOL_MAP.get(name);
  if (!def) {
    return {
      isError: true,
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
    };
  }

  const token = process.env.APIFY_TOKEN;
  if (!token) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text:
            `Missing APIFY_TOKEN environment variable.\n` +
            `1. Get a free API token ($5/mo free credit) at https://console.apify.com/settings/integrations\n` +
            `2. Set APIFY_TOKEN in your MCP client config.\n` +
            `Actor page: https://apify.com/${def.actor.replace("~", "/")}`,
        },
      ],
    };
  }

  const endpoint = `${APIFY_BASE}/acts/${def.actor}/run-sync-get-dataset-items?format=json&clean=true`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(120000),
    });

    const text = await res.text();
    if (!res.ok) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Apify API error (${res.status}): ${text.slice(0, 1000)}`,
          },
        ],
      };
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }

    const summary = Array.isArray(parsed)
      ? { count: parsed.length, items: parsed.slice(0, 100) }
      : parsed;

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(summary, null, 2),
        },
      ],
    };
  } catch (err) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Request failed for ${def.actor}: ${err instanceof Error ? err.message : String(err)}`,
        },
      ],
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal MCP server error:", err);
  process.exit(1);
});
