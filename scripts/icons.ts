/** Makes the home screen icons from public/icon.svg: `npx tsx scripts/icons.ts`. Phones round the corners themselves. */
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const square = (await readFile("public/icon.svg", "utf8")).replace('rx="28"', "");
for (const size of [180, 192, 512])
  await sharp(Buffer.from(square), { density: 72 * (size / 120) }).resize(size, size).flatten({ background: "#d7edfb" }).png({ palette: true }).toFile(`public/icon-${size}.png`);
