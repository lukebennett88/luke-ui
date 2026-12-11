import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { Stack } from '@luke-ui/react/stack';
import { SwitchField } from '@luke-ui/react/switch-field';
import { Text } from '@luke-ui/react/text';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { HOME_ACCESSIBILITY_CAPTION } from '../lib/home-content.js';
import * as styles from './home-facts.css.js';

/**
 * Real controls, each beside the name, role, and state its rendered markup gives assistive
 * technology. The readouts come from the DOM and follow every change, so they cannot drift from
 * what the controls expose.
 */
export function HomeAccessibilityDemo() {
	return (
		<Stack gap="space.24">
			<div className={styles.announcements}>
				<Row>
					<SwitchField defaultSelected label="Email notifications" />
				</Row>
				<Row>
					<CheckboxField label="Show hidden files" />
				</Row>
				<Row>
					<Button prominence="high">Save changes</Button>
				</Row>
			</div>
			<Text color="secondary" elementType="p" textWrap="pretty" typography="label">
				{HOME_ACCESSIBILITY_CAPTION}
			</Text>
		</Stack>
	);
}

function Row({ children }: { children: ReactNode }) {
	const controlRef = useRef<HTMLDivElement>(null);
	const announcement = useAnnouncement(controlRef);

	return (
		<div className={styles.announcementRow}>
			<Box ref={controlRef}>{children}</Box>
			{/* Already announced by the control itself, so hidden from assistive technology. */}
			<Text aria-hidden className={styles.announcement} typography="label">
				{announcement ?? ' '}
			</Text>
		</div>
	);
}

/** Reads the focusable control inside `ref` and re-reads it whenever its markup changes. */
function useAnnouncement(ref: RefObject<HTMLElement | null>) {
	const [announcement, setAnnouncement] = useState<string | null>(null);

	useEffect(() => {
		const root = ref.current;
		if (!root) return;
		const update = () => {
			const control = root.querySelector<HTMLElement>('input, button');
			setAnnouncement(control ? describe(control) : null);
		};
		update();
		const observer = new MutationObserver(update);
		observer.observe(root, { attributes: true, characterData: true, subtree: true });
		// A checked input changes a property, not an attribute, so listen for the change too.
		root.addEventListener('change', update);
		return () => {
			observer.disconnect();
			root.removeEventListener('change', update);
		};
	}, [ref]);

	return announcement;
}

/** Name, role, and state, in the order a screen reader usually speaks them. */
function describe(control: HTMLElement): string {
	const role = control.getAttribute('role') ?? implicitRole(control);
	const parts = [`“${accessibleName(control)}”`, role];
	if (control instanceof HTMLInputElement && role === 'switch') {
		parts.push(control.checked ? 'on' : 'off');
	}
	if (control instanceof HTMLInputElement && role === 'checkbox') {
		parts.push(control.checked ? 'checked' : 'not checked');
	}
	if (control.matches(':disabled, [aria-disabled="true"]')) parts.push('dimmed');
	return parts.join(', ');
}

function implicitRole(control: HTMLElement): string {
	if (control instanceof HTMLButtonElement) return 'button';
	if (control instanceof HTMLInputElement) return control.type;
	return control.tagName.toLowerCase();
}

function accessibleName(control: HTMLElement): string {
	const labelledBy = control.getAttribute('aria-labelledby');
	if (labelledBy) {
		return labelledBy
			.split(' ')
			.map((id) => control.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
			.join(' ')
			.trim();
	}
	const label = control.getAttribute('aria-label');
	if (label) return label;
	if (control instanceof HTMLInputElement && control.labels?.[0]) {
		return control.labels[0].textContent?.trim() ?? '';
	}
	return control.textContent?.trim() ?? '';
}
