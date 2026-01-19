const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const { globSync } = require("glob");

const SPECS_DIR = path.join(__dirname, "../specs");
const DIST_DIR = path.join(__dirname, "../dist");

function loadYaml(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  return yaml.load(content);
}

function merge() {
  // 1. base.yml 로드
  const base = loadYaml(path.join(SPECS_DIR, "base.yml"));

  // 2. paths 병합
  const pathFiles = globSync(path.join(SPECS_DIR, "paths/*.yml"));
  const paths = {};

  for (const file of pathFiles) {
    const pathSpec = loadYaml(file);
    Object.assign(paths, pathSpec);
    console.log(`  - paths: ${path.basename(file)}`);
  }

  // 3. components/schemas 병합
  const schemaFiles = globSync(path.join(SPECS_DIR, "components/*.yml"));
  const schemas = {};

  for (const file of schemaFiles) {
    const schemaSpec = loadYaml(file);
    Object.assign(schemas, schemaSpec);
    console.log(`  - components: ${path.basename(file)}`);
  }

  // 4. 최종 OpenAPI 문서 생성
  const openapi = {
    ...base,
    paths,
    components: {
      schemas,
    },
  };

  // 5. dist 폴더에 저장
  if (!fs.existsSync(DIST_DIR)) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
  }

  const outputPath = path.join(DIST_DIR, "openapi.yml");
  fs.writeFileSync(outputPath, yaml.dump(openapi, { lineWidth: -1 }));

  console.log(`\nOpenAPI spec merged successfully!`);
  console.log(`Output: ${outputPath}`);
}

console.log("Merging OpenAPI specs...\n");
merge();
