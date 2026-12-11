import { Button } from '@luke-ui/react/button';

export default () => {
	// @ts-expect-error TS2322
	return <Button prominence="loud">Save changes</Button>;
};
