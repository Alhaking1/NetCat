export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const base = env.PAYPAL_ENV === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';

    async function getAccessToken() {
      const auth = btoa(${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_SECRET});
      const res = await fetch(${base}/v1/oauth2/token, {
        method: 'POST',
        headers: {
          'Authorization': Basic ${auth},
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error_description || 'Failed to get PayPal access token');
      return data.access_token;
    }

    try {
      // 1. إنشاء طلب دفع جديد
      if (url.pathname === '/create-order' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const amount = body.amount || '4.99';
        const currency = body.currency || 'USD';
        const token = await getAccessToken();

        const res = await fetch(${base}/v2/checkout/orders, {
          method: 'POST',
          headers: {
            'Authorization': Bearer ${token},
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            intent: 'CAPTURE',
            purchase_units: [{
              amount: {
                currency_code: currency,
                value: String(amount),
              },
            }],
          }),
        });

        const order = await res.json();
        return new Response(JSON.stringify({ id: order.id, status: order.status }), {
          status: res.ok ? 200 : 400,
          headers: corsHeaders,
        });
      }

      // 2. تحصيل الدفع بعد موافقة العميل
      if (url.pathname === '/capture-order' && request.method === 'POST') {
        const { orderId } = await request.json();
        if (!orderId) {
          return new Response(JSON.stringify({ error: 'orderId is required' }), {
            status: 400,
            headers: corsHeaders,
          });
        }

        const token = await getAccessToken();
        const res = await fetch(${base}/v2/checkout/orders/${orderId}/capture, {
          method: 'POST',
          headers: {
            'Authorization': Bearer ${token},
            'Content-Type': 'application/json',
          },
        });

        const capture = await res.json();
        const paid = capture.status === 'COMPLETED';
        return new Response(JSON.stringify({ paid, status: capture.status, orderId: capture.id }), {
          status: res.ok ? 200 : 400,
          headers: corsHeaders,
        });
      }

      return new Response(JSON.stringify({ status: 'PayPal Worker Ready' }), {
        headers: corsHeaders,
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: corsHeaders,
      });
    }
  },
};
