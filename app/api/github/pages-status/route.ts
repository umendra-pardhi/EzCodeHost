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
    const { data: pagesInfo } = await octokit.repos.getPages({
      owner,
      repo,
    })

    // If pagesInfo exists and has a status other than 'null' or 'errored', it's considered active
    const isActive = pagesInfo.status && pagesInfo.status !== "null" && pagesInfo.status !== "errored"

    return NextResponse.json({
      isActive: isActive,
      html_url: pagesInfo.html_url || null,
      status: pagesInfo.status,
    })
  } catch (error: any) {
    console.error("Error checking GitHub Pages status:", error)
    let errorMessage = "Failed to check GitHub Pages status."
    let statusCode = 500

    if (error.response) {
      errorMessage = error.response.data.message || errorMessage
      statusCode = error.response.status
      // If 404, it means Pages is not configured/enabled for this repo
      if (statusCode === 404 && errorMessage.includes("Not Found")) {
        return NextResponse.json({ isActive: false, html_url: null, status: "not_configured" }, { status: 200 })
      }
    } else if (error.message) {
      errorMessage = error.message
    }

    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}
