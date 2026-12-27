/** Demo people have numbers that start with 0000. No Indian mobile number starts with 0, so nobody can own one. */
const DEMO_PHONE = /^0000\d{6}$/;
export const isDemoPhone = (phone: string): boolean => DEMO_PHONE.test(phone);

/** The two accounts the demo sign-in buttons fill in. */
export const DEMO_LOGIN = { family: '0000000005', attendant: '0000000004' } as const;
