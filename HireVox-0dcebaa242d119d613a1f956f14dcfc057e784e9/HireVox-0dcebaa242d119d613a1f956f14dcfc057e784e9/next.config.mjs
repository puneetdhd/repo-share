/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["lh3.googleusercontent.com"],
  },
  webpack: (config, { isServer }) => {
    // Browser-specific configuration
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false, // Prevents fs module from being bundled
        crypto: false,
        stream: false,
        encoding: false,
        path: false,
        zlib: false,
      };
    }
    return config;
  },
};

export default nextConfig;
