import { redirect } from "next/navigation";

export default async function AuthorMyBooksPage() {
  redirect("/author/books");
}
