// // src/app/api/proxy/route.js
// // ✅ This runs on the SERVER — AUTH_KEY is safe here

// import { NextResponse } from "next/server";

// export async function GET(request) {
//   // ✅ Read env vars INSIDE the function — always works
//   const AUTH_KEY = process.env.AUTH_KEY;
//   const BACKEND_URL = process.env.BACKEND_URL;

//   // 🔍 Debug logs — check your terminal
//   console.log("AUTH_KEY:", AUTH_KEY);
//   console.log("BACKEND_URL:", BACKEND_URL);

//   const { searchParams } = new URL(request.url);
//   const endpoint = searchParams.get("endpoint");
//   searchParams.delete("endpoint");

//   const queryString = searchParams.toString();
//   const url = `${BACKEND_URL}/api/${endpoint}${queryString ? `?${queryString}` : ""}`;

//   console.log("Fetching:", url);

//   try {
//     const res = await fetch(url, {
//       headers: { "x-auth-key": AUTH_KEY },
//     });

//     console.log("Backend status:", res.status);

//     const data = await res.json();
//     return NextResponse.json(data);
//   } catch (err) {
//     console.error("Proxy GET error:", err.message);
//     return NextResponse.json({ success: false, error: err.message }, { status: 500 });
//   }
// }

// export async function POST(request) {
//   // ✅ Read env vars INSIDE the function
//   const AUTH_KEY = process.env.AUTH_KEY;
//   const BACKEND_URL = process.env.BACKEND_URL;

//   const body = await request.json();
//   const { endpoint, ...payload } = body;

//   const url = `${BACKEND_URL}/api/${endpoint}`;

//   console.log("POST Fetching:", url);

//   try {
//     const res = await fetch(url, {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         "x-auth-key": AUTH_KEY,
//       },
//       body: JSON.stringify(payload),
//     });

//     console.log("Backend status:", res.status);

//     const data = await res.json();
//     return NextResponse.json(data);
//   } catch (err) {
//     console.error("Proxy POST error:", err.message);
//     return NextResponse.json({ success: false, error: err.message }, { status: 500 });
//   }
// }

// export async function PUT(request) {
//   // ✅ Read env vars INSIDE the function
//   const AUTH_KEY = process.env.AUTH_KEY;
//   const BACKEND_URL = process.env.BACKEND_URL;

//   const body = await request.json();
//   const { endpoint, ...payload } = body;

//   const url = `${BACKEND_URL}/api/${endpoint}`;

//   console.log("PUT Fetching:", url);

//   try {
//     const res = await fetch(url, {
//       method: "PUT",
//       headers: {
//         "Content-Type": "application/json",
//         "x-auth-key": AUTH_KEY,
//       },
//       body: JSON.stringify(payload),
//     });

//     console.log("Backend status:", res.status);

//     const data = await res.json();
//     return NextResponse.json(data);
//   } catch (err) {
//     console.error("Proxy PUT error:", err.message);
//     return NextResponse.json({ success: false, error: err.message }, { status: 500 });
//   }
// }

// src/app/api/proxy/route.js
// ✅ Runs on SERVER — AUTH_KEY is never exposed to browser

import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import connectDB from "@/lib/db";
import User from "@/models/user/schema";

// ✅ User app-ku allowed endpoints மட்டும்
// User-கிட்ட delete permission இல்லை — shop மட்டும் delete பண்ணலாம்
const ALLOWED_ENDPOINTS = [
  "getAppointment",
  "postAppointment",
  "putAppointment",
  "getShop",
  "postUser",
  "putUser",
  "getUser",
  "updateFcmToken",
  "getGroomer",
  "getService",
  "getLeave",
  "getRating",
  "postRating",
  "getShopFeedback",
  "putRating",
  "sendOtp",
  "verifyOtop",
  "whatsapp",
  "whatsappReschedule",
  "whatsappCancel",
];

