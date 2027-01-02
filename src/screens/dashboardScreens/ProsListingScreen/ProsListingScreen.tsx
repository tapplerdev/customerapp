import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Animated, View, ViewToken, StyleSheet } from "react-native"
import { FlashList, FlashListRef } from "@shopify/flash-list"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useTranslation } from "react-i18next"
import { useFocusEffect, useIsFocused } from "@react-navigation/native"
import FastImage from "react-native-fast-image"

import { DmView } from "@tappler/shared/src/components/UI"
import CoachMark, {
  useCoachMarkTarget,
} from "@tappler/shared/src/components/CoachMark"
import { PickedAddressInfo, RootStackScreenProps } from "navigation/types"
import {
  api,
  useLazyGetProsForCategoryQuery,
  useLazyGetProProfileQuery,
  useGetServiceByIdQuery,
  useLazyOpenChatQuery,
  useLazyGetChatMessagesQuery,
} from "services/api"
import { collectProStickerUrls, prefetchSvgs } from "services/svgCache"
import { useDispatch } from "react-redux"
import { store, useTypedSelector } from "store"
import { setBrowsingAddress } from "store/cart/slice"
import { ProType } from "types/pro"
import { QuestionAnswerType } from "types/job"
import { HIT_SLOP_DEFAULT } from "@tappler/shared/src/styles/helpersStyles"
import colors from "@tappler/shared/src/styles/colors"

import ProCard from "./components/ProCard"
import TooltipComponent from "./components/TooltipComponent"
import LoadingOverlay from "components/LoadingOverlay/LoadingOverlay"
import { overscroll } from "components/scroll"
import { useBottomSpace } from "@tappler/shared/src/hooks/useBottomSpace"
import { useAfterTransition } from "@tappler/shared/src/hooks/useAfterTransition"
import { useSearchImpressions } from "hooks/useSearchImpressions"
import { questionFlowEventBus } from "events/questionFlowEventBus"
import {
  FiltersSheet,
  FilterValues,
} from "screens/dashboardScreens/FiltersScreen/FiltersScreen"
import { QuestionFlowSheet } from "screens/dashboardScreens/QuestionStepScreen/QuestionStepScreen"
import { AllQuestionsSheet } from "screens/dashboardScreens/AllQuestionsScreen/AllQuestionsScreen"
import SearchLocationModal from "components/SearchLocationModal/SearchLocationModal"
import AddressSelectionModal from "components/AddressSelectionModal"
import { addressEventBus } from "@tappler/shared/src/events/AddressBus"

import ChevronLeftIcon from "assets/icons/chevron-left.svg"
import SearchIcon from "assets/icons/search-black.svg"
import FiltersIcon from "assets/icons/filters.svg"
import JobDetailsIcon from "assets/icons/job-details.svg"
import FilterSlidersIcon from "assets/icons/filter-sliders.svg"
import ErrorModal from "components/ErrorModal"
import { asksVenue, listingPlace, pickedVenue } from "utils/fixedLocation"
import styles, { CONTINUE_TOP } from "./styles"
import {
  Text,
  Button,
  SCROLL_END_GAP,
  a as atoms,
  color,
  controls,
} from "@tappler/shared/src/ds"

type Props = RootStackScreenProps<"ProsListingScreen">

