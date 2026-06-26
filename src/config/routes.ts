export const ROUTES = {
  login:          '/login-operator',
  queryCitizen:   '/citizen/query-citizen',
  enrollCitizen:  '/citizen/register',
  enrollViaCeni:  '/citizen/register-via-ceni',
  staffList:      '/staff/list',
  staffEnroll:    '/staff/enroll-staff',
} as const;

export const dynamicRoutes = {
  organizationList: (orgId: string)     => `/organization/list/${orgId}`,
  stationList:      (stationId: string) => `/station/list/${stationId}`,
};
