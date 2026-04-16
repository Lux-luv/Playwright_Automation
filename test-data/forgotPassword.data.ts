import { ForgotPasswordCredentials } from '../src/models/types/user';

export const validForgotPassword: ForgotPasswordCredentials = {
    orgCode:    process.env.ORG_CODE     ?? '',
    employeeId: process.env.EMPLOYEE_ID  ?? '',
    email:      process.env.EMAIL        ?? '',
};

export const forgotPasswordTestData = {
    wrongOrgCode:    { orgCode: 'INVALID000',  employeeId: process.env.EMPLOYEE_ID ?? '', email: process.env.EMAIL ?? '' },
    wrongEmployeeId: { orgCode: process.env.ORG_CODE ?? '', employeeId: 'INVALID000',  email: process.env.EMAIL ?? '' },
    emptyOrgCode:    { orgCode: '',            employeeId: process.env.EMPLOYEE_ID ?? '', email: process.env.EMAIL ?? '' },
    emptyEmployeeId: { orgCode: process.env.ORG_CODE ?? '', employeeId: '',            email: process.env.EMAIL ?? '' },
    emptyEmail:           { orgCode: process.env.ORG_CODE ?? '', employeeId: process.env.EMPLOYEE_ID ?? '', email: '' },
    invalidEmailFormat:   { orgCode: process.env.ORG_CODE ?? '', employeeId: process.env.EMPLOYEE_ID ?? '', email: 'notanemail' },
    unregisteredEmail:    { orgCode: process.env.ORG_CODE ?? '', employeeId: process.env.EMPLOYEE_ID ?? '', email: 'notfound@example.com' },
};
