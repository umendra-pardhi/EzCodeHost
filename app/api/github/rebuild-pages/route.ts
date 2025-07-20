import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { repo: repoFullName } = await req.json()

  if (!repoFullName) {
    return NextResponse.json({ error: "Repository name is required" }, { status: 400 })
  }

  const [owner, repo] = repoFullName.split("/")

  if (!owner || !repo) {
    return NextResponse.json({ error: "Invalid repository format" }, { status: 400 })
  }

  try {
    const octokit = getOctokit(session.accessToken)

    // Trigger a new GitHub Pages build
    const { data: buildStatus } = await octokit.request("POST /repos/{owner}/{repo}/pages/builds", {
      owner,
      repo,
    })

    return NextResponse.json({
      message: "GitHub Pages build triggered successfully!",
      status: buildStatus.status,
      url: buildStatus.url,
    })
  } catch (error: any) {
    console.error("Error triggering GitHub Pages rebuild:", error)
    let errorMessage = "Failed to trigger GitHub Pages rebuild."
    let statusCode = 500

    if (error.response) {
      errorMessage = error.response.data.message || errorMessage
      statusCode = error.response.status
      if (statusCode === 404 && errorMessage.includes("No GitHub Pages site configured")) {
        errorMessage = "GitHub Pages is not configured for this repository. Please enable it first."
      } else if (statusCode === 403) {
        errorMessage = `Permission denied. Ensure your GitHub OAuth App has 'Contents: write' permission. Details: ${errorMessage}`
      }
    } else if (error.message) {
      errorMessage = error.message
    }

    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}
