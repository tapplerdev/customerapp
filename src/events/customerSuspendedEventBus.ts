import { TypedEventBus } from "@tappler/shared/src/events/TypedEventBus"
import type { CustomerSuspension } from "utils/customerSuspended"

// Fired by the API's base query when any request is answered with 403
// CUSTOMER_SUSPENDED. CustomerSuspendedModal, mounted once in App.tsx, draws
// the pop-up. A bus, not the persisted Redux auth slice: a pop-up must not
// survive an app restart (the same reason as messageBannerEventBus).
export type CustomerSuspendedEventMap = {
  "customer:suspended": CustomerSuspension
}

export const customerSuspendedEventBus =
  new TypedEventBus<CustomerSuspendedEventMap>()
