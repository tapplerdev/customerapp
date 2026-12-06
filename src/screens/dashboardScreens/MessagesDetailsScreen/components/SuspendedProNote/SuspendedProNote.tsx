import React from "react"

// Components
import { Text, a } from "@tappler/shared/src/ds"

// Hooks & Redux
import { useTranslation } from "react-i18next"

interface Props {
  name: string
}

/**
 * Above the composer while the pro's account is suspended: they can't answer
 * now, and the messages are kept for them. Never says why.
 */
const SuspendedProNote: React.FC<Props> = ({ name }) => {
  // Variables
  const { t } = useTranslation()

  // Render Methods
  return (
    <Text size={12} color="secondary" align="center" style={a.mb_8}>
      {t("pro_unavailable_note", { name })}
    </Text>
  )
}

export default SuspendedProNote
