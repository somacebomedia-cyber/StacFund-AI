import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        hmr: false,
      },
      plugins: [
        react()
      ],
      build: {
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (id.includes('/services/geminiError') || id.includes('/services/geminiClient')) {
                return 'ai-client';
              }
            },
          },
        },
      },
      define: {
        'process.env.API_KEY': JSON.stringify('proxy'),
        'process.env.GEMINI_API_KEY': JSON.stringify('proxy')
      },
      optimizeDeps: {
        include: [
          'react',
          'react-dom',
          'lucide-react',
          'react-paystack',
          'recharts',
          'canvas-confetti',
          'motion/react',
          'gsap',
          'firebase/app',
          'firebase/auth',
          'firebase/firestore',
        ],
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
