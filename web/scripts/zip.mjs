// Packs ../extension into public/write-only-for-x.zip, so the download always matches the source.
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { crc32 } from "node:zlib";

const root = join(import.meta.dirname, "..", "..");
const names = readdirSync(join(root, "extension"), { recursive: true })
  .map((n) => `extension/${n.replaceAll("\\", "/")}`)
  .filter((n) => statSync(join(root, n)).isFile())
  .sort();
if (!names.includes("extension/manifest.json")) throw new Error("extension/manifest.json not found");

const files = [], index = [];
let offset = 0;
for (const name of names) {
  // shortcut: stored uncompressed (the bulk is already-compressed images); add deflate if the code grows large
  const data = readFileSync(join(root, name)), path = Buffer.from(name), crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x21, 12);
  local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(path.length, 26);
  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); local.copy(entry, 6, 4, 30); entry.writeUInt32LE(offset, 42);
  files.push(local, path, data);
  index.push(entry, path);
  offset += 30 + path.length + data.length;
}
const dir = Buffer.concat(index), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(names.length, 8); end.writeUInt16LE(names.length, 10);
end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
writeFileSync(join(import.meta.dirname, "..", "public", "write-only-for-x.zip"), Buffer.concat([...files, dir, end]));
console.log(`zipped ${names.length} extension files`);
