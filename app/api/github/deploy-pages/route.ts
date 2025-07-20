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

    // Enable GitHub Pages for the repository
    // Defaulting to 'main' branch and root path for simplicity.
    // For more complex scenarios (e.g., 'gh-pages' branch, '/docs' folder),
    // you would need to add UI to select these options.
    // const { data: pagesSite } = await octokit.repos.updateInformationAboutPagesSite({
    //   owner,
    //   repo,
    //   source: {
    //     branch: "main", // Or 'gh-pages'
    //     path: "/", // Or '/docs'
    //   },
      
    // })

    const response = await octokit.request("POST /repos/{owner}/{repo}/pages",{
      owner,
      repo,
      source: {
        branch: "main", // Or 'gh-pages'
        path: "/", // Or '/docs'
      },
      
    })

    // Get the deployed URL
    const { data: pagesInfo } = await octokit.repos.getPages({
      owner,
      repo,
    })

    return NextResponse.json({
      message: "GitHub Pages enabled successfully!",
      html_url: pagesInfo.html_url, // The URL where the site is hosted
      data:response
    })
  } catch (error: any) {
    console.error("Error deploying to GitHub Pages:", error)
    let errorMessage = "Failed to deploy to GitHub Pages."
    let statusCode = 500

    if (error.response) {
      // GitHub API error response
      errorMessage = error.response.data.message || errorMessage
      statusCode = error.response.status

      if (statusCode === 409 && errorMessage.includes("already enabled")) {
        errorMessage = "GitHub Pages is already enabled for this repository."
      } else if (statusCode === 403) {
        errorMessage = `Permission denied. Ensure your GitHub OAuth App has 'Contents: write' permission. Details: ${errorMessage}`
      }
    } else if (error.message) {
      errorMessage = error.message
    }

    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}
