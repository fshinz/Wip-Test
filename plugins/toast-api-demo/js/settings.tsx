import { getAssetIdByName } from '@valenced/assets'
import Page from '@valenced/components/Page'
import { AlertActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { lookupGeneratedIconComponent } from '@valenced/utils/discord'
import { useState, useSyncExternalStore } from 'react'
import { ScrollView } from 'react-native'
import type { PluginSettingsComponent } from '@valenced/plugins/types'
import type { ComponentProps } from 'react'
import type { ToastApi } from '../../toast-api/js/api/api'
import type {
	ToastApiSettings,
	ToastDurationMode,
	ToastIconSide,
	ToastPosition,
	ToastVariant,
} from '../../toast-api/js/types'

declare module '@valenced/plugins/types' {
	interface PluginApi {
		toasts: ToastApi
	}
}

type Props = ComponentProps<PluginSettingsComponent>
const {
	AlertActionButton,
	AlertModal,
	Button,
	Stack,
	TableRadioGroup,
	TableRadioRow,
	TableRow,
	TableRowGroup,
	TableSwitchRow,
	TextInput,
} = Design
const timers = new Set<ReturnType<typeof setTimeout>>()
const VARIANTS: ToastVariant[] = [
	'default',
	'success',
	'warning',
	'critical',
	'info',
]
const MODES: ToastDurationMode[] = ['toast', 'default', 'override']
const POSITIONS: ToastPosition[] = ['top', 'bottom']
const SIDES: ToastIconSide[] = ['left', 'right']
const ICON_SIZES = [16, 20, 24, 32]
const ALERT_KEY = 'toast-api-demo.modal'

function schedule(callback: () => void, delay: number): void {
	const timer = setTimeout(() => {
		timers.delete(timer)
		callback()
	}, delay)
	timers.add(timer)
}

export function clearDemoTimers(): void {
	for (const timer of timers) clearTimeout(timer)
	timers.clear()
}

function demoUpdate(toasts: ToastApi): void {
	const id = toasts.show({
		content: 'Uploading…',
		subtitle: 'photo.png',
		variant: 'info',
		duration: 0,
	})
	schedule(
		() =>
			toasts.update(id, {
				content: 'Still uploading…',
				subtitle: '4.2 MB of 18 MB',
			}),
		1500,
	)
	schedule(
		() =>
			toasts.update(id, {
				content: 'Uploaded',
				subtitle: 'photo.png',
				variant: 'success',
				duration: 2500,
			}),
		3500,
	)
}

function demoPositions(toasts: ToastApi): void {
	toasts.show({
		key: 'toast-api-demo-top',
		content: 'At the top',
		position: 'top',
		duration: 4000,
	})
	toasts.show({
		key: 'toast-api-demo-bottom',
		content: 'At the bottom',
		position: 'bottom',
		duration: 4000,
	})
}

function demoStack(toasts: ToastApi): void {
	for (const [index, label] of ['First', 'Second', 'Third'].entries()) {
		toasts.show({
			key: `toast-api-demo-stack-${index}`,
			content: `${label} of three`,
			duration: 4000,
		})
	}
}

function demoModal(toasts: ToastApi): void {
	toasts.show({
		content: 'Tap to open a modal',
		subtitle: 'onPress opens a Discord alert',
		variant: 'info',
		duration: 0,
		onPress: () =>
			AlertActionCreators.openAlert(
				ALERT_KEY,
				<AlertModal
					title="Opened from a toast"
					content="The toast's onPress handler opened this modal. The toast closes after the tap."
					actions={<AlertActionButton variant="primary" text="Got it" />}
				/>,
			),
	})
}

function showIconTests(toasts: ToastApi): void {
	let previousId: string | undefined
	VARIANTS.forEach((variant, index) => {
		schedule(() => {
			if (previousId) toasts.close(previousId)
			previousId = toasts.show({
				key: `toast-api-demo-icon-variant-${variant}`,
				content: `${variant} variant icon`,
				subtitle: 'Uses the icon selected for this variant',
				variant,
				duration: 0,
			})
		}, index * 2200)
	})
	schedule(
		() => {
			if (previousId) toasts.close(previousId)
		},
		VARIANTS.length * 2200 + 3000,
	)
}

function showIconKinds(toasts: ToastApi): void {
	const CheckIcon = lookupGeneratedIconComponent(
		'CircleCheckIcon',
		'CircleCheckIcon-secondary',
		'CircleCheckIcon-primary',
	)
	const cases = [
		() =>
			toasts.show({
				content: CheckIcon
					? 'Generated icon component'
					: 'Icon lookup returned nothing',
				subtitle: 'lookupGeneratedIconComponent("CircleCheckIcon")',
				IconComponent: CheckIcon,
				duration: 0,
			}),
		() =>
			toasts.show({
				content: 'Emoji icon entity',
				iconEntity: { type: 'emoji', unicode: '✨' },
				duration: 0,
			}),
		() =>
			toasts.show({
				content: 'Packager image asset',
				icon: getAssetIdByName('RetryIcon'),
				duration: 0,
			}),
		() =>
			toasts.show({
				content: 'Two icons',
				iconEntity: { type: 'emoji', unicode: '🧪' },
				secondIconEntity: { type: 'emoji', unicode: '✨' },
				duration: 0,
			}),
	]
	let previousId: string | undefined
	cases.forEach((show, index) => {
		schedule(() => {
			if (previousId) toasts.close(previousId)
			previousId = show()
		}, index * 2200)
	})
	schedule(
		() => {
			if (previousId) toasts.close(previousId)
		},
		cases.length * 2200 + 3000,
	)
}

function useSettings(toasts: ToastApi): ToastApiSettings {
	return useSyncExternalStore(
		toasts.settings.subscribe,
		toasts.settings.get,
		toasts.settings.get,
	)
}

function SettingsControls({ toasts }: { toasts: ToastApi }) {
	const settings = useSettings(toasts)
	const set = toasts.settings.set
	const [defaultDuration, setDefaultDuration] = useState(
		String(settings.defaultDurationMs),
	)
	const [overrideDuration, setOverrideDuration] = useState(
		String(settings.overrideDurationMs),
	)
	const [maxVisible, setMaxVisible] = useState(String(settings.maxVisible))
	const [radius, setRadius] = useState(String(settings.radius))
	const [paddingX, setPaddingX] = useState(String(settings.paddingX))
	const [paddingY, setPaddingY] = useState(String(settings.paddingY))
	const [gap, setGap] = useState(String(settings.gap))
	const [maxWidth, setMaxWidth] = useState(String(settings.maxWidth))
	const [backgroundColor, setBackgroundColor] = useState(
		settings.backgroundColor,
	)
	const [borderColor, setBorderColor] = useState(settings.borderColor)
	const [textColor, setTextColor] = useState(settings.textColor)

	return (
		<>
			<TableRowGroup title="Toast appearance">
				<TableRadioGroup
					title="Default position"
					value={settings.position}
					onChange={(position: ToastPosition) => set({ position })}
				>
					{POSITIONS.map(position => (
						<TableRadioRow
							key={position}
							value={position}
							label={position[0].toUpperCase() + position.slice(1)}
						/>
					))}
				</TableRadioGroup>
				<TableRadioGroup
					title="Icon side"
					value={settings.iconSide}
					onChange={(iconSide: ToastIconSide) => set({ iconSide })}
				>
					{SIDES.map(side => (
						<TableRadioRow
							key={side}
							value={side}
							label={side[0].toUpperCase() + side.slice(1)}
						/>
					))}
				</TableRadioGroup>
				<TableRadioGroup
					title="Icon size"
					value={settings.iconSize}
					onChange={(iconSize: number) => set({ iconSize })}
				>
					{ICON_SIZES.map(size => (
						<TableRadioRow key={size} value={size} label={`${size} px`} />
					))}
				</TableRadioGroup>
				<TextInput
					label="Corner radius (px)"
					value={radius}
					onChange={setRadius}
					onBlur={() => {
						const value = Number(radius)
						if (Number.isFinite(value) && value >= 0) set({ radius: value })
					}}
				/>
				<TextInput
					label="Horizontal padding (px)"
					value={paddingX}
					onChange={setPaddingX}
					onBlur={() => {
						const value = Number(paddingX)
						if (Number.isFinite(value) && value >= 0) set({ paddingX: value })
					}}
				/>
				<TextInput
					label="Vertical padding (px)"
					value={paddingY}
					onChange={setPaddingY}
					onBlur={() => {
						const value = Number(paddingY)
						if (Number.isFinite(value) && value >= 0) set({ paddingY: value })
					}}
				/>
				<TextInput
					label="Stack gap (px)"
					value={gap}
					onChange={setGap}
					onBlur={() => {
						const value = Number(gap)
						if (Number.isFinite(value) && value >= 0) set({ gap: value })
					}}
				/>
				<TextInput
					label="Maximum width (px, 0 = automatic)"
					value={maxWidth}
					onChange={setMaxWidth}
					onBlur={() => {
						const value = Number(maxWidth)
						if (Number.isFinite(value) && value >= 0) set({ maxWidth: value })
					}}
				/>
				<TableSwitchRow
					label="Show second icon"
					subLabel="Pairs an explicit icon with the variant icon"
					value={settings.showSecondIcon}
					onValueChange={(showSecondIcon: boolean) => set({ showSecondIcon })}
				/>
				<TableSwitchRow
					label="Show subtitles"
					value={settings.showSubtitle}
					onValueChange={(showSubtitle: boolean) => set({ showSubtitle })}
				/>
				<TableSwitchRow
					label="Shadow"
					value={settings.shadow}
					onValueChange={(shadow: boolean) => set({ shadow })}
				/>
			</TableRowGroup>

			<TableRowGroup title="Timing and stacking">
				<TableRadioGroup
					title="Duration behavior"
					value={settings.durationMode}
					onChange={(durationMode: ToastDurationMode) => set({ durationMode })}
				>
					{MODES.map(mode => (
						<TableRadioRow
							key={mode}
							value={mode}
							label={
								mode === 'toast'
									? 'Use each toast duration'
									: mode === 'default'
										? 'Use default duration'
										: 'Force override duration'
							}
						/>
					))}
				</TableRadioGroup>
				<TextInput
					label="Default duration (ms)"
					value={defaultDuration}
					onChange={setDefaultDuration}
					onBlur={() => {
						const duration = Number(defaultDuration)
						if (Number.isFinite(duration) && duration >= 0)
							set({ defaultDurationMs: duration })
					}}
				/>
				<TextInput
					label="Override duration (ms)"
					value={overrideDuration}
					onChange={setOverrideDuration}
					onBlur={() => {
						const duration = Number(overrideDuration)
						if (Number.isFinite(duration) && duration >= 0)
							set({ overrideDurationMs: duration })
					}}
				/>
				<TextInput
					label="Visible toast limit (0 = unlimited)"
					value={maxVisible}
					onChange={setMaxVisible}
					onBlur={() => {
						const value = Number(maxVisible)
						if (Number.isInteger(value) && value >= 0)
							set({ maxVisible: value })
					}}
				/>
			</TableRowGroup>

			<TableRowGroup title="Colors">
				<TextInput
					label="Background color"
					placeholder="Discord default or #RRGGBB"
					value={backgroundColor}
					onChange={setBackgroundColor}
					onBlur={() => set({ backgroundColor })}
				/>
				<TextInput
					label="Border color"
					placeholder="Discord default or #RRGGBB"
					value={borderColor}
					onChange={setBorderColor}
					onBlur={() => set({ borderColor })}
				/>
				<TextInput
					label="Text color"
					placeholder="Discord default or #RRGGBB"
					value={textColor}
					onChange={setTextColor}
					onBlur={() => set({ textColor })}
				/>
				<Button
					variant="secondary"
					size="sm"
					text="Clear color overrides"
					onPress={() => {
						setBackgroundColor('')
						setBorderColor('')
						setTextColor('')
						set({ backgroundColor: '', borderColor: '', textColor: '' })
					}}
				/>
			</TableRowGroup>

			<TableRowGroup title="Discord integration">
				<TableSwitchRow
					label="Override Discord toasts"
					subLabel="Route Discord's own toast calls through this renderer"
					value={settings.overrideDiscordToasts}
					onValueChange={(overrideDiscordToasts: boolean) =>
						set({ overrideDiscordToasts })
					}
				/>
				<Button
					variant="secondary"
					size="sm"
					text="Reset all toast options"
					onPress={toasts.settings.reset}
				/>
			</TableRowGroup>
		</>
	)
}

export default function Settings({ api: { toasts } }: Props) {
	const [content, setContent] = useState('A customizable toast')
	const [subtitle, setSubtitle] = useState('Change the fields, then send it')
	const [variant, setVariant] = useState<ToastVariant>('success')
	const [position, setPosition] = useState<ToastPosition>('top')
	const [iconType, setIconType] = useState<'none' | 'emoji' | 'component'>(
		'emoji',
	)
	const activeCount = useSyncExternalStore(
		toasts.subscribe,
		() => toasts.list().length,
	)

	return (
		<Page>
			<ScrollView contentContainerStyle={{ padding: 0 }}>
				<Stack>
					<TableRowGroup title="Build a toast">
						<TextInput label="Message" value={content} onChange={setContent} />
						<TextInput
							label="Subtitle"
							value={subtitle}
							onChange={setSubtitle}
						/>
						<TableRadioGroup
							title="Variant"
							value={variant}
							onChange={(next: ToastVariant) => setVariant(next)}
						>
							{VARIANTS.map(next => (
								<TableRadioRow
									key={next}
									value={next}
									label={next[0].toUpperCase() + next.slice(1)}
								/>
							))}
						</TableRadioGroup>
						<TableRadioGroup
							title="Position"
							value={position}
							onChange={(next: ToastPosition) => setPosition(next)}
						>
							{POSITIONS.map(next => (
								<TableRadioRow
									key={next}
									value={next}
									label={next[0].toUpperCase() + next.slice(1)}
								/>
							))}
						</TableRadioGroup>
						<TableRadioGroup
							title="Icon"
							value={iconType}
							onChange={(next: 'none' | 'emoji' | 'component') =>
								setIconType(next)
							}
						>
							<TableRadioRow value="none" label="Variant icon" />
							<TableRadioRow value="emoji" label="Emoji as second icon" />
							<TableRadioRow value="component" label="Generated component" />
						</TableRadioGroup>
						<Button
							variant="primary"
							text="Show configured toast"
							onPress={() => {
								const iconProps =
									iconType === 'emoji'
										? {
												secondIconEntity: {
													type: 'emoji',
													unicode: '✨',
												},
											}
										: iconType === 'component'
											? {
													IconComponent: lookupGeneratedIconComponent(
														'CircleCheckIcon',
														'CircleCheckIcon-secondary',
														'CircleCheckIcon-primary',
													),
												}
											: {}
								toasts.show({
									content,
									subtitle,
									variant,
									position,
									...iconProps,
								})
							}}
						/>
					</TableRowGroup>

					<TableRowGroup title="Toast API">
						<TableRow
							label="Plain"
							subLabel={'toasts.show("Saved to your library")'}
							onPress={() => toasts.show('Saved to your library')}
						/>
						<TableRow
							label="With subtitle"
							subLabel="content plus a second line"
							onPress={() =>
								toasts.show({
									content: 'Message sent',
									subtitle: '#general',
								})
							}
						/>
						{(['success', 'warning', 'critical', 'info'] as const).map(
							variant => (
								<TableRow
									key={variant}
									label={variant[0].toUpperCase() + variant.slice(1)}
									subLabel={`variant: '${variant}'`}
									onPress={() =>
										toasts.show({
											content: `${variant[0].toUpperCase() + variant.slice(1)} toast`,
											subtitle: 'Rendered by the toast API',
											variant,
										})
									}
								/>
							),
						)}
						<TableRow
							label="Pressable"
							subLabel="Tap the toast to show another toast"
							onPress={() =>
								toasts.show({
									content: 'Tap to retry',
									subtitle: 'The request timed out',
									variant: 'critical',
									duration: 0,
									onPress: () =>
										toasts.show({
											content: 'Retrying…',
											variant: 'info',
											duration: 2000,
										}),
								})
							}
						/>
						<TableRow
							label="Stay open after a tap"
							subLabel="closeOnPress: false"
							onPress={() =>
								toasts.show({
									content: 'Tap me',
									subtitle: 'This toast stays open',
									duration: 6000,
									closeOnPress: false,
									onPress: () => {},
								})
							}
						/>
						<TableRow
							label="Pressable opens a modal"
							subLabel="Tap the toast to open a Discord alert"
							onPress={() => demoModal(toasts)}
						/>
					</TableRowGroup>

					<TableRowGroup title="Icon tests">
						<TableRow
							label="Test all variant icons"
							subLabel="Check, warning, error, and info generated glyphs"
							onPress={() => showIconTests(toasts)}
						/>
						<TableRow
							label="Test icon component and image paths"
							subLabel="Generated component, emoji entity, asset image, and two icons"
							onPress={() => showIconKinds(toasts)}
						/>
					</TableRowGroup>

					<TableRowGroup title="Lifecycle and stacking">
						<TableRow
							label="Update a live toast"
							subLabel="show() → update() → update()"
							onPress={() => demoUpdate(toasts)}
						/>
						<TableRow
							label="Both positions"
							subLabel="One toast at the top and one at the bottom"
							onPress={() => demoPositions(toasts)}
						/>
						<TableRow
							label="Stack three"
							subLabel="Show several distinct toast ids"
							onPress={() => demoStack(toasts)}
						/>
						<TableRow
							label={`Active toasts: ${activeCount}`}
							subLabel="This count updates through toasts.subscribe()"
							onPress={() =>
								toasts.show({
									content: `${toasts.list().length} active toasts`,
								})
							}
						/>
						<TableRow
							label="Close one toast"
							subLabel="toasts.close(id)"
							onPress={() => {
								const first = toasts.list()[0]
								if (first) toasts.close(first.id)
							}}
						/>
						<TableRow
							label="Pop newest"
							subLabel="toasts.pop()"
							onPress={() => toasts.pop()}
						/>
						<TableRow
							label="Dismiss all"
							subLabel="toasts.closeAll()"
							onPress={() => toasts.closeAll()}
						/>
					</TableRowGroup>
					<SettingsControls toasts={toasts} />
				</Stack>
			</ScrollView>
		</Page>
	)
}
