import { UserCredentials } from '../src/models/types/user';

export const validAdmin: UserCredentials = {
  orgCode:  process.env.ORG_CODE  ?? '',
  email:    process.env.EMAIL     ?? '',
  password: process.env.PASSWORD  ?? '',
  otpCode:  process.env.OTP_CODE  ?? '',
};

export const invalidAdmin: UserCredentials = {
  orgCode:  process.env.ORG_CODE  ?? '',
  email:    'invalid.user@example.com',
  password: process.env.PASSWORD  ?? '',
  otpCode:  '',
};

export const loginTestData = {
  // Org Code
  wrongOrgCode:       { orgCode: 'INVALID000',                orgCode_only: true },

  // Email
  emptyEmail:         { orgCode: process.env.ORG_CODE ?? '', email: '',                     password: process.env.PASSWORD ?? '' },
  invalidEmailFormat: { orgCode: process.env.ORG_CODE ?? '', email: 'notanemail',            password: process.env.PASSWORD ?? '' },
  unregisteredEmail:  { orgCode: process.env.ORG_CODE ?? '', email: 'notfound@example.com', password: process.env.PASSWORD ?? '' },

  // Password
  emptyPassword:      { orgCode: process.env.ORG_CODE ?? '', email: process.env.EMAIL ?? '', password: ''            },
  wrongPassword:      { orgCode: process.env.ORG_CODE ?? '', email: process.env.EMAIL ?? '', password: 'WrongPass1@' },
  bothEmpty:          { orgCode: process.env.ORG_CODE ?? '', email: '',                      password: ''            },
};
