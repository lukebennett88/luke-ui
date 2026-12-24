import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Form } from '@luke-ui/react/form';
import { Heading } from '@luke-ui/react/heading';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { TextInputField } from '@luke-ui/react/text-input-field';

const topics = [
	{ id: 'components', label: 'Components' },
	{ id: 'documentation', label: 'Documentation' },
	{ id: 'theming', label: 'Theming' },
];

interface FeedbackFormProps {
	onSend: (feedback: FormData) => void;
}

export function FeedbackForm({ onSend }: FeedbackFormProps) {
	return (
		<Form
			aria-label="Feedback"
			onSubmit={(event) => {
				event.preventDefault();
				onSend(new FormData(event.currentTarget));
			}}
		>
			<Stack gap="space.24">
				<Heading level={3} typography="heading4">
					Send feedback
				</Heading>
				<Stack gap="space.16">
					<SelectField defaultValue="components" items={topics} label="Topic" name="topic">
						{(topic) => <SelectItem>{topic.label}</SelectItem>}
					</SelectField>
					<TextInputField isRequired label="Summary" name="summary" />
				</Stack>
				<Cluster gap="space.8">
					<Button prominence="high" type="submit">
						Send
					</Button>
					<Button prominence="low" type="reset">
						Clear
					</Button>
				</Cluster>
			</Stack>
		</Form>
	);
}
