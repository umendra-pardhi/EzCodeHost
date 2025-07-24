import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { repo: repoFullName, path, sha } = await req.json()

  if (!repoFullName || !path || !sha) {
    return NextResponse.json({ error: "Repository, path, and SHA are required" }, { status: 400 })
  }

  const [owner, repo] = repoFullName.split("/")

  if (!owner || !repo) {
    return NextResponse.json({ error: "Invalid repository format" }, { status: 400 })
  }

  try {
    const octokit = getOctokit(session.accessToken)
    const message = `Delete ${path} via EzCodeHost`

    // GitHub API for deleting content (files or directories represented by .gitkeep)
    const { status } = await octokit.repos.deleteFile({
      owner,
      repo,
      path,
      message,
      sha,
      committer: {
        name: session.user?.name || "EzCodeHost",
        email: session.user?.email || "ezcodehost@gmail.com",
      },
    })

    if (status === 200) {
      return NextResponse.json({ message: `Successfully deleted ${path}` })
    } else {
      return NextResponse.json({ error: `Failed to delete ${path}. Status: ${status}` }, { status })
    }
  } catch (error: any) {
    console.error("Error deleting content:", error)
    return NextResponse.json({ error: error.message || "Failed to delete content" }, { status: 500 })
  }
}
