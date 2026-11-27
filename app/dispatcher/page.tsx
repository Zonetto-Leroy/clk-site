import { redirect } from "next/navigation";

/** L'ancienne console dispatcher est intégrée au terminal MDT (/patrouilles). */
export default function DispatcherPage() {
  redirect("/patrouilles");
}
