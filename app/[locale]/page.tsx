import { setRequestLocale } from "next-intl/server";

/** Alamat "/": isinya ditutup layar pemuatan (Splash), yang juga memilih tujuan awal (Intro atau Today). */
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <main className="min-h-dvh bg-background" />;
}
