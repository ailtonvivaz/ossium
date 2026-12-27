import { redirect } from "next/navigation";

/** Job details live on the marketplace list — no standalone detail page. */
export default async function JobDetailRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await params;
  redirect("/home/marketplace");
}
