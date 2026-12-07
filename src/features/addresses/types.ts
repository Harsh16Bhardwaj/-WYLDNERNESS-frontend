import { z } from 'zod';

const required = z.string().trim().min(1, 'This field is required.').max(160);
export const addressSchema = z.object({
  label: z.enum(['home', 'work', 'other']),
  fullName: required,
  phone: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s()+-]/g, '').replace(/^91(?=\d{10}$)/, ''))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid Indian mobile number.')),
  addressLine1: required,
  addressLine2: z.string().trim().max(160),
  landmark: z.string().trim().max(160),
  city: required,
  state: required,
  postalCode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Enter a six-digit Indian PIN code.'),
  country: z.literal('IN'),
  isDefault: z.boolean(),
});
export type AddressInput = z.infer<typeof addressSchema>;

export interface Address extends AddressInput {
  id: string;
  userId: string;
}

export type AddressSnapshot = Omit<Address, 'userId'>;

export const emptyAddress = (): AddressInput => ({
  label: 'home',
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  landmark: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'IN',
  isDefault: false,
});
