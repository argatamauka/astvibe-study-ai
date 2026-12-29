import { brotliDecompressSync } from "node:zlib";
import { createHash } from "node:crypto";
import { PART_0 } from "./payload/part0";
import { PART_1 } from "./payload/part1";
import { PART_2 } from "./payload/part2";
import { PART_3 } from "./payload/part3";
import { PART_4 } from "./payload/part4";
import { PART_5 } from "./payload/part5";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encodedPrototype = [PART_0, PART_1, PART_2, PART_3, PART_4, PART_5].join("");
const expectedSha256 = "f6cabe2dfa0513d039ef05adcecb100dc84e3961913f61756f20e7d7ae6b8e2b";

export async function GET() {
  const html = brotliDecompressSync(Buffer.from(encodedPrototype, "base64"));
  const actualSha256 = createHash("sha256").update(html).digest("hex");

  if (actualSha256 !== expectedSha256) {
    return new Response("Uploaded ASTvibe prototype integrity check failed.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(new Uint8Array(html), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "X-ASTvibe-Design-Source": "uploaded-prototype",
      "X-ASTvibe-Prototype-SHA256": actualSha256,
    },
  });
}
