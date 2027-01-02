import React from "react"
import { I18nManager } from "react-native"
import { DmView } from "@tappler/shared/src/components/UI"
import { useTranslation } from "react-i18next"
import { SafeAreaView } from "react-native-safe-area-context"

import ChevronRightIcon from "assets/icons/chevron-right.svg"
import { RootStackScreenProps } from "navigation/types"
import colors from "@tappler/shared/src/styles/colors"
import { Divider, Text, a } from "@tappler/shared/src/ds"
import { ScreenHeader } from "@tappler/shared/src/ds/ScreenHeader"
import styles from "./styles"

type Props = RootStackScreenProps<"AboutAppScreen">

const menuItems = [
  { key: "faq", labelKey: "frequent_asked_questions" },
  { key: "terms", labelKey: "terms_and_conditions" },
  { key: "privacy", labelKey: "privacy_policy" },
  { key: "feedback", labelKey: "feedback_and_suggestions" },
]

const AboutAppScreen: React.FC<Props> = () => {
  const { t } = useTranslation()

  return (
    <SafeAreaView edges={["top"]} style={[a.flex_1, styles.safeArea]}>
      <ScreenHeader title={t("about_app")} />

      {/* Menu Items */}
      <DmView style={a.mt_16}>
        {menuItems.map((item, index) => (
          <DmView key={item.key} onPress={() => {}}>
            <DmView
              style={[
                a.flex_row,
                a.items_center,
                a.justify_between,
                a.px_16,
                styles.row,
              ]}
            >
              <DmView style={a.flex_row}>
                <Text size={13} weight="medium" leading="tight">
                  {t(item.labelKey)}
                </Text>
              </DmView>
              <DmView
                style={
                  I18nManager.isRTL
                    ? { transform: [{ rotate: "180deg" }] }
                    : undefined
                }
              >
                <ChevronRightIcon
                  width={18}
                  height={18}
                  color={colors.grey20}
                />
              </DmView>
            </DmView>
            {index < menuItems.length - 1 && (
              <Divider color={colors.grey19} style={styles.separator} />
            )}
          </DmView>
        ))}
      </DmView>
    </SafeAreaView>
  )
}

export default AboutAppScreen
