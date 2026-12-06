import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 서버·DB 없이 정적 파일(out/)로 배포한다.
  output: "export",
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
