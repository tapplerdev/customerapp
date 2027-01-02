/* eslint-disable global-require, @typescript-eslint/no-var-requires --
   the kit loads each render's modules in the render's registry. */
import { describe, expect, it, jest } from "@jest/globals"
import type { ReactTestInstance } from "react-test-renderer"

import {
  copy,
  deliverHeldDismiss,
  fields,
  holdModalDismiss,
  openScreen,
  presentedSheets,
  pressIcon,
  pressText,
  pressTitled,
  renderScreen,
  routeKey,
  rowsByPlatform,
  typeInto,
  type BackendFixtures,
  type RenderScreenOptions,
} from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { DATA, SERVER_ERROR } from "testing/screenKit/fixtures/api"
import { CHAT, JOB_FOOD } from "testing/screenKit/fixtures/entities"
import {
  PARITY_MATRIX,
  expectParity,
  parityName,
  type ParityEnv,
} from "testing/hostTreeParity"
import { pressContaining } from "testing/pressContaining"
import type { ChatMessageType, ChatPreviewType } from "types/chat"

import {
  ATTACHMENTS,
  DATES_AND_TEXT,
  DIRECT,
  ENDED,
  FOOD,
  FOOD_DELIVERED,
  FOOD_PICKUP,
  FOOD_PICKUP_JOB,
  JOB_DETAILS,
  LONG_THREAD,
  NO_PHOTO,
  ORDER_KIND_EVENTS,
  SYSTEM_EVENTS,
  THREAD,
  WITH_OFFER,
  WITH_OFFER_60000,
} from "../__fixtures__/chat"
import { spyOnKeyboard } from "../__fixtures__/keyboard"

/*
 * MessagesDetailsScreen (a conversation), captured before its conversion:
 * what the thread draws (text over three days, photos of every count, a
 * document and locations, every system line, empty: a thread still loading draws
 * the same as an empty one, so it has no row of its own), the header
 * (a direct chat, a request with an offer, an ended one with its repost
 * strip, a food order, a pro with no photo), the composer at three bottom
 * insets, and a customer who has typed or has the keyboard up. Then each
 * thing a customer presses: the sheets (attachments, with photos picked;
 * My request; the ••• menu, then cancel, yes, and the reasons), the offer pill's
 * history sheet, the scroll-down button, a send that is blocked, fails or
 * goes, the header, the back chevron.
 *
 * #532 groups thousands: a request with an offer of 60000 (the header's offer
 * strip, and the request sheet's offer pill) has rows of its own, added
 * beside the others, which don't change.
 */

const load = () => require("../MessagesDetailsScreen")

/** The food order's details, as the screen's glance sheet fetches them. */
const JOB_FOOD_DETAILS = JOB_FOOD

type Case = {
  name: string
  preview: ChatPreviewType
  messages?: ChatMessageType[] | "loading"
  api?: BackendFixtures
  insets?: { bottom: number }
  window?: { width: number; height: number }
}

/** What the backend answers for a preview and its thread. */
const apiFor = (
  preview: ChatPreviewType,
  messages: ChatMessageType[] | "loading" = THREAD,
  extra: BackendFixtures = {}
): BackendFixtures => ({
  ...DATA,
  // The screen prefers the live chat list's entry over the route's.
  getChats: { data: { data: [preview] } },
  getChatMessages:
    messages === "loading"
      ? "loading"
      : (args: unknown) => {
          const page = Number(
            /[?&]page=(\d+)/.exec(JSON.stringify(args))?.[1] ?? 1
          )
          return {
            data: {
              data: page === 1 ? messages : [],
              page,
              perPage: 20,
              total: messages.length,
            },
          }
        },
  getCustomerJobDetails: { data: JOB_DETAILS },
  ...extra,
})

