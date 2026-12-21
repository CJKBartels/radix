// Types for what Vite lets us import, like .css files.
/// <reference types="vite/client" />

// Tells TypeScript what importing a .vue file gives you: a Vue component.
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}
