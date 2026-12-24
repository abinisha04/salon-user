"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { app } from "@/lib/firebase"; // only for FCM

// Lottie needs the browser, so skip server rendering
const Lottie = dynamic(() => import("lottie-react"), { ssr: false });

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

async function getCurrentDeviceFcmToken() {
  try {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("Notification" in window)
    ) {
      return null;
    }

    if (!VAPID_KEY) return null;

    let permission = Notification.permission;

    if (permission === "default") {
      permission = await Notification.requestPermission();
    }

    if (permission !== "granted") return null;

    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js",
    );

    await navigator.serviceWorker.ready;

    const { getMessaging, getToken } = await import("firebase/messaging");
    const messaging = getMessaging(app);

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    return token || null;
  } catch {
    return null;
  }
}

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [animation, setAnimation] = useState(null);

  useEffect(() => {
    fetch("/login.json")
      .then((res) => res.json())
      .then(setAnimation)
      .catch(() => {});
  }, []);

  // Reset the button when you leave this page
  useLayoutEffect(() => () => setLoading(false), []);

  const showError = (text) => {
    setError(text);
    setLoading(false);
  };

  const handleGoogleLogin = async ({ credential }) => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });

      const result = await res.json();

      if (!res.ok) {
        showError(result.message || "Google login failed.");
        return;
      }

      if (result.isNewUser === false && result.user) {
        localStorage.setItem("user", JSON.stringify(result.user));
        sessionStorage.removeItem("verifiedEmail");

        router.push("/pages/newUser");

        getCurrentDeviceFcmToken()
          .then((fcmToken) => {
            if (fcmToken) {
              return fetch("/api/proxy", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  endpoint: "updateFcmToken",
                  fcmToken,
                }),
              });
            }
          })
          .catch(() => {});
      } else if (result.isNewUser === true) {
        localStorage.removeItem("user");
        sessionStorage.setItem("verifiedEmail", result.email);
        sessionStorage.setItem("googleName", result.name);
        sessionStorage.setItem("googleCredential", credential);
        router.push("/pages/signUp");
      }
    } catch {
      showError("Something went wrong. Please try again.");
    }
  };

  return (
    <main className="min-h-dvh mt-5 flex items-center justify-center bg-white px-5 py-8">
      <div className="login-card w-full max-w-sm rounded-[2rem] border border-neutral-200 bg-white px-6 py-8 text-center shadow-sm">
        <div className="mx-auto h-64 w-64 grayscale">
          {animation && <Lottie animationData={animation} loop />}
        </div>

        <h1 className="mt-2 text-3xl font-bold text-black">Welcome to Zenth</h1>
        <p className="mt-2 text-sm leading-6 text-neutral-500">
          Book your salon visit in a few taps.
        </p>

        <div className="relative mt-7 flex h-11 justify-center">
          <div className={loading ? "invisible" : ""}>
            <GoogleOAuthProvider
              clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID}
            >
              <GoogleLogin
                onSuccess={handleGoogleLogin}
                onError={() => showError("Google login failed.")}
                size="large"
                shape="pill"
                text="continue_with"
                width="260"
              />
            </GoogleOAuthProvider>
          </div>

          {loading && (
            <div
              role="status"
              aria-label="Signing in"
              className="absolute inset-0 flex items-center justify-center"
            >
              <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-neutral-200 border-t-black" />
            </div>
          )}
        </div>

        {error && (
          <p className="mt-4 text-sm font-medium text-black" role="alert">
            {error}
          </p>
        )}

        <p className="mt-6 text-xs text-neutral-400">
          Secure sign-in with Google · Zenth Salon
        </p>
      </div>

      <style jsx global>{`
        .login-card {
          animation: login-in 0.5s ease-out;
        }

        @keyframes login-in {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </main>
  );
}