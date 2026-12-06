import { describe, expect, it } from "@jest/globals"
import type { ReactTestInstance } from "react-test-renderer"

import {
  REFRESH_TIMED_OUT as TIMED_OUT,
  copy,
  only,
  openScreen,
  pressIcon,
  pressText,
  pressTitled,
  rowsByPlatform,
  typeInto,
  type BackendFixtures,
  type EndpointAnswer,
} from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { DATA, SERVER_ERROR } from "testing/screenKit/fixtures/api"
import {
  PARITY_MATRIX,
  type HostChild,
  type ParityEnv,
} from "testing/hostTreeParity"
import type { ChatPreviewType } from "types/chat"

import { THREAD, WITH_OFFER } from "../__fixtures__/chat"
import { spyOnKeyboard } from "../__fixtures__/keyboard"

/*
 * Block and report, from the chat's ••• menu: which rows the menu offers by
 * who placed a block, the confirm and the request it sends, the card in the
 * composer's place for each side and the note at the thread's end, the
 * header's presence, the swap at once and its undoing when the request
 * fails, a send refused because of a block, and the report (report first,
 * the block only after it, none when it fails or isn't asked for).
 * Behaviour only: no tree is captured.
 */

const load = () => require("../MessagesDetailsScreen")
const PRO = "Omar Hassan"
const envs = rowsByPlatform([{}], PARITY_MATRIX)

/**
 * What fetchBaseQuery gives a request that never got an answer. TIMED_OUT,
 * the kit's, is one its 20 s timeout (services/api.ts) cut off.
 */
const UNREACHABLE = {
  error: { status: "FETCH_ERROR", error: "TypeError: Network request failed" },
} as const

const blockedBy = (side: "customer" | "pro" | null): ChatPreviewType => ({
  ...WITH_OFFER,
  chat: { ...WITH_OFFER.chat, blockedBy: side },
})

const open = (
  env: ParityEnv,
  preview: ChatPreviewType,
  extra: BackendFixtures = {},
  loader = load
) =>
  openScreen(loader, {
    ...screenState("data"),
    api: {
      ...DATA,
      getChats: { data: { data: [preview] } },
      getChatMessages: {
        data: { data: THREAD, page: 1, perPage: 20, total: THREAD.length },
      },
      // Answered, as the app's is: RTK holds a tag's refetch until nothing is
      // in flight, and the open's mark-all would otherwise never land.
      markAllAsRead: { data: [] },
      ...extra,
    },
    lang: env.language,
    platform: env.platform,
    route: { name: "MessagesDetailsScreen", params: { chatPreview: preview } },
  })
type Session = Awaited<ReturnType<typeof open>>

/** A string with the pro's name in it, as the app fills it. */
const named = (env: ParityEnv, key: string) =>
  copy(env, key).replace("{{name}}", PRO)

/** Every text the screen draws, whole, so "Block x" never matches "Unblock x". */
const texts = (session: Session) => {
  const found: string[] = []
  const walk = (node: HostChild | null) => {
    if (!node) return
    if (typeof node === "string") {
      found.push(node)
      return
    }
    node.children?.forEach(walk)
  }
  walk(session.tree())
  return found
}

const sent = (session: Session, endpoint: string) =>
  session.requests().filter((request) => request.endpoint === endpoint)
const bodyOf = (session: Session, endpoint: string) =>
  sent(session, endpoint).map(
    (request) => (request.args as { body?: unknown }).body
  )
const hasComposer = (session: Session) =>
  session.root.findAll((node) => (node.type as unknown) === "TextInput")
    .length > 0

/** Every drawn text node with exactly these words. */
const textNodes = (root: ReactTestInstance, text: string) =>
  root.findAll(
    (node) => (node.type as unknown) === "Text" && node.props.children === text
  )

/** What an icon is (the svg it draws), or the fill it is given. */
const nameOf = (icon: ReactTestInstance) => String(icon.type)
const fillOf = (icon: ReactTestInstance) => icon.props.fill
/** The grey the blocked card's icons draw in: color.text.secondary. */
const GREY = "#707070"
/** The red the customer's own block draws its ban in: color.brand.primary. */
const BRAND = "#CC0000"

