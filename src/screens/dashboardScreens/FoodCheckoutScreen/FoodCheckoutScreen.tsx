import React, { useEffect, useMemo, useRef, useState } from "react"

// Components
import { DmChecbox, DmView } from "@tappler/shared/src/components/UI"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { useKeyboardInset } from "@tappler/shared/src/hooks/useKeyboardInset"
import { TextInput } from "react-native"
import CalendarTimeSheet from "components/CalendarTimeSheet/CalendarTimeSheet"
import AddressSelectionModal from "components/AddressSelectionModal"

// Hooks & Redux
import { useTranslation } from "react-i18next"
import { useDispatch } from "react-redux"
import { useTypedSelector } from "store"
import {
  computeOrderTotals,
  emptyDraft,
  formatMoney,
  selectDraft,
  setBrowsingAddress,
  setOrderNotes,
} from "store/cart/slice"
import {
  useCheckDeliveryQuery,
  useGetProMenuQuery,
  useGetProProfileQuery,
  useGetServiceByIdQuery,
} from "services/api"
import { addressEventBus } from "@tappler/shared/src/events/AddressBus"

// Helpers & Types
import { PickedAddressInfo, RootStackScreenProps } from "navigation/types"
import { CreateJobRequest } from "types/job"
import { buildFoodOrderItems } from "utils/foodCartRepair"

// Styles & Assets
import styles from "./styles"
import colors from "@tappler/shared/src/styles/colors"
import ChevronLeftIcon from "assets/icons/chevron-left.svg"
import { HIT_SLOP_DEFAULT } from "@tappler/shared/src/styles/helpersStyles"
import { AppScrollView } from "components/scroll"
import { Divider, Text, Button, a, px } from "@tappler/shared/src/ds"

type Props = RootStackScreenProps<"FoodCheckoutScreen">

