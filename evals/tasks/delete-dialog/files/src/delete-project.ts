/** Deletes the project. Rejects when the server cannot delete it. */
export async function deleteProject(): Promise<void> {
	const response = await fetch('/api/projects/42', { method: 'DELETE' });
	if (!response.ok) throw new Error(`Deleting failed with status ${response.status}.`);
}
