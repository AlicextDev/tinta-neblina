/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Os cabeçalhos de /* em public/_headers (os mesmos que o Cloudflare Pages manda).
 * O `vite preview` também os manda, para os testes de ponta a ponta rodarem com a CSP.
 */
function cabecalhosDoSite() {
  const cabecalhos: Record<string, string> = {}
  let bloco = ''
  for (const linha of readFileSync('public/_headers', 'utf8').split(/\r?\n/)) {
    if (!linha.trim() || linha.trimStart().startsWith('#')) continue
    if (!/^\s/.test(linha)) bloco = linha.trim()
    else if (bloco === '/*') {
      const i = linha.indexOf(':')
      cabecalhos[linha.slice(0, i).trim()] = linha.slice(i + 1).trim()
    }
  }
  return cabecalhos
}

export default defineConfig({
  plugins: [react()],
  preview: { headers: cabecalhosDoSite() },
  build: {
    // O maior arquivo é o PixiJS da neblina (~680 kB), que só carrega depois que a mesa aparece.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        // As bibliotecas mudam pouco: num arquivo próprio, ficam no cache entre uma versão do jogo e outra.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'bibliotecas', test: /node_modules[\\/](zod|zustand)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
  },
})
