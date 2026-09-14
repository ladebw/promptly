import { redirect } from "next/navigation";

/** The result lives on the generate step, so keep the alias working. */
export default function CreateResultPage() {
  redirect("/create/generate");
}
