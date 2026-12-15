import type { Metadata } from "next";
import CvReviewerApp from "@/components/CvReviewerApp";

export const metadata: Metadata = {
  title: "The Red Pen · AI CV Reviewer Agent (BYOK)",
  description:
    "Try Youssef's 6-node AI CV Reviewer & Optimizer directly in your browser using your own Groq, Google Gemini, OpenRouter, or OpenAI API key.",
};

export default function CvReviewerPage() {
  return <CvReviewerApp />;
}
