
import { Suspense } from "react";
import FeedbackContent from "./feedbackContent";
import LottieLoader from "@/app/utils/loading";

export default function FeedbackPage() {
  return (
    <Suspense fallback={<LottieLoader />}>
      <FeedbackContent />
    </Suspense>
  );
}
