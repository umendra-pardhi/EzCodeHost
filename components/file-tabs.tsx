"use client"

import type React from "react"
import { X, FileText, ImageIcon, Video, FileWarning, Monitor } from "lucide-react"
import { cn } from "@/lib/utils"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area" // Import ScrollArea and ScrollBar

interface OpenFile {
  name: string
  path: string
  type: "file" | "dir" // Should always be 'file' for open tabs
  content: string // Current content in the editor
  originalContent: string // Original content from GitHub
  sha?: string
  download_url?: string
  isLivePreview?: boolean // New prop for live preview tabs
}

interface FileTabsProps {
  openTabs: OpenFile[]
  activeTabPath: string | null
  onTabClick: (path: string) => void
  onTabClose: (path: string) => void
}

// Helper to determine file type for icon
const getFileTypeIcon = (filename: string, isLivePreview?: boolean) => {
  if (isLivePreview) {
    return <Monitor className="h-4 w-4 text-purple-500" />
  }

  const ext = filename.split(".").pop()?.toLowerCase()

  if (!ext) return <FileText className="h-4 w-4" />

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

  if (imageExtensions.includes(ext)) return <ImageIcon className="h-4 w-4 text-blue-500" />
  if (videoExtensions.includes(ext)) return <Video className="h-4 w-4 text-green-500" />
  if (unreadableExtensions.includes(ext)) return <FileWarning className="h-4 w-4 text-red-500" />

  return <FileText className="h-4 w-4 text-gray-500" />
}

export const FileTabs: React.FC<FileTabsProps> = ({ openTabs, activeTabPath, onTabClick, onTabClose }) => {
  return (
    <ScrollArea className="w-full whitespace-nowrap border-b bg-gray-50 dark:bg-gray-950">
      <div className="flex h-10 items-center px-2">
        {openTabs.map((tab) => {
          const isActive = tab.path === activeTabPath
          // Live preview tabs don't have "unsaved changes" in the same way editable files do
          const hasUnsavedChanges = !tab.isLivePreview && tab.content !== tab.originalContent

          return (
            <div
              key={tab.path}
              className={cn(
                "relative flex items-center h-8 px-3 mr-1 rounded-t-md text-sm cursor-pointer transition-colors",
                "hover:bg-gray-200 dark:hover:bg-gray-800",
                isActive
                  ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 shadow-sm"
                  : "bg-gray-100 dark:bg-gray-850 text-gray-600 dark:text-gray-400",
              )}
              onClick={() => onTabClick(tab.path)}
            >
              <span className="mr-2">{getFileTypeIcon(tab.name, tab.isLivePreview)}</span>
              <span className="truncate max-w-[150px]">{tab.name}</span>
              {hasUnsavedChanges && (
                <span className="ml-2 h-2 w-2 rounded-full bg-yellow-500" title="Unsaved changes" />
              )}
              <button
                className="ml-3 p-1 rounded-sm hover:bg-gray-300 dark:hover:bg-gray-700"
                onClick={(e) => {
                  e.stopPropagation() // Prevent tab click when closing
                  onTabClose(tab.path)
                }}
                aria-label={`Close ${tab.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )
        })}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  )
}
