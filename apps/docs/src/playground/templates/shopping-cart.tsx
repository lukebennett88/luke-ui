import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Grid } from '@luke-ui/react/grid';
import { Heading } from '@luke-ui/react/heading';
import { Numeral } from '@luke-ui/react/numeral';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';

const initialItems = [
	{ detail: 'Set of five', id: 'traps', name: 'Finger traps', price: 12, quantity: 2 },
	{ detail: 'Serves one department', id: 'melon', name: 'Melon bar', price: 48, quantity: 1 },
	{
		detail: 'Framed, A4',
		id: 'portrait',
		name: 'Caricature portrait',
		price: 36,
		quantity: 1,
	},
];

type Item = (typeof initialItems)[number];

const quantities = ['1', '2', '3', '4', '5'].map((id) => ({ id, label: id }));

const DELIVERY_FEE = 12;
const FREE_DELIVERY_FROM = 100;

export default () => {
	const headingRef = useRef<HTMLElement>(null);
	const [items, setItems] = useState(initialItems);
	const [isOrdered, setIsOrdered] = useState(false);
	// The item that Undo restores, and where it was.
	const [removed, setRemoved] = useState<{ index: number; item: Item } | null>(null);
	const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);
	const delivery = subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;

	function setQuantity(id: string, quantity: number) {
		setItems(items.map((item) => (item.id === id ? { ...item, quantity } : item)));
	}

	// Each of these removes the button that was pressed, so they give focus somewhere to go.
	function removeItem(item: Item) {
		setRemoved({ index: items.indexOf(item), item });
		setItems(items.filter(({ id }) => id !== item.id));
		headingRef.current?.focus();
	}

	function undoRemove() {
		if (removed) setItems(items.toSpliced(removed.index, 0, removed.item));
		setRemoved(null);
		headingRef.current?.focus();
	}

	function placeOrder() {
		// Send the order to your server here.
		setIsOrdered(true);
		setRemoved(null);
		headingRef.current?.focus();
	}

	function startAgain() {
		setItems(initialItems);
		setIsOrdered(false);
		setRemoved(null);
		headingRef.current?.focus();
	}

	return (
		<Stack gap="space.32" marginInline="auto" style={{ maxInlineSize: '60rem' }}>
			<Heading level={2} ref={headingRef} tabIndex={-1}>
				{isOrdered ? 'Order placed' : 'Your perks cart'}
			</Heading>
			{/* Stays mounted while empty, so a screen reader announces the removal. */}
			<Box display={removed ? 'block' : 'contents'} role="status">
				{removed ? (
					<Cluster gap="space.12">
						<Text>{removed.item.name} removed.</Text>
						<Button onPress={undoRemove} size="small">
							Undo
						</Button>
					</Cluster>
				) : null}
			</Box>
			{isOrdered ? (
				<Stack alignItems="start" gap="space.24">
					<Text elementType="p">
						Mr. Milchick will bring your perks to Macrodata Refinement on Thursday.
					</Text>
					<Button onPress={startAgain}>Start another order</Button>
				</Stack>
			) : null}
			{!isOrdered && items.length === 0 ? (
				<Stack alignItems="start" gap="space.24">
					<Text elementType="p">Your cart is empty.</Text>
					<Button onPress={startAgain} prominence="high">
						Add the usual perks
					</Button>
				</Stack>
			) : null}
			{!isOrdered && items.length > 0 ? (
				<Grid alignItems="start" columns={{ initial: 1, bp768: '3fr 2fr' }} gap="space.32">
					<Stack elementType="ul" listStyle="none" margin="0" padding="0">
						{items.map((item) => (
							<Box
								borderBlockStartWidth="thin"
								borderColor="decorative"
								borderStyle="solid"
								borderWidth="none"
								elementType="li"
								key={item.id}
								paddingBlock="space.24"
							>
								<Stack gap="space.16">
									<Cluster alignItems="start" flexWrap="nowrap" justifyContent="space-between">
										<Stack gap="space.12">
											<Text elementType="p" fontWeight="emphasis">
												{item.name}
											</Text>
											<Text color="secondary" elementType="p">
												{item.detail}
											</Text>
										</Stack>
										<Numeral
											currency="AUD"
											elementType="p"
											fontWeight="emphasis"
											value={item.price * item.quantity}
										/>
									</Cluster>
									<Cluster gap="space.12">
										<Box style={{ inlineSize: '5rem' }}>
											<SelectField
												aria-label={`Quantity of ${item.name}`}
												items={quantities}
												onChange={(quantity) => setQuantity(item.id, Number(quantity))}
												size="small"
												value={String(item.quantity)}
											>
												{(quantity) => <SelectItem>{quantity.label}</SelectItem>}
											</SelectField>
										</Box>
										<Button
											aria-label={`Remove ${item.name}`}
											onPress={() => removeItem(item)}
											prominence="low"
											size="small"
										>
											Remove
										</Button>
									</Cluster>
								</Stack>
							</Box>
						))}
					</Stack>
					<Box
						backgroundColor="surface.subdued"
						borderRadius="surface"
						display="flex"
						elementType="section"
						flexDirection="column"
						gap="space.24"
						padding="space.24"
					>
						<Heading level={3} typography="heading4">
							Order summary
						</Heading>
						<Stack elementType="dl" gap="space.16" margin="0">
							<SummaryRow label="Subtotal">
								<Numeral currency="AUD" value={subtotal} />
							</SummaryRow>
							<SummaryRow label="Delivery">
								{delivery === 0 ? 'Free' : <Numeral currency="AUD" value={delivery} />}
							</SummaryRow>
							<SummaryRow isTotal label="Total">
								<Numeral currency="AUD" fontWeight="emphasis" value={subtotal + delivery} />
							</SummaryRow>
						</Stack>
						{delivery === 0 ? null : (
							<Text color="secondary" elementType="p" typography="caption">
								Spend{' '}
								<Numeral
									currency="AUD"
									shouldDisableTrim
									typography="caption"
									value={FREE_DELIVERY_FROM - subtotal}
								/>{' '}
								more for free delivery.
							</Text>
						)}
						<Button inlineSize="full" onPress={placeOrder} prominence="high">
							Place order
						</Button>
					</Box>
				</Grid>
			) : null}
		</Stack>
	);
};

type SummaryRowProps = { children: ReactNode; isTotal?: boolean; label: string };

function SummaryRow({ children, isTotal = false, label }: SummaryRowProps) {
	return (
		<Cluster justifyContent="space-between">
			<Text elementType="dt" fontWeight={isTotal ? 'emphasis' : 'body'}>
				{label}
			</Text>
			<Box elementType="dd" margin="0">
				{children}
			</Box>
		</Cluster>
	);
}
