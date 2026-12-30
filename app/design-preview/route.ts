import { brotliDecompressSync } from "node:zlib";
import { createHash } from "node:crypto";
import { PART_0 } from "./payload/part0";
import { PART_1 } from "./payload/part1";
import { PART_2 } from "./payload/part2";
import { PART_3 } from "./payload/part3";
import { PART_4 } from "./payload/part4";
import { PART_5 } from "./payload/part5";
import { PART_6 } from "./payload/part6";
import { PART_7 } from "./payload/part7";
import { PART_8 } from "./payload/part8";
import { PART_9 } from "./payload/part9";
import { PART_10 } from "./payload/part10";
import { PART_11 } from "./payload/part11";
import { PART_12 } from "./payload/part12";
import { PART_13 } from "./payload/part13";
import { PART_14 } from "./payload/part14";
import { PART_15 } from "./payload/part15";
import { PART_16 } from "./payload/part16";
import { PART_17 } from "./payload/part17";
import { PART_18 } from "./payload/part18";
import { PART_19 } from "./payload/part19";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encodedPrototype = [
  PART_0, PART_1, PART_2, PART_3, PART_4, PART_5, PART_6, PART_7, PART_8, PART_9, PART_10, PART_11, PART_12, PART_13, PART_14, PART_15, PART_16, PART_17, PART_18, PART_19
].join("");

const expectedSha256 = "1eb3db428a919bafb2e1cba6275a25e87cc1c9641baab585a159503b3c5e1124";

function getClerkScripts() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const encodedDomain = publishableKey.split("_")[2] ?? "";
  const frontendApi = encodedDomain
    ? Buffer.from(encodedDomain, "base64").toString("utf8").replace(/[$]$/, "")
    : "";

  const configured = publishableKey.startsWith("pk_") &&
    /^[a-z0-9.-]+$/i.test(frontendApi);

  if (!configured) {
    return {
      configured: false,
      html: '<script>window.__ASTVIBE_CLERK_CONFIGURED__ = false;</script>',
    };
  }

  const safeKey = publishableKey.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return {
    configured: true,
    html: `
      <script>window.__ASTVIBE_CLERK_CONFIGURED__ = true;</script>
      <script defer crossorigin="anonymous" src="https://${frontendApi}/npm/@clerk/ui@1/dist/ui.browser.js"></script>
      <script defer crossorigin="anonymous" data-clerk-publishable-key="${safeKey}" src="https://${frontendApi}/npm/@clerk/clerk-js@6/dist/clerk.browser.js"></script>
    `,
  };
}

export async function GET() {
  const html = brotliDecompressSync(Buffer.from(encodedPrototype, "base64"));
  const actualSha256 = createHash("sha256").update(html).digest("hex");

  if (actualSha256 !== expectedSha256) {
    return new Response("Uploaded ASTvibe prototype integrity check failed.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const sourceHtml = html.toString("utf8");
  const clerk = getClerkScripts();
  const servedHtml = sourceHtml.replace("</head>", clerk.html + "\n</head>");

  if (servedHtml === sourceHtml) {
    return new Response("ASTvibe prototype head insertion point was not found.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new Response(servedHtml, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-ASTvibe-Design-Source": "uploaded-prototype-clerk",
      "X-ASTvibe-Prototype-SHA256": actualSha256,
      "X-ASTvibe-Clerk-Configured": clerk.configured ? "true" : "false",
    },
  });
}
