import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages では https://<user>.github.io/mandala-chart/ で配信される
  base: '/mandala-chart/',
  plugins: [react()],
})
