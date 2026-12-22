// Sunset Kart Grand Prix entry packager.
// Copies the static game and its screenshots into the output folder and
// writes dossier.json through the kit's buildDossier helper.
import { access, cp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function main(): Promise<void> {
  const entryDir = path.dirname(fileURLToPath(import.meta.url));
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const gameSource = path.join(entryDir, "game");
  const screenshotsSource = path.join(entryDir, "screenshots");
  const gameTarget = path.join(outputDir, "game");
  const screenshotsTarget = path.join(outputDir, "screenshots");

  for (const required of [
    path.join(gameSource, "index.html"),
    path.join(screenshotsSource, "1-race.jpg"),
    path.join(screenshotsSource, "2-grid.jpg"),
    path.join(screenshotsSource, "3-item.jpg"),
    path.join(screenshotsSource, "4-finish.jpg"),
  ]) {
    await access(required);
  }
  await mkdir(outputDir, { recursive: true });
  await cp(gameSource, gameTarget, { recursive: true });
  await cp(screenshotsSource, screenshotsTarget, { recursive: true });

  const dossier = await buildDossier(outputDir, CAPS);
  await writeFile(path.join(outputDir, "dossier.json"), dossier);
  console.log(`Sunset Kart Grand Prix packaged into ${outputDir}`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Failed to package Sunset Kart Grand Prix: ${message}`);
  process.exit(1);
});