const ProsListingContent: React.FC<Props> = ({ route, navigation }) => {
  const dispatch = useDispatch()
  const {
    placeOfService: initialPlaceOfService,
    fixedLocationId: initialFixedLocationId,
    forceQuestionFlow,
  } = route.params
  const { t, i18n } = useTranslation()
  const isAr = i18n.language === "ar"
  const { dontShowBestDealTooltip } = useTypedSelector((store) => store.auth)
  const insets = useSafeAreaInsets()
  const bottom = useBottomSpace()

  // Mutable local state — initialized from route params, updatable when customer changes service/address
  const [categoryId, setCategoryId] = useState(route.params.categoryId)
  const [categoryName, setCategoryName] = useState(route.params.categoryName)
  const [serviceId, setServiceId] = useState(route.params.serviceId)
  const [address, setAddress] = useState(route.params.address)

  const [selectedPros, setSelectedPros] = useState<number[]>([])
  const [getPros, { data, isLoading, isError }] =
    useLazyGetProsForCategoryQuery()
  const [getProProfile] = useLazyGetProProfileQuery()
  const [openChat] = useLazyOpenChatQuery()
  const [getChatMessages] = useLazyGetChatMessagesQuery()
  const prefetchProfile = api.usePrefetch("getProProfile")
  const prefetchMenu = api.usePrefetch("getProMenu")

  // The "best deal" tip: a CoachMark over the first card.
  const tourTarget = useCoachMarkTarget()
  const [tipOpen, setTipOpen] = useState(false)
  const closeTip = useCallback(() => setTipOpen(false), [])

  const [isProfileLoading, setIsProfileLoading] = useState(false)
  const [isErrorModalVisible, setErrorModalVisible] = useState(false)
  const [isRefetching, setIsRefetching] = useState(false)

  // Search modal state
  const [isSearchModalVisible, setSearchModalVisible] = useState(false)
  const [isAddressModalVisible, setAddressModalVisible] = useState(false)

  // Filters state
  const [currentFilters, setCurrentFilters] = useState<FilterValues>({})
  // iOS presents filters in the native push-back sheet; the counter re-seeds
  // the sheet's state from the latest applied filters on every open
  const [filtersVisible, setFiltersVisible] = useState(false)
  const [filtersOpenCount, setFiltersOpenCount] = useState(0)
  const [questionsVisible, setQuestionsVisible] = useState(false)
  const [questionsOpenCount, setQuestionsOpenCount] = useState(0)
  const [allQuestionsVisible, setAllQuestionsVisible] = useState(false)
  const [allQuestionsOpenCount, setAllQuestionsOpenCount] = useState(0)
  // Service filter option ids: primary (from the upfront flow) + refinement (from the filters modal)
  const [questionFilterOptionIds, setQuestionFilterOptionIds] = useState<
    number[]
  >([])
  const [refinementFilterOptionIds, setRefinementFilterOptionIds] = useState<
    number[]
  >([])
  const [rangeFilters, setRangeFilters] = useState<
    { filterId: number; min?: number; max?: number }[]
  >([])

  // Question flow state
  // const [isSheetVisible, setSheetVisible] = useState(!initialPlaceOfService) // OLD: gorhom sheet
  const hasLaunchedQuestions = useRef(false)
  const relaunchQuestions = useRef(false)
  // A venue the server refused is asked again: the flow relaunches once the
  // listing is back on top (native-stack's transitionEnd from the summary's
  // pop), with a timer in case that event never comes. The tick is what
  // re-runs the launch effect.
  const relaunchAfterRefusal = useRef(false)
  const relaunchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [relaunchTick, setRelaunchTick] = useState(0)
  const fireRelaunch = useCallback(() => {
    if (relaunchTimer.current) clearTimeout(relaunchTimer.current)
    relaunchTimer.current = null
    if (!relaunchAfterRefusal.current) return
    relaunchAfterRefusal.current = false
    setRelaunchTick((tick) => tick + 1)
  }, [])
  useEffect(() => {
    const unsubscribe = navigation.addListener("transitionEnd", (event) => {
      if (!event.data.closing) fireRelaunch()
    })
    return () => {
      unsubscribe()
      if (relaunchTimer.current) clearTimeout(relaunchTimer.current)
    }
  }, [navigation, fireRelaunch])
  // HARD "questions first" gate: the list stays non-interactive until the
  // question flow has actually presented, or is ruled out for this arrival
  // (place of service already chosen via params, or the service loads with
  // zero customer questions). Closes the cold-cache window where the list was
  // tappable before the sheet appeared, and surfaces a retry if the service
  // (questions) fetch fails — previously that failure silently never asked.
  const [questionsSettled, setQuestionsSettled] = useState(
    // Repost (forceQuestionFlow) re-presents the flow even with a known
    // placeOfService — it opens pre-filled, so the arrival feels brand-new.
    !!initialPlaceOfService && !forceQuestionFlow
  )
  const [currentPlaceOfService, setCurrentPlaceOfService] = useState<
    string | undefined
  >(initialPlaceOfService)
  // The venue of a fixed-location request, picked in the question flow
  // (utils/fixedLocation). The listing then shows only the pros who picked it.
  const [currentFixedLocationId, setCurrentFixedLocationId] = useState<
    number | undefined
  >(initialFixedLocationId)
  // Food only: broad-first fulfillment mode. "all" shows every pro (any-mode)
  // with capability badges; delivery/pickup narrows. Rides to checkout via cart.
  const [foodFulfillment, setFoodFulfillment] = useState<
    "all" | "delivery" | "pickup"
  >("all")
  // Repost arrivals seed the previous job's answers so the question flow and
  // request-details steps open pre-filled instead of blank. The listing stays
  // broad until the customer opens/edits questions — normal broad-first rules.
  const [allAnswers, setAllAnswers] = useState<QuestionAnswerType[]>(
    route.params.initialAnswers ?? []
  )
  const [dataAnswers, setDataAnswers] = useState<QuestionAnswerType[]>(
    route.params.initialAnswers ?? []
  )

  // Fetch service data to get placeOfService options for the question flow.
  // NOTE: the services LIST endpoint does NOT include category questions (its
  // relations omit categories.questions — adversarially verified against the
  // running backend), so a list-cache fallback here cannot unblock the question
  // flow. Instant launch comes from cache-warming instead: SubCategoriesScreen
  // prefetches this query on category tap, and SearchAnimationScreen refreshes
  // it during the transition — by mount time the cache is warm on normal paths.
  const {
    data: serviceData,
    isError: isServiceError,
    refetch: refetchService,
  } = useGetServiceByIdQuery(serviceId)
  const category = serviceData?.categories?.find((c) => c.id === categoryId)
  const placeOfServiceOptions = category?.placeOfService || []
  const customerQuestions = category?.customerQuestions || []
  // Food-ordering category: the menu IS the request — no question flow, no
  // shortlisting; cards lead to the pro's menu instead.
  const isFoodCategory = !!category?.hasMenu
  // Food is ordered by distance, always. The Sort sheet was removed: Filters
  // already narrow the set, and for food nearest ≈ fastest, so proximity is the
  // one order worth having and it does not need a control of its own.
  const sortBy = isFoodCategory ? ("distance" as const) : undefined

  // Compute answered count for the banner
  const allCustomerQuestions = customerQuestions.filter(
    (q) => q.assignee === "customer"
  )
  // Food's filter questions are PRO-declared (assignee='pro', e.g. Cuisines),
  // which the backend strips from customerQuestions — so pull them from
  // proQuestions for the Filters modal. Regular services surface only their
  // customer-facing refinement-tier filters.
  const refinementFilters = isFoodCategory
    ? (category?.proQuestions ?? []).filter((q) => q.isFilter)
    : allCustomerQuestions.filter((q) => q.isFilter && q.tier === "refinement")
  // Primary (asked-upfront) filter picks — passed to the modal as locked cascade parents
  const upfrontSelections = allCustomerQuestions
    .filter((q) => q.isFilter && q.tier !== "refinement")
    .map((q) => ({
      questionText: q.text,
      questionTextAr: q.textAr,
      options: (q.options ?? [])
        .filter(
          (o) =>
            !!o.serviceCategoryFilterOptionId &&
            !!o.filterOptionKey &&
            questionFilterOptionIds.includes(o.serviceCategoryFilterOptionId)
        )
        .map((o) => ({
          key: o.filterOptionKey!,
          label: o.label,
          labelAr: o.labelAr,
        })),
    }))
    .filter((s) => s.options.length > 0)
  // Refinement filters live in the Filters modal, not the upfront flow, so exclude them from the banner count
  const upfrontQuestions = allCustomerQuestions.filter(
    (q) => !(q.isFilter && q.tier === "refinement")
  )
  // The venue is one more step while the request is at a fixed location.
  const asksVenueNow = asksVenue(currentPlaceOfService, category)
  // A category whose only place is a fixed location asks the venue first.
  const asksVenueFirst = asksVenue(undefined, category)
  const totalQuestions =
    upfrontQuestions.length +
    (placeOfServiceOptions.length > 1 ? 1 : 0) +
    (asksVenueNow ? 1 : 0)
  const answeredCount = useMemo(() => {
    let count = currentPlaceOfService ? 1 : 0
    if (asksVenueNow && currentFixedLocationId != null) count++
    upfrontQuestions.forEach((q) => {
      const ans = allAnswers.find((a) => a.questionId === q.id)
      if (!ans) return
      if (q.type === "shortAnswer" || q.type === "paragraph") {
        if (ans.answer) count++
      } else if (q.type === "oneChoice") {
        if (ans.optionId) count++
      } else if (q.type === "multipleChoice") {
        if (ans.optionsIds?.length) count++
      } else if (q.type === "dateTime") {
        if (ans.date || ans.startDate) count++
      }
    })
    return count
  }, [
    allAnswers,
    upfrontQuestions,
    currentPlaceOfService,
    asksVenueNow,
    currentFixedLocationId,
  ])

  // The venue to send with a place: the one picked while the category still
  // lists it, or its only venue (utils/fixedLocation). Before the service has
  // loaded, the seed is taken as it is: SearchAnimationScreen checked it.
  const venueFor = useCallback(
    (
      fixedLocationId: number | undefined,
      placeOfService: string | undefined
    ) =>
      category
        ? pickedVenue(fixedLocationId, placeOfService, category)
        : fixedLocationId,
    [category]
  )

  // Continue button slide animation
  const hasSelection = selectedPros.length > 0
  const [showContinue, setShowContinue] = useState(false)
  const slideAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (hasSelection) {
      setShowContinue(true)
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start()
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setShowContinue(false))
    }
  }, [hasSelection])

  // Initial fetch (already done by SearchAnimationScreen, RTK Query cache serves it).
  // The committed service address rides along: with no placeOfService yet, the
  // backend returns only pros who could serve that point under AT LEAST ONE of
  // their modes (ANY-MODE serveability, in lockstep with @ProsServeJobLocation
  // at submission) — the question flow then narrows the list further.
  useEffect(() => {
    // A fixed location goes out only with its venue, never with the address
    // (utils/fixedLocation); online without the address; the rest with it.
    // This re-runs when the customer switches service, and the route's place
    // and venue belong to the category it opened with.
    const seeded = categoryId === route.params.categoryId
    const place = isFoodCategory
      ? foodFulfillment === "all"
        ? undefined
        : foodFulfillment
      : seeded
        ? initialPlaceOfService
        : undefined
    getPros(
      {
        categoryId,
        ...listingPlace({
          placeOfService: place,
          fixedLocationId: seeded
            ? venueFor(initialFixedLocationId, place)
            : undefined,
          coords: address?.coords,
        }),
      },
      true
    )
  }, [categoryId])

  // Launch native question flow on first mount + whenever the service changes
  // (replaces gorhom QuestionBottomSheet)
  const hasScreenSettled = useAfterTransition()
  useEffect(() => {
    if (isFoodCategory) {
      // Food flow: never present questions; release the list immediately.
      hasLaunchedQuestions.current = true
      relaunchQuestions.current = false
      setQuestionsSettled(true)
      return
    }
    // Wait out the screen's own push animation before presenting natively.
    if (!hasScreenSettled) return
    const firstLaunch =
      !hasLaunchedQuestions.current &&
      (!initialPlaceOfService || !!forceQuestionFlow)
    if (!firstLaunch && !relaunchQuestions.current) return
    // Wait for the (new) service's questions to load. A fixed-location
    // category with several venues has a step even without questions.
    if (customerQuestions.length === 0 && !asksVenueFirst) return
    hasLaunchedQuestions.current = true
    relaunchQuestions.current = false
    setQuestionsOpenCount((c) => c + 1)
    setQuestionsVisible(true)
    // Gate drops only as the sheet actually presents — not at effect time,
    // or the push-animation window would reopen.
    setQuestionsSettled(true)
  }, [
    customerQuestions.length,
    asksVenueFirst,
    serviceId,
    hasScreenSettled,
    relaunchTick,
  ])

  // Gate rule-out: the service payload arrived but this category asks nothing
  // (also covers a categoryId missing from the payload) — there is no flow to
  // wait for, so release the list rather than blocking forever.
  useEffect(() => {
    if (
      !questionsSettled &&
      serviceData &&
      customerQuestions.length === 0 &&
      !asksVenueFirst
    ) {
      setQuestionsSettled(true)
    }
  }, [questionsSettled, serviceData, customerQuestions.length, asksVenueFirst])

  // Preload a pro's image BYTES into FastImage's disk cache so the profile
  // screen renders them instantly instead of popping them in on arrival.
  // Only the profile photo: the work gallery is per service and arrives with
  // the profile fetch, so it isn't on the list payload to preload from.
  const preloadProImages = useCallback((p: ProType) => {
    const uris = [p.profilePhoto150, p.profilePhoto]
      .filter(Boolean)
      .map((uri) => ({ uri: uri as string }))
    if (uris.length) FastImage.preload(uris)
  }, [])

  // Strategy C: prefetch the first N pro profiles (data + image bytes) once the
  // list loads, so tapping a card opens ProProfileScreen instantly from cache.
  // `ifOlderThan` skips re-fetch if already warm, so this is cheap even if the
  // effect re-runs. FastImage.preload dedupes against its own cache.
  useEffect(() => {
    const list = data?.data
    if (!list?.length) return
    list.slice(0, 10).forEach((p) => {
      prefetchProfile(
        { proId: p.id, serviceCategoryId: categoryId },
        { ifOlderThan: 120 }
      )
      preloadProImages(p)
    })
    // Food: the card's primary action opens the MENU (not the profile), so warm
    // the first few menus too — tapping "Food Menu" then renders from cache.
    // Fewer than profiles (menu payloads are heavier); scroll warms the rest.
    if (isFoodCategory) {
      list
        .slice(0, 5)
        .forEach((p) =>
          prefetchMenu(
            { proId: p.id, serviceCategoryId: categoryId },
            { ifOlderThan: 120 }
          )
        )
    }
  }, [
    data?.data,
    categoryId,
    prefetchProfile,
    preloadProImages,
    isFoodCategory,
    prefetchMenu,
  ])

  // Warm EVERY loaded card's sticker/trust SVGs into svgCache (fire-and-forget;
  // a few KB each). By the time a card can scroll into view its artwork is
  // cached, so recycled SvgUriContainers render it in the same frame — no
  // pop-in below the fold. Re-runs per page/filter change; the cache dedupes.
  useEffect(() => {
    const list = data?.data
    if (!list?.length) return
    prefetchSvgs(collectProStickerUrls(list, isAr))
  }, [data?.data, isAr])

  // Shared refetch logic — merges question filters + pro-level filters
  const doRefetch = useCallback(
    (opts: {
      pos?: string
      // Like pos: present = this venue (undefined clears it), absent = keep
      venue?: number
      questionFilterOptionIds?: number[]
      refinementFilterOptionIds?: number[]
      ranges?: { filterId: number; min?: number; max?: number }[]
      filters?: FilterValues
      sortBy?: "distance" | "rating" | "responseTime"
      // From the network, never the cache (RTK's preferCacheValue off): the
      // server just refused a pro this list showed, and the same arguments
      // may already be cached with that pro in them.
      network?: boolean
    }) => {
      // 'pos' in opts distinguishes "explicitly cleared" (Reset all → back to
      // the ANY-MODE serveability list) from "not provided" (keep the current
      // choice) — `??` can't. Coords must ride along whenever no POS is set,
      // matching the initial fetch — dropping them would fall back to the
      // backend's legacy UNFILTERED list and show pros the submission guard
      // rejects.
      const placeOfService =
        "pos" in opts
          ? opts.pos
          : isFoodCategory
            ? foodFulfillment === "all"
              ? undefined
              : foodFulfillment
            : currentPlaceOfService
      // A fixed location goes out only with its venue (without one, the
      // place is left out and the list is everyone who can serve the
      // address); it and online go without the address (utils/fixedLocation).
      const location = listingPlace({
        placeOfService,
        fixedLocationId: venueFor(
          "venue" in opts ? opts.venue : currentFixedLocationId,
          placeOfService
        ),
        coords: address?.coords,
      })

      const f = opts.filters ?? currentFilters
      const mergedFilterOptionIds = [
        ...(opts.questionFilterOptionIds ?? questionFilterOptionIds),
        ...(opts.refinementFilterOptionIds ?? refinementFilterOptionIds),
      ]

      setIsRefetching(true)
      getPros(
        {
          categoryId,
          ...location,
          filterOptionsIds: mergedFilterOptionIds.length
            ? mergedFilterOptionIds
            : undefined,
          filterRanges: opts.ranges ?? rangeFilters,
          proType: f.proType,
          distanceKm: f.distanceKm,
          minRating: f.minRating,
          creditCardPayment: f.creditCardPayment,
          sortBy: "sortBy" in opts ? opts.sortBy : sortBy,
        },
        !opts.network
      )
        .unwrap()
        .finally(() => setIsRefetching(false))
    },
    [
      categoryId,
      address,
      getPros,
      currentPlaceOfService,
      currentFixedLocationId,
      venueFor,
      isFoodCategory,
      foodFulfillment,
      sortBy,
      currentFilters,
      questionFilterOptionIds,
      refinementFilterOptionIds,
      rangeFilters,
    ]
  )

  const refetchWithFilters = useCallback(
    (result: {
      placeOfService?: string
      fixedLocationId?: number
      filterOptionIds: number[]
      filtersChanged: boolean
    }) => {
      if (!result.filtersChanged) return
      doRefetch({
        pos: result.placeOfService,
        venue: result.fixedLocationId,
        questionFilterOptionIds: result.filterOptionIds,
      })
    },
    [doRefetch]
  )

  // Listen for question flow results (emitted by QuestionStepScreen)
  useEffect(() => {
    const handler = (result: {
      placeOfService?: string
      fixedLocationId?: number
      filterOptionIds: number[]
      dataAnswers: QuestionAnswerType[]
      allAnswers: QuestionAnswerType[]
      filtersChanged: boolean
    }) => {
      setCurrentPlaceOfService(result.placeOfService)
      setCurrentFixedLocationId(result.fixedLocationId)
      setDataAnswers(result.dataAnswers)
      setAllAnswers(result.allAnswers)
      setQuestionFilterOptionIds(result.filterOptionIds)
      refetchWithFilters(result)
    }

    questionFlowEventBus.on("questions:done", handler)
    return () => {
      questionFlowEventBus.off("questions:done", handler)
    }
  }, [refetchWithFilters])

  // A pro who doesn't match the current answers cannot stay selected. When
  // the list refreshes (filters/answers/address changed), drop selected pros
  // that fell out and say so — never silently keep a mismatched pro, never
  // silently submit to one.
  const [shortlistNotice, setShortlistNotice] = useState(false)
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // 0 = hidden (16px low, transparent) → 1 = resting. Slide-up on show,
  // slide-down on auto-dismiss; stays mounted until the exit finishes.
  const noticeAnim = useRef(new Animated.Value(0)).current
  const showShortlistNotice = useCallback(() => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current)
    setShortlistNotice(true)
    Animated.timing(noticeAnim, {
      toValue: 1,
      duration: 240,
      useNativeDriver: true,
    }).start()
    noticeTimer.current = setTimeout(() => {
      Animated.timing(noticeAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setShortlistNotice(false)
      })
    }, 4000)
  }, [noticeAnim])
  useEffect(() => {
    const list = data?.data
    if (!list) return
    setSelectedPros((prev) => {
      if (!prev.length) return prev
      const ids = new Set(list.map((p) => p.id))
      const kept = prev.filter((id) => ids.has(id))
      if (kept.length === prev.length) return prev
      showShortlistNotice()
      return kept
    })
  }, [data?.data, showShortlistNotice])
  useEffect(
    () => () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current)
    },
    []
  )

  // Details-stage redirect: a late filter answer excluded a selected pro.
  // Merge the final answers, recompute filter ids, refetch — the prune
  // effect above then trims the selection and shows the notice.
  useEffect(() => {
    const handler = ({ answers }: { answers: QuestionAnswerType[] }) => {
      setAllAnswers(answers)
      setDataAnswers(answers)
      const ids: number[] = []
      customerQuestions.forEach((q) => {
        if (!q.isFilter || q.tier === "refinement") return
        const a = answers.find((x) => x.questionId === q.id)
        const sel = a?.optionsIds ?? (a?.optionId ? [a.optionId] : [])
        sel.forEach((oid) => {
          const opt = q.options?.find((o) => o.id === oid)
          if (opt?.serviceCategoryFilterOptionId)
            ids.push(opt.serviceCategoryFilterOptionId)
        })
      })
      setQuestionFilterOptionIds(ids)
      doRefetch({ questionFilterOptionIds: ids })
    }
    questionFlowEventBus.on("details:answersChanged", handler)
    return () => {
      questionFlowEventBus.off("details:answersChanged", handler)
    }
  }, [customerQuestions, doRefetch])

  // Summary-stage redirect: POST /jobs refused the request because a selected
  // pro no longer serves it, or the place of service is no longer offered
  // (RequestSummaryScreen, utils/jobRequestRefusal). The list is fetched again
  // from the network, without the place when it was the place, and the prune
  // effect above drops the refused pros and shows the notice.
  // Set when a refusal asked for the service again: the list is asked again
  // once the category's places and venues have changed, with the new ones.
  // Read through a ref: the refetch has to wait for the new service, not
  // run whenever the closure changes.
  const refetchListOnService = useRef(false)
  const doRefetchRef = useRef(doRefetch)
  doRefetchRef.current = doRefetch
  useEffect(() => {
    if (!refetchListOnService.current) return
    refetchListOnService.current = false
    doRefetchRef.current({ network: true })
  }, [serviceData])

  useEffect(() => {
    const handler = ({
      clearPlaceOfService,
      clearFixedLocation,
    }: {
      clearPlaceOfService: boolean
      clearFixedLocation?: boolean
    }) => {
      if (clearPlaceOfService || clearFixedLocation) {
        // The cached service still lists what the server just refused (a
        // single venue would be picked again on its own): ask for it again.
        refetchListOnService.current = true
        refetchService()
      }
      if (clearPlaceOfService) {
        setCurrentPlaceOfService(undefined)
        setCurrentFixedLocationId(undefined)
        doRefetch({ pos: undefined, venue: undefined, network: true })
        return
      }
      if (clearFixedLocation) {
        // The venue is no longer the category's: the list goes back to
        // everyone who can serve the request, and the question flow opens
        // again on the venue step, so the request is never sent without one.
        setCurrentFixedLocationId(undefined)
        relaunchQuestions.current = true
        relaunchAfterRefusal.current = true
        if (relaunchTimer.current) clearTimeout(relaunchTimer.current)
        relaunchTimer.current = setTimeout(fireRelaunch, 800)
        doRefetch({ venue: undefined, network: true })
        return
      }
      doRefetch({ network: true })
    }
    questionFlowEventBus.on("request:refused", handler)
    return () => {
      questionFlowEventBus.off("request:refused", handler)
    }
  }, [doRefetch, refetchService, fireRelaunch])

  // Handle all-questions modal dismiss
  const handleAllQuestionsDismiss = useCallback(
    (result: {
      placeOfService?: string
      fixedLocationId?: number
      filterOptionIds: number[]
      dataAnswers: QuestionAnswerType[]
      allAnswers: QuestionAnswerType[]
      filtersChanged: boolean
      resetAll?: boolean
    }) => {
      setCurrentPlaceOfService(result.placeOfService)
      setCurrentFixedLocationId(result.fixedLocationId)
      setDataAnswers(result.dataAnswers)
      setAllAnswers(result.allAnswers)
      setQuestionFilterOptionIds(result.filterOptionIds)
      if (result.resetAll) {
        // "Reset all" also nukes the slider-modal filters (pro-level +
        // refinement + ranges) — pass explicit empties so the refetch doesn't
        // resurrect them from stale state closures.
        setCurrentFilters({})
        setRefinementFilterOptionIds([])
        setRangeFilters([])
        doRefetch({
          pos: result.placeOfService,
          venue: result.fixedLocationId,
          questionFilterOptionIds: result.filterOptionIds,
          refinementFilterOptionIds: [],
          ranges: [],
          filters: {},
        })
        return
      }
      refetchWithFilters(result)
    },
    [refetchWithFilters, doRefetch]
  )

  // Handle pro-level filters dismiss
  const handleFiltersDismiss = useCallback(
    (
      filters: FilterValues & {
        refinementFilterOptionIds: number[]
        ranges: { filterId: number; min?: number; max?: number }[]
        fulfillment?: "all" | "delivery" | "pickup"
      }
    ) => {
      const {
        refinementFilterOptionIds: refinementIds,
        ranges,
        fulfillment,
        ...rest
      } = filters
      setCurrentFilters(rest)
      setRefinementFilterOptionIds(refinementIds)
      setRangeFilters(ranges)
      if (fulfillment) setFoodFulfillment(fulfillment)
      doRefetch({
        filters: rest,
        refinementFilterOptionIds: refinementIds,
        ranges,
        // Food fulfillment drives placeOfService; "all" → broad (undefined)
        ...(fulfillment && {
          pos: fulfillment === "all" ? undefined : fulfillment,
        }),
      })
    },
    [doRefetch]
  )

  // Handle service change from search modal
  const handleSelectService = useCallback(
    (newCategoryId: number, newCategoryName: string, newServiceId: number) => {
      setSearchModalVisible(false)
      // Same service re-selected (e.g. the user only came to change the address):
      // keep placeOfService/answers/filters — no reset, no question re-ask.
      if (newServiceId === serviceId && newCategoryId === categoryId) return
      setCategoryId(newCategoryId)
      setCategoryName(newCategoryName)
      setServiceId(newServiceId)
      // Reset all question/filter state
      setAllAnswers([])
      setDataAnswers([])
      setCurrentPlaceOfService(undefined)
      setCurrentFixedLocationId(undefined)
      setCurrentFilters({})
      setQuestionFilterOptionIds([])
      setRefinementFilterOptionIds([])
      setRangeFilters([])
      setSelectedPros([])
      relaunchQuestions.current = true // re-launch the native question flow once the new service's data loads
      setQuestionsSettled(false) // re-arm the questions-first gate for the new service
      // No explicit service-data fetch needed: setServiceId re-runs the
      // useGetServiceByIdQuery hook for the new id (cache-served when warm —
      // the old lazy call here force-re-downloaded the heavy payload every
      // switch). The interim pros fetch carries the committed address so it's
      // the ANY-MODE serveability list (same as a fresh search); the question
      // flow narrows it once completed.
      setIsRefetching(true)
      const customerAddress = address?.coords
        ? { latitude: address.coords.lat, longitude: address.coords.lon }
        : undefined
      getPros({ categoryId: newCategoryId, customerAddress }, true)
        .unwrap()
        .finally(() => setIsRefetching(false))
    },
    [serviceId, categoryId, address, getPros]
  )

  // Handle address change
  const handleSelectNewAddress = useCallback(
    (newAddress: any) => {
      setAddressModalVisible(false)
      setAddress(newAddress)
      // Food carts read this, so changing the address here has to reach them.
      // It used to only refresh when an item was added, which meant walking
      // back to an existing basket showed the address the customer had just
      // moved away from.
      if (newAddress) dispatch(setBrowsingAddress(newAddress))
      // remoteOrOnline/fixedLocations must not send coords — the backend DTO
      // validator 400s on customerAddress for those modes — and a fixed
      // location goes out only with its venue (utils/fixedLocation).
      setIsRefetching(true)
      getPros(
        {
          categoryId,
          ...listingPlace({
            placeOfService: currentPlaceOfService,
            fixedLocationId: venueFor(
              currentFixedLocationId,
              currentPlaceOfService
            ),
            coords: newAddress?.coords,
          }),
          ...currentFilters,
        },
        true
      )
        .unwrap()
        .finally(() => setIsRefetching(false))
    },
    [
      categoryId,
      currentPlaceOfService,
      currentFixedLocationId,
      venueFor,
      currentFilters,
      getPros,
      dispatch,
    ]
  )

  // ...and the same address flowing back UP. Checkout can change it too (its
  // own sheet, or a picker) while this screen sits mounted underneath holding
  // its own copy.
  //
  // First focus PUBLISHES rather than adopts: arriving here means the customer
  // just chose this address, so it must win over whatever a persisted basket
  // from a previous session left in the shared slot. Only later focuses — the
  // ones you reach by coming back from downstream — adopt.
  const browsingAddress = useTypedSelector((state) => state.cart.address)
  const hasFocusedOnce = useRef(false)
  useFocusEffect(
    useCallback(() => {
      if (!hasFocusedOnce.current) {
        hasFocusedOnce.current = true
        if (address) dispatch(setBrowsingAddress(address))
        return
      }
      const next = browsingAddress?.coords
      if (!next) return
      // Guarded on the coords actually differing: handleSelectNewAddress
      // dispatches the same value straight back, which would otherwise loop.
      const current = address?.coords
      if (current && current.lat === next.lat && current.lon === next.lon)
        return
      handleSelectNewAddress(browsingAddress)
    }, [browsingAddress, address, dispatch, handleSelectNewAddress])
  )

  const handleChangeLocation = useCallback(() => {
    setSearchModalVisible(false)
    setTimeout(() => setAddressModalVisible(true), 300)
  }, [])

  // Listen for an address picked in PickAddressScreen / selected in
  // MySavedAddressesScreen. Several screens listen to this bus and stay
  // mounted in the stack: only an address carrying this screen's key is
  // taken (one it asked for, or checkout's Find other pros), once it is on top.
  useEffect(() => {
    const handler = ({ openerKey, ...newAddress }: PickedAddressInfo) => {
      if (openerKey !== route.key) return
      setTimeout(() => {
        if (!navigation.isFocused()) return
        handleSelectNewAddress(newAddress)
      }, 600)
    }
    addressEventBus.on("address:pick", handler)
    addressEventBus.on("address:select", handler)
    return () => {
      addressEventBus.off("address:pick", handler)
      addressEventBus.off("address:select", handler)
    }
  }, [handleSelectNewAddress, route.key])

  // Never for food. The tip says to select several pros and compare quotes,
  // and a food category has no such flow — you order from one kitchen. Telling
  // a customer to do something the screen will not let them do is worse than
  // saying nothing, and it costs them a tap to dismiss.
  useEffect(() => {
    if (!isFoodCategory && !dontShowBestDealTooltip && data?.data?.length) {
      const timer = setTimeout(() => setTipOpen(true), 500)
      return () => clearTimeout(timer)
    }
  }, [isFoodCategory, dontShowBestDealTooltip, data?.data?.length])

  const handleGoBack = () => {
    navigation.goBack()
  }

  const handleToggleSelect = useCallback((pro: ProType) => {
    setSelectedPros((prev) =>
      prev.includes(pro.id)
        ? prev.filter((id) => id !== pro.id)
        : [...prev, pro.id]
    )
  }, [])

  const handleMessage = useCallback(
    async (pro: ProType) => {
      // Open (or resume) a direct chat with this pro — backend creates a bare
      // chat (no job) or returns the existing customer/pro/category thread.
      setIsProfileLoading(true)
      try {
        const chat = await openChat(
          { categoryId, recipientId: pro.id },
          true
        ).unwrap()
        // Prefetch page 1 of messages (same arg the chat screen queries) so it
        // mounts straight onto content — failure here shouldn't block the chat.
        await getChatMessages({ chatId: chat.id, page: 1, perPage: 20 }, true)
          .unwrap()
          .catch(() => {})
        navigation.navigate("MessagesDetailsScreen", {
          chatPreview: { chat, notReadMessages: 0 },
        })
      } catch (e) {
        setErrorModalVisible(true)
      } finally {
        setIsProfileLoading(false)
      }
    },
    [categoryId, navigation, openChat, getChatMessages]
  )

  // Food listing: card action opens the pro's menu straight away
  const handleViewMenu = useCallback(
    (pro: ProType) => {
      navigation.navigate("FoodMenuScreen", {
        proId: pro.id,
        serviceCategoryId: categoryId,
        serviceId,
        proName: pro.screenName || pro.businessName || pro.registeredName || "",
        categoryName,
        fulfillmentMode:
          foodFulfillment === "all" ? undefined : foodFulfillment,
      })
    },
    [navigation, categoryId, serviceId, categoryName, address, foodFulfillment]
  )

  const handlePressProfile = useCallback(
    async (pro: ProType) => {
      const arg = { proId: pro.id, serviceCategoryId: categoryId }
      const goToProfile = () =>
        navigation.navigate("ProProfileScreen", {
          proId: pro.id,
          serviceCategoryId: categoryId,
          source: "listing",
          serviceCategories: pro.serviceCategories,
          // Food category: the profile shows a floating "Food Menu" pill
          ...(isFoodCategory && {
            foodMenu: { serviceId, categoryName, address: address ?? null },
          }),
        })

      // Already prefetched (strategy C) → open instantly, no overlay, no delay
      const cached = api.endpoints.getProProfile.select(arg)(
        store.getState()
      ).data
      if (cached) {
        preloadProImages(cached as unknown as ProType) // head start for any not-yet-cached bytes
        goToProfile()
        return
      }

      // Cold cache → fetch with overlay, then navigate as soon as it resolves
      setIsProfileLoading(true)
      try {
        const profile = await getProProfile(arg, true).unwrap()
        preloadProImages(profile as unknown as ProType) // images load during the transition
        goToProfile()
      } catch (e) {
        setErrorModalVisible(true)
      } finally {
        setIsProfileLoading(false)
      }
    },
    [
      navigation,
      categoryId,
      getProProfile,
      preloadProImages,
      isFoodCategory,
      serviceId,
      categoryName,
      address,
    ]
  )

  const pros = data?.data || []

  const handleContinue = () => {
    // A request at a fixed location goes on only with its venue: the
    // question flow opens again (on the venue step) when it was skipped or
    // closed without one.
    if (
      asksVenueNow &&
      venueFor(currentFixedLocationId, currentPlaceOfService) == null
    ) {
      setQuestionsOpenCount((c) => c + 1)
      setQuestionsVisible(true)
      return
    }

    // Resolve pro data now while we have it
    const proNames = selectedPros
      .map((id) => {
        const pro = pros.find((p) => p.id === id)
        return pro?.businessName || pro?.registeredName || `#${id}`
      })
      .join(", ")

    const prosInfo = selectedPros.map((id) => {
      const pro = pros.find((p) => p.id === id)
      return {
        id,
        name: pro?.businessName || pro?.registeredName || `#${id}`,
        photo: pro?.profilePhoto150 || pro?.profilePhoto,
        rating: pro?.reviewScore?.overallScore,
        reviewsCount: pro?.reviewScore?.reviewsCount,
        proType: (pro?.proType || "individual") as "individual" | "company",
      }
    })

    // Always go to ServiceRequestDetailsScreen — it handles both
    // unanswered questions AND the mandatory date/time step
    navigation.navigate("ServiceRequestDetailsScreen", {
      categoryId,
      categoryName,
      serviceId,
      selectedProIds: selectedPros,
      selectedProNames: proNames,
      selectedProsInfo: prosInfo,
      address,
      placeOfService: currentPlaceOfService,
      fixedLocationId: venueFor(currentFixedLocationId, currentPlaceOfService),
      // ALL answers, filter ones included: Details must not re-ask questions
      // the customer already answered pre-selection (re-asking let them flip
      // a filter answer to something the selected pro doesn't serve), and the
      // created job should record filter answers — matching how reposted
      // jobs already behave.
      answeredQuestions: allAnswers,
    })
  }

  // Search impressions (My Performance): a card counts once it has been on
  // screen for 1 s under this search (services/searchImpressions). Only while
  // the list is really on screen: focused (the profile is a fullScreenModal on
  // top, so opening one blurs this), the questions-first gate down, no sheet
  // over it (question flow, job details, filters, service and address
  // search), and no refetch or profile overlay. The list stays mounted under
  // all of those and FlashList's viewability is geometry only, so without
  // this the top cards would count behind the question sheet.
  const isFocused = useIsFocused()
  const listOnScreen =
    isFocused &&
    questionsSettled &&
    !questionsVisible &&
    !allQuestionsVisible &&
    !filtersVisible &&
    !isSearchModalVisible &&
    !isAddressModalVisible &&
    !isRefetching &&
    !isProfileLoading
  const recordViewable = useSearchImpressions({
    searchId: data?.searchId,
    active: listOnScreen,
  })

  // FlashList v2 reports viewability by index and only when the set of
  // indices changes (ViewabilityHelper's lastReportedViewableIndices). A
  // refetch lands its new pros at the same indices, so without this the new
  // search's top cards would never be reported. recomputeViewableItems clears
  // what it last reported, so the list reports every viewable card again.
  const listRef = useRef<FlashListRef<ProType>>(null)
  useEffect(() => {
    listRef.current?.recomputeViewableItems()
  }, [data])

  // Strategy B: prefetch profiles of pros as they scroll into view, so they're
  // instant too. FlashList captures onViewableItemsChanged once and disallows
  // changing it, so the handler is a stable ref that calls the latest prefetch
  // logic (kept current via the effect below, so categoryId never goes stale).
  const prefetchVisibleRef = useRef<(items: ProType[]) => void>(() => {})
  useEffect(() => {
    prefetchVisibleRef.current = (items) =>
      items.forEach((p) => {
        prefetchProfile(
          { proId: p.id, serviceCategoryId: categoryId },
          { ifOlderThan: 120 }
        )
        preloadProImages(p)
        // Food: warm each menu as its card scrolls into view (Strategy B for menus)
        if (isFoodCategory) {
          prefetchMenu(
            { proId: p.id, serviceCategoryId: categoryId },
            { ifOlderThan: 120 }
          )
        }
      })
  }, [
    prefetchProfile,
    categoryId,
    preloadProImages,
    isFoodCategory,
    prefetchMenu,
  ])

  // The same report feeds the search impressions (no second viewability
  // config: the tracker adds its 800 ms to this one's 200 ms).
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const items = viewableItems
        .map((v) => v.item)
        .filter(Boolean) as ProType[]
      prefetchVisibleRef.current(items)
      recordViewable(items.map((p) => p.id))
    }
  ).current

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 200,
  }).current

  const renderItem = useCallback(
    ({ item, index }: { item: ProType; index: number }) => {
      return (
        <ProCard
          pro={item}
          isSelected={selectedPros.includes(item.id)}
          onSelect={handleToggleSelect}
          onMessage={handleMessage}
          onPressProfile={handlePressProfile}
          tourTarget={index === 0 ? tourTarget : undefined}
          foodMode={isFoodCategory}
          onViewMenu={handleViewMenu}
        />
      )
    },
    [
      selectedPros,
      handleToggleSelect,
      handleMessage,
      handlePressProfile,
      isFoodCategory,
      handleViewMenu,
      tourTarget,
    ]
  )

  return (
    <View style={[atoms.flex_1, styles.screenBg]}>
      {/* White status bar area */}
      <View
        style={{
          backgroundColor: color.surface.screen,
          paddingTop: insets.top,
        }}
      />
      <DmView style={atoms.flex_1}>
        {/* Header */}
        <DmView
          style={[
            atoms.flex_row,
            atoms.items_center,
            atoms.px_16,
            atoms.py_10,
            styles.row,
          ]}
        >
          {/* The chevron at its box's start, its ink 8 in: pulled back 8 it is
              on the 16 gutter, as ScreenHeader draws it. */}
          <DmView
            style={[styles.iconWrap, styles.chevronWrap, atoms.justify_center]}
            hitSlop={HIT_SLOP_DEFAULT}
            onPress={handleGoBack}
          >
            <ChevronLeftIcon
              color={colors.red}
              style={isAr ? { transform: [{ rotate: "180deg" }] } : undefined}
            />
          </DmView>
          {/* Search pill */}
          <DmView
            style={[
              atoms.flex_1,
              atoms.flex_row,
              atoms.items_center,
              styles.row2,
              atoms.mx_8,
              atoms.px_12,
              styles.searchPill,
            ]}
            onPress={() => setSearchModalVisible(true)}
          >
            <SearchIcon width={14} height={14} />
            <Text
              size={13}
              weight="medium"
              leading="tight"
              numberOfLines={1}
              style={[atoms.ml_6, { flexShrink: 1 }]}
            >
              {categoryName}
            </Text>
            <Text size={13} leading="tight" numberOfLines={1}>
              {" • "}
              {address?.city || address?.governorate || ""}
            </Text>
          </DmView>
          <DmView style={[atoms.flex_row, atoms.items_center]}>
            <DmView
              onPress={() => {
                setFiltersOpenCount((c) => c + 1)
                setFiltersVisible(true)
              }}
              style={[
                styles.iconWrap,
                atoms.items_center,
                atoms.justify_center,
              ]}
              hitSlop={HIT_SLOP_DEFAULT}
            >
              <FilterSlidersIcon width={22} height={22} color={colors.black} />
            </DmView>
          </DmView>
        </DmView>

        {/* Job details banner + matches heading */}
        <DmView style={[atoms.px_16, atoms.pt_14, atoms.pb_8, styles.row]}>
          {totalQuestions > 0 && !isFoodCategory && (
            <DmView
              onPress={() => {
                setAllQuestionsOpenCount((c) => c + 1)
                setAllQuestionsVisible(true)
              }}
              style={[atoms.flex_row, atoms.items_center, atoms.mb_12]}
            >
              <JobDetailsIcon width={18} height={18} color={colors.red} />
              <Text
                size={13}
                weight="semibold"
                leading="tight"
                color="brand"
                style={atoms.ml_6}
              >
                {t("job_details_added", {
                  answered: answeredCount,
                  total: totalQuestions,
                })}
              </Text>
            </DmView>
          )}
          {pros.length > 0 && (
            <Text size={20} weight="semibold" leading="tight">
              {pros.length}{" "}
              {isFoodCategory
                ? foodFulfillment === "pickup"
                  ? t("available_for_pickup")
                  : foodFulfillment === "delivery"
                    ? t("available_for_delivery")
                    : t("available_pros")
                : t("matches_based_on_answers")}
            </Text>
          )}
        </DmView>

        {/* Content */}
        {isLoading && !pros.length ? (
          <DmView style={atoms.flex_1}>
            <LoadingOverlay />
          </DmView>
        ) : !isRefetching && (isError || pros.length === 0) ? (
          <DmView
            style={[
              atoms.flex_1,
              atoms.items_center,
              atoms.justify_center,
              atoms.px_24,
            ]}
          >
            <Text size={14} weight="bold" align="center">
              {t("no_pros_found")}
            </Text>
            <Text
              size={13}
              leading="normal"
              color="secondary"
              align="center"
              style={atoms.mt_6}
            >
              {t("no_pros_found_descr")}
            </Text>
          </DmView>
        ) : (
          <FlashList
            ref={listRef}
            data={pros}
            renderItem={renderItem}
            keyExtractor={(item) => String(item.id)}
            extraData={selectedPros}
            // flash-list v2 removed estimatedItemSize and dropped `size` from
            // overrideItemLayout's layout object (it is { span } now) — v2 measures
            // item heights itself, so the old estimate is not just unnecessary, it
            // no longer type-checks. estimateProCardHeight existed only to feed it
            // and has been deleted with it.
            contentContainerStyle={{
              paddingTop: 12,
              paddingBottom:
                CONTINUE_TOP +
                controls.button.lg +
                bottom.footer +
                SCROLL_END_GAP,
            }}
            showsVerticalScrollIndicator={false}
            // FlashList renders its own ScrollView, so the App* wrappers in
            // components/scroll cannot cover it. This is a plain prop because
            // FlashListProps extends ScrollViewProps (FlashListProps.d.ts:21) —
            // that declaration IS the public contract, and it is type-checked.
            // NOT overrideProps: that is typed `object` and its own doc says it is
            // "for debugging and exception use cases".
            // The runtime route is worth knowing though, because it is indirect:
            // the prop is not in FlashList.js:382's destructure, so it rides
            // restProps onto ProgressiveListView (:392) and reaches the ScrollView
            // only because recyclerlistview spreads unknown props two levels down.
            // RE-VERIFY THIS AT THE flash-list v2 BUMP — v2 dropped recyclerlistview
            // entirely, so the path changes even if the declared contract does not.
            {...overscroll({}, false)}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
          />
        )}
      </DmView>

      {/* Continue button - absolute, slides up from bottom */}
      {/* Shortlist-updated toast: selected pros that stopped matching were
          just removed — say it, don't let them wonder. Slides up in, slides
          down out. */}
      {shortlistNotice && (
        <Animated.View
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: CONTINUE_TOP + controls.button.lg + bottom.footer + 16,
            zIndex: 50,
            opacity: noticeAnim,
            transform: [
              {
                translateY: noticeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [16, 0],
                }),
              },
            ],
          }}
          pointerEvents="none"
        >
          <DmView
            style={[
              styles.shortlistUpdatedNoticeWrap,
              atoms.px_14,
              atoms.py_10,
              { backgroundColor: "rgba(28,25,23,0.92)" },
            ]}
          >
            <Text size={12} weight="semibold" color="inverse" align="center">
              {t("shortlist_updated_notice")}
            </Text>
          </DmView>
        </Animated.View>
      )}
      {showContinue && (
        <Animated.View
          style={[
            styles.continueContainer,
            {
              paddingBottom: bottom.footer,
              transform: [
                {
                  translateY: slideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [150, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Button
            title={t("continue")}
            onPress={handleContinue}
            size="lg"
            shape="r5"
            label="sm"
            labelWeight="semibold"
          />
        </Animated.View>
      )}

      <SearchLocationModal
        isVisible={isSearchModalVisible}
        currentCategoryName={categoryName}
        currentAddress={address}
        onSelectService={handleSelectService}
        onChangeLocation={handleChangeLocation}
        onClose={() => setSearchModalVisible(false)}
      />

      <AddressSelectionModal
        isVisible={isAddressModalVisible}
        onClose={() => setAddressModalVisible(false)}
        onSelectAddress={handleSelectNewAddress}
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

      {/* Refetching overlay — over existing results */}
      {isRefetching && (
        <DmView style={StyleSheet.absoluteFill}>
          <LoadingOverlay />
        </DmView>
      )}

      {/* Loading overlay when navigating to profile */}
      {isProfileLoading && (
        <DmView style={StyleSheet.absoluteFill}>
          <LoadingOverlay />
        </DmView>
      )}

      {/* "Questions first" gate — swallows all touches until the question flow
          has presented or been ruled out. On the warm path (cache prefetched by
          SubCategories/SearchAnimation) it's invisible for just the push
          animation; on a cold cache it shows a spinner while the service
          payload loads; if that fetch failed it offers a retry instead of
          silently never asking. System back (edge-swipe / hardware) still
          works — the gate only blocks in-screen touches. */}
      {!questionsSettled && (
        <DmView
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={() => true}
        >
          {isServiceError ? (
            <DmView
              style={[
                atoms.flex_1,
                styles.row,
                atoms.items_center,
                atoms.justify_center,
                atoms.px_40,
              ]}
            >
              <Text size={14} weight="medium" color="secondary" align="center">
                {t("an_error_occurred")}
              </Text>
              <DmView
                style={[atoms.mt_10, atoms.px_12, atoms.py_6]}
                onPress={() => refetchService()}
                accessibilityRole="button"
              >
                <Text size={14} weight="semibold" color="brand">
                  {t("try_again")}
                </Text>
              </DmView>
            </DmView>
          ) : !serviceData ? (
            <LoadingOverlay />
          ) : null}
        </DmView>
      )}
      <ErrorModal
        isVisible={isErrorModalVisible}
        onClose={() => setErrorModalVisible(false)}
        descr={t("an_error_occurred")}
      />

      {/* First-time question flow — native push-back sheet, both platforms */}
      <QuestionFlowSheet
        visible={questionsVisible}
        contentKey={questionsOpenCount}
        onClose={() => setQuestionsVisible(false)}
        categoryName={categoryName}
        placeOfServiceOptions={placeOfServiceOptions}
        customerQuestions={customerQuestions}
        initialAnswers={allAnswers}
        initialPlaceOfService={currentPlaceOfService}
        fixedLocations={category?.fixedLocations}
        initialFixedLocationId={currentFixedLocationId}
      />

      {/* Job-details editor — native push-back sheet, both platforms */}
      <AllQuestionsSheet
        visible={allQuestionsVisible}
        contentKey={allQuestionsOpenCount}
        onClose={() => setAllQuestionsVisible(false)}
        categoryName={categoryName}
        placeOfServiceOptions={placeOfServiceOptions}
        customerQuestions={customerQuestions}
        initialAnswers={allAnswers}
        initialPlaceOfService={currentPlaceOfService}
        fixedLocations={category?.fixedLocations}
        initialFixedLocationId={currentFixedLocationId}
        onApply={handleAllQuestionsDismiss}
      />

      {/* Filters — native push-back sheet, both platforms */}
      <FiltersSheet
        visible={filtersVisible}
        contentKey={filtersOpenCount}
        onClose={() => setFiltersVisible(false)}
        currentPlaceOfService={currentPlaceOfService}
        isFoodCategory={isFoodCategory}
        foodMode={foodFulfillment}
        initialFilters={currentFilters}
        refinementFilters={refinementFilters}
        initialRefinementOptionIds={refinementFilterOptionIds}
        initialRanges={rangeFilters}
        upfrontSelections={upfrontSelections}
        onApply={handleFiltersDismiss}
      />

      {/* The "best deal" tip, over the first card. Tapping the dim does
          nothing (as before); Got it, or Android back, closes it. */}
      <CoachMark
        visible={tipOpen}
        target={tourTarget}
        onDismiss={closeTip}
        placement="below"
        // The tooltip's arrow icon points up into the card, so it overlaps the
        // card's bottom edge: rn-tourguide put it 13 under the hole and pulled
        // it up 70 (marginTop), which nets to -55.
        gap={-55}
        borderRadius={22}
        padding={2}
      >
        <TooltipComponent handleStop={closeTip} />
      </CoachMark>
    </View>
  )
}

const ProsListingScreen: React.FC<Props> = (props) => {
  // The screen's outer fill. It is what rn-tourguide's provider drew round the
  // screen, kept as a plain View so the host tree (and its frozen parity
  // proofs) stays the one the tour library produced.
  return (
    <View style={styles.root}>
      <ProsListingContent {...props} />
    </View>
  )
}

export default ProsListingScreen
