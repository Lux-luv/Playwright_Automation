export interface UserCredentials {
    orgCode:    string;
    email:      string;
    password:   string;
    otpCode:    string;
}

export interface ForgotPasswordCredentials {
    orgCode:    string;
    employeeId: string;
    email:      string;
}
