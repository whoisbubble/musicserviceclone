import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  
  // Добавляем настройки для изображений
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'muzvizor.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'storage.yandexcloud.net',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;