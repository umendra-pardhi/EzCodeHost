import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { name, description, isPrivate } = await req.json()

  if (!name) {
    return NextResponse.json({ error: "Repository name is required" }, { status: 400 })
  }

  try {
    const octokit = getOctokit(session.accessToken)

    const { data: newRepo } = await octokit.repos.createForAuthenticatedUser({
      name,
      description: description || "",
      private: isPrivate || false, // Default to public if not specified
      auto_init: true, // Initialize with a README to make it immediately clonable
    })

    return NextResponse.json(newRepo)
  } catch (error: any) {
    console.error("Error creating repository:", error)
    let errorMessage = "Failed to create repository."
    let statusCode = 500

    if (error.response) {
      errorMessage = error.response.data.message || errorMessage
      statusCode = error.response.status
      if (statusCode === 422 ) {
        // if (statusCode === 422 && errorMessage.includes("name already exists")) {
        errorMessage = "A repository with this name already exists. Please choose a different name."
      }
    } else if (error.message) {
      errorMessage = error.message
    }

    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}
