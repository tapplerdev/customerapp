/**
 * @format
 */

import { AppRegistry } from "react-native"
import { setPopupSlotReporter } from "@tappler/shared/src/hooks/popupSlot"
import App from "./src/App"
import { name as appName } from "./app.json"

// tappler-shared's pop-up slot reports a self-healing release (a pop-up that
// held the slot without showing: the hook lost track), and React Navigation
// failing to load at run time, to whoever the app names, since shared has no
// logger. Here that is the console, which release builds keep, as the app's
// other warnings use. An optional call: a tappler-shared without the reporter
// has no setPopupSlotReporter.
setPopupSlotReporter?.((message) => console.warn(message))

AppRegistry.registerComponent(appName, () => App)
