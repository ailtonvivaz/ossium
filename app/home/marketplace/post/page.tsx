import type { Metadata } from "next";
import PostJobClient from "./PostJobClient";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Post a job | Marketplace — ossium",
  description: "Post a job for a project you’ve claimed on ossium.",
  alternates: { canonical: `${APP_URL}/home/marketplace/post` },
};

export default function PostJobPage() {
  return <PostJobClient />;
}
