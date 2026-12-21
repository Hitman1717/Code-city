import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { GET } from './api/calendar.js'

// Serves the Vercel function locally, so `npm run dev` is all you need.
function localApi() {
  const use = ({ middlewares }) => {
    middlewares.use('/api/calendar', async (req, res, next) => {
      try {
        const answer = await GET(new Request(new URL(req.originalUrl, 'http://localhost')))
        res.statusCode = answer.status
        answer.headers.forEach((value, name) => res.setHeader(name, value))
        res.end(await answer.text())
      } catch (error) {
        next(error)
      }
    })
  }
  return { name: 'local-api', configureServer: use, configurePreviewServer: use }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApi()],
})
