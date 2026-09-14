import type { Metadata } from "next";
import { DetailsStep } from "@/wizard/DetailsStep";

export const metadata: Metadata = { title: "Details" };

export default function DetailsPage() {
  return <DetailsStep />;
}