/** The icons drawn in the box a text node sits in, read by `read`. */
const iconsBeside = (node: ReactTestInstance, read = nameOf) => {
  let box = node.parent
  while (box && (box.type as unknown) !== "View") box = box.parent
  return (
    box?.findAll((child) => String(child.type).startsWith("svg:")) ?? []
  ).map(read)
}

/** The icons beside the first text with these words. */
const iconsWith = (session: Session, text: string, read = nameOf) => {
  const [node] = textNodes(session.root, text)
  return node ? iconsBeside(node, read) : []
}

/** The thread: the one inverted list. */
const threadOf = (session: Session) =>
  only(
    session.root,
    (node) => typeof node.type !== "string" && node.props.inverted === true,
    "thread"
  )

/** The header's "Last seen ..." line, if it draws one. */
const presenceOf = (session: Session, env: ParityEnv) =>
  texts(session).filter((text) => text.startsWith(copy(env, "last_seen")))

/** The block or unblock confirm, asked to show or not. */
const confirmOf = (session: Session, env: ParityEnv, key: string) =>
  only(
    session.root,
    (node) =>
      typeof node.type !== "string" &&
      node.props.title === named(env, key) &&
      typeof node.props.isVisible === "boolean",
    key
  )

// The ••• is the only control with a 12pt hit slop on every side.
const openMenu = async (session: Session) => {
  await session.act(() => {
    session.root
      .findAll(
        (node) =>
          typeof node.props.onPress === "function" &&
          typeof node.type !== "string" &&
          (node.props.hitSlop as { top?: number } | undefined)?.top === 12,
        { deep: false }
      )[0]
      .props.onPress()
  })
}
const pressRow = async (session: Session, label: string) => {
  await openMenu(session)
  await session.act(() => {
    pressText(session.root, label)
  }, 800)
}

describe("MessagesDetailsScreen: the menu's block and report rows", () => {
  it.each(envs)(
    "Block with no block, Unblock on the customer's own, neither on the pro's, and Report always [$env.language $env.platform]",
    async ({ env }) => {
      const rows = async (side: "customer" | "pro" | null) => {
        const session = await open(env, blockedBy(side))
        try {
          await openMenu(session)
          return texts(session)
        } finally {
          session.unmount()
        }
      }
      const none = await rows(null)
      expect(none).toContain(named(env, "block_name"))
      expect(none).not.toContain(named(env, "unblock_name"))
      expect(none).toContain(named(env, "report_name"))

      const mine = await rows("customer")
      expect(mine).toContain(named(env, "unblock_name"))
      expect(mine).not.toContain(named(env, "block_name"))
      expect(mine).toContain(named(env, "report_name"))

      const theirs = await rows("pro")
      expect(theirs).not.toContain(named(env, "block_name"))
      expect(theirs).not.toContain(named(env, "unblock_name"))
      expect(theirs).toContain(named(env, "report_name"))
    }
  )

  it.each(envs)(
    "Block asks first; Block there blocks this chat and refetches it, Cancel sends nothing [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy(null), {
        setChatBlock: { data: {} },
      })
      try {
        await pressRow(session, named(env, "block_name"))
        expect(texts(session)).toContain(named(env, "block_name_confirm"))
        await session.act(() => {
          pressTitled(session.root, copy(env, "cancel"))
        }, 800)
        expect(sent(session, "setChatBlock")).toHaveLength(0)

        const chatsBefore = sent(session, "getChats").length
        await pressRow(session, named(env, "block_name"))
        await session.act(() => {
          pressTitled(session.root, copy(env, "block"))
        }, 800)
        expect(sent(session, "setChatBlock")).toMatchObject([
          {
            args: {
              url: `/chats/${WITH_OFFER.chat.id}/block`,
              method: "PATCH",
              body: { isBlocked: true },
            },
          },
        ])
        expect(sent(session, "getChats").length).toBeGreaterThan(chatsBefore)
      } finally {
        session.unmount()
      }
    }
  )
})