// ✅ Reusable endpoint validator
function validateEndpoint(endpoint) {
  if (!endpoint || !ALLOWED_ENDPOINTS.includes(endpoint)) {
    return NextResponse.json(
      { success: false, error: "Invalid endpoint" },
      { status: 400 },
    );
  }
  return null;
}

// These work without login
const PUBLIC_ENDPOINTS = [
  "getShop",
  "getShopFeedback",
  "getRating",
  "postUser",
  "sendOtp",
  "verifyOtop",
];

// Is the logged-in user still in the database?
async function checkUser(request, endpoint, userId) {
  if (PUBLIC_ENDPOINTS.includes(endpoint)) return null;

  let payload;
  try {
    const token = request.cookies.get("userToken")?.value;
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return NextResponse.json({ success: false }, { status: 401 });
  }

  await connectDB();
  if (!(await User.exists({ _id: payload.userId }))) {
    const response = NextResponse.json({ success: false }, { status: 401 });
    response.cookies.delete("userToken");
    return response;
  }

  // A user can't use another user's id
  if (userId && userId !== payload.userId) {
    return NextResponse.json({ success: false }, { status: 403 });
  }
  return null;
}

// ✅ GET
export async function GET(request) {
  const AUTH_KEY = process.env.AUTH_KEY;

  const { searchParams } = new URL(request.url);
  const endpoint = searchParams.get("endpoint");

  // 🚫 Whitelist check
  const endpointError = validateEndpoint(endpoint);
  if (endpointError) return endpointError;

  // inside GET
  const userError = await checkUser(
    request,
    endpoint,
    searchParams.get("userId"),
  );
  if (userError) return userError;

  searchParams.delete("endpoint");
  const queryString = searchParams.toString();
  const url = new URL(
    `/api/${endpoint}${queryString ? `?${queryString}` : ""}`,
    request.url,
  );

  try {
    const res = await fetch(url, {
      headers: { "x-auth-key": AUTH_KEY },
      // signal: AbortSignal.timeout(60000),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    // console.error("Proxy GET error:", err.message);
    return NextResponse.json(
      {
        success: false,
        error: "Request failed",
        // ✅ Development-la மட்டும் details காட்டும்
        ...(process.env.NODE_ENV !== "production" && { details: err.message }),
      },
      { status: 500 },
    );
  }
}

// ✅ POST
// ✅ POST
export async function POST(request) {
  const AUTH_KEY = process.env.AUTH_KEY;

  const body = await request.json();
  const { endpoint, ...payload } = body;

  // 🚫 Whitelist check
  const endpointError = validateEndpoint(endpoint);
  if (endpointError) return endpointError;

  const userError = await checkUser(request, endpoint, payload.userId);
  if (userError) return userError;

  const url = new URL(`/api/${endpoint}`, request.url);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-auth-key": AUTH_KEY,
        cookie: request.headers.get("cookie") || "",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    const response = NextResponse.json(data, { status: res.status });

    // Pass the login cookie from signup to the browser
    res.headers.getSetCookie().forEach((cookie) => {
      response.headers.append("set-cookie", cookie);
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: "Request failed",
        ...(process.env.NODE_ENV !== "production" && { details: err.message }),
      },
      { status: 500 },
    );
  }
}

// ✅ PUT
export async function PUT(request) {
  const AUTH_KEY = process.env.AUTH_KEY;

  const body = await request.json();
  const { endpoint, ...payload } = body;

  // 🚫 Whitelist check
  const endpointError = validateEndpoint(endpoint);
  if (endpointError) return endpointError;

  // inside POST and also inside PUT
  const userError = await checkUser(request, endpoint, payload.userId);
  if (userError) return userError;

  const url = new URL(`/api/${endpoint}`, request.url);

  try {
    const res = await fetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-auth-key": AUTH_KEY,
      },
      body: JSON.stringify(payload),
      // signal: AbortSignal.timeout(60000),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    // console.error("Proxy PUT error:", err.message);
    return NextResponse.json(
      {
        success: false,
        error: "Request failed",
        ...(process.env.NODE_ENV !== "production" && { details: err.message }),
      },
      { status: 500 },
    );
  }
}
