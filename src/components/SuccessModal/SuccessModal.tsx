import React from "react"
import { useTranslation } from "react-i18next"

import { MainModal } from "@tappler/shared/src/components"
import { Button, a, px } from "@tappler/shared/src/ds"

import BigCheckIcon from "assets/icons/check-mark-big.svg"
import styles from "./styles"

interface Props {
  isVisible: boolean
  onClose: () => void
  /** The card has finished closing: a screen leaves from here, not from onClose. */
  onModalHide?: () => void
  title?: string
  descr?: string
}

const SuccessModal: React.FC<Props> = ({
  isVisible,
  onClose,
  onModalHide,
  title,
  descr,
}) => {
  const { t } = useTranslation()

  return (
    <MainModal
      isVisible={isVisible}
      onClose={onClose}
      onModalHide={onModalHide}
      Icon={<BigCheckIcon />}
      title={title}
      descr={descr}
      titleType={{ size: 20, leading: "tight" }}
      descrType={{ size: 13, weight: "medium", leading: px(27) }}
      modalStyle={styles.frame}
      cardStyle={styles.card}
      titleStyle={styles.text}
      descrStyle={styles.text2}
      childrenBottom={
        <Button
          size={px(41)}
          label="sm"
          style={[styles.button, a.w_full]}
          title={t("OK")}
          onPress={onClose}
        />
      }
    />
  )
}

export default SuccessModal
