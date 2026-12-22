import { listWorks } from "../lib/catalog.js";
import CatalogApp from "./ui/catalog-app.js";

export default async function Home({ searchParams }) {
  const { q, tab } = await searchParams;
  return <CatalogApp works={listWorks()} initialQuery={typeof q === "string" ? q : ""} initialTab={typeof tab === "string" ? tab : "home"} />;
}
