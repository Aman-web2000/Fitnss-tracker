import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return (
    <Suspense>
      <Form />
    </Suspense>
  );
}

/** Reads ALLOW_SIGNUP per request (not frozen into the static build). */
async function Form() {
  await connection();
  return <AuthForm mode="signup" signupOpen={process.env.ALLOW_SIGNUP !== "false"} />;
}
