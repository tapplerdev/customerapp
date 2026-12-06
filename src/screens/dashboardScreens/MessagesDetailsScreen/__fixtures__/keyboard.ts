/* eslint-disable global-require, @typescript-eslint/no-var-requires --
   the kit loads each render's modules in the render's registry. */
/**
 * Jest only. The screen listens to the keyboard's show event, and React
 * Native's jest setup draws no keyboard of its own: this wraps a screen
 * loader so the screen's keyboard handlers are caught as they register, and,
 * when asked, counts what puts the keyboard down. Pass `spy.loader` to the
 * kit's openScreen, which runs it in the render's registry.
 */
export const spyOnKeyboard = (
  load: () => unknown,
  { countDismissals = false } = {}
) => {
  const spy = {
    handlers: {} as Record<string, () => void>,
    dismissals: 0,
    loader: () => {
      const { Keyboard } = require("react-native")
      const original = Keyboard.addListener
      Keyboard.addListener = (name: string, handler: () => void) => {
        spy.handlers[name] = handler
        return original.call(Keyboard, name, handler)
      }
      if (countDismissals) {
        Keyboard.dismiss = () => {
          spy.dismissals += 1
        }
      }
      return load()
    },
  }
  return spy
}
