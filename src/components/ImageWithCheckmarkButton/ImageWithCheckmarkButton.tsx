import React from "react"
import type { StyleProp, ViewStyle } from "react-native"
import { DmView } from "@tappler/shared/src/components/UI"
import LegacyText from "@tappler/shared/src/components/LegacyText"
import SvgUriContainer from "components/SvgUriContainer/SvgUriContainer"
import styles from "./styles"
import { a, type NoShorthands, color } from "@tappler/shared/src/ds"

interface ImageWithCheckmarkButtonProps {
  label: string
  imageUrl: string
  isSelected: boolean
  onPress: () => void
  /**
   * The answer, as a style. Like every twin it takes one key per side or
   * corner (see NoShorthands).
   */
  style?: StyleProp<ViewStyle & NoShorthands>
}

const ImageWithCheckmarkButton: React.FC<ImageWithCheckmarkButtonProps> = ({
  imageUrl,
  isSelected,
  onPress,
  style,
}) => {
  return (
    <DmView onPress={onPress} style={style}>
      <DmView
        style={[
          a.px_12,
          a.py_8,
          isSelected ? styles.boxWrapSelected : styles.boxWrapNotSelected,
          styles.borderBase,
          { borderColor: isSelected ? color.brand.primary : "#D9D9D9" },
        ]}
      >
        <DmView style={[a.flex_row, a.items_center, styles.gapRow]}>
          {/* LegacyText stays: the glyph needs a real fontWeight, which ds
              Text takes no style for. */}
          {isSelected && (
            <LegacyText style={styles.checkmarkText}>
              ✓
            </LegacyText>
          )}

          {imageUrl ? (
            <DmView style={styles.imageContainer}>
              <SvgUriContainer uri={imageUrl} width={100} />
            </DmView>
          ) : (
            <DmView style={styles.box} />
          )}
        </DmView>
      </DmView>
    </DmView>
  )
}

export default ImageWithCheckmarkButton
