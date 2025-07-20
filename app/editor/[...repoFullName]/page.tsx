"use client"

import { cn } from "@/lib/utils"

import React from "react"
import type { ReactElement } from "react"
import { useState, useEffect, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import { useToast } from "@/hooks/use-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import {
  Loader2,
  LogOut,
  Rocket,
  GitFork,
  Plus,
  Trash2,
  Upload,
  Pencil,
  ExternalLink,
  RefreshCw,
  Home,
  Code,
  Monitor,
  PanelLeft,
  Sun,
  Moon,
  Save,
} from "lucide-react"
import { FileTree } from "@/components/file-tree"
import { FileTabs } from "@/components/file-tabs"
import { FileViewer } from "@/components/file-viewer"
import { useTheme } from "next-themes" // Import useTheme hook
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface GitHubRepo {
  name: string
  full_name: string
}

interface GitHubContent {
  name: string
  path: string
  type: "file" | "dir"
  sha?: string
  download_url?: string
}

interface OpenFile extends GitHubContent {
  content: string
  originalContent: string
  isLivePreview?: boolean // New prop for live preview tabs
}

interface EditorPageProps {
  params: Promise<{ repoFullName: string[] }>
}

export default function EditorPage({ params }: EditorPageProps): ReactElement {
  const { repoFullName: unwrappedRepoFullNameArray } = React.use(params)
  const fullRepoName = unwrappedRepoFullNameArray.join("/")

  const { data: session, status } = useSession()
  const { toast } = useToast()
  const router = useRouter()
  const { theme, setTheme } = useTheme() // Initialize useTheme

  const [repos, setRepos] = useState<GitHubRepo[]>([])
  const [selectedRepo, setSelectedRepo] = useState<string | null>(fullRepoName) // Initialize with fullRepoName
  const [repoContents, setRepoContents] = useState<GitHubContent[]>([])
  const [isLoadingRepos, setIsLoadingRepos] = useState(false)
  const [isLoadingContents, setIsLoadingContents] = useState(false)

  const [openTabs, setOpenTabs] = useState<OpenFile[]>([])
  const [activeTabPath, setActiveTabPath] = useState<string | null>(null)
  const [isLoadingFileContent, setIsLoadingFileContent] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeployingPages, setIsDeployingPages] = useState(false)

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [newContentType, setNewContentType] = useState<"file" | "dir" | null>(null)
  const [newContentName, setNewContentName] = useState("")
  const [newFileContent, setNewFileContent] = useState("")
  const [isCreatingContent, setIsCreatingContent] = useState(false)

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeletingContent, setIsDeletingContent] = useState(false)
  const [fileToDelete, setFileToDelete] = useState<GitHubContent | null>(null)

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [selectedFileToUpload, setSelectedFileToUpload] = useState<File | null>(null)
  const [uploadTargetPath, setUploadTargetPath] = useState("")
  const [isUploading, setIsUploading] = useState(false)

  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false)
  const [fileToRename, setFileToRename] = useState<GitHubContent | null>(null)
  const [newRenameName, setNewRenameName] = useState("")
  const [isRenaming, setIsRenaming] = useState(false)

  const [isViewPageModalOpen, setIsViewPageModalOpen] = useState(false)
  const [viewPageUrl, setViewPageUrl] = useState<string | null>(null)

  const [gitHubPagesStatus, setGitHubPagesStatus] = useState<{
    isActive: boolean
    html_url: string | null
    status: string | null
  } | null>(null)
  const [isLoadingPagesStatus, setIsLoadingPagesStatus] = useState(false)

  // State for unsaved changes confirmation
  const [isCloseConfirmModalOpen, setIsCloseConfirmModalOpen] = useState(false)
  const [fileToClose, setFileToClose] = useState<OpenFile | null>(null)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true) // New state for sidebar toggle

  const isAuthenticated = status === "authenticated"

  const activeFile = useMemo(() => {
    const file = openTabs.find((tab) => tab.path === activeTabPath) || null
    console.log("EditorPage: activeFile (for FileViewer) updated:", file)
    return file
  }, [openTabs, activeTabPath])

  // Helper to determine if the active file is an HTML file
  const isHtmlFileActive = useMemo(() => {
    return activeFile?.type === "file" && activeFile.name.toLowerCase().endsWith(".html")
  }, [activeFile])

  // Determine if the active file has unsaved changes
  const hasUnsavedChanges = useMemo(() => {
    return activeFile && !activeFile.isLivePreview && activeFile.content !== activeFile.originalContent
  }, [activeFile])

  const refreshRepoContents = useCallback(async () => {
    if (!selectedRepo) return
    setIsLoadingContents(true)
    try {
      const res = await fetch(`/api/github/contents?repo=${selectedRepo}`)
      if (!res.ok) {
        throw new Error(`Error fetching contents: ${res.statusText}`)
      }
      const data = await res.json()
      const sortedRootContents = data.sort((a: GitHubContent, b: GitHubContent) => {
        if (a.type === "dir" && b.type !== "dir") return -1
        if (a.type !== "dir" && b.type === "dir") return 1
        return a.name.localeCompare(b.name)
      })
      setRepoContents(sortedRootContents)
    } catch (error: any) {
      console.error("Failed to fetch repository contents:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to fetch repository contents.",
        variant: "destructive",
      })
    } finally {
      setIsLoadingContents(false)
    }
  }, [selectedRepo, toast])

  const fetchGitHubPagesStatus = useCallback(async () => {
    if (!selectedRepo) return
    setIsLoadingPagesStatus(true)
    try {
      const res = await fetch(`/api/github/pages-status?repo=${selectedRepo}`)
      if (!res.ok) {
        throw new Error(`Error fetching GitHub Pages status: ${res.statusText}`)
      }
      const data = await res.json()
      setGitHubPagesStatus(data)
    } catch (error: any) {
      console.error("Failed to fetch GitHub Pages status:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to fetch GitHub Pages status.",
        variant: "destructive",
      })
      setGitHubPagesStatus(null)
    } finally {
      setIsLoadingPagesStatus(false)
    }
  }, [selectedRepo, toast])

  const fetchRepos = useCallback(async () => {
    setIsLoadingRepos(true)
    try {
      const res = await fetch("/api/github/repos")
      if (!res.ok) {
        throw new Error(`Error fetching repos: ${res.statusText}`)
      }
      const data = await res.json()
      setRepos(data)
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

  useEffect(() => {
    // Ensure selectedRepo is always in sync with the URL param
    if (fullRepoName && selectedRepo !== fullRepoName) {
      setSelectedRepo(fullRepoName)
    }
  }, [fullRepoName, selectedRepo])

  useEffect(() => {
    if (selectedRepo) {
      const fetchAllRepoData = async () => {
        await refreshRepoContents()
        await fetchGitHubPagesStatus() // Fetch pages status here
      }
      fetchAllRepoData()
    } else {
      setRepoContents([])
      setGitHubPagesStatus(null)
    }
  }, [selectedRepo, refreshRepoContents, fetchGitHubPagesStatus])

  const handleFileSelect = useCallback(
    async (file: GitHubContent) => {
      console.log("handleFileSelect: Clicked file:", file)
      console.log("handleFileSelect: Current selectedRepo:", selectedRepo)

      if (file.type === "dir") {
        console.log("handleFileSelect: It's a directory, not opening as file.")
        return
      }

      const existingTab = openTabs.find((tab) => tab.path === file.path)

      if (existingTab) {
        console.log("handleFileSelect: File already open, activating existing tab:", file.path)
        setActiveTabPath(file.path)
        return
      }

      setIsLoadingFileContent(true)
      console.log("handleFileSelect: Fetching file content for:", file.path)
      try {
        const res = await fetch(`/api/github/file?repo=${selectedRepo}&path=${file.path}`)
        if (!res.ok) {
          const errorData = await res.json()
          console.error("handleFileSelect: API response not OK:", res.status, errorData)
          throw new Error(errorData.error || `Error fetching file: ${res.statusText}`)
        }
        const data = await res.json()
        console.log("handleFileSelect: Received file data from API:", data)

        const newOpenFile: OpenFile = {
          ...file,
          content: data.content || "",
          originalContent: data.content || "",
          download_url: data.download_url,
        }
        console.log("handleFileSelect: New OpenFile object:", newOpenFile)

        setOpenTabs((prevTabs) => {
          const updatedTabs = [...prevTabs, newOpenFile]
          console.log("handleFileSelect: Updated openTabs:", updatedTabs)
          return updatedTabs
        })
        setActiveTabPath(file.path)
        console.log("handleFileSelect: Active tab path set to:", file.path)
      } catch (error: any) {
        console.error("handleFileSelect: Failed to open file:", error)
        toast({
          title: "Error",
          description: error.message || "Failed to open file.",
          variant: "destructive",
        })
      } finally {
        setIsLoadingFileContent(false)
        console.log("handleFileSelect: Finished loading file content.")
      }
    },
    [openTabs, selectedRepo, toast],
  )

  const handleEditorChange = useCallback(
    (value: string | undefined) => {
      if (!activeTabPath) return

      setOpenTabs((prevTabs) =>
        prevTabs.map((tab) => (tab.path === activeTabPath ? { ...tab, content: value || "" } : tab)),
      )
    },
    [activeTabPath],
  )

  const handleTabClick = useCallback((path: string) => {
    setActiveTabPath(path)
  }, [])

  const saveAndCloseFile = useCallback(
    async (file: OpenFile) => {
      setIsSaving(true) // Use the existing saving state
      try {
        const res = await fetch("/api/github/update-file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            repo: selectedRepo,
            path: file.path,
            content: file.content,
            sha: file.sha,
          }),
        })

        if (!res.ok) {
          const errorData = await res.json()
          throw new Error(errorData.error || `Error saving file: ${res.statusText}`)
        }

        const data = await res.json()
        toast({
          title: "Success",
          description: `File "${file.name}" saved successfully!`,
        })

        // Update the tab's original content and SHA to reflect saved state
        setOpenTabs((prevTabs) =>
          prevTabs.map((tab) =>
            tab.path === file.path ? { ...tab, originalContent: file.content, sha: data.content.sha } : tab,
          ),
        )

        // Now close the tab
        setOpenTabs((prevTabs) => {
          const updatedTabs = prevTabs.filter((tab) => tab.path !== file.path)
          if (activeTabPath === file.path) {
            if (updatedTabs.length > 0) {
              setActiveTabPath(updatedTabs[0].path)
            } else {
              setActiveTabPath(null)
            }
          }
          return updatedTabs
        })
      } catch (error: any) {
        console.error("Failed to save and close file:", error)
        toast({
          title: "Error",
          description: error.message || "Failed to save and close file.",
          variant: "destructive",
        })
      } finally {
        setIsSaving(false)
        setIsCloseConfirmModalOpen(false) // Close the modal
        setFileToClose(null) // Clear the file
      }
    },
    [selectedRepo, activeTabPath, toast],
  )

  const discardAndCloseFile = useCallback(() => {
    if (!fileToClose) return
    setOpenTabs((prevTabs) => {
      const updatedTabs = prevTabs.filter((tab) => tab.path !== fileToClose.path)
      if (activeTabPath === fileToClose.path) {
        if (updatedTabs.length > 0) {
          setActiveTabPath(updatedTabs[0].path)
        } else {
          setActiveTabPath(null)
        }
      }
      return updatedTabs
    })
    setIsCloseConfirmModalOpen(false)
    setFileToClose(null)
  }, [fileToClose, activeTabPath])

  const handleTabClose = useCallback(
    (path: string) => {
      // Special handling for live preview tab
      if (path === "__live_preview__") {
        setOpenTabs((prevTabs) => {
          const updatedTabs = prevTabs.filter((tab) => tab.path !== path)
          if (activeTabPath === path) {
            // If live preview was active, switch to the first available editable tab or null
            const firstEditableTab = updatedTabs.find((tab) => !tab.isLivePreview)
            setActiveTabPath(firstEditableTab ? firstEditableTab.path : null)
          }
          return updatedTabs
        })
        return
      }

      const tabToClose = openTabs.find((tab) => tab.path === path)
      if (tabToClose && tabToClose.content !== tabToClose.originalContent) {
        setFileToClose(tabToClose)
        setIsCloseConfirmModalOpen(true)
        return // Stop here, wait for user confirmation
      }
      // Existing logic for closing tab without unsaved changes
      setOpenTabs((prevTabs) => {
        const updatedTabs = prevTabs.filter((tab) => tab.path !== path)
        if (activeTabPath === path) {
          if (updatedTabs.length > 0) {
            setActiveTabPath(updatedTabs[0].path)
          } else {
            setActiveTabPath(null)
          }
        }
        return updatedTabs
      })
    },
    [openTabs, activeTabPath],
  )

  const handleSave = useCallback(async () => {
    if (!activeFile || activeFile.type !== "file" || activeFile.isLivePreview) {
      toast({
        title: "No editable file selected",
        description: "Please select an editable file to save.",
        variant: "warning",
      })
      return
    }

    if (activeFile.content === activeFile.originalContent) {
      toast({
        title: "No changes detected",
        description: "File content is identical to the original. No save needed.",
      })
      return
    }

    setIsSaving(true)
    try {
      const res = await fetch("/api/github/update-file", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          repo: selectedRepo,
          path: activeFile.path,
          content: activeFile.content,
          sha: activeFile.sha,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || `Error saving file: ${res.statusText}`)
      }

      const data = await res.json()
      toast({
        title: "Success",
        description: `File "${activeFile.name}" saved successfully!`,
      })
      setOpenTabs((prevTabs) =>
        prevTabs.map((tab) =>
          tab.path === activeFile.path ? { ...tab, originalContent: activeFile.content, sha: data.content.sha } : tab,
        ),
      )
    } catch (error: any) {
      console.error("Failed to save file:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to save file.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }, [activeFile, selectedRepo, setOpenTabs, toast])

  // Keyboard shortcut for Ctrl+S / Cmd+S
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "s") {
        event.preventDefault()
        handleSave()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [handleSave])

  const handleDeployToVercel = () => {
    if (!selectedRepo) {
      toast({
        title: "No repository selected",
        description: "Please select a GitHub repository to deploy.",
        variant: "warning",
      })
      return
    }

    const deployUrl = `https://vercel.com/new/clone?repository-url=https://github.com/${selectedRepo}`
    window.open(deployUrl, "_blank")

    toast({
      title: "Deploying to Vercel",
      description: "Opening Vercel deployment page in a new tab. Follow the steps there to deploy your repository.",
    })
  }

  const handleDeployToGitHubPages = async () => {
    if (!selectedRepo) {
      toast({
        title: "No repository selected",
        description: "Please select a GitHub repository to deploy.",
        variant: "warning",
      })
      return
    }

    setIsDeployingPages(true)
    try {
      const res = await fetch("/api/github/deploy-pages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          repo: selectedRepo,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || `Error deploying to GitHub Pages: ${res.statusText}`)
      }

      const data = await res.json()
      toast({
        title: "GitHub Pages Deployed!",
        description: (
          <>
            Your site is being deployed. It may take a few minutes to become live.
            <br />
            Hosted URL:{" "}
            <a href={data.html_url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
              {data.html_url}
            </a>
          </>
        ),
      })
      setGitHubPagesStatus({ isActive: true, html_url: data.html_url, status: "building" })
    } catch (error: any) {
      console.error("Failed to deploy to GitHub Pages:", error)
      toast({
        title: "Deployment Failed",
        description: error.message || "Failed to deploy to GitHub Pages.",
        variant: "destructive",
      })
    } finally {
      setIsDeployingPages(false)
    }
  }

  const handleRebuildGitHubPages = async () => {
    if (!selectedRepo) {
      toast({
        title: "No repository selected",
        description: "Please select a GitHub repository to rebuild.",
        variant: "warning",
      })
      return
    }

    setIsDeployingPages(true) // Use the same loading state for rebuild
    try {
      const res = await fetch("/api/github/rebuild-pages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          repo: selectedRepo,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || `Error rebuilding GitHub Pages: ${res.statusText}`)
      }

      const data = await res.json()
      toast({
        title: "GitHub Pages Rebuild Triggered!",
        description: `A new build for your GitHub Pages site has been triggered. Status: ${data.status}`,
      })
      // Update status to building, as a rebuild was just initiated
      setGitHubPagesStatus((prev) => (prev ? { ...prev, status: "building" } : null))
    } catch (error: any) {
      console.error("Failed to rebuild GitHub Pages:", error)
      toast({
        title: "Rebuild Failed",
        description: error.message || "Failed to rebuild GitHub Pages.",
        variant: "destructive",
      })
    } finally {
      setIsDeployingPages(false)
    }
  }

  const handleCreateContent = async () => {
    if (!selectedRepo) {
      toast({
        title: "No repository selected",
        description: "Please select a GitHub repository first.",
        variant: "warning",
      })
      return
    }
    if (!newContentName.trim()) {
      toast({
        title: "Name required",
        description: `Please enter a name for the new ${newContentType}.`,
        variant: "warning",
      })
      return
    }
    if (newContentType === "file" && newFileContent === undefined) {
      toast({
        title: "Content required",
        description: "Please enter initial content for the new file.",
        variant: "warning",
      })
      return
    }

    setIsCreatingContent(true)
    try {
      const res = await fetch("/api/github/create-content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          repo: selectedRepo,
          path: newContentName.trim(),
          type: newContentType,
          content: newContentType === "file" ? newFileContent : undefined,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || `Error creating ${newContentType}: ${res.statusText}`)
      }

      toast({
        title: "Success",
        description: `${newContentType === "file" ? "File" : "Folder"} "${newContentName}" created successfully!`,
      })
      setIsCreateModalOpen(false)
      setNewContentName("")
      setNewFileContent("")
      setNewContentType(null)
      await refreshRepoContents()
    } catch (error: any) {
      console.error("Failed to create content:", error)
      toast({
        title: "Creation Failed",
        description: error.message || `Failed to create ${newContentType}.`,
        variant: "destructive",
      })
    } finally {
      setIsCreatingContent(false)
    }
  }

  const handleDeleteFile = async (file: GitHubContent) => {
    if (!selectedRepo) {
      toast({
        title: "No repository selected",
        description: "Please select a GitHub repository first.",
        variant: "warning",
      })
      return
    }

    if (!file.sha) {
      toast({
        title: "Missing SHA",
        description: "Cannot delete file: SHA is missing. Please re-select the file.",
        variant: "destructive",
      })
      return
    }

    setFileToDelete(file)
    setIsDeleteModalOpen(true)
  }

  const confirmDeleteFile = async () => {
    if (!fileToDelete || !selectedRepo) return

    setIsDeletingContent(true)
    try {
      const res = await fetch("/api/github/delete-content", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          repo: selectedRepo,
          path: fileToDelete.path,
          sha: fileToDelete.sha,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || `Error deleting ${fileToDelete.type}: ${res.statusText}`)
      }

      toast({
        title: "Success",
        description: `${fileToDelete.type === "file" ? "File" : "Folder"} "${fileToDelete.name}" deleted successfully!`,
      })
      setIsDeleteModalOpen(false)
      handleTabClose(fileToDelete.path)
      await refreshRepoContents()
    } catch (error: any) {
      console.error("Failed to delete content:", error)
      toast({
        title: "Deletion Failed",
        description: error.message || "Failed to delete content.",
        variant: "destructive",
      })
    } finally {
      setIsDeletingContent(false)
      setFileToDelete(null)
    }
  }

  const handleFileChangeForUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null
    setSelectedFileToUpload(file)
    if (file) {
      setUploadTargetPath(file.name)
    } else {
      setUploadTargetPath("")
    }
  }

  const handleUploadFile = async () => {
    if (!selectedRepo) {
      toast({
        title: "No repository selected",
        description: "Please select a GitHub repository first.",
        variant: "warning",
      })
      return
    }
    if (!selectedFileToUpload) {
      toast({
        title: "No file selected",
        description: "Please select a file to upload.",
        variant: "warning",
      })
      return
    }
    if (!uploadTargetPath.trim()) {
      toast({
        title: "Target path required",
        description: "Please enter the target path for the uploaded file.",
        variant: "warning",
      })
      return
    }

    setIsUploading(true)
    try {
      const reader = new FileReader()
      reader.readAsDataURL(selectedFileToUpload)
      reader.onloadend = async () => {
        const base64Content = reader.result as string
        const contentToSend = base64Content.split(",")[1]

        let existingFileSha: string | undefined = undefined
        try {
          const resCheck = await fetch(`/api/github/file?repo=${selectedRepo}&path=${uploadTargetPath.trim()}`)
          if (resCheck.ok) {
            const existingFileData = await resCheck.json()
            existingFileSha = existingFileData.sha
          }
        } catch (error) {
          console.warn("File does not exist at target path, proceeding with creation.", error)
        }

        const res = await fetch("/api/github/upload-file", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            repo: selectedRepo,
            path: uploadTargetPath.trim(),
            content: contentToSend,
            sha: existingFileSha,
          }),
        })

        if (!res.ok) {
          const errorData = await res.json()
          throw new Error(errorData.error || `Error uploading file: ${res.statusText}`)
        }

        toast({
          title: "Success",
          description: `File "${selectedFileToUpload.name}" uploaded to "${uploadTargetPath}" successfully!`,
        })
        setIsUploadModalOpen(false)
        setSelectedFileToUpload(null)
        setUploadTargetPath("")
        await refreshRepoContents()
      }
      reader.onerror = (error) => {
        console.error("FileReader error:", error)
        toast({
          title: "Error",
          description: "Failed to read file content.",
          variant: "destructive",
        })
        setIsUploading(false)
      }
    } catch (error: any) {
      console.error("Failed to upload file:", error)
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload file.",
        variant: "destructive",
      })
    } finally {
      setIsUploading(false)
    }
  }

  const handleRename = (file: GitHubContent) => {
    setFileToRename(file)
    setNewRenameName(file.name)
    setIsRenameModalOpen(true)
  }

  const confirmRename = async () => {
    if (!fileToRename || !selectedRepo || !newRenameName.trim()) {
      toast({
        title: "Missing Information",
        description: "Please select a file and provide a new name.",
        variant: "warning",
      })
      return
    }

    if (fileToRename.name === newRenameName.trim()) {
      toast({
        title: "No change",
        description: "The new name is the same as the old name.",
      })
      setIsRenameModalOpen(false)
      return
    }

    setIsRenaming(true)
    try {
      const oldPathParts = fileToRename.path.split("/")
      oldPathParts[oldPathParts.length - 1] = newRenameName.trim()
      const newPath = oldPathParts.join("/")

      const res = await fetch("/api/github/rename-content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          repo: selectedRepo,
          oldPath: fileToRename.path,
          newPath: newPath,
          sha: fileToRename.sha,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || `Error renaming content: ${res.statusText}`)
      }

      toast({
        title: "Success",
        description: `"${fileToRename.name}" renamed to "${newRenameName}" successfully!`,
      })
      setIsRenameModalOpen(false)
      setOpenTabs((prevTabs) =>
        prevTabs.map((tab) =>
          tab.path === fileToRename.path
            ? { ...tab, name: newRenameName.trim(), path: newPath, originalContent: tab.content }
            : tab,
        ),
      )
      if (activeTabPath === fileToRename.path) {
        setActiveTabPath(newPath)
      }
      await refreshRepoContents()
    } catch (error: any) {
      console.error("Failed to rename content:", error)
      toast({
        title: "Rename Failed",
        description: error.message || "Failed to rename content.",
        variant: "destructive",
      })
    } finally {
      setIsRenaming(false)
      setFileToRename(null)
      setNewRenameName("")
    }
  }

  const handleViewPage = (file: GitHubContent) => {
    if (!gitHubPagesStatus?.isActive || !gitHubPagesStatus.html_url) {
      toast({
        title: "GitHub Pages Not Active",
        description: "GitHub Pages is not active for this repository.",
        variant: "warning",
      })
      return
    }

    const baseUrl = gitHubPagesStatus.html_url.endsWith("/")
      ? gitHubPagesStatus.html_url
      : `${gitHubPagesStatus.html_url}/`
    const relativePath = file.path.startsWith("/") ? file.path.substring(1) : file.path
    const pageUrl = `${baseUrl}${relativePath}`

    setViewPageUrl(pageUrl)
    setIsViewPageModalOpen(true)
  }

  const handleLivePreview = useCallback(() => {
    if (!isHtmlFileActive || !gitHubPagesStatus?.isActive || !gitHubPagesStatus.html_url || !activeFile) {
      toast({
        title: "Live Preview Not Available",
        description: "Live preview is only available for active HTML files with GitHub Pages enabled.",
        variant: "warning",
      })
      return
    }

    const baseUrl = gitHubPagesStatus.html_url.endsWith("/")
      ? gitHubPagesStatus.html_url
      : `${gitHubPagesStatus.html_url}/`
    const relativePath = activeFile.path.startsWith("/") ? activeFile.path.substring(1) : activeFile.path
    const previewUrl = `${baseUrl}${relativePath}`

    const livePreviewTab: OpenFile = {
      name: "Live Preview",
      path: "__live_preview__", // Unique identifier for the live preview tab
      type: "file",
      content: previewUrl, // Store the URL here
      originalContent: previewUrl,
      isLivePreview: true,
    }

    setOpenTabs((prevTabs) => {
      // Check if live preview tab is already open
      const existingPreviewTab = prevTabs.find((tab) => tab.path === "__live_preview__")
      if (existingPreviewTab) {
        // If open, just activate it and update its URL if necessary
        setActiveTabPath("__live_preview__")
        return prevTabs.map((tab) => (tab.path === "__live_preview__" ? livePreviewTab : tab))
      } else {
        // Otherwise, add it
        return [...prevTabs, livePreviewTab]
      }
    })
    setActiveTabPath("__live_preview__")
  }, [isHtmlFileActive, gitHubPagesStatus, activeFile, toast])

  const getFileType = (filename: string) => {
    const ext = filename.split(".").pop()?.toLowerCase()

    if (!ext) return "unknown"

    const imageExtensions = ["png", "jpg", "jpeg", "gif", "svg", "webp", "bmp", "ico"]
    const videoExtensions = ["mp4", "webm", "ogg", "mov", "avi", "mkv"]
    const unreadableExtensions = [
      "pdf",
      "docx",
      "xlsx",
      "pptx",
      "zip",
      "rar",
      "7z",
      "exe",
      "dll",
      "bin",
      "iso",
      "dmg",
      "apk",
    ]

    if (imageExtensions.includes(ext)) return "image"
    if (videoExtensions.includes(ext)) return "video"
    if (unreadableExtensions.includes(ext)) return "unreadable"

    return "text"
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
    router.push("/auth") // Redirect to the new auth page
    return null
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <div
        className={cn(
          "flex flex-col border-r bg-white dark:bg-gray-950 transition-all duration-300 ease-in-out",
          isSidebarOpen ? "w-80" : "w-0 overflow-hidden",
        )}
      >
        <div className="p-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Rocket className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-semibold">EzCodeHost</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={() => router.push("/")} title="Back to Home">
            <Home className="h-5 w-5" />
            <span className="sr-only">Back to Home</span>
          </Button>
        </div>

        <div className="p-4">
          <Select
            onValueChange={(value) => router.push(`/editor/${value}`)}
            value={selectedRepo || ""}
            disabled={isLoadingRepos || repos.length === 0}
          >
            <SelectTrigger className="w-full">
              {isLoadingRepos ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading Repos...
                </div>
              ) : (
                <SelectValue placeholder="Select a repository" />
              )}
            </SelectTrigger>
            <SelectContent>
              {repos.map((repo) => (
                <SelectItem key={repo.full_name} value={repo.full_name}>
                  {repo.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Separator />

        <div className="py-2 px-4 border-b  items-center justify-between">
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsCreateModalOpen(true)}
              disabled={!selectedRepo}
              title="Create New File or Folder"
            >
              <Plus className="h-5 w-5" />
              <span className="sr-only">Create New</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsUploadModalOpen(true)}
              disabled={!selectedRepo}
              title="Upload File"
            >
              <Upload className="h-5 w-5" />
              <span className="sr-only">Upload File</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDeployToVercel}
              disabled={!selectedRepo}
              title="Deploy to Vercel"
            >
              <Rocket className="h-5 w-5" />
              <span className="sr-only">Deploy to Vercel</span>
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full p-4">
            {isLoadingContents ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
              </div>
            ) : repoContents.length > 0 ? (
              <FileTree
                contents={repoContents}
                onFileSelect={handleFileSelect}
                selectedFilePath={activeTabPath}
                repoFullName={selectedRepo || ""}
                onDelete={handleDeleteFile}
                onRename={handleRename}
                onViewPage={handleViewPage}
                isGitHubPagesActive={!!gitHubPagesStatus?.isActive}
              />
            ) : (
              <p className="text-muted-foreground text-sm text-center py-4">
                No contents found or select a repository.
              </p>
            )}
          </ScrollArea>
        </div>
      </div>

      {/* Main Editor Area */}
      <div className="flex-1 flex flex-col">
        {/* File Tabs */}
        <FileTabs
          openTabs={openTabs}
          activeTabPath={activeTabPath}
          onTabClick={handleTabClick}
          onTabClose={handleTabClose}
        />

        <div className="flex items-center justify-between p-4 border-b bg-white dark:bg-gray-950">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              title={isSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
            >
              <PanelLeft className={cn("h-5 w-5 transition-transform", !isSidebarOpen && "rotate-180")} />
              <span className="sr-only">{isSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}</span>
            </Button>
            <h2 className="text-lg font-semibold">{activeFile ? activeFile.path : "No file selected"}</h2>
          </div>
          <div className="flex items-center gap-2">
            {/* Save Button (conditionally rendered) */}
            {hasUnsavedChanges && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSave}
                disabled={isSaving}
                title="Save Changes (Ctrl+S)"
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                <span className="sr-only">Save Changes</span>
              </Button>
            )}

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

            {/* GitHub Pages Status and Actions */}
            {isLoadingPagesStatus ? (
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Loader2 className="h-4 w-4 animate-spin" /> Checking Pages Status...
              </span>
            ) : gitHubPagesStatus ? (
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                Deploy Status:{" "}
                <span
                  className={cn(
                    "font-semibold",
                    gitHubPagesStatus.status === "built" && "text-green-600",
                    gitHubPagesStatus.status === "building" && "text-yellow-600",
                    gitHubPagesStatus.status === "errored" && "text-red-600",
                    gitHubPagesStatus.status === "not_configured" && "text-gray-500",
                  )}
                >
                  {gitHubPagesStatus.status === "not_configured"
                    ? "Not Configured"
                    : gitHubPagesStatus.status?.charAt(0).toUpperCase() + gitHubPagesStatus.status?.slice(1)}
                </span>
                {gitHubPagesStatus.html_url && gitHubPagesStatus.isActive && (
                  <a
                    href={gitHubPagesStatus.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 hover:underline ml-2"
                  >
                    (View Site)
                  </a>
                )}
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">Deploy Status: Unknown</span>
            )}

            <Button
              variant="outline"
              size="icon"
              onClick={fetchGitHubPagesStatus}
              disabled={isLoadingPagesStatus || !selectedRepo}
              title="Refresh GitHub Pages Status"
            >
              {isLoadingPagesStatus ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              <span className="sr-only">Refresh Pages Status</span>
            </Button>

            {/* Live Preview Button */}
            {isHtmlFileActive && gitHubPagesStatus?.isActive && gitHubPagesStatus.html_url && (
              <Button
                variant="outline"
                size="icon"
                onClick={handleLivePreview}
                title="Live Preview"
                className="ml-2 bg-transparent"
              >
                <Monitor className="h-4 w-4" />
                <span className="sr-only">Live Preview</span>
              </Button>
            )}

            {/* Main Action Button for GitHub Pages */}
            {gitHubPagesStatus?.status === "built" ? (
              // <a href={gitHubPagesStatus.html_url || "#"} target="_blank" rel="noopener noreferrer">
              //   <Button disabled={!gitHubPagesStatus.html_url}>
              //     <GitFork className="mr-2 h-4 w-4" /> View GitHub Pages
              //   </Button>
              // </a>
              <></>
            ) : gitHubPagesStatus?.status === "building" ? (
              <Button disabled>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Building Pages...
              </Button>
            ) : gitHubPagesStatus?.status === "errored" ? (
              <Button onClick={handleRebuildGitHubPages} disabled={!selectedRepo || isDeployingPages}>
                {isDeployingPages ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Rebuild Pages
              </Button>
            ) : (
              <Button onClick={handleDeployToGitHubPages} disabled={!selectedRepo || isDeployingPages}>
                {isDeployingPages ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <GitFork className="mr-2 h-4 w-4" />
                )}
                Deploy to GitHub Pages
              </Button>
            )}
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
        </div>
        <div className="flex-1 overflow-hidden">
          {isLoadingFileContent ? (
            <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-800 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin mr-2" />
              <p>Loading file content...</p>
            </div>
          ) : (
            <FileViewer file={activeFile} onEditorChange={handleEditorChange} isLoading={isLoadingFileContent} />
          )}
        </div>
        {selectedRepo && (
          <div className="p-2 text-xs text-muted-foreground border-t bg-gray-50 dark:bg-gray-950">
            
            
            <p className="mt-1">
              &copy; {new Date().getFullYear()} EzCodeHost | Developed by{" "}
                <a
                  href="https://umend.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline"
                >
                  Umendra Pardhi
                </a>
              </p>

            {/* {gitHubPagesStatus?.isActive && gitHubPagesStatus.html_url && (
              <p className="mt-1">
                Current GitHub Pages URL:{" "}
                <a
                  href={gitHubPagesStatus.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline"
                >
                  {gitHubPagesStatus.html_url}
                </a>{" "}
                (Status: {gitHubPagesStatus.status})
              </p>
            )} */}
          </div>
        )}
      </div>
      {/* Create Content Dialog */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create New Content</DialogTitle>
            <DialogDescription>
              Choose to create a new file or folder in the root of the selected repository.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="contentType" className="text-right">
                Type
              </Label>
              <Select onValueChange={(value: "file" | "dir") => setNewContentType(value)} value={newContentType || ""}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="file">File</SelectItem>
                  <SelectItem value="dir">Folder</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Name
              </Label>
              <Input
                id="name"
                value={newContentName}
                onChange={(e) => setNewContentName(e.target.value)}
                className="col-span-3"
                placeholder={newContentType === "file" ? "my-new-file.txt" : "my-new-folder"}
              />
            </div>
            {newContentType === "file" && (
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="content" className="text-right pt-2">
                  Content
                </Label>
                <Textarea
                  id="content"
                  value={newFileContent}
                  onChange={(e) => setNewFileContent(e.target.value)}
                  className="col-span-3 min-h-[100px]"
                  placeholder="Initial content for the file (optional)"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateContent}
              disabled={isCreatingContent || !newContentType || !newContentName.trim()}
            >
              {isCreatingContent ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "<span className="font-semibold text-red-600">{fileToDelete?.name}</span>
              "? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)} disabled={isDeletingContent}>
              Cancel
            </Button>
            <Button onClick={confirmDeleteFile} variant="destructive" disabled={isDeletingContent}>
              {isDeletingContent ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload File Dialog */}
      <Dialog open={isUploadModalOpen} onOpenChange={setIsUploadModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Upload File</DialogTitle>
            <DialogDescription>Select a file from your local system to upload to the repository.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="fileInput" className="text-right">
                File
              </Label>
              <Input
                id="fileInput"
                type="file"
                onChange={handleFileChangeForUpload}
                className="col-span-3"
                accept="*/*" // Allow all file types
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="uploadTargetPath" className="text-right">
                Target Path
              </Label>
              <Input
                id="uploadTargetPath"
                value={uploadTargetPath}
                onChange={(e) => setUploadTargetPath(e.target.value)}
                className="col-span-3"
                placeholder="e.g., my-folder/image.png or new-file.txt"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUploadModalOpen(false)} disabled={isUploading}>
              Cancel
            </Button>
            <Button
              onClick={handleUploadFile}
              disabled={isUploading || !selectedFileToUpload || !uploadTargetPath.trim()}
            >
              {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Dialog */}
      <Dialog open={isRenameModalOpen} onOpenChange={setIsRenameModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Rename {fileToRename?.type === "dir" ? "Folder" : "File"}</DialogTitle>
            <DialogDescription>
              Enter the new name for "<span className="font-semibold text-blue-600">{fileToRename?.name}</span>".
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="new-name" className="text-right">
                New Name
              </Label>
              <Input
                id="new-name"
                value={newRenameName}
                onChange={(e) => setNewRenameName(e.target.value)}
                className="col-span-3"
                placeholder="new-name.txt"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRenameModalOpen(false)} disabled={isRenaming}>
              Cancel
            </Button>
            <Button onClick={confirmRename} disabled={isRenaming || !newRenameName.trim()}>
              {isRenaming ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Pencil className="mr-2 h-4 w-4" />}
              Rename
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Page Dialog */}
      <Dialog open={isViewPageModalOpen} onOpenChange={setIsViewPageModalOpen}>
        <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>View GitHub Page</DialogTitle>
            <DialogDescription>This is a live preview of your HTML file hosted on GitHub Pages.</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-hidden">
            {viewPageUrl ? (
              <iframe src={viewPageUrl} className="w-full h-full border-0" title="GitHub Page Preview" />
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                No URL available for preview.
              </div>
            )}
          </div>
          <DialogFooter>
            <a href={viewPageUrl || "#"} target="_blank" rel="noopener noreferrer">
              <Button variant="outline">
                <ExternalLink className="mr-2 h-4 w-4" /> Open in New Tab
              </Button>
            </a>
            <Button onClick={() => setIsViewPageModalOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close Confirm Dialog */}
      <Dialog open={isCloseConfirmModalOpen} onOpenChange={setIsCloseConfirmModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
            <DialogDescription>
              You have unsaved changes in "<span className="font-semibold">{fileToClose?.name}</span>". Do you want to
              save them before closing?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCloseConfirmModalOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={discardAndCloseFile} variant="destructive" disabled={isSaving}>
              Discard Changes
            </Button>
            <Button onClick={() => fileToClose && saveAndCloseFile(fileToClose)} disabled={isSaving}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save and Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
