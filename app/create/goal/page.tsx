import type { Metadata } from "next";
import { GoalStep } from "@/wizard/GoalStep";

export const metadata: Metadata = { title: "Your goal" };

export default function GoalPage() {
  return <GoalStep />;
}