describe("MessagesDetailsScreen: the card in the composer's place", () => {
  it.each(envs)(
    "the customer's own block: the block icon, who they blocked and what it does, and an Unblock button that confirms and lifts it [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy("customer"), {
        setChatBlock: { data: {} },
      })
      try {
        expect(hasComposer(session)).toBe(false)
        expect(() =>
          pressIcon(session.root, { icon: "svg:sendArrow" })
        ).toThrow()
        const shown = texts(session)
        expect(shown).toContain(named(env, "you_blocked_name"))
        expect(shown).toContain(copy(env, "blocked_pro_descr"))
        expect(iconsWith(session, copy(env, "blocked_pro_descr"))).toEqual([
          "svg:block",
        ])
        // The brand's red, as the menu's Block row draws it.
        expect(
          iconsWith(session, copy(env, "blocked_pro_descr"), fillOf)
        ).toEqual([BRAND])
        if (env.language === "en") {
          expect(named(env, "you_blocked_name")).toBe(`You blocked ${PRO}`)
          expect(copy(env, "blocked_pro_descr")).toBe(
            "They can't message you, and they won't show up in your results."
          )
        }
        // The touchable the Unblock title sits in, innermost: a button to a
        // screen reader.
        const unblockButton = session.root
          .findAll(
            (node) =>
              (node.type as unknown) === "View" &&
              node.props.accessible === true &&
              node.findAll(
                (child) => child.props.children === copy(env, "unblock")
              ).length > 0
          )
          .at(-1)!
        expect(unblockButton.props.accessibilityRole).toBe("button")
        await session.act(() => {
          pressTitled(session.root, copy(env, "unblock"))
        }, 800)
        const confirm = confirmOf(session, env, "unblock_name_confirm")
        expect(confirm.props.isVisible).toBe(true)
        await session.act(() => {
          pressTitled(confirm, copy(env, "unblock"))
        }, 800)
        expect(bodyOf(session, "setChatBlock")).toEqual([{ isBlocked: false }])
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the pro's block: a lock card that only says the customer can't reply, with no button and no note, never the word blocked [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy("pro"))
      try {
        expect(hasComposer(session)).toBe(false)
        const shown = texts(session)
        expect(shown).toContain(copy(env, "chat_cant_reply"))
        expect(iconsWith(session, copy(env, "chat_cant_reply"))).toEqual([
          "svg:lock",
        ])
        expect(shown).not.toContain(copy(env, "unblock"))
        expect(shown).not.toContain(named(env, "you_blocked_name"))
        expect(shown).not.toContain(copy(env, "blocked_pro_descr"))
        expect(threadOf(session).props.ListHeaderComponent ?? null).toBeNull()
        if (env.language === "en") {
          expect(shown.filter((text) => /block/i.test(text))).toEqual([])
        }
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the note at the thread's end: the customer's own block only, as the newest item of the inverted list [$env.language $env.platform]",
    async ({ env }) => {
      const noteIn = async (side: "customer" | "pro" | null) => {
        const session = await open(env, blockedBy(side))
        try {
          const thread = threadOf(session)
          const notes = textNodes(thread, named(env, "you_blocked_name"))
          return {
            header: thread.props.ListHeaderComponent ?? null,
            inThread: notes.map((note) => iconsBeside(note)),
            fills: notes.map((note) => iconsBeside(note, fillOf)),
          }
        } finally {
          session.unmount()
        }
      }
      const mine = await noteIn("customer")
      expect(mine.header).not.toBeNull()
      expect(mine.inThread).toEqual([["svg:block"]])
      expect(mine.fills).toEqual([[GREY]])

      const theirs = await noteIn("pro")
      expect(theirs.header).toBeNull()
      expect(theirs.inThread).toEqual([])

      const none = await noteIn(null)
      expect(none.header).toBeNull()
      expect(none.inThread).toEqual([])
    }
  )

  it.each(envs)(
    "the header shows no presence while either side has blocked [$env.language $env.platform]",
    async ({ env }) => {
      const presence = async (side: "customer" | "pro" | null) => {
        const session = await open(env, blockedBy(side))
        try {
          return presenceOf(session, env)
        } finally {
          session.unmount()
        }
      }
      expect(await presence(null)).toHaveLength(1)
      expect(await presence("customer")).toEqual([])
      expect(await presence("pro")).toEqual([])
    }
  )

  it.each(envs)(
    "an empty blocked chat never promises the pro's offer above the card [$env.language $env.platform]",
    async ({ env }) => {
      const emptyThread = async (side: "customer" | "pro" | null) => {
        const session = await open(env, blockedBy(side), {
          getChatMessages: {
            data: { data: [], page: 1, perPage: 20, total: 0 },
          },
        })
        try {
          return texts(session)
        } finally {
          session.unmount()
        }
      }
      const promise = copy(env, "request_sent_to_pro_info")
      const none = await emptyThread(null)
      expect(none).toContain(promise)

      const mine = await emptyThread("customer")
      expect(mine).toContain(named(env, "you_blocked_name"))
      expect(mine).not.toContain(promise)

      const theirs = await emptyThread("pro")
      expect(theirs).toContain(copy(env, "chat_cant_reply"))
      expect(theirs).not.toContain(promise)
    }
  )

  it.each(envs)(
    "a send refused with CHAT_BLOCKED shows no banner, and the chat's refetch puts the card in [$env.language $env.platform]",
    async ({ env }) => {
      let refused = false
      const session = await open(env, blockedBy(null), {
        getChats: () => ({
          data: { data: [blockedBy(refused ? "pro" : null)] },
        }),
        sendMessage: () => {
          refused = true
          return { error: { status: 403, data: { code: "CHAT_BLOCKED" } } }
        },
      })
      try {
        await session.act(() => {
          typeInto(session.root, 0, "On my way")
        })
        const chatsBefore = sent(session, "getChats").length
        await session.act(() => {
          pressIcon(session.root, { icon: "svg:sendArrow" })
        }, 800)
        expect(sent(session, "sendMessage")).toHaveLength(1)
        expect(sent(session, "getChats").length).toBeGreaterThan(chatsBefore)
        const shown = texts(session).join("\n")
        expect(shown).not.toContain(copy(env, "failed_to_send"))
        expect(shown).toContain(copy(env, "chat_cant_reply"))
        expect(hasComposer(session)).toBe(false)
      } finally {
        session.unmount()
      }
    }
  )
})

