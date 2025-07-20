"use client"

import type React from "react"
import { useState, useCallback } from "react"
import { ChevronRight, File, Folder, FolderOpen, Loader2, Trash2, Pencil, ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger, // Keep this import for the hidden trigger
} from "@/components/ui/dropdown-menu"

interface GitHubContent {
  name: string
  path: string
  type: "file" | "dir"
  sha?: string // Only for files
}

interface FileTreeItemProps {
  node: GitHubContent
  level: number
  repoFullName: string
  onFileSelect: (file: GitHubContent) => void
  selectedFilePath: string | null
  onDelete: (file: GitHubContent) => void
  onRename: (file: GitHubContent) => void
  onViewPage: (file: GitHubContent) => void
  isGitHubPagesActive: boolean
}

export const FileTreeItem: React.FC<FileTreeItemProps> = ({
  node,
  level,
  repoFullName,
  onFileSelect,
  selectedFilePath,
  onDelete,
  onRename,
  onViewPage,
  isGitHubPagesActive,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [children, setChildren] = useState<GitHubContent[]>([])
  const [isLoadingChildren, setIsLoadingChildren] = useState(false)
  const { toast } = useToast()

  // State for controlling the dropdown menu
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [dropdownPosition, setDropdownPosition] = useState<{ x: number; y: number } | null>(null)

  const isSelected = selectedFilePath === node.path
  const indent = level * 16 // 16px per level

  const handleToggle = useCallback(async () => {
    if (node.type === "dir") {
      setIsOpen((prev) => !prev)
      // Fetch children only if opening and not already fetched
      if (!isOpen && children.length === 0) {
        setIsLoadingChildren(true)
        try {
          const res = await fetch(`/api/github/contents?repo=${repoFullName}&path=${node.path}`)
          if (!res.ok) {
            const errorData = await res.json()
            throw new Error(errorData.error || `Error fetching directory contents: ${res.statusText}`)
          }
          const data = await res.json()
          // Sort children: directories first, then files, both alphabetically
          const sortedChildren = data.sort((a: GitHubContent, b: GitHubContent) => {
            if (a.type === "dir" && b.type !== "dir") return -1
            if (a.type !== "dir" && b.type === "dir") return 1
            return a.name.localeCompare(b.name)
          })
          setChildren(sortedChildren)
        } catch (error: any) {
          console.error(`Failed to fetch contents for ${node.path}:`, error)
          toast({
            title: "Error",
            description: error.message || `Failed to fetch contents for ${node.path}.`,
            variant: "destructive",
          })
        } finally {
          setIsLoadingChildren(false)
        }
      }
    } else {
      onFileSelect(node)
    }
  }, [node, isOpen, children.length, repoFullName, onFileSelect, toast])

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault() // Prevent default browser context menu
      // Only show context menu for files or dummy .gitkeep for folder deletion
      if (node.type === "file" || (node.type === "dir" && node.name === ".gitkeep")) {
        setDropdownPosition({ x: e.clientX, y: e.clientY })
        setIsDropdownOpen(true)
      }
    },
    [node],
  )

  const isHtmlFile = node.type === "file" && node.name.toLowerCase().endsWith(".html")

  return (
    <>
      <div
        className={cn(
          "relative flex items-center py-1.5 px-2 rounded-md cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 group",
          isSelected && "bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200",
        )}
        style={{ paddingLeft: `${indent + 8}px` }}
        onClick={handleToggle} // Left-click to open file or toggle folder
        onContextMenu={handleContextMenu} // Right-click to open custom context menu
      >
        {node.type === "dir" && (
          <ChevronRight className={cn("h-4 w-4 mr-1 transition-transform", isOpen && "rotate-90")} />
        )}
        {node.type === "dir" ? (
          isOpen ? (
            <FolderOpen className="h-4 w-4 mr-1 text-yellow-600 dark:text-yellow-400" />
          ) : (
            <Folder className="h-4 w-4 mr-1 text-yellow-600 dark:text-yellow-400" />
          )
        ) : (
          <File className="h-4 w-4 mr-1 text-gray-500 dark:text-gray-400" />
        )}
        <span className="text-sm truncate">{node.name}</span>
      </div>

      {/* Manually controlled DropdownMenu */}
      {isDropdownOpen && dropdownPosition && (
        <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
          {/* We need a dummy trigger for Radix to position the content, but it won't be visible */}
          {/* This is a common pattern when manually controlling the open state and position */}
          <div
            style={{
              position: "fixed",
              top: dropdownPosition.y,
              left: dropdownPosition.x,
              width: 0,
              height: 0,
              overflow: "hidden",
              pointerEvents: "none", // Crucial: don't capture clicks
            }}
          >
            <DropdownMenuTrigger /> {/* This trigger is just for positioning */}
          </div>
          <DropdownMenuContent
            onCloseAutoFocus={(e) => e.preventDefault()} // Prevent focus stealing on close
            className="w-48" // Ensure it has a width
          >
            {node.type === "file" && (
              <>
                <DropdownMenuItem
                  onClick={() => {
                    onRename(node)
                    setIsDropdownOpen(false)
                  }}
                >
                  <Pencil className="mr-2 h-4 w-4" /> Rename
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    onDelete(node)
                    setIsDropdownOpen(false)
                  }}
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                </DropdownMenuItem>
                {isHtmlFile && isGitHubPagesActive && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => {
                        onViewPage(node)
                        setIsDropdownOpen(false)
                      }}
                    >
                      <ExternalLink className="mr-2 h-4 w-4" /> View Page
                    </DropdownMenuItem>
                  </>
                )}
              </>
            )}
            {node.type === "dir" && node.name === ".gitkeep" && (
              <DropdownMenuItem
                onClick={() => {
                  onDelete(node)
                  setIsDropdownOpen(false)
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Delete Folder
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {node.type === "dir" && isOpen && (
        <div className="pl-2">
          {isLoadingChildren ? (
            <div className="flex items-center py-1.5 px-2" style={{ paddingLeft: `${indent + 8 + 16}px` }}>
              <Loader2 className="h-4 w-4 animate-spin mr-2 text-gray-500" />
              <span className="text-sm text-muted-foreground">Loading...</span>
            </div>
          ) : children.length > 0 ? (
            children.map((child) => (
              <FileTreeItem
                key={child.path}
                node={child}
                level={level + 1}
                repoFullName={repoFullName}
                onFileSelect={onFileSelect}
                selectedFilePath={selectedFilePath}
                onDelete={onDelete}
                onRename={onRename}
                onViewPage={onViewPage}
                isGitHubPagesActive={isGitHubPagesActive}
              />
            ))
          ) : (
            <div className="flex items-center py-1.5 px-2" style={{ paddingLeft: `${indent + 8 + 16}px` }}>
              <span className="text-sm text-muted-foreground">No items in this folder.</span>
            </div>
          )}
        </div>
      )}
    </>
  )
}
