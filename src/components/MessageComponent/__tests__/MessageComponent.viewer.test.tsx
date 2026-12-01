import { beforeEach, describe, expect, it, jest } from "@jest/globals"
import React, { act } from "react"
import TestRenderer from "react-test-renderer"

/*
 * A photo in a chat bubble opens the shared MediaViewerModal on that photo,
 * with the bubble's photos as its items: the 720px derivative the bubble's
 * tiles load as `uri` (the viewer's thumbnail strip draws it) and the 1920px
 * one as `uri1920` (its pages pick that over `uri`). A pending photo has
 * neither, so its `uri` is the original and its empty `url1920` goes through
 * as it is. The viewer mounts on a tap and unmounts once its close has
 * finished (its onClosed), so a closed viewer isn't left in the row. The real
 * bubble is drawn; native views, the viewers and the sub-bubbles are
 * stand-ins that keep their props.
 */

type ViewerProps = {
  isVisible: boolean
  onClose: () => void
  mediaItems: { type: string; uri: string; uri1920?: string }[]
  initialIndex?: number
  onClosed?: () => void
}

const mockViewer = jest.fn((_props: ViewerProps) => null)

jest.mock("react-native-localize", () =>
  jest.requireActual("react-native-localize/mock")
)
jest.mock("@tappler/shared/src/components/UI", () => {
  const { createElement } = jest.requireActual("react") as typeof React
  const host =
    (name: string) =>
    ({ children, ...props }: { children?: React.ReactNode }) =>
      createElement(name, props, children)
  return { DmView: host("DmView"), DmText: host("DmText") }
})
jest.mock("react-native-fast-image", () =>
  Object.assign(() => null, { resizeMode: { cover: "cover" } })
)
jest.mock("react-native-maps", () => ({
  __esModule: true,
  default: () => null,
}))
jest.mock("react-native-autolink", () => ({
  __esModule: true,
  default: ({ text }: { text: string }) => text,
}))
jest.mock("@tappler/shared/src/components/MapPinMarker", () => () => null)
jest.mock(
  "@tappler/shared/src/components/DocumentViewerModal",
  () => () => null
)
jest.mock(
  "@tappler/shared/src/components/MediaViewer/MediaViewerModal",
  () => ({
    __esModule: true,
    default: (props: ViewerProps) => mockViewer(props),
  })
)
jest.mock("components/SystemEventBubble/SystemEventBubble", () => () => null)
jest.mock("assets/icons/job-details.svg", () => () => null)

// The app's i18next instance, as App.tsx loads it: the bubble translates.
import "locales/i18n"
import MessageComponent from "../MessageComponent"

const photo = (n: number, approved = true) => ({
  id: n,
  fileName: `photo-${n}.jpg`,
  extension: "jpg",
  originalName: `photo-${n}.jpg`,
  mimeType: "image/jpeg",
  storageKey: `chat/photo-${n}.jpg`,
  url: `https://example.com/chat/photo-${n}.jpg`,
  url720: approved ? `https://example.com/chat/photo-${n}-720.jpg` : "",
  url1920: approved ? `https://example.com/chat/photo-${n}-1920.jpg` : "",
})

const FILES = [
  photo(1),
  // a photo still pending approval: the file DTO sends empty derivatives
  photo(2, false),
  photo(3),
]

const message = {
  id: 1,
  chatId: 6001,
  ownerType: "pro",
  createdAt: "2026-10-20T12:47:00.000Z",
  readAt: null,
  files: FILES,
} as never

const draw = async (element: React.ReactElement) => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(element)
  })
  return tree
}

/** The photo tiles: the only pressable views in a bubble of photos. */
const tiles = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAll(
    (node) =>
      (node.type as unknown) === "DmView" &&
      typeof node.props.onPress === "function"
  )

/** The viewers the row has mounted (the stand-in keeps its props). */
const viewers = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAll((node) => node.props.mediaItems !== undefined)

