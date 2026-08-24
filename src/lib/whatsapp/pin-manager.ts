// Minimal stateless PIN manager using globalThis
// so it persists across Next.js API route hot reloads in development
// and works perfectly in a single Node.js process in production.

const globalAny = globalThis as any;

if (!globalAny.WAPendingPins) {
  globalAny.WAPendingPins = new Map<string, number>(); // PIN -> expiry timestamp
}

if (!globalAny.WAAwaitingName) {
  globalAny.WAAwaitingName = new Map<string, string>(); // remoteJid -> default label
}

export const WAPinManager = {
  generatePin: (): string => {
    // Generate a random 4 digit PIN
    const pin = `PIN-${Math.floor(1000 + Math.random() * 9000)}`;
    // Expires in 10 minutes
    globalAny.WAPendingPins.set(pin, Date.now() + 10 * 60 * 1000);
    return pin;
  },

  isValidPin: (pin: string): boolean => {
    const expiry = globalAny.WAPendingPins.get(pin);
    if (!expiry) return false;
    if (Date.now() > expiry) {
      globalAny.WAPendingPins.delete(pin);
      return false;
    }
    return true;
  },

  consumePin: (pin: string) => {
    globalAny.WAPendingPins.delete(pin);
  },

  setAwaitingName: (remoteJid: string, defaultLabel: string) => {
    globalAny.WAAwaitingName.set(remoteJid, defaultLabel);
  },

  isAwaitingName: (remoteJid: string): boolean => {
    return globalAny.WAAwaitingName.has(remoteJid);
  },

  consumeAwaitingName: (remoteJid: string) => {
    globalAny.WAAwaitingName.delete(remoteJid);
  }
};
