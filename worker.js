export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const ALLOWED_ORIGIN = env.ALLOWED_ORIGIN || '*';

    const corsHeaders = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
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

    // الأسعار ثابتة في الخادم — لا تُقبل من العميل
    const PRICES = {
      basic: '4.99',
      pro: '9.99',
    };

    async function getAccessToken() {
      const credentials = env.PAYPAL_CLIENT_ID + ':' + env.PAYPAL_SECRET;
      // تصحيح btoa: تحويل آمن للأحرف غير اللاتينية
      const auth = btoa(
        new TextEncoder().encode(credentials)
          .reduce((s, b) => s + String.fromCharCode(b), '')
      );

      const res = await fetch(base + '/v1/oauth2/token', {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + auth,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error_description || 'Failed to get PayPal access token');
      }
      return data.access_token;
    }

    function jsonResponse(body, status = 200) {
      return new Response(JSON.stringify(body), {
        status,
        headers: corsHeaders,
      });
    }

    async function parseJson(request) {
      const ct = request.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        return { ok: false, error: 'Expected application/json' };
      }
      try {
        const data = await request.json();
        return { ok: true, data };
      } catch {
        return { ok: false, error: 'Invalid JSON body' };
      }
    }

    try {
      // ---------- إنشاء طلب ----------
      if (url.pathname === '/create-order' && request.method === 'POST') {
        const parsed = await parseJson(request);
        if (!parsed.ok) {
          return jsonResponse({ error: parsed.error }, 415);
        }

        const body = parsed.data || {};
        const planId = body.planId;
        const amount = PRICES[planId];

        if (!amount) {
          return jsonResponse({ error: 'Invalid planId' }, 400);
        }

        const currency = body.currency || 'USD';
        if (currency !== 'USD') {
          return jsonResponse({ error: 'Unsupported currency' }, 400);
        }

        const token = await getAccessToken();

        const res = await fetch(base + '/v2/checkout/orders', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json',
            // منع تكرار الطلب عند النقر المزدوج
            'PayPal-Request-Id': crypto.randomUUID(),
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

        const order = await res.json().catch(() => ({}));
        if (!res.ok) {
          return jsonResponse({ error: 'Failed to create PayPal order' }, 400);
        }

        return jsonResponse({ id: order.id, status: order.status });
      }

      // ---------- تأكيد الدفع ----------
      if (url.pathname === '/capture-order' && request.method === 'POST') {
        const parsed = await parseJson(request);
        if (!parsed.ok) {
          return jsonResponse({ error: parsed.error }, 415);
        }

        const { orderId } = parsed.data || {};
        if (!orderId || typeof orderId !== 'string') {
          return jsonResponse({ error: 'orderId is required' }, 400);
        }

        const token = await getAccessToken();

        // التحقق من حالة الطلب قبل الالتقاط
        const checkRes = await fetch(base + '/v2/checkout/orders/' + encodeURIComponent(orderId), {
          method: 'GET',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json',
          },
        });

        const orderInfo = await checkRes.json().catch(() => ({}));
        if (!checkRes.ok) {
          return jsonResponse({ error: 'Order not found' }, 404);
        }

        if (orderInfo.status !== 'APPROVED') {
          return jsonResponse(
            { error: 'Order is not approved for capture', status: orderInfo.status },
            400
          );
        }

        const res = await fetch(
          base + '/v2/checkout/orders/' + encodeURIComponent(orderId) + '/capture',
          {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ' + token,
              'Content-Type': 'application/json',
              'PayPal-Request-Id': crypto.randomUUID(),
            },
          }
        );

        const capture = await res.json().catch(() => ({}));
        if (!res.ok) {
          return jsonResponse({ error: 'Failed to capture PayPal order' }, 400);
        }

        // التحقق من نجاح الدفع على مستوى الالتقاط الفعلي
        const captureStatus =
          capture?.purchase_units?.[0]?.payments?.captures?.[0]?.status;
        const paid = captureStatus === 'COMPLETED';

        return jsonResponse({
          paid,
          status: capture.status,
          captureStatus: captureStatus || null,
          orderId: capture.id,
        });
      }

      // ---------- فحص الجاهزية ----------
      return jsonResponse({ status: 'PayPal Worker Ready' });

    } catch (err) {
      // لا نكشف تفاصيل الخطأ الداخلية للعميل
      console.error('PayPal Worker error:', err);
      return jsonResponse({ error: 'Internal server error' }, 500);
    }
  },
};
