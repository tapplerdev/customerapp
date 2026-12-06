import React from "react"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useTranslation } from "react-i18next"

import { DmView } from "@tappler/shared/src/components/UI"

import NativeActionSheet from "components/NativeActionSheet/NativeActionSheet"

import DetailsIcon from "assets/icons/details-icon.svg"
import TrashRedIcon from "assets/icons/trash-red.svg"
import BlockIcon from "assets/icons/block.svg"
import ComplaintIcon from "assets/icons/complaint.svg"
import { Text, a, color } from "@tappler/shared/src/ds"
import { jobMenuSheetStyles } from "./styles"

interface Props {
  isVisible: boolean
  onClose: () => void
  // Optional since the chat opens this menu too, and a direct message with no
  // job behind it has no request to show.
  onShowDetails?: () => void
  // Omitted when cancelling is no longer self-serve. The two flows disagree on
  // both the wording and the rule — a service request is cancellable while the
  // job is active, a food order only until the kitchen starts preparing — so
  // the caller supplies both rather than this guessing.
  cancelLabel?: string
  onCancel?: () => void
  // Chat only — the job screen is about a request, not about the person on the
  // other end of a conversation, so it passes neither. The caller names the
  // rows: Block or Unblock, and who.
  blockLabel?: string
  onBlock?: () => void
  reportLabel?: string
  onReport?: () => void
}

// The header ••• menu, shared by the regular-service and food-order bodies of
// JobDetailScreen. It lived inline in the regular branch, which returns after
// the food branch — so the food path could not reach it and grew a lookalike
// that drifted on icon and dot sizing. One component, no drift.
const JobMenuSheet: React.FC<Props> = ({
  isVisible,
  onClose,
  onShowDetails,
  cancelLabel,
  onCancel,
  blockLabel,
  onBlock,
  reportLabel,
  onReport,
}) => {
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  // Same row style the pro app's sheet uses. marginStart is logical, so the gap
  // lands after the icon in both directions; textAlign "left" is swapped to the
  // right by RN under force-RTL, matching DmText's base.
  const rtlRow = { marginStart: 12, textAlign: "left" } as const

  return (
    // The native sheet on both platforms (on iOS the screen behind recedes) —
    // the house wrapper, and what the pro app's equivalent menu uses.
    // No explicit height: the content is static, so the native self-measure is
    // reliable here (the attachment sheet passes one only because its
    // camera-roll strip settles after first layout).
    //
    // onClose fires on a native user-dismiss only, never on isVisible=false, so
    // the row handlers must close the sheet themselves — both callers already
    // do, then wait out the dismissal before presenting anything else.
    <NativeActionSheet isVisible={isVisible} onClose={onClose}>
      {/* Styled to match the pro app's block/complaint sheet exactly, so the ***
          menu reads the same in both: padding on the container rather than the
          rows, no grabber (swipe-down still dismisses — the pan is on the whole
          sheet), no divider between rows, and each icon in a fixed 24pt column
          so the labels line up whatever the glyph's intrinsic width. */}
      <DmView
        style={[
          jobMenuSheetStyles.box,
          a.px_24,
          a.pt_20,
          { paddingBottom: insets.bottom + 12 },
        ]}
      >
        {!!onShowDetails && (
          <DmView
            style={[a.flex_row, a.items_center, a.py_14]}
            onPress={onShowDetails}
          >
            <DmView style={[jobMenuSheetStyles.iconWrap, a.items_center]}>
              <DetailsIcon width={20} height={24} />
            </DmView>
            {/* marginStart, not ml-: logical, so it becomes a right-hand gap
                under force-RTL without pre-flipping. textAlign left for the
                same reason — RN swaps it in Arabic. */}
            <Text size={14} style={rtlRow}>
              {t("my_request_details")}
            </Text>
          </DmView>
        )}

        {!!onCancel && (
          <DmView
            style={[a.flex_row, a.items_center, a.py_14]}
            onPress={onCancel}
          >
            <DmView style={[jobMenuSheetStyles.iconWrap, a.items_center]}>
              <TrashRedIcon width={20} height={24} />
            </DmView>
            <Text size={14} style={rtlRow}>
              {cancelLabel}
            </Text>
          </DmView>
        )}

        {!!onBlock && (
          <DmView
            style={[a.flex_row, a.items_center, a.py_14]}
            onPress={onBlock}
          >
            <DmView style={[jobMenuSheetStyles.iconWrap, a.items_center]}>
              {/* block.svg draws in the fill it is given: red here, grey
                  on the chat's blocked card. */}
              <BlockIcon width={20} height={20} fill={color.brand.primary} />
            </DmView>
            <Text size={14} style={rtlRow}>
              {blockLabel}
            </Text>
          </DmView>
        )}

        {!!onReport && (
          <DmView
            style={[a.flex_row, a.items_center, a.py_14]}
            onPress={onReport}
          >
            <DmView style={[jobMenuSheetStyles.iconWrap, a.items_center]}>
              <ComplaintIcon width={18} height={20} />
            </DmView>
            <Text size={14} style={rtlRow}>
              {reportLabel}
            </Text>
          </DmView>
        )}
      </DmView>
    </NativeActionSheet>
  )
}

export default JobMenuSheet
