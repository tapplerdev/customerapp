import React, { useEffect, useState } from "react"
import { Keyboard } from "react-native"

// Components
import ErrorModal from "components/ErrorModal"

// Hooks & Redux
import { useTranslation } from "react-i18next"

// Helpers & Types
import { customerSuspendedEventBus } from "events/customerSuspendedEventBus"
import { isArLang } from "@tappler/shared/src/helpers/helpers"
import { formatDay } from "helpers/digits"
import { type CustomerSuspension } from "utils/customerSuspended"

/**
 * The one pop-up for a suspended customer's refused request, whichever screen
 * sent it. It sits beside the navigator, so the screen underneath keeps
 * everything the customer had typed.
 */
const CustomerSuspendedModal: React.FC = () => {
  // State
  const [suspension, setSuspension] = useState<CustomerSuspension | null>(null)

  // Variables
  const { t, i18n } = useTranslation()
  const until = suspension?.suspendedUntil

  // Hooks
  useEffect(() => {
    // The keyboard goes down first, as for the chat's other refusals: the
    // card is centred with no keyboard avoidance, so the keyboard would
    // cover its OK. What was typed stays where it was.
    const show = (next: CustomerSuspension) => {
      Keyboard.dismiss()
      setSuspension(next)
    }
    customerSuspendedEventBus.on("customer:suspended", show)
    return () => {
      customerSuspendedEventBus.off("customer:suspended", show)
    }
  }, [])

  // Render Methods
  return (
    <ErrorModal
      isVisible={!!suspension}
      onClose={() => setSuspension(null)}
      title={t("account_suspended_title")}
      descr={
        until
          ? t("account_suspended_until", {
              date: formatDay(new Date(until), isArLang(i18n)),
            })
          : t("account_suspended_indefinite")
      }
    />
  )
}

export default CustomerSuspendedModal