// Checkout: delivery address (with out-of-zone guard), delivery time
// (now / scheduled via CalendarTimeSheet), payment on delivery, and the
// Gathers and validates, then hands a built payload to Review, which owns
// the actual submit.
const FoodCheckoutScreen: React.FC<Props> = ({ route, navigation }) => {
  const { proId } = route.params
  const { t, i18n } = useTranslation()
  const isAr = i18n.language === "ar"
  const insets = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()
  const dispatch = useDispatch()

  // Checkout always submits the draft for the pro it was entered from.
  const cartState = useTypedSelector((state) => state.cart)
  const cart = selectDraft(cartState, proId, Date.now()) ?? emptyDraft(proId)
  // One address for the whole food flow — see CartState.address. Read it here
  // rather than off the draft so a change made on the listing (or in the sheet
  // below) is reflected the moment this screen renders again.
  const orderAddress = cartState.address
  const { isAuth } = useTypedSelector((state) => state.auth)

  const { data: pro } = useGetProProfileQuery(
    { proId: cart.proId, serviceCategoryId: cart.serviceCategoryId },
    { skip: !cart.serviceCategoryId }
  )

  const { data: menu } = useGetProMenuQuery(
    { proId: cart.proId, serviceCategoryId: cart.serviceCategoryId },
    { skip: !cart.serviceCategoryId }
  )

  const [deliverNow, setDeliverNow] = useState(true)
  const [isCalendarVisible, setCalendarVisible] = useState(false)
  const [scheduledDate, setScheduledDate] = useState<string | null>(null)
  const [scheduledSlot, setScheduledSlot] = useState<{
    start: string
    end: string
  } | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "creditCard">(
    "cash"
  )
  const [isAddressModalVisible, setAddressModalVisible] = useState(false)

  // Address changed from MySavedAddresses/PickAddress → adopt it for the
  // order. The bus is app-wide: only an address this screen asked for (its
  // key) is taken, once the picker has closed and this screen is focused.
  useEffect(() => {
    const handler = ({ openerKey, ...address }: PickedAddressInfo) => {
      if (openerKey !== route.key) return
      setTimeout(() => {
        if (!navigation.isFocused()) return
        dispatch(setBrowsingAddress(address))
      }, 600)
    }
    addressEventBus.on("address:pick", handler)
    addressEventBus.on("address:select", handler)
    return () => {
      addressEventBus.off("address:pick", handler)
      addressEventBus.off("address:select", handler)
    }
  }, [navigation, dispatch, route.key])

  // Fulfillment mode. The listing seeds a hint (cart.fulfillmentMode); the
  // checkout is the source of truth, limited to what the pro actually offers.
  const availableModes = useMemo<("delivery" | "pickup")[]>(() => {
    const modes: ("delivery" | "pickup")[] = []
    if (menu?.isDeliveryEnabled) modes.push("delivery")
    if (menu?.isPickupEnabled) modes.push("pickup")
    return modes.length ? modes : ["delivery"]
  }, [menu?.isDeliveryEnabled, menu?.isPickupEnabled])

  const [selectedMode, setSelectedMode] = useState<"delivery" | "pickup">(
    cart.fulfillmentMode
  )

  // Driven by what THIS pro accepts (pro_payment_methods), not a hardcoded
  // pair. A cook who only takes cash never sees a card option, and the label
  // follows fulfillment so it never promises "on delivery" for a pickup.
  const paymentOptions = useMemo(() => {
    const accepted = pro?.paymentMethods ?? []
    const isPickup = selectedMode === "pickup"

    const options: { key: "cash" | "creditCard"; label: string }[] = []

    // Cash also stands in for a pro whose methods are all admin-added ones
    // (none of them is a way to pay here), like a pro with no methods at all.
    if (accepted.includes("cash") || !accepted.includes("credit card")) {
      options.push({
        key: "cash",
        label: isPickup ? t("cash_on_pickup") : t("cash_on_delivery"),
      })
    }

    if (accepted.includes("credit card")) {
      options.push({
        key: "creditCard",
        label: isPickup ? t("card_on_pickup") : t("card_on_delivery"),
      })
    }

    return options
  }, [pro?.paymentMethods, selectedMode, t])

  // City + governorate only — never streetAddress or unitNumber.
  const pickupArea = useMemo(() => {
    const address = pro?.address?.address
    return [address?.city, address?.governorate].filter(Boolean).join(", ")
  }, [pro?.address?.address])

  // A method the pro does not accept must never stay selected — switching
  // fulfillment or a late profile load can strand the old choice.
  useEffect(() => {
    if (!paymentOptions.some((option) => option.key === paymentMethod)) {
      setPaymentMethod(paymentOptions[0]?.key ?? "cash")
    }
  }, [paymentOptions, paymentMethod])

  // Once the menu loads, snap to a mode the pro actually offers.
  useEffect(() => {
    if (!availableModes.includes(selectedMode))
      setSelectedMode(availableModes[0])
  }, [availableModes, selectedMode])

  // What date types this category actually accepts. @JobDateTypeCorrect
  // rejects the order outright if we send one the category has not been
  // configured for — and an "urgent" category (which is simply one with no
  // dateTypes) must be sent NO dateType at all. Offering a choice the server
  // will refuse is how "dateType is not correct" reached the customer.
  const { data: service } = useGetServiceByIdQuery(cart.serviceId, {
    skip: !cart.serviceId,
  })
  const category = service?.categories?.find(
    (item) => item.id === cart.serviceCategoryId
  )
  // Fail SAFE while the service is still loading: assume urgent (send no
  // dateType) rather than guessing a type the category may not accept.
  const allowedDateTypes = category?.dateTypes ?? []
  const isUrgentCategory = category ? !allowedDateTypes.length : true
  const canScheduleLater = allowedDateTypes.includes("date")

  // The slowest item in the basket sets the pace. Named, not just counted —
  // the customer's real choice is to remove that item, and they cannot make it
  // if we only say "something here needs notice".
  const slowestLine = useMemo(
    () =>
      cart.items.reduce<(typeof cart.items)[number] | null>(
        (worst, line) =>
          (line.leadTimeHours ?? 0) > (worst?.leadTimeHours ?? 0)
            ? line
            : worst,
        null
      ),
    [cart.items]
  )
  const leadTimeHours = slowestLine?.leadTimeHours ?? 0
  const earliestAt = useMemo(
    () =>
      leadTimeHours ? new Date(Date.now() + leadTimeHours * 3600_000) : null,
    [leadTimeHours]
  )

  // Steer to scheduling when the basket needs notice — but only until the
  // customer touches the control themselves. "Deliver now" stays selectable
  // on purpose: the pro's accept/decline is the real gate, and a cook with
  // some already made should be free to say yes.
  const hasChosenTiming = useRef(false)
  useEffect(() => {
    if (!hasChosenTiming.current && leadTimeHours > 0 && canScheduleLater) {
      setDeliverNow(false)
    }
  }, [leadTimeHours, canScheduleLater])

  // A category that cannot schedule must never be left on "Schedule for
  // later" — the option can disappear when the service data arrives.
  useEffect(() => {
    if (!canScheduleLater && !deliverNow) {
      setDeliverNow(true)
      setScheduledDate(null)
      setScheduledSlot(null)
    }
  }, [canScheduleLater, deliverNow])

  // Pickup orders carry no delivery fee — the customer travels.
  const isPickup = selectedMode === "pickup"

  const { subtotal, deliveryFee, orderDiscount, total } = useMemo(
    () => computeOrderTotals(cart.items, menu, isPickup),
    [cart.items, menu, isPickup]
  )

  // Reachability is decided by the backend (the same ST_Distance checks
  // createJob enforces), not client-side math. Fail-open: only block on a
  // definitive false — while fetching or on error we don't block, since
  // createJob is the final authority.
  //
  // Runs for BOTH modes. Pickup used to skip it, but a pro can cap how far a
  // customer may travel from (pickupRadius) and ProsServeJobLocation enforces
  // that, so skipping only moved the rejection to a raw 400 at Submit.
  const addressCoords = orderAddress?.coords

  const { data: deliveryCheck } = useCheckDeliveryQuery(
    {
      proId: cart.proId ?? 0,
      serviceCategoryId: cart.serviceCategoryId ?? 0,
      latitude: addressCoords?.lat ?? 0,
      longitude: addressCoords?.lon ?? 0,
    },
    { skip: !cart.proId || !cart.serviceCategoryId || !addressCoords }
  )

  const outOfDeliveryZone = deliveryCheck?.deliverable === false
  const outOfPickupRange = deliveryCheck?.pickupReachable === false
  const outOfZone = isPickup ? outOfPickupRange : outOfDeliveryZone

  // Switching mode is only an escape route if the pro offers it AND the
  // address actually reaches it — otherwise we'd bounce the customer between
  // two dead ends.
  const canSwitchToPickup =
    availableModes.includes("pickup") && !outOfPickupRange
  const canSwitchToDelivery =
    availableModes.includes("delivery") && !outOfDeliveryZone
  const alternativeMode = isPickup
    ? canSwitchToDelivery
      ? ("delivery" as const)
      : null
    : canSwitchToPickup
      ? ("pickup" as const)
      : null

  const canSubmit =
    cart.items.length > 0 &&
    !!addressCoords &&
    !outOfZone &&
    (deliverNow || !!scheduledDate)

  // Walk back to the listing carrying the address that just failed, so the
  // results are the places that DO serve it. Emit first, pop second: the
  // listing is mounted below and its bus handler waits 600ms then checks
  // focus, so it is focused by the time it fires (same order as the
  // question-mismatch flow in ServiceRequestDetailsScreen).
  const handleFindOtherPros = () => {
    if (!orderAddress) return
    // The bus is what actually re-queries: the listing seeds its address from
    // route params only on mount, so params alone would not refresh a screen
    // that is already mounted underneath us. Addressed by route key to the
    // listing popTo returns to, the nearest one below (no other screen takes it).
    const listing = [...navigation.getState().routes]
      .reverse()
      .find((r) => r.name === "ProsListingScreen")
    const toListing: PickedAddressInfo = {
      ...orderAddress,
      openerKey: listing?.key,
    }
    addressEventBus.emit("address:select", toListing)
    navigation.popTo("ProsListingScreen", {
      categoryId: cart.serviceCategoryId,
      categoryName: cart.categoryName,
      serviceId: cart.serviceId,
      address: orderAddress,
    })
  }

  const handleConfirmSchedule = (
    date: string,
    timeSlot?: { start: string; end: string }
  ) => {
    setCalendarVisible(false)
    setScheduledDate(date)
    setScheduledSlot(timeSlot ?? null)
    setDeliverNow(false)
  }

  // Today's line only. The full week lives on the pro profile; at checkout the
  // customer is deciding about NOW, and context beats a table. Shown, never
  // enforced — a kitchen that is technically closed can still say yes.
  const todayHours = useMemo(() => {
    if (pro?.hoursAlwaysOpen) return t("open_24_7")
    const day = new Date().toLocaleDateString("en-US", { weekday: "long" })
    const row = pro?.hours?.find(
      (hour) => hour.dayOfWeek?.toLowerCase() === day.toLowerCase()
    )
    if (!row?.openingTime || !row?.closingTime) return null
    if (row.openingTime === row.closingTime) return null
    return `${row.openingTime} - ${row.closingTime}`
  }, [pro?.hours, pro?.hoursAlwaysOpen, t])

  // Day + hour is enough here; the exact window is chosen in the calendar.
  const earliestLabel = earliestAt
    ? earliestAt.toLocaleString(isAr ? "ar-EG" : "en-GB", {
        weekday: "long",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : ""

  // "2026-07-28 · 15:00 - 18:00" is a database row, not something you tell a
  // person. Near dates get named, everything else gets a short date, and the
  // window collapses to one am/pm when both ends share it — the same shape the
  // calendar's own slot labels use.
  const scheduleLabel = useMemo(() => {
    if (!scheduledDate) return t("choose_date_time")

    const [year, month, day] = scheduledDate.split("-").map(Number)
    const when = new Date(year, month - 1, day)
    const midnight = new Date()
    midnight.setHours(0, 0, 0, 0)
    const daysOut = Math.round(
      (when.getTime() - midnight.getTime()) / 86_400_000
    )

    const dayLabel =
      daysOut === 0
        ? t("today")
        : daysOut === 1
          ? t("tomorrow")
          : when.toLocaleDateString(isAr ? "ar-EG" : "en-GB", {
              weekday: "short",
              day: "numeric",
              month: "short",
            })

    if (!scheduledSlot) return dayLabel

    const clock = (value: string) => {
      const [hour, minute] = value.split(":").map(Number)
      return {
        text: `${hour % 12 || 12}${
          minute ? `:${String(minute).padStart(2, "0")}` : ""
        }`,
        suffix: hour >= 12 ? t("pm") : t("am"),
      }
    }

    const from = clock(scheduledSlot.start)
    // 00:00 ends the last slot: that is MIDNIGHT (12 AM), not noon. Calling it
    // PM rendered "9 - 12 PM", which reads backwards. It also never collapses
    // with the start, or a 6am-midnight span would print "6 - 12 AM".
    const endsAtMidnight = scheduledSlot.end.startsWith("00:")
    const to = endsAtMidnight
      ? { text: "12", suffix: t("am") }
      : clock(scheduledSlot.end)

    const window =
      !endsAtMidnight && from.suffix === to.suffix
        ? `${from.text} - ${to.text} ${to.suffix}`
        : `${from.text} ${from.suffix} - ${to.text} ${to.suffix}`

    return `${dayLabel} · ${window}`
  }, [scheduledDate, scheduledSlot, isAr, t])

  const handleReviewOrder = () => {
    if (
      !canSubmit ||
      !cart.proId ||
      !cart.serviceCategoryId ||
      !orderAddress ||
      !addressCoords
    )
      return
    if (!isAuth) {
      navigation.navigate("AuthGateScreen")
      return
    }

    const payload: CreateJobRequest = {
      serviceCategoryId: cart.serviceCategoryId,
      address: {
        city: orderAddress.city || "",
        governorate: orderAddress.governorate || "",
        streetAddress: orderAddress.address,
        location: {
          lat: addressCoords.lat,
          lng: addressCoords.lon,
        },
      },
      prosIds: [cart.proId],
      questionsAnswers: [],
      placeOfService: selectedMode,
      // Urgent categories take no dateType; @JobDatesCorrect then also
      // requires dates/timeSlots to be absent, which they are.
      ...(isUrgentCategory ? {} : { dateType: deliverNow ? "asap" : "date" }),
      ...(!deliverNow && scheduledDate && { dates: [{ date: scheduledDate }] }),
      ...(!deliverNow &&
        scheduledSlot && {
          timeSlots: [{ start: scheduledSlot.start, end: scheduledSlot.end }],
        }),
      ...(cart.orderNotes && { orderNotes: cart.orderNotes }),
      // Only the fields the backend validates; Review rebuilds this list
      // from the basket on submit, with the same helper.
      foodOrderItems: buildFoodOrderItems(cart.items),
      paymentMethod,
    }

    navigation.navigate("FoodOrderReviewScreen", {
      proId,
      payload,
      isPickup,
      whereLabel: t(isPickup ? "pickup_from" : "deliver_to"),
      // A blank street line must not leave the confirmation screen telling
      // someone to choose an address they already chose — fall back to the
      // area we already hold and send in the payload.
      whereValue: isPickup
        ? pickupArea
        : orderAddress?.address ||
          [orderAddress?.city, orderAddress?.governorate]
            .filter(Boolean)
            .join(", "),
      whenValue: deliverNow
        ? t(isPickup ? "pick_up_now" : "deliver_now")
        : scheduleLabel,
      paymentLabel:
        paymentOptions.find((option) => option.key === paymentMethod)?.label ??
        "",
      // Pickup anchors on the pro's own address, delivery on the customer's.
      // The two come from different sources and disagree on the longitude key:
      // the server sends lng, the address picker stores lon.
      mapCoords: isPickup
        ? pro?.address?.address?.location
          ? {
              lat: pro.address.address.location.lat,
              lon: pro.address.address.location.lng,
            }
          : null
        : (addressCoords ?? null),
    })
  }

  const sectionTitle = (label: string) => (
    <Text size={15} weight="bold" leading="tight" style={a.mb_10}>
      {label}
    </Text>
  )

  const totalsRow = (label: string, value: string, bold?: boolean) => (
    <DmView style={[a.flex_row, a.items_center, a.justify_between, a.mt_8]}>
      <Text
        size={bold ? 15 : 13}
        weight={bold ? "bold" : "regular"}
        leading={bold ? "tight" : px(17)}
        color={bold ? "primary" : "secondary"}
      >
        {label}
      </Text>
      <Text
        size={bold ? 15 : 13}
        weight={bold ? "bold" : "medium"}
        leading={bold ? "tight" : px(17)}
      >
        {value}
      </Text>
    </DmView>
  )

  // Out of range used to be a dead end: a red banner and a disabled button,
  // with undoing the address as the only way forward. The cart is the
  // expensive thing the customer built, so both exits here keep it — drafts
  // are per-pro and persisted, so even walking back to the listing is
  // recoverable.
  const zoneBanner = () => (
    <DmView style={[a.mt_10, a.px_10, a.py_8, styles.container]}>
      <Text size={12} weight="semibold" color="brand">
        {t(isPickup ? "outside_pickup_range" : "outside_delivery_zone")}
      </Text>
      <Text size={11} color="brand" style={a.mt_2}>
        {t(
          isPickup
            ? "outside_pickup_range_descr"
            : "outside_delivery_zone_descr"
        )}
      </Text>

      <DmView style={[a.flex_row, a.items_center, a.mt_8]}>
        {/* Cheapest possible escape: the same cart, the other mode. Only
            offered when that mode is actually reachable. */}
        {!!alternativeMode && (
          <DmView
            style={[a.px_12, styles.textWrap]}
            hitSlop={HIT_SLOP_DEFAULT}
            onPress={() => setSelectedMode(alternativeMode)}
          >
            <Text size={11} weight="semibold" color="inverse">
              {t(
                alternativeMode === "pickup"
                  ? "switch_to_pickup"
                  : "switch_to_delivery"
              )}
            </Text>
          </DmView>
        )}

        <DmView
          style={[
            a.px_12,
            styles.findOtherProsWrap,
            alternativeMode ? a.ml_8 : undefined,
          ]}
          hitSlop={HIT_SLOP_DEFAULT}
          onPress={handleFindOtherPros}
        >
          <Text size={11} weight="semibold" color="brand">
            {t("find_other_pros")}
          </Text>
        </DmView>
      </DmView>

      {/* Say it plainly, or leaving looks like losing the cart. */}
      <Text size={10} leading={px(14)} color="brand" style={a.mt_6}>
        {t("cart_kept_note")}
      </Text>
    </DmView>
  )

  /*
   * The keyboard inset goes on the OUTER container below: the "Review order"
   * footer is a sibling AFTER </AppScrollView>, so nothing inside the scroll
   * content can lift it. Padding there shrinks the scroller and raises the
   * footer together.
   *
   * It matters more here than on most screens because the order-notes field is
   * `multiline` — its return key inserts a newline instead of dismissing, so
   * with the footer under the keys there was no way to finish the order short of
   * guessing to tap elsewhere.
   *
   * iOS only, by construction — see useKeyboardInset. Android's activity window
   * carries the manifest's adjustResize and this app mounts no KeyboardProvider,
   * so the window shrinks there and padding would double-count.
   */
  return (
    <SafeAreaView
      edges={["top"]}
      style={[a.flex_1, styles.safeArea, { paddingBottom: keyboardInset }]}
    >
      {/* Header */}
      <DmView
        style={[a.flex_row, a.items_center, a.px_12, a.py_10, styles.row]}
      >
        <DmView
          style={[styles.iconWrap, a.items_center, a.justify_center]}
          hitSlop={HIT_SLOP_DEFAULT}
          onPress={() => navigation.goBack()}
        >
          <ChevronLeftIcon
            color={colors.red}
            style={isAr ? { transform: [{ rotate: "180deg" }] } : undefined}
          />
        </DmView>
        <DmView style={[a.flex_1, a.items_center]}>
          <Text size={16} weight="bold">
            {t("checkout")}
          </Text>
          {!!cart.proName && (
            <Text size={12} leading="tight" color="secondary" style={a.mt_2}>
              {cart.proName}
            </Text>
          )}
        </DmView>
        <DmView style={styles.box} />
      </DmView>

      <AppScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
      >
        {/* Fulfillment mode — only when the pro offers both */}
        {availableModes.length > 1 && (
          <DmView style={a.mb_20}>
            {sectionTitle(t("fulfillment"))}
            <DmView style={a.flex_row}>
              {availableModes.map((mode, i) => {
                const active = selectedMode === mode
                return (
                  <DmView
                    key={mode}
                    onPress={() => setSelectedMode(mode)}
                    style={{
                      flex: 1,
                      height: 44,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 12,
                      borderWidth: 1,
                      marginRight: i === 0 ? 10 : 0,
                      backgroundColor: active ? colors.red : colors.white,
                      borderColor: active ? colors.red : colors.grey14,
                    }}
                  >
                    <Text
                      size={14}
                      weight="semibold"
                      style={{ color: active ? colors.white : colors.black }}
                    >
                      {t(mode)}
                    </Text>
                  </DmView>
                )
              })}
            </DmView>
          </DmView>
        )}

        {/* Where the handover happens. On DELIVERY that is the customer's
            address, which they can change. On PICKUP the customer travels to
            the pro, so showing their own address was simply the wrong end of
            the journey — and there is nothing for them to change. */}
        {sectionTitle(t(isPickup ? "pickup_from" : "deliver_to"))}
        {isPickup ? (
          <DmView style={[a.p_14, styles.box2]}>
            <Text size={13} weight="medium">
              {pickupArea || t("pickup_area_unavailable")}
            </Text>
            {/* Area only until the order is accepted. These are home cooks —
                the exact address is theirs to give, not ours to publish to
                anyone who opens a checkout. */}
            <Text size={11} color="secondary" style={a.mt_4}>
              {t("exact_address_after_acceptance")}
            </Text>
            {/* Pickup still depends on the customer's address: the pro caps
                how far they will let people travel from. Silent until now,
                which meant a 400 at Submit. */}
            {outOfZone && zoneBanner()}
          </DmView>
        ) : (
          <DmView
            style={[a.p_14, styles.box2]}
            onPress={() => setAddressModalVisible(true)}
          >
            <DmView style={[a.flex_row, a.items_center, a.justify_between]}>
              <Text
                size={13}
                weight="medium"
                style={a.flex_1}
                numberOfLines={2}
              >
                {orderAddress?.address || t("choose_address")}
              </Text>
              <Text
                size={12}
                weight="semibold"
                leading="tight"
                color="brand"
                style={a.ml_10}
              >
                {t("change")}
              </Text>
            </DmView>
            {outOfZone && zoneBanner()}
          </DmView>
        )}

        {/* Delivery time */}
        <DmView style={a.mt_20}>
          {sectionTitle(t(isPickup ? "pickup_time" : "delivery_time"))}

          {/* Says WHICH item and WHEN. A bare "this needs notice" leaves the
              customer unable to act on it — the useful move is usually to drop
              that one item. Advisory: "now" is still selectable below. */}
          {!!leadTimeHours && (
            <DmView style={[a.mb_10, a.px_12, a.py_10, styles.box3]}>
              <Text size={12} weight="semibold">
                {t("needs_notice_title", {
                  name: slowestLine?.name,
                  hours: leadTimeHours,
                })}
              </Text>
              <Text size={11} color="secondary" style={a.mt_2}>
                {canScheduleLater
                  ? t("needs_notice_earliest", { when: earliestLabel })
                  : t("needs_notice_pro_confirms")}
              </Text>
            </DmView>
          )}

          <DmView style={[a.p_14, styles.box2]}>
            <DmView
              style={[a.flex_row, a.items_center, a.justify_between]}
              onPress={() => {
                hasChosenTiming.current = true
                setDeliverNow(true)
                setScheduledDate(null)
                setScheduledSlot(null)
              }}
            >
              <Text size={13} weight="medium" leading={px(17)}>
                {t(isPickup ? "pick_up_now" : "deliver_now")}
              </Text>
              <DmChecbox variant="circle" isChecked={deliverNow} />
            </DmView>
            {/* Only offered when the category is configured for it — the
                server rejects a `date` order otherwise, and there is nothing
                the customer could do about it. */}
            {canScheduleLater && (
              <>
                <Divider color={colors.grey14} style={[a.my_12]} />
                <DmView
                  style={[a.flex_row, a.items_center, a.justify_between]}
                  onPress={() => {
                    hasChosenTiming.current = true
                    setCalendarVisible(true)
                  }}
                >
                  <DmView style={a.flex_1}>
                    <Text size={13} weight="medium" leading={px(17)}>
                      {t(isPickup ? "schedule_pickup" : "schedule_delivery")}
                    </Text>
                    {!deliverNow && !!scheduledDate && (
                      <Text
                        size={12}
                        leading="tight"
                        color="secondary"
                        style={styles.text}
                      >
                        {scheduleLabel}
                      </Text>
                    )}
                  </DmView>
                  <DmChecbox variant="circle" isChecked={!deliverNow} />
                </DmView>
              </>
            )}
          </DmView>
          {!!todayHours && (
            <Text size={11} color="secondary" style={a.mt_6}>
              {t("kitchen_hours")}: {todayHours}
            </Text>
          )}
        </DmView>

        {/* Payment */}
        <DmView style={a.mt_20}>
          {sectionTitle(t("payment_method"))}
          <DmView style={[a.p_14, styles.box2]}>
            {paymentOptions.map((option, index) => (
              <React.Fragment key={option.key}>
                {index > 0 && (
                  <Divider color={colors.grey14} style={[a.my_12]} />
                )}
                <DmView
                  style={[a.flex_row, a.items_center, a.justify_between]}
                  onPress={() => setPaymentMethod(option.key)}
                  // One accepted method is not a choice — show it, don't ask.
                  disabled={paymentOptions.length === 1}
                >
                  <Text size={13} weight="medium" leading={px(17)}>
                    {option.label}
                  </Text>
                  {paymentOptions.length > 1 && (
                    <DmChecbox
                      variant="circle"
                      isChecked={paymentMethod === option.key}
                    />
                  )}
                </DmView>
              </React.Fragment>
            ))}
          </DmView>
        </DmView>

        {/* Order notes */}
        <DmView style={a.mt_20}>
          {sectionTitle(t("order_notes"))}
          <DmView style={[styles.safeArea, styles.notesBorder]}>
            <TextInput
              value={cart.orderNotes}
              onChangeText={(text) =>
                dispatch(setOrderNotes({ proId, notes: text }))
              }
              multiline
              placeholder={t("order_notes_placeholder")}
              placeholderTextColor={colors.grey5}
              style={styles.notesInput}
            />
          </DmView>
        </DmView>

        {/* Order summary */}
        <DmView style={[a.mt_20, a.p_14, styles.list]}>
          <Text size={14} weight="bold" style={a.mb_4}>
            {t("order_summary")}
          </Text>
          {cart.items.map((line) => (
            <DmView
              key={line.uid}
              style={[a.flex_row, a.items_center, a.justify_between, a.mt_6]}
            >
              <Text size={12} style={a.flex_1} numberOfLines={1}>
                {line.quantity}× {line.name}
              </Text>
            </DmView>
          ))}
          <Divider color={colors.grey14} style={[a.mt_10]} />
          {totalsRow(t("subtotal"), `${formatMoney(subtotal)} ${t("EGP")}`)}
          {/* Nothing is delivered on a pickup order, so the row would read
              "Free" — a claim, not an omission. */}
          {!isPickup &&
            totalsRow(
              t("delivery_fee"),
              deliveryFee
                ? `${formatMoney(deliveryFee)} ${t("EGP")}`
                : t("free")
            )}
          {orderDiscount > 0 &&
            totalsRow(
              t("discount"),
              `- ${formatMoney(orderDiscount)} ${t("EGP")}`
            )}
          {totalsRow(t("total"), `${formatMoney(total)} ${t("EGP")}`, true)}
        </DmView>
      </AppScrollView>

      {/* Same pinned white footer as the menu basket bar and the cart, with the
          shadow cast upward onto the content it covers. The button keeps its
          own pill radius. */}
      <DmView
        style={[
          a.px_16,
          a.pt_14,
          styles.safeArea,
          styles.footerShadow,
          { paddingBottom: insets.bottom + 12 },
        ]}
      >
        <Button
          title={t("review_order")}
          size="md"
          label={14}
          labelWeight="semibold"
          labelLeading="normal"
          disabled={!canSubmit}
          onPress={canSubmit ? handleReviewOrder : undefined}
        />
      </DmView>

      <AddressSelectionModal
        isVisible={isAddressModalVisible}
        onClose={() => setAddressModalVisible(false)}
        onSelectAddress={(address) => {
          setAddressModalVisible(false)
          dispatch(setBrowsingAddress(address))
        }}
        onSelectNewLocation={() => {
          setAddressModalVisible(false)
          navigation.navigate("PickAddressScreen", { openerKey: route.key })
        }}
        onViewAllAddresses={() => {
          setAddressModalVisible(false)
          navigation.navigate("MySavedAddressesScreen", {
            selectionMode: true,
            openerKey: route.key,
          })
        }}
      />

      <CalendarTimeSheet
        isVisible={isCalendarVisible}
        onClose={() => setCalendarVisible(false)}
        onConfirm={handleConfirmSchedule}
        hideSpecialOptions
        earliestAt={earliestAt}
      />
    </SafeAreaView>
  )
}

export default FoodCheckoutScreen
