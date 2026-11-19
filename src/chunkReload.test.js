import { isChunkError } from "./chunkReload";

test("v430 : reconnaît un morceau de code disparu après un déploiement", () => {
  const e = new Error("Loading chunk 918 failed.\n(error: https://x/static/js/918.3a27637f.chunk.js)"); e.name = "ChunkLoadError";
  expect(isChunkError(e)).toBe(true);
  expect(isChunkError(new Error("Loading CSS chunk 12 failed."))).toBe(true);
  expect(isChunkError(new TypeError("Failed to fetch dynamically imported module: x.js"))).toBe(true);
  expect(isChunkError(new Error("x is undefined"))).toBe(false);
  expect(isChunkError(null)).toBe(false);
});
