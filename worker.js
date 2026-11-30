export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const ALLOWED_ORIGIN = env.ALLOWED_ORIGIN || '*';

    const corsHeaders = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const base = env.PAYPAL_ENV === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';

    const PRICES = {
      basic: '4.99',
      pro: '9.99',
    };

    async function getAccessToken(env) {
      const credentials = env.PAYPAL_CLIENT_ID + ':' + env.PAYPAL_SECRET;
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

    function rawEd25519SeedToPkcs8(seed32) {
      if (seed32.length !== 32) {
        throw new Error('LICENSE_PRIVATE_KEY must be 32 raw bytes (base64)');
      }
      const prefix = new Uint8Array([
        0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06,
        0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
      ]);
      const pkcs8 = new Uint8Array(prefix.length + seed32.length);
      pkcs8.set(prefix, 0);
      pkcs8.set(seed32, prefix.length);
      return pkcs8;
    }

    async function signLicensePayload(payload, privateKeyB64) {
      const enc = new TextEncoder();
      const payloadBytes = enc.encode(JSON.stringify(payload));

      const rawKey = Uint8Array.from(atob(privateKeyB64.trim()), (c) => c.charCodeAt(0));
      const pkcs8Bytes = rawEd25519SeedToPkcs8(rawKey);

      const key = await crypto.subtle.importKey(
        'pkcs8',
        pkcs8Bytes,
        { name: 'Ed25519' },
        false,
        ['sign']
      );

      const signature = await crypto.subtle.sign('Ed25519', key, payloadBytes);

      return {
        payload,
        signature: btoa(String.fromCharCode(...new Uint8Array(signature))),
      };
    }

    try {
      if (url.pathname === '/create-order' && request.method === 'POST') {
        const parsed = await parseJson(request);
        if (!parsed.ok) {
          return jsonResponse({ error: parsed.error }, 415);
        }

        const body = parsed.data ?? {};
        const planId = typeof body.planId === 'string' ? body.planId.trim() : '';
        const amount = PRICES[planId];

        if (!amount) {
          return jsonResponse({ error: 'Invalid planId' }, 400);
        }

        const currency = body.currency || 'USD';
        if (currency !== 'USD') {
          return jsonResponse({ error: 'Unsupported currency' }, 400);
        }

        const token = await getAccessToken(env);

        const res = await fetch(`${base}/v2/checkout/orders`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'PayPal-Request-Id': crypto.randomUUID(),
          },
          body: JSON.stringify({
            intent: 'CAPTURE',
            purchase_units: [
              {
                amount: {
                  currency_code: currency,
                  value: amount,
                },
              },
            ],
          }),
        });

        const order = await res.json().catch(() => ({}));
        if (!res.ok) {
          return jsonResponse({ error: 'Failed to create PayPal order' }, 400);
        }

        const approveUrl = Array.isArray(order.links)
          ? order.links.find((l) => l.rel === 'approve')?.href ?? null
          : null;

        return jsonResponse({
          id: order.id,
          status: order.status,
          approveUrl,
        });
      }

      if (url.pathname === '/capture-order' && request.method === 'POST') {
        const parsed = await parseJson(request);
        if (!parsed.ok) {
          return jsonResponse({ error: parsed.error }, 415);
        }

        const data = parsed.data ?? {};
        const orderId = typeof data.orderId === 'string' ? data.orderId.trim() : '';
        const deviceId = typeof data.deviceId === 'string' ? data.deviceId.trim() : '';
        const planId = typeof data.planId === 'string' && data.planId.trim()
          ? data.planId.trim()
          : 'pro';

        if (!orderId) {
          return jsonResponse({ error: 'orderId is required' }, 400);
        }

        const token = await getAccessToken(env);

        const checkRes = await fetch(
          `${base}/v2/checkout/orders/${encodeURIComponent(orderId)}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }
        );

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
          `${base}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
              'PayPal-Request-Id': crypto.randomUUID(),
            },
          }
        );

        const capture = await res.json().catch(() => ({}));
        if (!res.ok) {
          return jsonResponse({ error: 'Failed to capture PayPal order' }, 400);
        }

        const captureStatus =
          capture?.purchase_units?.[0]?.payments?.captures?.[0]?.status ?? null;
        const paid = captureStatus === 'COMPLETED';

        let license = null;
        if (paid && deviceId && env.LICENSE_PRIVATE_KEY) {
          license = await signLicensePayload(
            {
              app: 'netcat',
              orderId: capture.id ?? orderId,
              deviceId,
              planId,
              issuedAt: new Date().toISOString(),
            },
            env.LICENSE_PRIVATE_KEY
          );
        }

        return jsonResponse({
          paid,
          status: capture.status ?? null,
          captureStatus,
          orderId: capture.id ?? orderId,
          license,
        });
      }

      return jsonResponse({ status: 'PayPal Worker Ready' });

    } catch (err) {
      console.error('PayPal Worker error:', err);
      return jsonResponse({ error: 'Internal server error' }, 500);
    }
  },
};
