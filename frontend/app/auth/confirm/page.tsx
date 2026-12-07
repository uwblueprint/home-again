import ConfirmForm from "@/app/auth/confirm/components/ConfirmForm";

function firstString(
  value: string | string[] | undefined
): string | null {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return null;
}

/** Landing page for invite/recovery email links. Verifies OTP only on Continue. */
export default async function AuthConfirmPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  return (
    <ConfirmForm
      tokenHash={firstString(params.token_hash)}
      type={firstString(params.type)}
      next={firstString(params.next)}
    />
  );
}
