import { runMigrations } from "./migrate.js";
import { ensureCheckoutDemoReservation } from "../seed/ensure-checkout-demo.js";
import { seedDemoCheckInIfEmpty } from "../seed/run-demo-seed.js";

export async function prepareDatabase(): Promise<void> {
  await runMigrations();
  await seedDemoCheckInIfEmpty();
  await ensureCheckoutDemoReservation();
}
