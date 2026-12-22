import { installOverrideBridge } from './bridge'
import Settings, { clearDemoTimers } from './settings'

export default plugin({
	start({ cleanup, toasts, plugin }) {
		cleanup(clearDemoTimers)
		try {
			cleanup(
				installOverrideBridge(toasts, error => plugin.reportError(error)),
			)
		} catch (error) {
			plugin.reportError(error)
		}
	},
	SettingsComponent: Settings,
})
