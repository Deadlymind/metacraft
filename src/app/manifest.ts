import { appManifest } from "@/kit/manifest";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default () =>
  appManifest("metacraft", {
    description: site.description,
    themeColor: "#551a8b",
    backgroundColor: "#f1f1f6",
    shortcuts: [
      { name: "Check a page", url: "/check/" },
      { name: "Many pages", url: "/pages/" },
    ],
  });
