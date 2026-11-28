import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.RIMBA_VALIDATE_BUILD === "1" ? ".next-validation" : ".next",
  // Tambahkan IP local dev jika perlu test dari device lain di jaringan yang sama
  // allowedDevOrigins: ["192.168.x.x"],
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
