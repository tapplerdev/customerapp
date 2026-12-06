import React, { useEffect, useState } from "react"

// Components
import ErrorModal from "components/ErrorModal"

// Hooks & Redux
import { useTranslation } from "react-i18next"

// Helpers & Types
import { customerSuspendedEventBus } from "events/customerSuspendedEventBus"
import { isArLang } from "@tappler/shared/src/helpers/helpers"
import { suspendedDay, type CustomerSuspension } from "utils/customerSuspended"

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
    customerSuspendedEventBus.on("customer:suspended", setSuspension)
    return () => {
      customerSuspendedEventBus.off("customer:suspended", setSuspension)
    }
  }, [])

  // Render Methods
  return (
    <ErrorModal
      isVisible={!!suspension}
      onClose={() => setSuspension(null)}
      descr={
        until
          ? t("account_suspended_until", {
              date: suspendedDay(until, isArLang(i18n)),
            })
          : t("account_suspended_indefinite")
      }
    />
  )
}

export default CustomerSuspendedModal
