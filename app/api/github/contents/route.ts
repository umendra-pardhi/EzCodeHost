import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const repoFullName = searchParams.get("repo")

  if (!repoFullName) {
    return NextResponse.json({ error: "Repository name is required" }, { status: 400 })
  }

  const [owner, repo] = repoFullName.split("/")

  if (!owner || !repo) {
    return NextResponse.json({ error: "Invalid repository format" }, { status: 400 })
  }

  try {
    const octokit = getOctokit(session.accessToken)
    const contentPath = searchParams.get("path") || ""
    const { data: contents } = await octokit.repos.getContent({
      owner,
      repo,
      path: contentPath,
    })

    // Filter out non-file/dir types and map to simpler structure
    const simplifiedContents = Array.isArray(contents)
      ? contents
          .filter((item) => item.type === "file" || item.type === "dir")
          .map((item) => ({
            name: item.name,
            path: item.path,
            type: item.type as "file" | "dir",
            sha: item.sha,
          }))
      : [] // Handle case where contents is not an array (e.g., single file)

    return NextResponse.json(simplifiedContents)
  } catch (error: any) {
    console.error("Error fetching repository contents:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch repository contents" }, { status: 500 })
  }
}
