const fs = require("fs");
const path = require("path");

// Parse arguments
const args = process.argv.slice(2);
const harFile = args.find((a) => !a.startsWith("--"));
const showDetail = args.includes("--detail");
const exportJson = args.includes("--json");

// Usage check
if (!harFile) {
  console.log("Usage: node scripts/har-extract.js <har-file> [options]");
  console.log("");
  console.log("Options:");
  console.log("  --detail    Show request/response details");
  console.log("  --json      Export results to JSON file");
  console.log("");
  console.log("Examples:");
  console.log("  node scripts/har-extract.js ./har/staging.har");
  console.log("  node scripts/har-extract.js ./har/staging.har --detail");
  console.log("  node scripts/har-extract.js ./har/staging.har --json");
  process.exit(1);
}

// Check file exists
if (!fs.existsSync(harFile)) {
  console.error(`Error: File not found: ${harFile}`);
  process.exit(1);
}

// Parse HAR
const har = JSON.parse(fs.readFileSync(harFile, "utf8"));

// Extract API calls
const apis = har.log.entries
  .filter((e) => {
    const url = e.request.url;
    // Filter: only API calls (adjust pattern for your project)
    return (
      url.includes("/api/") ||
      url.includes("/v1/") ||
      url.includes("/v2/") ||
      (e.response.content?.mimeType?.includes("json") &&
        !url.includes(".js") &&
        !url.includes(".css"))
    );
  })
  .map((e) => {
    const url = new URL(e.request.url);
    const base = {
      method: e.request.method,
      path: url.pathname,
      query: url.search || "",
      status: e.response.status,
      contentType: e.response.content?.mimeType || "",
    };

    // Add details if requested
    if (showDetail || exportJson) {
      // Request details
      base.request = {
        headers: e.request.headers.reduce((acc, h) => {
          acc[h.name] = h.value;
          return acc;
        }, {}),
        queryParams: e.request.queryString || [],
        body: e.request.postData?.text || null,
        bodyMimeType: e.request.postData?.mimeType || null,
      };

      // Response details
      let responseBody = e.response.content?.text || null;
      // Try to parse JSON for readability
      if (responseBody && base.contentType.includes("json")) {
        try {
          responseBody = JSON.parse(responseBody);
        } catch {
          // Keep as string if not valid JSON
        }
      }

      base.response = {
        statusText: e.response.statusText,
        headers: e.response.headers.reduce((acc, h) => {
          acc[h.name] = h.value;
          return acc;
        }, {}),
        body: responseBody,
        size: e.response.content?.size || 0,
      };

      base.time = e.time; // Response time in ms
    }

    return base;
  });

// Deduplicate by method + path
const unique = [
  ...new Map(apis.map((a) => [`${a.method} ${a.path}`, a])).values(),
];

// Sort by path
unique.sort((a, b) => a.path.localeCompare(b.path));

// Group by path prefix (for tagging)
const groups = {};
unique.forEach((a) => {
  const parts = a.path.split("/").filter(Boolean);
  const prefix = parts[0] || "root";
  if (!groups[prefix]) groups[prefix] = [];
  groups[prefix].push(a);
});

// Export to JSON if requested
if (exportJson) {
  const timestamp = new Date().toISOString().slice(0, 10);
  const baseName = path.basename(harFile, ".har");
  const outputFile = `./har/${baseName}-extracted-${timestamp}.json`;

  const output = {
    source: harFile,
    extractedAt: new Date().toISOString(),
    totalEndpoints: unique.length,
    groups: Object.keys(groups),
    endpoints: unique,
  };

  fs.writeFileSync(outputFile, JSON.stringify(output, null, 2));
  console.log(`\n✅ Exported to: ${outputFile}`);
  console.log(`   ${unique.length} endpoints saved\n`);
  process.exit(0);
}

// Console output
console.log(`\n📋 Extracted ${unique.length} unique API endpoints\n`);
console.log("─".repeat(80));

unique.forEach((a) => {
  const status = a.status >= 400 ? `❌ ${a.status}` : `✅ ${a.status}`;
  console.log(`${a.method.padEnd(7)} ${a.path.padEnd(50)} ${status}`);

  // Show details if requested
  if (showDetail) {
    console.log(`        └─ Response: ${a.contentType} (${a.response?.size || 0} bytes, ${Math.round(a.time)}ms)`);

    // Show request body if exists
    if (a.request?.body) {
      console.log(`        └─ Request Body:`);
      const bodyPreview =
        typeof a.request.body === "string"
          ? a.request.body.slice(0, 200)
          : JSON.stringify(a.request.body).slice(0, 200);
      console.log(`           ${bodyPreview}${bodyPreview.length >= 200 ? "..." : ""}`);
    }

    // Show response body preview
    if (a.response?.body) {
      console.log(`        └─ Response Body:`);
      const bodyStr =
        typeof a.response.body === "string"
          ? a.response.body
          : JSON.stringify(a.response.body, null, 2);
      const lines = bodyStr.split("\n").slice(0, 5);
      lines.forEach((line) => {
        console.log(`           ${line.slice(0, 100)}${line.length > 100 ? "..." : ""}`);
      });
      if (bodyStr.split("\n").length > 5) {
        console.log(`           ... (truncated)`);
      }
    }
    console.log("");
  }
});

console.log("─".repeat(80));

console.log("\n📁 Grouped by prefix:\n");
Object.entries(groups).forEach(([prefix, items]) => {
  console.log(`  ${prefix}: ${items.length} endpoints`);
});

console.log("\n");
