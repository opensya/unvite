import { renderToString } from "vue/server-renderer";

import { createApp } from "./app.js";
import type { SSRHandler } from "../../../src/vite/vite.types.js";

export const render: SSRHandler = async ({ request, template }) => {
  const app = createApp();

  const html = await renderToString(app);

  const document = template.replace("<!--app-html-->", () => html);

  return new Response(document, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
};
