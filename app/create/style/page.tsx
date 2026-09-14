import type { Metadata } from "next";
import { StyleStep } from "@/wizard/StyleStep";

export const metadata: Metadata = { title: "Style and format" };

export default function StylePage() {
  return <StyleStep />;
}
