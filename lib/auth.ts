import type { NextAuthOptions } from "next-auth"
import GitHubProvider from "next-auth/providers/github"

export const authOptions: NextAuthOptions = {
  providers: [
    GitHubProvider({
      clientId:
        process.env.GITHUB_ID ??
        (() => {
          throw new Error("GITHUB_ID is not set")
        })(),
      clientSecret:
        process.env.GITHUB_SECRET ??
        (() => {
          throw new Error("GITHUB_SECRET is not set")
        })(),
      authorization: {
        params: {
          scope: "public_repo read:user user:email", // Request 'repo' scope for full access to private repos and 'user' for basic user info repo user scope: "public_repo delete_repo read:user user:email",
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      // Persist the OAuth access_token to the token right after sign-in
      if (account) {
        token.accessToken = account.access_token
      }
      return token
    },
    async session({ session, token }) {
      // Send properties to the client, such as an access_token from a provider.
      session.accessToken = token.accessToken as string
      return session
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/auth", // Redirect to /auth for sign-in
  },
}
