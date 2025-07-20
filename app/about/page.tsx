import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Rocket,
  Github,
  Folder,
  Globe,
  LayoutDashboard,
  CheckCircle,
  Info,
  User,
  Mail,
  LinkIcon,
  Linkedin,
} from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default function AboutPage() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <Card className="w-full max-w-3xl shadow-lg mb-8">
        <CardHeader className="pb-4 text-center">
          <CardTitle className="text-4xl font-extrabold text-gray-900 dark:text-gray-50 flex items-center justify-center gap-4">
            <Rocket className="h-10 w-10 text-blue-600 dark:text-blue-400" />
            EzCodeHost
          </CardTitle>
          <p className="text-lg text-muted-foreground mt-2">Easy coding. Instant hosting.</p>
          <p className="text-base text-muted-foreground mt-4">
            EzCodeHost is an all-in-one code editor and hosting platform. Easily create, edit, and manage your projects
            with a simple interface. Build your code, manage files, and deploy to GitHub Pages or Vercel—all in one
            place, with just a click.
          </p>
        </CardHeader>
        <CardContent className="space-y-8">
          <section>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-4 flex items-center gap-2">
              <CheckCircle className="h-6 w-6 text-green-500" /> Features
            </h3>
            <ul className="space-y-3 text-gray-700 dark:text-gray-300">
              <li className="flex items-start gap-3">
                <Github className="h-5 w-5 text-gray-600 dark:text-gray-400 shrink-0 mt-1" />
                <div>
                  <strong className="font-semibold">GitHub Authentication:</strong> Secure, one-click sign-in
                  using GitHub.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Folder className="h-5 w-5 text-yellow-600 dark:text-yellow-400 shrink-0 mt-1" />
                <div>
                  <strong className="font-semibold">Project Creation & File Management:</strong>
                  <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                    <li>One-click project creation with auto GitHub repo setup</li>
                    <li>Create, upload, rename, and delete files</li>
                    <li>Syntax highlighting</li>
                    <li>Project file tree explorer</li>
                  </ul>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Globe className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-1" />
                <div>
                  <strong className="font-semibold">One-Click Deployment:</strong>
                  <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                    <li>
                      <strong className="font-medium">Static Projects</strong> → Deploy instantly to{" "}
                      <strong className="font-medium">GitHub Pages</strong>
                    </li>
                    <li>
                      <strong className="font-medium">Dynamic Projects</strong> → Deploy to{" "}
                      <strong className="font-medium">Vercel</strong> with one click
                    </li>
                  </ul>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <LayoutDashboard className="h-5 w-5 text-purple-600 dark:text-purple-400 shrink-0 mt-1" />
                <div>
                  <strong className="font-semibold">Project Dashboard:</strong>
                  <ul className="list-disc list-inside ml-6 mt-1 space-y-1">
                    <li>View all your public repositories</li>
                    <li>Click any project to open and manage files</li>
                    <li>Live preview available after deployment</li>
                  </ul>
                </div>
              </li>
            </ul>
          </section>
        </CardContent>
      </Card>

      {/* Developer Information Card */}
      <Card className="w-full max-w-3xl shadow-lg">
        <CardHeader className="pb-4 text-center">
          <CardTitle className="text-2xl font-bold text-gray-900 dark:text-gray-50 flex items-center justify-center gap-2">
            <User className="h-6 w-6 text-gray-600 dark:text-gray-400" />
            Developer Information
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center space-y-4">
          <Avatar className="h-24 w-24">
            <AvatarImage src="/up.jpg" alt="Developer Profile" />
            <AvatarFallback>JD</AvatarFallback>
          </Avatar>
          <h4 className="text-xl font-semibold text-gray-900 dark:text-gray-50">Umendra Pardhi</h4>
          <p className="text-muted-foreground flex items-center gap-2">
            <Mail className="h-4 w-4" />
            <a href="mailto:umendratpardhi@gmail.com" className="hover:underline">
              umendratpardhi@gmail.com
            </a>
          </p>
          <div className="flex gap-4 flex-wrap justify-center">
            <a href="https://umend.in" target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="bg-transparent">
                <LinkIcon className="mr-2 h-4 w-4" /> Portfolio
              </Button>
            </a>
            <a href="https://linkedin.com/in/umendrapardhi" target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="bg-transparent">
                <Linkedin className="mr-2 h-4 w-4" /> LinkedIn
              </Button>
            </a>
            <a href="https://github.com/umendra-pardhi/" target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="bg-transparent">
                <Github className="mr-2 h-4 w-4" /> GitHub
              </Button>
            </a>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center mt-8">
        <Link href="/" passHref>
          <Button variant="outline">
            <Info className="mr-2 h-4 w-4" /> Back to Home
          </Button>
        </Link>
      </div>
    </main>
  )
}
