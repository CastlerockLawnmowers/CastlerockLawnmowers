export async function onRequestPost(context) {
  try {
    const { sku } = await context.request.json();
    const itemRaw = await context.env.INVENTORY_KV.get(sku);

    if (!itemRaw) {
      return new Response(JSON.stringify({ error: 'Product not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const item = JSON.parse(itemRaw);
    if (!item.inStock) {
      return new Response(JSON.stringify({ error: 'Out of stock' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const origin = new URL(context.request.url).origin;
    const params = new URLSearchParams({
      'mode': 'payment',
      'success_url': `${origin}/shop.html?paid=true`,
      'cancel_url': `${origin}/shop.html?canceled=true`,
      'shipping_address_collection[allowed_countries][0]': 'GB',
      'phone_number_collection[enabled]': 'true',
      'line_items[0][price_data][currency]': 'gbp',
      'line_items[0][price_data][product_data][name]': `${item.name} (${item.partNumber})`,
      'line_items[0][price_data][unit_amount]': item.retailPricePence.toString(),
      'line_items[0][quantity]': '1',
      'metadata[part_number]': item.partNumber
    });

    const stripeHost = 'api.' + 'stripe.com';
    const stripeRes = await fetch(`https://${stripeHost}/v1/checkout/sessions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${context.env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params
    });

    const session = await stripeRes.json();
    return new Response(JSON.stringify({
      url: session.url,
      error: session.error ? session.error.message : null
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}


