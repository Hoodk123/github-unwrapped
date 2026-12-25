import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import netlify from '@netlify/vite-plugin'
import { defineConfig } from 'vite'

// The Netlify plugin skips .env when the folder isn't linked to a Netlify
// project, so hand the token to the function ourselves. Vite reruns this file
// whenever .env changes.
if (existsSync('.env')) {
  const token = parseEnv(readFileSync('.env', 'utf8')).GITHUB_TOKEN?.trim()
  if (token) process.env.GITHUB_TOKEN = token
}

export default defineConfig({ plugins: [netlify()] })
