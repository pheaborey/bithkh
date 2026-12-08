import { createFileRoute } from "@tanstack/react-router";
import { BooksProvider } from "@/lib/books";
import { App } from "@/components/app";

export const Route = createFileRoute("/")({
  component: Page,
});

function Page() {
  return (
    <BooksProvider>
      <App />
    </BooksProvider>
  );
}
