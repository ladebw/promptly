import type { Metadata } from "next";
import { GenerateStep } from "@/wizard/GenerateStep";

export const metadata: Metadata = { title: "Generate" };

export default function GeneratePage() {
  return <GenerateStep />;
}
