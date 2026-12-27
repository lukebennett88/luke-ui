import { useEffect, useRef } from 'react';
import type { ComponentProps } from 'react';

interface TrackedSectionProps extends Omit<ComponentProps<'section'>, 'aria-label'> {
	/** Names the section in analytics reports and for assistive technology. */
	label: string;
	trackingId: string;
}

/** A `<section>` that reports to analytics when it is shown. */
export function TrackedSection({ label, trackingId, ...sectionProps }: TrackedSectionProps) {
	const isReportedRef = useRef(false);
	useEffect(() => {
		if (isReportedRef.current) return;
		isReportedRef.current = true;
		navigator.sendBeacon('/api/analytics', JSON.stringify({ label, trackingId }));
	}, [label, trackingId]);
	return <section {...sectionProps} aria-label={label} data-tracking-id={trackingId} />;
}
