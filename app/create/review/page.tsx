import type { Metadata } from "next";
import { ReviewStep } from "@/wizard/ReviewStep";

export const metadata: Metadata = { title: "Review" };

export default function ReviewPage() {
  return <ReviewStep />;
}
