import { NextResponse } from "next/server";
import { checkAuthKey } from "@/lib/authkey";

export async function POST(request) {
  try {
    const authError = checkAuthKey(request);
    if (authError) return authError;

    const { phone, customerName, date, time, service, groomer, amount } =
      await request.json();

    if (
      !phone ||
      !customerName ||
      !date ||
      !time ||
      !service ||
      !groomer ||
      !amount
    ) {
      return NextResponse.json(
        { success: false, message: "All fields are required" },
        { status: 400 },
      );
    }

    // While WHATSAPP_TEST_NUMBER is in .env, the message goes to YOUR number
    const cleanPhone = String(phone).replace(/\D/g, "").slice(-10);
    const to = process.env.WHATSAPP_TEST_NUMBER || `91${cleanPhone}`;
    console.log("📲 Sending to:", to);

    const payload = {
      integrated_number: "919488219213",
      content_type: "template",
      payload: {
        messaging_product: "whatsapp",
        type: "template",
        template: {
          name: "saloon_1",
          language: { code: "en", policy: "deterministic" },
          namespace: "bc6fb725_b443_4c80_af79_1ca45f1e98bd",
          to_and_components: [
            {
              to: [to],
              components: {
                body_1: { type: "text", value: String(customerName) }, // position 1: name
                body_2: { type: "text", value: String(date) }, // position 2: date
                body_6: { type: "text", value: String(time) }, // position 3: time
                body_3: { type: "text", value: String(service) }, // position 4: service
                body_4: { type: "text", value: String(groomer) }, // position 5: groomer
                body_5: { type: "text", value: String(amount) }, // position 6: amount
              },
            },
          ],
        },
      },
    };

    const response = await fetch(
      "https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authkey: process.env.MSG91_AUTH_KEY,
        },
        body: JSON.stringify(payload),
      },
    );

    const data = await response.text();
    console.log("📲 WhatsApp:", response.status, data);

    return NextResponse.json(
      { success: response.ok, data },
      { status: response.ok ? 200 : response.status },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 },
    );
  }
}
