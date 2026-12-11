export async function onRequestGet(context) {
  const sku = context.params.sku;
  const itemRaw = await context.env.INVENTORY_KV.get(sku);

  if (!itemRaw) {
    return new Response(JSON.stringify({ error: 'Product not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(itemRaw, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}
