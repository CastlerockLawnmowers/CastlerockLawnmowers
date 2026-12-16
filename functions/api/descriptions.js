export async function onRequestGet(context) {
  const { env } = context;
  const kv = env.INVENTORY_KV;

  if (!kv) {
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  }

  const raw = await kv.get("PRODUCT_DESCRIPTIONS");
  return new Response(raw || "{}", {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=300"
    }
  });
}
