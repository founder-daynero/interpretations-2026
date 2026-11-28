import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountClient } from "./AccountClient";

export const metadata: Metadata = { title: "Save your badges" };

export default function AccountPage() {
  return (
    <Suspense>
      <AccountClient />
    </Suspense>
  );
}
