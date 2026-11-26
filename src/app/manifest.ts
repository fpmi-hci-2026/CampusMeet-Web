import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CampusMeet — афиша ФПМИ БГУ",
    short_name: "CampusMeet",
    description: "Мероприятия ФПМИ: регистрация, QR-билеты и личная программа",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0d0d0d",
    lang: "ru",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
