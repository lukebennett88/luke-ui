import { AlertDialog } from '@luke-ui/react/alert-dialog';
import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Grid } from '@luke-ui/react/grid';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Numeral } from '@luke-ui/react/numeral';
import { RadioField, RadioGroup } from '@luke-ui/react/radio-group';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { useEffect, useRef, useState } from 'react';

const plans = [
	{
		description: 'One memory for work and home.',
		features: ['Think about work at dinner', 'Remember every meeting', 'Standard coffee'],
		id: 'unsevered',
		isRecommended: false,
		monthlyPrice: 0,
		name: 'Unsevered',
	},
	{
		description: 'Leave your work at work.',
		features: [
			'Separate work memories',
			'Switching in the elevator',
			'Wellness sessions',
			'Finger traps each quarter',
		],
		id: 'severed',
		isRecommended: true,
		monthlyPrice: 24,
		name: 'Severed',
	},
	{
		description: 'Both of you, in one place.',
		features: [
			'Both sets of memories',
			'Off-site appointments',
			'Nosebleed support',
			'Discretion from everyone involved',
		],
		id: 'reintegrated',
		isRecommended: false,
		monthlyPrice: 60,
		name: 'Reintegrated',
	},
];

// Paying for a year costs the same as ten months.
const MONTHS_CHARGED_PER_YEAR = 10;

type Plan = (typeof plans)[number];
type Billing = 'monthly' | 'yearly';

/** A switch that someone asked for. It outlives its dialog, so the text stays put as that fades out. */
type PlanSwitch = {
	isSamePlan: boolean;
	plan: Plan;
	status: 'cancelled' | 'confirmed' | 'confirming';
};

