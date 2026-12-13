/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base url of research-tool-api. */
  readonly VITE_API_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/** `version` from package.json, injected by vite. */
declare const __APP_VERSION__: string
