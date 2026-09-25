import { createFileRoute } from "@tanstack/react-router";
import { BottleShore } from "@/components/bottle-shore";
import { getTide } from "@/lib/bottles.functions";

export const Route = createFileRoute("/")({
  loader: () => getTide(),
  component: Home,
});

function Home() {
  const { tide } = Route.useLoaderData();
  return <BottleShore initialTide={tide} />;
}
