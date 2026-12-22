import { getModuleWithImportedPath } from '@valenced/discord/utils/modules/finders'
import type { ToastApi } from '../../toast-api/js/api/api'
import type { ToastInput, ToastVariant } from '../../toast-api/js/types'

/** Variants accepted by Discord's Mana toast API. */
const VARIANT_NAMES = ['default', 'success', 'critical', 'warning', 'info']

// Forwarded ids in display order; Discord closes the oldest toast first.
const forwarded: string[] = []

const wrapped = new WeakSet<object>()

function pruneForwarded(toasts: ToastApi): void {
	const live = new Set(toasts.list().map(entry => entry.id))
	for (let i = forwarded.length - 1; i >= 0; i--) {
		if (!live.has(forwarded[i])) forwarded.splice(i, 1)
	}
}

/**
 * Convert Discord's `ToastActionCreators.open()` arguments to a toast input.
 *
 * Discord calls `open(key, options)` and puts the message in `options.text`
 * (with icons in `options.icon`/`options.IconComponent`); older builds call
 * `open(options)` with `options.content`. Reading the wrong argument or the
 * wrong field is what made overridden toasts render with no text or icons.
 */
function fromOpen(args: any[]): ToastInput {
	const key = typeof args[0] === 'string' ? args[0] : undefined
	const options = key !== undefined ? args[1] : args[0]
	const text =
		typeof options?.text === 'string'
			? options.text
			: typeof options?.content === 'string'
				? options.content
				: ''
	const input: ToastInput = { content: text }
	if (typeof key === 'string' && key.length > 0) input.key = key
	else if (typeof options?.key === 'string' && options.key.length > 0)
		input.key = options.key
	const variant = options?.variant
	if (typeof variant === 'string' && VARIANT_NAMES.includes(variant)) {
		input.variant = variant as ToastVariant
	}
	const icon = options?.icon
	const component =
		typeof options?.IconComponent === 'function'
			? options.IconComponent
			: typeof icon === 'function'
				? icon
				: undefined
	if (component != null) input.IconComponent = component
	else if (typeof icon === 'number') input.icon = icon
	else if (
		icon != null &&
		typeof icon === 'object' &&
		typeof icon.type === 'string'
	)
		input.iconEntity = icon
	if (typeof options?.iconColor === 'string') {
		input.iconColor = options.iconColor
		// Preserve Discord's icon tint for numeric assets.
		if (typeof icon === 'number') input.recolorLegacyIcon = true
	}
	if (options?.containerStyle != null)
		input.containerStyle = options.containerStyle
	return input
}

/** Wrap Discord's toast actions. Return false if the export is not ready. */
function wrap(
	target: any,
	toasts: ToastApi,
	reportError: (error: unknown) => void,
	restorers: Array<() => void>,
): boolean {
	if (target == null || typeof target !== 'object') return false
	if (wrapped.has(target)) return true
	if (typeof target.open !== 'function' || typeof target.close !== 'function')
		return false

	const originalOpen = target.open
	const originalClose = target.close

	try {
		target.open = (...args: any[]) => {
			if (toasts.settings.get().overrideDiscordToasts !== true)
				return originalOpen.apply(target, args)
			try {
				pruneForwarded(toasts)
				const input = fromOpen(args)
				const id = toasts.show(input)
				if (forwarded.includes(id)) toasts.update(id, input)
				else forwarded.push(id)
				return undefined
			} catch (error) {
				reportError(error)
				return originalOpen.apply(target, args)
			}
		}

		target.close = (...args: any[]) => {
			if (toasts.settings.get().overrideDiscordToasts !== true)
				return originalClose.apply(target, args)
			try {
				pruneForwarded(toasts)
				const key = typeof args[0] === 'string' ? args[0] : undefined
				if (key !== undefined) {
					const entries = toasts.list()
					const index = forwarded.findIndex(
						id => entries.find(entry => entry.id === id)?.key === key,
					)
					if (index >= 0) {
						toasts.close(forwarded.splice(index, 1)[0])
						return undefined
					}
					// Not a toast we forwarded; let Discord handle it.
					return originalClose.apply(target, args)
				}
				const oldest = forwarded.shift()
				if (oldest !== undefined) {
					toasts.close(oldest)
					return undefined
				}
			} catch (error) {
				reportError(error)
			}
			return originalClose.apply(target, args)
		}
	} catch (error) {
		reportError(error)
		return false
	}

	wrapped.add(target)
	restorers.push(() => {
		target.open = originalOpen
		target.close = originalClose
		wrapped.delete(target)
	})
	return true
}

/**
 * Route Discord's own toast calls through the Toast API with the correct
 * argument shape, layered on top of whatever the Toast API plugin does.
 * Installed when Discord's ToastActionCreators module loads.
 */
export function installOverrideBridge(
	toasts: ToastApi,
	reportError: (error: unknown) => void,
): () => void {
	if (toasts == null) throw new Error('Toast API is not available')
	const restorers: Array<() => void> = []
	let stopped = false

	const attempt = (ns: any): void => {
		if (stopped) return
		wrap(ns?.default, toasts, reportError, restorers)
	}

	const unsubscribe = getModuleWithImportedPath(
		'modules/toast/native/ToastActionCreators.tsx',
		attempt,
	)

	return () => {
		stopped = true
		unsubscribe()
		for (const restore of restorers.splice(0)) {
			try {
				restore()
			} catch (error) {
				reportError(error)
			}
		}
		forwarded.length = 0
	}
}
