import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { repo: repoFullName, path, content, sha } = await req.json() // SHA is optional for new files

  if (!repoFullName || !path || content === undefined) {
    return NextResponse.json({ error: "Repository, path, and content are required" }, { status: 400 })
  }

  const [owner, repo] = repoFullName.split("/")

  if (!owner || !repo) {
    return NextResponse.json({ error: "Invalid repository format" }, { status: 400 })
  }

  try {
    const octokit = getOctokit(session.accessToken)
    const message = sha ? `Update file: ${path} via EzCodeHost` : `Upload file: ${path} via EzCodeHost`
    // The content is expected to be base64 encoded from the client
    const encodedContent = content.startsWith("data:") ? content.split(",")[1] : content // Strip data URL prefix if present

    const { data } = await octokit.repos.createOrUpdateFileContents({
      owner,
      repo,
      path,
      message,
      content: encodedContent,
      sha: sha || undefined, // Pass SHA if updating, otherwise undefined for new file
      committer: {
        name: session.user?.name || "EzCodeHost",
        email: session.user?.email || "ezcodehost@gmail.com",
      },
    })

    return NextResponse.json(data)
  } catch (error: any) {
    console.error("Error uploading file:", error)
    return NextResponse.json({ error: error.message || "Failed to upload file" }, { status: 500 })
  }
}
