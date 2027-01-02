import { describe, expect, it } from "@jest/globals"

import {
  copy,
  openScreen,
  pressIcon,
  pressText,
  pressTitled,
  rowsByPlatform,
  typeInto,
  wait,
  type Step,
} from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { DATA, urlOf } from "testing/screenKit/fixtures/api"
import { ADDRESS, ROUTE_PARAMS } from "testing/screenKit/fixtures/routes"
import {
  CATEGORY_FOOD,
  SERVICE_FOOD,
} from "testing/screenKit/fixtures/entities"
import { pressContaining } from "testing/pressContaining"
import { PARITY_MATRIX, type ParityEnv } from "testing/hostTreeParity"

import { SERVICE_FOOD_FILTERS, SERVICE_RICH } from "../__fixtures__/discover"

const load = () => require("../ProsListingScreen")

const SAVED = { address: "3 Nile Corniche", lat: "30.0626", lon: "31.2197" }

const words = (env: ParityEnv, en: string, ar: string) =>
  env.language === "ar" ? ar : en

const filtersIcon: Step = (root) =>
  pressIcon(root, { icon: "svg:filter-sliders" })
const showResults: Step = (root, env) =>
  pressTitled(root, copy(env, "show_results"))

const ANSWERED_AND_FILTERED: Step[] = [
  (root, env) => pressContaining(root, copy(env, "at_my_location")),
  (root, env) => pressText(root, copy(env, "next"), { nth: 0 }),
  (root, env) => pressContaining(root, words(env, "Repair", "إصلاح")),
  (root, env) => pressText(root, copy(env, "next"), { nth: 1 }),
  (root, env) => pressContaining(root, words(env, "The tap", "الصنبور")),
  (root, env) => pressText(root, copy(env, "next"), { nth: 2 }),
  (root) => typeInto(root, 0, "Under the sink."),
  wait(600),
  (root, env) => pressText(root, copy(env, "done"), { nth: 0 }),
  wait(1000),
  filtersIcon,
  (root, env) =>
    pressText(root, words(env, "Ideal Standard", "ايديال ستاندرد")),
  (root, env) => pressText(root, copy(env, "individual")),
  (root) => pressText(root, "4+ ★"),
  (root) => typeInto(root, 0, "250"),
  (root) => typeInto(root, 1, "700"),
  showResults,
  wait(1000),
]

const PICKUP_AND_CUISINE: Step[] = [
  filtersIcon,
  (root, env) => pressText(root, copy(env, "pickup")),
  (root, env) => pressText(root, words(env, "Italian", "إيطالي")),
  showResults,
  wait(1000),
]

const FROM_THE_SHEET = (pill: string): Step[] => [
  (root) => pressText(root, pill),
  wait(600),
  (root) => pressContaining(root, ADDRESS.address!),
  wait(600),
  (root) => pressContaining(root, SAVED.address),
  wait(1000),
]

const LISTINGS = {
  "a service with answers, filters and ranges": {
    service: SERVICE_RICH,
    params: { placeOfService: undefined },
    steps: ANSWERED_AND_FILTERED,
    pill: "Plumbing • Dokki",
    asked: {
      placeOfService: ["proToCustomer"],
      "filterOptionsIds[]": ["9011", "9022"],
      "filterRanges[]": ["91:250:700"],
      proType: ["individual"],
      minRating: ["4"],
    },
  },
  "food, with pickup and a cuisine": {
    service: SERVICE_FOOD_FILTERS,
    params: {
      categoryId: CATEGORY_FOOD.id,
      categoryName: CATEGORY_FOOD.nameEn,
      serviceId: SERVICE_FOOD.id,
      placeOfService: undefined,
    },
    steps: PICKUP_AND_CUISINE,
    pill: `${CATEGORY_FOOD.nameEn} • Dokki`,
    asked: {
      placeOfService: ["pickup"],
      "filterOptionsIds[]": ["9112"],
      sortBy: ["distance"],
    },
  },
}
type Listing = keyof typeof LISTINGS

const open = (env: ParityEnv, listing: Listing) =>
  openScreen(load, {
    ...screenState("data"),
    api: { ...DATA, getServiceById: { data: LISTINGS[listing].service } },
    lang: env.language,
    platform: env.platform,
    route: {
      name: "ProsListingScreen",
      params: {
        ...(ROUTE_PARAMS.ProsListingScreen as object),
        ...LISTINGS[listing].params,
      },
    },
  })

type Session = Awaited<ReturnType<typeof open>>

const run = async (session: Session, env: ParityEnv, steps: Step[]) => {
  for (const step of steps) {
    await session.act(() => step(session.root, env), step.settleMs)
  }
}

const lists = (session: Session) =>
  session
    .requests()
    .filter((request) => request.endpoint === "getProsForCategory")
    .map((request) => {
      const [path, query] = urlOf(request.args).split("?")
      const params = new URLSearchParams(query)
      return {
        path,
        params: Object.fromEntries(
          [...new Set(params.keys())].map((key) => [key, params.getAll(key)])
        ),
      }
    })

const rows = rowsByPlatform(
  (Object.keys(LISTINGS) as Listing[]).map((listing) => ({ listing })),
  PARITY_MATRIX
)

const movedOnly = (session: Session, listing: Listing, before: number) => {
  const all = lists(session)
  const last = all[before - 1]
  expect(last.params).toMatchObject(LISTINGS[listing].asked)
  expect(all.slice(before)).toEqual([
    {
      path: last.path,
      params: {
        ...last.params,
        "customerAddress[latitude]": [SAVED.lat],
        "customerAddress[longitude]": [SAVED.lon],
      },
    },
  ])
}

describe("ProsListingScreen: a new address", () => {
  it.each(rows)(
    "picked in the address sheet keeps what the customer set: $listing [$env.language $env.platform]",
    async ({ listing, env }) => {
      const session = await open(env, listing)
      try {
        await run(session, env, LISTINGS[listing].steps)
        const before = lists(session).length
        await run(session, env, FROM_THE_SHEET(LISTINGS[listing].pill))
        movedOnly(session, listing, before)
      } finally {
        session.unmount()
      }
    }
  )

  it.each(rows)(
    "changed in checkout keeps what the customer set: $listing [$env.language $env.platform]",
    async ({ listing, env }) => {
      const session = await open(env, listing)
      try {
        await run(session, env, LISTINGS[listing].steps)
        const before = lists(session).length
        await session.act(() => {
          const { setBrowsingAddress } = require("store/cart/slice")
          session.store.dispatch(
            setBrowsingAddress({
              address: SAVED.address,
              city: "Zamalek",
              governorate: "Cairo",
              coords: { lat: Number(SAVED.lat), lon: Number(SAVED.lon) },
            })
          )
        }, 1000)
        movedOnly(session, listing, before)
      } finally {
        session.unmount()
      }
    }
  )
})
