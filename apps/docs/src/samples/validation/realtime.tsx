import { TextInputField } from '@luke-ui/react/text-input-field';
import { useState } from 'react';

export function PasswordField() {
	const [password, setPassword] = useState('');
	const isTooShort = password.length > 0 && password.length < 12;

	return (
		<TextInputField
			errorMessage={isTooShort ? 'Passwords need at least 12 characters.' : undefined}
			label="Password"
			onChange={setPassword}
			type="password"
			value={password}
		/>
	);
}
