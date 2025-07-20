"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Github, Globe, Code, Rocket, Loader2, Info } from "lucide-react" // Import Info icon
import { signIn, useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import Link from "next/link" // Import Link

export default function AuthPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/") // Redirect to home page if already authenticated
    }
  }, [status, router])

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <Loader2 className="h-10 w-10 animate-spin text-gray-500" />
        <span className="ml-2 text-lg text-gray-600 dark:text-gray-400">Loading session...</span>
      </div>
    )
  }

  // Only show login UI if unauthenticated
  if (status === "unauthenticated") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
        <Card className="w-full max-w-md text-center shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-3xl font-extrabold text-gray-900 dark:text-gray-50 flex items-center justify-center gap-3">
              <Code className="h-9 w-9 text-blue-600 dark:text-blue-400" />
              EzCodeHost
            </CardTitle>
            <p className="text-lg text-muted-foreground mt-2">Your GitHub-powered web development workspace.</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4 text-left text-gray-700 dark:text-gray-300">
              <p className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-green-500" />
                Edit and manage your projects directly in our powerful code editor.
              </p>
              <p className="flex items-center gap-2">
                <Rocket className="h-5 w-5 text-purple-500" />
                Deploy your projects instantly to GitHub Pages & vercel.
              </p>
              <p className="flex items-center gap-2">
                <Github className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                Seamlessly connect with your GitHub account for full control.
              </p>
            </div>

            <div className="flex flex-col gap-3 mt-6">
              <Button onClick={() => signIn("github")} className="w-full">
                <Github className="mr-2 h-5 w-5" /> Sign in with GitHub
              </Button>
              <Link href="/about" passHref>
                <Button variant="outline" className="w-full bg-transparent">
                  <Info className="mr-2 h-5 w-5" /> Learn More About EzCodeHost
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return null
}
