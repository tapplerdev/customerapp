import React from "react"
import { Platform } from "react-native"

import { DmView } from "@tappler/shared/src/components/UI"
import { BottomTabBarProps } from "@react-navigation/bottom-tabs"

import styles from "./styles"
import { TFunction } from "i18next"
import { Text, a, px, shadow, useLayout } from "@tappler/shared/src/ds"

const LABELS_END = 31

const TabBar = ({
  state,
  navigation,
  descriptors,
  insets,
  t,
}: BottomTabBarProps & { t: TFunction }): React.JSX.Element => {
  const { width, isLittlePhone } = useLayout()
  // Four tabs share the window less 48 of side room.
  const itemWidth = (width - 48) / 4
  return (
    // The bar's own background is what the shadow casts from.
    <DmView
      style={[
        styles.box,
        shadow.bar,
        {
          paddingBottom:
            Platform.OS === "android"
              ? Math.max(LABELS_END, insets.bottom)
              : LABELS_END,
        },
      ]}
    >
      <DmView style={styles.box2} />
      <DmView style={[a.flex_row, a.justify_between]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index
          const { options } = descriptors[route.key]
          return (
            <DmView
              onPress={() => {
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                })

                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name)
                }
              }}
              key={route.key}
              style={[a.items_center, a.justify_center, { width: itemWidth }]}
            >
              {!!options.tabBarIcon &&
                options.tabBarIcon({ focused, color: "", size: 24 })}
              <Text
                size={isLittlePhone ? 10 : 11}
                weight={focused ? "semibold" : "medium"}
                leading={isLittlePhone ? "normal" : px(18)}
                style={[a.mt_2, styles.text, focused && styles.textFocused]}
              >
                {t(route.name)}
              </Text>
            </DmView>
          )
        })}
      </DmView>
    </DmView>
  )
}

export default TabBar
