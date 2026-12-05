import { redirect } from "next/navigation";
import { activityHref } from "@/lib/calendar";
export default async function Insights({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  redirect(activityHref("/experiences", await searchParams));
}
