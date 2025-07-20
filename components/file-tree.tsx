"use client"

import React from "react"

import { FileTreeItem } from "./file-tree-item"
import { FolderOpen, Folder, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface GitHubContent {
  name: string
  path: string
  type: "file" | "dir"
  sha?: string // Only for files
}

interface FileTreeProps {
  contents: GitHubContent[]
  onFileSelect: (file: GitHubContent) => void
  selectedFilePath: string | null
  repoFullName: string
  onDelete: (file: GitHubContent) => void
  onRename: (file: GitHubContent) => void
  onViewPage: (file: GitHubContent) => void
  isGitHubPagesActive: boolean
}

export const FileTree = ({
  contents,
  onFileSelect,
  selectedFilePath,
  repoFullName,
  onDelete,
  onRename,
  onViewPage,
  isGitHubPagesActive,
}) => {
  const [isRootOpen, setIsRootOpen] = React.useState(true)
  const repoName = repoFullName.split("/")[1]

  return (
    <div className="space-y-1">
      {/* Root Repository Folder */}
      <div
        className="relative flex items-center py-1.5 px-2 rounded-md cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
        onClick={() => setIsRootOpen(!isRootOpen)}
      >
        <ChevronRight className={cn("h-4 w-4 mr-1 transition-transform", isRootOpen && "rotate-90")} />
        {isRootOpen ? (
          <FolderOpen className="h-4 w-4 mr-1 text-yellow-600 dark:text-yellow-400" />
        ) : (
          <Folder className="h-4 w-4 mr-1 text-yellow-600 dark:text-yellow-400" />
        )}
        <span className="text-sm font-semibold truncate">{repoName}</span>
      </div>

      {/* Children of the Root Folder */}
      {isRootOpen && (
        <div className="pl-4">
          {" "}
          {/* Indent children */}
          {contents.length > 0 ? (
            contents.map((node) => (
              <FileTreeItem
                key={node.path}
                node={node}
                level={1} // All top-level contents are now at level 1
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
            <div className="flex items-center py-1.5 px-2">
              <span className="text-sm text-muted-foreground">No items in this repository.</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
