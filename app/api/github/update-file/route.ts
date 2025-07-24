import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { repo: repoFullName, path, content, sha } = await req.json()

  if (!repoFullName || !path || content === undefined || !sha) {
    return NextResponse.json({ error: "Repository, path, content, and SHA are required" }, { status: 400 })
  }

  const [owner, repo] = repoFullName.split("/")

  if (!owner || !repo) {
    return NextResponse.json({ error: "Invalid repository format" }, { status: 400 })
  }

  try {
    const octokit = getOctokit(session.accessToken)
    const message = `Update ${path} via EzCodeHost`
    const encodedContent = Buffer.from(content).toString("base64")

    const { data } = await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path,
      message,
      content: encodedContent,
      sha, // Required for updating existing files
      committer: {
        name: session.user?.name || "EzCodeHost",
        email: session.user?.email || "ezcodehost@gmail.com",
      },
    })

    return NextResponse.json(data)
  } catch (error: any) {
    console.error("Error updating file:", error)
    return NextResponse.json({ error: error.message || "Failed to update file" }, { status: 500 })
  }
}
