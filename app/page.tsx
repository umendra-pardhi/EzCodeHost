"use client"

import { useState, useEffect, useCallback } from "react"
import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation" // Import useRouter
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Loader2,
  LogOut,
  FolderPlus,
  FolderGit2,
  Trash2,
  Sun,
  Moon,
  Calendar,
  ExternalLink,
  GitFork,
  Info,
  Rocket,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useTheme } from "next-themes"
import Link from "next/link" // Import Link

interface GitHubRepo {
  name: string
  full_name: string
  updated_at: string
}

export default function HomePage() {
  const { data: session, status } = useSession()
  const { toast } = useToast()
  const router = useRouter()
  const { theme, setTheme } = useTheme()

  const [repos, setRepos] = useState<GitHubRepo[]>([])
  const [isLoadingRepos, setIsLoadingRepos] = useState(false)

  const [isCreateRepoModalOpen, setIsCreateRepoModalOpen] = useState(false)
  const [newRepoName, setNewRepoName] = useState("")
  const [newRepoDescription, setNewRepoDescription] = useState("")
  const [isCreatingRepo, setIsCreatingRepo] = useState(false)
  const [createRepoError, setCreateRepoError] = useState<string | null>(null) // New state for dialog error

  const [isDeleteRepoConfirmModalOpen, setIsDeleteRepoConfirmModalOpen] = useState(false)
  const [repoToDeleteFullName, setRepoToDeleteFullName] = useState<string | null>(null)
  const [isDeletingRepo, setIsDeletingRepo] = useState(false)

  const isAuthenticated = status === "authenticated"

  const fetchRepos = useCallback(async () => {
    setIsLoadingRepos(true)
    try {
      const res = await fetch("/api/github/repos")
      if (!res.ok) {
        throw new Error(`Error fetching repos: ${res.statusText}`)
      }
      const data: GitHubRepo[] = await res.json()
      const sortedRepos = data.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      setRepos(sortedRepos)
    } catch (error: any) {
      console.error("Failed to fetch repositories:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to fetch repositories.",
        variant: "destructive",
      })
    } finally {
      setIsLoadingRepos(false)
    }
  }, [toast])

  useEffect(() => {
    if (isAuthenticated) {
      fetchRepos()
    }
  }, [isAuthenticated, fetchRepos])

  const handleCreateRepo = async () => {
    if (!newRepoName.trim()) {
      toast({
        title: "Repository name required",
        description: "Please enter a name for the new repository.",
        variant: "warning",
      })
      return
    }

    setCreateRepoError(null) // Clear previous errors
    setIsCreatingRepo(true)
    try {
      const res = await fetch("/api/github/create-repo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: newRepoName.trim(),
          description: newRepoDescription.trim(),
        }),
      })

      // Consume the response body once, regardless of res.ok
      const data = await res.json()

      if (!res.ok) {
        const errorMessage = data.error || `Error creating repository: ${res.statusText}`
        setCreateRepoError(errorMessage) // Set error for dialog
        toast({
          title: "Creation Failed",
          description: errorMessage,
          variant: "destructive",
        })
        return // Stop execution on error
      }

      // If res.ok, 'data' contains the success response
      const newRepoData = data
      toast({
        title: "Success",
        description: `Repository "${newRepoData.full_name}" created successfully!`,
      })
      setIsCreateRepoModalOpen(false)
      setNewRepoName("")
      setNewRepoDescription("")
      await fetchRepos()
      router.push(`/editor/${newRepoData.full_name}`)
    } catch (error: any) {
      // This catch block will now primarily handle network errors or JSON parsing errors
      console.error("Failed to create repository (network/parsing error):", error)
      const errorMessage = error.message || "An unexpected error occurred during repository creation."
      setCreateRepoError(errorMessage) // Set error for dialog
      toast({
        title: "Creation Failed",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsCreatingRepo(false)
    }
  }

  const handleDeleteRepository = (repoFullName: string) => {
    setRepoToDeleteFullName(repoFullName)
    setIsDeleteRepoConfirmModalOpen(true)
  }

  const confirmDeleteRepository = async () => {
    if (!repoToDeleteFullName) return

    setIsDeletingRepo(true)
    try {
      const res = await fetch("/api/github/delete-repo", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          repo: repoToDeleteFullName,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || `Error deleting repository: ${res.statusText}`)
      }

      toast({
        title: "Success",
        description: `Repository "${repoToDeleteFullName}" deleted successfully!`,
      })
      setIsDeleteRepoConfirmModalOpen(false)
      setRepoToDeleteFullName(null)
      await fetchRepos()
    } catch (error: any) {
      console.error("Failed to delete repository:", error)
      toast({
        title: "Deletion Failed",
        description: error.message || "Failed to delete repository.",
        variant: "destructive",
      })
    } finally {
      setIsDeletingRepo(false)
    }
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <Loader2 className="h-10 w-10 animate-spin text-gray-500" />
        <span className="ml-2 text-lg text-gray-600 dark:text-gray-400">Loading session...</span>
      </div>
    )
  }

  if (!isAuthenticated) {
    router.push("/auth")
    return null
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="w-full bg-white dark:bg-gray-950 border-b p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Rocket className="h-8 w-8 text-blue-600 dark:text-blue-400" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">EzCodeHost</h1>
        </div>
        <div className="flex gap-3 items-center">
          <Button onClick={() => setIsCreateRepoModalOpen(true)}>
            <FolderPlus className="mr-2 h-5 w-5" /> Create New Project
          </Button>
          {/* About Page Link */}
          <Link href="/about" passHref>
            <Button variant="ghost" size="icon" title="About EzCodeHost">
              <Info className="h-5 w-5" />
              <span className="sr-only">About EzCodeHost</span>
            </Button>
          </Link>
          {/* Dark/Light Mode Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title="Toggle theme"
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            <span className="sr-only">Toggle theme</span>
          </Button>
          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full h-9 w-9">
                <Avatar className="h-8 w-8">
                  <AvatarImage
                    src={session?.user?.image || "/placeholder.svg?height=32&width=32&query=user avatar"}
                    alt={session?.user?.name || "User"}
                  />
                  <AvatarFallback>{session?.user?.name?.charAt(0).toUpperCase() || "U"}</AvatarFallback>
                </Avatar>
                <span className="sr-only">User menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{session?.user?.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">{session?.user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => signOut()}>
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center p-6">
        <div className="w-full max-w-4xl mb-6">
          <div className="flex items-center justify-between ">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50 flex items-center gap-3">
              <FolderGit2 className="h-8 w-8" /> Your Projects
            </h2>
            <p className="text-muted-foreground text-sm mt-4">
              Total Projects: <span className="font-semibold">{repos.length}</span>
            </p>
          </div>
        </div>

        <ScrollArea className="w-full max-w-4xl h-[calc(100vh-250px)] rounded-lg border bg-white dark:bg-gray-950 p-4 shadow-md">
          {isLoadingRepos ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
              <span className="ml-3 text-lg text-gray-600 dark:text-gray-400">Loading repositories...</span>
            </div>
          ) : repos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {repos.map((repo) => (
                <Card
                  key={repo.full_name}
                  className="relative cursor-pointer hover:shadow-lg transition-shadow group"
                  onClick={() => router.push(`/editor/${repo.full_name}`)}
                >
                  <div className="flex items-center gap-2 absolute right-1 top-1 ">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                      onClick={(e) => {
                        e.stopPropagation()
                        router.push(`/editor/${repo.full_name}`)
                      }}
                      title="Open Project"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span className="sr-only">Open Project</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:bg-red-100 dark:hover:bg-red-900"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteRepository(repo.full_name)
                      }}
                      title="Delete Repository"
                      disabled={isDeletingRepo}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Delete Repository</span>
                    </Button>
                  </div>

                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className=" text-base  flex items-center gap-2">
                      <GitFork className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                      {repo.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> Last updated: {new Date(repo.updated_at).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-10">
              <p className="text-lg mb-4">No repositories found.</p>
              <Button onClick={() => setIsCreateRepoModalOpen(true)}>
                <FolderPlus className="mr-2 h-5 w-5" /> Create Your First Project
              </Button>
            </div>
          )}
        </ScrollArea>
      </main>

      {/* Footer */}
      <footer className="w-full bg-white dark:bg-gray-950 border-t p-4 text-center text-sm text-muted-foreground shadow-inner">
        &copy; {new Date().getFullYear()} EzCodeHost | Developed by{" "}
        <a href="https://umend.in" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
          Umendra Pardhi
        </a>
      </footer>

      {/* Create Repository Dialog */}
      <Dialog
        open={isCreateRepoModalOpen}
        onOpenChange={(open) => {
          setIsCreateRepoModalOpen(open)
          if (!open) {
            setCreateRepoError(null) // Clear error when dialog closes
          }
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create New Repository</DialogTitle>
            <DialogDescription>Create a new GitHub repository under your account.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="repoName" className="text-right">
                Name
              </Label>
              <Input
                id="repoName"
                value={newRepoName}
                onChange={(e) => setNewRepoName(e.target.value)}
                className="col-span-3"
                placeholder="my-new-awesome-repo"
              />
            </div>
            <div className="grid grid-cols-4 items-start gap-4">
              <Label htmlFor="repoDescription" className="text-right pt-2">
                Description
              </Label>
              <Textarea
                id="repoDescription"
                value={newRepoDescription}
                onChange={(e) => setNewRepoDescription(e.target.value)}
                className="col-span-3 min-h-[80px]"
                placeholder="Optional description for your repository"
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
               {createRepoError && <p className="col-span-4 text-center text-sm text-red-500">{createRepoError}</p>}
            </div>
           
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateRepoModalOpen(false)} disabled={isCreatingRepo}>
              Cancel
            </Button>
            <Button onClick={handleCreateRepo} disabled={isCreatingRepo || !newRepoName.trim()}>
              {isCreatingRepo ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FolderPlus className="mr-2 h-4 w-4" />
              )}
              Create Repository
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Repository Confirmation Dialog */}
      <Dialog open={isDeleteRepoConfirmModalOpen} onOpenChange={setIsDeleteRepoConfirmModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Repository Deletion</DialogTitle>
            <DialogDescription>
              Are you absolutely sure you want to delete the repository "
              <span className="font-semibold text-red-600">{repoToDeleteFullName}</span>"?
              <br />
              <br />
              <span className="font-bold text-red-700">
                This action is irreversible and will permanently delete the repository from GitHub.
              </span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteRepoConfirmModalOpen(false)} disabled={isDeletingRepo}>
              Cancel
            </Button>
            <Button onClick={confirmDeleteRepository} variant="destructive" disabled={isDeletingRepo}>
              {isDeletingRepo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              Delete Repository
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
