import { beforeEach, describe, expect, it, jest } from "@jest/globals"
import React from "react"
import TestRenderer, { act } from "react-test-renderer"

/*
 * A photo send that fails (an upload error, or the server blocking the
 * caption) takes its bubble back down. The open thread keeps a bubble that
 * isn't in the page yet, so a failed one left up would stay for good. The
 * photos go back in the composer beside the text the screen puts back.
 */

jest.mock("@react-native-camera-roll/camera-roll", () => ({
  CameraRoll: { getPhotos: () => Promise.resolve({ edges: [] }) },
}))
jest.mock("react-native-image-crop-picker", () => ({}))
jest.mock("react-native-fast-image", () => ({ preload: () => undefined }))
jest.mock("@tappler/shared/src/hooks/permissionHooks", () => ({
  requestCameraPermission: () => Promise.resolve(true),
  requestGalleryPermission: () => mockGallery(),
}))
jest.mock("utils/openPermissionAlert", () => ({
  openPermissionAlert: () => mockPermissionAlert(),
}))

type Photo = { path: string; mime?: string; filename?: string }
type Sent = { text?: string; files?: string[]; idempotencyKey?: string }
const mockGallery = jest.fn<() => Promise<boolean>>()
const mockPermissionAlert = jest.fn()
const mockUpload = jest.fn<(file: Photo) => Promise<{ storageKey: string }>>()
const mockSend = jest.fn<(message: Sent) => Promise<unknown>>()
jest.mock("services/api", () => ({
  useUploadFileMutation: () => [
    (file: Photo) => ({ unwrap: () => mockUpload(file) }),
  ],
  useSendMessageMutation: () => [
    (message: Sent) => ({ unwrap: () => mockSend(message) }),
  ],
}))

beforeEach(() => {
  jest.resetAllMocks()
  mockGallery.mockResolvedValue(true)
})

const useAttachments = require("../useAttachments").default

const open = async () => {
  const sent: any[] = []
  const removed: number[] = []
  const replaced: number[] = []
  const latest: { current: any } = { current: undefined }
  const Harness = () => {
    latest.current = useAttachments({
      maxCount: 4,
      chatId: 7,
      onMessageSent: (m: any) => sent.push(m),
      onMessageReplaced: (id: number) => replaced.push(id),
      onMessageRemoved: (id: number) => removed.push(id),
    })
    return null
  }
  await act(async () => {
    TestRenderer.create(<Harness />)
  })
  await act(async () => {
    latest.current.add({
      path: "file:///photo.jpg",
      mime: "image/jpeg",
      filename: "photo.jpg",
    })
  })
  const send = async (text: string) => {
    let error: unknown
    await act(async () => {
      await latest.current.sendWithAttachments(text).catch((e: unknown) => {
        error = e
      })
    })
    return error
  }
  const pending = () => latest.current.pending
  const addPhoto = (path: string) =>
    act(async () => {
      latest.current.add({ path, mime: "image/jpeg", filename: "other.jpg" })
    })
  const removePhoto = (index: number) =>
    act(async () => {
      latest.current.remove(index)
    })
  const loadRecentPhotos = () =>
    act(async () => {
      await latest.current.loadRecentPhotos()
    })
  return {
    sent,
    removed,
    replaced,
    send,
    pending,
    addPhoto,
    removePhoto,
    loadRecentPhotos,
  }
}

describe("a photo send", () => {
  it("takes the bubble down when the server refuses it", async () => {
    mockUpload.mockResolvedValue({ storageKey: "k" })
    mockSend.mockRejectedValue({
      status: 400,
      data: { validationErrors: { text: ["CHAT_BLOCK_CONTACT_INFO"] } },
    })
    const chat = await open()

    const error = await chat.send("call me 0100")

    expect(error).toBeDefined()
    expect(chat.sent).toHaveLength(1)
    expect(chat.removed).toEqual([chat.sent[0].id])
    expect(chat.replaced).toEqual([])
  })

  it("takes the bubble down when the upload fails", async () => {
    mockUpload.mockRejectedValue({ status: "FETCH_ERROR" })
    const chat = await open()

    await chat.send("")

    expect(chat.removed).toEqual([chat.sent[0].id])
  })

  it("swaps the bubble, and leaves it up, when the send goes", async () => {
    mockUpload.mockResolvedValue({ storageKey: "k" })
    mockSend.mockResolvedValue({ id: 99, files: [] })
    const chat = await open()

    await chat.send("hi")

    expect(chat.replaced).toEqual([chat.sent[0].id])
    expect(chat.removed).toEqual([])
    expect(chat.pending()).toEqual([])
  })

  it("puts the photos back when a suspended account's send is refused", async () => {
    mockUpload.mockResolvedValue({ storageKey: "k" })
    mockSend.mockRejectedValue({
      status: 403,
      data: { code: "CUSTOMER_SUSPENDED", suspendedUntil: null },
    })
    const chat = await open()

    await chat.send("here are the photos")

    expect(chat.removed).toEqual([chat.sent[0].id])
    expect(chat.pending()).toEqual([
      { path: "file:///photo.jpg", mime: "image/jpeg", filename: "photo.jpg" },
    ])
  })
})

