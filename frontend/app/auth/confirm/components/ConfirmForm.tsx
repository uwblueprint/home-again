"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { EntrySplitLayout } from "@/common/components/layout";
import { Alert } from "@/common/components/ui/alert";
import { Button } from "@/common/components/ui/button";
import { LOGIN_PAGE, RESET_PASSWORD } from "@/common/constants/Routes";
import { getSafeNextPath } from "@/common/lib/safeNextPath";
import { supabase } from "@/common/lib/supabaseClient";

export type ConfirmOtpType = "invite" | "recovery";

type ConfirmFormProps = {
  tokenHash: string | null;
  type: string | null;
  next: string | null;
};

function isConfirmOtpType(value: string | null): value is ConfirmOtpType {
  return value === "invite" || value === "recovery";
}

export default function ConfirmForm({
  tokenHash,
  type,
  next,
}: ConfirmFormProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    if (!tokenHash || !isConfirmOtpType(type)) {
      return "This link is invalid. Request a new one to continue.";
    }
    return null;
  });

  const canContinue = Boolean(tokenHash && isConfirmOtpType(type) && !pending);

  async function handleContinue() {
    if (!tokenHash || !isConfirmOtpType(type)) return;

    setPending(true);
    setError(null);

    const { error: verifyError } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (verifyError) {
      setPending(false);
      setError(
        "This link has expired or was already used. Request a new one to continue."
      );
      return;
    }

    router.replace(getSafeNextPath(next));
  }

  return (
    <EntrySplitLayout showPanel={false}>
      <Image
        src="/hafb_logo.svg"
        alt="Home Again Furniture Bank"
        width={91}
        height={55}
        className="h-auto w-auto"
        priority
      />

      <div className="space-y-3">
        <h1 className="text-heading-2 font-semibold text-foreground">
          {type === "recovery" ? "Confirm password reset" : "Confirm your invite"}
        </h1>
        <p className="font-normal text-paragraph-regular text-muted-foreground">
          Click continue to finish signing in. We wait for you to click so email
          scanners can&apos;t use this link first.
        </p>
      </div>

      {error ? (
        <div className="space-y-2">
          <Alert variant="destructive">{error}</Alert>
          <p className="text-paragraph-small text-muted-foreground">
            {type === "recovery" ? (
              <>
                <Link
                  href={RESET_PASSWORD}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Request a new reset link
                </Link>
                {" or "}
                <Link
                  href={LOGIN_PAGE}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  go to login
                </Link>
                .
              </>
            ) : (
              <>
                Ask your administrator to send a new invite, or{" "}
                <Link
                  href={LOGIN_PAGE}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  go to login
                </Link>
                .
              </>
            )}
          </p>
        </div>
      ) : null}

      <Button
        type="button"
        size="xl"
        rounded
        disabled={!canContinue}
        onClick={() => void handleContinue()}
        className="h-10 w-full px-6 py-2.5 text-paragraph-small"
      >
        {pending ? "Continuing…" : "Continue"}
      </Button>
    </EntrySplitLayout>
  );
}