const SMALL_PHONE = { width: 390, height: 844 }
const CASES: Case[] = [
  { name: "direct chat", preview: DIRECT },
  { name: "request with an offer", preview: WITH_OFFER },
  { name: "ended request", preview: ENDED },
  { name: "food order", preview: FOOD },
  { name: "no photo, no last seen", preview: NO_PHOTO },
  { name: "empty thread", preview: WITH_OFFER, messages: [] },
  {
    name: "text over three days",
    preview: WITH_OFFER,
    messages: DATES_AND_TEXT,
  },
  { name: "attachments", preview: DIRECT, messages: ATTACHMENTS },
  { name: "system lines", preview: FOOD, messages: SYSTEM_EVENTS },
  {
    name: "system lines, a delivery order",
    preview: FOOD,
    messages: ORDER_KIND_EVENTS,
    api: apiFor(FOOD, ORDER_KIND_EVENTS, {
      getCustomerJobDetails: { data: JOB_FOOD_DETAILS },
    }),
  },
  {
    name: "system lines, a pickup order",
    preview: FOOD_PICKUP,
    messages: ORDER_KIND_EVENTS,
    api: apiFor(FOOD_PICKUP, ORDER_KIND_EVENTS, {
      getCustomerJobDetails: { data: FOOD_PICKUP_JOB },
    }),
  },
  {
    name: "system lines, a service request moderated",
    preview: WITH_OFFER,
    messages: [ORDER_KIND_EVENTS[3], ORDER_KIND_EVENTS[4]],
  },
  {
    name: "attachments, small phone",
    preview: DIRECT,
    messages: ATTACHMENTS,
    window: SMALL_PHONE,
  },
  {
    name: "text, small phone",
    preview: WITH_OFFER,
    messages: DATES_AND_TEXT,
    window: SMALL_PHONE,
  },
  {
    name: "no bottom inset",
    preview: WITH_OFFER,
    insets: { bottom: 0 },
  },
  {
    name: "bottom inset 48",
    preview: WITH_OFFER,
    insets: { bottom: 48 },
  },
  {
    name: "request with a 60000 offer, #532 commas",
    preview: WITH_OFFER_60000,
  },
]
// A window is part of a registry: keep a window's rows together.
const ordered = [
  ...CASES.filter((c) => !c.window),
  ...CASES.filter((c) => c.window),
]
const rows = rowsByPlatform(ordered, PARITY_MATRIX)

const options = (c: Case, env: ParityEnv): RenderScreenOptions => ({
  ...screenState("data"),
  api: c.api ?? apiFor(c.preview, c.messages),
  lang: env.language,
  platform: env.platform,
  route: { name: "MessagesDetailsScreen", params: { chatPreview: c.preview } },
  ...(c.insets ? { insets: c.insets } : {}),
  ...(c.window ? { window: c.window } : {}),
})

/*
 * The rows that show a pop-up with shared MainModal's own buttons were
 * captured again on a8c369b, when those buttons became shared's ModalButtons
 * (a full-width 44pt single, a pair of 40pt halves). Every other row is as it
 * was.
 */
describe("MessagesDetailsScreen, captured from the unconverted code", () => {
  it.each(rows)("$name [$env.language $env.platform]", async (c) => {
    expectParity(
      parityName(c.name, c.env),
      await renderScreen(load, options(c, c.env))
    )
  })
})

const envs = rowsByPlatform([{}], PARITY_MATRIX)
const open = (c: Case, env: ParityEnv, loader = load) =>
  openScreen(loader, options(c, env))
const byName = (name: string) => CASES.find((c) => c.name === name)!
const WITH_OFFER_CASE = byName("request with an offer")

const find = (
  root: ReactTestInstance,
  predicate: (n: ReactTestInstance) => boolean
) => root.findAll(predicate, { deep: false })
const requests = (
  session: Awaited<ReturnType<typeof open>>,
  endpoint: string
) => session.requests().filter((r) => r.endpoint === endpoint)
const dots = (root: ReactTestInstance) => {
  const found = find(
    root,
    (n) =>
      typeof n.props.onPress === "function" &&
      typeof n.type !== "string" &&
      (n.props.hitSlop as { top?: number } | undefined)?.top === 12
  )
  expect(found).toHaveLength(1)
  return found[0]
}
// The composer's + draws two bars and no words: with the pro's photo in the
// header the icon-only controls are the back chevron, the ••• (four views),
// the photo and the + (three views).
// Whether the confirm modal (MainModal, titled) is asked to be visible: on iOS
// the kit's modal stays in the tree after it is told to hide (its hide
// animation never completes under the fake clock), so a press on No or Yes
// shows in this prop and not always in the tree.
const confirmVisible = (root: ReactTestInstance, env: ParityEnv) => {
  const found = find(
    root,
    (n) =>
      typeof n.type !== "string" &&
      n.props.title === copy(env, "are_you_sure_cancel") &&
      typeof n.props.isVisible === "boolean"
  )
  expect(found).toHaveLength(1)
  return found[0].props.isVisible as boolean
}
const plus = (root: ReactTestInstance) => pressIcon(root, { nth: 3 })

