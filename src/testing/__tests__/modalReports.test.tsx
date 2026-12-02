import { afterEach, describe, expect, it, jest } from "@jest/globals"
import React from "react"
import { Modal, Platform, Text } from "react-native"
import TestRenderer from "react-test-renderer"

// The default config's Modal (jest.setup.js) reports as the parity kit's
// does: onShow after a present on both platforms, onDismiss after a dismiss
// on iOS only, each a microtask after its commit (testing/screenKit/
// nativeMocks' modal).

const setPlatform = (os: "ios" | "android") => {
  Object.defineProperty(Platform, "OS", { configurable: true, get: () => os })
}

afterEach(() => setPlatform("ios"))

describe("the default config's Modal", () => {
  it.each(["ios", "android"] as const)(
    "%s: reports each present, and a dismiss on iOS only",
    async (os) => {
      setPlatform(os)
      const onShow = jest.fn()
      const onDismiss = jest.fn()
      const draw = (visible: boolean) => (
        <Modal visible={visible} onShow={onShow} onDismiss={onDismiss}>
          <Text>card</Text>
        </Modal>
      )
      let root!: TestRenderer.ReactTestRenderer
      await TestRenderer.act(async () => {
        root = TestRenderer.create(draw(true))
      })
      expect(onShow).toHaveBeenCalledTimes(1)
      await TestRenderer.act(async () => {
        root.update(draw(false))
      })
      expect(onDismiss).toHaveBeenCalledTimes(os === "ios" ? 1 : 0)
      await TestRenderer.act(async () => {
        root.update(draw(true))
      })
      expect(onShow).toHaveBeenCalledTimes(2)
      await TestRenderer.act(async () => {
        root.unmount()
      })
    }
  )
})
