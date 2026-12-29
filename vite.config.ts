import { defineConfig } from 'vite'
export default defineConfig({
  optimizeDeps: {
    include: [
      'three/examples/jsm/utils/BufferGeometryUtils.js',
      'three/examples/jsm/loaders/GLTFLoader.js',
      '@dimforge/rapier3d-compat',
      '@react-three/drei',
      '@react-three/fiber',
    ],
  },
  resolve: { preserveSymlinks: true },
})
