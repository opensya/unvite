import { ViteServer } from "../../src/vite/vite.server.js";

const vite = new ViteServer();

await vite.build();
