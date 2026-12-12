export async function onRequestGet(context) {
  const all = await context.env.INVENTORY_KV.get('ALL_PRODUCTS');
  return new Response(all || '[]', {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}
