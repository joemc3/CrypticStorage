/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  /** 'true' shows the test-copy strip on every screen. Off by default. */
  readonly VITE_TEST_NOTICE?: string;
  /** Where a test deployment's mail can be read; the strip links to it. */
  readonly VITE_TEST_MAIL_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
