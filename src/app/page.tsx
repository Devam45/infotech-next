import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-4xl font-bold">InfoTech-Next</h1>
      <p className="text-muted-foreground">
        Next.js 14 · TypeScript · Tailwind · shadcn/ui · Vercel — live on the internet 🚀
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="ghost">Ghost</Button>
      </div>
    </main>
  );
}
