import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{
            name: (moduleId) => {
              const packagePath = moduleId.split(/node_modules[\\/]/).pop();
              if (!packagePath || packagePath === moduleId) return null;

              const [scopeOrName, scopedName] = packagePath.split(/[\\/]/);
              const packageName = scopeOrName.startsWith('@')
                ? `${scopeOrName}-${scopedName}`
                : scopeOrName;

              return `vendor-${packageName.replace('@', '')}`;
            },
            test: /node_modules[\\/]/,
            minSize: 1,
          }],
        },
      },
    },
  },
})
