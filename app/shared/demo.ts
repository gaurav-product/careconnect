/** The numbers of the five invented people in the demo. No Indian mobile number starts with 0, so nobody can own one.
 *  Only these exact numbers may pass where a mobile number is asked for; every other number keeps the 6 to 9 rule. */
export const DEMO_PHONES: readonly string[] = ['0000000001', '0000000002', '0000000003', '0000000004', '0000000005'];
export const isDemoPhone = (phone: string): boolean => DEMO_PHONES.includes(phone);

/** The two accounts the demo sign-in buttons fill in. */
export const DEMO_LOGIN = { family: '0000000005', attendant: '0000000004' } as const;

/** Shown wherever the demo episode can be opened. */
export const DEMO_NOTICE = 'Demo data. All people and places are invented.';
