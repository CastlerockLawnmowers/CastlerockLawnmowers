function escXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function onRequestGet(context) {
  const { env } = context;
  const kv = env.INVENTORY_KV;

  if (!kv) {
    return new Response("KV not bound", { status: 500 });
  }

  const [rawProducts, rawDescs] = await Promise.all([
    kv.get("ALL_PRODUCTS"),
    kv.get("PRODUCT_DESCRIPTIONS")
  ]);

  const products = rawProducts ? JSON.parse(rawProducts) : [];
  const descs = rawDescs ? JSON.parse(rawDescs) : {};
  const baseUrl = "https://castlerocklawnmowers.com";

  const itemsXml = products
    .filter(p => p && p.partNumber && p.name && Number(p.retailPriceGbp) > 0 && p.img && !p.img.includes("CLR Logo"))
    .map(p => {
      const sku = p.partNumber.trim();
      const title = escXml(p.name.trim());
      const descText = descs[sku] || `${p.name.trim()} - Supplied with full manufacturer warranty and local workshop support from Castlerock Lawnmowers, BT51.`;
      const desc = escXml(descText);
      const link = escXml(`${baseUrl}/shop.html?cat=${encodeURIComponent(p.category || "lawnmowers")}&sku=${encodeURIComponent(sku)}`);
      const imgUrl = p.img.startsWith("http") ? p.img : `${baseUrl}/${p.img.replace(/^\/+/, "")}`;
      const imageLink = escXml(imgUrl);
      const price = `${Number(p.retailPriceGbp).toFixed(2)} GBP`;
      const availability = p.inStock ? "in_stock" : "out_of_stock";
      const brand = escXml(p.brand || (p.name.split(" ")[0] || "Hecht"));

      return `    <item>
      <g:id>${escXml(sku)}</g:id>
      <g:title>${title}</g:title>
      <g:description>${desc}</g:description>
      <g:link>${link}</g:link>
      <g:image_link>${imageLink}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>${availability}</g:availability>
      <g:price>${price}</g:price>
      <g:brand>${brand}</g:brand>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://google.com" version="2.0">
  <channel>
    <title>Castlerock Lawnmowers Live Catalog</title>
    <link>${baseUrl}</link>
    <description>Sales, servicing and repairs in Castlerock, Northern Ireland</description>
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600"
    }
  });
}