export default () => {
	const headingRef = useRef<HTMLElement>(null);
	// The period on show. The one being paid for belongs to the subscription.
	const [billing, setBilling] = useState<Billing>('monthly');
	const [subscription, setSubscription] = useState<{ billing: Billing; planId: string }>({
		billing: 'monthly',
		planId: 'unsevered',
	});
	const [planSwitch, setPlanSwitch] = useState<PlanSwitch | null>(null);
	const currentPlan = plans.find((plan) => plan.id === subscription.planId);

	// Confirming disables the button that opened the dialog, so give focus somewhere to go.
	useEffect(() => {
		if (planSwitch?.status === 'confirmed') headingRef.current?.focus();
	}, [planSwitch]);

	function confirmSwitch(confirmed: PlanSwitch) {
		// Charge for the plan on your server here.
		setSubscription({ billing, planId: confirmed.plan.id });
		setPlanSwitch({ ...confirmed, status: 'confirmed' });
	}

	return (
		<Stack gap="space.32" marginInline="auto" style={{ maxInlineSize: '64rem' }}>
			<Cluster alignItems="end" gap="space.24" justifyContent="space-between">
				<Stack gap="space.16">
					<Heading level={2} ref={headingRef} tabIndex={-1}>
						Choose a plan
					</Heading>
					<Text color="secondary" elementType="p" role="status">
						You are on {currentPlan?.name}
						{currentPlan ? `, ${describePrice(currentPlan, subscription.billing)}` : null}.
					</Text>
				</Stack>
				<RadioGroup
					label="Billing period"
					onChange={(value) => setBilling(value === 'yearly' ? 'yearly' : 'monthly')}
					orientation="horizontal"
					value={billing}
				>
					<RadioField label="Monthly" value="monthly" />
					<RadioField label="Yearly, 2 months free" value="yearly" />
				</RadioGroup>
			</Cluster>
			{/* The cards stack until each one has room for its price and features. */}
			<Grid columns={{ initial: 1, bp768: 3 }} gap="space.16">
				{plans.map((plan) => {
					const isCurrentPlan = plan.id === subscription.planId;
					// A free plan is the same plan in either period.
					const isCurrent =
						isCurrentPlan && (plan.monthlyPrice === 0 || billing === subscription.billing);
					const action = isCurrentPlan ? `Switch to ${billing}` : `Choose ${plan.name}`;
					return (
						<Box
							backgroundColor="surface.raised"
							borderColor={plan.isRecommended ? 'accent.strong' : 'decorative'}
							borderRadius="surface"
							borderStyle="solid"
							borderWidth="thin"
							display="flex"
							elementType="section"
							flexDirection="column"
							gap="space.24"
							key={plan.id}
							padding="space.24"
						>
							<Stack gap="space.16">
								<Cluster gap="space.8" justifyContent="space-between">
									<Heading level={3} typography="heading4">
										{plan.name}
									</Heading>
									{plan.isRecommended ? (
										<Text color="accent" elementType="p" fontWeight="emphasis" typography="caption">
											Recommended
										</Text>
									) : null}
								</Cluster>
								<Text color="secondary" elementType="p">
									{plan.description}
								</Text>
							</Stack>
							<Cluster alignItems="baseline" gap="space.8">
								<Numeral
									currency="AUD"
									precision={0}
									typography="heading2"
									value={getPrice(plan, billing)}
								/>
								<Text color="secondary">per {billing === 'yearly' ? 'year' : 'month'}</Text>
							</Cluster>
							<Button
								aria-label={isCurrent ? `${plan.name}, current plan` : undefined}
								inlineSize="full"
								isDisabled={isCurrent}
								onPress={() =>
									setPlanSwitch({ isSamePlan: isCurrentPlan, plan, status: 'confirming' })
								}
								prominence={plan.isRecommended ? 'high' : 'standard'}
							>
								{isCurrent ? 'Current plan' : action}
							</Button>
							<Stack elementType="ul" gap="space.12" listStyle="none" margin="0" padding="0">
								{plan.features.map((feature) => (
									<Lockup elementType="li" gap="space.8" key={feature}>
										<LockupRail>
											<Icon name="check" size="small" />
										</LockupRail>
										<LockupBody>{feature}</LockupBody>
									</Lockup>
								))}
							</Stack>
						</Box>
					);
				})}
			</Grid>
			{planSwitch ? (
				<AlertDialog
					cancelLabel="Keep my plan"
					confirmAction={() => confirmSwitch(planSwitch)}
					confirmLabel={planSwitch.plan.monthlyPrice === 0 ? 'Switch plan' : 'Switch and pay'}
					confirmTone="neutral"
					description={describeCharge(planSwitch.plan, billing)}
					isOpen={planSwitch.status === 'confirming'}
					// The dialog reports only a cancel. Confirming closes it through `status`.
					onOpenChange={() => setPlanSwitch({ ...planSwitch, status: 'cancelled' })}
					title={
						planSwitch.isSamePlan
							? `Switch to ${billing} billing?`
							: `Switch to ${planSwitch.plan.name}?`
					}
				/>
			) : null}
		</Stack>
	);
};

// The browser's locale, as `Numeral` uses, so both write a price the same way.
const priceFormat = new Intl.NumberFormat(undefined, {
	currency: 'AUD',
	maximumFractionDigits: 0,
	style: 'currency',
});

function getPrice(plan: Plan, billing: Billing) {
	return billing === 'yearly' ? plan.monthlyPrice * MONTHS_CHARGED_PER_YEAR : plan.monthlyPrice;
}

function describePrice(plan: Plan, billing: Billing) {
	if (plan.monthlyPrice === 0) return 'which is free';
	const period = billing === 'yearly' ? 'year' : 'month';
	return `${priceFormat.format(getPrice(plan, billing))} a ${period}`;
}

function describeCharge(plan: Plan, billing: Billing) {
	if (plan.monthlyPrice === 0)
		return 'Your paid plan ends today, and you will not be charged again.';
	return `You pay ${describePrice(plan, billing)}, starting today. You can switch back at any time.`;
}
