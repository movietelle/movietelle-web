interface ReservationRef {
  code?: string;
  token?: string;
  confirmationToken?: string | null;
}

export function bookingId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().replaceAll("-", "").slice(0, 10)}`;
}

export function bookingReference(reservations: ReservationRef[]): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = `MTL-${Math.floor(10000 + Math.random() * 90000)}`;
    if (!reservations.some((item) => item.code === code)) {
      return code;
    }
  }
  return `MTL-${Date.now().toString().slice(-5)}`;
}

export function guestPortalToken(reservations: ReservationRef[]): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const token = `mv-${crypto.randomUUID().replaceAll("-", "").slice(0, 12)}`;
    if (!reservations.some((item) => item.token === token)) {
      return token;
    }
  }
  return `mv-${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
}

export function confirmationToken(reservations: ReservationRef[]): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const token = `cf-${crypto.randomUUID().replaceAll("-", "").slice(0, 24)}`;
    if (!reservations.some((item) => item.confirmationToken === token)) {
      return token;
    }
  }
  return `cf-${crypto.randomUUID().replaceAll("-", "").slice(0, 32)}`;
}