describe("MessagesDetailsScreen: the swap happens at once, and undoes itself on failure", () => {
  /** Block from the menu, through its confirm. */
  const block = async (session: Session, env: ParityEnv) => {
    await pressRow(session, named(env, "block_name"))
    await session.act(() => {
      pressTitled(
        confirmOf(session, env, "block_name_confirm"),
        copy(env, "block")
      )
    }, 800)
  }
  /** Unblock from the card, through its confirm. */
  const unblock = async (session: Session, env: ParityEnv) => {
    await session.act(() => {
      pressTitled(session.root, copy(env, "unblock"))
    }, 800)
    await session.act(() => {
      pressTitled(
        confirmOf(session, env, "unblock_name_confirm"),
        copy(env, "unblock")
      )
    }, 800)
  }

  it.each(envs)(
    "Block closes its confirm at once and the card shows while the request is still out [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy(null), {
        setChatBlock: "loading",
      })
      try {
        expect(presenceOf(session, env)).toHaveLength(1)
        await block(session, env)
        expect(sent(session, "setChatBlock")).toHaveLength(1)
        expect(
          confirmOf(session, env, "block_name_confirm").props.isVisible
        ).toBe(false)
        expect(hasComposer(session)).toBe(false)
        expect(texts(session)).toContain(copy(env, "blocked_pro_descr"))
        expect(threadOf(session).props.ListHeaderComponent).toBeTruthy()
        expect(presenceOf(session, env)).toEqual([])
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "a chat the cached list doesn't hold yet (just opened from a pro's Message) swaps at once too [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy(null), {
        getChats: { data: { data: [] } },
        setChatBlock: "loading",
      })
      try {
        await block(session, env)
        expect(sent(session, "setChatBlock")).toHaveLength(1)
        expect(hasComposer(session)).toBe(false)
        expect(texts(session)).toContain(copy(env, "blocked_pro_descr"))
        expect(presenceOf(session, env)).toEqual([])
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "a confirm opened again while the toggle is out sends nothing more, and Cancel closes it [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy(null), {
        setChatBlock: "loading",
      })
      try {
        await block(session, env)
        await session.act(() => {
          pressTitled(session.root, copy(env, "unblock"))
        }, 800)
        const again = () => confirmOf(session, env, "unblock_name_confirm")
        expect(again().props.isVisible).toBe(true)
        await session.act(() => {
          pressTitled(again(), copy(env, "unblock"))
        }, 800)
        expect(sent(session, "setChatBlock")).toHaveLength(1)
        expect(again().props.isVisible).toBe(true)
        await session.act(() => {
          pressTitled(again(), copy(env, "cancel"))
        }, 800)
        expect(again().props.isVisible).toBe(false)
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "Unblock closes its confirm at once and the composer and presence come back while the request is still out [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy("customer"), {
        setChatBlock: "loading",
      })
      try {
        await unblock(session, env)
        expect(sent(session, "setChatBlock")).toHaveLength(1)
        expect(
          confirmOf(session, env, "unblock_name_confirm").props.isVisible
        ).toBe(false)
        expect(hasComposer(session)).toBe(true)
        expect(texts(session)).not.toContain(copy(env, "blocked_pro_descr"))
        expect(threadOf(session).props.ListHeaderComponent ?? null).toBeNull()
        expect(presenceOf(session, env)).toHaveLength(1)
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "a block the server refuses puts the composer back with the generic line; one that never got an answer or timed out says to check the connection [$env.language $env.platform]",
    async ({ env }) => {
      const failedBlock = async (answer: EndpointAnswer) => {
        const session = await open(env, blockedBy(null), {
          setChatBlock: answer,
        })
        try {
          await block(session, env)
          return { hasComposer: hasComposer(session), shown: texts(session) }
        } finally {
          session.unmount()
        }
      }
      const refused = await failedBlock(SERVER_ERROR)
      expect(refused.hasComposer).toBe(true)
      expect(refused.shown).not.toContain(copy(env, "blocked_pro_descr"))
      expect(refused.shown).toContain(copy(env, "an_error_occurred"))
      expect(refused.shown).not.toContain(copy(env, "couldnt_reach_tappler"))

      // No network, and the 20 s request timeout running out.
      for (const answer of [UNREACHABLE, TIMED_OUT]) {
        const unreachable = await failedBlock(answer)
        expect(unreachable.hasComposer).toBe(true)
        expect(unreachable.shown).not.toContain(copy(env, "blocked_pro_descr"))
        expect(unreachable.shown).toContain(copy(env, "couldnt_reach_tappler"))
        expect(unreachable.shown).not.toContain(copy(env, "an_error_occurred"))
      }
      if (env.language === "en") {
        expect(copy(env, "couldnt_reach_tappler")).toBe(
          "We couldn't reach Tappler. Check your connection and try again."
        )
      }
    }
  )

  it.each(envs)(
    "an unblock that never got an answer puts the card back and says to check the connection [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy("customer"), {
        setChatBlock: UNREACHABLE,
      })
      try {
        await unblock(session, env)
        expect(hasComposer(session)).toBe(false)
        const shown = texts(session)
        expect(shown).toContain(copy(env, "blocked_pro_descr"))
        expect(shown).toContain(copy(env, "couldnt_reach_tappler"))
        expect(presenceOf(session, env)).toEqual([])
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the keyboard goes down when the block lands: the customer's own, and the pro's that a refused send brings [$env.language $env.platform]",
    async ({ env }) => {
      const keyboard = spyOnKeyboard(load, { countDismissals: true })
      const show =
        env.platform === "android" ? "keyboardDidShow" : "keyboardWillShow"

      const mine = await open(
        env,
        blockedBy(null),
        { setChatBlock: "loading" },
        keyboard.loader
      )
      try {
        await mine.act(() => {
          keyboard.handlers[show]()
        })
        await pressRow(mine, named(env, "block_name"))
        const before = keyboard.dismissals
        await mine.act(() => {
          pressTitled(
            confirmOf(mine, env, "block_name_confirm"),
            copy(env, "block")
          )
        }, 800)
        expect(keyboard.dismissals).toBeGreaterThan(before)
      } finally {
        mine.unmount()
      }

      let refused = false
      const theirs = await open(
        env,
        blockedBy(null),
        {
          getChats: () => ({
            data: { data: [blockedBy(refused ? "pro" : null)] },
          }),
          sendMessage: () => {
            refused = true
            return { error: { status: 403, data: { code: "CHAT_BLOCKED" } } }
          },
        },
        keyboard.loader
      )
      try {
        await theirs.act(() => {
          keyboard.handlers[show]()
          typeInto(theirs.root, 0, "On my way")
        })
        const before = keyboard.dismissals
        await theirs.act(() => {
          pressIcon(theirs.root, { icon: "svg:sendArrow" })
        }, 800)
        expect(hasComposer(theirs)).toBe(false)
        expect(keyboard.dismissals).toBeGreaterThan(before)
      } finally {
        theirs.unmount()
      }
    }
  )
})

