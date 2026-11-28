import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Team login", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-[440px] px-4 py-12">
      <h1 className="text-4xl font-extrabold">Team login</h1>
      <p className="mt-2 mb-4 text-sm text-muted">
        For class teams and organisers: add live events and keep rooms up to date.
      </p>
      <LoginForm />
    </main>
  );
}
