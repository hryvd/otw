import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { buildOtwL300 } from "../src/lib/buildOtwL300.ts";

// Minimal Node.js shims so Three.js GLTFExporter encodes real embedded PNGs cleanly
class NodeOffscreenCanvas {
  constructor(width = 1, height = 1, pngBuffer = null) {
    this.width = width;
    this.height = height;
    this._pngBuffer = pngBuffer;
    this._flippedY = false;
    this._drawnSource = null;
  }
  getContext() {
    const self = this;
    return {
      translate() {},
      scale(_sx, sy) {
        if (sy < 0) self._flippedY = !self._flippedY;
      },
      drawImage(img) {
        if (img && img._pngBuffer) {
          self._drawnSource = img._pngBuffer;
        }
      },
      putImageData() {},
    };
  }
  async convertToBlob({ type = "image/png" } = {}) {
    let buf = this._drawnSource || this._pngBuffer;
    if (!buf) {
      buf = await sharp({
        create: {
          width: Math.max(1, this.width),
          height: Math.max(1, this.height),
          channels: 4,
          background: { r: 255, g: 255, b: 255, alpha: 0 },
        },
      })
        .png()
        .toBuffer();
    } else if (this._flippedY) {
      buf = await sharp(buf).flip().png({ compressionLevel: 9 }).toBuffer();
    }
    return new Blob([buf], { type });
  }
}

class NodeFileReader {
  readAsArrayBuffer(blob) {
    blob
      .arrayBuffer()
      .then((ab) => {
        this.result = ab;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      })
      .catch((err) => {
        if (this.onerror) this.onerror(err);
      });
  }
  readAsDataURL(blob) {
    blob
      .arrayBuffer()
      .then((ab) => {
        const b64 = Buffer.from(ab).toString("base64");
        this.result = `data:${blob.type || "application/octet-stream"};base64,${b64}`;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      })
      .catch((err) => {
        if (this.onerror) this.onerror(err);
      });
  }
}

globalThis.OffscreenCanvas = NodeOffscreenCanvas;
globalThis.FileReader = NodeFileReader;

async function loadPngTexture(filePath) {
  const buf = fs.readFileSync(filePath);
  const meta = await sharp(buf).metadata();
  const img = new NodeOffscreenCanvas(meta.width || 1024, meta.height || 1024, buf);
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.needsUpdate = true;
  return tex;
}

async function run() {
  const webRoot = path.resolve(import.meta.dirname, "..");
  const texDir = path.join(webRoot, "public", "brand", "textures");

  const textures = {
    sideRight: await loadPngTexture(path.join(texDir, "l300-side-right.png")),
    sideLeft: await loadPngTexture(path.join(texDir, "l300-side-left.png")),
    frontBadge: await loadPngTexture(path.join(texDir, "l300-front-badge.png")),
    plate: await loadPngTexture(path.join(texDir, "l300-plate.png")),
    rearBadge: await loadPngTexture(path.join(texDir, "l300-rear-badge.png")),
  };

  const handle = buildOtwL300(textures);
  // Hide additive cone beams inside static GLB (Blender/C4D artists prefer crisp geometry + emissive headlights)
  for (const beam of handle.headlightBeams) {
    beam.visible = false;
  }

  const exporter = new GLTFExporter();
  const glbBuffer = await exporter.parseAsync(handle.root, {
    binary: true,
    onlyVisible: true,
    maxTextureSize: 2048,
  });

  const outBytes = Buffer.from(glbBuffer);

  const dest1 = path.resolve(webRoot, "..", "3d-assets", "otw-l300-render-ready.glb");
  fs.mkdirSync(path.dirname(dest1), { recursive: true });
  fs.writeFileSync(dest1, outBytes);

  // Verify GLB header & JSON chunk summary
  const magic = outBytes.subarray(0, 4).toString("ascii");
  const version = outBytes.readUInt32LE(4);
  const jsonLen = outBytes.readUInt32LE(12);
  const gltfJson = JSON.parse(outBytes.subarray(20, 20 + jsonLen).toString("utf8"));

  console.log(`Exported GLB successfully!`);
  console.log(`  Magic: ${magic} v${version}, Size: ${(outBytes.length / 1024).toFixed(1)} KB`);
  console.log(`  Nodes: ${gltfJson.nodes?.length || 0}, Meshes: ${gltfJson.meshes?.length || 0}, Materials: ${gltfJson.materials?.length || 0}, Embedded PNGs: ${gltfJson.images?.length || 0}`);
  console.log(`  Saved to: ${dest1}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
