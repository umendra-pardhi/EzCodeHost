import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getOctokit } from "@/lib/github"

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const octokit = getOctokit(session.accessToken)
    const { data: repos } = await octokit.repos.listForAuthenticatedUser({
      type: "owner", // Only list repositories owned by the user
      per_page: 100, // Fetch up to 100 repos
    })

    const simplifiedRepos = repos.map((repo) => ({
      name: repo.name,
      full_name: repo.full_name,
      updated_at: repo.updated_at, // Include updated_at for sorting
    }))

    return NextResponse.json(simplifiedRepos)
  } catch (error: any) {
    console.error("Error fetching repositories:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch repositories" }, { status: 500 })
  }
}
