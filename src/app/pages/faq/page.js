"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { poppins } from "@/app/fonts/poppins"; // ✅ import Poppins font

const faqs = [
  {
    question: "How Do I Book An Appointment?",
    answer:
      "Simply choose your preferred salon, select a service, pick a time slot, and confirm your appointment.",
  },
  {
    question: "Can I Reschedule Or Cancel A Booking?",
    answer:
      "Yes. Go to “Bookings,” select the appointment, and choose “Reschedule” or “Cancel.”",
  },
  {
    question: "What Services Are Available For Men?",
    answer:
      "Our partner salons offer haircuts, beard styling, shaving, facials, grooming packages, and more.",
  },
  {
    question: "Can I Choose A Specific Stylist?",
    answer:
      "Yes. If the salon supports it, you'll see a list of available stylists during booking.",
  },
  {
    question: "How Can I Contact Customer Support?",
    answer:
      "Tap on the “Help Center” or “Support” section in your app. You can chat or raise a ticket.",
  },
  {
    question: "What Can I Do If The Salon Denies My Booking?",
    answer:
      "Contact us through the Help Center. We’ll verify the issue and help you rebook or find alternatives.",
  },
];

export default function Faq() {
  const [openIndex, setOpenIndex] = useState(); // first answer starts open

  return (
    <div
      className={`md:hidden min-h-screen bg-white px-4 pt-24 pb-24 ${poppins.className}`}
    >
      <h1 className="text-2xl font-semibold text-gray-900">
        Help with your visit
      </h1>
      <p className="mt-1 mb-6 text-sm text-gray-500">
        Answers about bookings, stylists and support.
      </p>

      <div className="space-y-3">
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;

          return (
            <div
              key={faq.question}
              className={`overflow-hidden rounded-2xl border transition-colors ${
                isOpen
                  ? "border-gray-300 bg-gray-50"
                  : "border-gray-200 bg-white"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
                className={`flex w-full items-center justify-between gap-3 px-4 pt-4 text-left text-gray-900 ${
                  isOpen ? "pb-2" : "pb-4"
                }`}
              >
                <span className="text-sm font-medium">{faq.question}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 transition-transform duration-300 ${
                    isOpen ? "rotate-180 text-gray-700" : "text-gray-400"
                  }`}
                />
              </button>

              <div
                className={`grid transition-all duration-300 ${
                  isOpen
                    ? "visible grid-rows-[1fr]"
                    : "invisible grid-rows-[0fr]"
                }`}
              >
                <div className="overflow-hidden">
                  <p className="px-4 pb-4 text-sm leading-6 text-gray-600">
                    {faq.answer}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
