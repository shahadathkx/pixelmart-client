import { redirect } from "next/navigation";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") {
      params.set(key, value);
    } else {
      value?.forEach((entry) => params.append(key, entry));
    }
  }

  const query = params.toString();
  redirect(query ? `/explore?${query}` : "/explore");
}