describe("MessagesDetailsScreen: the report", () => {
  const report = (env: ParityEnv, extra: BackendFixtures = {}) =>
    open(env, blockedBy(null), {
      reportChat: { data: null },
      setChatBlock: { data: {} },
      ...extra,
    })
  const send = async (session: Session, env: ParityEnv) => {
    await session.act(() => {
      pressTitled(session.root, copy(env, "send_report"))
    }, 3000)
  }
  const writes = (session: Session) =>
    session
      .requests()
      .filter((request) => request.type === "mutation")
      .map((request) => request.endpoint)
      .filter((endpoint) => endpoint !== "markAllAsRead")

  it.each(envs)(
    "a reason and Send report: the report goes, then the block, then the thanks [$env.language $env.platform]",
    async ({ env }) => {
      const session = await report(env)
      try {
        await pressRow(session, named(env, "report_name"))
        expect(texts(session)).toContain(named(env, "also_block_name"))
        expect(() =>
          pressTitled(session.root, copy(env, "send_report"))
        ).toThrow(/disabled/)
        await session.act(() => {
          pressText(session.root, copy(env, "report_reason_scam"))
        })
        await send(session, env)
        expect(writes(session)).toEqual(["reportChat", "setChatBlock"])
        expect(sent(session, "reportChat")[0].args).toMatchObject({
          url: `/chats/${WITH_OFFER.chat.id}/report`,
          method: "POST",
          body: { reason: "scam" },
        })
        expect(bodyOf(session, "setChatBlock")).toEqual([{ isBlocked: true }])
        expect(texts(session)).toContain(copy(env, "report_sent"))
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "no block when Also block is cleared, nor when the report fails [$env.language $env.platform]",
    async ({ env }) => {
      const cleared = await report(env)
      try {
        await pressRow(cleared, named(env, "report_name"))
        await cleared.act(() => {
          pressText(cleared.root, copy(env, "report_reason_harassment"))
          pressText(cleared.root, named(env, "also_block_name"))
        })
        await send(cleared, env)
        expect(writes(cleared)).toEqual(["reportChat"])
      } finally {
        cleared.unmount()
      }

      const failed = await report(env, { reportChat: SERVER_ERROR })
      try {
        await pressRow(failed, named(env, "report_name"))
        await failed.act(() => {
          pressText(failed.root, copy(env, "report_reason_harassment"))
        })
        await send(failed, env)
        expect(writes(failed)).toEqual(["reportChat"])
        expect(texts(failed)).toContain(copy(env, "an_error_occurred"))
        expect(texts(failed)).not.toContain(copy(env, "report_sent"))
      } finally {
        failed.unmount()
      }
    }
  )

  it.each(envs)(
    "a report that lands with a block that fails says so in one card: sent, but not blocked [$env.language $env.platform]",
    async ({ env }) => {
      const session = await report(env, { setChatBlock: SERVER_ERROR })
      try {
        await pressRow(session, named(env, "report_name"))
        await session.act(() => {
          pressText(session.root, copy(env, "report_reason_scam"))
        })
        await send(session, env)
        expect(writes(session)).toEqual(["reportChat", "setChatBlock"])
        const shown = texts(session)
        // Headed by what went, so the report isn't sent a second time.
        expect(shown).not.toContain(copy(env, "error"))
        expect(shown).toContain(copy(env, "report_sent_title"))
        expect(shown).toContain(named(env, "report_sent_block_failed"))
        expect(shown).not.toContain(copy(env, "report_sent"))
        expect(shown).not.toContain(copy(env, "an_error_occurred"))
        await session.act(() => {
          pressTitled(session.root, copy(env, "OK"))
        }, 3000)
        const after = texts(session)
        expect(after).not.toContain(named(env, "report_sent_block_failed"))
        expect(after).not.toContain(copy(env, "report_sent"))
        expect(after).not.toContain(copy(env, "an_error_occurred"))
      } finally {
        session.unmount()
      }
    }
  )

  /** The report's note field (the composer is a text field too). */
  const noteOf = (session: Session, env: ParityEnv) => {
    const [input] = session.root.findAll(
      (node) =>
        (node.type as unknown) === "TextInput" &&
        node.props.placeholder === copy(env, "report_note_placeholder")
    )
    if (!input) throw new Error("the report card isn't open")
    return input
  }
  const writeNote = async (session: Session, env: ParityEnv, note: string) => {
    await session.act(() => {
      noteOf(session, env).props.onChangeText(note)
    })
  }
  // The card's dim, and Android's back, as a customer uses them: the only
  // nameless full-window press there is, and the open Modal's onRequestClose.
  const pressDim = async (session: Session) => {
    await session.act(() => {
      only(
        session.root,
        (node) =>
          typeof node.type !== "string" &&
          node.props.importantForAccessibility === "no" &&
          typeof node.props.onPress === "function",
        "dim"
      ).props.onPress()
    }, 800)
  }
  const pressBack = async (session: Session) => {
    await session.act(() => {
      only(
        session.root,
        (node) =>
          (node.type as unknown) === "Modal" &&
          typeof node.props.onRequestClose === "function",
        "open pop-up"
      ).props.onRequestClose()
    }, 800)
  }

  it.each(envs)(
    "a failed send keeps the reason and the note for the next try [$env.language $env.platform]",
    async ({ env }) => {
      const session = await report(env, { reportChat: SERVER_ERROR })
      try {
        await pressRow(session, named(env, "report_name"))
        await session.act(() => {
          pressText(session.root, copy(env, "report_reason_other"))
        })
        await writeNote(session, env, "He shouted at me and asked for cash")
        await send(session, env)
        expect(texts(session)).toContain(copy(env, "an_error_occurred"))
        await session.act(() => {
          pressTitled(session.root, copy(env, "OK"))
        }, 3000)

        await pressRow(session, named(env, "report_name"))
        expect(noteOf(session, env).props.value).toBe(
          "He shouted at me and asked for cash"
        )
        await send(session, env)
        expect(bodyOf(session, "reportChat")).toEqual([
          { reason: "other", note: "He shouted at me and asked for cash" },
          { reason: "other", note: "He shouted at me and asked for cash" },
        ])
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the dim and back close the card without losing the note; a sent report starts the next one afresh [$env.language $env.platform]",
    async ({ env }) => {
      const session = await report(env)
      try {
        await pressRow(session, named(env, "report_name"))
        await session.act(() => {
          pressText(session.root, copy(env, "report_reason_harassment"))
        })
        await writeNote(session, env, "He shouted at me")
        await pressDim(session)
        expect(() => noteOf(session, env)).toThrow(/isn't open/)

        await pressRow(session, named(env, "report_name"))
        expect(noteOf(session, env).props.value).toBe("He shouted at me")
        await pressBack(session)
        expect(() => noteOf(session, env)).toThrow(/isn't open/)

        await pressRow(session, named(env, "report_name"))
        expect(noteOf(session, env).props.value).toBe("He shouted at me")
        await send(session, env)
        expect(bodyOf(session, "reportChat")).toEqual([
          { reason: "harassment", note: "He shouted at me" },
        ])
        await session.act(() => {
          pressTitled(session.root, copy(env, "OK"))
        }, 3000)

        await pressRow(session, named(env, "report_name"))
        expect(noteOf(session, env).props.value).toBe("")
        expect(() =>
          pressTitled(session.root, copy(env, "send_report"))
        ).toThrow(/disabled/)
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the card's close names itself to a screen reader and takes a finger-sized tap, and closes the card [$env.language $env.platform]",
    async ({ env }) => {
      const session = await report(env)
      try {
        await pressRow(session, named(env, "report_name"))
        // The touchable the 13pt cross sits in, innermost.
        const close = session.root
          .findAll(
            (node) =>
              (node.type as unknown) === "View" &&
              node.props.accessible === true &&
              node.findAll((child) => (child.type as unknown) === "svg:close")
                .length > 0
          )
          .at(-1)!
        expect(close.props.accessibilityLabel).toBe(copy(env, "close"))
        expect(close.props.accessibilityRole).toBe("button")
        expect(close.props.hitSlop).toEqual({
          top: 10,
          left: 6,
          bottom: 10,
          right: 10,
        })
        await session.act(() => {
          close.props.onClick()
        }, 800)
        expect(texts(session)).not.toContain(named(env, "also_block_name"))
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "a blocked chat's report has no Also block, and Other needs a note [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy("customer"), {
        reportChat: { data: null },
      })
      try {
        await pressRow(session, named(env, "report_name"))
        expect(texts(session)).not.toContain(named(env, "also_block_name"))
        await session.act(() => {
          pressText(session.root, copy(env, "report_reason_other"))
          typeInto(session.root, 0, "   ")
        })
        expect(() =>
          pressTitled(session.root, copy(env, "send_report"))
        ).toThrow(/disabled/)
        await session.act(() => {
          typeInto(session.root, 0, " He asked for cash first ")
        })
        await send(session, env)
        expect(bodyOf(session, "reportChat")).toEqual([
          { reason: "other", note: "He asked for cash first" },
        ])
        expect(sent(session, "setChatBlock")).toHaveLength(0)
      } finally {
        session.unmount()
      }
    }
  )
})

describe("MessagesDetailsScreen: the report card to a screen reader", () => {
  const REASON_KEYS = [
    "report_reason_harassment",
    "report_reason_off_platform",
    "report_reason_scam",
    "report_reason_no_show",
    "report_reason_inappropriate",
    "report_reason_other",
  ]
  // The touchables that announce themselves as `role`, outermost views only.
  const rowsAs = (session: Session, role: string) =>
    session.root.findAll(
      (node) =>
        (node.type as unknown) === "View" &&
        node.props.accessibilityRole === role
    )
  const wordsOf = (row: ReactTestInstance) =>
    row
      .findAll((node) => (node.type as unknown) === "Text")
      .map((node) => node.props.children)
      .join("")
  const state = (rows: ReactTestInstance[], field: string) =>
    rows.map(
      (row) =>
        (row.props.accessibilityState as Record<string, unknown> | undefined)?.[
          field
        ]
    )
  const openReport = async (session: Session, env: ParityEnv) => {
    await pressRow(session, named(env, "report_name"))
  }

  it.each(envs)(
    "six radios, in order, each saying whether it is the chosen reason, and picking one clears the last [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy(null), {
        reportChat: { data: null },
      })
      try {
        await openReport(session, env)
        const radios = rowsAs(session, "radio")
        expect(radios.map(wordsOf)).toEqual(
          REASON_KEYS.map((key) => copy(env, key))
        )
        expect(state(radios, "selected")).toEqual(REASON_KEYS.map(() => false))

        const choose = async (key: string) => {
          const row = rowsAs(session, "radio")[REASON_KEYS.indexOf(key)]
          await session.act(() => {
            row.props.onClick()
          })
          return state(rowsAs(session, "radio"), "selected")
        }
        expect(await choose("report_reason_scam")).toEqual(
          REASON_KEYS.map((key) => key === "report_reason_scam")
        )
        expect(await choose("report_reason_no_show")).toEqual(
          REASON_KEYS.map((key) => key === "report_reason_no_show")
        )
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "Also block is one checkbox that says whether it is ticked, and each row is a single stop for the reader [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy(null), {
        reportChat: { data: null },
      })
      try {
        await openReport(session, env)
        const boxes = rowsAs(session, "checkbox")
        expect(boxes.map(wordsOf)).toEqual([named(env, "also_block_name")])
        expect(state(boxes, "checked")).toEqual([true])
        await session.act(() => {
          boxes[0].props.onClick()
        })
        expect(state(rowsAs(session, "checkbox"), "checked")).toEqual([false])

        // The icon and label inside a row take no focus of their own.
        const rows = [
          ...rowsAs(session, "radio"),
          ...rowsAs(session, "checkbox"),
        ]
        rows.forEach((row) => {
          expect(
            row.findAll(
              (node) =>
                node !== row &&
                (node.type as unknown) === "View" &&
                node.props.accessible === true
            )
          ).toHaveLength(0)
        })
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "a blocked chat's report keeps the six radios and has no checkbox [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, blockedBy("customer"), {
        reportChat: { data: null },
      })
      try {
        await openReport(session, env)
        expect(rowsAs(session, "radio")).toHaveLength(REASON_KEYS.length)
        expect(rowsAs(session, "checkbox")).toHaveLength(0)
      } finally {
        session.unmount()
      }
    }
  )
})
