import Stripe from "stripe";

export type StripeClientFactory = (secretKey: string) => Stripe;

let _testFactory: StripeClientFactory | null = null;

/**
 * Registers a Stripe client factory exclusively for automated tests.
 */
export function setStripeClientFactoryForTests(
  factory: StripeClientFactory | null
): void {
  if (
    process.env.NODE_ENV !== "test" &&
    process.env.HERO_DIRECT_TEST_MODE !== "1"
  ) {
    throw new Error("Stripe test factory is restricted to test environments.");
  }
  _testFactory = factory;
}

export function getStripeClient(secretKey: string): Stripe {
  if (_testFactory) {
    return _testFactory(secretKey);
  }
  return new Stripe(secretKey);
}
