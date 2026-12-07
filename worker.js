// NetCut PayPal + signed-license Worker.
// Deploy secrets with `wrangler secret put` ONLY:
//   PAYPAL_CLIENT_ID, PAYPAL_SECRET, LICENSE_PRIVATE_KEY
//   PAYPAL_ENV (sandbox|live), ALLOWED_ORIGIN (optional)
// No private key or PayPal secret is stored in this file.

const PLANS = {
  basic: { amount: '4.99', lifetime: false },
  pro: { amount: '9.99', lifetime: true },
};

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const jsonResponse = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: corsHeaders });

    const parseJson = async () => {
      const ct = request.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return { ok: false, error: 'Expected application/json' };
      try {
        return { ok: true, data: await request.json() };
      } catch {
        return { ok: false, error: 'Invalid JSON body' };
      }
    };

    const base = env.PAYPAL_ENV === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';

    async function paypalToken() {
      // Trim pasted secrets; trailing newlines/spaces cause PayPal 401s.
      const clientId = String(env.PAYPAL_CLIENT_ID || '').trim();
      const secret = String(env.PAYPAL_SECRET || '').trim();
      const credentials = `${clientId}:${secret}`;
      const encoded = btoa(
        new TextEncoder().encode(credentials)
          .reduce((s, b) => s + String.fromCharCode(b), '')
      );
      const res = await fetch(`${base}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${encoded}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error_description || 'PayPal token failed');
      return data.access_token;
    }

    function base64UrlEncode(bytes) {
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function rawEd25519SeedToPkcs8(seed32) {
      if (seed32.length !== 32) throw new Error('LICENSE_PRIVATE_KEY must be 32 raw bytes (base64)');
      const prefix = new Uint8Array([
        0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06,
        0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
      ]);
      const pkcs8 = new Uint8Array(prefix.length + seed32.length);
      pkcs8.set(prefix, 0);
      pkcs8.set(seed32, prefix.length);
      return pkcs8;
    }

    async function signLicense(payload) {
      const raw = Uint8Array.from(atob(env.LICENSE_PRIVATE_KEY.trim()), (c) => c.charCodeAt(0));
      const key = await crypto.subtle.importKey(
        'pkcs8',
        rawEd25519SeedToPkcs8(raw),
        { name: 'Ed25519' },
        false,
        ['sign'],
      );
      const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
      const signature = new Uint8Array(await crypto.subtle.sign('Ed25519', key, payloadBytes));
      return `${base64UrlEncode(payloadBytes)}.${base64UrlEncode(signature)}`;
    }

    try {
      // Device-bound free trial. The earliest start ever seen for a device id
      // wins, so uninstalling/reinstalling cannot restart the 7-day trial.
      if (
        (url.pathname === '/trial-start' || url.pathname === '/trial-status') &&
        request.method === 'POST'
      ) {
        const parsed = await parseJson();
        if (!parsed.ok) return jsonResponse({ error: parsed.error }, 415);

        const body = parsed.data || {};
        const deviceId = String(body.deviceId || '').trim();
        if (!/^[A-Za-z0-9_-]{6,64}$/.test(deviceId)) {
          return jsonResponse({ error: 'deviceId is required' }, 400);
        }
        if (!env.TRIALS) {
          return jsonResponse({ error: 'Trial storage is not configured' }, 503);
        }

        const now = Date.now();
        const trialMs = 7 * 24 * 60 * 60 * 1000;
        const key = `trial:${deviceId}`;
        const stored = Number(await env.TRIALS.get(key)) || 0;

        if (url.pathname === '/trial-status') {
          if (!stored) return jsonResponse({ exists: false, serverNow: now });
          return jsonResponse({
            exists: true,
            startedAt: stored,
            serverNow: now,
            trialDays: 7,
            remainingMs: Math.max(0, stored + trialMs - now),
          });
        }

        // Accept a client-provided start only to migrate an existing local
        // trial. It can only make the trial older, never longer, and future
        // timestamps are ignored.
        let candidate = Number(body.startedAt) || 0;
        if (!Number.isFinite(candidate) || candidate <= 0 || candidate > now) {
          candidate = now;
        }
        const startedAt = stored > 0 ? Math.min(stored, candidate) : candidate;
        if (!stored || startedAt < stored) {
          await env.TRIALS.put(key, String(startedAt));
        }

        return jsonResponse({
          exists: true,
          startedAt,
          serverNow: now,
          trialDays: 7,
          remainingMs: Math.max(0, startedAt + trialMs - now),
        });
      }

      if (url.pathname === '/create-order' && request.method === 'POST') {
        const parsed = await parseJson();
        if (!parsed.ok) return jsonResponse({ error: parsed.error }, 415);

        const body = parsed.data || {};
        const plan = String(body.planId || body.plan || 'pro').trim().toLowerCase();
        const selected = PLANS[plan];
        if (!selected) return jsonResponse({ error: 'Invalid planId' }, 400);

        const currency = body.currency || 'USD';
        if (currency !== 'USD') return jsonResponse({ error: 'Unsupported currency' }, 400);

        const token = await paypalToken();
        const purchaseUnit = {
          amount: { currency_code: currency, value: selected.amount },
          description: `NetCut ${plan}`,
        };
        const deviceId = String(body.deviceId || '').trim();
        if (deviceId) purchaseUnit.custom_id = deviceId;

        const res = await fetch(`${base}/v2/checkout/orders`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'PayPal-Request-Id': crypto.randomUUID(),
          },
          body: JSON.stringify({
            intent: 'CAPTURE',
            application_context: {
              return_url: body.returnUrl || 'netcut://paypal/success',
              cancel_url: body.cancelUrl || 'netcut://paypal/cancel',
              brand_name: 'NetCut',
              user_action: 'PAY_NOW',
            },
            purchase_units: [purchaseUnit],
          }),
        });

        const order = await res.json().catch(() => ({}));
        if (!res.ok) return jsonResponse({ error: 'Failed to create PayPal order' }, 400);

        const approvalUrl = Array.isArray(order.links)
          ? order.links.find((link) => link.rel === 'approve')?.href || ''
          : '';
        if (!approvalUrl) return jsonResponse({ error: 'PayPal did not return an approval URL' }, 400);

        return jsonResponse({
          id: order.id,
          status: order.status,
          planId: plan,
          approvalUrl,
          approveUrl: approvalUrl,
        });
      }

      if (url.pathname === '/capture-order' && request.method === 'POST') {
        const parsed = await parseJson();
        if (!parsed.ok) return jsonResponse({ error: parsed.error }, 415);

        const data = parsed.data || {};
        const orderId = String(data.orderId || data.orderID || '').trim();
        const deviceId = String(data.deviceId || '').trim();
        const requestedPlan = String(data.planId || data.plan || 'pro').trim().toLowerCase();

        if (!orderId) return jsonResponse({ error: 'orderId is required' }, 400);
        if (!deviceId) return jsonResponse({ error: 'deviceId is required' }, 400);
        if (!PLANS[requestedPlan]) return jsonResponse({ error: 'Invalid planId' }, 400);

        const token = await paypalToken();
        const checkRes = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        });
        const orderInfo = await checkRes.json().catch(() => ({}));
        if (!checkRes.ok) return jsonResponse({ error: 'Order not found' }, 404);

        // Never trust the plan sent by the client: derive it from the amount
        // PayPal actually charged. Otherwise a $4.99 order could be captured
        // as a $9.99 lifetime purchase.
        const unit = orderInfo?.purchase_units?.[0] || {};
        const paidCents = Math.round(Number(unit?.amount?.value || 0) * 100);
        const paidPlan = Object.keys(PLANS).find(
          (key) => Math.round(Number(PLANS[key].amount) * 100) === paidCents,
        );
        if (!paidPlan) {
          return jsonResponse({ error: 'Order amount does not match a plan' }, 400);
        }
        const orderDevice = String(unit?.custom_id || '').trim();
        if (orderDevice && orderDevice !== deviceId) {
          return jsonResponse({ error: 'Order is bound to another device' }, 400);
        }

        let capture = orderInfo;
        let captureStatus = null;
        if (orderInfo.status === 'APPROVED') {
          const res = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
              'PayPal-Request-Id': crypto.randomUUID(),
            },
          });
          capture = await res.json().catch(() => ({}));
          if (!res.ok) return jsonResponse({ error: 'Failed to capture PayPal order' }, 400);

          captureStatus =
            capture?.purchase_units?.[0]?.payments?.captures?.[0]?.status || null;
          if (captureStatus !== 'COMPLETED' && capture.status !== 'COMPLETED') {
            return jsonResponse(
              { approved: false, status: capture.status, error: 'Payment not completed' },
              400,
            );
          }
        } else if (orderInfo.status === 'COMPLETED') {
          // The capture may have succeeded on an earlier attempt while the
          // response was lost. Reissue the license idempotently.
          captureStatus = 'COMPLETED';
        } else {
          return jsonResponse(
            { error: 'Order is not approved for capture', status: orderInfo.status },
            400,
          );
        }

        const selected = PLANS[paidPlan];
        const isLifetime = selected.lifetime;
        // Reissuing a completed yearly order must not restart the year.
        const issuedAt = orderInfo.status === 'COMPLETED' && orderInfo.update_time
          ? (Date.parse(orderInfo.update_time) || Date.now())
          : Date.now();
        const payload = {
          app: 'netcut',
          deviceId,
          planId: paidPlan,
          issuedAt,
          expiresAt: isLifetime ? 0 : issuedAt + YEAR_MS,
          orderId: capture.id || orderId,
        };

        // The signed Ed25519 token is the only proof of purchase. A short
        // code derived from a secret shipped in the APK is forgeable and must
        // never unlock Pro.
        let license = null;
        let licenseError = null;
        if (env.LICENSE_PRIVATE_KEY) {
          try {
            license = await signLicense(payload);
          } catch (err) {
            licenseError = String(err?.message || err);
          }
        }

        if (!license) {
          return jsonResponse(
            {
              approved: true,
              status: 'COMPLETED',
              orderId: capture.id || orderId,
              error: `License signing is unavailable. Contact support with your order ID.${licenseError ? ` (${licenseError})` : ''}`,
            },
            500,
          );
        }

        return jsonResponse({
          approved: true,
          status: capture.status || 'COMPLETED',
          captureStatus,
          orderId: capture.id || orderId,
          deviceId,
          planId: paidPlan,
          license,
        });
      }

      return jsonResponse({ status: 'NetCut Worker Ready', version: '1.0.0' });
    } catch (err) {
      return jsonResponse({ error: String(err?.message || err) }, 500);
    }
  },
};
