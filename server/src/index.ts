import "./load-env.js";
import "./env.js";
import { validateDeploymentAuth } from "./admin-auth-config.js";
import app from "./app.js";
import { prepareDatabase } from "./db/prepare.js";
import { closeNeonClients } from "./neon-services.js";

validateDeploymentAuth();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void closeNeonClients().finally(() => process.exit(0));
  });
}

const port = Number(process.env.PORT ?? 3001);

await prepareDatabase();

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