describe("MessagesDetailsScreen, the composer", () => {
  it.each(envs)(
    "typed text enables Send, which sends it and shows the bubble at once [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env)
      try {
        await session.act(() => {
          typeInto(session.root, 0, "On my way")
        })
        expectParity(parityName("typed", env), session.tree())
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:sendArrow" })
        })
        // sendMessage has no answer here: the bubble is the optimistic one.
        expect(requests(session, "sendMessage")).toHaveLength(1)
        expect(requests(session, "sendMessage")[0].args).toMatchObject({
          method: "POST",
          body: { text: "On my way" },
        })
        expectParity(parityName("sent, optimistic bubble", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "a refused send brings the text back with the banner, which a tap dismisses [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(
        {
          ...WITH_OFFER_CASE,
          api: apiFor(WITH_OFFER, THREAD, { sendMessage: SERVER_ERROR }),
        },
        env
      )
      try {
        await session.act(() => {
          typeInto(session.root, 0, "On my way")
        })
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:sendArrow" })
        })
        expectParity(parityName("send failed", env), session.tree())
        await session.act(() => {
          pressContaining(session.root, copy(env, "tap_to_dismiss"))
        })
        expectParity(parityName("banner dismissed", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "a message the community rules block opens the blocked sheet [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env)
      try {
        await session.act(() => {
          typeInto(session.root, 0, "what the fuck")
        })
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:sendArrow" })
        })
        expect(requests(session, "sendMessage")).toHaveLength(0)
        expectParity(parityName("blocked", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the keyboard swaps the bar's bottom padding for 12 [$env.language $env.platform]",
    async ({ env }) => {
      const keyboard = spyOnKeyboard(load)
      const event =
        env.platform === "android" ? "keyboardDidShow" : "keyboardWillShow"
      const session = await open(WITH_OFFER_CASE, env, keyboard.loader)
      try {
        expect(typeof keyboard.handlers[event]).toBe("function")
        await session.act(() => {
          keyboard.handlers[event]()
        })
        expectParity(parityName("keyboard up", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )
})

// Photos the camera roll holds, for the attachment sheet's strip. The loader
// sets them in the row's registry before the screen loads.
const PHOTOS = [1, 2, 3].map((n) => `file:///parity/roll${n}.jpg`)
const withCameraRoll = () => {
  const { CameraRoll } = require("@react-native-camera-roll/camera-roll")
  CameraRoll.getPhotos = () =>
    Promise.resolve({
      edges: PHOTOS.map((uri) => ({ node: { image: { uri } } })),
      page_info: { has_next_page: false },
    })
  return load()
}
const photoTile = (root: ReactTestInstance, uri: string) => {
  const found = find(
    root,
    (n) =>
      typeof n.props.onPress === "function" &&
      typeof n.type !== "string" &&
      n.findAll(
        (inner) =>
          (inner.type as unknown) === "Image" && inner.props.source?.uri === uri
      ).length > 0
  )
  expect(found).toHaveLength(1)
  return found[0]
}

describe("MessagesDetailsScreen, the sheets", () => {
  it.each(envs)(
    "+ opens the attachment sheet, photos can be picked and taken off again [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env, withCameraRoll)
      try {
        await session.act(() => {
          plus(session.root)
        }, 400)
        expectParity(parityName("attachment sheet", env), session.tree())
        await session.act(() => {
          photoTile(session.root, PHOTOS[0]).props.onPress()
          photoTile(session.root, PHOTOS[2]).props.onPress()
        })
        expectParity(parityName("two photos picked", env), session.tree())
        // The pending strip's own X takes the first one off again.
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:close", nth: 0 })
        })
        expectParity(parityName("one photo left", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "Upload file takes a document into the composer, which can be taken off [$env.language $env.platform]",
    async ({ env }) => {
      const withPicker = () => {
        const documents = require("@react-native-documents/picker")
        documents.pick = () =>
          Promise.resolve([
            {
              uri: "file:///parity/quote.pdf",
              type: "application/pdf",
              name: "quote.pdf",
            },
          ])
        return withCameraRoll()
      }
      const session = await open(WITH_OFFER_CASE, env, withPicker)
      try {
        await session.act(() => {
          plus(session.root)
        }, 400)
        await session.act(() => {
          pressContaining(session.root, copy(env, "upload_file"))
        })
        expectParity(parityName("document pending", env), session.tree())
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:close", nth: 0 })
        })
        expectParity(parityName("document taken off", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "Location goes to the address picker; the camera tile and View library open their pickers [$env.language $env.platform]",
    async ({ env }) => {
      const opened: string[] = []
      const withPickers = () => {
        const crop = require("react-native-image-crop-picker")
        crop.default.openCamera = () => {
          opened.push("camera")
          return new Promise(() => {})
        }
        crop.default.openPicker = () => {
          opened.push("library")
          return new Promise(() => {})
        }
        return withCameraRoll()
      }
      // Each control closes the sheet as it works: one session for each.
      const press = async (act: (root: ReactTestInstance) => void) => {
        const session = await open(WITH_OFFER_CASE, env, withPickers)
        try {
          await session.act(() => {
            plus(session.root)
          }, 400)
          await session.act(() => {
            act(session.root)
          }, 600)
          return session.navigation.actions
        } finally {
          session.unmount()
        }
      }
      await press((root) => pressText(root, copy(env, "view_library")))
      expect(opened).toEqual(["library"])
      // The camera tile draws the camera icon and nothing else.
      await press((root) => pressIcon(root, { icon: "svg:camera-icon" }))
      expect(opened).toEqual(["library", "camera"])
      const actions = await press((root) =>
        pressText(root, copy(env, "location"))
      )
      expect(actions).toMatchObject([
        { type: "NAVIGATE", payload: { name: "PickAddressScreen" } },
      ])
    }
  )

  // address:pick goes out on an app-wide bus, so a chat left underneath hears
  // an address picked for anything else (a search, a saved address,
  // checkout). Only the pick this chat's Location asked for is sent.
  it.each(envs)(
    "Location sends only the pick it opened, never another screen's, an unkeyed or a stale one [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env, withCameraRoll)
      try {
        const {
          addressEventBus,
        } = require("@tappler/shared/src/events/AddressBus")
        const key = routeKey(session.root)
        await session.act(() => {
          plus(session.root)
        }, 400)
        await session.act(() => {
          pressText(session.root, copy(env, "location"))
        }, 600)
        expect(session.navigation.actions).toMatchObject([
          {
            type: "NAVIGATE",
            payload: { name: "PickAddressScreen", params: { openerKey: key } },
          },
        ])

        await session.act(() => {
          // My saved addresses' Add, keyed with its own route key
          addressEventBus.emit("address:pick", {
            address: "7 Nile Street",
            city: "Giza",
            governorate: "Giza",
            coords: { lat: 30.0357, lon: 31.2316 },
            openerKey: "MySavedAddressesScreen-k3d9",
          })
          // One with no key (nothing current sends that), and a stale one
          addressEventBus.emit("address:pick", {
            coords: { lat: 30.1, lon: 31.3 },
          })
          addressEventBus.emit("address:pick", {
            coords: { lat: 30.1, lon: 31.3 },
            openerKey: `${key}-gone`,
          })
        }, 1000)
        expect(requests(session, "sendMessage")).toHaveLength(0)

        await session.act(() => {
          addressEventBus.emit("address:pick", {
            coords: { lat: 30.05, lon: 31.24 },
            openerKey: key,
          })
        }, 1000)
        expect(requests(session, "sendMessage")).toHaveLength(1)
        expect(requests(session, "sendMessage")[0].args).toMatchObject({
          method: "POST",
          body: { location: { latitude: 30.05, longitude: 31.24 } },
        })
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "on an ended request the attachment sheet is dimmed and dead [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(byName("ended request"), env, withCameraRoll)
      try {
        await session.act(() => {
          plus(session.root)
        }, 400)
        expectParity(parityName("attachment sheet, ended", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "a delivered food order keeps its attachments live [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(
        {
          ...byName("food order"),
          preview: FOOD_DELIVERED,
          api: apiFor(FOOD_DELIVERED),
        },
        env,
        withCameraRoll
      )
      try {
        await session.act(() => {
          plus(session.root)
        }, 400)
        expectParity(
          parityName("attachment sheet, delivered food", env),
          session.tree()
        )
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "My Request opens the request sheet, with its map [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env)
      try {
        await session.act(() => {
          pressContaining(session.root, copy(env, "my_request"))
        })
        expectParity(parityName("request sheet", env), session.tree())
        // Its close button.
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:close" })
        })
        expectParity(parityName("request sheet closed", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "My Request with an offer of 60000: the pill's amount grouped, #532 [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(
        byName("request with a 60000 offer, #532 commas"),
        env
      )
      try {
        await session.act(() => {
          pressContaining(session.root, copy(env, "my_request"))
        })
        expectParity(
          parityName("request sheet, a 60000 offer, #532 commas", env),
          session.tree()
        )
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the offer pill opens the offer history sheet [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env)
      try {
        await session.act(() => {
          pressContaining(session.root, `${copy(env, "offer")}150`)
        })
        expectParity(parityName("offer history", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the ••• menu: the sheet, then My request details, then Cancel through its two steps [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env)
      try {
        await session.act(() => {
          dots(session.root).props.onPress()
        })
        expectParity(parityName("menu", env), session.tree())
        await session.act(() => {
          pressContaining(session.root, copy(env, "my_request_details"))
        }, 800)
        expectParity(parityName("menu, details", env), session.tree())
      } finally {
        session.unmount()
      }
      const cancel = await open(WITH_OFFER_CASE, env)
      try {
        await cancel.act(() => {
          dots(cancel.root).props.onPress()
        })
        await cancel.act(() => {
          pressContaining(cancel.root, copy(env, "cancel_service_request"))
        }, 800)
        expectParity(parityName("cancel, are you sure", env), cancel.tree())
        expect(confirmVisible(cancel.root, env)).toBe(true)
        await cancel.act(() => {
          pressTitled(cancel.root, copy(env, "no"))
        }, 800)
        expect(confirmVisible(cancel.root, env)).toBe(false)
        expectParity(parityName("cancel, no", env), cancel.tree())
      } finally {
        cancel.unmount()
      }
      const yes = await open(WITH_OFFER_CASE, env)
      try {
        await yes.act(() => {
          dots(yes.root).props.onPress()
        })
        await yes.act(() => {
          pressContaining(yes.root, copy(env, "cancel_service_request"))
        }, 800)
        expect(confirmVisible(yes.root, env)).toBe(true)
        await yes.act(() => {
          pressTitled(yes.root, copy(env, "yes"))
        }, 1200)
        expect(confirmVisible(yes.root, env)).toBe(false)
        expectParity(parityName("cancel, yes", env), yes.tree())
      } finally {
        yes.unmount()
      }
    }
  )

  // Cancel all the way through: the menu, Cancel, Yes, a reason, Submit.
  const withCancel = (cancelJob: BackendFixtures[string]): Case => ({
    ...WITH_OFFER_CASE,
    api: apiFor(WITH_OFFER_CASE.preview, THREAD, { cancelJob }),
  })
  const cancelUpToSubmit = async (
    session: Awaited<ReturnType<typeof open>>,
    env: ParityEnv
  ) => {
    await session.act(() => {
      dots(session.root).props.onPress()
    })
    await session.act(() => {
      pressContaining(session.root, copy(env, "cancel_service_request"))
    }, 800)
    await session.act(() => {
      pressTitled(session.root, copy(env, "yes"))
    }, 3000)
    await session.act(() => {
      pressText(session.root, copy(env, "I hired a local pro"))
    })
  }
  const shown = (session: Awaited<ReturnType<typeof open>>) =>
    JSON.stringify(session.tree())

  it.each(envs)(
    "the menu's Cancel opens the confirm as soon as the menu has gone, and Yes the reasons once the confirm has [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env)
      try {
        await session.act(() => {
          dots(session.root).props.onPress()
        })
        await session.act(() => {
          pressContaining(session.root, copy(env, "cancel_service_request"))
        }, 100)
        expect(confirmVisible(session.root, env)).toBe(true)
        expect(shown(session)).toContain(copy(env, "are_you_sure_cancel"))
        await session.settle(3000)
        // On iOS the reasons wait for the end of the confirm's close (its
        // hide report, held back here while the fade would run).
        holdModalDismiss(true)
        await session.act(() => {
          pressTitled(session.root, copy(env, "yes"))
        })
        expect(confirmVisible(session.root, env)).toBe(false)
        if (env.platform === "ios") {
          expect(shown(session)).not.toContain(
            copy(env, "your_opinion_matters")
          )
        }
        await session.act(() => deliverHeldDismiss(session.root), 3000)
        expect(shown(session)).toContain(copy(env, "your_opinion_matters"))
      } finally {
        holdModalDismiss(false)
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "Cancel, then Submit: the request is cancelled with the reason, the reasons card closes and the chat stays [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(withCancel({ data: {} }), env)
      try {
        await cancelUpToSubmit(session, env)
        expect(shown(session)).toContain(copy(env, "your_opinion_matters"))
        await session.act(() => {
          pressTitled(session.root, copy(env, "submit"))
        }, 3000)
        const sent = requests(session, "cancelJob")
        expect(sent).toHaveLength(1)
        expect(JSON.stringify(sent[0].args)).toContain("I hired a local pro")
        expect(shown(session)).not.toContain(copy(env, "your_opinion_matters"))
        expect(shown(session)).not.toContain(copy(env, "an_error_occurred"))
        expect(session.navigation.actions).toEqual([])
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "Cancel, then Submit refused: the reasons card closes, then the error card says so, and OK closes it [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(withCancel(SERVER_ERROR), env)
      try {
        await cancelUpToSubmit(session, env)
        // The error waits for the reasons card to be gone: on iOS, the end of
        // its close (its hide report, held back here while the fade would
        // run).
        holdModalDismiss(true)
        await session.act(() => {
          pressTitled(session.root, copy(env, "submit"))
        })
        expect(requests(session, "cancelJob")).toHaveLength(1)
        if (env.platform === "ios") {
          expect(shown(session)).not.toContain(copy(env, "an_error_occurred"))
        }
        await session.act(() => deliverHeldDismiss(session.root), 3000)
        expect(shown(session)).not.toContain(copy(env, "your_opinion_matters"))
        expect(shown(session)).toContain(copy(env, "an_error_occurred"))
        await session.act(() => {
          pressTitled(session.root, copy(env, "OK"))
        }, 3000)
        expect(shown(session)).not.toContain(copy(env, "an_error_occurred"))
        expect(session.navigation.actions).toEqual([])
      } finally {
        holdModalDismiss(false)
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "an ended request's menu has no Cancel [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(byName("ended request"), env)
      try {
        await session.act(() => {
          dots(session.root).props.onPress()
        })
        expectParity(parityName("menu, ended", env), session.tree())
      } finally {
        session.unmount()
      }
    }
  )
})

describe("MessagesDetailsScreen, the list and the header", () => {
  it.each(envs)(
    "scrolling up shows the scroll-down button, which scrolls back [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(byName("text over three days"), env)
      const { FlatList } = require("react-native")
      const scrollToOffset = jest
        .spyOn(FlatList.prototype, "scrollToOffset")
        .mockImplementation(() => {})
      try {
        const list = find(
          session.root,
          (n) =>
            typeof n.props.onScroll === "function" && typeof n.type !== "string"
        )[0]
        await session.act(() => {
          list.props.onScroll({ nativeEvent: { contentOffset: { y: 400 } } })
        })
        expectParity(parityName("scroll-down button", env), session.tree())
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:chevron-down" })
        })
        expect(scrollToOffset).toHaveBeenCalledWith({
          offset: 0,
          animated: true,
        })
      } finally {
        scrollToOffset.mockRestore()
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "reaching the top of a full page asks for the next one and shows the spinner [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(
        {
          ...WITH_OFFER_CASE,
          messages: LONG_THREAD,
          api: apiFor(WITH_OFFER, LONG_THREAD),
        },
        env
      )
      try {
        const list = find(
          session.root,
          (n) =>
            typeof n.props.onEndReached === "function" &&
            typeof n.type !== "string"
        )[0]
        await session.act(() => {
          list.props.onEndReached()
        }, 200)
        expectParity(parityName("loading older", env), session.tree())
        expect(
          requests(session, "getChatMessages").some((r) =>
            JSON.stringify(r.args).includes("page=2")
          )
        ).toBe(true)
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the back chevron goes back [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env)
      try {
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:chevron-left" })
        })
        expect(session.navigation.actions).toMatchObject([{ type: "GO_BACK" }])
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the pro's name opens their profile once it has loaded [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env)
      try {
        await session.act(() => {
          pressContaining(session.root, CHAT.pro.registeredName)
        })
        expect(session.navigation.actions).toMatchObject([
          {
            type: "NAVIGATE",
            payload: {
              name: "ProProfileScreen",
              params: {
                proId: CHAT.pro.id,
                serviceCategoryId: CHAT.serviceCategoryId,
                source: "chat",
              },
            },
          },
        ])
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the ended strip's repost goes through the search animation [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(byName("ended request"), env)
      try {
        await session.act(() => {
          pressContaining(session.root, copy(env, "repost_request"))
        })
        expect(session.navigation.actions).toMatchObject([
          { type: "NAVIGATE", payload: { name: "SearchAnimationScreen" } },
        ])
      } finally {
        session.unmount()
      }
    }
  )
})

describe("MessagesDetailsScreen: the order's mode and kind in its system lines", () => {
  const thread = async (name: string, env: ParityEnv) => {
    const session = await open(byName(name), env)
    try {
      return JSON.stringify(session.tree())
    } finally {
      session.unmount()
    }
  }

  it.each(envs.map(({ env }) => env))(
    "a pickup order's last step reads picked up, a delivery's reads delivered [$language $platform]",
    async (env) => {
      const pickup = await thread("system lines, a pickup order", env)
      expect(pickup).toContain(copy(env, "food_order_picked_up"))
      expect(pickup).not.toContain(copy(env, "food_order_delivered"))
      expect(pickup).toContain(copy(env, "food_order_ready_for_pickup"))

      const delivery = await thread("system lines, a delivery order", env)
      expect(delivery).toContain(copy(env, "food_order_delivered"))
      expect(delivery).not.toContain(copy(env, "food_order_picked_up"))
    }
  )

  it.each(envs.map(({ env }) => env))(
    "a moderated order is not called a request; a moderated request still is [$language $platform]",
    async (env) => {
      const food = await thread("system lines, a delivery order", env)
      expect(food).toContain(copy(env, "food_order_cancelled_by_tappler_descr"))
      expect(food).not.toContain(copy(env, "job_cancelled_by_tappler"))

      const request = await thread(
        "system lines, a service request moderated",
        env
      )
      expect(request).toContain(copy(env, "job_cancelled_by_tappler"))
      expect(request).not.toContain(
        copy(env, "food_order_cancelled_by_tappler_descr")
      )
    }
  )

  it.each(envs.map(({ env }) => env))(
    "an expired order is not a job; an expired request still is [$language $platform]",
    async (env) => {
      const food = await thread("system lines, a delivery order", env)
      expect(food).toContain(copy(env, "food_order_expired"))
      expect(food).not.toContain(copy(env, "job_expired"))

      const request = await thread(
        "system lines, a service request moderated",
        env
      )
      expect(request).toContain(copy(env, "job_expired"))
      expect(request).not.toContain(copy(env, "food_order_expired"))
    }
  )

  it.each(envs.map(({ env }) => env))(
    "the accepted line no longer says it is being prepared [$language $platform]",
    async (env) => {
      const text = await thread("system lines, a delivery order", env)
      expect(text).toContain(copy(env, "food_order_accepted"))
      expect(copy(env, "food_order_accepted")).not.toMatch(/preparing|يحضّر/)
    }
  )
})

/*
 * The Idempotency-Key on a text send (be#416): one per attempt, reused when
 * the customer sends the failed text again unchanged (the composer gives it
 * back), so an attempt that did land is answered with the saved message.
 */
describe("MessagesDetailsScreen, the send's Idempotency-Key", () => {
  const keyOf = (request: { args: unknown }) =>
    (request.args as { headers?: Record<string, string> }).headers?.[
      "Idempotency-Key"
    ]
  const sendAgain = async (
    session: Awaited<ReturnType<typeof open>>,
    text?: string
  ) => {
    if (text !== undefined) {
      await session.act(() => {
        typeInto(session.root, 0, text)
      })
    }
    await session.act(() => {
      pressIcon(session.root, { icon: "svg:sendArrow" })
    })
  }

  it.each(envs)(
    "sending the failed text again reuses its key; edited text gets a new one [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(
        {
          ...WITH_OFFER_CASE,
          api: apiFor(WITH_OFFER, THREAD, { sendMessage: SERVER_ERROR }),
        },
        env
      )
      try {
        await sendAgain(session, "On my way")
        // The composer has the text back: Send again as it is.
        await sendAgain(session)
        await sendAgain(session, "On my way, 5 minutes")
        const sent = requests(session, "sendMessage")
        expect(sent).toHaveLength(3)
        expect(
          sent.map((r) => (r.args as { body: { text: string } }).body.text)
        ).toEqual(["On my way", "On my way", "On my way, 5 minutes"])
        expect(keyOf(sent[0])).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
        )
        expect(keyOf(sent[1])).toBe(keyOf(sent[0]))
        expect(keyOf(sent[2])).not.toBe(keyOf(sent[0]))
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "each new message gets its own key [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env)
      try {
        await sendAgain(session, "On my way")
        await sendAgain(session, "On my way")
        const sent = requests(session, "sendMessage")
        expect(sent).toHaveLength(2)
        expect(keyOf(sent[1])).not.toBe(keyOf(sent[0]))
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "sending the failed photo again reuses its key and its upload; another text gets a new key [$env.language $env.platform]",
    async ({ env }) => {
      let uploads = 0
      const session = await open(
        {
          ...WITH_OFFER_CASE,
          api: apiFor(WITH_OFFER, THREAD, {
            sendMessage: SERVER_ERROR,
            uploadFile: () => {
              uploads += 1
              return { data: { storageKey: `chat/photo-${uploads}.jpg` } }
            },
          }),
        },
        env,
        withCameraRoll
      )
      try {
        await session.act(() => {
          plus(session.root)
        }, 400)
        await session.act(() => {
          photoTile(session.root, PHOTOS[0]).props.onPress()
        })
        await sendAgain(session, "The sink")
        await sendAgain(session)
        expect(requests(session, "uploadFile")).toHaveLength(1)
        await sendAgain(session, "The tap")

        const sent = requests(session, "sendMessage")
        expect(
          sent.map((r) => (r.args as { body: { text: string } }).body)
        ).toEqual([
          { text: "The sink", files: ["chat/photo-1.jpg"] },
          { text: "The sink", files: ["chat/photo-1.jpg"] },
          { text: "The tap", files: ["chat/photo-2.jpg"] },
        ])
        expect(keyOf(sent[0])).toBeDefined()
        expect(keyOf(sent[1])).toBe(keyOf(sent[0]))
        expect(keyOf(sent[2])).toBeDefined()
        expect(keyOf(sent[2])).not.toBe(keyOf(sent[0]))
      } finally {
        session.unmount()
      }
    }
  )
})

describe("MessagesDetailsScreen, the photo permission", () => {
  const library = (env: ParityEnv) =>
    env.platform === "android"
      ? "android.permission.READ_MEDIA_IMAGES"
      : "ios.permission.PHOTO_LIBRARY"
  const openWith = async (env: ParityEnv, answer: "granted" | "blocked") => {
    let alert = jest.fn()
    const session = await openScreen(
      () => {
        alert = jest
          .spyOn(require("react-native").Alert, "alert")
          .mockImplementation(() => undefined) as typeof alert
        return load()
      },
      {
        ...options(WITH_OFFER_CASE, env),
        permissions: { [library(env)]: answer },
      }
    )
    const close = () => {
      alert.mockRestore()
      session.unmount()
    }
    const asked = () =>
      require("react-native-permissions").request.mock.calls.flat()
    return { session, asked, alert, close }
  }

  it.each(envs)(
    "opening a chat asks for none; its attachment sheet does [$env.language $env.platform]",
    async ({ env }) => {
      const { session, asked, close } = await openWith(env, "granted")
      try {
        expect(asked()).toEqual([])
        await session.act(() => {
          plus(session.root)
        }, 400)
        expect(asked()).toEqual([library(env)])
      } finally {
        close()
      }
    }
  )

  it.each(envs)(
    "a refusal opens the sheet and no card over it [$env.language $env.platform]",
    async ({ env }) => {
      const { session, asked, alert, close } = await openWith(env, "blocked")
      try {
        expect(alert).not.toHaveBeenCalled()
        await session.act(() => {
          plus(session.root)
        }, 400)
        expect(asked()).toContain(library(env))
        expect(presentedSheets(session.root)).toHaveLength(1)
        expect(alert).not.toHaveBeenCalled()
      } finally {
        close()
      }
    }
  )
})

/*
 * The in-app banner opens another chat by navigating to this screen with that
 * chat's params, and React Navigation 7 reuses the open screen rather than
 * pushing a new one. Nothing typed, picked or failed in the first chat may
 * reach the second: least of all the failed send's Idempotency-Key, which
 * would have the backend answer the second chat's send with the first
 * chat's saved message.
 */
describe("MessagesDetailsScreen, switching to another chat in place", () => {
  const OTHER_CHAT: ChatPreviewType = {
    ...WITH_OFFER,
    chat: { ...WITH_OFFER.chat, id: WITH_OFFER.chat.id + 1 },
  }
  const keyOf = (request: { args: unknown }) =>
    (request.args as { headers?: Record<string, string> }).headers?.[
      "Idempotency-Key"
    ]
  const urlOf = (request: { args: unknown }) =>
    (request.args as { url: string }).url
  /** The screen as the navigator renders it: its route and navigation. */
  const screenRoute = (root: ReactTestInstance) => {
    const found = root.findAll(
      (n) =>
        typeof n.type !== "string" &&
        n.props.route?.name === "MessagesDetailsScreen" &&
        typeof n.props.navigation?.navigate === "function"
    )
    expect(found.length).toBeGreaterThan(0)
    return found[0].props as {
      route: { key: string; params: { chatPreview: ChatPreviewType } }
      navigation: { navigate: (name: string, params: object) => void }
    }
  }
  /** What the banner does: navigate to the open screen with another chat. */
  const switchTo = async (
    session: Awaited<ReturnType<typeof open>>,
    preview: ChatPreviewType
  ) => {
    const before = screenRoute(session.root)
    await session.act(() => {
      before.navigation.navigate("MessagesDetailsScreen", {
        chatPreview: preview,
      })
    })
    const after = screenRoute(session.root)
    // The premise: the same route, its params swapped, not a new screen.
    expect(after.route.key).toBe(before.route.key)
    expect(after.route.params.chatPreview.chat.id).toBe(preview.chat.id)
  }
  const composerText = (root: ReactTestInstance) => {
    const inputs = fields(root)[0].findAll(
      (n) =>
        (n.type as unknown) === "TextInput" &&
        typeof n.props.onChangeText === "function"
    )
    expect(inputs).toHaveLength(1)
    return inputs[0].props.value as string
  }
  /** The failed send's banner ("Failed to send — tap to dismiss"). */
  const showsBanner = (root: ReactTestInstance, env: ParityEnv) =>
    root.findAll(
      (n) =>
        typeof n.type === "string" &&
        [n.props.children].flat().join("").includes(copy(env, "tap_to_dismiss"))
    ).length > 0
  const send = async (
    session: Awaited<ReturnType<typeof open>>,
    text: string
  ) => {
    await session.act(() => {
      typeInto(session.root, 0, text)
    })
    await session.act(() => {
      pressIcon(session.root, { icon: "svg:sendArrow" })
    })
  }

  it.each(envs)(
    "a failed send's text, its banner and its key stay with the first chat [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(
        {
          ...WITH_OFFER_CASE,
          api: apiFor(WITH_OFFER, THREAD, { sendMessage: SERVER_ERROR }),
        },
        env
      )
      try {
        await send(session, "On my way")
        // The first chat has the text back, with the banner.
        expect(composerText(session.root)).toBe("On my way")
        expect(showsBanner(session.root, env)).toBe(true)

        await switchTo(session, OTHER_CHAT)
        expect(composerText(session.root)).toBe("")
        expect(showsBanner(session.root, env)).toBe(false)

        // The same words in the second chat are a new message with a new key.
        await send(session, "On my way")
        const sent = requests(session, "sendMessage")
        expect(sent).toHaveLength(2)
        expect(urlOf(sent[0])).toBe(`/chats/${WITH_OFFER.chat.id}/messages`)
        expect(urlOf(sent[1])).toBe(`/chats/${OTHER_CHAT.chat.id}/messages`)
        expect(keyOf(sent[1])).toBeDefined()
        expect(keyOf(sent[1])).not.toBe(keyOf(sent[0]))
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "photos picked in the first chat are not sent in the second [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(WITH_OFFER_CASE, env, withCameraRoll)
      try {
        await session.act(() => {
          plus(session.root)
        }, 400)
        await session.act(() => {
          photoTile(session.root, PHOTOS[0]).props.onPress()
        })

        await switchTo(session, OTHER_CHAT)
        await send(session, "Hello")
        // A text send, not an upload of the first chat's photo.
        expect(requests(session, "uploadFile")).toHaveLength(0)
        const sent = requests(session, "sendMessage")
        expect(sent).toHaveLength(1)
        expect(urlOf(sent[0])).toBe(`/chats/${OTHER_CHAT.chat.id}/messages`)
        expect(
          (sent[0].args as { body: { files?: unknown } }).body.files
        ).toBeUndefined()
      } finally {
        session.unmount()
      }
    }
  )
})
