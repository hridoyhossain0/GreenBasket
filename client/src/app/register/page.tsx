import { redirect } from "next/navigation";

type SearchParams = Record<string, string | string[] | undefined>;

function pick(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function RegisterRedirectPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const returnTo = pick(params.returnTo) || pick(params.callbackURL) || pick(params.redirect);
  const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
  redirect(`/sign-up${query}`);
}
