/**
 * @format
 */

import { AppRegistry } from "react-native"
import { setPopupSlotReporter } from "@tappler/shared/src/hooks/popupSlot"
import App from "./src/App"
import { name as appName } from "./app.json"

// tappler-shared's pop-up slot reports a self-healing release (a pop-up that
// held the slot without showing: the hook lost track) to whoever the app
// names, since shared has no logger. Here that is the console, which release
// builds keep, as the app's other warnings use. Called only where shared has
// it: this change can land before the shared one that adds it.
setPopupSlotReporter?.((message) => console.warn(message))

AppRegistry.registerComponent(appName, () => App)
