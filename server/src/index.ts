import "./load-env.js";
import "./env.js";
import app from "./app.js";
import { closeNeonClients } from "./neon-services.js";

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void closeNeonClients().finally(() => process.exit(0));
  });
}

const port = Number(process.env.PORT ?? 3001);

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});