import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(req) {
  try {
    const { fullname, email, number, messageText } = await req.json();

    if (
      !fullname?.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || "") ||
      !/^\d{10}$/.test(number || "") ||
      !messageText?.trim() ||
      messageText.length > 2000
    ) {
      return NextResponse.json({ success: false }, { status: 400 });
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    await transporter.sendMail({
      from: `"Zenth Salon Website" <${process.env.EMAIL_USER}>`,
      to: "abinisha710@gmail.com",
      replyTo: email,
      subject: `New message from ${fullname}`,
      text: `Name: ${fullname}\nEmail: ${email}\nMobile: +91 ${number}\n\n${messageText}`,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Contact email failed:", err.message);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}