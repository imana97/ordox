import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
    // Required for Parse SDK
    'process.env': {},
  },
  resolve: {
    alias: {
      'react-native': 'react-native-web',
      // Polyfill events for Parse SDK LiveQuery
      'events': 'events',
    },
    extensions: ['.web.js', '.web.ts', '.web.tsx', '.js', '.ts', '.tsx', '.json'],
  },
  optimizeDeps: {
    include: ['react-native-web', 'react-native-paper', 'events'],
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
      resolveExtensions: ['.web.js', '.web.ts', '.web.tsx', '.js', '.ts', '.tsx', '.json'],
    },
  },
})
