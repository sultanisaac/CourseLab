import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CourseLab Jakarta",
    short_name: "CourseLab",
    description:
      "Bimbingan belajar akademik & kursus 7 bahasa asing di Jakarta dengan portal progres siswa.",
    start_url: "/id",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#003A84",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
