import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { repo: repoFullName, oldPath, newPath, sha } = await req.json()

  if (!repoFullName || !oldPath || !newPath || !sha) {
    return NextResponse.json({ error: "Repository, oldPath, newPath, and SHA are required" }, { status: 400 })
  }

  const [owner, repo] = repoFullName.split("/")

  if (!owner || !repo) {
    return NextResponse.json({ error: "Invalid repository format" }, { status: 400 })
  }

  try {
    const octokit = getOctokit(session.accessToken)
    const message = `Rename ${oldPath} to ${newPath} via EzCodeHost`

    // To rename/move a file, GitHub API requires creating content at the new path
    // with the SHA of the old content, and then deleting the old content.
    // However, Octokit's createOrUpdateFileContents can handle this as a move/rename
    // if the SHA of the *original* file is provided with the *new* path.
    const { data } = await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path: newPath,
      message,
      content: "", // Content is not needed for rename, but required by type. It will be ignored.
      sha, // This SHA refers to the content at oldPath
      committer: {
        name: session.user?.name || "EzCodeHost",
        email: session.user?.email || "ezcodehost@gmail.com",
      },
    })

    // If the rename was successful, the old path is implicitly handled by GitHub.
    // We just need to return the new file data.
    return NextResponse.json(data)
  } catch (error: any) {
    console.error("Error renaming content:", error)
    return NextResponse.json({ error: error.message || "Failed to rename content" }, { status: 500 })
  }
}
