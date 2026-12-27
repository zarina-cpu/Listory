import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  buckets: {
    images: {}, // private: files are served through short-lived signed links
  },
});
