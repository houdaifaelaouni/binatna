import { redirect } from "next/navigation";

/** The trips board lives on the panel's first screen. */
export default function PassengersIndex() {
  redirect("/admin");
}
