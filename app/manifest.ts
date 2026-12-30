import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "VTTetas · Mesa virtual",
    short_name: "VTTetas",
    description: "Fichas, dados, mapas e compêndios de RPG.",
    lang: "pt-BR",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    theme_color: "#241b15",
    background_color: "#161312",
    icons: [192,512].map(n=>({src:"/vtt-"+n+".png",sizes:n+"x"+n,type:"image/png"})),
  };
}
