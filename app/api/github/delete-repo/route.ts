import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function DELETE(req: NextRequest) {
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

    // Delete the repository
    await octokit.repos.delete({
      owner,
      repo,
    })

    return NextResponse.json({ message: `Repository "${repoFullName}" deleted successfully.` })
  } catch (error: any) {
    console.error("Error deleting repository:", error)
    let errorMessage = "Failed to delete repository."
    let statusCode = 500

    if (error.response) {
      errorMessage = error.response.data.message || errorMessage
      statusCode = error.response.status
      if (statusCode === 403) {
        errorMessage = `Permission denied. Ensure your GitHub OAuth App has 'Delete repository' permission. Details: ${errorMessage}`
      } else if (statusCode === 404) {
        errorMessage = "Repository not found."
      }
    } else if (error.message) {
      errorMessage = error.message
    }

    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}
