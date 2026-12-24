import crypto from "node:crypto";

export interface MidtransItemDetail {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface CreateSnapTransactionParams {
  orderId: string;
  grossAmount: number;
  customer: {
    firstName: string;
    email: string;
    phone: string;
    address: string;
  };
  items: MidtransItemDetail[];
  finishUrl?: string;
}

export interface MidtransSnapResponse {
  token: string;
  redirectUrl: string;
}

export function isMidtransProduction(): boolean {
  return process.env.MIDTRANS_IS_PRODUCTION === "true";
}

export function isMidtransConfigured(): boolean {
  return Boolean(process.env.MIDTRANS_SERVER_KEY);
}

function getMidtransSnapApiUrl(): string {
  return isMidtransProduction()
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
}

function getMidtransCoreApiBaseUrl(): string {
  return isMidtransProduction()
    ? "https://api.midtrans.com/v2"
    : "https://api.sandbox.midtrans.com/v2";
}

export interface MidtransStatusApiResponse {
  status_code?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
  order_id?: string;
}

export async function getMidtransTransactionStatus(
  orderId: string,
): Promise<MidtransStatusApiResponse | null> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return null;

  try {
    const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
    const response = await fetch(
      `${getMidtransCoreApiBaseUrl()}/${encodeURIComponent(orderId)}/status`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Basic ${authHeader}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as MidtransStatusApiResponse;
  } catch {
    return null;
  }
}

export async function createSnapTransaction(
  params: CreateSnapTransactionParams,
): Promise<MidtransSnapResponse> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi di .env.");
  }

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
  const payload = {
    transaction_details: {
      order_id: params.orderId,
      gross_amount: Math.round(params.grossAmount),
    },
    item_details: params.items.map((item) => ({
      id: item.id.slice(0, 50),
      name: item.name.slice(0, 50),
      price: Math.round(item.price),
      quantity: item.quantity,
    })),
    customer_details: {
      first_name: params.customer.firstName.slice(0, 100),
      email: params.customer.email,
      phone: params.customer.phone,
      shipping_address: {
        first_name: params.customer.firstName.slice(0, 100),
        phone: params.customer.phone,
        address: params.customer.address.slice(0, 200),
      },
    },
    ...(params.finishUrl
      ? {
          callbacks: {
            finish: params.finishUrl,
          },
        }
      : {}),
  };

  const response = await fetch(getMidtransSnapApiUrl(), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = (await response.json()) as {
    token?: string;
    redirect_url?: string;
    error_messages?: string[];
  };

  if (!response.ok || !data.token || !data.redirect_url) {
    const message =
      data.error_messages?.join(", ") ??
      `Midtrans API error (${response.status})`;
    throw new Error(message);
  }

  return {
    token: data.token,
    redirectUrl: data.redirect_url,
  };
}

export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return false;

  const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${serverKey}`;
  const expected = crypto.createHash("sha512").update(raw).digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.signatureKey.toLowerCase(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