describe("a failed photo send, sent again", () => {
  const UUID =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
  const messages = () => mockSend.mock.calls.map(([message]) => message)
  const uploaded = () => mockUpload.mock.calls.map(([file]) => file.path)
  const uploadsGo = () =>
    mockUpload.mockImplementation(async (file) => ({
      storageKey: `${file.path}#${mockUpload.mock.calls.length}`,
    }))
  const failOnce = async (text: string) => {
    uploadsGo()
    mockSend.mockRejectedValueOnce({ status: "TIMEOUT_ERROR" })
    mockSend.mockResolvedValue({ id: 99, files: [] })
    const chat = await open()
    await chat.send(text)
    return chat
  }

  it("the same photos and text go out with the same key and files", async () => {
    const chat = await failOnce("hi")

    await chat.send("hi")

    const [first, second] = messages()
    expect(first.idempotencyKey).toMatch(UUID)
    expect(first.files).toEqual(["file:///photo.jpg#1"])
    expect(second).toEqual(first)
    expect(chat.pending()).toEqual([])
  })

  it("the same photos are not uploaded a second time", async () => {
    const chat = await failOnce("hi")

    await chat.send("hi")

    expect(messages()).toHaveLength(2)
    expect(uploaded()).toEqual(["file:///photo.jpg"])
  })

  it("an upload that failed is tried again, and its message goes with a key", async () => {
    mockUpload.mockRejectedValueOnce({ status: "FETCH_ERROR" })
    mockSend.mockResolvedValue({ id: 99, files: [] })
    const chat = await open()
    await chat.send("hi")
    expect(messages()).toEqual([])
    uploadsGo()

    await chat.send("hi")

    expect(uploaded()).toEqual(["file:///photo.jpg", "file:///photo.jpg"])
    expect(messages()).toHaveLength(1)
    expect(messages()[0].idempotencyKey).toMatch(UUID)
  })

  it("another text is a new message with a new key", async () => {
    const chat = await failOnce("hi")

    await chat.send("hi there")

    const [first, second] = messages()
    expect(second.text).toBe("hi there")
    expect(second.idempotencyKey).toMatch(UUID)
    expect(second.idempotencyKey).not.toBe(first.idempotencyKey)
  })

  it("another photo is a new message with a new key and its own upload", async () => {
    const chat = await failOnce("hi")
    await chat.removePhoto(0)
    await chat.addPhoto("file:///other.jpg")

    await chat.send("hi")

    const [first, second] = messages()
    expect(second.idempotencyKey).toMatch(UUID)
    expect(second.idempotencyKey).not.toBe(first.idempotencyKey)
    expect(second.files).toEqual(["file:///other.jpg#2"])
  })

  it("the same photo and text after a send that went is a new message", async () => {
    const chat = await failOnce("hi")
    await chat.send("hi")
    await chat.addPhoto("file:///photo.jpg")

    await chat.send("hi")

    const [, second, third] = messages()
    expect(third.idempotencyKey).toMatch(UUID)
    expect(third.idempotencyKey).not.toBe(second.idempotencyKey)
  })
})

describe("the recent photos", () => {
  it("a refused permission opens no card", async () => {
    mockGallery.mockResolvedValue(false)
    const chat = await open()

    await chat.loadRecentPhotos()

    expect(mockGallery).toHaveBeenCalledTimes(1)
    expect(mockPermissionAlert).not.toHaveBeenCalled()
  })
})
