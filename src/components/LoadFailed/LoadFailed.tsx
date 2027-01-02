import React from "react"
import { useTranslation } from "react-i18next"

import { DmView } from "@tappler/shared/src/components/UI"
import { LoadingDots, Text, a } from "@tappler/shared/src/ds"

interface Props {
  title: string
  descr?: string
  isTrying?: boolean
  onTryAgain: () => void
}

const LoadFailed: React.FC<Props> = ({
  title,
  descr,
  isTrying,
  onTryAgain,
}) => {
  const { t } = useTranslation()

  return (
    <DmView style={[a.flex_1, a.items_center, a.justify_center, a.px_24]}>
      <Text size={14} weight="medium" color="secondary" align="center">
        {title}
      </Text>
      {!!descr && (
        <Text
          size={13}
          leading="normal"
          color="secondary"
          align="center"
          style={a.mt_6}
        >
          {descr}
        </Text>
      )}
      {isTrying ? (
        <DmView
          accessible
          accessibilityRole="progressbar"
          style={[a.mt_10, a.py_6]}
        >
          <LoadingDots color="brand" />
        </DmView>
      ) : (
        <DmView
          onPress={onTryAgain}
          accessibilityRole="button"
          style={[a.mt_10, a.px_12, a.py_6]}
        >
          <Text size={14} weight="semibold" color="brand" align="center">
            {t("try_again")}
          </Text>
        </DmView>
      )}
    </DmView>
  )
}

export default LoadFailed
