import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { repo: repoFullName, path, type, content } = await req.json()

  if (!repoFullName || !path || !type) {
    return NextResponse.json({ error: "Repository, path, and type are required" }, { status: 400 })
  }

  if (type === "file" && content === undefined) {
    return NextResponse.json({ error: "Content is required for file creation" }, { status: 400 })
  }

  const [owner, repo] = repoFullName.split("/")

  if (!owner || !repo) {
    return NextResponse.json({ error: "Invalid repository format" }, { status: 400 })
  }

  try {
    const octokit = getOctokit(session.accessToken)
    const committer = {
      name: session.user?.name || "EzCodeHost",
      email: session.user?.email || "ezcodehost@gmail.com",
    }

    if (type === "file") {
      const message = `Create file: ${path} via EzCodeHost`
      const encodedContent = Buffer.from(content).toString("base64")

      const { data } = await octokit.repos.createOrUpdateFileContents({
        owner,
        repo,
        path,
        message,
        content: encodedContent,
        committer,
      })
      return NextResponse.json(data)
    } else if (type === "dir") {
      // To create a directory, we create a dummy .gitkeep file inside it
      const gitkeepPath = `${path}/.ezcodehost.gitkeep`
      const message = `Create directory: ${path} via EzCodeHost`
      const encodedContent = Buffer.from("").toString("base64") // Empty content for .gitkeep

      const { data } = await octokit.repos.createOrUpdateFileContents({
        owner,
        repo,
        path: gitkeepPath,
        message,
        content: encodedContent,
        committer,
      })
      return NextResponse.json(data)
    } else {
      return NextResponse.json({ error: "Invalid content type specified" }, { status: 400 })
    }
  } catch (error: any) {
    console.error("Error creating content:", error)
    return NextResponse.json({ error: error.message || "Failed to create content" }, { status: 500 })
  }
}