const lastViewer = () => {
  const calls = mockViewer.mock.calls
  return calls[calls.length - 1][0]
}

describe("a chat bubble's photos and the shared viewer", () => {
  beforeEach(() => {
    mockViewer.mockClear()
  })

  it("draws no viewer until a photo is tapped", async () => {
    const tree = await draw(
      <MessageComponent item={message} isFirstInGroup isLastInGroup />
    )
    expect(tiles(tree)).toHaveLength(3)
    expect(mockViewer).not.toHaveBeenCalled()
  })

  it("a tapped photo opens the viewer on its index with the bubble's photos as items", async () => {
    const tree = await draw(
      <MessageComponent item={message} isFirstInGroup isLastInGroup />
    )
    await act(async () => {
      tiles(tree)[1].props.onPress()
    })
    expect(lastViewer().isVisible).toBe(true)
    expect(lastViewer().initialIndex).toBe(1)
    expect(lastViewer().mediaItems).toEqual([
      {
        type: "photo",
        uri: "https://example.com/chat/photo-1-720.jpg",
        uri1920: "https://example.com/chat/photo-1-1920.jpg",
      },
      {
        type: "photo",
        uri: "https://example.com/chat/photo-2.jpg",
        uri1920: "",
      },
      {
        type: "photo",
        uri: "https://example.com/chat/photo-3-720.jpg",
        uri1920: "https://example.com/chat/photo-3-1920.jpg",
      },
    ])
  })

  it("closing hides the viewer, and the next tap opens it on the photo tapped then", async () => {
    const tree = await draw(
      <MessageComponent item={message} isFirstInGroup isLastInGroup />
    )
    await act(async () => {
      tiles(tree)[2].props.onPress()
    })
    expect(lastViewer().initialIndex).toBe(2)
    await act(async () => {
      lastViewer().onClose()
    })
    expect(lastViewer().isVisible).toBe(false)
    await act(async () => {
      tiles(tree)[0].props.onPress()
    })
    expect(lastViewer().isVisible).toBe(true)
    expect(lastViewer().initialIndex).toBe(0)
  })

  it("once its close has finished the viewer unmounts, and the next tap mounts it again", async () => {
    const tree = await draw(
      <MessageComponent item={message} isFirstInGroup isLastInGroup />
    )
    await act(async () => {
      tiles(tree)[0].props.onPress()
    })
    await act(async () => {
      lastViewer().onClose()
    })
    // still mounted while the close fades
    expect(viewers(tree)).toHaveLength(1)
    await act(async () => {
      lastViewer().onClosed?.()
    })
    expect(viewers(tree)).toHaveLength(0)
    await act(async () => {
      tiles(tree)[1].props.onPress()
    })
    expect(viewers(tree)).toHaveLength(1)
    expect(lastViewer().isVisible).toBe(true)
    expect(lastViewer().initialIndex).toBe(1)
  })

  it("a tap during the close's fade keeps the viewer when that close finishes", async () => {
    const tree = await draw(
      <MessageComponent item={message} isFirstInGroup isLastInGroup />
    )
    await act(async () => {
      tiles(tree)[0].props.onPress()
    })
    await act(async () => {
      lastViewer().onClose()
    })
    await act(async () => {
      tiles(tree)[2].props.onPress()
    })
    await act(async () => {
      lastViewer().onClosed?.()
    })
    expect(viewers(tree)).toHaveLength(1)
    expect(lastViewer().isVisible).toBe(true)
    expect(lastViewer().initialIndex).toBe(2)
  })

  it("a photo that is still uploading opens nothing", async () => {
    const tree = await draw(
      <MessageComponent
        item={message}
        isFirstInGroup
        isLastInGroup
        isUploading
      />
    )
    await act(async () => {
      tiles(tree)[0].props.onPress()
    })
    expect(mockViewer).not.toHaveBeenCalled()
  })
})
