import { describe, expect, it } from "@jest/globals"
import type { ReactTestInstance } from "react-test-renderer"

import {
  copy,
  openScreen,
  rowsByPlatform,
  type BackendFixtures,
} from "testing/screenKit"
import { screenState } from "testing/screenKit/states"
import { DATA } from "testing/screenKit/fixtures/api"
import { PARITY_MATRIX, type ParityEnv } from "testing/hostTreeParity"
import type { ChatPreviewType } from "types/chat"

import { THREAD, WITH_OFFER } from "../__fixtures__/chat"

/*
 * A pro whose account is suspended can't answer, and the customer isn't told
 * why: a quiet grey note above the composer says they aren't available and
 * will see the messages when they're back. The composer stays (the messages
 * are kept for them). The note never uses the word suspended, and a block
 * between the two puts its card in the composer's place, which says enough.
 */

const load = () => require("../MessagesDetailsScreen")
const PRO = "Omar Hassan"
const envs = rowsByPlatform([{}], PARITY_MATRIX)

const proIs = (
  accountStatus: string | undefined,
  blockedBy: "customer" | "pro" | null = null
): ChatPreviewType => ({
  ...WITH_OFFER,
  chat: {
    ...WITH_OFFER.chat,
    blockedBy,
    pro: { ...WITH_OFFER.chat.pro, accountStatus },
  },
})

const open = (
  env: ParityEnv,
  preview: ChatPreviewType,
  extra: BackendFixtures = {}
) =>
  openScreen(load, {
    ...screenState("data"),
    api: {
      ...DATA,
      getChats: { data: { data: [preview] } },
      getChatMessages: {
        data: { data: THREAD, page: 1, perPage: 20, total: THREAD.length },
      },
      markAllAsRead: { data: [] },
      ...extra,
    },
    lang: env.language,
    platform: env.platform,
    route: { name: "MessagesDetailsScreen", params: { chatPreview: preview } },
  })
type Session = Awaited<ReturnType<typeof open>>

const noteOf = (env: ParityEnv) =>
  copy(env, "pro_unavailable_note").replace("{{name}}", PRO)

/** Every drawn text node with exactly these words. */
const textNodes = (session: Session, text: string) =>
  session.root.findAll(
    (node) => (node.type as unknown) === "Text" && node.props.children === text
  )

const composerOf = (session: Session) =>
  session.root.findAll((node) => (node.type as unknown) === "TextInput")

/** Where a node sits in the tree's drawing order. */
const orderOf = (session: Session, node: ReactTestInstance) =>
  session.root.findAll(() => true).indexOf(node)

describe("MessagesDetailsScreen: the suspended pro's note", () => {
  it.each(envs)(
    "a suspended pro: the note sits above the composer, which stays [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, proIs("suspended"))
      try {
        const [note] = textNodes(session, noteOf(env))
        expect(note).toBeDefined()
        const [composer] = composerOf(session)
        expect(composer).toBeDefined()
        expect(orderOf(session, note)).toBeLessThan(orderOf(session, composer))
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "the note is drawn once, in grey, and never says suspended [$env.language $env.platform]",
    async ({ env }) => {
      const session = await open(env, proIs("suspended"))
      try {
        const notes = textNodes(session, noteOf(env))
        expect(notes).toHaveLength(1)
        // color.text.secondary, the grey of the blocked card's own note.
        expect(notes[0].props.style).toContainEqual({ color: "#707070" })
        if (env.language === "en") {
          expect(noteOf(env)).toBe(
            `${PRO} isn't available right now. They'll see your messages when they're back.`
          )
          expect(noteOf(env)).not.toMatch(/suspend/i)
        }
      } finally {
        session.unmount()
      }
    }
  )

  it.each(envs)(
    "every other status draws no note: active, vacation, idle, none given [$env.language $env.platform]",
    async ({ env }) => {
      for (const status of ["active", "vacation", "idle", undefined]) {
        const session = await open(env, proIs(status))
        try {
          expect(textNodes(session, noteOf(env))).toHaveLength(0)
          expect(composerOf(session)).toHaveLength(1)
        } finally {
          session.unmount()
        }
      }
    }
  )

  it.each(envs)(
    "a block wins over the note: neither side's block card has it, and the composer is gone [$env.language $env.platform]",
    async ({ env }) => {
      for (const side of ["customer", "pro"] as const) {
        const session = await open(env, proIs("suspended", side))
        try {
          expect(textNodes(session, noteOf(env))).toHaveLength(0)
          expect(composerOf(session)).toHaveLength(0)
        } finally {
          session.unmount()
        }
      }
    }
  )
})
