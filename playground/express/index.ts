import express from "express";

import { plugin } from "../../src/plugins/express/express.plugin.js";

const app = express();

app.get("/api/hello", (req, res) => {
  res.status(200).json({ hello: "you" });
});

app.use(plugin);

app.listen(3000, () => {
  console.log("http://localhost:3000");
});
