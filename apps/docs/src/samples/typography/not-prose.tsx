import { Prose } from '@luke-ui/react/prose';

export function Article() {
	return (
		<Prose>
			<p>Spaced like the rest of the content.</p>
			<div className="not-prose">
				<p>No Prose margins here.</p>
			</div>
		</Prose>
	);
}
