"use client";

declare global {
  interface Window {
    snap?: {
      pay: (
        snapToken: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        },
      ) => void;
    };
  }
}

let snapScriptPromise: Promise<boolean> | null = null;

export function loadMidtransSnapScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.snap) return Promise.resolve(true);
  if (snapScriptPromise) return snapScriptPromise;

  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
  if (!clientKey) {
    return Promise.resolve(false);
  }

  const isProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
  const src = isProd
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";

  snapScriptPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.setAttribute("data-client-key", clientKey);
    script.async = true;
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => {
      snapScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return snapScriptPromise;
}

export async function openMidtransSnap(params: {
  snapToken: string;
  paymentUrl?: string | null;
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: () => void;
  onClose?: () => void;
}) {
  const loaded = await loadMidtransSnapScript();
  if (loaded && window.snap) {
    window.snap.pay(params.snapToken, {
      onSuccess: () => params.onSuccess?.(),
      onPending: () => params.onPending?.(),
      onError: () => params.onError?.(),
      onClose: () => params.onClose?.(),
    });
    return;
  }

  if (params.paymentUrl) {
    window.location.href = params.paymentUrl;
  }
}
