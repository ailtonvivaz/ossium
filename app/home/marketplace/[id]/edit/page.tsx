import type { Metadata } from "next";
import EditJobClient from "./EditJobClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Edit job | Marketplace — ossium",
  description: "Update your marketplace listing.",
  alternates: { canonical: `${APP_URL}/home/marketplace` },
};

export default async function EditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditJobClient id={id} />;
}
