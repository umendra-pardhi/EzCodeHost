import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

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
  ]
  const ext = "." + filename.split(".").pop()?.toLowerCase()
  return textExtensions.includes(ext)
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const repoFullName = searchParams.get("repo")
  const filePath = searchParams.get("path")

  if (!repoFullName || !filePath) {
    return NextResponse.json({ error: "Repository name and file path are required" }, { status: 400 })
  }

  const [owner, repo] = repoFullName.split("/")

  if (!owner || !repo) {
    return NextResponse.json({ error: "Invalid repository format" }, { status: 400 })
  }

  try {
    const octokit = getOctokit(session.accessToken)
    const { data: fileData } = await octokit.repos.getContent({
      owner,
      repo,
      path: filePath,
    })

    if ("type" in fileData && fileData.type === "file") {
      const response: { content?: string; sha: string; download_url: string; name: string } = {
        sha: fileData.sha,
        download_url: fileData.download_url!, // download_url is always present for files
        name: fileData.name,
      }

      // Only decode content if it's a text file
      if (fileData.encoding === "base64" && isTextFile(fileData.name)) {
        response.content = Buffer.from(fileData.content!, "base64").toString("utf8")
      }

      return NextResponse.json(response)
    } else {
      return NextResponse.json({ error: "File not found or not a file type" }, { status: 404 })
    }
  } catch (error: any) {
    console.error("Error fetching file content:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch file content" }, { status: 500 })
  }
}
