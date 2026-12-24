// Watermark-free unlock. The student pays (JazzCash / Easypaisa), sends the receipt on
// WhatsApp, and receives one of these codes. Only SHA-256 hashes live in the code.
// NOTE: this check runs in the browser, so a technical user could bypass it.
// Move it to a server (e.g. Supabase) before relying on it for real income.

export const PAYMENT = {
  price: "Rs. 300", // one-time
  jazzcash: "03XX-XXXXXXX", // TODO: your JazzCash number
  easypaisa: "03XX-XXXXXXX", // TODO: your Easypaisa number
  accountName: "Your Name", // TODO
  whatsapp: "923XXXXXXXXX", // TODO: WhatsApp number in international format, no +
};

const HASHES = new Set([
  "148bff9a868bdeaee9a3df175964c6048abbe02a6b50f1167db6b64224791c64",
  "05c181df0f8eda516c3d3de1389c89871feefe514b6617171ce58786956c8293",
  "077f8718a699e010948c6facef01e2f473b5ff1e4e179aea48b6cec773fda51f",
  "471f1b40c6d82aee4c62372f2e56e97cb7c75ccabb52345639c36cc18e93d41c",
  "d39d9a96293fa878a2eff6cee8c91f578c25b3d3b6dab89d0ce9686a9226421e",
  "5cdfb8d6217d52b5c42fa7eeef3e5e4119e47684731c9f20cd2fe59dd3ff6242",
  "e6d7212bbbe45fad3778f3c1a76b1289c74e34545ee563d9447ac00f933dd178",
  "7c39cbbd67844f86c1facd314f6bb6295efaca4abc43bf85296a21420e8eb297",
  "d7950a9a4a703b2df1d1ac556484319205b70b7d7b2ac1ef5ccb32767df0c0a0",
  "59042f567a6fb6ed8d9495761c9ba433b2d146c3ed74c761680dfbf16ad56098",
  "87e489a3c3ddb7ea1710021103810f6a8597f19a647b66f4589baa3883f9012e",
  "d691aca7d9a7782c29690ce24426b2d04c8332a2f9d5cb86250974e547eb5ec8",
  "952febabf81c69784c887005018a950def8b5dfad9a4ebd9d949e3461f9f293c",
  "cddcf4f9c871405b2f06e6bad75052aaecb7a4baefe52e3b7feddf791e1f797a",
  "87284fc260b4ced675f3b4fb9bf40d05802138d2b38ee88de52ad84d51d65cbd",
  "201b3401668d396951a15362cdc6c3c4056d7e254cc44a943bdfd2fd532d1a6f",
  "1b4c5721e9deec396d4ad8106e3c86df879a5e2cffcffb01b569cd7a2812ee38",
  "0806edb6619d802bb65568b637d6314f3ac10cb17ff0956d32b7ae011f119769",
  "18aa1847774bf4b514cead056755e5cd6463f845b636edf076751b66753aac01",
  "720541807df6304e13319ecf8592790599faae7fa20a1d7480db6dc886d64133",
]);

const KEY = "writestyle.unlock.v1";

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function isUnlocked() {
  try {
    const h = localStorage.getItem(KEY);
    return !!h && HASHES.has(h);
  } catch {
    return false;
  }
}

/** Returns true and remembers the unlock if the code is valid. */
export async function redeem(code: string) {
  const h = await sha256(code.trim().toUpperCase());
  if (!HASHES.has(h)) return false;
  try {
    localStorage.setItem(KEY, h);
  } catch {
    /* private mode */
  }
  return true;
}
