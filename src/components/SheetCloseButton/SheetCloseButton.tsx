import React from "react"
import { useTranslation } from "react-i18next"

import { DmView } from "@tappler/shared/src/components/UI"
import CloseIcon from "@tappler/shared/src/assets/icons/close.svg"
import { a, color } from "@tappler/shared/src/ds"
import styles from "./styles"

interface Props {
  onClose: () => void
}

const SheetCloseButton: React.FC<Props> = ({ onClose }) => {
  const { t } = useTranslation()

  return (
    <DmView
      onPress={onClose}
      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      accessibilityRole="button"
      accessibilityLabel={t("close")}
      style={[styles.circle, a.items_center, a.justify_center]}
    >
      <CloseIcon width={15} height={15} color={color.brand.primary} />
    </DmView>
  )
}

export default SheetCloseButton
