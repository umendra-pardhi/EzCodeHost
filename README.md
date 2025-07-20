# 🚀 EzCodeHost: Beginner-Friendly Code Editor & Hosting Platform

Easy coding. Instant hosting.

Tagline: From code to live in one click.

EzCodeHost is an all-in-one code editor and hosting platform. Easily create, edit, and manage your projects with a simple interface. Build your code, manage files, and deploy to GitHub Pages or Vercel—all in one place, with just a click.


## 🌟 Features

- 🔐 **GitHub OAuth Authentication**  
  Secure, one-click sign-in using GitHub OAuth Apps.

- 📁 **Project Creation & File Management**  
  - One-click project creation with auto GitHub repo setup  
  - Create, upload, rename, and delete files  
  - Syntax highlighting with CodeMirror or Monaco Editor  
  - Project file tree explorer

- 🌐 **One-Click Deployment**  
  - **Static Projects** → Deploy instantly to **GitHub Pages**  
  - **Dynamic Projects** → Deploy to **Vercel** with one click

- 🧭 **Project Dashboard**  
  - View all your public repositories
  - Click any project to open and manage files
  - Live preview available after deployment

- 💡 **Beginner-Focused Design**  
  Minimal setup. No terminal required. Build and deploy in seconds.

## 🛠 Tech Stack

- **Frontend:** React, CodeMirror / Monaco Editor  
- **Backend:** Node.js, Express.js  
- **APIs:** GitHub API, Vercel API  
- **Auth:** GitHub OAuth  
- **Deployment:** GitHub Pages, Vercel

## 🖼 Demo Screenshots

> _Add screenshots or screen recordings here (optional)_

## 📦 Getting Started (for local development)

```bash
# Clone the repo
git clone https://github.com/your-username/your-repo-name.git

# Install dependencies
cd your-repo-name
npm install

# Start the development server
npm start



Ensure you have a GitHub OAuth App set up and Vercel token configured in .env.

🔐 Environment Variables
Create a .env file in the root with:


GITHUB_ID=your_github_client_id
GITHUB_SECRET=your_github_client_secret
NEXTAUTH_SECRET=any_secrete_key_string