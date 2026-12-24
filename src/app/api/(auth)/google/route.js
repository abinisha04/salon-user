import { OAuth2Client } from "google-auth-library";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/user/schema";
import { generateToken } from "@/lib/jwt";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const client = new OAuth2Client(CLIENT_ID);

export async function POST(request) {
  try {
    const { credential } = await request.json();

    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: CLIENT_ID,
    });
    const payload = ticket.getPayload();

    if (!payload.email_verified) {
      return NextResponse.json(
        { message: "Google email is not verified." },
        { status: 401 },
      );
    }

    const email = payload.email.toLowerCase();

    await connectDB();
    const existingUser = await User.findOne({ email }).lean();

    if (!existingUser) {
      return NextResponse.json({
        success: true,
        isNewUser: true,
        email,
        name: payload.name || "",
      });
    }

    const loginToken = generateToken({
      userId: existingUser._id,
      shopId: existingUser.shopId,
      email: existingUser.email,
    });

    await User.updateOne(
      { _id: existingUser._id },
      { $set: { token: loginToken } },
    );
    existingUser.token = loginToken;

    const response = NextResponse.json({
      success: true,
      isNewUser: false,
      user: existingUser,
    });

    response.cookies.set({
      name: "userToken",
      value: loginToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: "Google login failed." },
      { status: 401 },
    );
  }
}