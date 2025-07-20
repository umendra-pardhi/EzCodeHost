"use client"

import type React from "react"
import dynamic from "next/dynamic"
import { FileWarning, ImageIcon, Video, Loader2, Monitor } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

// Dynamically import Monaco Editor
const MonacoEditor = dynamic(() => import("@/components/monaco-editor"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-800">
      <p className="text-muted-foreground">Loading editor...</p>
    </div>
  ),
})

interface FileViewerProps {
  file: {
    name: string
    path: string
    type: "file" | "dir"
    content?: string // For text files
    originalContent?: string // For text files
    download_url?: string // For all files, especially media
    isLivePreview?: boolean // New prop for live preview tabs
  } | null
  onEditorChange: (value: string | undefined) => void
  isLoading: boolean // This prop is now used for the loading state
}

// Helper to determine if a file is likely text-based
const isTextFile = (filename: string) => {
  const textExtensions = [
    ".txt",
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
    ".json",
    ".md",
    ".css",
    ".scss",
    ".less",
    ".html",
    ".htm",
    ".xml",
    ".yml",
    ".yaml",
    ".toml",
    ".ini",
    ".env",
    ".log",
    ".py",
    ".java",
    ".c",
    ".cpp",
    ".h",
    ".hpp",
    ".go",
    ".rb",
    ".php",
    ".sh",
    ".vue",
    ".svelte",
    ".sql",
    ".graphql",
    ".csv",
    ".tsv",
    ".gitignore",
    ".editorconfig",
    ".prettierrc",
    ".eslintrc",
    ".babelrc",
    ".npmrc",
    ".yarnrc",
    ".lock",
    ".gitattributes",
    ".jsonc",
    ".json5",
    ".graphqls",
    ".rs",
    ".swift",
    ".kt",
    ".kts",
    ".dart",
    ".r",
    ".jl",
    ".lua",
    ".pl",
    ".pm",
    ".ps1",
    ".bat",
    ".cmd",
    ".dockerfile",
    ".gitignore",
    ".gitmodules",
    ".editorconfig",
    ".npmignore",
    ".prettierignore",
    ".eslintignore",
    ".vscodeignore",
    ".webmanifest",
    ".svg", // SVG can be text
  ]
  const ext = "." + filename.split(".").pop()?.toLowerCase()
  return textExtensions.includes(ext)
}

// Helper to map file extensions to Monaco Editor language IDs
const getMonacoLanguageId = (filename: string): string => {
  const ext = filename.split(".").pop()?.toLowerCase()

  switch (ext) {
    case "js":
    case "jsx":
      return "javascript"
    case "ts":
    case "tsx":
      return "typescript"
    case "css":
      return "css"
    case "scss":
      return "scss"
    case "less":
      return "less"
    case "html":
    case "htm":
      return "html"
    case "json":
    case "jsonc":
    case "json5":
      return "json"
    case "md":
    case "markdown":
      return "markdown"
    case "xml":
      return "xml"
    case "yml":
    case "yaml":
      return "yaml"
    case "py":
      return "python"
    case "java":
      return "java"
    case "c":
    case "cpp":
    case "h":
    case "hpp":
      return "cpp"
    case "go":
      return "go"
    case "rb":
      return "ruby"
    case "php":
      return "php"
    case "sh":
    case "bash":
      return "shell"
    case "vue":
      return "vue" // Monaco has basic Vue support
    case "svelte":
      return "html" // Svelte is mostly HTML-like, no direct Svelte language in Monaco by default
    case "sql":
      return "sql"
    case "graphql":
    case "graphqls":
      return "graphql"
    case "rs":
      return "rust"
    case "swift":
      return "swift"
    case "kt":
    case "kts":
      return "kotlin"
    case "dart":
      return "dart"
    case "r":
      return "r"
    case "jl":
      return "julia"
    case "lua":
      return "lua"
    case "pl":
    case "pm":
      return "perl"
    case "ps1":
      return "powershell"
    case "bat":
    case "cmd":
      return "bat"
    case "dockerfile":
      return "dockerfile"
    case "gitignore":
    case "gitmodules":
    case "editorconfig":
    case "npmignore":
    case "prettierignore":
    case "eslintignore":
    case "vscodeignore":
      return "plaintext" // Treat as plain text for highlighting
    case "env":
      return "ini" // .env files are often ini-like
    case "log":
      return "plaintext"
    case "csv":
    case "tsv":
      return "plaintext" // CSV/TSV are structured text, but not code
    case "svg":
      return "xml" // SVG is XML
    default:
      return "plaintext" // Default to plaintext if no specific language is found
  }
}

