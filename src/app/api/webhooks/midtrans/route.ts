import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyMidtransSignature } from "@/lib/midtrans";
import { applyMidtransStatusUpdate } from "@/lib/midtrans-sync";

interface MidtransNotificationBody {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as MidtransNotificationBody;
    const {
      order_id: midtransOrderId,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      transaction_status: txStatus,
      fraud_status: fraudStatus,
      payment_type: paymentType,
    } = body;

    if (
      !midtransOrderId ||
      !statusCode ||
      !grossAmount ||
      !signatureKey ||
      !txStatus
    ) {
      return NextResponse.json(
        { message: "Payload notifikasi tidak lengkap." },
        { status: 400 },
      );
    }

    const isValidSignature = verifyMidtransSignature({
      orderId: midtransOrderId,
      statusCode,
      grossAmount,
      signatureKey,
    });

    if (!isValidSignature) {
      return NextResponse.json(
        { message: "Signature tidak valid." },
        { status: 401 },
      );
    }

    await applyMidtransStatusUpdate({
      midtransOrderId,
      transactionStatus: txStatus,
      fraudStatus,
      paymentType,
    });

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/orders");
    revalidatePath("/seller/orders");
    revalidatePath("/seller/dashboard");
    revalidatePath("/seller/products");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/products");

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[midtrans-webhook]", err);
    return NextResponse.json(
      { message: "Gagal memproses webhook Midtrans." },
      { status: 500 },
    );
  }
}
