import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
      <span className="bg-accent text-primary inline-flex size-16 items-center justify-center rounded-2xl">
        <Compass className="size-8" />
      </span>
      <div>
        <h1 className="text-3xl font-bold">Page not found</h1>
        <p className="text-muted-foreground mt-2">The page you&apos;re looking for doesn&apos;t exist or was moved.</p>
      </div>
      <Button asChild>
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}
