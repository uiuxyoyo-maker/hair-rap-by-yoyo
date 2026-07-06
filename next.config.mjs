/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // Disables ESLint validation during production build steps
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
