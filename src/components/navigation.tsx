import { Show, SignInButton, SignOutButton, SignUpButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { MessageSquareText, Upload } from "lucide-react";

export const Navigation = () => {
  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        background: "rgba(10, 1, 24, 0.75)",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="text-xl font-semibold tracking-tight text-white/90"
          >
            DevDocsAI
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="text-white/60 hover:text-white hover:bg-white/10"
            >
              <Link href="/chat">
                <MessageSquareText />
                Chat
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="text-white/60 hover:text-white hover:bg-white/10"
            >
              <Link href="/upload">
                <Upload />
                Upload
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex gap-2">
          <Show when="signed-out">
            <SignInButton mode="modal">
              <Button variant="ghost" className="text-white hover:text-black">
                Sign In
              </Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button className="bg-violet-600 hover:bg-violet-500 text-white border-0">
                Sign Up
              </Button>
            </SignUpButton>
          </Show>

          <Show when="signed-in">
            <SignOutButton>
              <Button
                variant="outline"
                className="border-gray-300 text-gray-800 hover:bg-black/10 hover:text-black"
              >
                Sign Out
              </Button>
            </SignOutButton>
          </Show>
        </div>
      </div>
    </nav>
  );
};
