const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const fastify = require("fastify")({ logger: true });

// dist/openapi.yml 로드
const openapiPath = path.join(__dirname, "dist/openapi.yml");

if (!fs.existsSync(openapiPath)) {
  console.error("Error: dist/openapi.yml not found!");
  console.error('Run "pnpm run build" first to merge OpenAPI specs.');
  process.exit(1);
}

const openapiSpec = yaml.load(fs.readFileSync(openapiPath, "utf8"));

// Swagger 설정 - 외부 YAML 파일 사용
fastify.register(require("@fastify/swagger"), {
  mode: "static",
  specification: {
    document: openapiSpec,
  },
});

// Swagger UI 설정
fastify.register(require("@fastify/swagger-ui"), {
  routePrefix: "/docs",
  uiConfig: {
    docExpansion: "list",
    deepLinking: true,
  },
});

// 루트 경로 - 문서로 리다이렉트
fastify.get("/", async (request, reply) => {
  reply.redirect("/docs");
});

// 서버 시작
const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
    console.log("\n========================================");
    console.log("  Swagger UI: http://localhost:3000/docs");
    console.log("  OpenAPI JSON: http://localhost:3000/docs/json");
    console.log("  OpenAPI YAML: http://localhost:3000/docs/yaml");
    console.log("========================================\n");
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();