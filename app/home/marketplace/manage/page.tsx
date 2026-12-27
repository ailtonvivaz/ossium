import type { Metadata } from "next";
import ManageJobsClient from "./ManageJobsClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Manage posts | Marketplace — ossium",
  description: "Edit, close, or delete your job posts.",
  alternates: { canonical: `${APP_URL}/home/marketplace/manage` },
};

export default function ManageJobsPage() {
  return <ManageJobsClient />;
}