// Helper to determine file type based on extension for rendering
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
  ] // Add more as needed

  if (imageExtensions.includes(ext)) return "image"
  if (videoExtensions.includes(ext)) return "video"
  if (unreadableExtensions.includes(ext)) return "unreadable"

  // If it's not a known media or unreadable binary, and it's a text file, treat as text
  if (isTextFile(filename)) return "text"

  return "unreadable" // Fallback for unknown binary types
}

export const FileViewer: React.FC<FileViewerProps> = ({ file, onEditorChange, isLoading }) => {
  // console.log("FileViewer: Received file prop:", file)
  // console.log("FileViewer: isLoading prop:", isLoading)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-800 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin mr-2" />
        <p>Loading file content...</p>
      </div>
    )
  }

  if (!file) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-800 text-muted-foreground">
        <p>Select a file from the sidebar or open a tab to start editing.</p>
      </div>
    )
  }

  // Handle live preview tab specifically
  if (file.isLivePreview) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-800 p-4">
        {file.content ? ( // file.content holds the URL for live preview
          <iframe src={file.content} className="w-full h-full border-0 rounded-md shadow-lg" title="Live Preview" />
        ) : (
          <Card className="w-full max-w-sm text-center">
            <CardContent className="flex flex-col items-center justify-center p-6 text-muted-foreground">
              <Monitor className="h-12 w-12 mb-4 text-purple-500" />
              <p>Live preview URL not available.</p>
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  const fileType = getFileType(file.name)

  switch (fileType) {
    case "image":
      return (
        <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-800 p-4">
          {file.download_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={file.download_url || "/placeholder.svg"}
              alt={file.name}
              className="max-w-full max-h-full object-contain"
            />
          ) : (
            <Card className="w-full max-w-sm text-center">
              <CardContent className="flex flex-col items-center justify-center p-6 text-muted-foreground">
                <ImageIcon className="h-12 w-12 mb-4" />
                <p>Image preview not available.</p>
              </CardContent>
            </Card>
          )}
        </div>
      )
    case "video":
      return (
        <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-800 p-4">
          {file.download_url ? (
            <video controls src={file.download_url} className="max-w-full max-h-full object-contain">
              Your browser does not support the video tag.
            </video>
          ) : (
            <Card className="w-full max-w-sm text-center">
              <CardContent className="flex flex-col items-center justify-center p-6 text-muted-foreground">
                <Video className="h-12 w-12 mb-4" />
                <p>Video playback not available.</p>
              </CardContent>
            </Card>
          )}
        </div>
      )
    case "unreadable":
      return (
        <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-800 p-4">
          <Card className="w-full max-w-sm text-center">
            <CardContent className="flex flex-col items-center justify-center p-6 text-muted-foreground">
              <FileWarning className="h-12 w-12 mb-4 text-red-500" />
              <p className="text-lg font-semibold">Cannot display this file type.</p>
              <p className="text-sm">
                Files like `{file.name.split(".").pop()}` (e.g., PDF, DOCX, ZIP) cannot be rendered in the editor.
              </p>
              {file.download_url && (
                <a href={file.download_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="mt-4 bg-transparent">
                    Download File
                  </Button>
                </a>
              )}
            </CardContent>
          </Card>
        </div>
      )
    case "text":
    default:
      // console.log("FileViewer: Rendering MonacoEditor with content:", file.content?.substring(0, 100) + "...") // Log first 100 chars
      return (
        <MonacoEditor
          key={file.path} // Crucial: Force re-mount when file path changes
          language={getMonacoLanguageId(file.name)} // Use the new language ID helper
          value={file.content || ""}
          onChange={onEditorChange}
        />
      )
  }
}
