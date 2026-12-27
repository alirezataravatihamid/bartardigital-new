import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "برتر دیجیتال", short_name: "BartarDigital", description: "فروشگاه موبایل و کالای دیجیتال", start_url: "/", display: "standalone", background_color: "#f7f9fc", theme_color: "#467ebe", lang: "fa", dir: "rtl", icons: [
            {
                src: "/icon.svg", sizes: "any", type: "image/svg+xml"
            }
        ]
    };
}
