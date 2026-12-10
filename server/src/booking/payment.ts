import type { PaymentMethod, SimulatedPaymentOutcome } from "./types.js";

export interface PaymentRequest {
  attemptId: string;
  amount: number;
  currency: "PHP";
  method: PaymentMethod;
  description: string;
  outcome: SimulatedPaymentOutcome;
}

export interface PaymentResult {
  state: "SUCCEEDED" | "FAILED" | "CANCELLED";
  reference: string;
  processedAt: string;
}

function reference(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

const SIMULATED_LATENCY_MS = 850;

export async function processSimulatedPayment(
  request: PaymentRequest,
): Promise<PaymentResult> {
  await new Promise((resolve) => setTimeout(resolve, SIMULATED_LATENCY_MS));
  if (request.outcome === "failure") {
    return {
      state: "FAILED",
      reference: reference("SIM-FAIL"),
      processedAt: new Date().toISOString(),
    };
  }
  if (request.outcome === "cancelled") {
    return {
      state: "CANCELLED",
      reference: reference("SIM-CANCEL"),
      processedAt: new Date().toISOString(),
    };
  }
  return {
    state: "SUCCEEDED",
    reference: reference("SIM-PAY"),
    processedAt: new Date().toISOString(),
  };
}
