// server.ts
import "dotenv/config";
import express from "express";
import fs2 from "node:fs";
import path2 from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// build.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
async function compileTailwindCss(outputPath = path.resolve(__dirname, "public/styles.css")) {
  const { compile, optimize } = await import("@tailwindcss/node");
  const { Scanner } = await import("@tailwindcss/oxide");
  const inputPath = path.resolve(__dirname, "src/index.css");
  const inputCss = fs.readFileSync(inputPath, "utf8");
  const compiler = await compile(inputCss, {
    base: path.resolve(__dirname, "src"),
    onDependency() {
    }
  });
  const scanner = new Scanner({
    sources: [
      {
        base: path.resolve(__dirname, "public"),
        pattern: "**/*.{html,js}",
        negated: false
      }
    ]
  });
  const candidates = scanner.scan();
  const rawCss = compiler.build(candidates);
  const { code } = optimize(rawCss, { minify: true });
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, code, "utf8");
  return { candidatesCount: candidates.length, bytes: Buffer.byteLength(code, "utf8") };
}
function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}
async function runBuild() {
  const publicDir = path.resolve(__dirname, "public");
  const distDir = path.resolve(__dirname, "dist");
  const srcAssetsDir = path.resolve(__dirname, "src/assets");
  console.log("[build] Compiling Tailwind CSS from public HTML/JS...");
  const { candidatesCount, bytes } = await compileTailwindCss(
    path.join(publicDir, "styles.css")
  );
  console.log(`[build] Generated public/styles.css (${candidatesCount} classes, ${bytes} bytes)`);
  fs.rmSync(distDir, { recursive: true, force: true });
  copyDirRecursive(publicDir, distDir);
  copyDirRecursive(srcAssetsDir, path.join(distDir, "src/assets"));
  console.log("[build] Copied static public/ and src/assets/ to dist/");
  await esbuild.build({
    entryPoints: [path.resolve(__dirname, "server.ts")],
    outfile: path.resolve(__dirname, "server.js"),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    external: ["express", "dotenv", "@tailwindcss/node", "@tailwindcss/oxide", "esbuild"]
  });
  console.log("[build] Bundled server.js for production");
}
var isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExecution) {
  runBuild().catch((err) => {
    console.error("[build] Failed:", err);
    process.exit(1);
  });
}

// server.ts
var __filename2 = fileURLToPath2(import.meta.url);
var __dirname2 = path2.dirname(__filename2);
var PORT = Number(process.env.PORT) || 3e3;
var HOST = "0.0.0.0";
var isProduction = process.env.NODE_ENV === "production";
async function startServer() {
  if (!isProduction) {
    try {
      const { candidatesCount, bytes } = await compileTailwindCss(
        path2.resolve(__dirname2, "public/styles.css")
      );
      console.log(`[server] Tailwind CSS ready (${candidatesCount} classes, ${bytes} bytes)`);
    } catch (err) {
      console.error("[server] Warning: CSS compilation error:", err);
    }
  }
  const app = express();
  app.disable("x-powered-by");
  const distDir = path2.resolve(__dirname2, "dist");
  const publicDir = path2.resolve(__dirname2, "public");
  const staticRoot = isProduction && fs2.existsSync(path2.join(distDir, "index.html")) ? distDir : publicDir;
  const assetsDir = isProduction && fs2.existsSync(path2.join(distDir, "src/assets")) ? path2.join(distDir, "src/assets") : path2.resolve(__dirname2, "src/assets");
  app.use(
    "/src/assets",
    express.static(assetsDir, {
      maxAge: isProduction ? "7d" : 0
    })
  );
  app.use(
    express.static(staticRoot, {
      maxAge: isProduction ? "1h" : 0,
      extensions: ["html"]
    })
  );
  app.get("*", (_req, res) => {
    res.sendFile(path2.join(staticRoot, "index.html"));
  });
  app.listen(PORT, HOST, () => {
    console.log(`[server] Hollr static app running without Vite at http://${HOST}:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("[server] Fatal startup error:", err);
  process.exit(1);
});
